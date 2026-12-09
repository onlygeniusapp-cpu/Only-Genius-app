# CORE-027 — GENIUS AGENT NETWORK

## Objetivo
Establecer un plano de control neutral respecto al proveedor para registrar agentes especializados, comprobar elegibilidad, asignar tareas, delegar trabajo con límites y revisar contribuciones.

## Modelo
- **Registro:** identidad versionada, rol, capacidades, plataforma de ejecución, estado, nivel de confianza y referencias de verificación.
- **Asignación:** coincidencia exacta de capacidades y permisos; desempate determinista por revisión, capacidades verificadas e ID.
- **Delegación:** profundidad acotada; el hijo no puede ampliar capacidades, herramientas, destinos, alcance de privacidad ni referencias de contexto concedidas por el padre.
- **Gobernanza:** herramientas filtradas por tarea y política; aprobación humana puede bloquear su disponibilidad.
- **Contribuciones:** resumen, referencias de evidencia, limitaciones, confianza declarada y estado de revisión. La confianza declarada no es una verificación automática.
- **Síntesis:** conserva contribuciones y limitaciones divergentes; no fuerza consenso ni convierte votos en verdad.

## Roles iniciales
MY GENIUS, GENIUS TUTOR, RESEARCHER, ANALYST, DEBATER, EVIDENCE ANALYST, METHODOLOGIST, SYNTHESIZER, MODERATOR y EXPERT REVIEWER. Un rol describe una función, no una credencial. EXPERT REVIEWER requiere verificación externa de identidad/área en un flujo separado antes de cualquier habilitación real.

## Límites de seguridad
1. Ningún agente recibe memoria, archivos, contexto o herramientas por defecto.
2. Los permisos se conceden por tarea y recurso; no se heredan de forma expansiva.
3. Los agentes cloud/local/human deben estar permitidos tanto por la tarea como por la política.
4. Las tareas sensibles pueden exigir agentes revisados, pero `reviewed` debe sustentarse en un proceso administrativo externo; este paquete no certifica agentes.
5. La ejecución de herramientas, acceso a red, escritura, pagos y acciones irreversibles requiere controles externos y aprobación cuando corresponda.
6. No se almacena ni solicita chain-of-thought oculto; se conservan resúmenes, evidencia, decisiones visibles y limitaciones.
7. No se implementan ejecución de modelos, colas, workers, UI, credenciales, evaluación automática de verdad ni persistencia.

## Integración prevista
El Adaptive Orchestrator (CORE-026) produce tareas y límites; Agent Network selecciona agentes elegibles y devuelve asignaciones/contribuciones. El runtime adapter ejecutará únicamente tras comprobar permisos y disponibilidad. Domain modules (Research, Learning, Open Arena, Challenge, Knowledge) aportarán perfiles y criterios propios.

## Criterios de aceptación
- Asignación solo a agentes activos, explícitamente permitidos y con capacidades requeridas.
- Ninguna delegación puede ampliar grants.
- Concurrencia y profundidad quedan limitadas por política.
- Contribuciones sin evidencia se marcan como incompletas cuando la tarea exige trazabilidad.
- Limitaciones y evidencia se preservan en la síntesis.

## Estado
Contratos y lógica determinista de referencia añadidos. Tests escritos, no ejecutados. No hay migración SQL, integración con CORE-026 en runtime, proveedores conectados, agentes activados, workers, UI ni despliegue.
