# CORE-026 — GENIUS ADAPTIVE ORCHESTRATOR

## Objetivo
Introducir contratos y lógica determinista para planificar y coordinar tareas multimodales/multietapa sin acoplar el producto a un proveedor o runtime concreto.

## Componentes
- `planner.ts`: crea un DAG inicial según tipo y complejidad de tarea; incluye dependencias explícitas, presupuesto estimado, permisos concedidos y condiciones de parada.
- `router.ts`: filtra candidatos por destino autorizado, capacidades, verificación, evidencia de calidad medida y presupuesto restante. La preferencia local/cloud solo ordena candidatos elegibles; nunca anula las restricciones.
- `scheduler.ts`: libera pasos cuyas dependencias terminaron correctamente, limita concurrencia y valida dependencias/ciclos.
- `budget.ts`: reserva y liquida costos con micro-unidades enteras para evitar deriva de punto flotante.

## Invariantes
1. Ningún destino local o cloud se usa si no está permitido explícitamente.
2. No se enruta a candidatos no verificados o sin evidencia de calidad medida.
3. Solo se exponen al plan las herramientas y contextos concedidos explícitamente.
4. Pasos dependientes no comienzan hasta que sus predecesores tengan estado `succeeded`.
5. Pasos de herramienta requieren aprobación humana; este paquete no ejecuta herramientas.
6. La estimación no equivale al costo real; el adaptador ejecutor debe liquidar el costo real.
7. Los modelos no deciden por sí solos la confianza epistemológica ni la validez de evidencia.

## Límites de esta entrega
Es lógica de dominio y contratos, no un servicio desplegado. No contiene llamadas a proveedores, workers, colas, streaming, cancelación real, persistencia, telemetría conectada ni ejecución de herramientas. El plan es un esqueleto inicial; los módulos de dominio deben poder aportar planes especializados. La concurrencia es una política de planificación, no un motor de ejecución. El costo usa unidad monetaria genérica y debe normalizarse antes de integrar proveedores.

## Pruebas
Se añadieron pruebas fuente para DAG, enrutamiento conservador, presupuesto y detección de ciclos. No se afirma que hayan sido ejecutadas en este entorno.
