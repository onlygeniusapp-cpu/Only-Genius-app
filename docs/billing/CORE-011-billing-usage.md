# CORE-011 — GENIUS BILLING & USAGE

**Estado:** diseño y scaffolding preparados; no desplegado, no conectado a un procesador de pagos y no validado en una base PostgreSQL real.

## Objetivo

Controlar planes personales, beneficios, suscripciones, pagos y consumo medible de IA/voz/procesamiento. No se fijan precios, límites comerciales ni proveedor de pagos en esta etapa.

## Modelo de datos

- `billing_plans`: catálogo versionado de planes; los planes nuevos nacen inactivos y no públicos.
- `billing_entitlements`: capacidades y límites asociados a cada plan.
- `user_subscriptions`: estado de suscripción y referencias externas no sensibles.
- `usage_reservations`: reserva previa de unidades para evitar iniciar trabajo sin presupuesto/cuota disponible.
- `user_usage_ledger`: ledger canónico ya creado en CORE-001; idempotencia por `idempotency_key`.
- `billing_provider_events`: recepción idempotente de webhooks por proveedor y evento.
- `billing_transactions`: cargos, reembolsos y ajustes con importes en unidad menor (centavos), no float.

## Flujo de consumo

1. Autenticar al usuario en servidor y comprobar estado de cuenta, entitlement y límites.
2. Crear reserva atómica con idempotency key y expiración breve antes de invocar proveedor/modelo.
3. Ejecutar la operación con límites de tokens/minutos/tamaño y timeout.
4. Medir uso real del proveedor; convertir a unidad/costo con tarifa versionada del proveedor.
5. Insertar una sola entrada en `user_usage_ledger`; confirmar o liberar reserva.
6. Conciliar costos estimados y reales; nunca aceptar el costo declarado por el cliente.

La reserva y el ledger deben consolidarse mediante RPC/transacción server-side en una siguiente implementación. El scaffold no autoriza consumo por sí mismo.

## Reglas de seguridad y contabilidad

- Cliente no puede escribir planes, suscripciones, reservas, transacciones, eventos de proveedor ni ledger.
- Webhooks: validar firma en backend, verificar timestamp/ventana anti-replay, guardar evento único, procesar de forma idempotente y conciliar estado.
- No almacenar PAN, CVV, secretos ni credenciales de pago; usar tokens/referencias del procesador.
- Dinero en enteros de unidad menor y moneda ISO 4217; costos internos con precisión decimal.
- Nunca asumir que un evento del navegador demuestra que un pago fue exitoso.
- No activar un plan por redirección de checkout; solo por evento confirmado/verificación server-to-server.
- Los límites y precios se versionan; una modificación no reescribe periodos pasados.
- Separar costo del proveedor, precio al usuario, créditos promocionales y ajustes.
- Las cuotas deben ser por usuario, módulo, operación y ventana temporal; proteger contra concurrencia y reintentos.

## Pendientes antes de producción

1. Definir política de precios y fiscalidad en México después de medir costos reales.
2. Seleccionar procesador(es) y revisar sus contratos, webhooks y métodos disponibles.
3. Implementar RPC atómicas para reservar/confirmar/liberar uso y evitar carreras.
4. Implementar catálogo versionado de tarifas por proveedor/modelo y conciliación.
5. Probar concurrencia, duplicados, reembolsos, cancelaciones, impagos y recuperación.
6. Revisar RLS/grants y ejecutar migración en proyecto Supabase desechable.
7. Añadir exportación de comprobantes e integración fiscal si aplica; no es CFDI todavía.

## Decisiones

- Cuentas y suscripciones son personales, no institucionales.
- No se fijan planes comerciales ni precios en CORE-011.
- Se reutiliza `user_usage_ledger` de CORE-001; no se crea un segundo ledger.
- El proveedor de pagos queda intercambiable mediante adaptadores.
