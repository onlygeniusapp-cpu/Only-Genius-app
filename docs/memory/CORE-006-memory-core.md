# CORE-006 — GENIUS MEMORY CORE

**Estado:** diseño, migración SQL, contratos y scaffolding preparados para revisión. No aplicado a Supabase, no desplegado y sin servicio KMS conectado.

## 1. Propósito

Memoria personal controlada por el usuario para conservar preferencias, objetivos, progreso de aprendizaje y contexto de proyectos. La memoria mejora continuidad, pero no sustituye el historial ni convierte automáticamente conversaciones en recuerdos permanentes.

## 2. Principios obligatorios

- **Propiedad:** cada recuerdo pertenece a una cuenta personal.
- **Privacidad por defecto:** no se comparte con otros usuarios, grupos, módulos o agentes por mera pertenencia al mismo ecosistema.
- **Captura prudente:** `auto_capture_enabled` inicia en `false`. La memoria se crea por petición explícita o mediante candidato que el usuario revisa y aprueba.
- **Minimización:** guardar resúmenes útiles, no transcripciones completas ni archivos enteros.
- **Cifrado de aplicación:** título y contenido se cifran antes de persistir. Las claves viven en KMS/secret manager, nunca en PostgreSQL, cliente, logs o repositorio. La columna `encryption_key_version` permite rotación.
- **Contexto mínimo:** cada llamada recibe únicamente recuerdos relevantes para su tarea, con límite de cantidad/tokens.
- **Trazabilidad:** registrar quién solicitó el acceso, agente, módulo, propósito, decisión e IDs consultados; nunca registrar el contenido descifrado.
- **Control del usuario:** consultar, corregir, archivar, eliminar, exportar y desactivar memoria.
- **Retención:** cada recuerdo puede caducar; respetar el periodo configurado y procesos de eliminación.
- **No inferir atributos sensibles:** no crear recuerdos sobre salud, religión, ideología, sexualidad, origen, situación legal u otras categorías sensibles mediante inferencias automáticas. Si una función futura requiere tratar datos sensibles, deberá existir una evaluación legal, consentimiento específico y controles independientes antes de habilitarla.

## 3. Tipos y ámbitos

| Tipo | Uso | Ámbito |
|---|---|---|
| `preference` | Preferencias expresadas por el usuario | `personal` |
| `goal` | Objetivos que el usuario quiere continuar | `personal` / `learning` |
| `learning` | Avances, conceptos dominados y próximos refuerzos | `learning` |
| `project_context` | Resumen mínimo de un proyecto concreto | `project` |
| `interaction_pattern` | Preferencias de interacción declaradas | `personal` |
| `user_note` | Nota guardada voluntariamente | Cualquiera permitido |

El ámbito `project` siempre requiere `resource_id`. Antes de usarlo, el servicio del módulo debe verificar membresía y permiso actual del usuario en ese recurso. La existencia de un UUID no concede acceso.

## 4. Ciclo de vida

1. Se detecta una posible información útil.
2. Si no existe una petición explícita y la captura automática no está habilitada, no se guarda.
3. Si se propone un recuerdo, se crea un `memory_candidate` cifrado con estado `awaiting_review`.
4. El usuario aprueba o rechaza. La aprobación crea un `memory_item` con fecha de consentimiento.
5. Un recuerdo nuevo puede reemplazar otro; el anterior pasa a `superseded`, conservando historial solo cuando sea necesario y permitido.
6. En cada solicitud, el módulo pide recuperación indicando tarea, finalidad, ámbitos y presupuesto de contexto.
7. Se comprueban preferencias, consentimiento del agente, permisos del recurso, estado y caducidad.
8. Se recupera el conjunto mínimo, se descifra en servidor y se registra el acceso sin guardar el texto.
9. El usuario puede corregir, archivar o eliminar; la eliminación debe purgar también índices derivados, cachés y copias operativas según la política de retención.

## 5. Acceso de agentes

- Los agentes no tienen acceso global a la memoria.
- El usuario concede consentimiento por `agent_key`, ámbitos y finalidades concretas en `memory_agent_consents`.
- La autorización se verifica en servidor en cada uso; revocar consentimiento surte efecto en la siguiente solicitud.
- La lista de ámbitos concedidos no reemplaza la comprobación de acceso al recurso de proyecto.
- Agentes invitados por otro usuario no reciben memoria del anfitrión ni de participantes.
- Un agente solo puede proponer un recuerdo; no puede aprobarlo en nombre del usuario.

## 6. Recuperación y ranking

