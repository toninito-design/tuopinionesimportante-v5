# Ensayo de copia y restauración · V5 TEST

El ensayo comprueba que se puede recuperar la revisión de informes sintéticos y su auditoría en una base SQLite independiente. La copia contiene la instantánea y los eventos que existían en el momento de copiar. Las cuentas se configuran en un archivo aparte y las sesiones viven en memoria.

## Procedimiento local

Usa una carpeta privada existente y rutas nuevas para la copia y la restauración.

```sh
node server/test-service.js backup /ruta/privada/informes-test.sqlite /ruta/privada/copia-test.sqlite
node server/test-service.js restore /ruta/privada/copia-test.sqlite /ruta/privada/restaurada-test.sqlite
node server/test-service.js serve /ruta/privada/restaurada-test.sqlite /ruta/privada/cuentas-test.json
```

Los comandos muestran la revisión y el número de eventos de auditoría. Comprueba que coinciden entre la copia y la restauración. En el servicio restaurado, abre un informe TEST y compáralo con el informe de la revisión copiada. Si el destino existe, utiliza otro nombre. El procedimiento valida la copia antes de publicarla y conserva los archivos de origen.

`npm run test:pilot` reproduce la copia y restauración de principio a fin. Compara los datos recuperados con la instantánea de origen y cada evento de auditoría con el registro capturado antes de copiar. Comprueba que un evento posterior queda fuera de la restauración y que se rechazan una copia dañada y la sustitución de un destino existente.

## Evidencia para la revisión institucional

| Campo | Qué registrar |
| --- | --- |
| Responsable y fecha | Cargo que realizó la restauración y momento de la prueba |
| Revisión y auditoría | Identificador de la revisión y eventos de la copia y de la restauración |
| Informe de control | Convocatoria, tipo de informe y resultado comparado |
| Resultado | Aceptado, repetir o bloquear, con las incidencias observadas |

## Custodia y conservación acordadas

El cargo DOP custodia las copias. Se conservan durante un curso lectivo. La periodicidad, la ubicación de custodia y el procedimiento de eliminación se concretarán antes de utilizar datos reales. El ensayo y los comandos de este documento operan exclusivamente en TEST.
