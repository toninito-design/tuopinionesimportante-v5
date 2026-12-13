import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {downloadInterview,interviewSections} from './evcogse-interview.js';
import ev from '../config/evidencias-dpt.js';
import dpt from '../config/dpt-activities.js';
import indicators from '../config/indicadores.js';
import {campaignCode} from '../core/configuration.js';
import {aggregateIndicator} from '../core/pedagogical-aggregation.js';
import {attributedCoverage} from '../core/attributed-coverage.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration,teacherName} from './configuration-view.js';
import {setConfiguration} from './workspace.js';

const competencyNotes=new Map([
 ['E02.2','Comprensión de las explicaciones y claridad de lo que se espera del trabajo.'],
 ['E02.1','Comprensión y apoyo percibido. Contrastar la adaptación de la comunicación mediante observación de aula.'],
 ['E03.1','Confianza para preguntar y apoyo percibido en clase.'],
 ['E03.2','Ayuda ante dificultades y resolución de dudas. Contrastar adaptaciones concretas mediante tareas y observación.']
]);
const responsibilityNotes=new Map([
 [4,'Prácticas de aula y aprendizaje percibido en las materias del docente.'],
 [5,'Orientación dentro del aula. Para valorar la orientación académica o profesional, revisar registros de seguimiento.'],
 [6,'Confianza para preguntar. Para valorar la convivencia, contrastar con observaciones y registros.'],
 [2,'Evidencia complementaria sobre comunicación de tareas y exámenes. Revisar la programación docente para valorar esta responsabilidad.'],
 [1,'Evidencia complementaria sobre las actividades y la utilidad percibida de la tecnología. Contrastar con proyectos, formación y seguimiento.'],
 [7,'Requiere registros de participación y aportaciones del docente en las actividades del centro.']
]);
const activitiesNotes=new Map([
 ['2.1','Comprensión, resolución de dudas, aprendizaje percibido, cooperativo y lengua vehicular cuando corresponda. Contrastar con observación de aula y muestras de tareas.'],
 ['2.9','Claridad de las expectativas y orientación para mejorar. Contrastar con criterios, rúbricas y trabajos corregidos.'],
 ['3.5','Oportunidades de reflexionar, justificar respuestas, aportar ideas y aplicar lo aprendido. Contrastar con tareas y producciones del alumnado.']
]);

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
function filter(parent,name){
 const label=el('label',name+' '),control=el('select');
 control.setAttribute('aria-label',name);
 label.append(control);
 parent.append(label);
 return control;
}

function sourceMetrics(data,campaign,teacher,own){
 const perContext=new Map();
 for(const row of own){
  const key=JSON.stringify([row.course,row.group,row.code,row.level??null]);
  if(!perContext.has(key))perContext.set(key,row);
 }
 const cache=new Map();
 return code=>{
  if(cache.has(code))return cache.get(code);
  const label=indicators.find(item=>item.Código===code).Dimensión;
  const contexts=[...perContext.values()].filter(row=>row.code.endsWith('_'+code));
  const result=contexts.length?aggregateIndicator(data.records,{campaign,code,teacher}):null;
  const coverages=contexts.map(row=>attributedCoverage(data.states,data.submissions,data.records,{
   campaign,teacher,code:row.code,course:row.course,group:row.group,level:row.level??null,mode:'TEST'
  }));
  const confirmed=coverages.filter(item=>item.status==='available').length;
  const adequate=coverages.filter(item=>item.status==='available'&&item.coverage>=80).length;
  const metric={code,label,result,contexts:contexts.length,confirmed,adequate};
  cache.set(code,metric);
  return metric;
 };
}

export const defaultTarget=80;
const percentage=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});

export function comparison(metric,target){
 const score=metric.result?.byParticipant?.favorable;
 if(score===undefined)return {difference:'—',status:'Sin resultado comparable'};
 const delta=Math.round(score*10)/10-target;
 const difference=(delta>0?'+':'')+percentage.format(delta)+' pp';
 if(metric.adequate<metric.contexts)return {difference,status:'Cobertura pendiente de contraste'};
 return {difference,status:delta>=0?'Meta alcanzada':'Por debajo de la meta'};
}

export function targetEditor(evidence,targets,save,description='Las metas empiezan en el 80 % y se guardan para este docente y convocatoria. Introduce un número entero entre 0 y 100.'){
 const details=el('details'),grid=el('div'),status=el('p');
 details.append(el('summary','Editar metas provisionales'),
  el('p',description),grid,status);
 grid.className='evcogse-target-grid';
 status.setAttribute('role','status');
 for(const {code,label} of evidence){
  const field=el('label',label+' (%) '),input=el('input');
  input.type='number';
  input.min='0';
  input.max='100';
  input.step='1';
  input.required=true;
  input.value=targets[code]??defaultTarget;
  input.setAttribute('aria-label','Meta de '+label);
  input.onchange=()=>{
   if(!input.reportValidity())return;
   save(code,input.valueAsNumber);
   status.textContent='Meta actualizada para '+label+'.';
  };
  field.append(input);
  grid.append(field);
 }
 return details;
}

