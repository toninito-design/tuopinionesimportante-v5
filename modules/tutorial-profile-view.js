import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {campaignCode} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {indicator} from '../core/evidence.js';
import {formsCoverage} from '../core/indicator-coverage.js';
import {attributedCoverage} from '../core/attributed-coverage.js';
import {aggregateIndicator} from '../core/pedagogical-aggregation.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration,setConfiguration} from './workspace.js';
import {formatCourse} from './subject-overview-chart.js';
import {comparison,defaultTarget,targetEditor} from './evcogse-profile-view.js';
import {downloadInterview} from './evcogse-interview.js';

const aspects=[
 {title:'Escucha y confianza',tutorial:'TU03',teaching:['PE03'],dpt:'DPT 3.7 · Escucha percibida',prompt:'¿Qué facilita que el alumnado pida ayuda en tutoría y en clase?'},
 {title:'Utilidad de las tutorías',tutorial:'TU02',teaching:['PE01','EV03'],dpt:'DPT 3.1 y 3.3 · Utilidad percibida de las actividades',prompt:'¿Qué actividad de tutoría ha ayudado al grupo en su día a día? Revisar un ejemplo.'},
 {title:'Convivencia del grupo',tutorial:'TU04',teaching:[],dpt:'DPT 3.6 y 4.2 · Mejora de la convivencia percibida',prompt:'¿Qué actuación ha ayudado a la convivencia? Contrastar con un registro de tutoría.'},
 {title:'Actividades realizadas en tutoría',tutorial:'TU01',teaching:[],dpt:'DPT 3.1, 3.2 y 4.1 · Actividades reconocidas por el grupo',prompt:'Revisar ejemplos de orientación, valores o técnicas de estudio. La pregunta recoge los tres aspectos juntos.'}
];
const labels={TU03:'Escucha del tutor',TU02:'Utilidad de las tutorías',TU04:'Convivencia del grupo',TU01:'Actividades de tutoría',
 PE03:'Comodidad para preguntar en clase',PE01:'Ayuda ante dificultades',EV03:'Orientación para mejorar el trabajo'};
const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
const nameKey=name=>name.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
const tutorKey=row=>JSON.stringify([row.course,row.group,row.tutor]);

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

function readMetrics(data,context,teacher){
 const {records,states,submissions}=data;
 const groupRows=records.filter(row=>row.campaign===context.campaign&&row.course===context.course&&row.group===context.group);
 const subjectRows=groupRows.filter(row=>row.scope==='subject');
 const own=subjectRows.filter(row=>row.teacher===teacher&&teacher);
 return Object.fromEntries(Object.keys(labels).map(code=>{
  if(code.startsWith('TU')){
   const result=indicator(groupRows,{...context,code,scope:'course_group',mode:'TEST'});
   const coverage=formsCoverage(states,submissions,{...context,code});
   return [code,{code,label:labels[code],result:result.n===null?null:{byParticipant:result,participants:result.n},
    contexts:1,adequate:Number(coverage.coverage!==null&&coverage.coverage>=80),
    coverage:coverage.coverage===null?'Cobertura no confirmada':'Cobertura '+number.format(coverage.coverage)+' %'}];
  }
  const sources=new Map(own.filter(row=>row.code.endsWith('_'+code)).map(row=>[JSON.stringify([row.code,row.level]),row]));
  const coverages=[...sources.values()].map(row=>attributedCoverage(states,submissions,subjectRows,{
   ...context,teacher,code:row.code,level:row.level,mode:'TEST'
  }));
  const confirmed=coverages.filter(item=>item.status==='available').length;
  const adequate=coverages.filter(item=>item.status==='available'&&item.coverage>=80).length;
  return [code,{code,label:labels[code],result:sources.size?aggregateIndicator(subjectRows,{...context,code,teacher}):null,
   contexts:sources.size,adequate,coverage:sources.size?'Cobertura: '+confirmed+' de '+sources.size+' contextos confirmados · '+adequate+' con al menos 80 %':'Sin valoraciones atribuibles en este grupo'}];
 }));
}

