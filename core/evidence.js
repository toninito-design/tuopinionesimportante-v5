// Local descriptive evidence only. Inputs must be normalized, scoped and deduplicated.
export function indicator(records,{scope,code,course,group,teacher,campaign,level, minDistinct=10}){
 if(!campaign||!course||!group||!['subject','course_group'].includes(scope))throw Error('Missing scope');
 if(scope==='subject'&&(!teacher||! /^[A-Z0-9_]+_(PD01|PD02|AC01|CP01|MA03|PL01|EV03|PE01|AP02|PE03|CD04|CL01|CL06|CL07)$/.test(code)))throw Error('Invalid subject attribution');
 if(scope==='course_group'&&!/^TU0[1-5]$/.test(code))throw Error('Invalid tutorial attribution');
 const linguistic=/^(ENG|SPE)_/.test(code)&&!course.endsWith('P');
 if(scope==='subject'&&linguistic&&!['A','B','C'].includes(level))throw Error('Missing language level');
 const seen=new Map(),conflicts=new Set();
 for(const r of records){if(r.campaign!==campaign||r.course!==course||r.group!==group||r.code!==code||r.scope!==scope||r.mode!=='REAL'||r.status!=='valid'||!r.respondentId||!Number.isInteger(r.value)||r.value<1||r.value>4||(scope==='subject'&&(r.teacher!==teacher||(linguistic&&r.level!==level))))continue;
 if(seen.has(r.respondentId)&&seen.get(r.respondentId)!==r.value)conflicts.add(r.respondentId);else seen.set(r.respondentId,r.value);}
 for(const id of conflicts)seen.delete(id);
 const v=[...seen.values()],n=v.length;
 if(n<Math.max(10,minDistinct))return {code,suppressed:true,provisional:true,n:null,favorable:null,mean:null,distribution:null};
 return {code,suppressed:false,provisional:false,n,favorable:100*v.filter(x=>x>=3).length/n,mean:v.reduce((a,b)=>a+b,0)/n,distribution:[1,2,3,4].map(x=>v.filter(y=>y===x).length)};
}
export function tutorialIndex(records,filter){const indicators=[1,2,3,4,5].map(i=>indicator(records,{...filter,scope:'course_group',code:'TU0'+i}));return {indicators,index:indicators.some(x=>x.favorable===null)?null:indicators.reduce((a,b)=>a+b.favorable,0)/5};}
export function interpretation(metric){if(metric.suppressed||metric.favorable===null)return 'Evidencia no publicable: muestra insuficiente o sin datos.';const p=metric.favorable;return 'Indicador '+metric.code+': '+p.toFixed(1)+' % de respuestas favorables (n='+metric.n+'). '+(p>=75?'Fortaleza percibida.':p>=60?'Aspecto susceptible de mejora.':'Prioridad de análisis.')+' Contrastar con otras evidencias; no constituye una calificación EvCoGSE.';}
