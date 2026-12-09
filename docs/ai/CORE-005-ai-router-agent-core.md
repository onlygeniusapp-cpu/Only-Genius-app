# CORE-005 — AI Router & Agent Core

**Estado:** arquitectura, contratos, migración y scaffolding preparados para revisión. No conectado a proveedores, no desplegado y no aplicado a Supabase.

## 1. Objetivo

Crear una capa de inteligencia independiente del proveedor que permita a todos los módulos solicitar capacidades de IA mediante contratos internos estables. ONLY GENIUS decide el modelo, presupuesto, contexto permitido, herramientas y política de ejecución. Los módulos no llaman directamente a SDKs de proveedores.

## 2. Separación de responsabilidades

### AI Router
- Resuelve la política por `module + task` desde configuración de servidor.
- Filtra modelos por estado, capacidades, ventana de contexto, salida máxima, formato y presupuesto.
- Ordena candidatos por preferencia y fallback configurados por ONLY GENIUS.
- Ejecuta el adaptador del proveedor con timeout obligatorio.
- Registra uso en `user_usage_ledger` con clave idempotente.
- Devuelve proveedor/modelo y uso para trazabilidad interna; la UI puede ocultar detalles técnicos.

### Agent Core
- Registra agentes, versiones, riesgo, herramientas permitidas y ámbitos de contexto.
- Autoriza cada invocación antes de ejecutar el agente.
- Requiere invocación explícita por defecto; las excepciones deben documentarse y aprobarse por módulo.
- Un agente no obtiene memoria privada por existir ni por compartir usuario. Solo recibe referencias/contexto ya autorizados por el dominio propietario.
- Las herramientas se ejecutan mediante un catálogo allowlist con validación de argumentos, permisos y límites por herramienta.

## 3. Flujo de una solicitud

1. Route Handler autentica al usuario y valida estado/permisos con CORE-004.
2. El módulo valida acceso al recurso y prepara solo referencias autorizadas.
3. El módulo crea `AiTaskRequest`; no envía API keys, proveedor/modelo elegidos por el cliente ni presupuesto autodeclarado.
4. AI Router obtiene política y presupuesto efectivo desde configuración de servidor/cuotas.
5. Estima tokens, verifica límites y elige un modelo elegible.
6. Ejecuta adaptador con timeout, límites de salida y formato.
7. Valida la respuesta y aplica filtros de seguridad específicos de la tarea.
8. Registra consumo idempotente; emite evento de dominio si corresponde.
9. Devuelve resultado al módulo solicitante.

## 4. Política de selección y costos

La selección no debe basarse únicamente en “el modelo más inteligente”. Considera:
- tipo de tarea y nivel de razonamiento necesario;
- capacidades (texto, visión, audio, JSON, herramientas, embeddings);
- idioma y calidad esperada;
- latencia/disponibilidad;
- tokens de entrada/salida;
- costo estimado y presupuesto restante;
- restricciones de privacidad, edad y sensibilidad del módulo.

El presupuesto efectivo es el menor entre la política del sistema y el presupuesto calculado por el servidor para el usuario/operación. El cliente nunca puede elevarlo. Los precios de modelos deben mantenerse actualizados desde una fuente operativa y no se consideran tarifas garantizadas por el scaffolding.

Fallback solo se permite a modelos previamente aprobados que cumplan las mismas capacidades, límites de privacidad y presupuesto. No degradar silenciosamente una tarea que exige calidad mínima; en esos casos devolver indisponibilidad o pedir confirmación.

## 5. Proveedores y secretos

- Adaptadores intercambiables: OpenAI, Anthropic, Google, DeepSeek y futuros proveedores.
- Las credenciales se guardan en el gestor de secretos del entorno/hosting, nunca en PostgreSQL, frontend, logs o repositorio.
- `AI_PROVIDER_*` y claves equivalentes son exclusivamente server-side.
- No se activa un proveedor solo por existir en el catálogo: requiere credenciales, health check, pruebas y habilitación explícita.
- El catálogo SQL almacena metadatos, capacidades y costos; no secretos.

## 6. Agentes y permisos

Cada agente tiene:
- identificador estable y versión inmutable;
- módulo propietario y descripción de propósito;
- nivel de riesgo;
- herramientas allowlist;
- ámbitos de contexto permitidos;
- requisito de invocación humana;
- esquema de salida y perfil de evaluación versionados.

