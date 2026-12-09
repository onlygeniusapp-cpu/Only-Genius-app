# CORE-007 — GENIUS KNOWLEDGE CORE

**Estado:** especificación y migración preparadas para revisión. No aplicadas a Supabase.

## Objetivo

Proporcionar una estructura común para conceptos, disciplinas, relaciones, afirmaciones, fuentes, evidencia, revisión y versionado. El sistema mantiene separadas las afirmaciones y la evidencia que las respalda o contradice.

## Modelo epistemológico

Cada afirmación tiene exactamente una clasificación explícita: `established_fact`, `provisional_evidence`, `hypothesis`, `scientific_theory`, `interpretation`, `opinion`, `controversial`, `refuted` o `unknown`. La clasificación no es una puntuación de popularidad. La confianza, cuando se proporciona, debe incluir una base explicativa y no reemplaza el estado epistemológico.

La evidencia se vincula mediante roles diferenciados: apoya, contradice, contextualiza, señala una limitación metodológica o constituye una replicación. La cantidad de fuentes no se convierte automáticamente en una conclusión de verdad.

## Componentes

- Domains: disciplinas y subdisciplinas.
- Concepts and aliases: conceptos canónicos y denominaciones alternativas.
- Relations: vínculos tipificados y con dirección explícita.
- Claims: afirmaciones evaluables, versionadas y clasificadas.
- Sources: metadatos bibliográficos y de procedencia.
- Evidence: vínculo entre afirmaciones y fuentes, con localizador, interpretación y limitaciones.
- Proposals and reviews: cambios propuestos, motivación, revisión y decisión.
- Versions: snapshots y razones de cambio.

## Gobernanza

El contenido público se incorpora mediante propuestas y revisión; una contribución de comunidad no se etiqueta como revisada por especialistas. Las revisiones especializadas requieren un flujo de autorización de expertos que se implementará junto con GENIUS EXPERT NETWORK. No se concede esa facultad por el mero hecho de tener una cuenta.

## Seguridad y límites de esta entrega

RLS está habilitado en todas las tablas. Los registros privados se limitan a sus propietarios. El acceso a contenido público requiere sesión autenticada en esta primera migración. Las escrituras oficiales y decisiones editoriales deben pasar por servicios confiables y flujos de revisión; el esquema no implementa aún el motor de gobernanza ni la comprobación de membresía experta. No se deben exponer claves administrativas en el cliente.

La migración crea tablas y políticas iniciales, pero no integra aún búsqueda semántica, embeddings, importación automática de fuentes, resolución de duplicados ni un motor de citas. Se posponen hasta medir necesidad y costo.

## Migración

`supabase/migrations/20261205000600_knowledge_core.sql`

## Código de dominio

`packages/knowledge/src/contracts.ts` define contratos TypeScript y `epistemology.ts` contiene salvaguardas básicas para presentación epistemológica. Las pruebas Vitest son pruebas unitarias de fuente; requieren instalar dependencias para ejecutarse.

## Criterios de aceptación

1. Una afirmación nunca se confunde con su fuente.
2. La evidencia favorable y contraria permanece distinguible.
3. Hipótesis, opiniones y teorías no se presentan automáticamente como hechos establecidos.
4. Las relaciones tienen tipo y dirección.
5. Cambios propuestos conservan motivación y trazabilidad.
6. RLS impide lectura de registros privados ajenos.
7. El contenido comunitario no se etiqueta como revisión experta sin ese proceso.
