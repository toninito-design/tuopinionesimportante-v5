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

## Autorización de Dirección y comprobación previa

Dirección dio el visto bueno al entorno y a las cuentas el 7 de diciembre de 2026 para continuar la preparación del piloto. Los identificadores solicitados son `Dirección`, `DOP`, `DOE`, `CoordPrim`, `CoordSECBAC`, `HabCom`, `Metodologica`, `TIC` e `Innovacion`. Se mantiene el permiso común de consulta y descarga de los seis tipos de informe. Las credenciales operativas se emitirán de forma individual por un canal privado, con sustitución de las contraseñas comunicadas previamente.

| Comprobación previa con datos sintéticos | Evidencia esperada |
| --- | --- |
| Identificar el entorno institucional y comprobar HTTPS | URL del entorno, acceso restringido y certificado válido |
| Alta y baja de las nueve cuentas | Cada identificador asignado a su titular, inicio de sesión comprobado y revocación verificada con una cuenta de prueba |
| Informes autorizados y auditoría | Consulta, descarga y registro del usuario en el entorno de destino |
| Copias y recuperación | Ubicación privada, revisión restaurada, periodicidad y eliminación documentadas. Custodia del DOP durante un curso lectivo |
| Decisión de inicio del piloto real | Convocatoria, fechas, alcance y comprobaciones previas registrados |

El servicio comprobado hasta ahora se ejecuta en TEST local. Queda por identificar el entorno institucional de destino y validar allí el acceso, la auditoría y la restauración. También quedan pendientes la impresión, el riesgo de inferencia al cruzar filtros, la taxonomía y los umbrales pedagógicos para uso real. El visto bueno de Dirección queda registrado. La activación técnica de las cuentas y la carga de datos reales siguen pendientes.