function describe(metric,target){
 const score=metric.result?.byParticipant?.favorable;
 const {difference,status}=comparison(metric,target);
 const goal='Meta '+target+' %';
 if(score===undefined)return {
  data:(metric.contexts?'Evidencia insuficiente':'Sin valoraciones atribuibles')+' · '+goal,
  reading:metric.coverage
 };
 return {
  data:number.format(score)+' % favorable · '+metric.result.participants+' participantes · '+goal+' · '+difference,
  reading:status+' · '+metric.coverage
 };
}

function resultChart(label,score,target){
 const chart=el('div'),track=el('div'),fill=el('span'),marker=el('span'),axis=el('div');
 chart.className='tutorial-result-chart';
 chart.setAttribute('role','img');
 chart.setAttribute('aria-label',label+': '+number.format(score)+' % de favorabilidad; meta '+target+' %');
 track.className='tutorial-chart-track';
 fill.className='tutorial-chart-fill';
 markFavorability(fill,score);
 fill.style.setProperty('--result',score+'%');
 marker.className='tutorial-chart-marker';
 marker.style.setProperty('--target',target+'%');
 axis.className='tutorial-chart-axis';
 axis.append(el('span','0 %'),el('span','50 %'),el('span','100 %'));
 track.append(fill,marker);
 chart.append(track,axis);
 return chart;
}

