# CORE-004 — API & Application Core

**Estado:** diseño y scaffolding preparados para revisión. No conectado a Next.js, no desplegado y no aplicado a Supabase.

## Objetivo

Establecer una frontera API uniforme para todos los módulos ONLY GENIUS: identidad validada desde servidor, autorización por recurso, validación de entrada, límites de uso, errores estables, trazabilidad y eventos durables.

## Decisiones

1. APIs externas bajo `/api/v1/...`; contratos internos tipados y versionados.
2. Next.js App Router Route Handlers como adaptador HTTP. La lógica de dominio permanece en `packages/*`.
3. Supabase SSR `auth.getUser()` valida identidad en servidor. Nunca confiar en `getSession()` como prueba de identidad server-side ni en claims editables por el usuario.
4. Middleware Next.js solo ofrece filtros preliminares. Cada operación vuelve a comprobar identidad, estado de cuenta, permiso y propiedad/membresía del recurso.
5. Zod valida body, params y query en la frontera. Límites de tamaño antes de parsear JSON.
6. Respuestas JSON uniformes con `requestId`; errores no incluyen stack traces, SQL, tokens ni secretos.
7. Rate limit compartido entre instancias usando PostgreSQL atómico en `app_private`; no usar memoria del proceso serverless. La clave se deriva en servidor como HMAC/digest opaco; no persistir IP o identificadores personales sin necesidad.
8. Mutaciones reintentables requieren `Idempotency-Key` y almacenamiento de resultado idempotente en el caso de uso correspondiente. No basta con aceptar el header y descartarlo.
9. Auditoría mediante `audit_events` existente. Registrar acción, actor, recurso, resultado y request/correlation ID; no registrar prompts privados, credenciales o contenido sensible.
10. Eventos de dominio se escriben en `event_outbox` dentro de la misma transacción que el cambio de dominio. Worker procesa con `FOR UPDATE SKIP LOCKED`, lease, idempotencia, reintentos con backoff y estado terminal/dead-letter. Nunca publicar a servicios externos antes del commit.
11. Los módulos no escriben directamente en tablas de otros dominios. Usan interfaces de aplicación y eventos.
12. CORS restringido a orígenes explícitos. Para cookies, validar `Origin`/`Referer` en mutaciones cross-site y usar protección CSRF según el mecanismo de sesión. No habilitar `*` con credenciales.

## Contrato HTTP

Éxito: `{ "ok": true, "data": ..., "requestId": "..." }`.
Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ... }, "requestId": "..." }`.

Códigos estables iniciales: `UNAUTHENTICATED`, `ACCOUNT_RESTRICTED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `RATE_LIMITED`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `INTERNAL_ERROR`, `DEPENDENCY_UNAVAILABLE`.

Semántica HTTP: 400 validación; 401 sin identidad; 403 sin permiso/estado habilitante; 404 recurso inexistente o no visible; 409 conflicto/idempotencia; 413 payload excesivo; 429 límite; 500 error interno; 503 dependencia temporalmente no disponible.

## Pipeline de cada request

1. Crear/validar `requestId` (UUID); no aceptar IDs arbitrarios largos.
2. Aplicar límite de bytes y método permitido.
3. Validar origen/CSRF en rutas con cookies y mutaciones.
4. Resolver usuario con `auth.getUser()` en servidor.
5. Comprobar estado de cuenta y requisitos por edad/consentimiento cuando el módulo lo exija.
6. Consumir rate limit por usuario + ruta y, donde corresponda, por IP anonimizada; límites específicos por endpoint.
7. Parsear y validar Zod.
8. Ejecutar política de autorización resource-scoped.
9. Ejecutar caso de uso.
10. Registrar auditoría sin datos sensibles y devolver envelope.

El orden concreto puede autenticar antes de consumir el bucket de usuario; los endpoints públicos (registro/login) usan buckets anónimos separados.

## Contratos TypeScript

- `ApiSuccess<T>`, `ApiError`, `ApiResult<T>`.
- `Principal`: `userId`, `accountStatus`, `ageBand` opcional; nunca contiene secretos.
- `ApiContext`: `requestId`, `principal`, `route`, `startedAt`.
- `Permission`: permisos de dominio con alcance de recurso. No existe un permiso global `is_admin` editable por perfil.
- `ApiDependencies`: auth, rate limiter, auditoría y clock inyectables para testear.

