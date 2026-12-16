import {d} from './dictionary.js';
import indicators from '../config/indicadores.js';
// TEST only; compare weighting methods without choosing an institutional score.
function indicatorValues(rows,{campaign,code,course,group,subjectCode,minDistinct}){
 if(!/^DEMO-[A-Z0-9-]+$/.test(campaign)||!indicators.some(i=>i.Código===code)||!Number.isInteger(minDistinct)||minDistinct<10)throw Error('Contexto inválido');
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const selected=rows.filter(r=>r.campaign===campaign&&(!course||r.course===course)&&(!group||r.group===group)&&r.scope==='subject'&&r.status==='valid'&&(subjectCode?r.code===subjectCode+'_'+code:r.code.endsWith('_'+code)));
 const identities=new Map(),bad=new Set(),seen=new Map(),conflicts=new Set();
 for(const r of rows.filter(r=>r.campaign===campaign&&r.status==='valid')){const k=JSON.stringify([r.course,r.respondentId]);if(identities.has(k)&&identities.get(k)!==r.group)bad.add(k);identities.set(k,r.group);}
 for(const r of selected){
 if(!d.mappings.some(m=>m.Curso===r.course&&m['Código destino']===r.code)||!Number.isInteger(r.value)||r.value<1||r.value>4||(r.teacher!==null&&!/^DEMO-T[0-9]+$/.test(r.teacher)))throw Error('Valoración incompatible');
 const person=JSON.stringify([r.course,r.respondentId]);if(bad.has(person))continue;
 const k=JSON.stringify([person,r.code]);const old=seen.get(k);
 if(old&&(old.value!==r.value||old.teacher!==r.teacher||(old.level??null)!==(r.level??null)))conflicts.add(k);else seen.set(k,r);
 }
 for(const k of conflicts)seen.delete(k);
 return [...seen.values()];
}

export function subjectDistribution(rows,filters){
 const {subjectCode,minDistinct=10,teacher}=filters;
 if(!subjectCode)throw Error('Selecciona una materia');
 const entries=indicatorValues(rows,{...filters,minDistinct});
 return distribution(teacher===undefined?entries:entries.filter(row=>row.teacher===teacher),minDistinct);
}

function distribution(entries,minDistinct){
 const participants=new Set(entries.map(r=>JSON.stringify([r.course,r.respondentId]))).size;
 if(participants<minDistinct)return null;
 const counts=[0,0,0,0];
 for(const row of entries)counts[row.value-1]++;
 return {participants,ratings:entries.length,counts};
}

export function subjectDistributionsByTeacher(rows,filters){
 const {subjectCode,minDistinct=10,level}=filters;
 if(!subjectCode)throw Error('Selecciona una materia');
 const entries=indicatorValues(rows,{...filters,minDistinct});
 const buckets=new Map();
 for(const row of entries){
  if(level&&row.level!==level)continue;
  const key=row.teacher??JSON.stringify([row.course,row.group]);
  if(!buckets.has(key))buckets.set(key,{teacher:row.teacher,course:row.course,group:row.group,entries:[]});
  buckets.get(key).entries.push(row);
 }
 return [...buckets.values()].map(({entries,...context})=>({...context,result:distribution(entries,minDistinct)}));
}

export function aggregateIndicator(rows,{campaign,code,course,group,teacher,minDistinct=10}){
 const entries=indicatorValues(rows,{campaign,code,course,group,minDistinct});
 const values=teacher===undefined?entries:entries.filter(row=>row.teacher===teacher);
 const people=new Map(),groups=new Map();
 for(const r of values){const p=JSON.stringify([r.course,r.respondentId]),g=JSON.stringify([r.course,r.group]);if(!people.has(p))people.set(p,[]);people.get(p).push(r.value);if(!groups.has(g))groups.set(g,{ids:new Set(),values:[]});groups.get(g).ids.add(p);groups.get(g).values.push(r.value);}
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const metric=a=>({favorable:100*a.filter(v=>v>=3).length/a.length,mean:mean(a)});
 const average=a=>({favorable:mean(a.map(x=>x.favorable)),mean:mean(a.map(x=>x.mean))});
 if(people.size<minDistinct)return {status:'insufficient',participants:null,ratings:null,byRating:null,byParticipant:null,byGroup:null};
 return {status:'available',participants:people.size,ratings:values.length,byRating:metric(values.map(r=>r.value)),byParticipant:average([...people.values()].map(metric)),byGroup:[...groups.values()].some(g=>g.ids.size<minDistinct)?null:average([...groups.values()].map(g=>metric(g.values)))};
}
