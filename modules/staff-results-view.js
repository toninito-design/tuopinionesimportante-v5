import curriculum from '../config/curriculum.js';
import indicators from '../config/indicadores.js';
import {d} from '../core/dictionary.js';
import {campaignCode} from '../core/configuration.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {subjectDistributionsByTeacher} from '../core/pedagogical-aggregation.js';
import {indicator} from '../core/evidence.js';
import {testStore} from '../core/test-store.js';
import {teacherName} from './configuration-view.js';

const answers=['Nada','Poco','Bastante','Mucho'];
const curriculumNames=new Map(Object.values(curriculum).flat().map(x=>[x.Código,x.Materia]));
curriculumNames.set('MAT_CIE','Matemáticas (Ciencias)');
curriculumNames.set('MAT_CCSS','Matemáticas aplicadas a las CCSS');
const questions=(d.courses['2ESO']??[]).filter(q=>/^TU0[1-5]$/.test(q.code));
const percent=value=>value.toFixed(1)+' %';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

function control(parent,name){
 const label=el('label',name+' '),input=el('select');
 input.setAttribute('aria-label',name);
 label.append(input);
 parent.append(label);
 return input;
}

function setOptions(input,options){
 const previous=input.value;
 input.replaceChildren(...options.map(([value,name])=>new Option(name,value)));
 if(options.some(([value])=>value===previous))input.value=previous;
}

function resultCard(name,result){
 const panel=el('article');
 panel.className='staff-chart-card';
 panel.append(el('h4',name));
 if(!result){
  panel.append(el('p','Evidencia insuficiente'));
  return panel;
 }
 const chart=el('div'),detail=el('details'),list=el('ul');
 chart.className='staff-bars';
 result.counts.forEach((count,index)=>{
  const fraction=100*count/result.ratings,bar=el('span'),track=el('div');
  bar.className='staff-bar staff-answer-'+index;
  bar.style.setProperty('--bar-height',fraction+'%');
  track.className='staff-bar-track';
  track.setAttribute('role','img');
  track.setAttribute('aria-label',name+' · '+answers[index]+' · '+percent(fraction));
  track.append(bar);
  chart.append(track);
  list.append(el('li',answers[index]+' · '+count+' · '+percent(fraction)));
 });
 detail.append(el('summary',result.ratings+' valoraciones válidas · '+result.participants+' participantes'),list);
 const favorable=100*(result.counts[2]+result.counts[3])/result.ratings;
 panel.append(chart,detail,el('p','Bastante + Mucho · '+percent(favorable)));
 return panel;
}

