const SECRET_KEYS = /authorization|cookie|password|secret|api[_-]?key|access[_-]?token|refresh[_-]?token|prompt|message|content|email|phone|address|file[_-]?url/i;
const MAX_DEPTH = 5;

/** Redacts sensitive fields before telemetry leaves the request boundary. */
export function redactTelemetry(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => redactTelemetry(item, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).slice(0, 100).map(([key, item]) => [
      key,
      SECRET_KEYS.test(key) ? '[REDACTED]' : redactTelemetry(item, depth + 1),
    ]));
  }
  if (typeof value === 'string') return value.length > 500 ? `${value.slice(0, 500)}[TRUNCATED]` : value;
  if (typeof value === 'number' && !Number.isFinite(value)) return null;
  return value;
}
