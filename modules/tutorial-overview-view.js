import {campaignCode} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {indicator} from '../core/evidence.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration} from './workspace.js';
import {distributionCell,formatCourse,overviewLegend} from './subject-overview-chart.js';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

function filter(parent,name){
 const label=el('label',name+' '),input=el('select');
 input.setAttribute('aria-label',name);
 label.append(input);
 parent.append(label);
 return input;
}

function options(input,choices,empty){
 const previous=input.value;
 input.replaceChildren(...choices.map(({id,label})=>new Option(label,id)));
 if(choices.some(choice=>choice.id===previous))input.value=previous;
 if(!choices.length)input.append(new Option(empty,''));
 input.disabled=!choices.length;
}

function contextsFor(rows,tutors,campaign){
 const idFor=({course,group})=>course+'-'+group;
 const entries=new Map();
 for(const {course,group} of rows.filter(row=>row.campaign===campaign)){
  entries.set(idFor({course,group}),{course,group});
 }
 for(const tutor of tutors.filter(row=>row.campaign===campaign))entries.set(idFor(tutor),tutor);
 const courses=Object.keys(d.courses);
 return [...entries].map(([id,{course,group,tutor}])=>({
  id,course,group,label:formatCourse(course)+' · '+group+(tutor?' · '+tutor:' · Sin tutor asignado')
 })).sort((a,b)=>courses.indexOf(a.course)-courses.indexOf(b.course)||a.group.localeCompare(b.group,'es'));
}

function resultsTable(rows,campaign,questions,contexts){
 const table=el('table'),header=table.createTHead().insertRow(),body=table.createTBody();
 for(const label of ['Pregunta de tutoría',...contexts.map(context=>context.label)]){
  const cell=el('th',label);
  cell.scope='col';
  header.append(cell);
 }
 for(const question of questions){
  const line=body.insertRow(),title=el('th',question.code+' · '+question.es);
  title.scope='row';
  line.append(title);
  for(const {course,group} of contexts){
   const code=question.code;
   const cell=line.insertCell();
   if(!d.courses[course].some(item=>item.code===code)){
    cell.textContent='No aplica';
    continue;
   }
   const data=indicator(rows,{campaign,course,group,code,scope:'course_group',mode:'TEST'});
   const hasData=rows.some(row=>row.course===course&&row.group===group&&row.code===code);
   distributionCell(cell,data.n===null?null:{counts:data.distribution,ratings:data.n,participants:data.n},hasData);
  }
 }
 return table;
}

export function renderTutorialOverview(root,questions,compare){
 const {campaigns,tutors=[]}=getConfiguration();
 const rows=testStore.records().filter(row=>row.scope==='course_group');
 const controls=el('div'),out=el('div');
 controls.className='subject-result-filters';
 const campaign=filter(controls,'Convocatoria');
 const first=filter(controls,compare?'Primera tutoría':'Tutor y grupo');
 const second=compare?filter(controls,'Segunda tutoría'):null;
 options(campaign,campaigns.map(({id})=>({id,label:campaignCode(id)})),'Sin convocatorias');
 root.append(controls,el('p','El nombre procede de la hoja Tutorías del Excel de profesorado. Las respuestas corresponden al curso y grupo.'),overviewLegend(),out);
 let contexts=[];
 function refresh(){
  contexts=contextsFor(rows,tutors,campaign.value);
  options(first,contexts,'Sin tutorías disponibles');
  refreshComparison();
 }
 function refreshComparison(){
  if(second)options(second,contexts.filter(context=>context.id!==first.value),'Sin otra tutoría disponible');
  draw();
 }
 function draw(){
  out.replaceChildren();
  const selected=[first,second].filter(Boolean).map(input=>contexts.find(context=>context.id===input.value)).filter(Boolean);
  if(selected.length<(compare?2:1)){
   out.append(el('p',compare?'Se necesitan dos tutorías distintas en la convocatoria para comparar.':'Importa resultados de tutoría o la hoja Tutorías para elegir un grupo.'));
   return;
  }
  const title=compare?'Comparativa de tutorías':'Todas las preguntas de tutoría';
  const panel=el('section'),wrap=el('div');
  panel.className='subject-overview';
  panel.setAttribute('aria-label',title);
  wrap.className='analysis-table-scroll tutorial-overview';
  wrap.append(resultsTable(rows.filter(row=>row.campaign===campaign.value),campaign.value,questions,selected));
  panel.append(el('h3',title),wrap);
  out.append(panel);
 }
 campaign.onchange=refresh;
 first.onchange=refreshComparison;
 if(second)second.onchange=draw;
 refresh();
}
