import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {campaignCode,groupIdentities} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {executiveIndicators,weights} from '../core/executive-indicators.js';
import {executiveTutorial} from '../core/executive-demo.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration} from './workspace.js';

const el=(tag,text)=>{
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
};
const percentage=new Intl.NumberFormat('es-ES',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
const decimal=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const formatPercent=value=>percentage.format(value/100);

function filter(label,choices){
 const wrapper=el('label',label+' '),control=el('select');
 control.setAttribute('aria-label',label);
 for(const [value,name] of choices)control.append(new Option(name,value));
 wrapper.append(control);
 return {wrapper,control};
}

function chart(title,columns){
 const panel=el('section'),wrap=el('div'),table=el('table');
 const heading=el('h4',title),head=table.createTHead().insertRow(),body=table.createTBody();
 const labels=['Dimensión',...columns.map(column=>column.label)];
 for(const name of labels){
  const cell=el('th',name);
  cell.scope='col';
  head.append(cell);
 }
 for(const [index,metric] of columns[0].metrics.entries()){
  const row=body.insertRow(),name=metric.code+' · '+metric.label,header=el('th',name);
  header.scope='row';
  row.append(header);
  for(const {label,metrics,hasData} of columns){
   const value=metrics[index],cell=row.insertCell();
   if(value.favorable===null){
    markFavorability(cell,null);
    cell.textContent=hasData?'Sin resultado disponible':'Sin datos';
    continue;
   }
   const percent=formatPercent(value.favorable),meter=el('meter');
   meter.max=100;
   meter.value=value.favorable;
   meter.setAttribute('aria-label',name+' · '+label);
   meter.setAttribute('aria-valuetext',percent);
   const score=el('div');
   score.append(markFavorability(el('strong',percent),value.favorable),favorabilityLabel(value.favorable));
   cell.append(score,markFavorability(meter,value.favorable),el('small',decimal.format(value.mean)+' / 4 · '+value.participants+' participantes'));
  }
 }
 panel.className='dashboard-course-chart';
 wrap.className='analysis-table-scroll';
 wrap.append(table);
 panel.append(heading,wrap);
 return panel;
}

export function renderDashboardAnalysis(root){
 const heading=el('h3','Análisis dashboard');
 const campaigns=getConfiguration().campaigns;
 root.append(heading);
 if(!campaigns.length){
  root.append(el('p','Crea una convocatoria e importa los resultados para analizar un curso.'));
  return;
 }
 const campaign=filter('Convocatoria de análisis',campaigns.map(({id})=>[id,campaignCode(id)]));
 const course=filter('Curso',Object.keys(d.courses).map(code=>[code,
  code.replace(/^(\d+)(P|ESO|BAC)$/,(_,year,stage)=>year+'.º '+({P:'Primaria',ESO:'ESO',BAC:'Bachillerato'}[stage]))]));
 const weight=filter('Ponderación de materia',Object.entries(weights));
 weight.control.value='byRating';
 const controls=el('div'),out=el('div');
 controls.className='dashboard-course-controls';
 controls.append(campaign.wrapper,course.wrapper,weight.wrapper);
 const legend=el('p','La barra muestra el porcentaje de valoraciones favorables (3 o 4 sobre 4). Debajo figuran la media y el número de participantes. Los indicadores de materia requieren al menos 10 participantes.');
 legend.className='analysis-legend';
 root.append(controls,legend,out);
 const rows=testStore.records();
 function draw(){
  const options={campaign:campaign.control.value,weight:weight.control.value};
  const selected=rows.filter(row=>row.campaign===options.campaign&&row.course===course.control.value);
  const groups=[...new Set(groupIdentities(course.control.value).map(g=>g.GRUPO_REF))].sort();
  if(!selected.length){
   out.replaceChildren(el('p','No hay valoraciones importadas para este curso en la convocatoria seleccionada.'));
   return;
  }
  const combined=executiveIndicators(selected,options);
  const groupResults=groups.map(group=>{
   const groupRows=selected.filter(row=>row.group===group);
   return {label:'Grupo '+group,metrics:executiveIndicators(groupRows,options),hasData:groupRows.length>0};
  });
  const tutorial=executiveTutorial(selected,options).iat;
  const missing=groupResults.filter(group=>!group.hasData).map(group=>group.label);
  out.replaceChildren(el('p','Acción tutorial del curso · '+(tutorial===null?'No disponible':formatPercent(tutorial))));
  if(missing.length)out.append(el('p','Grupos sin valoraciones importadas: '+missing.join(', ')+'. El resultado conjunto usa los datos disponibles.'));
  out.append(
   chart('Resultados conjuntos del curso',[{label:'Curso completo',metrics:combined,hasData:true}]),
   chart('Comparativa de dimensiones por grupo',groupResults)
  );
 }
 function chooseAvailableCourse(){
  const available=new Set(rows.filter(row=>row.campaign===campaign.control.value).map(row=>row.course));
  if(available.size&&!available.has(course.control.value)){
   course.control.value=Object.keys(d.courses).find(code=>available.has(code));
  }
  draw();
 }
 campaign.control.onchange=chooseAvailableCourse;
 course.control.onchange=weight.control.onchange=draw;
 chooseAvailableCourse();
}