function reportSection(title,items,metric,targets,openPlan){
 const section=el('section');
 section.append(el('h3',title));
 for(const item of items){
  const card=el('article');
  card.className='evcogse-evidence-card';
  card.append(el('h4',item.title));
  if(item.behavior)card.append(el('p',item.behavior));
  card.append(el('p',item.note));
  if(item.codes.length){
   const wrap=el('div'),table=el('table'),head=table.createTHead().insertRow(),body=table.createTBody();
   wrap.className='analysis-table-scroll';
   for(const name of ['Indicador del Forms','Favorabilidad','Media / 4','Participantes','Meta','Diferencia','Lectura de la meta','Cobertura por contexto','Plan']){
    const cell=el('th',name);
    cell.scope='col';
    head.append(cell);
   }
   for(const code of item.codes){
    const m=metric(code),row=body.insertRow(),name=el('th',code+' · '+m.label),favorable=row.insertCell();
    name.scope='row';
    row.prepend(name);
    if(m.result?.byParticipant){
     const score=m.result.byParticipant.favorable;
     const bar=el('meter');
     bar.max=100;
     bar.value=score;
     bar.setAttribute('aria-hidden','true');
     favorable.append(markFavorability(el('span',score.toFixed(1)+' %'),score),favorabilityLabel(score),markFavorability(bar,score));
    }else favorable.textContent=m.contexts?'Evidencia insuficiente':'Sin valoraciones atribuibles';
    markFavorability(name,m.result?.byParticipant?.favorable);
    markFavorability(favorable,m.result?.byParticipant?.favorable);
    row.insertCell().textContent=m.result?.byParticipant?.mean.toFixed(2)??'—';
    row.insertCell().textContent=m.result?.participants??'—';
    const target=targets[code]??defaultTarget;
    const assessment=comparison(m,target);
    row.insertCell().textContent=percentage.format(target)+' %';
    row.insertCell().textContent=assessment.difference;
    row.insertCell().textContent=assessment.status;
    row.insertCell().textContent=m.contexts
     ?m.confirmed+'/'+m.contexts+' confirmados · '+m.adequate+' con ≥80 %'
     :'—';
    const action=row.insertCell();
    if(m.result?.byParticipant){
     const button=el('button','Crear borrador');
     button.setAttribute('aria-label','Crear borrador para '+m.label);
     button.onclick=()=>openPlan(m,target,assessment,item);
     action.append(button);
    }
   }
   wrap.append(table);
   card.append(wrap);
  }
  section.append(card);
 }
 return section;
}

