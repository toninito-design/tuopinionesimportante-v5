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

El escenario forma parte de `npm test`. La suite de navegador verifica navegación, carga de CSV/XLSX, revisión de incidencias, supresión por muestra, voz del alumnado, exportaciones, anulación y descarga autenticada. El piloto automatizado cubre un curso y un grupo ficticios.

El [ensayo de copia y restauración TEST](test-backup-restore.md) verifica la recuperación de la revisión y de la auditoría en una base independiente.

## Validación departamental y custodia

El guion de revisión se completó en todos los departamentos con resultado favorable y el visto bueno de los nueve cargos, según la confirmación recibida el 7 de diciembre de 2026. El [material de revisión con el equipo](pilot-review/README.md) recoge los seis informes TEST, las tareas y las respuestas de referencia.

La custodia de las copias corresponde al **cargo DOP**. El plazo de conservación es de **un curso lectivo**. La periodicidad de las copias y el procedimiento de eliminación están pendientes de concretar.

## Condiciones para el piloto con datos reales

| Pendiente | Responsable propuesto | Evidencia para aceptar |
| --- | --- | --- |
| Comprobar alta, baja y acceso de cuentas nominativas | Responsable técnico y Dirección | Acceso personal, registro de descarga y revocación comprobada |
| Acordar las operaciones de custodia y la eliminación | DOP y responsable de protección de datos | Ubicación de custodia, periodicidad y eliminación documentadas |
| Autorizar un piloto con datos reales | Dirección | Entorno, alcance, fechas, responsables, criterios de aceptación y autorización registrados |

Los nueve cargos conservan la misma autorización de consulta y descarga decidida en 4.9. Antes de usar datos reales quedan por validar la capacidad de inferencia al cruzar filtros, la impresión, la identidad corporativa, el servicio autenticado por HTTPS y la gestión de bajas. También queda por aprobar la taxonomía y los umbrales pedagógicos para uso real. Esta fase se ejecuta en TEST, sin publicar datos personales, generar calificaciones oficiales ni desplegar la aplicación.
