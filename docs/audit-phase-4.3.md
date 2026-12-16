# Auditoría 4.3 — Importación TEST

## Correcciones
- Correspondencia obligatoria entre evidencia y envío curricular.
- Rechazo de identidades contradictorias dentro de lote.
- Admisión de envíos sin evidencia.
- Informe de participación con grupos censados sin respuestas.
- Pruebas de exceso de censo, anulación y protección de muestras.

## Pendientes antes de cierre
- Ejecutar CI del nuevo test transversal y corregir regresiones.
- Validar XLSX válido con cadenas compartidas, inline, compresión y múltiples hojas en navegador; probar archivos dañados y límites.
- Verificar flujo de UI, cambios de archivo durante lectura asíncrona, CSP y exportación.
- Mostrar alerta de exceso de censo en UI e informe.
- Conciliar envíos excluidos y no identificables; no llamar participación total a participación identificable.
- Versionar diccionario y asignaciones, autenticación, persistencia, privacidad frente a diferencias e intersecciones.

No se autoriza producción ni datos reales. Rama de desarrollo exclusivamente TEST.
