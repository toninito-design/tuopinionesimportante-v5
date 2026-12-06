import indicators from '../config/indicadores.js';
// Synthetic-only aggregation. No production disclosure guarantees.
export function executiveDemo(rows,{campaign,stage='Todas'}={}){
 if(!campaign||rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo datos sintéticos TEST');
 const selected=rows.filter(r=>r.campaign===campaign&&(stage==='Todas'||r.stage===stage));
 const summarize=rs=>{
 const seen=new Map(),conflicts=new Set();
 for(const r of rs){if(!Number.isInteger(r.value)||r.value<1||r.value>4)continue;const key=JSON.stringify([r.course,r.group,r.respondentId,r.code]);if(seen.has(key)&&seen.get(key).value!==r.value)conflicts.add(key);else seen.set(key,r);}
 for(const k of conflicts)seen.delete(k);
 const v=[...seen.values()],n=new Set(v.map(r=>JSON.stringify([r.course,r.group,r.respondentId]))).size;
 return n<10?{suppressed:true,n:null,favorable:null,mean:null}:{suppressed:false,n,favorable:100*v.filter(r=>r.value>=3).length/v.length,mean:v.reduce((s,r)=>s+r.value,0)/v.length};
 };
 const subject=selected.filter(r=>r.scope==='subject');
 const dimensions=indicators.map(i=>({code:i.Código,label:i.Dimensión,...summarize(subject.filter(r=>r.code.endsWith('_'+i.Código)))}));
 const tutorial=[1,2,3,4,5].map(i=>({code:'TU0'+i,...summarize(selected.filter(r=>r.scope==='course_group'&&r.code==='TU0'+i&&r.teacher==null&&r.level==null))}));
 return {dimensions,tutorial,iat:tutorial.some(t=>t.suppressed)?null:tutorial.reduce((s,t)=>s+t.favorable,0)/5,globalIndex:null,mode:'TEST'};
}
export function demoRows(){
 return ['DEMO-1','DEMO-2'].flatMap((campaign,c)=>[['Primaria','6P'],['ESO','2ESO'],['Bachillerato','1BAC']].flatMap(([stage,course],s)=>Array.from({length:20},(_,i)=>({campaign,stage,course,group:'A',respondentId:'DEMO-'+i,mode:'TEST'})).flatMap((r,i)=>[...indicators.map((q,j)=>({...r,scope:'subject',code:'DEMO_'+q.Código,value:i<12+(j+s+c)%7?3+i%2:1+i%2})),...[1,2,3,4,5].map(j=>({...r,scope:'course_group',code:'TU0'+j,value:i<14+(j+s+c)%5?4:2}))])));
}
