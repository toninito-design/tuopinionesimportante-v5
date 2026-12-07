import curriculum from '../config/curriculum.js';
import indicators from '../config/indicadores.js';
import {d} from '../core/dictionary.js';
import {campaignCode,subjects} from '../core/configuration.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {subjectDistribution} from '../core/pedagogical-aggregation.js';
import {testStore} from '../core/test-store.js';

const answers=['Nada','Poco','Bastante','Mucho'];
const catalog=Object.values(curriculum).flat();
const extraNames={MAT_CIE:'Matemáticas (Ciencias)',MAT_CCSS:'Matemáticas aplicadas a las CCSS'};

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

function select(parent,name){
 const label=el('label',name+' '),control=el('select');
 control.setAttribute('aria-label',name);
 label.append(control);
 parent.append(label);
 return control;
}

function card(name,result){
 const panel=el('article');
 panel.className='subject-distribution';
 panel.append(el('h4',name));
 if(!result){
  panel.append(el('p','Evidencia insuficiente'));
  return panel;
 }
 panel.append(el('p',result.participants+' participantes · '+result.ratings+' valoraciones'));
 const list=el('ul');
 result.counts.forEach((count,index)=>{
  const fraction=100*count/result.ratings,percent=fraction.toFixed(1)+' %';
  const row=el('li'),bar=el('meter');
  bar.max=100;
  bar.value=fraction;
  bar.className='answer-'+index;
  bar.setAttribute('aria-label',name+' · '+answers[index]);
  bar.setAttribute('aria-valuetext',percent);
  row.append(el('span',answers[index]),bar,el('span',percent));
  list.append(row);
 });
 panel.append(list);
 return panel;
}

export function renderSubjectResults(root){
 const campaigns=[...new Set(testStore.list().map(batch=>batch.campaign))];
 if(!campaigns.length){
  root.append(el('p','Importa y conserva un lote de esta convocatoria para ver los resultados por materia.'));
  return;
 }
 const filters=el('div'),out=el('div');
 filters.className='subject-result-filters';
 const campaign=select(filters,'Convocatoria'),stage=select(filters,'Etapa');
 const subject=select(filters,'Materia'),dimension=select(filters,'Dimensión');
 for(const id of campaigns)campaign.append(new Option(campaignCode(id),id));
 for(const name of stages)stage.append(new Option(name,name));
 root.append(filters,el('p','Distribución de valoraciones válidas de todos los grupos. Se necesitan al menos 10 participantes distintos para mostrar un resultado.'),out);
 const rows=testStore.records();
 let availableDimensions=[];
 const allowedCourses=()=>Object.keys(d.courses).filter(course=>stageMatches(course,stage.value));

 function refreshSubjects(){
  const previous=subject.value;
  const courses=allowedCourses();
  const names=[...new Set(courses.flatMap(subjects))].map(code=>[
   code,extraNames[code]??catalog.find(entry=>entry.Código===code)?.Materia??code
  ]).sort((a,b)=>a[1].localeCompare(b[1],'es'));
  subject.replaceChildren(...names.map(([code,name])=>new Option(name,code)));
  if(names.some(([code])=>code===previous))subject.value=previous;
  refreshDimensions();
 }

 function refreshDimensions(){
  const previous=dimension.value;
  const courses=allowedCourses(),prefix=subject.value+'_';
  const codes=new Set(d.mappings.filter(m=>courses.includes(m.Curso)&&m['Código destino'].startsWith(prefix)).map(m=>m['Código destino'].slice(prefix.length)));
  availableDimensions=indicators.filter(item=>codes.has(item.Código));
  dimension.replaceChildren(...(availableDimensions.length?[
   ...availableDimensions.map(item=>new Option(item.Dimensión,item.Código)),
   new Option('Todas','all')
  ]:[]));
  if(availableDimensions.length&&(previous==='all'||availableDimensions.some(item=>item.Código===previous)))dimension.value=previous;
  draw();
 }

 function draw(){
  out.replaceChildren();
  if(!subject.value||!dimension.value){
   out.append(el('p','No hay dimensiones para los filtros seleccionados.'));
   return;
  }
  const selected=rows.filter(row=>stageMatches(row.course,stage.value));
  const all=dimension.value==='all';
  const dimensions=all?availableDimensions:availableDimensions.filter(item=>item.Código===dimension.value);
  for(const item of dimensions){
   const output=all?el('section'):out;
   if(all){
    output.setAttribute('aria-label',item.Dimensión);
    output.append(el('h3',item.Dimensión));
    out.append(output);
   }
   renderDimension(output,selected,item.Código,all);
  }
 }

 function renderDimension(output,selected,code,all){
  const filters={campaign:campaign.value,subjectCode:subject.value,code};
  const destination=filters.subjectCode+'_'+code;
  const courses=allowedCourses().filter(course=>d.mappings.some(m=>m.Curso===course&&m['Código destino']===destination));
  output.append(card('Conjunto de la selección',subjectDistribution(selected,filters)));
  for(const name of stages.slice(1)){
   const stageCourses=courses.filter(course=>stageMatches(course,name));
   if(!stageCourses.length)continue;
   const section=el(all?'div':'section'),grid=el('div');
   grid.className='subject-results-grid';
   for(const course of stageCourses){
    grid.append(card(course,subjectDistribution(selected,{...filters,course})));
   }
   section.append(el(all?'h4':'h3',name),grid);
   output.append(section);
  }
 }
 campaign.onchange=draw;
 stage.onchange=refreshSubjects;
 subject.onchange=refreshDimensions;
 dimension.onchange=draw;
 refreshSubjects();
}
