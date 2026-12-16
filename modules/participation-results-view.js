import {campaignCode,groupIdentities} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {participation,summarizeParticipation} from '../core/analysis-demo.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration} from './workspace.js';

const el=(tag,text)=>{
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
};
const percent=new Intl.NumberFormat('es-ES',{style:'percent',maximumFractionDigits:1,minimumFractionDigits:1});
const formatRate=rate=>percent.format(rate/100);
const courseName=course=>course.replace(/^(\d+)(P|ESO|BAC)$/,(_,year,stage)=>
 year+'.º '+({P:'Primaria',ESO:'ESO',BAC:'Bachillerato'}[stage]));
const courses=Object.keys(d.courses);
const groupsByCourse=new Map(courses.map(course=>[course,[...new Set(groupIdentities(course).map(g=>g.GRUPO_REF))]]));

export function participationCard(label,metrics,groupCount){
 const {rate,responded,expected,included}=summarizeParticipation(metrics);
 const article=el('article');
 article.className='participation-card';
 article.append(el('h4',label));
 const body=el('div'),ring=el('div'),center=el('div'),legend=el('div');
 body.className='participation-card-body';
 ring.className='participation-ring';
 ring.setAttribute('role','img');
 ring.setAttribute('aria-label',rate===null?'Participación sin porcentaje disponible':formatRate(rate)+' de participación');
 center.className='participation-ring-center';
 center.append(el('strong',rate===null?'—':formatRate(rate)),el('span','participación'));
 ring.append(center);
 if(rate!==null){
  ring.style.setProperty('--participation-rate',rate+'%');
  for(const [text,value,className] of [
   ['Han respondido',responded,'responded'],
   ['Sin respuesta',expected-responded,'pending']
  ]){
   const line=el('div'),swatch=el('span');
   line.className='participation-key';
   swatch.className='participation-swatch '+className;
   line.append(swatch,el('span',text),el('strong',value));
   legend.append(line);
  }
  legend.append(el('p',expected+' personas convocadas'));
 }else{
  const reason=metrics.some(m=>m.review)?'Revisa el censo: hay más envíos que convocados.':
   metrics.some(m=>m.expected!==null)?'No hay suficientes envíos visibles para calcular el porcentaje.':
   'Falta el censo de convocados.';
  legend.append(el('strong','Sin porcentaje disponible'),el('p',reason));
 }
 if(groupCount>1&&included<groupCount)legend.append(el('p',included+' de '+groupCount+' grupos con porcentaje disponible'));
 body.append(ring,legend);
 article.append(body);
 return article;
}

function section(title,cards){
 const panel=el('section'),grid=el('div');
 grid.className='participation-grid';
 grid.append(...cards);
 panel.append(el('h3',title),grid);
 return panel;
}

export function renderParticipationResults(root){
 const campaigns=getConfiguration().campaigns;
 if(!campaigns.length){
  root.append(el('p','Crea una convocatoria, guarda sus censos e importa las respuestas desde Datos y configuración.'));
  return;
 }
 const filter=el('label','Convocatoria '),campaign=el('select'),out=el('div');
 for(const item of campaigns)campaign.append(new Option(campaignCode(item.id),item.id));
 filter.append(campaign);
 const legend=el('p','El porcentaje divide los envíos identificables entre las personas convocadas. Los totales suman ambos valores de los grupos con porcentaje disponible. Se requiere un censo válido y al menos 10 envíos por grupo.');
 legend.className='analysis-legend';
 root.append(filter,legend,out);
 const draw=()=>{
  const metrics=participation(testStore.records(),testStore.roster(),campaign.value,testStore.submissions());
  const byCourse=course=>metrics.filter(m=>m.course===course);
  const numberOfGroups=selection=>selection.reduce((total,course)=>total+groupsByCourse.get(course).length,0);
  out.replaceChildren(
   section('Participación total',[participationCard('Centro',metrics,numberOfGroups(courses))]),
   section('Por etapa',stages.slice(1).map(stage=>{
    const selection=courses.filter(course=>stageMatches(course,stage));
    return participationCard(stage,metrics.filter(m=>stageMatches(m.course,stage)),numberOfGroups(selection));
   })),
   section('Por curso o nivel educativo',courses.map(course=>
    participationCard(courseName(course),byCourse(course),numberOfGroups([course])))),
   section('Por grupo de cada nivel',courses.flatMap(course=>groupsByCourse.get(course).map(group=>
    participationCard(courseName(course)+' · '+group,byCourse(course).filter(m=>m.group===group),1))))
  );
 };
 campaign.onchange=draw;
 draw();
}
