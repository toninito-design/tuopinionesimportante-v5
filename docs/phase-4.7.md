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

- Informe individual y política institucional de acceso y exportación.
- Comparabilidad curricular y de población entre convocatorias. Las variaciones se interpretan de forma descriptiva.
- Evaluar la protección ante inferencias al combinar filtros antes del uso real. Los umbrales y ponderaciones siguen siendo provisionales.
- La vista de impresión utiliza el navegador y la configuración permanece en sesión.
