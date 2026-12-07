# Fase 4.9 · Seguridad, permisos y persistencia TEST

## Alcance incorporado

El servicio de informes autenticados se ejecuta en `127.0.0.1` y requiere Node.js 22 actualizado. Utiliza una base SQLite TEST para conservar el conjunto sintético de informes y la auditoría. La carga local recibe una instantánea validada por el almacén V5 y exige la revisión esperada. Una carga inválida u obsoleta mantiene la revisión anterior.

Cada cuenta ficticia tiene un cargo y permisos explícitos por convocatoria, etapa y tipo de informe. Un permiso de consulta requiere una concesión definida, y la descarga de CSV requiere además `download: true`. Para tendencias hacen falta permisos en ambas convocatorias. El servidor aplica el alcance al generar el informe con su propia copia de los datos. El registro recoge consultas, descargas y denegaciones de cuentas autenticadas.

Los cargos admitidos corresponden al listado institucional. Se crean cuentas individuales ficticias con credenciales aleatorias. El archivo de cuentas guarda verificadores scrypt con sal. Las sesiones son temporales, se invalidan al cerrar sesión o reiniciar el servicio y usan una cookie HttpOnly con SameSite estricto. HTTP se limita al bucle local para pruebas.

## Inicio local

Elige una carpeta privada fuera del repositorio para guardar cuentas, base de datos e instantáneas de prueba.

```sh
node server/test-service.js account /ruta/privada/cuentas-test.json DOP
node server/test-service.js load /ruta/privada/informes-test.sqlite /ruta/privada/lote-test.json 0
node server/test-service.js serve /ruta/privada/informes-test.sqlite /ruta/privada/cuentas-test.json
```

El primer comando genera una credencial TEST y un archivo con una cuenta sin permisos. Añade a `grants` una entrada por contexto autorizado. Ejemplo para una convocatoria ficticia presente en la instantánea:

```json
{"campaign":"DEMO-PILOTO","stage":"ESO","type":"tutorial","download":true}
```

La instantánea usa `{"mode":"TEST","batches":[...],"roster":[...]}`. Cada lote lleva `id`, `campaign`, `records` y, cuando estén disponibles, `submissions` y `answerStates` con el esquema normalizado de V5. Usa la revisión indicada por el comando de carga para la sustitución siguiente. La URL local aparece al iniciar el servicio. Las pruebas generan sus propias cuentas, permisos y lotes sintéticos.

## Decisiones para uso institucional

La V5 estática sigue siendo un banco de pruebas con datos sintéticos. Sus botones de exportación sirven a la demostración local. El flujo con permisos está en el servicio de informes y cubre los informes persistidos y su auditoría. Los planes, las metas, la voz del alumnado y la configuración editorial de la demo siguen en memoria.

La matriz real de lectura y exportación por cargo, el tratamiento de la impresión, la identidad corporativa con cuentas nominativas, HTTPS, la gestión de bajas y la política de retención y copias requieren una decisión institucional antes de un piloto con datos reales. También queda pendiente probar el riesgo de inferencia al cruzar filtros de informes.
