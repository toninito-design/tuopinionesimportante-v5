import indicators from '../config/indicadores.js';
import {d} from './dictionary.js';
import {executiveIndicators, stageMatches} from './executive-indicators.js';
// Synthetic-only aggregation. No production disclosure guarantees.
export function executiveTutorial(rows,{campaign,stage='Todas'}={}){
 if(!campaign||rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo datos sintéticos TEST');
 const selected=rows.filter(r=>r.campaign===campaign&&stageMatches(r.course,stage));
 const summarize=rs=>{
 const seen=new Map(),conflicts=new Set();
 for(const r of rs){if(!Number.isInteger(r.value)||r.value<1||r.value>4)continue;const key=JSON.stringify([r.course,r.group,r.respondentId,r.code]);if(seen.has(key)&&seen.get(key).value!==r.value)conflicts.add(key);else seen.set(key,r);}
 for(const k of conflicts)seen.delete(k);
 const v=[...seen.values()],n=new Set(v.map(r=>JSON.stringify([r.course,r.group,r.respondentId]))).size;
 return n<10?{suppressed:true,n:null,favorable:null,mean:null}:{suppressed:false,n,favorable:100*v.filter(r=>r.value>=3).length/v.length,mean:v.reduce((s,r)=>s+r.value,0)/v.length};
 };
 const tutorial=[1,2,3,4,5].map(i=>({code:'TU0'+i,...summarize(selected.filter(r=>r.scope==='course_group'&&r.code==='TU0'+i&&r.teacher==null&&r.level==null))}));
 return {tutorial,iat:tutorial.some(t=>t.suppressed)?null:tutorial.reduce((s,t)=>s+t.favorable,0)/5};
}
export function executiveDemo(rows,{campaign,stage='Todas',weight='byRating'}={}){
 const byCode=new Map(executiveIndicators(rows,{campaign,stage,weight}).map(m=>[m.code,m]));
 const dimensions=indicators.map(({Código:code,Dimensión:label})=>{
  const {participants:n,favorable,mean}=byCode.get(code);
  return {code,label,suppressed:n===null,n,favorable,mean};
 });
 return {dimensions,...executiveTutorial(rows,{campaign,stage}),globalIndex:null,mode:'TEST'};
}

export function demoRows(){
 const courses=['6P','2ESO','1BAC'];
 return ['DEMO-1','DEMO-2'].flatMap((campaign,c)=>courses.flatMap((course,s)=>{
  const codes=indicators.map(({Código})=>d.mappings.find(m=>
   m.Curso===course&&m['Código destino'].endsWith('_'+Código))?.['Código destino']);
  return Array.from({length:20},(_,i)=>{
   const response={campaign,course,group:'A',respondentId:'DEMO-'+i,mode:'TEST',status:'valid'};
   return [
    ...codes.flatMap((code,j)=>code?[{...response,scope:'subject',code,teacher:'DEMO-T1',value:i<12+(j+s+c)%7?3+i%2:1+i%2}]:[]),
    ...[1,2,3,4,5].map(j=>({...response,scope:'course_group',code:'TU0'+j,value:i<14+(j+s+c)%5?4:2}))
   ];
  }).flat();
 }));
}