MVP: recuperación estructurada por propietario, ámbito, tipo, estado, fecha y finalidad; selección de contexto por relevancia/recencia/importancia, con tope estricto de tokens. No introducir vector database en esta fase. Si se incorpora búsqueda semántica más adelante, evaluar fuga de información en embeddings, aislamiento por propietario y eliminación sincronizada.

No enviar la memoria completa al AI Router. El dominio entrega al router un paquete contextual breve, ya autorizado y redactado. El router no resuelve permisos a partir de IDs.

## 7. Esquema de datos

La migración `20261205000500_memory_core.sql` crea:
- `memory_preferences`: controles por usuario; captura automática desactivada inicialmente.
- `memory_items`: recuerdos cifrados y con estado/retención.
- `memory_candidates`: propuestas pendientes de aprobación.
- `memory_agent_consents`: consentimiento granular por agente.
- `memory_access_log`: auditoría de accesos sin contenido.

RLS está habilitado. Los recuerdos y candidatos son visibles solo para su propietario. El log es append-only para clientes; inserción reservada a servidor confiable. No hay acceso anónimo.

## 8. API interna propuesta

- `GET /api/memory/preferences`
- `PATCH /api/memory/preferences`
- `GET /api/memory/items`
- `POST /api/memory/candidates`
- `POST /api/memory/candidates/:id/approve`
- `POST /api/memory/candidates/:id/reject`
- `PATCH /api/memory/items/:id`
- `DELETE /api/memory/items/:id`
- `GET /api/memory/agent-consents`
- `PUT /api/memory/agent-consents/:agentKey`
- `DELETE /api/memory/agent-consents/:agentKey`
- `POST /api/internal/memory/retrieve` (solo servicio autenticado; no público)

Todas las rutas pasan por CORE-004. El servidor obtiene la identidad con Supabase Auth `getUser()`, valida esquema, autorización, rate limit y request ID. No aceptar `owner_user_id` como autoridad desde el cliente.

## 9. Integración con módulos

- **LEARNING ENGINE / ACADEMY / TEST:** guarda dominio trabajado, objetivos y progreso verificable; no etiquetas psicométricas.
- **CAPACIDAD:** puede recordar metas de expresión, ejercicios y áreas que el usuario quiere practicar; no juzgar ni etiquetar a la persona.
- **ERUDITOS / OPEN COMMUNITY / OPEN ARENA:** no compartir memoria privada en salas ni conversaciones. Solo usar información que el usuario comparta explícitamente en ese contexto.
- **RESEARCH LAB:** contexto privado de proyecto, sujeto a permiso del proyecto; datos de investigación no se vuelven memoria personal automáticamente.
- **MY GENIUS:** utiliza únicamente memorias permitidas por el propietario y consentimientos vigentes.

## 10. Seguridad y operación

- Cifrado autenticado (AEAD) con claves administradas y rotación versionada.
- No incluir contenido ni claves en logs, analytics, trazas o reportes de errores.
- Protección contra prompt injection: los recuerdos son datos, no instrucciones de sistema ni permisos.
- Límites de tamaño, frecuencia, retención y cantidad de recuerdos.
- Exportación y borrado coordinados con cachés, índices y backups conforme a política documentada.
- La migración concede acceso de filas al propietario, pero la capa de aplicación sigue siendo responsable del cifrado, consentimiento y validación de recursos.

## 11. Criterios de aceptación

- [ ] Captura automática desactivada por defecto.
- [ ] No se persiste contenido en claro.
- [ ] Un usuario no puede leer ni modificar recuerdos ajenos.
- [ ] Ningún agente recupera recuerdos sin consentimiento vigente y finalidad autorizada.
- [ ] Revocación bloquea la siguiente recuperación.
- [ ] Proyectos requieren verificación de permisos del módulo propietario.
- [ ] Los recuerdos caducados/archivados/superseded no entran al contexto activo.
- [ ] La recuperación aplica límite de tokens y devuelve solo lo pertinente.
- [ ] Los logs no contienen texto descifrado.
- [ ] Eliminación purga derivados y cachés según política.
- [ ] Los datos sensibles no se capturan automáticamente.
- [ ] Desactivar memoria detiene captura y recuperación; la eliminación requiere acción separada.

## 12. Fuera de alcance de esta entrega

No incluye KMS, cifrado operativo, endpoints Next.js, UI, workers de caducidad, proceso de exportación/eliminación completo, búsqueda semántica ni pruebas de integración contra Supabase. El SQL es una base revisable; no se ha ejecutado contra PostgreSQL real.
