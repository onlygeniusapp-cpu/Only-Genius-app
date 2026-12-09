import { z } from 'zod';
import {
  ApiFault, type ApiContext, type ApiDependencies,
  type ApiError, type ApiSuccess, type Principal,
} from './contracts';

const requestIdSchema = z.string().uuid();
const DEFAULT_MAX_BODY_BYTES = 64 * 1024;

function makeRequestId(request: Request): string {
  const supplied = request.headers.get('x-request-id');
  const parsed = supplied ? requestIdSchema.safeParse(supplied) : null;
  return parsed?.success ? parsed.data : crypto.randomUUID();
}

function json<T>(body: ApiSuccess<T> | ApiError, status: number): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Request-Id': body.requestId },
  });
}

async function readJsonLimited(request: Request, maxBytes: number): Promise<unknown> {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    throw new ApiFault(400, 'VALIDATION_ERROR', 'Se requiere contenido application/json.');
  }
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new ApiFault(413, 'PAYLOAD_TOO_LARGE', 'El contenido supera el tamaño permitido.');
  }
  if (!request.body) throw new ApiFault(400, 'VALIDATION_ERROR', 'El cuerpo está vacío.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ApiFault(413, 'PAYLOAD_TOO_LARGE', 'El contenido supera el tamaño permitido.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new ApiFault(400, 'VALIDATION_ERROR', 'El cuerpo JSON no es válido.'); }
}

export interface WithApiOptions<TInput, TOutput> {
  route: string;
  schema: z.ZodType<TInput>;
  deps: ApiDependencies;
  requireAuth?: boolean;
  allowedStatuses?: readonly Principal['accountStatus'][];
  rateLimit: { limit: number; windowSeconds: number };
  maxBodyBytes?: number;
  action: string;
  parseQuery?(request: Request): unknown;
  handler(input: TInput, context: ApiContext): Promise<TOutput>;
}

export function withApi<TInput, TOutput>(options: WithApiOptions<TInput, TOutput>) {
  return async (request: Request): Promise<Response> => {
    const requestId = makeRequestId(request);
    const startedAt = Date.now();
    let principal: Principal | null = null;
    let outcome: 'success' | 'denied' | 'failure' = 'failure';
    try {
      if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
        throw new ApiFault(405, 'VALIDATION_ERROR', 'Método no permitido.');
      }
      principal = await options.deps.authenticate(request);
      if (options.requireAuth !== false && !principal) {
        throw new ApiFault(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.');
      }
      const allowedStatuses = options.allowedStatuses ?? ['active'];
      if (principal && !allowedStatuses.includes(principal.accountStatus)) {
        throw new ApiFault(403, 'ACCOUNT_RESTRICTED', 'La cuenta no puede realizar esta operación.');
      }
      const allowed = await options.deps.consumeRateLimit({
        request, subject: principal?.userId ?? null, route: options.route,
        limit: options.rateLimit.limit, windowSeconds: options.rateLimit.windowSeconds,
      });
      if (!allowed) throw new ApiFault(429, 'RATE_LIMITED', 'Has alcanzado el límite. Inténtalo más tarde.');

      const raw = request.method === 'GET'
        ? (options.parseQuery?.(request) ?? Object.fromEntries(new URL(request.url).searchParams.entries()))
        : await readJsonLimited(request, options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES);
      const parsed = options.schema.safeParse(raw);
      if (!parsed.success) {
        throw new ApiFault(400, 'VALIDATION_ERROR', 'Revisa los datos enviados.',
          parsed.error.issues.map(issue => ({ path: issue.path, code: issue.code })));
      }
      const context: ApiContext = { requestId, principal, route: options.route, startedAt };
      const data = await options.handler(parsed.data, context);
      outcome = 'success';
      const response: ApiSuccess<TOutput> = { ok: true, data, requestId };
      return json(response, 200);
    } catch (error) {
      const fault = error instanceof ApiFault
        ? error
        : new ApiFault(500, 'INTERNAL_ERROR', 'Ocurrió un error interno.');
      outcome = fault.status === 401 || fault.status === 403 || fault.status === 429 ? 'denied' : 'failure';
      const response: ApiError = {
        ok: false,
        error: { code: fault.code, message: fault.message, ...(fault.details ? { details: fault.details } : {}) },
        requestId,
      };
      return json(response, fault.status);
    } finally {
      try {
        await options.deps.audit({
          actorUserId: principal?.userId ?? null, action: options.action,
          route: options.route, outcome, requestId,
        });
      } catch {
        // Audit failures must be surfaced to server observability by the adapter.
        // Do not leak audit internals or replace the original HTTP response here.
      }
    }
  };
}