export function renderTutorialProfile(root,openPlan){
 const configuration=getConfiguration(),tutors=configuration.tutors??[];
 const filters=el('div'),out=el('div');
 filters.className='subject-result-filters';
 const campaign=filter(filters,'Convocatoria'),tutor=filter(filters,'Tutor o tutora'),group=filter(filters,'Curso y grupo');
 campaign.replaceChildren(...configuration.campaigns.map(({id})=>new Option(campaignCode(id),id)));
 campaign.disabled=!campaign.value;
 root.append(filters,out);
 const data={records:testStore.records(),states:testStore.answerStates(),submissions:testStore.submissions()};
 let roster=[];
 function chooseTutor(){
  roster=tutors.filter(row=>row.campaign===campaign.value);
  const old=tutor.value,names=[...new Set(roster.map(row=>row.tutor))].sort((a,b)=>a.localeCompare(b,'es'));
  tutor.replaceChildren(...names.map(name=>new Option(name,name)));
  if(names.includes(old))tutor.value=old;
  tutor.disabled=!names.length;
  chooseGroup();
 }
 function chooseGroup(){
  const old=group.value,options=roster.filter(row=>row.tutor===tutor.value);
  const courses=Object.keys(d.courses);
  options.sort((a,b)=>courses.indexOf(a.course)-courses.indexOf(b.course)||a.group.localeCompare(b.group,'es'));
  group.replaceChildren(...options.map(row=>new Option(formatCourse(row.course)+' · '+row.group,tutorKey(row))));
  if(options.some(row=>tutorKey(row)===old))group.value=old;
  group.disabled=!options.length;
  draw();
 }
 function draw(){
  out.replaceChildren();
  const selected=roster.find(row=>tutorKey(row)===group.value);
  if(!selected){
   out.append(el('p','Importa la hoja Tutorías del Excel de profesorado en esta convocatoria para elegir tutor y grupo.'));
   return;
  }
  const {campaign:id,course,group:groupCode,tutor:name}=selected,context={campaign:id,course,group:groupCode};
  const known=getConfiguration().teacherNames??{};
  const codes=[...new Set(data.records.filter(row=>row.scope==='subject'&&row.campaign===id&&row.course===course&&row.group===groupCode&&row.teacher)
   .map(row=>row.teacher))].filter(code=>code===name||nameKey(known[code]??code)===nameKey(name));
  const teacher=codes.length===1?codes[0]:null;
  const metrics=readMetrics(data,context,teacher);
  const targets={...getConfiguration().tutorialTargets?.[id]?.[group.value]};
  const selection=group.value;
  const targetFor=code=>targets[code]??defaultTarget;
  const courseGroup=formatCourse(course)+' · '+groupCode;
  const report=el('div'),button=el('button','Descargar PDF');
  const scopeNote=teacher?'Docencia: solo materias del tutor con este mismo grupo.':
   'Docencia: no se ha identificado una asignación única a este tutor en las valoraciones de este grupo.';
  out.append(el('h3',name+' · '+courseGroup),
   el('p','Las respuestas de tutoría corresponden al curso y grupo. Las de docencia tienen su propia muestra y cobertura. '+scopeNote),button,
   targetEditor(Object.values(metrics).filter(metric=>teacher||metric.code.startsWith('TU')),targets,(code,target)=>{
    targets[code]=target;
    const current=getConfiguration(),stored=current.tutorialTargets??{};
    setConfiguration({...current,tutorialTargets:{...stored,[id]:{...stored[id],[selection]:{...targets}}}});
    drawReport();
   },'Las metas de favorabilidad empiezan en el 80 % y se guardan para esta tutoría y convocatoria. Introduce un número entero entre 0 y 100.'),
   el('p','La barra de color muestra la favorabilidad y la marca vertical indica la meta. La lectura de la meta requiere cobertura confirmada de al menos el 80 %. pp significa puntos porcentuales.'),report);

  function content(){
   return aspects.map(aspect=>{
    const teaching=teacher?aspect.teaching:[];
    return {title:aspect.title,dpt:aspect.dpt,prompt:aspect.prompt,findings:[
     [aspect.tutorial,'Tutoría del grupo'],...teaching.map(code=>[code,'Docencia en el grupo'])
    ].map(([code,scope])=>({
     title:scope+' · '+code+' · '+metrics[code].label,
     score:metrics[code].result?.byParticipant?.favorable,
     target:targetFor(code),
     ...describe(metrics[code],targetFor(code))
    }))};
   });
  }
  function drawReport(){
   report.replaceChildren(...content().map(aspect=>{
    const section=el('section'),grid=el('div');
    grid.className='subject-results-grid';
    for(const entry of aspect.findings){
     const card=el('article');
     card.className='tutorial-result-card';
     const title=markFavorability(el('h4',entry.title),entry.score);
     card.append(title,el('p',entry.data));
     if(entry.score!==undefined)title.append(favorabilityLabel(entry.score));
     if(entry.score!==undefined)card.append(resultChart(entry.title,entry.score,entry.target));
     card.append(el('p',entry.reading));
     grid.append(card);
    }
    const create=el('button','Crear borrador de plan');
    create.setAttribute('aria-label','Crear borrador para '+aspect.title);
    create.onclick=()=>openPlan({kind:'tutoría',campaign:id,key:JSON.stringify([selection,aspect.title]),
     person:name,context:courseGroup,title:aspect.title,data:aspect.findings[0].data,
     reading:aspect.findings[0].reading,references:aspect.dpt,suggestedEvidence:aspect.prompt,
     contrast:aspect.findings.slice(1).map(entry=>entry.title+' · '+entry.data+' · '+entry.reading)
    });
    section.append(el('h3',aspect.title),el('p',aspect.dpt),grid,el('p',aspect.prompt),create);
    return section;
   }));
  }
  button.onclick=()=>downloadInterview({
   teacher:name,campaign:campaignCode(id),scope:courseGroup+' · '+scopeNote,
   title:'Entrevista de acción tutorial',filenamePrefix:'Entrevista_tutoria_',
   sections:content().map(aspect=>({title:aspect.title+' · '+aspect.dpt,
    findings:aspect.findings.map((entry,index)=>({...entry,reading:entry.reading+(index===0?' '+aspect.prompt:'')}))
   }))
  });
  drawReport();
 }
 campaign.onchange=chooseTutor;
 tutor.onchange=chooseGroup;
 group.onchange=draw;
 chooseTutor();
}
