# Fase 4.6 · Voz del alumnado (TEST)

Rama `feature/321-evidence-hardening`, PR #1. Base `2a0e099`. En la base, GitHub Actions registró éxito en Validación V5 (47756860389) y Browser TEST (47756860419).

| Subfase | Cambio y comprobación |
| --- | --- |
| 4.6.1 | Taxonomía provisional versionada en `7ebeb3f`, reutilizada por el resumen desde `e6107f2`. Se verifica la unicidad de los temas y la existencia de todos los indicadores asociados en el catálogo. |
| 4.6.2 | Importación JSON TEST vinculada con envíos activos. Prevalidación sin escritura, guardado en sesión y purga al anular el lote. Se rechazan textos libres, campos extra y participantes sin envío compatible. El resumen agregado omite identificadores. |
| 4.6.3 | Etiquetado manual con tema, tipo y ámbito. Revisión explícita con aprobación o exclusión en sesión y retención de aportaciones sensibles. La reimportación de una etiqueta pendiente o sensible no la libera. Duplicados y aportaciones en revisión no inflan el resumen. |
| 4.6.4 | Lectura conjunta de agregados por convocatoria. Solo el ámbito de materia presenta indicadores cuantitativos asociados por taxonomía. Se utiliza favorabilidad ponderada por participante, con su propio denominador y umbral. Centro y acción tutorial carecen de cruce con indicadores docentes. |
| 4.6.5 | Panel existente «La voz del alumnado» con selector de convocatoria y ámbito, bloques de fortalezas, mejoras y propuestas, barras y referencias cuantitativas. El umbral provisional es de 10 participantes distintos tanto en el denominador cualitativo como en cada celda visible. |
| 4.6.6 | Regresión general y recorrido Chromium con datos sintéticos. Casos cubiertos: archivo inválido, revisión, supresión, aislamiento de ámbitos y convocatorias, purga, deduplicación, denominadores separados y ausencia de identificadores en la salida agregada. |

## Formato de prueba

Tras importar un envío TEST compatible en el centro de importaciones, selecciona su convocatoria en «La voz del alumnado». El siguiente ejemplo requiere un envío activo con esos mismos valores de convocatoria, curso, grupo e identificador ficticio.

```json
[
  {
    "mode": "TEST",
    "campaign": "DEMO-E2E",
    "course": "2ESO",
    "group": "A",
    "respondentId": "DEMO-0",
    "scope": "subject",
    "theme": "Explicaciones",
    "kind": "strength",
    "reviewed": false,
    "sensitive": false
  }
]
```

Prevalida el archivo, conserva las etiquetas en sesión y elige su ámbito para aprobar o excluir las pendientes. Los ámbitos aceptados son `institutional`, `subject` y `course_group`. Los tipos aceptados son `strength`, `improvement` y `suggestion`.

## Registro de cambios e incidencias

- `9cce54b` introdujo la prevalidación estructurada y `2a0e099` amplió sus pruebas. La entrada a sesión aún utilizaba una validación distinta. El cambio de cierre conecta ambas vías con el mismo validador.
- La purga anterior dependía de valoraciones válidas. Ahora depende de los envíos del lote, incluidos los que carecen de valoración.
- La descarga del binario Chromium de Playwright en el entorno local devolvió HTTP 403. La comprobación de GitHub Actions usa los flujos existentes del PR.

## Decisiones para una futura autorización de uso real

Validar con el equipo pedagógico los temas, las correspondencias, el umbral y la interpretación conjunta de las dos fuentes. El alcance actual utiliza etiquetas sintéticas y agregación. Requiere un diseño específico de recepción y anonimización de comentarios originales, permisos, trazabilidad persistente, revisión de aportaciones sensibles y evaluación del riesgo de inferencia antes de admitir datos reales. La sesión TEST carece de persistencia y el panel agrupa el ámbito en todos los cursos y grupos. La fase 4.7 queda como siguiente punto de trabajo.
