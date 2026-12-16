# Tu opinión es importante V5 — JVS
Base de desarrollo 3.2, independiente del histórico. Configuración extraída del Excel maestro V5; no contiene respuestas ni nombres. Los módulos de configuración son JavaScript estático para permitir una CSP sin conexiones fetch. Ejecutar `npm test` con Node. Para visualizar, servir la carpeta por HTTP local o GitHub Pages; no abrir index.html mediante file:// (módulos ES).

Implementado: catálogo de preguntas, correspondencias y reglas originales, identificación de grupos/niveles, normalización estricta de etiquetas, auditoría de cabeceras, estadística básica y esquema IndexedDB separado. Pendiente: ejecutar las condiciones curriculares y destinos, resolver alias de exportaciones TEST, importador XLSX, persistencia transaccional, matriz DPT/EvCoGSE, módulos analíticos y PDF, pruebas funcionales y publicación. No usar con datos reales todavía. Los módulos visibles pendientes son marcadores, no funcionalidades operativas.

El [servicio local de informes con permisos TEST](docs/phase-4.9.md) incorpora inicio de sesión, consulta, descarga autorizada y persistencia SQLite para instantáneas y auditoría sintéticas. La demostración estática se ejecuta por separado.

### Archivo local de la V5

Las convocatorias, plantillas de profesorado y tutorías importadas, censos y resultados confirmados se conservan en IndexedDB, en el perfil y origen del navegador. Se guardan los datos procesados y el nombre del archivo de resultados. El Excel original se conserva aparte. Una actualización de GitHub Pages en la misma URL mantiene el archivo local. Borrar los datos del sitio o cambiar de navegador, perfil o dispositivo puede dejarlo inaccesible.

En **Centro de importaciones → Archivo local de importaciones** se puede eliminar una selección de archivos de resultados, eliminar un curso académico completo o limpiar todos los datos de trabajo. El borrado por curso alcanza sus convocatorias, profesorado, tutorías, censos y aportaciones. Los borrados requieren confirmación y sus efectos se conservan al recargar.

### Resultados de participación

El censo de convocados de cada grupo se edita en **Datos y configuración → Participación**. En **Análisis → Resultados de participación** se comparan los porcentajes del centro, las etapas, los cursos y sus grupos en una misma vista. Los agregados dividen la suma de envíos identificables entre la suma de los censos de los grupos con porcentaje disponible. Las tarjetas marcan cuándo falta cobertura de grupos.

En **Dashboard ejecutivo → Análisis dashboard**, selecciona una convocatoria y un curso. El primer gráfico agrupa las valoraciones de materia del curso y la segunda tabla compara los grupos por dimensión con la misma ponderación.

En **Resultados por materia → Todas por curso y grupo**, se muestran en una página las dimensiones aplicables a cada curso. Las barras apiladas conservan las cuatro categorías de respuesta y permiten comparar el conjunto del curso con los grupos lado a lado. El filtro **Curso** permite concentrar la vista en un nivel.

En **Resultado profesorado → Todas las dimensiones por docente**, elige una convocatoria, un docente y una de sus materias. El gráfico de cada dimensión compara el conjunto de sus valoraciones con sus resultados por curso y grupo; quienes compartan materia y curso se distinguen por la atribución docente.

**Resultado tutoría** incluye **Todas las preguntas por tutor** y **Comparar tutorías**. Los selectores identifican cada tutoría por curso, grupo y, si figura en la hoja Tutorías del Excel maestro, por el nombre del tutor o tutora. Las valoraciones del bloque común siguen vinculadas al curso y grupo.

**Análisis → Resultados globales** muestra las preguntas de organización y hábitos de estudio, proyectos de centro, orientación y valoración global por centro, etapa, curso o grupo. Las respuestas categóricas se conservan en el archivo local junto a su importación. Para importaciones de Forms anteriores, la vista recupera las respuestas de las filas que ya quedaron guardadas para el remapeo. Estas respuestas se mantienen fuera de los indicadores docentes.

En **Evaluación competencial GSE**, el informe se filtra por convocatoria y docente e integra todas sus materias, cursos y grupos con valoraciones atribuidas. Cada indicador pondera por participante y muestra cobertura contrastada por contexto. El informe agrupa cuatro comportamientos, seis responsabilidades y tres actividades DPT, sin calificación oficial ni nota global.

Las metas de favorabilidad del perfil EvCoGSE se editan por indicador, docente y convocatoria. Se guardan en el navegador. La lectura de la meta requiere cobertura confirmada de al menos el 80 % en los contextos con valoraciones. La diferencia se puede consultar como dato descriptivo cuando la cobertura precisa contraste.

**Descargar PDF**, dentro del perfil EvCoGSE, genera en el navegador un resumen A4 para la entrevista del docente seleccionado. Incluye hasta dos indicadores distintos por apartado, prioriza la cobertura confirmada y muestra la meta vigente, participantes y una frase de contraste. El documento se genera a partir del informe local.

**Acción tutorial** reúne cuatro aspectos observables y sus referencias DPT en un informe por convocatoria, tutor, curso y grupo. Los resultados docentes solo se contrastan con valoraciones atribuidas a esa persona en ese mismo grupo. Las metas se guardan por tutoría y convocatoria y se incluyen con los resultados y la cobertura en el PDF para la entrevista.

En **Evaluación competencial GSE** y **Acción tutorial** se puede iniciar un plan desde la evidencia. **Planes de acción** conserva borradores y acuerdos en el navegador, con punto de partida, objetivo, actuación, responsable, fechas, evidencia y notas de revisión. Liderazgo exige evidencia independiente de transferencia. Los borradores por materia siguen disponibles en una sección desplegable.

La portada permite seleccionar **Devesa Elche**, **Julio Verne School** o **Devesa Carlet**. JVS abre el diccionario y el archivo local existentes en el mismo navegador. Elche y Carlet quedan pendientes y sus entradas no abren el archivo de JVS. El nombre del centro activo se muestra en el encabezado y en el resultado de prevalidación.

En **Informes y copias → Ejecutivo**, el informe incluye una lectura global, el desglose por ámbito y las gráficas de favorabilidad y media de cada dimensión. La síntesis global da el mismo peso a cada dimensión disponible. La vista impresa incorpora las gráficas y el CSV conserva la tabla de resultados.

En **Informes y copias → Acción tutorial** se muestran favorabilidad, media y participantes de cada pregunta. La lectura global promedia las preguntas TU01–TU04 con datos suficientes. TU05, sobre los canales de ayuda del centro, aparece por separado. El PDF incluye las gráficas y el CSV contiene el detalle por pregunta.

En **Informes y copias → Participación**, los gráficos muestran el total seleccionado y el desglose por etapa, curso y grupo. El porcentaje total divide la suma de envíos identificables entre la suma de convocados de los grupos con porcentaje calculable. El informe indica cuántos grupos fueron incluidos y la tabla conserva el detalle para el CSV.

En **Informes y copias → Individual por materia**, cada ficha combina el código, el nombre del indicador y la pregunta del Forms, con gráficas de favorabilidad y media cuando hay datos. Las fichas aparecen también al imprimir o guardar el informe en PDF.

**Tutoriales** reúne documentos de consulta de la V5. Para incorporar un PDF, añádelo a `assets/tutoriales/` y registra su título, descripción y nombre de archivo en `config/tutoriales.js`.
