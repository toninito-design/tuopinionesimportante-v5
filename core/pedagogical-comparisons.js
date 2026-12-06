import {aggregateIndicator} from './pedagogical-aggregation.js';
import {d} from './dictionary.js';
// Descriptive TEST comparisons, never a ranking or significance test.
export function comparePedagogy(rows,{campaign,course,group,code,subjectCode=null,level=null,teacher=null,previous=null,target=null,kind='group',weight='byParticipant',minDistinct=10}){
 if(!['group','subject','history','target'].includes(kind)||!['byRating','byParticipant','byGroup'].includes(weight)||!d.courses[course]||!group)throw Error('Comparativa inválida');
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 if(kind==='subject'&&!subjectCode||kind==='history'&&(!teacher||!subjectCode||!previous||previous===campaign)||kind==='target'&&(!Number.isFinite(target)||target<0||target>100))throw Error('Referencia inválida');
 if(subjectCode&&['ENG','SPE'].includes(subjectCode)&&!course.endsWith('P')&&!['A','B','C'].includes(level))throw Error('Nivel obligatorio');
 if(level!==null&&(!['ENG','SPE'].includes(subjectCode)||course.endsWith('P')))throw Error('Nivel incompatible');
 if(subjectCode&&!d.mappings.some(m=>m.Curso===course&&m['Código destino']===subjectCode+'_'+code))throw Error('Materia incompatible');
 // Remove cross-group identity conflicts before partitioning the sample.
 const identities=new Map(),bad=new Set();
 const key=r=>JSON.stringify([r.campaign,r.course,r.respondentId]);
 for(const r of rows.filter(r=>r.status==='valid')){const k=key(r);if(identities.has(k)&&identities.get(k)!==r.group)bad.add(k);identities.set(k,r.group);}
 const pool=rows.filter(r=>!bad.has(key(r))&&r.course===course&&(!subjectCode||r.code===subjectCode+'_'+code&&(r.level??null)===level));
 const current=pool.filter(r=>r.group===group&&(!teacher||r.teacher===teacher));
 const reference=kind==='history'?pool.filter(r=>r.group===group&&r.teacher===teacher):pool.filter(r=>r.group!==group);
 const summarize=(rs,c)=>aggregateIndicator(rs,{campaign:c,code,course,minDistinct})[weight];
 const a=summarize(current,campaign),b=kind==='target'?null:summarize(reference,kind==='history'?previous:campaign);
 const ref=kind==='target'?target:b?.favorable??null;
 return {kind,weight,code,current:a?.favorable??null,reference:ref,delta:a&&ref!==null?a.favorable-ref:null,status:a&&ref!==null?'available':'insufficient',descriptive:true};
}
