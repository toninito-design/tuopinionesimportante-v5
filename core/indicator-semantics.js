// Semantic contract for normalized answers; no raw text retained.
export function classifyAnswer(answer,{blocked=false}={}){
 if(blocked)return 'review';
 switch(answer.status){
 case 'valid':return Number.isInteger(answer.value)&&answer.value>=1&&answer.value<=4?'valid':'non_rating';
 case 'blank':case 'missing':case 'optional_blank':return 'missing';
 case 'structural_blank':return 'not_applicable';
 case 'special':return 'special';
 case 'invalid':return 'invalid';
 case 'review':case 'unexpected_answer':return 'review';
 default:throw Error('Unknown answer status');
 }
}
export function summarizeAnswers(answers,{minDistinct=10}={}){
 if(!Number.isInteger(minDistinct)||minDistinct<10)throw Error('Invalid minimum');
 const seen=new Map();
 for(const a of answers){if(typeof a.respondentId!=='string'||!/^DEMO-[0-9]+$/.test(a.respondentId)||a.mode!=='TEST')throw Error('Solo TEST');const state=classifyAnswer(a,{blocked:a.blocked});const value=state==='valid'?a.value:null;const prior=seen.get(a.respondentId);if(!prior)seen.set(a.respondentId,{state,value});else if(prior.state!==state||prior.value!==value)seen.set(a.respondentId,{state:'review',value:null});}
 const counts=Object.fromEntries(['valid','missing','not_applicable','special','invalid','review','non_rating'].map(k=>[k,0]));
 const values=[];for(const a of seen.values()){counts[a.state]++;if(a.state==='valid')values.push(a.value);}
 const n=values.length;
 if(n<minDistinct)return {status:'insufficient',counts:null,n:null,favorable:null,mean:null,distribution:null};
 return {status:'available',counts,n,favorable:100*values.filter(v=>v>=3).length/n,mean:values.reduce((s,v)=>s+v,0)/n,distribution:[1,2,3,4].map(v=>values.filter(x=>x===v).length)};
}
