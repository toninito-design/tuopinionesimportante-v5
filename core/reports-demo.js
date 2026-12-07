import {executiveIndicators,stageMatches,stages} from './executive-indicators.js';
import {executiveTutorial,demoRows} from './executive-demo.js';
import {participation,demoRoster} from './analysis-demo.js';
import {trends} from './trends-demo.js';
export function reportDemo({type,campaign='DEMO-2',stage='Todas',rows=demoRows(),roster=demoRoster(),previous='DEMO-1',submissions=rows,weight='byRating'}){
 if(!(type==='participation'?[...rows,...roster,...submissions]:rows).some(r=>r.campaign===campaign)||!stages.includes(stage))throw Error('Filtro TEST inválido');
 let headers,body;
 if(type==='executive'||type==='stage'){
 headers=['Ámbito','Código','Indicador','Favorabilidad %','Media / 4','Participantes','Valoraciones'];body=executiveIndicators(rows,{campaign,stage,weight}).map(m=>[m.domain,m.code,m.label,m.favorable,m.mean,m.participants,m.ratings]);
 }else if(type==='tutorial'){
 const r=executiveTutorial(rows,{campaign,stage});
 headers=['Indicador','Favorabilidad %','Participantes'];body=r.tutorial.map(m=>[m.code,m.favorable,m.n]);body.push(['IAT',r.iat,null]);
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
 return '\uFEFF'+[[r.notice],['Convocatoria',r.campaign],['Etapa',r.stage],...(r.previous?[['Convocatoria anterior',r.previous]]:[]),...(r.weight?[['Ponderación',r.weight]]:[]),r.headers,...r.body].map(row=>row.map(cell).join(';')).join('\r\n');
}
