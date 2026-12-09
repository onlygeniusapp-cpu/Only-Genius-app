# CORE-042 — GENIUS Intelligence Engine

**Estado:** primera capa de orquestación de intención y calidad implementada en código; conectada al endpoint autenticado existente de GENIUS AI. La inferencia real depende de configurar `GENIUS_AI_BASE_URL`, `GENIUS_AI_API_KEY` y `GENIUS_AI_MODEL` en el servidor. No se han añadido credenciales ni se ha desplegado.

## Objetivo

Eliminar el comportamiento de respuesta genérica fija. GENIUS identifica el tipo de trabajo y construye instrucciones especializadas para responder, razonar, investigar, enseñar, debatir, planificar o crear. Los módulos comparten un motor, pero conservan políticas y experiencias propias.

## Pipeline

1. **Entrada autenticada:** el endpoint existente valida sesión, propiedad de conversación, límites y persistencia.
2. **Clasificación inicial:** modo explícito o inferencia determinista conservadora a partir de la solicitud. El modo puede sobrescribirse desde servidor; no es un clasificador semántico autónomo.
3. **Plan de respuesta:** define objetivo, comportamientos obligatorios y forma sugerida.
4. **Contexto:** solo se añade contexto autorizado por el dominio; no se habilita acceso general a memoria privada.
5. **Proveedor:** el runtime actual usa una API OpenAI-compatible configurada exclusivamente en servidor.
6. **Respuesta:** se persiste en la conversación existente, con proveedor/modelo para trazabilidad.

## Modos iniciales

- `answer`: respuesta directa y contextual.
- `reason`: análisis de premisas, alternativas y conclusión calibrada.
- `research`: protocolo de fuentes; no afirma haber buscado si no hay herramienta de búsqueda.
- `teach`: explicación progresiva, ejemplo y comprobación de comprensión.
- `debate`: argumentos fuertes plurales y desacuerdos sin consenso forzado.
- `plan`: fases, dependencias, riesgos y aceptación.
- `create`: artefactos completos según encargo.

## Integración de plataforma: mapa de capacidades

El motor es transversal; no sustituye los módulos planeados:

| Área | Integración prevista |
|---|---|
| GENIUS AI | conversación principal y razonamiento general |
| Learning Engine | tutoría, práctica, evaluación y retroalimentación adaptativa |
| Research Lab | planificación de investigación, fuentes, contraste y síntesis |
| GENIUS Challenge | retos individuales/entre personas, XP y logros |
| GENIUS OPEN ARENA | debates text-first, asincrónicos por defecto, agentes y humanos, traducción opt-in |
| Knowledge Universe | conocimiento curado, procedencia, versiones y relaciones |
| Agent Network | catálogo, permisos, selección y colaboración de agentes |
| Memory | memoria por usuario/espacio, consentimiento y recuperación autorizada |
| Identity & Access | autenticación, roles, espacios y aislamiento |
| Universal Language | idioma de lectura y variantes traducidas sin alterar el original |
| Tool Intelligence | herramientas allowlist con permisos, validación y auditoría |
| Workflows / Events | tareas largas, colas, reintentos idempotentes y notificaciones |
| Files / Multimodal | documentos e imágenes primero; audio/video por fases y según capacidad |
| Safety & Trust | políticas antes/después de inferencia, revisión humana y controles de riesgo |
| Billing & Usage | cuotas, presupuesto por usuario/tarea y ledger idempotente |
| Observability | latencia, fallas, costos, trazas y calidad evaluada |

## Proveedores

La arquitectura conserva la abstracción multi-proveedor. El runtime web actual solo implementa un endpoint OpenAI-compatible. Anthropic y Google tienen adaptadores base en `packages/ai-router`, pero todavía no están cableados al endpoint de conversación. No se afirma que GPT, Claude y Gemini estén conectados hasta configurar credenciales, catálogo, políticas, pruebas de proveedor y fallback.

## Límites deliberados

- El modo inferido es heurístico, no un LLM planner separado.
- `research` define el protocolo, pero necesita herramienta de búsqueda conectada para consultar fuentes externas.
- `reason` no expone deliberación privada; devuelve criterios, evidencia y conclusión.
- No se habilita ejecución autónoma de herramientas ni acciones externas.
- La memoria, documentos y datos privados siguen sujetos a autorización del módulo propietario.
- No se crea un gasto externo ni se modifica Supabase.

## Criterios de aceptación CORE-042

- [x] Siete modos de trabajo tipados.
- [x] Prompt especializado por modo con límites anti-alucinación.
- [x] Inferencia inicial de modo y override explícito en servidor.
- [x] Endpoint de conversación usa el nuevo prompt builder.
- [x] Pruebas para investigación, debate, preguntas normales, vacío y restricciones.
- [ ] Conectar proveedor real y verificar respuesta desde entorno del usuario.
- [ ] Router multi-proveedor y fallback operativo.
- [ ] Investigación con búsqueda y citas verificables.
- [ ] Agentes especialistas con permisos y evaluación.
- [ ] Memoria y herramientas autorizadas por dominio.
- [ ] Integración de módulos, billing, observabilidad y pruebas E2E.

## Verificación

Las pruebas unitarias fuente están en `packages/intelligence-engine/tests/planner.test.ts`. La compilación global y la prueba de proveedor requieren instalar dependencias y configurar un entorno de ejecución; no se ejecutan en este paquete de entrega.
