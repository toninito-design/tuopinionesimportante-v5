# Fase 5.0 · Pilotaje y validación final

## Resultado del pilotaje técnico TEST

Se partió de `55e877d` en la rama `feature/321-evidence-hardening`. La prueba `npm run test:pilot` genera dos CSV sintéticos de 2.º ESO, con diez participantes ficticios por convocatoria. Los CSV pasan por el importador V5. Se guardan 120 valoraciones en SQLite y se reabre la base antes de iniciar sesión. La prueba comprueba valores esperados en lugar de limitarse a contar respuestas HTTP correctas.

| Comprobación | Resultado local |
| --- | --- |
| Importación y persistencia | 2 convocatorias, 20 envíos y 120 valoraciones conservados tras reabrir SQLite |
| Resultados y comparativas | Favorabilidad de Explicaciones del 80 % al 100 %, diferencia de 20 puntos porcentuales |
| Participación | 10 envíos sobre 20 convocados en cada convocatoria, 50 % |
| Informe individual | ENG_PD01 con 100 % favorable, media 4/4, 10 participantes y 100 % de cobertura atribuida en la segunda convocatoria |
| Permisos | 9 cargos autenticados. Cada cargo descarga los 6 tipos de informe previstos |
| Auditoría | 54 descargas registradas y 9 denegaciones ante una convocatoria ajena al piloto |
| Cierre de sesión | 9 intentos posteriores de descarga rechazados |

El escenario forma parte de `npm test`. La suite de navegador verifica navegación, carga de CSV/XLSX, revisión de incidencias, supresión por muestra, voz del alumnado, exportaciones, anulación y descarga autenticada. El piloto automatizado cubre un curso y un grupo ficticios. Queda por realizar la validación humana de comprensión y utilidad de los informes.

El [ensayo de copia y restauración TEST](test-backup-restore.md) verifica la recuperación de la revisión y de la auditoría en una base independiente.

## Guion de validación institucional propuesto

El [material de revisión con el equipo](pilot-review/README.md) reúne los seis informes TEST, las tareas, las respuestas de referencia y el registro de la sesión.

| Paso | Responsable propuesto | Evidencia para aceptar |
| --- | --- | --- |
| Revisar una convocatoria de ejemplo y sus cifras de referencia | Dirección y DOP | Validación de denominadores, reglas de agregación e interpretación |
| Revisar los seis tipos de informe, incluido el informe individual | DOP, DOE y coordinaciones | Ejemplos interpretados correctamente y registro de incidencias de uso |
| Comprobar alta, baja y acceso de cuentas nominativas | Responsable técnico y Dirección | Acceso personal, registro de descarga y revocación comprobada |
| Acordar tratamiento, custodia, restauración y eliminación | Dirección y responsable de protección de datos | Entorno aprobado y comprobación de restauración |
| Autorizar un piloto con datos reales | Dirección | Alcance, fechas, responsables, criterios de aceptación y autorización registrados |

Los nueve cargos conservan la misma autorización de consulta y descarga decidida en 4.9. Antes de usar datos reales quedan por validar la capacidad de inferencia al cruzar filtros, la impresión, la identidad corporativa, el servicio autenticado por HTTPS, la gestión de bajas y la política de retención y copias. También queda por aprobar la taxonomía y los umbrales pedagógicos. Esta fase se ejecuta en TEST, sin publicar datos personales, generar calificaciones oficiales ni desplegar la aplicación.
