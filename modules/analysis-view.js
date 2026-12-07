import {campaignCode} from '../core/configuration.js';
import {userMessage} from './user-message.js';
import {getConfiguration} from './configuration-view.js';
import {groupIdentities} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {testStore} from '../core/test-store.js';
import {participation,heatmap} from '../core/analysis-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderAnalysis(root,section){
 root.append(el('p','Resultados y participación de los archivos importados en esta sesión.'));
 const campaign=el('select');for(const v of [...new Set(getConfiguration().campaigns.map(x=>x.id))])campaign.append(new Option(campaignCode(v),v));const out=el('div');root.append(campaign,out);if(section==='Participación'){const course=el('select'),group=el('select'),expected=el('input'),save=el('button','Guardar censo'),msg=el('p');for(const c of Object.keys(d.courses))course.append(el('option',c));const groups=()=>group.replaceChildren(...[...new Set(groupIdentities(course.value).map(g=>g.GRUPO_REF))].map(g=>el('option',g)));course.onchange=groups;groups();expected.type='number';expected.min='1';expected.max='1000';expected.placeholder='Convocados';save.onclick=()=>{try{testStore.setCensus({campaign:campaign.value,course:course.value,group:group.value,expected:Number(expected.value)});msg.textContent='Censo guardado';draw();}catch(e){msg.textContent=userMessage(e);}};root.insertBefore(course,out);root.insertBefore(group,out);root.insertBefore(expected,out);root.insertBefore(save,out);root.insertBefore(msg,out);}
 function draw(){out.replaceChildren();if(!campaign.value){out.append(el('p','Importa primero un lote.'));return;}const rows=testStore.records();const t=el('table');const header=t.insertRow();const add=(r,v,tag='td')=>{const c=el(tag,v);r.append(c);return c;};
 if(section==='Participación'){
 for(const h of ['Curso','Grupo','Convocados','Envíos identificables','Con evidencia válida','Participación identificable','Revisión'])add(header,h,'th');
 for(const m of participation(rows,testStore.roster(),campaign.value,testStore.submissions())){const r=t.insertRow();for(const v of [m.course,m.group,m.expected??'—',m.responded??'Protegido',m.valid??'Protegido',m.rate===null?'No disponible':m.rate.toFixed(1)+' %',m.review?'Envíos superiores al censo':'—'])add(r,v);}
 }else{
 const data=heatmap(rows,campaign.value);
 if(section==='Mapas de calor'){
 add(header,'Curso / grupo','th');for(const m of data[0]?.dimensions??[])add(header,m.code,'th');
 for(const g of data){const r=t.insertRow();add(r,g.course+' '+g.group);for(const m of g.dimensions){const c=add(r,m.suppressed?'—':m.favorable.toFixed(0)+' %');c.style.background=m.suppressed?'#e5e7eb':m.favorable>=75?'#c5e8d4':m.favorable>=60?'#f8e6ad':'#f3c3c3';c.style.color='#202020';c.title=m.label;}}
 }else{
 for(const h of ['Curso','Grupo','Dimensión','Favorabilidad','Media','Participantes'])add(header,h,'th');
 for(const g of data)for(const m of g.dimensions){const r=t.insertRow();for(const v of [g.course,g.group,m.label,m.suppressed?'Protegido':m.favorable.toFixed(1)+' %',m.mean?.toFixed(2)??'—',m.n??'—'])add(r,v);}
 }}
 const wrap=el('div');wrap.style.overflowX='auto';wrap.append(t);out.append(wrap,el('p','Umbrales provisionales: ≥75 % fortaleza; 60–<75 % mejora; <60 % prioridad. Gris: no disponible o protegido.'));
 }
 campaign.onchange=draw;draw();
}
