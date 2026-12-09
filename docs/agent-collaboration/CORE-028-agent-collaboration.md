# CORE-028 — GENIUS AGENT COLLABORATION

## Objetivo
Establecer un protocolo neutral al proveedor para colaboración multiagente con mensajes estructurados, revisión cruzada, desacuerdos trazables y síntesis condicionada. El paquete es lógica de dominio; no ejecuta modelos ni transmite mensajes en tiempo real.

## Flujo
1. Validar política, participantes, límites y roles.
2. Recibir propuestas, preguntas, evidencia, críticas y revisiones en rondas acotadas.
3. Vincular críticas a mensajes y afirmaciones identificables.
4. Validar revisiones independientes con rúbrica explícita.
5. Mantener desacuerdos abiertos, solicitar evidencia o escalar a revisión humana.
6. Permitir síntesis solo cuando existan contribuciones aceptadas y se cumplan las condiciones de revisión y disputas.
7. Publicar un brief con contribuciones aceptadas, fuentes, desacuerdos y limitaciones; nunca declarar verdad por votación o consenso.

## Seguridad y gobernanza
- El paquete no concede permisos, memoria ni herramientas. La autorización procede de CORE-027 y del control de acceso del recurso.
- Mensajes y referencias deben pertenecer a la misma colaboración y tarea; el servicio de persistencia deberá imponer esta integridad.
- No se almacenan ni solicitan cadenas privadas de razonamiento. `rationaleSummary` solo admite justificación breve y auditable.
- Un agente no puede revisar su propia contribución.
- Una disputa escalada no puede cerrarse mediante la función automática de resolución; requiere flujo humano externo.
- Los puntajes de rúbrica describen calidad de la contribución, no la verdad definitiva de una afirmación.
- El límite de rondas y mensajes evita bucles y consumo ilimitado.

## Modos
- `independent`: contribuciones separadas.
- `sequential`: trabajo por etapas.
- `cross_review`: revisión entre participantes.
- `structured_debate`: objeciones y respuestas referenciadas.
- `synthesis`: consolidación de aportes aceptados y discrepancias.

## Límites conocidos
No incluye tablas/migración, RLS, cola, worker, transporte Realtime, UI, ejecución de modelos, deduplicación distribuida ni firma criptográfica de mensajes. La validación en memoria no sustituye restricciones transaccionales del backend. Los tests son fuente añadida y no se han ejecutado en este entorno.

## Criterios de aceptación antes de producción
- Integridad referencial y autorización server-side por colaboración/tarea/participante.
- Límites atómicos en base de datos para rondas, mensajes y concurrencia.
- Idempotencia de eventos y reintentos.
- Registro inmutable de decisiones, revisiones y escalaciones.
- Pruebas de aislamiento entre usuarios y proyectos, abuso de límites y carreras concurrentes.
- Prueba de que las síntesis conservan evidencia, limitaciones y desacuerdos no resueltos.
