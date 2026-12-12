import {d,identity} from './dictionary.js';
import {templates} from './action-proposals.js';
export function subjects(course){
 return [...new Set(d.mappings.filter(m=>m.Curso===course).map(m=>m['Código destino']).filter(c=>typeof c==='string'&&c.includes('_')&&Object.hasOwn(templates,c.split('_').at(-1))).map(c=>c.slice(0,c.lastIndexOf('_'))))].sort();
}
export function groupIdentities(course){return (d.courses[course]?.find(q=>q.code==='GRUPO')?.options??[]).map(v=>identity(course,v)).filter(Boolean);}
const monthCode=/^(?:DEMO-)?((?:ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)-[0-9]{4})(?:-[0-9]+)?$/;
export const campaignCode=id=>monthCode.exec(id)?.[1]??id;

export function addCampaign(state,c){
 const raw=String(c.id??'').trim();
 const slug=raw.normalize('NFD').replace(/\p{Diacritic}/gu,'').toUpperCase()
  .replace(/[^A-Z0-9-]+/g,'-').replace(/^-+|-+$/g,'');
 const month=monthCode.exec(slug);
 const id=month?'DEMO-'+month[1]:/^DEMO-[A-Z0-9-]+$/.test(raw)?raw:slug.startsWith('DEMO-')?slug:'DEMO-'+slug;
 if(!/[A-Z0-9]/.test(id.slice(5)))throw Error('Escribe un código para la convocatoria.');
 const year=String(c.year??'').trim().replace(/^(\d{4})\s*[-–/]\s*(?:20)?(\d{2})$/,'$1/$2');
 if(!/^\d{4}\/\d{2}$/.test(year))throw Error('Escribe el curso académico, por ejemplo 2026/27.');
 if((Number(year.slice(0,4))+1)%100!==Number(year.slice(-2)))throw Error('Los dos años del curso académico deben ser consecutivos.');
 const label=c.label?.trim();
 if(!label)throw Error('Escribe una descripción para la convocatoria.');
 if(state.campaigns.some(x=>x.id===id))throw Error('Ya existe una convocatoria con ese código.');
 return {...state,campaigns:[...state.campaigns,{id,year,label,mode:'TEST'}]};
}
export function addAssignment(state,a){
 if(!state.campaigns.some(c=>c.id===a.campaign)||!/^DEMO-T[0-9]+$/.test(a.teacher)||!subjects(a.course).includes(a.subjectCode))throw Error('Asignación inválida');
 if(typeof a.group!=='string'||!a.group.trim())throw Error('Grupo obligatorio');
 const linguistic=['ENG','SPE'].includes(a.subjectCode)&&!a.course.endsWith('P');
 if(linguistic?!['A','B','C'].includes(a.level):a.level!=null)throw Error('Nivel incompatible');
 if(!groupIdentities(a.course).some(g=>g.GRUPO_REF===a.group&&(!linguistic||(a.subjectCode==='ENG'?g.ENG_NIVEL:g.SPE_NIVEL)===a.level)))throw Error('Grupo o nivel no contemplado en el diccionario');
 const keys=['campaign','course','group','subjectCode','level'];
 if(state.assignments.some(x=>keys.every(k=>(x[k]??null)===(a[k]??null))))throw Error('Asignación duplicada o ambigua');
 return {...state,assignments:[...state.assignments,Object.fromEntries([...keys,'teacher'].map(k=>[k,a[k]??null]))]};
}
export const emptyConfiguration=()=>({campaigns:[],assignments:[]});