export function renderEvcogseProfile(root,openPlan){
 const campaigns=getConfiguration().campaigns;
 const filters=el('div'),out=el('div');
 filters.className='subject-result-filters';
 const campaign=filter(filters,'Convocatoria'),teacher=filter(filters,'Docente');
 const data={records:testStore.records().filter(row=>row.scope==='subject'),states:testStore.answerStates(),submissions:testStore.submissions()};
 campaign.replaceChildren(...campaigns.map(({id})=>new Option(campaignCode(id),id)));
 campaign.disabled=!campaigns.length;
 root.append(filters,out);

 function draw(){
  out.replaceChildren();
  if(!teacher.value){
   out.append(el('p','Importa resultados y vincula el profesorado en la convocatoria para consultar el perfil.'));
   return;
  }
  const own=data.records.filter(row=>row.teacher===teacher.value&&row.campaign===campaign.value);
  const measure=sourceMetrics(data,campaign.value,teacher.value,own);
  const subjects=new Set(own.map(row=>row.code.slice(0,row.code.lastIndexOf('_'))));
  const groups=new Set(own.map(row=>row.course+'-'+row.group));
  const note=el('p','Favorabilidad es la proporción de respuestas Bastante o Mucho. Cada indicador pondera por igual a cada participante dentro de su curso, aunque haya valorado varias materias del docente. La cobertura se comprueba por materia, curso, grupo y nivel cuando aplica. Una pregunta repetida en distintas fichas representa la misma evidencia.');
  note.className='analysis-legend';
  out.append(el('h3',teacherName(teacher.value)+' · Informe conjunto'),
   el('p',[campaignCode(campaign.value),subjects.size+' materias con valoraciones',groups.size+' grupos con valoraciones'].join(' · ')),
   note,
   el('p','Lectura pedagógica provisional. Las correspondencias EvCoGSE se cotejaron para Docencia de ESO. Las respuestas de otras etapas se integran como evidencia descriptiva de aula.'));
  const competencyItems=[...competencyNotes].map(([id,note])=>{
   const item=ev.competencies.find(x=>x.id===id);
   return {title:id+' · '+item.competency,behavior:item.behavior,note,codes:item.indicators};
  });
  const responsibilityItems=[...responsibilityNotes].map(([id,note])=>{
   const item=ev.responsibilities.find(x=>x.ev===id);
   return {title:'Ev'+id+' · '+item.label,note,codes:item.indicators};
  });
  const activityItems=[...activitiesNotes].map(([ref,note])=>{
   const item=dpt.activities.find(x=>x.role==='docencia'&&x.ref===ref);
   return {title:ref+' · '+item.label,note,codes:item.links.find(link=>link.scope==='subject').indicators};
  });
  const evidence=[...new Set([...competencyItems,...responsibilityItems,...activityItems].flatMap(item=>item.codes))].map(measure);
  const targetCampaign=campaign.value,targetTeacher=teacher.value;
  const targets={...getConfiguration().evcogseTargets?.[targetCampaign]?.[targetTeacher]};
  const report=el('div');
  function fromIndicator(metric,target,assessment,item){
   openPlan({kind:'docencia',campaign:targetCampaign,key:JSON.stringify([targetTeacher,metric.code]),
    person:teacherName(targetTeacher),context:subjects.size+' materias · '+groups.size+' grupos con valoraciones',
    title:metric.label,
    data:percentage.format(metric.result.byParticipant.favorable)+' % favorable · Meta '+target+' % · '+assessment.difference+' · '+metric.result.participants+' participantes',
    reading:assessment.status+' · '+metric.confirmed+' de '+metric.contexts+' contextos confirmados · '+metric.adequate+' con al menos 80 % de cobertura',
    references:item.title+' · '+metric.code+' · '+item.note
   });
  }
  function drawReport(){
   report.replaceChildren(reportSection('1. Competencias y comportamientos',competencyItems,measure,targets,fromIndicator),
    reportSection('2. Responsabilidades EvCoGSE',responsibilityItems,measure,targets,fromIndicator),
    reportSection('3. Actividades DPT',activityItems,measure,targets,fromIndicator));
  }
  const download=el('button','Descargar PDF');
  download.onclick=()=>downloadInterview({
   teacher:teacherName(targetTeacher),campaign:campaignCode(targetCampaign),subjects:subjects.size,groups:groups.size,
   sections:interviewSections([
    ['Competencias y comportamientos',competencyItems],
    ['Responsabilidades EvCoGSE',responsibilityItems],
    ['Actividades DPT',activityItems]
   ],measure,code=>targets[code]??defaultTarget)
  });
  out.append(download);
  out.append(targetEditor(evidence,targets,(code,target)=>{
   targets[code]=target;
   const configuration=getConfiguration(),all=configuration.evcogseTargets??{};
   setConfiguration({...configuration,evcogseTargets:{
    ...all,[targetCampaign]:{...all[targetCampaign],[targetTeacher]:{...targets}}
   }});
   drawReport();
  }),el('p','La diferencia entre resultado y meta se expresa en puntos porcentuales (pp). La lectura de la meta queda pendiente de contraste si algún contexto con valoraciones tiene cobertura sin confirmar o por debajo del 80 %.'),
  report);
  drawReport();
  const contrast=evidence.filter(item=>item.result?.byParticipant&&(item.result.byParticipant.favorable<75||item.adequate<item.contexts));
  const panel=el('section');
  panel.append(el('h3','Aspectos para contrastar en la conversación pedagógica'));
  if(!contrast.length)panel.append(el('p','Consulta las fuentes de contraste indicadas en cada ficha. Los resultados son descriptivos.'));
  else{
   const list=el('ul');
   for(const item of contrast){
    const text=item.adequate<item.contexts?'Revisar la cobertura de los contextos antes de interpretar el resultado.':'Contrastar el resultado con una observación de aula o muestras de trabajo.';
    list.append(el('li',item.label+' · '+text));
   }
   panel.append(list);
  }
  out.append(panel);
 }

 function fillTeachers(){
  const previous=teacher.value;
  const names=[...new Set(data.records.filter(row=>row.campaign===campaign.value&&row.teacher).map(row=>row.teacher))]
   .sort((a,b)=>teacherName(a).localeCompare(teacherName(b),'es'));
  teacher.replaceChildren(...names.map(code=>new Option(teacherName(code),code)));
  if(names.includes(previous))teacher.value=previous;
  teacher.disabled=!names.length;
  draw();
 }
 campaign.onchange=fillTeachers;
 teacher.onchange=draw;
 fillTeachers();
}
