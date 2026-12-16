import {executiveIndicators,stageMatches,stages} from './executive-indicators.js';
import {executiveTutorial,demoRows} from './executive-demo.js';
import {participation,demoRoster} from './analysis-demo.js';
import {trends} from './trends-demo.js';
import {individualPanel,individualTestContexts} from './individual-panel.js';
import {attributedCoverage} from './attributed-coverage.js';

function individualReport(rows,submissions,answerStates,campaign,selection){
 if(!/^DEMO-[A-Z0-9-]+$/.test(campaign)||selection?.mode!=='TEST'||
    [...rows,...submissions,...answerStates].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId))){
  throw Error('Solo datos sintéticos TEST');
 }
 const context=individualTestContexts(rows).find(f=>f.campaign===campaign&&
  Object.keys(f).every(key=>f[key]===selection[key]));
 if(!context)throw Error('Selecciona una asignación docente TEST activa.');
 const body=individualPanel(rows,context).map(({metric})=>{
  const coverage=metric.suppressed?null:attributedCoverage(answerStates,submissions,rows,{...context,code:metric.code}).coverage;
  return [metric.code,metric.suppressed?'Evidencia insuficiente':'Disponible',metric.favorable,metric.mean,metric.n,coverage];
 });
 const {teacher,course,group,subjectCode,level}=context;
 return {
  version:1,mode:'TEST',type:'individual',campaign,stage:null,
  context:{teacher,course,group,subjectCode,level},
  notice:'Datos sintéticos. Informe descriptivo por materia, sin calificación oficial EvCoGSE.',
  headers:['Indicador','Disponibilidad','Favorabilidad %','Media / 4','Participantes','Cobertura atribuida %'],body
 };
}

export function reportContextRows(report){
 const context=report.context;
 if(!context)return [];
 return [['Docente ficticio',context.teacher],['Curso',context.course],['Grupo',context.group],
  ['Materia',context.subjectCode],...(context.level?[['Nivel lingüístico',context.level]]:[])];
}
export function reportDemo({type,campaign='DEMO-2',stage='Todas',rows=demoRows(),roster=demoRoster(),previous='DEMO-1',submissions=rows,weight='byRating',selection,answerStates=[],tutorialDetail=false}){
 if(type==='individual')return individualReport(rows,submissions,answerStates,campaign,selection);
 if(!(type==='participation'?[...rows,...roster,...submissions]:rows).some(r=>r.campaign===campaign)||!stages.includes(stage))throw Error('Filtro TEST inválido');
 let headers,body;
 if(type==='executive'||type==='stage'){
 headers=['Ámbito','Código','Indicador','Favorabilidad %','Media / 4','Participantes','Valoraciones'];body=executiveIndicators(rows,{campaign,stage,weight}).map(m=>[m.domain,m.code,m.label,m.favorable,m.mean,m.participants,m.ratings]);
 }else if(type==='tutorial'){
 const {tutorial,iat}=executiveTutorial(rows,{campaign,stage});
 if(!tutorialDetail){
  headers=['Indicador','Favorabilidad %','Participantes'];
  body=[...tutorial.map(m=>[m.code,m.favorable,m.n]),['IAT',iat,null]];
 }else{
  const labels=['Actividades realizadas','Utilidad de las tutorías','Escucha y confianza','Convivencia del grupo','Saber a quién acudir'];
  headers=['Ámbito','Código','Indicador','Favorabilidad %','Media / 4','Participantes'];
  body=tutorial.map((m,i)=>[m.code==='TU05'?'Canales de ayuda del centro':'Preguntas de tutoría',m.code,labels[i],m.favorable,m.mean,m.n]);
 }
 }else if(type==='participation'){
 const courses=new Set([...rows,...roster,...submissions].filter(x=>stageMatches(x.course,stage)).map(x=>x.course));
 headers=['Curso','Grupo','Convocados','Envíos identificables','Con evidencia válida','Participación %','Revisión'];body=participation(rows,roster,campaign,submissions).filter(x=>courses.has(x.course)).map(x=>[x.course,x.group,x.expected,x.responded,x.valid,x.rate,x.review?'Envíos superiores al censo':'—']);
 }else if(type==='trends'){
 if(previous===campaign||!rows.some(r=>r.campaign===previous))throw Error('Seleccionar convocatoria anterior distinta');
 const t=trends(rows,{previous,current:campaign,stage,weight});headers=['Indicador','Anterior %','Actual %','Variación pp'];body=[...t.dimensions,t.tutorial].map(x=>[x.label,x.previous,x.current,x.change]);
 }else throw Error('Informe no disponible');
 return {version:1,mode:'TEST',type,campaign,stage,weight:['executive','stage','trends'].includes(type)?weight:null,previous:type==='trends'?previous:null,notice:'Datos sintéticos. No constituye evaluación oficial. Umbrales provisionales.',headers,body};
}
export function reportCSV(r){
 if(r.mode!=='TEST')throw Error('Solo TEST');
 const cell=v=>{let s=v==null?'':String(v);if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return '\uFEFF'+[[r.notice],['Convocatoria',r.campaign],...(r.stage?[['Etapa',r.stage]]:[]),...reportContextRows(r),...(r.previous?[['Convocatoria anterior',r.previous]]:[]),...(r.weight?[['Ponderación',r.weight]]:[]),r.headers,...r.body].map(row=>row.map(cell).join(';')).join('\r\n');
}
