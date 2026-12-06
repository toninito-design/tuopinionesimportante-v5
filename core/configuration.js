import {d,identity} from './dictionary.js';
import {templates} from './action-proposals.js';
export function subjects(course){
 return [...new Set(d.mappings.filter(m=>m.Curso===course).map(m=>m['Código destino']).filter(c=>typeof c==='string'&&c.includes('_')&&Object.hasOwn(templates,c.split('_').at(-1))).map(c=>c.slice(0,c.lastIndexOf('_'))))].sort();
}
export function groupIdentities(course){return (d.courses[course]?.find(q=>q.code==='GRUPO')?.options??[]).map(v=>identity(course,v)).filter(Boolean);}
export function addCampaign(state,c){
 if(!/^DEMO-[A-Z0-9-]+$/.test(c.id)||!/^\d{4}\/\d{2}$/.test(c.year)||!c.label?.trim())throw Error('Convocatoria sintética inválida');
 if(Number(c.year.slice(0,4))+1!==2000+Number(c.year.slice(-2)))throw Error('Curso académico incoherente');
 if(state.campaigns.some(x=>x.id===c.id))throw Error('Convocatoria duplicada');
 return {...state,campaigns:[...state.campaigns,{id:c.id,year:c.year,label:c.label,mode:'TEST'}]};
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