## Seguridad operativa

- Supabase `service_role` solo en código server-only; nunca `NEXT_PUBLIC_*` ni bundle cliente.
- Preferir cliente SSR con RLS para lecturas/escrituras de usuario.
- Operaciones privilegiadas pequeñas, explícitas y auditadas.
- No aceptar `user_id`, `owner_id`, rol o estado desde body como autoridad; derivarlos de Principal y políticas de servidor.
- Rechazar content types inesperados y cuerpos mayores al límite configurado.
- No devolver detalles internos de excepciones.
- Retención y limpieza periódica de buckets expirados; no ejecutar limpieza en cada request.

## Rate limiting

Migración `20261205000300_application_core.sql` crea `app_private.api_rate_limit_buckets` y `consume_api_rate_limit`. Solo `service_role` puede ejecutar el RPC. `bucket_key` debe ser digest/HMAC opaco de una combinación como sujeto + ruta + ventana. No enviar IP cruda ni datos personales al RPC. El rate limiter debe fallar cerrado en operaciones sensibles si el almacén no está disponible; rutas de lectura de bajo riesgo pueden definir una política degradada explícita.

Es un limitador de ventana fija: es simple y económico, pero puede permitir ráfagas en el borde entre ventanas. Para endpoints de alto riesgo se necesitará token bucket/leaky bucket o ventana deslizante, además de protección anti-bot.

## Event Core

Se reutiliza `public.event_outbox` de CORE-002; no se crea una segunda cola. El worker debe:
- reclamar lotes en transacción con `FOR UPDATE SKIP LOCKED`;
- marcar lease/processing antes de salir de la transacción;
- confirmar evento por `idempotency_key` en el consumidor;
- reintentar con backoff exponencial y jitter;
- pasar errores permanentes o intentos agotados a estado terminal observable;
- no incluir secretos ni memoria privada en payloads; preferir IDs y referencias autorizadas.

La tabla existente no define todavía lease owner, max attempts ni estado dead-letter dedicado. El worker deberá implementarse contra un contrato de extensión revisado antes de producción; no se altera aquí la migración CORE-002.

## Integración futura

AI Router y Agent Core reciben `Principal`, `requestId`, contexto autorizado y presupuesto de uso. Ninguna ruta debe permitir al cliente elegir proveedor/modelo sin política del servidor. Uso y coste se registran en `user_usage_ledger` con idempotencia. Voz en tiempo real usa un servicio especializado; Realtime solo distribuye eventos/metadatos, nunca audio.

## Verificación / aceptación

- [ ] No autenticado obtiene 401 sin filtrar existencia de recursos privados.
- [ ] Cuenta restringida no ejecuta operaciones bloqueadas.
- [ ] Un miembro no puede actuar fuera de sus permisos o recurso.
- [ ] Cambiar `user_id` en body no cambia al actor efectivo.
- [ ] Payload inválido devuelve 400 con campos seguros.
- [ ] Payload sobre el límite devuelve 413 antes de parsear.
- [ ] Rate limit se mantiene entre instancias y concurrent requests.
- [ ] Fallo del limitador sigue la política fail-closed definida.
- [ ] Errores internos no filtran stack, SQL ni secretos.
- [ ] Auditoría incluye requestId y resultado sin contenido privado.
- [ ] Reintento con idempotency key no duplica el efecto.
- [ ] Outbox no publica antes del commit y consumidor tolera duplicados.
- [ ] CORS/CSRF probados en staging con orígenes no permitidos.
- [ ] Ninguna clave service role aparece en cliente o repositorio.

## Archivos

- `supabase/migrations/20261205000300_application_core.sql`
- `packages/core/src/api/contracts.ts`
- `packages/core/src/api/with-api.ts`
- `packages/core/src/events/outbox-contract.ts`
- `packages/core/tests/api-contract.test.ts`
- `docs/api/CORE-004-verification.sql`
- `docs/brand/ONLY-GENIUS-visual-system.md`
