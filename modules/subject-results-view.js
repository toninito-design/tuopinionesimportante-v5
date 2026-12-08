import curriculum from '../config/curriculum.js';
import indicators from '../config/indicadores.js';
import {d} from '../core/dictionary.js';
import {campaignCode,groupIdentities,subjects} from '../core/configuration.js';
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

const formatPercent=new Intl.NumberFormat('es-ES',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
const formatCourse=course=>course.replace(/^(\d+)(P|ESO|BAC)$/,(_,year,stage)=>
 year+'.º '+({P:'Primaria',ESO:'ESO',BAC:'Bachillerato'}[stage]));

function distributionCell(cell,result,hasData){
 if(!result){
  cell.textContent=hasData?'Evidencia insuficiente':'Sin datos';
  return;
 }
 const bar=el('div'),detail=el('small');
 bar.className='subject-stack';
 const percentages=result.counts.map(count=>count/result.ratings);
 const breakdown=percentages.map((share,index)=>answers[index]+': '+formatPercent.format(share)).join(' · ');
 bar.setAttribute('role','img');
 bar.setAttribute('aria-label',breakdown);
 bar.title=breakdown;
 for(const [index,share] of percentages.entries()){
  if(!share)continue;
  const segment=el('span');
  segment.className='answer-'+index;
  segment.style.flexGrow=String(share);
  bar.append(segment);
 }
 detail.replaceChildren(...percentages.map((share,index)=>{
  const key=el('span',formatPercent.format(share));
  key.className='answer-'+index;
  key.title=answers[index];
  return key;
 }));
 detail.className='subject-stack-values';
 const favorable=formatPercent.format(percentages[2]+percentages[3]);
 cell.append(el('strong',favorable+' favorable'),bar,detail,el('small',result.participants+' participantes'));
}

function overviewLegend(){
 const legend=el('div'),key=el('ul');
 legend.className='analysis-legend subject-overview';
 for(const [index,answer] of answers.entries()){
  const entry=el('li',answer);
  entry.className='answer-'+index;
  key.append(entry);
 }
 legend.append(el('p','Cada barra reparte las respuestas en cuatro categorías. La favorabilidad suma Bastante y Mucho. Se necesitan al menos 10 participantes distintos en cada resultado.'),key);
 return legend;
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
 const courseFilter=select(filters,'Curso');
 const detailButton=el('button','Por dimensión'),overviewButton=el('button','Todas por curso y grupo');
 const views=el('div');
 views.className='dashboard-course-controls';
 views.append(detailButton,overviewButton);
 let overview=false;
 for(const id of campaigns)campaign.append(new Option(campaignCode(id),id));
 for(const name of stages)stage.append(new Option(name,name));
 const intro=el('p','Distribución de valoraciones válidas de todos los grupos. Se necesitan al menos 10 participantes distintos para mostrar un resultado.');
 root.append(views,filters,intro,out);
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
  detailButton.setAttribute('aria-pressed',String(!overview));
  overviewButton.setAttribute('aria-pressed',String(overview));
  dimension.parentElement.hidden=overview;
  courseFilter.parentElement.hidden=!overview;
  intro.hidden=overview;
  if(overview){renderOverview();return;}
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

 function renderOverview(){
  const prefix=subject.value+'_';
  const byCourse=new Map();
  for(const course of allowedCourses()){
   const codes=new Set(d.mappings.filter(m=>m.Curso===course&&m['Código destino'].startsWith(prefix)).map(m=>m['Código destino'].slice(prefix.length)));
   if(codes.size)byCourse.set(course,availableDimensions.filter(item=>codes.has(item.Código)));
  }
  const previous=courseFilter.value;
  courseFilter.replaceChildren(new Option('Todos los cursos',''),...[...byCourse.keys()].map(course=>new Option(formatCourse(course),course)));
  if(byCourse.has(previous))courseFilter.value=previous;
  if(!byCourse.size){
   out.append(el('p','Esta materia no tiene dimensiones en la etapa seleccionada.'));
   return;
  }
  out.append(overviewLegend());
  const selected=rows.filter(row=>row.campaign===campaign.value&&row.code.startsWith(prefix));
  for(const [course,dimensions] of byCourse){
   if(courseFilter.value&&courseFilter.value!==course)continue;
   const section=el('section'),wrap=el('div'),table=el('table');
   const groupCodes=[...new Set(groupIdentities(course).map(g=>g.GRUPO_REF))].sort();
   const columns=[['Curso completo',null],...groupCodes.map(group=>['Grupo '+group,group])];
   const header=table.createTHead().insertRow(),body=table.createTBody();
   for(const name of ['Dimensión',...columns.map(([label])=>label)]){
    const th=el('th',name);
    th.scope='col';
    header.append(th);
   }
   for(const {Código:code,Dimensión:label} of dimensions){
    const line=body.insertRow(),th=el('th',code+' · '+label);
    th.scope='row';
    line.append(th);
    const matching=selected.filter(row=>row.course===course&&row.code===prefix+code);
    for(const [,group] of columns){
     const filtered=group===null?matching:matching.filter(row=>row.group===group);
     const result=subjectDistribution(filtered,{campaign:campaign.value,subjectCode:subject.value,code,course});
     distributionCell(line.insertCell(),result,filtered.length>0);
    }
   }
   section.className='subject-overview';
   section.setAttribute('aria-label',formatCourse(course));
   wrap.className='analysis-table-scroll';
   wrap.append(table);
   section.append(el('h3',formatCourse(course)),wrap);
   out.append(section);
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
 detailButton.onclick=()=>{overview=false;draw();};
 overviewButton.onclick=()=>{overview=true;draw();};
 courseFilter.onchange=draw;
 campaign.onchange=draw;
 stage.onchange=refreshSubjects;
 subject.onchange=refreshDimensions;
 dimension.onchange=draw;
 refreshSubjects();
}
