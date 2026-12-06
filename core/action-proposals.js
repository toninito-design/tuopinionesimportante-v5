// Editable proposals, not official agreements or competency grades.
export const templates={
 PD01:['comprensión de las explicaciones','Revisar la estructura y claridad de las explicaciones','Observación de aula'],
 PD02:['atención a dudas durante la clase','Reforzar el acompañamiento durante las tareas','Registro de observación'],
 AC01:['uso de estructuras cooperativas','Revisar la aplicación de estructuras Kagan','Programaciones y observación'],
 CP01:['actividades de reflexión y argumentación','Incorporar actividades de justificación de respuestas','Producciones del alumnado'],
 MA03:['aplicación práctica y aportación de ideas','Diseñar tareas de aplicación a situaciones reales','Muestras de tareas'],
 PL01:['comunicación anticipada de tareas y pruebas','Revisar la anticipación de tareas y pruebas','Planificación'],
 EV03:['orientación y feedback','Revisar la claridad y utilidad del feedback','Tareas corregidas'],
 PE01:['ayuda ante dificultades','Reforzar el apoyo durante las actividades','Seguimiento pedagógico'],
 AP02:['comprensión y utilidad percibida','Explicitar la finalidad de las tareas','Observación y producciones'],
 PE03:['confianza para preguntar','Facilitar espacios seguros para plantear dudas','Observación de aula'],
 CD04:['utilidad percibida de la tecnología','Revisar la finalidad pedagógica de las herramientas','Muestras de actividades'],
 CL01:['práctica lingüística percibida','Revisar las oportunidades de práctica lingüística','Observación de aula'],
 CL06:['expresión oral','Ampliar oportunidades de expresión oral','Producciones orales'],
 CL07:['comprensión de textos y mensajes','Revisar actividades de comprensión','Producciones del alumnado'],
 TU01:['actividades tutoriales','Revisar la programación tutorial','Seguimiento del PAT'],
 TU02:['utilidad de la tutoría','Revisar la conexión con necesidades del grupo','Seguimiento del PAT'],
 TU03:['escucha tutorial','Revisar los espacios de escucha','Seguimiento tutorial'],
 TU04:['convivencia del grupo','Reforzar actividades de cohesión','Seguimiento del PAT'],
 TU05:['conocimiento de canales de ayuda','Clarificar los canales de ayuda del centro','Comunicación institucional']
};
export function proposal(metric){
 if(!metric||metric.suppressed||!Number.isFinite(metric.favorable)||metric.favorable<0||metric.favorable>100||!Number.isInteger(metric.n)||metric.n<10)return null;
 const code=metric.code.split('_').at(-1),t=templates[code];if(!t)return null;
 const p=metric.favorable;
 return {code:metric.code,scope:code==='TU05'?'institutional':code.startsWith('TU')?'course_group':'subject',evidence:'El '+p.toFixed(1)+' % de respuestas válidas valora favorablemente: '+t[0]+' (n='+metric.n+').',priority:p>=75?'consolidation':p>=60?'development':'priority_review',action:p>=75?'Consolidar y contrastar la práctica observada: '+t[0]:t[1],followUp:t[2],owner:null,dueDate:null,target:null,status:'draft',officialGrade:null};
}
