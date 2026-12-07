import {userMessage} from './user-message.js';
import {addCampaign,addAssignment,emptyConfiguration,subjects} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
let state=emptyConfiguration();
export const getConfiguration=()=>state;
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderConfiguration(root,section){
 root.append(el('p','La configuración es local y se pierde al recargar. Utiliza códigos ficticios.'));
 const fields={},form=el('div'),out=el('div'),msg=el('p');
 function field(k,label,values){const l=el('label',label+' '),n=el(values?'select':'input');if(values)for(const v of values)n.append(el('option',v));fields[k]=n;n.id='config-'+k;n.setAttribute('aria-label',label);l.htmlFor=n.id;l.append(n);form.append(l);return n;}
 const campaignMode=section==='Convocatorias e incidencias';
 if(campaignMode){field('id','Código').placeholder='DEMO-1';field('year','Curso académico').placeholder='2026/27';field('label','Descripción ficticia');}
 else {field('campaign','Convocatoria',state.campaigns.map(c=>c.id));const course=field('course','Curso',Object.keys(d.courses));const subject=field('subjectCode','Materia',subjects(course.value));course.onchange=()=>subject.replaceChildren(...subjects(course.value).map(v=>el('option',v)));field('group','Grupo');field('level','Nivel',['—','A','B','C']);field('teacher','Docente ficticio').placeholder='DEMO-T1';}
 const b=el('button','Añadir');root.append(form,b,msg,out);
 function draw(){const data=campaignMode?state.campaigns:state.assignments;out.replaceChildren(el('p',data.length+' registros'));const t=el('table');for(const r of data){const tr=t.insertRow();for(const v of Object.values(r))tr.insertCell().textContent=v??'—';}out.append(t);}
 b.onclick=()=>{try{const a=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));if(a.level==='—')a.level=null;state=campaignMode?addCampaign(state,a):addAssignment(state,a);msg.textContent='Registro añadido.';draw();}catch(e){msg.textContent=userMessage(e);}};
 draw();
}