export function renderStaffResults(root,byTutorial){
 const batches=testStore.list(),all=testStore.records();
 const campaigns=[...new Set(batches.map(batch=>batch.campaign))];
 if(!campaigns.length){
  root.append(el('p','Importa y conserva un lote para consultar estos resultados.'));
  return;
 }
 const filter=el('div'),out=el('div');
 filter.className='subject-result-filters';
 const campaign=control(filter,'Convocatoria'),stage=control(filter,'Etapa'),course=control(filter,'Curso');
 const group=control(filter,'Grupo'),level=byTutorial?null:control(filter,'Nivel lingüístico');
 const subject=byTutorial?null:control(filter,'Materia'),dimension=control(filter,byTutorial?'Pregunta de tutoría':'Dimensión');
 setOptions(campaign,campaigns.map(id=>[id,campaignCode(id)]));
 setOptions(stage,stages.map(name=>[name,name]));
 root.append(filter,out);
 let applicable=[];

 function refresh(){
  const source=all.filter(row=>row.campaign===campaign.value&&row.scope===(byTutorial?'course_group':'subject')&&stageMatches(row.course,stage.value));
  const courses=Object.keys(d.courses).filter(code=>source.some(row=>row.course===code));
  setOptions(course,[['','Todos los cursos'],...courses.map(code=>[code,code])]);
  const courseRows=source.filter(row=>!course.value||row.course===course.value);
  const groups=[...new Set(courseRows.map(row=>row.group))].sort();
  setOptions(group,[['','Todos los grupos'],...groups.map(name=>[name,name])]);
  const groupRows=courseRows.filter(row=>!group.value||row.group===group.value);
  let rows=groupRows;
  if(byTutorial){
   setOptions(dimension,[...questions.map(q=>[q.code,q.code+' · '+q.es]),['all','Todas']]);
  }else{
   const levels=[...new Set(groupRows.map(row=>row.level).filter(Boolean))].sort();
   setOptions(level,[['','Todos los niveles'],...levels.map(name=>[name,name])]);
   rows=groupRows.filter(row=>!level.value||row.level===level.value);
   const subjects=[...new Set(rows.map(row=>row.code.slice(0,row.code.lastIndexOf('_'))))];
   const options=subjects.map(code=>[code,curriculumNames.get(code)??code]).sort((a,b)=>a[1].localeCompare(b[1],'es'));
   setOptions(subject,options);
   const prefix=subject.value+'_';
   const scopeCourses=course.value?[course.value]:courses;
   const mappedCodes=new Set(d.mappings.filter(m=>scopeCourses.includes(m.Curso)&&m['Código destino'].startsWith(prefix))
    .map(m=>m['Código destino'].slice(prefix.length)));
   applicable=indicators.filter(item=>mappedCodes.has(item.Código));
   const dataCodes=new Set(rows.filter(row=>row.code.startsWith(prefix)).map(row=>row.code.slice(prefix.length)));
   const ordered=[...applicable.filter(item=>dataCodes.has(item.Código)),...applicable.filter(item=>!dataCodes.has(item.Código))];
   setOptions(dimension,[...ordered.map(item=>[item.Código,item.Dimensión]),...(ordered.length?[['all','Todas']]:[])]);
  }
  draw(rows);
 }

 function draw(rows){
  out.replaceChildren();
  if(!dimension.value||!rows.length){
   out.append(el('p','No hay valoraciones con los filtros seleccionados.'));
   return;
  }
  const availableCodes=byTutorial?questions.map(q=>q.code):applicable.map(item=>item.Código);
  const codes=dimension.value==='all'?availableCodes:[dimension.value];
  const legend=el('ul');
  legend.className='staff-legend';
  answers.forEach((answer,i)=>{
   const item=el('li',answer),swatch=el('span');
   swatch.className='staff-answer-'+i;
   item.prepend(swatch);
   legend.append(item);
  });
  out.append(el('p','Porcentaje de respuestas válidas, de 0 a 100 %. Se necesitan al menos diez participantes por resultado.'),legend,
   el('p',byTutorial?'Resultados de las preguntas del bloque común de tutoría por curso y grupo.':
    'Las respuestas sin asignación docente se muestran por curso y grupo.'));
  for(const code of codes)renderDimension(rows,code);
 }

 function renderDimension(rows,code){
  const item=indicators.find(indicator=>indicator.Código===code);
  const heading=byTutorial?questions.find(q=>q.code===code).es:item.Pregunta;
  const section=el('section'),grid=el('div');
  section.setAttribute('aria-label',byTutorial?code:item.Dimensión);
  grid.className='staff-chart-grid';
  section.append(el('h3',heading),grid);
  out.append(section);
  if(byTutorial){
   const contexts=new Map(rows.map(row=>[JSON.stringify([row.course,row.group]),row]));
   for(const {course,group} of contexts.values()){
    const m=indicator(rows,{campaign:campaign.value,course,group,code,mode:'TEST',scope:'course_group'});
    grid.append(resultCard(course+' · Grupo '+group,m.n?{counts:m.distribution,ratings:m.n,participants:m.n}:null));
   }
  }else{
   const distributions=subjectDistributionsByTeacher(rows,{campaign:campaign.value,subjectCode:subject.value,code});
   if(!distributions.length)grid.append(el('p','No hay valoraciones de esta dimensión con los filtros seleccionados.'));
   for(const entry of distributions){
    const name=entry.teacher?teacherName(entry.teacher):entry.course+' · Grupo '+entry.group+' · Sin docente identificado';
    grid.append(resultCard(name,entry.result));
   }
  }
 }
 for(const input of [campaign,stage,course,group,level,subject,dimension].filter(Boolean))input.onchange=refresh;
 refresh();
}
