import {resultSummary,renderResultSummaries,writeResultSummaries} from './result-summary.js';
import {markFavorability,favorabilityLabel,distributionFavorability,favorabilityBand} from './favorability-scale.js';
import {downloadPdf,textPdf} from './text-pdf.js';
import {renderTutorialOverview} from './tutorial-overview-view.js';
import {distributionCell,formatCourse,overviewLegend} from './subject-overview-chart.js';
import curriculum from '../config/curriculum.js';
import indicators from '../config/indicadores.js';
import {d} from '../core/dictionary.js';
import {campaignCode} from '../core/configuration.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {subjectDistribution,subjectDistributionsByTeacher} from '../core/pedagogical-aggregation.js';
import {indicator} from '../core/evidence.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration,teacherName} from './configuration-view.js';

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
 panel.append(markFavorability(el('h4',name),distributionFavorability(result)));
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
 const score=markFavorability(el('p','Bastante + Mucho · '+percent(favorable)),favorable);
 score.append(favorabilityLabel(favorable));
 panel.append(chart,detail,score);
 return panel;
}

export function renderStaffResults(root,byTutorial){
 if(byTutorial){renderTutorialViews(root);return;}
 const views=el('div'),detail=el('div'),overview=el('div');
 const detailButton=el('button','Comparar profesorado'),overviewButton=el('button','Todas las dimensiones por docente');
 views.className='dashboard-course-controls';
 views.append(detailButton,overviewButton);
 root.append(views,detail,overview);
 function toggle(individual){
  detail.hidden=individual;
  overview.hidden=!individual;
  detailButton.setAttribute('aria-pressed',String(!individual));
  overviewButton.setAttribute('aria-pressed',String(individual));
  if(individual&&!overview.firstChild)renderTeacherOverview(overview);
 }
 detailButton.onclick=()=>toggle(false);
 overviewButton.onclick=()=>toggle(true);
 toggle(false);
 renderStaffSummary(detail,false);
}

function renderTutorialViews(root){
 const nav=el('div'),content=el('div');
 nav.className='dashboard-course-controls';
 const views=[
  ['Por pregunta',panel=>renderStaffSummary(panel,true)],
  ['Todas las preguntas por tutor',panel=>renderTutorialOverview(panel,questions,false)],
  ['Comparar tutorías',panel=>renderTutorialOverview(panel,questions,true)]
 ].map(([label,render])=>({button:el('button',label),panel:el('div'),render}));
 for(const view of views){
  nav.append(view.button);
  content.append(view.panel);
  view.button.onclick=()=>{
   for(const item of views){
    item.button.setAttribute('aria-pressed',String(item===view));
    item.panel.hidden=item!==view;
   }
   if(!view.panel.firstChild)view.render(view.panel);
  };
 }
 root.append(nav,content);
 views[0].button.onclick();
}

