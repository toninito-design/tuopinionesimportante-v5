# Fase 4.1 — Auditoría técnica y funcional (revisión inicial)
Estado: bloquea producción. Revisión estática de los puntos de integración; no auditoría exhaustiva ni prueba de navegador.

## Hallazgos prioritarios
| ID | Prioridad | Hallazgo | Criterio de cierre |
|---|---|---|---|
| A01 | P0 | individual-view genera registros sintéticos marcados REAL para satisfacer evidence.js | Modo explícito, TEST nunca convertido a REAL; pruebas de aislamiento |
| A02 | P0 | import-staging permite evaluar contexto con campos duplicados bloqueados | Rechazar fila con identidad/itinerario ambiguo antes de atribuir |
| A03 | P0 | Identificadores repetidos entre filas/lotes pueden dividir una identidad entre grupos | Clave de participante definida por convocatoria/curso, cuarentena de conflictos y huella de importación |
| A04 | P0 | evidence.js acepta prefijos de materia por regex, no por diccionario curricular; nivel no lingüístico no validado | Validación exacta de destino y asignación |
| A05 | P0 | Repositorio público; no autenticación, persistencia ni autorización efectiva | Revisión de visibilidad e histórico, diseño y aprobación institucional de seguridad |
| A06 | P1 | test-store solo expone resúmenes; dashboards, informes y vistas usan generadores independientes | Fuente TEST común, filtros coherentes, pruebas extremo a extremo |
| A07 | P1 | individual-panel usa startsWith para materia, riesgo de coincidencia con códigos compuestos | Comparar prefijo completo antes del último guion bajo |
| A08 | P1 | dpt-evidence consulta pregunta Forms por código destino | Validar mediante correspondencias y contexto curricular |
| A09 | P1 | configuración admite grupo libre y no conserva instantáneas inmutables | Validar grupo/nivel y congelar asignaciones por lote |
| A10 | P1 | CSP style-src self impide estilos inline en vistas | Clases CSS externas y pruebas navegador |
| A11 | P1 | Umbral n>=10 no protege por sí solo contra diferencias, intersecciones y exportaciones | Política de divulgación validada, pruebas de inferencia |
| A12 | P1 | Importación CSV parcial; sin XLSX, revisión de incidencias ni restauración | Flujo completo con validación y pruebas |
| A13 | P2 | Interfaz básica, cabecera antigua, sin impresión dedicada | Diseño corporativo y accesibilidad |
| A14 | P1 | Matriz DPT/EvCoGSE provisional, metas e IAT pendientes de aprobación | Validación documental y pedagógica |
| A15 | P1 | Voz del alumnado solo etiquetas sintéticas; sin tratamiento de texto real | Protocolo de revisión, privacidad y clasificación validado |
| A16 | P1 | Participación basada en respuestas válidas, no entregas verificadas; censo ficticio | Definir unidad, denominador y cobertura |
| A17 | P1 | Informes parciales; CSV e impresión, no XLSX/PDF corporativo ni restauración | Exportación coherente con permisos y datos comunes |

## Orden de ejecución
1. A01–A04: aislamiento y atribución antes de conectar datos.
2. A06–A09: contrato de datos TEST y flujo importación a resultados.
3. A12/A16: importación y participación.
4. A14/A15/A17: validación pedagógica e informes.
5. A10/A13: interfaz y pruebas de navegador.
6. A05/A11: requisitos de producción, en paralelo desde el inicio; no introducir datos reales hasta aprobación.

## Alcance
Los 15 módulos tienen entrada de navegación; ello no implica que estén completos. Las pruebas unitarias no prueban autorización, privacidad ni funcionamiento del navegador. Mantener rama principal y aplicación histórica intactas.