Las instrucciones de agente se almacenan/versionan fuera de la tabla de control o como artefacto seguro referenciado. Nunca se interpolan instrucciones recibidas de fuentes no confiables como si fueran instrucciones del sistema. Documentos, páginas web y mensajes de usuarios son datos, no políticas de control.

### Agentes iniciales sugeridos
- `genius-tutor`: enseñanza adaptativa en GENIUS LEARNING ENGINE y CAPACIDAD.
- `communication-coach`: expresión oral/escrita, gramática, vocabulario y comunicación asertiva.
- `research-coordinator`: coordina agentes de investigación según necesidad.
- `evidence-analyst`: contrasta evidencia y limitaciones de fuentes.
- `debate-moderator`: aplica reglas de turno y convivencia, sin imponer consenso.
- `knowledge-curator`: prepara propuestas para revisión del KNOWLEDGE UNIVERSE.

Estos agentes son propuestas de registro, no están activados ni implementados como asistentes operativos todavía.

## 7. Memoria y contexto

- No enviar toda la memoria del usuario por defecto.
- Contexto permitido: solicitud actual, recurso actual, conocimiento público o memoria expresamente compartida y autorizada.
- La capa de dominio resuelve referencias y permisos; el router no debe convertir un ID en acceso.
- Minimizar datos personales; aplicar redacción/mascarado cuando corresponda.
- Evitar registrar prompts, respuestas privadas o documentos íntegros en logs de auditoría.

## 8. Seguridad y confiabilidad

- Proveedor/modelo seleccionados en servidor; nunca confiar en selección del cliente.
- Timeout, cancelación, límite de tokens, validación de salida y política de reintentos.
- Reintentar solo fallas transitorias; no reintentar errores de validación, permisos o políticas.
- Idempotencia en ledger de consumo y efectos de herramientas.
- Herramientas con autorización por recurso, esquema estricto, límites y auditoría.
- Aislamiento de datos entre usuarios y espacios colaborativos.
- Detección de prompt injection: instrucciones de fuentes externas no pueden cambiar permisos, llamar herramientas ni revelar contexto.
- Revisión humana para operaciones de alto impacto; el agente no realiza acciones externas irreversibles sin consentimiento específico.
- Guardrails por edad y riesgo aplicados antes y después de inferencia.

## 9. Voz, streaming y multimodalidad

AI Router define contratos de capacidad, pero no transporta audio. La voz en tiempo real usa servicio especializado. Supabase Realtime distribuye estados/eventos y nunca audio crudo. Transcripción, síntesis y análisis de audio se contabilizan como operaciones distintas. Streaming debe permitir cancelación, cierre limpio y límites de duración.

## 10. Datos preparados

Migración `20261205000400_ai_router_agent_core.sql` añade tablas privadas de catálogo de proveedores, modelos, políticas de enrutamiento, registro de agentes y versiones. No crea claves secretas, no modifica `user_usage_ledger` y no activa proveedores.

## 11. Criterios de aceptación

- [ ] Ningún cliente puede seleccionar proveedor/modelo saltándose políticas.
- [ ] Sin política activa, la tarea falla de forma segura.
- [ ] Solo se seleccionan modelos habilitados con capacidades suficientes.
- [ ] Se respetan límites de contexto, salida, timeout y presupuesto.
- [ ] Fallback usa únicamente modelos aprobados y compatibles.
- [ ] Uso queda registrado con clave idempotente; un reintento no duplica el ledger.
- [ ] Las claves de proveedores no aparecen en SQL, logs, bundles o Git.
- [ ] Agentes deshabilitados no se ejecutan.
- [ ] Agentes que requieren invocación humana no se activan espontáneamente.
- [ ] Herramientas y ámbitos de contexto fuera de allowlist son rechazados.
- [ ] Ningún agente accede a memoria privada sin autorización explícita.
- [ ] Prompt injection en documentos o web no altera instrucciones ni permisos.
- [ ] Salidas estructuradas se validan contra esquema.
- [ ] Cancelación, timeout, fallas de proveedor y costos se prueban en staging.
- [ ] Voz no usa Supabase Realtime como transporte de audio.

## 12. Alcance real de esta entrega

Incluye contratos TypeScript, selección de modelos, interfaz de adaptadores, autorización base de agentes, tests fuente, migración SQL y este diseño. No incluye SDKs de proveedores, credenciales, despliegue, UI, worker, sistema completo de políticas de seguridad ni integración real de billing. Esos pasos requieren entorno y pruebas de integración.