function renderTeacherOverview(root){
 const campaigns=getConfiguration().campaigns;
 if(!campaigns.length){
  root.append(el('p','Crea una convocatoria e importa los resultados para consultar el análisis por docente.'));
  return;
 }
 const filters=el('div'),out=el('div');
 filters.className='subject-result-filters';
 const campaign=control(filters,'Convocatoria'),teacher=control(filters,'Docente'),subject=control(filters,'Materia');
 const rows=testStore.records().filter(row=>row.scope==='subject');
 const assignments=getConfiguration().assignments;
 setOptions(campaign,campaigns.map(({id})=>[id,campaignCode(id)]));
 const exportButton=el('button','Exportar PDF');
 exportButton.type='button';
 root.append(filters,exportButton,overviewLegend(),out);
 let contexts=[];
 const subjectOf=row=>row.code.slice(0,row.code.lastIndexOf('_'));
 function selectTeacher(){
  const id=campaign.value;
  contexts=[
   ...assignments.filter(row=>row.campaign===id),
   ...rows.filter(row=>row.campaign===id&&row.teacher).map(row=>({...row,subjectCode:subjectOf(row)}))
  ];
  const options=[...new Set(contexts.map(row=>row.teacher))].map(code=>[code,teacherName(code)]);
  options.sort((a,b)=>a[1].localeCompare(b[1],'es'));
  setOptions(teacher,options.length?options:[['','Sin docentes asignados']]);
  teacher.disabled=!teacher.value;
  selectSubject();
 }
 function selectSubject(){
  const options=[...new Set(contexts.filter(row=>row.teacher===teacher.value).map(row=>row.subjectCode))]
   .map(code=>[code,curriculumNames.get(code)??code]).sort((a,b)=>a[1].localeCompare(b[1],'es'));
  setOptions(subject,options.length?options:[['','Sin materias asignadas']]);
  subject.disabled=!subject.value;
  draw();
 }
 function draw(){
  exportButton.disabled=true;
  exportButton.onclick=null;
  out.replaceChildren();
  if(!subject.value){
   out.append(el('p','Importa el profesorado y asigna las materias a sus docentes para ver sus resultados.'));
   return;
  }
  const teacherCode=teacher.value,subjectCode=subject.value;
  const selected=contexts.filter(row=>row.teacher===teacherCode&&row.subjectCode===subjectCode);
  const scope=[...new Map(selected.map(row=>[JSON.stringify([row.course,row.group]),{course:row.course,group:row.group}])).values()];
  const curriculumOrder=Object.keys(d.courses);
  scope.sort((a,b)=>curriculumOrder.indexOf(a.course)-curriculumOrder.indexOf(b.course)||a.group.localeCompare(b.group,'es'));
  const prefix=subjectCode+'_',codesByCourse=new Map();
  for(const {course} of scope){
   if(!codesByCourse.has(course))codesByCourse.set(course,new Set(d.mappings
    .filter(row=>row.Curso===course&&row['Código destino'].startsWith(prefix)).map(row=>row['Código destino'].slice(prefix.length))));
  }
  const dimensions=indicators.filter(({Código})=>[...codesByCourse.values()].some(codes=>codes.has(Código)));
  if(!dimensions.length){
   out.append(el('p','Esta materia no tiene dimensiones registradas para los cursos asignados.'));
   return;
  }
  const section=el('section'),wrap=el('div'),table=el('table');
  section.className='subject-overview';
  section.setAttribute('aria-label','Resultados del docente por dimensión');
  wrap.className='analysis-table-scroll staff-course-overview';
  const heading=teacherName(teacherCode)+' · '+(curriculumNames.get(subjectCode)??subjectCode);
  const columns=['Resultado conjunto',...scope.map(({course,group})=>formatCourse(course)+' · '+group)];
  const report=[];
  table.append(el('caption',heading));
  const header=table.createTHead().insertRow(),body=table.createTBody();
  for(const label of ['Dimensión',...columns]){
   const th=el('th',label);
   th.scope='col';
   header.append(th);
  }
  const teacherContexts=contexts.filter(row=>row.teacher===teacherCode);
  const teacherRows=rows.filter(row=>row.campaign===campaign.value&&row.teacher===teacherCode);
  const bySubject=new Map();
  for(const materia of new Set(teacherContexts.map(row=>row.subjectCode))){
   const courses=new Set(teacherContexts.filter(row=>row.subjectCode===materia).map(row=>row.course));
   const codes=new Set(d.mappings
    .filter(row=>courses.has(row.Curso)&&row['Código destino'].startsWith(materia+'_'))
    .map(row=>row['Código destino'].slice(materia.length+1)));
   bySubject.set(materia,new Map(indicators.filter(item=>codes.has(item.Código)).map(({Código:code})=>[
    code,subjectDistribution(teacherRows,{campaign:campaign.value,subjectCode:materia,code,teacher:teacherCode})
   ])));
  }
  const subjectResults=bySubject.get(subjectCode);
  const summaries=[
   resultSummary('Resultado global del docente',[...bySubject.values()].flatMap(values=>[...values.values()]),'indicadores por materia'),
   resultSummary('Resultado de la materia · '+(curriculumNames.get(subjectCode)??subjectCode),[...subjectResults.values()],'dimensiones')
  ];
  const summaryNote='Cada dimensión de una materia pesa lo mismo. La media incluye las dimensiones con resultado disponible.';
  const source=rows.filter(row=>row.campaign===campaign.value&&row.code.startsWith(prefix));
  for(const {Código:code,Dimensión:label} of dimensions){
   const row=body.insertRow(),th=el('th',code+' · '+label);
   th.scope='row';
   row.append(th);
   const results=[],scores=[];
   report.push({title:code+' · '+label,results,scores});
   const matching=source.filter(row=>row.code===prefix+code);
   for(const context of [{},...scope]){
    const cell=row.insertCell();
    if(context.course&&!codesByCourse.get(context.course).has(code)){
     cell.textContent='No aplica';
     results.push(cell.textContent);
     scores.push(null);
     continue;
    }
    const scoped=matching.filter(row=>!context.course||(row.course===context.course&&row.group===context.group));
    const result=context.course?subjectDistribution(scoped,{campaign:campaign.value,subjectCode,code,teacher:teacherCode}):subjectResults.get(code);
    distributionCell(cell,result,scoped.some(row=>row.teacher===teacherCode));
    if(!result){
     results.push(cell.textContent);
     scores.push(null);
     continue;
    }
    const format=value=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(value)+' %';
    const share=count=>format(100*count/result.ratings);
    const favorable=share(result.counts[2]+result.counts[3]);
    const distribution=result.counts.map((count,i)=>answers[i]+' '+share(count)).join(' · ');
    scores.push(distributionFavorability(result));
    results.push(favorable+' favorable · '+result.participants+' participantes · '+distribution);
   }
  }
  wrap.append(table);
  section.append(wrap);
  out.append(renderResultSummaries(summaries,summaryNote),section);
  const period=campaignCode(campaign.value);
  exportButton.disabled=false;
  exportButton.onclick=()=>{
   const pdf=textPdf(line=>{
    line('Tu opinión es importante V5 · Uso interno',{color:'0.57 0.16 0.55',after:5});
    line('Resultados por docente',{size:20,bold:true,after:5});
    line(heading,{size:13,bold:true});
    line('Convocatoria: '+period,{after:8});
    line('Favorabilidad: respuestas Bastante o Mucho.',{after:8});
    writeResultSummaries(line,summaries,summaryNote);
    for(const entry of report){
     line(entry.title,{size:12,bold:true,color:'0.57 0.16 0.55'});
     entry.results.forEach((value,i)=>{
      const band=favorabilityBand(entry.scores[i]);
      const text=Number.isFinite(entry.scores[i])?value+' · '+band.label:value;
      line(columns[i]+': '+text,{color:band.pdf});
     });
     line('',{after:7});
    }
   });
   const tag=period.replace(/[^\w-]/g,'_');
   downloadPdf(pdf,'Resultados_docente_'+subjectCode+'_'+tag+'.pdf');
  };
 }
 campaign.onchange=selectTeacher;
 teacher.onchange=selectSubject;
 subject.onchange=draw;
 selectTeacher();
}

function renderStaffSummary(root,byTutorial){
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
