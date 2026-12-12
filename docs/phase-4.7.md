# Fase 4.7 · Informes y dashboards avanzados

## Primer incremento TEST · Coherencia de indicadores

Base `4a858fd`. El hallazgo P44-01 identificaba dos vías de cálculo para los mismos indicadores. El dashboard ejecutivo, el informe ejecutivo o por etapa, las tendencias y el mapa de calor utilizan ahora la misma agregación de materia. Todos leen la etapa del curso de la respuesta.

- Por defecto, la ponderación es por valoración. El informe ejecutivo mantiene el mismo esquema de columnas con o sin opción de ponderación explícita. El mapa de calor aplica ese valor por defecto.
- El panel y el CSV de tendencias admiten ponderación por valoración, participante o grupo. El informe identifica ambas convocatorias y la ponderación. Las metas de sesión se guardan por convocatoria actual, etapa y ponderación.
- La acción tutorial mantiene su cálculo independiente. Participación conserva sus propios denominadores.
- El CSV conserva la precisión numérica. La vista redondea únicamente para presentación.

## Validación

El caso unitario usa grupos desiguales y varias valoraciones por participante para detectar diferencias de ponderación. Comprueba coincidencia de valores entre tendencias, informes y mapa de calor. El recorrido Chromium importa dos convocatorias sintéticas y comprueba la variación de Explicaciones en la vista y el CSV.

La primera ejecución de Chromium detectó que el localizador de la prueba buscaba una fila desde una raíz DOM anidada. Se corrigió para localizarla por el encabezado de indicador y verificar sus tres celdas numéricas.

## Pendientes

- Política institucional de acceso y exportación para un futuro uso real.
- Comparabilidad curricular y de población entre convocatorias. Las variaciones se interpretan de forma descriptiva.
- Evaluar la protección ante inferencias al combinar filtros antes del uso real. Los umbrales y ponderaciones siguen siendo provisionales.
- La vista de impresión utiliza el navegador y la configuración permanece en sesión.

## Segundo incremento TEST · Informe individual por materia

El módulo «Informes y copias» permite seleccionar una convocatoria y una asignación activa de docente ficticio, materia, curso, grupo y nivel lingüístico, cuando corresponda. Se reutilizan las métricas y la cobertura atribuida del panel individual. Con menos de 10 participantes distintos se ocultan el tamaño de muestra, la media, la favorabilidad y la cobertura del indicador. La tabla y el CSV presentan la misma evidencia descriptiva. El informe excluye identificadores de alumnado, aportaciones tutoriales, comparativas de grupos, comentarios y calificaciones EvCoGSE.

La regresión comprueba paridad con el panel, supresión por muestra, rechazo de datos REAL y de asignaciones incompatibles, cobertura disponible y retirada del informe al anular el lote. El recorrido Chromium verifica el CSV descargado.

Con este incremento se completa el alcance técnico TEST del 4.7. La política institucional de consulta, impresión y exportación con datos reales sigue pendiente.
