# Fase 4.4 — revisión de cierre TEST

Base validada: c1bf328. CI general 47689166259 y Chromium 47689166388. La ampliación de pruebas de paridad está pendiente de CI.

## Alcance
- 14 indicadores de materia, seis ámbitos organizativos provisionales, sin índice global.
- Favorabilidad 3–4, media 1–4, tres ponderaciones explícitas. Participante único por curso e identificador; grupo ponderado por valoraciones dentro de cada grupo.
- Comparativas individuales descriptivas; alertas condicionadas a cobertura atribuida y muestra mínima. Objetivos y umbrales provisionales.
- Dashboard ejecutivo e informes ejecutivos/etapa con selector comparten executiveIndicators. CSV conserva precisión numérica; pantalla redondea.
- Acción tutorial separada; no calificación EvCoGSE automática.

## Hallazgos pendientes
| ID | Hallazgo | Tratamiento |
|---|---|---|
| P44-01 | API de informes sin weight mantiene cálculo legado; tendencias y otros paneles no unificados | Unificar en 4.7; no afirmar paridad universal |
| P44-02 | Cobertura atribuida conservadora bloquea grupos lingüísticos mixtos | Completar instantánea de identidad curricular antes de activar alertas |
| P44-03 | Cobertura de referencias no validada | Comparativas descriptivas, sin alertas contextuales automáticas |
| P44-04 | Umbrales 10/80/75/60 y ponderaciones no aprobados | Validación pedagógica previa a piloto |
| P44-05 | Supresión simple no protege frente a diferencias entre filtros | Privacidad y autorización antes de REAL |
| P44-06 | Persistencia temporal; PDF por impresión; informe individual pendiente | 4.7/4.9 |
| P44-07 | Agregación depende de validación previa del almacén; grupos sin valoraciones no entran en ponderación | Documentar denominador y reforzar contrato |
| P44-08 | Solo Chromium y datos sintéticos | Ampliar pruebas antes de piloto |

No se autoriza producción ni tratamiento de datos reales. Cierre técnico condicionado a CI de la ampliación. La fase 4.5 debe conservar revisión humana, trazabilidad y separación de percepción, DPT y EvCoGSE.
