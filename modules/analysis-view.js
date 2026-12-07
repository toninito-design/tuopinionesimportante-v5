import {campaignCode} from '../core/configuration.js';
import {userMessage} from './user-message.js';
import {getConfiguration} from './configuration-view.js';
import {groupIdentities} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {testStore} from '../core/test-store.js';
import {participation,heatmap} from '../core/analysis-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
function renderGroupComparison(out,data){
 if(!data.length){
  out.append(el('p','Importa y conserva un lote de esta convocatoria para ver los resultados.'));
  return;
 }
 const byCourse=new Map();
 for(const entry of data){
  if(!byCourse.has(entry.course))byCourse.set(entry.course,new Map());
  byCourse.get(entry.course).set(entry.group,entry.dimensions);
 }
 out.append(el('p','Consulta el mismo indicador lado a lado. «Sin datos» indica que el grupo no tiene registros y «Protegido» que el indicador no alcanza la muestra mínima.'));
 const legend=el('div'),terms=el('dl');
 legend.className='analysis-legend';
 for(const [name,meaning] of [
  ['Favorabilidad','Porcentaje de valoraciones válidas de 3 o 4.'],
  ['Media / 4','Promedio de las valoraciones válidas, en una escala de 1 a 4.'],
  ['Participantes','Personas distintas con al menos una valoración válida para esa dimensión en ese grupo.']
 ]){
  terms.append(el('dt',name),el('dd',meaning));
 }
 legend.append(el('h4','Cómo leer la tabla'),terms);
 out.append(legend);
 for(const course of Object.keys(d.courses).filter(code=>byCourse.has(code))){
  const results=byCourse.get(course);
  const groups=[...new Set([...groupIdentities(course).map(g=>g.GRUPO_REF),...results.keys()])].sort();
  const dimensions=[...results.values()][0];
  const metricsByGroup=new Map([...results].map(([group,metrics])=>[group,new Map(metrics.map(m=>[m.code,m]))]));
  const table=el('table');
  table.className='group-comparison';
  table.setAttribute('aria-label',course);
  const head=table.createTHead(),heading=head.insertRow(),metricsHeader=head.insertRow();
  const dimension=el('th','Dimensión');
  dimension.rowSpan=2;
  dimension.scope='col';
  heading.append(dimension);
  for(const group of groups){
   const groupHeader=el('th','Grupo '+group);
   groupHeader.scope='colgroup';
   groupHeader.colSpan=3;
   heading.append(groupHeader);
   for(const name of ['Favorabilidad','Media / 4','Participantes']){
    const cell=el('th',name);
    cell.scope='col';
    metricsHeader.append(cell);
   }
  }
  const body=table.createTBody();
  for(const dimension of dimensions){
   const row=body.insertRow(),label=el('th',dimension.label);
   label.scope='row';
   row.append(label);
   for(const group of groups){
    const metric=metricsByGroup.get(group)?.get(dimension.code);
    const favorable=metric?metric.suppressed?'Protegido':metric.favorable.toFixed(1)+' %':'Sin datos';
    for(const value of [favorable,metric?.mean?.toFixed(2)??'—',metric?.n??'—']){
     row.insertCell().textContent=value;
    }
   }
  }
  const wrap=el('div');
  wrap.className='analysis-table-scroll';
  wrap.append(table);
  out.append(el('h3',course),wrap);
 }
}

export function renderAnalysis(root,section){
 root.append(el('p','Resultados y participación de los archivos importados en esta sesión.'));
 const campaign=el('select');for(const v of [...new Set(getConfiguration().campaigns.map(x=>x.id))])campaign.append(new Option(campaignCode(v),v));const out=el('div');root.append(campaign,out);if(section==='Participación'){const course=el('select'),group=el('select'),expected=el('input'),save=el('button','Guardar censo'),msg=el('p');for(const c of Object.keys(d.courses))course.append(el('option',c));const groups=()=>group.replaceChildren(...[...new Set(groupIdentities(course.value).map(g=>g.GRUPO_REF))].map(g=>el('option',g)));course.onchange=groups;groups();expected.type='number';expected.min='1';expected.max='1000';expected.placeholder='Convocados';save.onclick=()=>{try{testStore.setCensus({campaign:campaign.value,course:course.value,group:group.value,expected:Number(expected.value)});msg.textContent='Censo guardado';draw();}catch(e){msg.textContent=userMessage(e);}};root.insertBefore(course,out);root.insertBefore(group,out);root.insertBefore(expected,out);root.insertBefore(save,out);root.insertBefore(msg,out);}
 function draw(){out.replaceChildren();if(!campaign.value){out.append(el('p','Importa primero un lote.'));return;}const rows=testStore.records();if(section==='Resultados y dimensiones'){renderGroupComparison(out,heatmap(rows,campaign.value));return;}const t=el('table');const header=t.insertRow();const add=(r,v,tag='td')=>{const c=el(tag,v);r.append(c);return c;};
 if(section==='Participación'){
 for(const h of ['Curso','Grupo','Convocados','Envíos identificables','Con evidencia válida','Participación identificable','Revisión'])add(header,h,'th');
 for(const m of participation(rows,testStore.roster(),campaign.value,testStore.submissions())){const r=t.insertRow();for(const v of [m.course,m.group,m.expected??'—',m.responded??'Protegido',m.valid??'Protegido',m.rate===null?'No disponible':m.rate.toFixed(1)+' %',m.review?'Envíos superiores al censo':'—'])add(r,v);}
 }else{
 const data=heatmap(rows,campaign.value);
 add(header,'Curso / grupo','th');for(const m of data[0]?.dimensions??[])add(header,m.code,'th');
 for(const g of data){const r=t.insertRow();add(r,g.course+' '+g.group);for(const m of g.dimensions){const c=add(r,m.suppressed?'—':m.favorable.toFixed(0)+' %');c.style.background=m.suppressed?'#e5e7eb':m.favorable>=75?'#c5e8d4':m.favorable>=60?'#f8e6ad':'#f3c3c3';c.style.color='#202020';c.title=m.label;}}
 }
 const wrap=el('div');wrap.style.overflowX='auto';wrap.append(t);out.append(wrap,el('p','Umbrales provisionales: ≥75 % fortaleza; 60–<75 % mejora; <60 % prioridad. Gris: no disponible o protegido.'));
 }
 campaign.onchange=draw;draw();
}
