import {resultSummary,renderResultSummaries,writeResultSummaries} from './result-summary.js';
import {distributionFavorability,favorabilityBand} from './favorability-scale.js';
import {downloadPdf,textPdf} from './text-pdf.js';
import {campaignCode} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {indicator} from '../core/evidence.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration} from './workspace.js';
import {distributionCell,distributionSummary,formatCourse,overviewLegend} from './subject-overview-chart.js';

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
 const report=[];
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
  const results=[],scores=[],distributions=[];
  report.push({title:title.textContent,results,scores,distributions});
  for(const {course,group} of contexts){
   const code=question.code;
   const cell=line.insertCell();
   if(!d.courses[course].some(item=>item.code===code)){
    cell.textContent='No aplica';
    results.push(cell.textContent);
    scores.push(null);
    distributions.push(null);
    continue;
   }
   const data=indicator(rows,{campaign,course,group,code,scope:'course_group',mode:'TEST'});
   const hasData=rows.some(row=>row.course===course&&row.group===group&&row.code===code);
   const result=data.n===null?null:{counts:data.distribution,ratings:data.n,participants:data.n};
   distributionCell(cell,result,hasData);
   scores.push(distributionFavorability(result));
   distributions.push(result);
   results.push(result?distributionSummary(result):cell.textContent);
  }
 }
 return {table,report};
}

export function renderTutorialOverview(root,questions,compare){
 const {campaigns,tutors=[]}=getConfiguration();
 const rows=testStore.records().filter(row=>row.scope==='course_group');
 const controls=el('div'),out=el('div');
 controls.className='subject-result-filters';
 const campaign=filter(controls,'Convocatoria');
 const first=filter(controls,compare?'Primera tutoría':'Tutor y grupo');
 const exportButton=compare?null:el('button','Exportar PDF');
 const second=compare?filter(controls,'Segunda tutoría'):null;
 options(campaign,campaigns.map(({id})=>({id,label:campaignCode(id)})),'Sin convocatorias');
 root.append(controls);
 if(exportButton){
  exportButton.type='button';
  root.append(exportButton);
 }
 root.append(el('p','El nombre procede de la hoja Tutorías del Excel de profesorado. Las respuestas corresponden al curso y grupo.'),overviewLegend(),out);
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
  if(exportButton){
   exportButton.disabled=true;
   exportButton.onclick=null;
  }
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
  const {table,report}=resultsTable(rows.filter(row=>row.campaign===campaign.value),campaign.value,questions,selected);
  const summaries=selected.map((context,index)=>resultSummary(
   compare?context.label:'Resultado global de la tutoría',
   report.map(entry=>entry.distributions[index]),'preguntas'));
  const summaryNote='La media incluye las preguntas con resultado disponible, con el mismo peso para cada pregunta.';
  wrap.append(table);
  if(exportButton){
   const period=campaignCode(campaign.value);
   const [context]=selected;
   exportButton.disabled=false;
   exportButton.onclick=()=>{
    const pdf=textPdf(line=>{
     line('Tu opinión es importante V5 · Uso interno',{color:'0.57 0.16 0.55',after:5});
     line('Resultados de tutoría',{size:20,bold:true,after:5});
     line(context.label,{size:13,bold:true});
     line('Convocatoria: '+period,{after:8});
     line('Favorabilidad: respuestas Bastante o Mucho.',{after:8});
     writeResultSummaries(line,summaries,summaryNote);
     for(const entry of report){
      const band=favorabilityBand(entry.scores[0]);
      line(entry.title,{size:12,bold:true,color:band.pdf});
      line(entry.results[0]+(Number.isFinite(entry.scores[0])?' · '+band.label:''),{after:7});
     }
    });
    const suffix=(context.id+'_'+period).replace(/[^\w-]/g,'_');
    downloadPdf(pdf,'Resultados_tutoria_'+suffix+'.pdf');
   };
  }
  panel.append(el('h3',title),renderResultSummaries(summaries,summaryNote),wrap);
  out.append(panel);
 }
 campaign.onchange=refresh;
 first.onchange=refreshComparison;
 if(second)second.onchange=draw;
 refresh();
}
