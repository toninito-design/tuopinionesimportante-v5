import {d} from './dictionary.js';
// Descriptive evidence engine: never produces EvCoGSE ratings.
// Input rows must already be normalized. Identifiers must be pseudonymous.
const SUBJECT_CODES=new Set(['PD01','PD02','AC01','CP01','MA03','PL01','EV03','PE01','AP02','PE03','CD04','CL01','CL06','CL07']);
const TUTOR_CODES=new Set(['TU01','TU02','TU03','TU04','TU05']);
const SUBJECT_NAME=/^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;
const LANGUAGE=/^(ENG|SPE)(?:_|$)/;

function validate({scope,code,course,group,teacher,campaign,level,minDistinct,mode}){
 if(!['TEST','REAL'].includes(mode))throw Error('Invalid mode');
 if(!d.mappings.some(m=>m.Curso===course&&m['Código destino']===code))throw Error('Unknown curricular destination');
 if(!campaign||!course||!group||!['subject','course_group'].includes(scope))throw Error('Missing scope');
 if(!Number.isInteger(minDistinct)||minDistinct<10)throw Error('Minimum sample must be at least 10');
 if(scope==='course_group'){
  if(!TUTOR_CODES.has(code)||teacher!=null||level!=null)throw Error('Invalid tutorial attribution');
 }else{
  const parts=typeof code==='string'?code.split('_'):[];
  const last=parts.pop();
  if(!teacher||!SUBJECT_CODES.has(last)||!parts.length||!SUBJECT_NAME.test(parts.join('_')))throw Error('Invalid subject attribution');
  const linguistic=LANGUAGE.test(code)&&!String(course).endsWith('P');
  if(linguistic?!['A','B','C'].includes(level):level!=null)throw Error('Invalid language level');
 }
}
export function indicator(records,{scope,code,course,group,teacher,campaign,level,minDistinct=10,mode='REAL'}={}){
 validate({scope,code,course,group,teacher,campaign,level,minDistinct,mode});
 if(!Array.isArray(records))throw Error('Expected records array');
 const seen=new Map(),conflicts=new Set();
 const groups=new Map();for(const r of records){if(r.mode!==mode||r.campaign!==campaign||r.course!==course||r.status!=='valid')continue;if(groups.has(r.respondentId)&&groups.get(r.respondentId)!==r.group)conflicts.add(r.respondentId);else groups.set(r.respondentId,r.group);}
 const linguistic=scope==='subject'&&LANGUAGE.test(code)&&!String(course).endsWith('P');
 for(const r of records){
  if(r.campaign!==campaign||r.course!==course||r.group!==group||r.code!==code||r.scope!==scope||
     r.mode!==mode||r.status!=='valid'||typeof r.respondentId!=='string'||!r.respondentId||
     !Number.isInteger(r.value)||r.value<1||r.value>4)continue;
  if(scope==='subject'&&(r.teacher!==teacher||((r.level??null)!==(level??null))))continue;
  // Group-level responses must not carry teacher attribution.
  if(scope==='course_group'&&(r.teacher!=null||r.level!=null))continue;
  if(seen.has(r.respondentId)&&seen.get(r.respondentId)!==r.value)conflicts.add(r.respondentId);
  else seen.set(r.respondentId,r.value);
 }
 for(const id of conflicts)seen.delete(id);
 const v=[...seen.values()],n=v.length;
 if(n<minDistinct)return {code,suppressed:true,provisional:true,n:null,favorable:null,mean:null,distribution:null};
 return {code,suppressed:false,provisional:false,n,
  favorable:100*v.filter(x=>x>=3).length/n,
  mean:v.reduce((a,b)=>a+b,0)/n,
  distribution:[1,2,3,4].map(x=>v.filter(y=>y===x).length)};
}
export function tutorialIndex(records,filter){
 const {teacher,level,...groupFilter}=filter;
 if(teacher!=null||level!=null)throw Error('Tutorial index cannot have teacher or language level');
 const indicators=[1,2,3,4,5].map(i=>indicator(records,{...groupFilter,scope:'course_group',code:'TU0'+i}));
 return {indicators,index:indicators.some(x=>x.favorable===null)?null:indicators.reduce((a,b)=>a+b.favorable,0)/5};
}
export function interpretation(metric){
 if(metric.suppressed||metric.favorable===null)return 'Evidencia no publicable: muestra insuficiente o sin datos.';
 const p=metric.favorable;
 return 'Indicador '+metric.code+': '+p.toFixed(1)+' % de respuestas favorables (n='+metric.n+'). '+
 (p>=75?'Fortaleza percibida.':p>=60?'Aspecto susceptible de mejora.':'Prioridad de análisis.')+
 ' Contrastar con otras evidencias; no constituye una calificación EvCoGSE.';
}
