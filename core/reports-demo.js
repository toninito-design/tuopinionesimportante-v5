import {executiveDemo,demoRows} from './executive-demo.js';
import {participation,demoRoster} from './analysis-demo.js';
import {trends} from './trends-demo.js';
export function reportDemo({type,campaign='DEMO-2',stage='Todas'}){
 if(!['DEMO-1','DEMO-2'].includes(campaign)||!['Todas','Primaria','ESO','Bachillerato'].includes(stage))throw Error('Filtro TEST inválido');
 const rows=demoRows(),r=executiveDemo(rows,{campaign,stage});
 let headers,body;
 if(type==='executive'||type==='stage'){
 headers=['Indicador','Favorabilidad %','Media / 4','Participantes'];
 body=r.dimensions.map(m=>[m.label,m.favorable,m.mean,m.n]);
 }else if(type==='tutorial'){
 headers=['Indicador','Favorabilidad %','Participantes'];body=r.tutorial.map(m=>[m.code,m.favorable,m.n]);body.push(['IAT',r.iat,null]);
 }else if(type==='participation'){
 const courses=new Set(rows.filter(x=>stage==='Todas'||x.stage===stage).map(x=>x.course));
 headers=['Curso','Grupo','Convocados ficticios','Participantes','Participación %'];body=participation(rows,demoRoster(),campaign).filter(x=>courses.has(x.course)).map(x=>[x.course,x.group,x.expected,x.responded,x.rate]);
 }else if(type==='trends'){
 if(campaign!=='DEMO-2')throw Error('Tendencias requiere DEMO-2');
 const t=trends(rows,{previous:'DEMO-1',current:campaign,stage});headers=['Indicador','Anterior %','Actual %','Variación pp'];body=[...t.dimensions,t.tutorial].map(x=>[x.label,x.previous,x.current,x.change]);
 }else throw Error('Informe no disponible');
 return {version:1,mode:'TEST',type,campaign,stage,notice:'Datos sintéticos. No constituye evaluación oficial. Umbrales provisionales.',headers,body};
}
export function reportCSV(r){
 if(r.mode!=='TEST')throw Error('Solo TEST');
 const cell=v=>{let s=v==null?'':String(v);if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return '\uFEFF'+[[r.notice],['Convocatoria',r.campaign],['Etapa',r.stage],r.headers,...r.body].map(row=>row.map(cell).join(';')).join('\r\n');
}
