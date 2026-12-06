import {getConfiguration} from './configuration-view.js';
import {parseCSV,stageImport} from '../core/import-staging.js';
import {d} from '../core/dictionary.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderImports(root){
 root.append(el('p','Prevalidación local TEST. Utilizar exclusivamente archivos sintéticos con identificadores ficticios. No se guardan ni publican respuestas.'));
 const config=getConfiguration();const campaign=el('select');for(const c of config.campaigns){const o=el('option',c.id);campaign.append(o);}root.append(el('p','Convocatoria TEST'),campaign);const course=el('select');for(const c of Object.keys(d.courses))course.append(el('option',c));
 const delimiter=el('select');for(const [v,t] of [[';','Punto y coma'],[',','Coma'],['\t','Tabulador']]){const o=el('option',t);o.value=v;delimiter.append(o);}
 const file=el('input');file.type='file';file.accept='.csv,.tsv';const b=el('button','Prevalidar archivo TEST'),out=el('div');
 root.append(el('p','Curso'),course,el('p','Separador'),delimiter,file,b,out);
 b.onclick=async()=>{out.replaceChildren();try{if(!file.files[0])throw Error('Seleccionar archivo');if(file.files[0].size>5000000)throw Error('Archivo demasiado grande');const [headers,...rows]=parseCSV(await file.files[0].text(),delimiter.value);if(!headers||headers[0]!=='DEMO_ID')throw Error('La primera columna debe ser DEMO_ID');if(rows.some(r=>!/^DEMO-[0-9]+$/.test(r[0])))throw Error('Solo identificadores sintéticos DEMO-n');const result=stageImport({course:course.value,campaign:campaign.value,mode:'TEST',headers,rows,assignments:config.assignments});out.append(el('p','Registros preparados: '+result.records.length),el('p','Incidencias: '+result.issues.length));const counts=new Map();for(const i of result.issues)counts.set(i.reason,(counts.get(i.reason)||0)+1);for(const [reason,n] of counts)out.append(el('p',reason+': '+n));out.append(el('p','Solo se atribuyen respuestas con una asignación inequívoca. No se guardan registros.'));}catch(e){out.append(el('p','No se ha completado la prevalidación: '+e.message));}};
}
