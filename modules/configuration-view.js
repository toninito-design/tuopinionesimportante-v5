import {campaignCode} from '../core/configuration.js';
import {readXlsx} from '../core/xlsx-reader.js';
import {parseCSV} from '../core/import-staging.js';
import {importTeacherSheet,importTutorSheet,isTutorSheet} from '../core/teacher-import.js';
import {testStore} from '../core/test-store.js';
import {userMessage} from './user-message.js';
import {addCampaign,addAssignment,subjects} from '../core/configuration.js';
import {d,subjectLevels} from '../core/dictionary.js';
import {getConfiguration,setConfiguration} from './workspace.js';
export {getConfiguration};
export const teacherName=code=>getConfiguration().teacherNames?.[code]??code;
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderConfiguration(root,section){
 let state=getConfiguration();
 root.append(el('p','La configuración se guarda en este navegador.'));
 const fields={},form=el('div'),out=el('div'),msg=el('p'),tutors=el('section');
 function field(k,label,values){const l=el('label',label+' '),n=el(values?'select':'input');if(values)for(const v of values)n.append(new Option(k==='campaign'?campaignCode(v):v,v));fields[k]=n;n.id='config-'+k;n.setAttribute('aria-label',label);l.htmlFor=n.id;l.append(n);form.append(l);return n;}
 const campaignMode=section==='Convocatorias e incidencias';
 if(campaignMode){field('id','Código').placeholder='DICIEMBRE-2026';field('year','Curso académico').placeholder='2026/27';field('label','Descripción ficticia');}
 else {field('campaign','Convocatoria',state.campaigns.map(c=>c.id));const course=field('course','Curso',Object.keys(d.courses));const subject=field('subjectCode','Materia',subjects(course.value));field('group','Grupo');const level=field('level','Nivel',['—']);const updateLevels=()=>level.replaceChildren(...['—',...subjectLevels(course.value,subject.value)].map(v=>new Option(v,v)));subject.onchange=updateLevels;course.onchange=()=>{subject.replaceChildren(...subjects(course.value).map(v=>el('option',v)));updateLevels();};updateLevels();field('teacher','Docente ficticio').placeholder='DEMO-T1';}
 const b=el('button','Añadir');root.append(form,b,msg,out);
 if(!campaignMode){
  root.append(tutors);
  fields.campaign.onchange=draw;
  const area=el('section'),file=el('input'),sheet=el('select'),upload=el('button','Importar profesorado'),status=el('p');
  file.type='file';file.accept='.xlsx,.csv';file.setAttribute('aria-label','Excel de profesorado');
  sheet.hidden=true;sheet.setAttribute('aria-label','Hoja de profesorado');
  status.setAttribute('role','status');
  area.append(el('h3','Cargar Excel de profesorado'),el('p','El Excel maestro carga las hojas Materias y Tutorías juntas. En Tutorías, indica Curso, Grupo y Docente.'),file,sheet,upload,status);
  root.insertBefore(area,b);
  let workbook,version=0;
  const sheetKey=name=>name.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const masterSheets=()=>['materias','tutorias'].map(name=>workbook.find(entry=>sheetKey(entry.name)===name)).filter(Boolean);
  file.onchange=()=>{version++;workbook=null;sheet.hidden=true;sheet.replaceChildren();status.textContent='';};
  upload.disabled=!fields.campaign.value;
  upload.onclick=async()=>{
   const selected=file.files[0],campaign=fields.campaign.value,token=++version;
   status.textContent='';upload.disabled=true;
   try{
    if(!selected||selected.size>5_000_000)throw Error('Selecciona un archivo de hasta 5 MB.');
    let sheets;
    if(/\.xlsx$/i.test(selected.name)){
     if(!workbook){
      const loaded=await readXlsx(await selected.arrayBuffer());
      if(token!==version)return;
      workbook=loaded;
      if(!workbook.length)throw Error('El libro no contiene hojas.');
      sheet.replaceChildren(...workbook.map(({name},i)=>new Option(name,String(i))));
      sheet.hidden=workbook.length<2||masterSheets().length===2;
      if(!sheet.hidden){status.textContent='Selecciona la hoja y pulsa Importar profesorado.';return;}
     }
     const master=masterSheets();
     sheets=await Promise.all((master.length===2?master:[workbook[Number(sheet.value)]]).map(async entry=>({
      name:entry.name,data:await entry.rows(),tutoring:sheetKey(entry.name)==='tutorias'
     })));
    }else{
     const raw=await selected.text();
     const data=[';',',','\t'].map(separator=>{try{return parseCSV(raw,separator);}catch{return [];}})
      .find(rows=>(rows[0]?.length??0)>=3)??[];
     sheets=[{data}];
    }
    if(token!==version||!area.isConnected||campaign!==fields.campaign.value)return;
    let next=state,assigned=0,loadedTutors=null,hasSubjects=false;
    for(const {name,data,tutoring} of sheets){
     const isTutoring=tutoring||isTutorSheet(data);
     const result=(isTutoring?importTutorSheet:importTeacherSheet)(next,campaign,data);
     if(result.issues.length){
      status.replaceChildren(...result.issues.map(i=>el('div',(name?name+' · ':'')+'Fila '+i.row+' · '+i.message)));
      return;
     }
     next=result.state;
     if(isTutoring)loadedTutors=result.added;
     else{hasSubjects=true;assigned=result.added;}
    }
    const rematched=hasSubjects?testStore.rematch(campaign,next.assignments):0;
    setConfiguration(state=next);
    status.textContent=[
     hasSubjects?assigned+' asignaciones añadidas':null,
     loadedTutors===null?null:loadedTutors+' tutorías cargadas',
     hasSubjects?rematched+' lotes de resultados actualizados':null
    ].filter(Boolean).join(' · ');
    draw();
   }catch(error){status.textContent=userMessage(error);}
   finally{upload.disabled=!fields.campaign.value;}
  };
 }

 function draw(){const data=campaignMode?state.campaigns:state.assignments;out.replaceChildren(el('p',data.length+' registros'));const t=el('table');for(const r of data){const tr=t.insertRow();for(const [k,v] of Object.entries(r))if(k!=='mode')tr.insertCell().textContent=(k==='teacher'?teacherName(v):['id','campaign'].includes(k)?campaignCode(v):v)??'—';}out.append(t);if(!campaignMode)drawTutors();}
 function drawTutors(){
  const rows=(state.tutors??[]).filter(r=>r.campaign===fields.campaign.value);
  tutors.replaceChildren(el('h3','Tutorías'));
  if(!rows.length){tutors.append(el('p','Todavía no hay tutorías cargadas para esta convocatoria.'));return;}
  const table=el('table'),header=table.createTHead().insertRow(),body=table.createTBody();
  for(const label of ['Curso','Grupo','Tutor o tutora'])header.append(el('th',label));
  for(const {course,group,tutor} of rows){
   const row=body.insertRow();
   for(const value of [course,group,tutor])row.insertCell().textContent=value;
  }
  tutors.append(table);
 }
 b.onclick=()=>{try{const a=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));if(a.level==='—')a.level=null;const next=campaignMode?addCampaign(state,a):addAssignment(state,a);if(!campaignMode)testStore.rematch(a.campaign,next.assignments);setConfiguration(state=next);msg.textContent='Registro añadido.';draw();}catch(e){msg.textContent=userMessage(e);}};
 draw();
}
