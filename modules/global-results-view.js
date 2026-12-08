import {campaignCode,groupIdentities} from '../core/configuration.js';
import {d,question} from '../core/dictionary.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {globalBlocks,globalDistribution,globalQuestions,questionOptions} from '../core/global-results.js';
import {testStore} from '../core/test-store.js';
import {formatCourse} from './subject-overview-chart.js';
import {getConfiguration} from './workspace.js';

const el=(tag,text)=>{
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
};
const percent=new Intl.NumberFormat('es-ES',{style:'percent',maximumFractionDigits:1,minimumFractionDigits:1});
const courses=Object.keys(d.courses);
const scopeNames=[['center','Por centro'],['stage','Por etapa'],['course','Por curso'],['group','Por nivel y grupo']];
const groups=Object.fromEntries(courses.map(course=>[course,[...new Set(groupIdentities(course).map(g=>g.GRUPO_REF))]]));

function filter(parent,name,options){
 const label=el('label',name+' '),control=el('select');
 control.setAttribute('aria-label',name);
 control.append(...options.map(([value,text])=>new Option(text,value)));
 label.append(control);
 parent.append(label);
 return control;
}

function contexts(scope,eligible){
 if(scope==='center')return [{label:'Centro',courses:eligible}];
 if(scope==='stage')return stages.slice(1).map(stage=>({label:stage,courses:eligible.filter(course=>stageMatches(course,stage))}));
 return eligible.flatMap(course=>scope==='course'
  ?[{label:formatCourse(course),courses:[course]}]
  :groups[course].map(group=>({label:formatCourse(course)+' · '+group,courses:[course],group})));
}

function resultCard(context,rows,labels){
 const card=el('article');
 card.className='global-result-card';
 card.append(el('h4',context.label));
 if(!context.courses.length){
  card.append(el('p','Pregunta fuera del formulario de esta etapa.'));
  return card;
 }
 const selected=rows.filter(row=>context.courses.includes(row.course)&&(!context.group||row.group===context.group));
 const result=globalDistribution(selected,labels.length);
 if(!result){
  card.append(el('p',selected.length?'Evidencia insuficiente':'Sin respuestas disponibles'));
  return card;
 }
 card.append(el('p',result.n+' respuestas válidas'));
 const counts=el('ul');
 for(const [index,label] of labels.entries()){
  const line=el('li'),bar=el('meter'),count=result.counts[index],share=count/result.n;
  bar.max=1;
  bar.value=share;
  bar.setAttribute('aria-hidden','true');
  line.append(el('span',label),el('strong',count+' · '+percent.format(share)),bar);
  counts.append(line);
 }
 card.append(counts);
 return card;
}

export function renderGlobalResults(root){
 const campaigns=getConfiguration().campaigns;
 if(!campaigns.length){
  root.append(el('p','Crea una convocatoria e importa los Excel de Forms para consultar las preguntas generales.'));
  return;
 }
 const controls=el('div'),out=el('div');
 controls.className='subject-result-filters';
 const campaign=filter(controls,'Convocatoria',campaigns.map(({id})=>[id,campaignCode(id)]));
 const block=filter(controls,'Bloque de preguntas',[...globalBlocks]);
 const scope=filter(controls,'Desglose',scopeNames);
 const stage=filter(controls,'Filtrar etapa',[['','Todas las etapas'],...stages.slice(1).map(value=>[value,value])]);
 const legend=el('p','Las barras muestran el número y porcentaje de respuestas por opción. Se requieren al menos 10 respuestas válidas para mostrar un resultado. En selección múltiple, una persona puede marcar varias opciones y los porcentajes pueden sumar más del 100 %.');
 legend.className='analysis-legend';
 root.append(controls,legend,out);
 let rows=[];
 function draw(){
  stage.parentElement.hidden=scope.value==='center';
  out.replaceChildren();
  if(!rows.length)out.append(el('p','La convocatoria no contiene respuestas globales recuperables. Si la importación anterior no conservó estas preguntas, tendrá que importarse de nuevo el Excel original.'));
  for(const item of globalQuestions.filter(q=>q.Bloque===block.value)){
   const code=item.Código,section=el('section'),grid=el('div');
   section.setAttribute('aria-label',code);
   grid.className='subject-results-grid';
   const eligible=courses.filter(course=>question(course,code)&&(!stage.value||scope.value==='center'||stageMatches(course,stage.value)));
   const selected=rows.filter(row=>row.code===code);
   const comparison=contexts(scope.value,eligible).filter(context=>scope.value!=='stage'||!stage.value||context.label===stage.value);
   section.append(el('h3',code+' · '+item.Pregunta));
   if(code==='GO01'||code==='GO02')section.append(el('p','Solo alumnado que indicó que había acudido a Orientación.'));
   if(!comparison.length)section.append(el('p','Pregunta fuera del formulario de esta etapa.'));
   grid.append(...comparison.map(context=>resultCard(context,selected,questionOptions(code))));
   section.append(grid);
   out.append(section);
  }
 }
 function updateCampaign(){
  rows=testStore.globalResults(campaign.value);
  draw();
 }
 campaign.onchange=updateCampaign;
 block.onchange=scope.onchange=stage.onchange=draw;
 updateCampaign();
}
