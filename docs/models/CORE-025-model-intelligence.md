# CORE-025 — GENIUS MODEL INTELLIGENCE

## Objetivo
Establecer un catálogo neutral de modelos y un sistema reproducible para comparar calidad, latencia, memoria, rendimiento, energía y costo. La selección depende de la tarea, evidencia medida, capacidades, restricciones del dispositivo y política de ejecución; no de popularidad ni de tamaño del modelo por sí solos.

## Contratos incorporados
- `ModelArtifact`: proveedor/familia/versión, revisión y hash opcionales, licencias del software y de pesos por separado, modalidades, capacidades, plataformas y runtimes.
- `BenchmarkResult`: tarea, conjunto y versión de datos, protocolo, dispositivo, runtime, fecha, revisión exacta del modelo, métricas y limitaciones.
- `BenchmarkMetric`: valor, unidad y estado `measured`, `estimated` o `unavailable`; las métricas estimadas nunca satisfacen los umbrales de selección.
- `TaskRequest`: complejidad, capacidades, umbral de calidad y límites opcionales de latencia, memoria y costo.

## Selección
`assessModel` exige artefacto verificado, capacidad requerida y benchmark coincidente por modelo, versión y tarea. La calidad debe ser medida y alcanzar el umbral. Si el usuario fija un límite de latencia, memoria o costo, la métrica correspondiente debe existir como medida real y cumplirlo. La función `rankModels` ordena primero elegibles y después su puntuación auxiliar. La complejidad solo ofrece un umbral inicial orientativo; no sustituye evidencia por tarea.

La selección aquí es una capa de evaluación y ranking. No sustituye el CORE-024 `selectLocalModel`, que verifica compatibilidad local y presupuesto de memoria. La orquestación final debe aplicar ambos filtros: primero compatibilidad y permisos; después calidad/benchmark; finalmente política de costo y consentimiento de nube.

## Protocolo de benchmark requerido antes de publicar comparativas
1. Fijar modelo, revisión/hash, cuantización, runtime y versión.
2. Registrar dispositivo/OS/arquitectura, RAM disponible, acelerador, temperatura y conectividad.
3. Usar conjuntos versionados, tareas representativas y casos de control; separar evaluación pública de datos privados.
4. Ejecutar calentamiento y varias repeticiones; informar tamaño de muestra, mediana, p95 y dispersión cuando proceda.
5. Medir calidad con rúbrica por tarea y revisión humana en muestras; no usar una sola puntuación universal.
6. Medir primer token, tokens/s, memoria pico, energía y costo con unidades explícitas.
7. Publicar limitaciones, fallos, fecha, procedencia y licencias. Repetir al cambiar modelo, pesos, cuantización, runtime o hardware.
8. Evitar comparar resultados obtenidos con protocolos o dispositivos incompatibles.

## Reglas de integridad
- No inventar benchmarks, precios, consumo energético ni compatibilidad.
- No extrapolar rendimiento de escritorio a Android ni viceversa.
- La licencia del repositorio no garantiza que los pesos tengan la misma licencia.
- No descargar ni ejecutar modelos automáticamente; CORE-024 gobierna el ajuste local y las descargas quedan fuera de este paquete.
- La ruta cloud no se activa por este paquete. Requiere política, conectividad, autorización y límites de gasto del AI Router.
- No se recopilan datos privados para benchmarks sin consentimiento explícito.

## Estado
Contratos, validador de métricas, ranking conservador y pruebas fuente preparados. No se han importado catálogos externos, ejecutado benchmarks, medido dispositivos ni conectado runtimes/proveedores. Las pruebas no se han ejecutado en este entorno. No hay migración, descarga de modelos ni despliegue.

## Criterios de aceptación
- Un benchmark de otra versión no puede validar el modelo actual.
- Métricas estimadas/no disponibles no satisfacen límites estrictos.
- Un modelo no verificado no puede ser elegido.
- Toda comparación publicada debe incluir protocolo, dispositivo, versión y limitaciones.
