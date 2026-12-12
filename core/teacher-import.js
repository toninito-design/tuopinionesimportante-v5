import curriculum from '../config/curriculum.js';
import {addAssignment,groupIdentities,subjects} from './configuration.js';
import {d,isRetiredPrimarySubject} from './dictionary.js';

const key=value=>String(value??'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const aliases={
 course:['CURSO','NIVELCURRICULAR'],subject:['MATERIA','ASIGNATURA','CODIGOMATERIA'],
 teacher:['DOCENTE','PROFESOR','PROFESORA','PROFESORADO','NOMBREDOCENTE'],group:['GRUPO','CLASE'],
 level:['NIVEL','NIVELLINGUISTICO']
};
const courseNames=Object.keys(d.courses).flatMap(code=>{
 const [,year,stage]=code.match(/^(\d+)(.+)$/);
 return [code,year+({P:'PRIMARIA',ESO:'SECUNDARIA',BAC:'BACHILLERATO'}[stage]),year+'DE'+({P:'PRIMARIA',ESO:'ESO',BAC:'BACHILLERATO'}[stage]),year+'O'+stage].map(name=>[name,code]);
});
const courses=new Map(courseNames);
const catalog=Object.values(curriculum).flat();

export function importTeacherSheet(state,campaign,[headers,...rows]){
 if(!headers||!state.campaigns.some(c=>c.id===campaign))throw Error('Selecciona una convocatoria.');
 const columns=Object.fromEntries(Object.entries(aliases).map(([field,names])=>[field,headers.findIndex(h=>names.includes(key(h)))]));
 if(['course','subject','teacher'].some(field=>columns[field]<0))throw Error('El archivo necesita las columnas Curso, Materia y Docente.');
 const names={...state.teacherNames};
 let next={...state,teacherNames:names},added=0;
 const issues=[];
 rows.forEach((row,index)=>{
  if(row.every(cell=>!String(cell??'').trim()))return;
  try{
   const course=courses.get(key(row[columns.course]));
   if(!course)throw Error('Curso no reconocido.');
   const subject=key(row[columns.subject]);
   if((subject==='GP'||subject==='GLOBALPERSPECTIVE')&&isRetiredPrimarySubject(course,'GP'))return;
   const name=String(row[columns.teacher]??'').trim();
   if(!name)throw Error('Falta el docente.');
   const choices=[...new Set(catalog.filter(x=>x.Curso===course&&(key(x.Materia)===subject||key(x.Código)===subject)).map(x=>x.Código))];
   const subjectCode=subjects(course).find(code=>key(code)===subject)??(choices.length===1?choices[0]:null);
   if(!subjects(course).includes(subjectCode))throw Error('Materia no reconocida. Usa su código del catálogo.');
   const group=key(row[columns.group]),level=key(row[columns.level]);
   const linguistic=['ENG','SPE'].includes(subjectCode)&&!course.endsWith('P');
   const targets=new Map();
   for(const g of groupIdentities(course)){
    const value=linguistic?(subjectCode==='ENG'?g.ENG_NIVEL:g.SPE_NIVEL):null;
    if((group&&key(g.GRUPO_REF)!==group)||(level&&value!==level)||(linguistic&&!value))continue;
    targets.set(JSON.stringify([g.GRUPO_REF,value]),{group:g.GRUPO_REF,level:value});
   }
   if(!targets.size)throw Error('Grupo o nivel no reconocido.');
   if(!/^DEMO-T[0-9]+$/.test(name)&&!group&&targets.size>1&&rows.some((other,i)=>i!==index&&courses.get(key(other[columns.course]))===course&&key(other[columns.subject])===subject&&key(other[columns.teacher])!==key(name)))throw Error('Hay varios docentes para esta materia y curso. Indica el grupo.');
   const used=new Set([...Object.keys(names),...next.assignments.map(x=>x.teacher)]);
   let teacher=/^DEMO-T[0-9]+$/.test(name)?name:Object.keys(names).find(code=>names[code].toLocaleLowerCase()===name.toLocaleLowerCase());
   if(!teacher){let n=1;while(used.has('DEMO-T'+n))n++;teacher='DEMO-T'+n;}
   let draft=next,created=0;
   for(const target of targets.values()){
    const existing=draft.assignments.find(a=>a.campaign===campaign&&a.course===course&&a.subjectCode===subjectCode&&a.group===target.group&&a.level===target.level);
    if(existing?.teacher===teacher)continue;
    draft=addAssignment(draft,{campaign,course,subjectCode,teacher,...target});
    created++;
   }
   if(name!==teacher)names[teacher]=name;
   next=draft;
   added+=created;
  }catch(error){issues.push({row:index+2,message:error.message});}
 });
 return {state:issues.length?state:next,added:issues.length?0:added,issues};
}

export function isTutorSheet([headers = []]){
 const keys=headers.map(key);
 return aliases.course.some(name=>keys.includes(name))
  && aliases.group.some(name=>keys.includes(name))
  && [...aliases.teacher,'TUTOR','TUTORA'].some(name=>keys.includes(name))
  && !aliases.subject.some(name=>keys.includes(name));
}

export function importTutorSheet(state,campaign,data){
 if(!state.campaigns.some(c=>c.id===campaign))throw Error('Selecciona una convocatoria.');
 if(!isTutorSheet(data))throw Error('La hoja de tutorías necesita las columnas Curso, Grupo y Docente.');
 const [headers,...rows]=data;
 const column=names=>headers.findIndex(h=>names.includes(key(h)));
 const courseColumn=column(aliases.course),groupColumn=column(aliases.group);
 const tutorColumn=column([...aliases.teacher,'TUTOR','TUTORA']);
 const roster=new Map(),issues=[];
 rows.forEach((row,index)=>{
  const tutor=String(row[tutorColumn]??'').trim();
  if(!tutor)return;
  const course=courses.get(key(row[courseColumn]));
  const group=groupIdentities(course).find(g=>key(g.GRUPO_REF)===key(row[groupColumn]))?.GRUPO_REF;
  const id=JSON.stringify([course,group]);
  if(!group || (roster.has(id)&&roster.get(id).tutor!==tutor)){
   issues.push({row:index+2,message:group?'Hay más de un tutor indicado para el mismo curso y grupo.':'Curso o grupo no reconocido.'});
   return;
  }
  roster.set(id,{campaign,course,group,tutor});
 });
 if(issues.length)return {state,added:0,issues};
 const kept=(state.tutors??[]).filter(r=>r.campaign!==campaign||!roster.has(JSON.stringify([r.course,r.group])));
 return {state:{...state,tutors:[...kept,...roster.values()]},added:roster.size,issues};
}
