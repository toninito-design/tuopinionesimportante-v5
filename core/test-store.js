import {groupIdentities,subjects} from './configuration.js';
import {themes} from './voice-demo.js';
import {d} from './dictionary.js';
// In-memory TEST repository. No production authorization or persistence.
export function createTestStore(){
 const batches=new Map(), qualitative=[], census=new Map();
 function setCensus({campaign,course,group,expected}){if(!/^DEMO-[A-Z0-9-]+$/.test(campaign)||!groupIdentities(course).some(g=>g.GRUPO_REF===group)||!Number.isInteger(expected)||expected<1||expected>1000)throw Error('Censo TEST inválido');census.set(JSON.stringify([campaign,course,group]),{campaign,course,group,expected});}

 const active=()=>[...batches.values()].filter(b=>b.summary.status==='active');
 function annul(id){const b=batches.get(id);if(!b||b.summary.status!=='active')throw Error('Lote no activo');const keys=new Set(b.records.map(r=>JSON.stringify([r.campaign,r.course,r.group,r.respondentId])));for(let i=qualitative.length-1;i>=0;i--)if(keys.has(JSON.stringify([qualitative[i].campaign,qualitative[i].course,qualitative[i].group,qualitative[i].respondentId])))qualitative.splice(i,1);b.records=[];b.submissions=[];b.answerStates=[];b.summary.status='annulled';b.summary.annulledAt=new Date().toISOString();return structuredClone(b.summary);}

 function addVoice(r){if(r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)||!/^DEMO-[A-Z0-9-]+$/.test(r.campaign)||!d.courses[r.course]||!r.group||!['institutional','subject','course_group'].includes(r.scope)||!themes.includes(r.theme)||!['strength','improvement','suggestion'].includes(r.kind)||typeof r.reviewed!=='boolean'||typeof r.sensitive!=='boolean')throw Error('Etiqueta TEST inválida');if(!active().some(b=>b.records.some(x=>x.campaign===r.campaign&&x.course===r.course&&x.group===r.group&&x.respondentId===r.respondentId)))throw Error('Participante TEST no importado');qualitative.push(Object.fromEntries(['mode','respondentId','campaign','course','group','scope','theme','kind','reviewed','sensitive'].map(k=>[k,r[k]])));}
 function commit({id,campaign,records,issues,source=null,review=[],submissions=null,answerStates=[]}){
  if(!/^DEMO-[A-Z0-9-]+$/.test(id)||!/^DEMO-[A-Z0-9-]+$/.test(campaign)||batches.has(id))throw Error('Lote TEST inválido o duplicado');
  if(!Array.isArray(records)||!Array.isArray(issues))throw Error('Lote inválido');
  if(records.some(r=>r.mode!=='TEST'||r.campaign!==campaign||!/^DEMO-[0-9]+$/.test(r.respondentId)||!['subject','course_group'].includes(r.scope)||!Number.isInteger(r.value)||r.value<1||r.value>4||(r.scope==='subject'?!/^DEMO-T[0-9]+$/.test(r.teacher):r.teacher!=null||r.level!=null)))throw Error('Registro no permitido');
  const safe=records.map(r=>Object.fromEntries(['campaign','course','group','mode','respondentId','code','value','status','scope','teacher','level'].filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])));
  if(safe.some(r=>r.status!=='valid'||!r.group||!d.mappings.some(m=>m.Curso===r.course&&m['Código destino']===r.code)))throw Error('Destino o estado inválido');
  for(const r of safe){const subject=r.code.slice(0,r.code.lastIndexOf('_'));const tutorial=/^TU0[1-5]$/.test(r.code);if(tutorial!==(r.scope==='course_group'))throw Error('Ámbito incompatible');const linguistic=!tutorial&&['ENG','SPE'].includes(subject)&&!r.course.endsWith('P');if(!tutorial&&!subjects(r.course).includes(subject))throw Error('Materia incompatible');if(!linguistic&&r.level!=null)throw Error('Nivel incompatible');if(!groupIdentities(r.course).some(g=>g.GRUPO_REF===r.group&&(!linguistic||(subject==='ENG'?g.ENG_NIVEL:g.SPE_NIVEL)===r.level)))throw Error('Grupo o nivel incompatible');}
  if(source&&(!/^[a-f0-9]{64}$/.test(source.hash)||!d.courses[source.course]||safe.some(r=>r.course!==source.course)||!Number.isInteger(source.sheet)||source.sheet<0))throw Error('Origen inválido');
  if(source&&active().some(b=>b.summary.campaign===campaign&&b.summary.source?.hash===source.hash&&b.summary.source?.course===source.course&&b.summary.source?.sheet===source.sheet))throw Error('Archivo ya importado en este contexto');
  const submitted=submissions??safe;const safeSub=[...new Map(submitted.map(r=>{if(r.mode!=='TEST'||r.campaign!==campaign||!/^DEMO-[0-9]+$/.test(r.respondentId)||!groupIdentities(r.course).some(g=>g.GRUPO_REF===r.group))throw Error('Envío inválido');const x={campaign,course:r.course,group:r.group,mode:'TEST',respondentId:r.respondentId};return [JSON.stringify(x),x];})).values()];
  const existing=active().flatMap(b=>b.submissions);
  const key=r=>JSON.stringify([r.campaign,r.course,r.respondentId]);
  const identities=new Map();for(const r of safeSub){if(source&&r.course!==source.course)throw Error('Curso de envío incompatible');const k=key(r);if(identities.has(k)&&identities.get(k)!==r.group)throw Error('Identidad curricular contradictoria');identities.set(k,r.group);}
  if(safe.some(r=>identities.get(key(r))!==r.group))throw Error('Valoración sin envío compatible');
  if(!Array.isArray(answerStates))throw Error('Estados inválidos');const stateKeys=new Set();const safeStates=answerStates.map(r=>{const k=JSON.stringify([r.course,r.respondentId,r.code]);if(r.mode!=='TEST'||r.campaign!==campaign||identities.get(key(r))!==r.group||!d.courses[r.course]?.some(q=>q.code===r.code)||!['valid','missing','not_applicable','special','invalid','review','non_rating'].includes(r.state)||typeof r.present!=='boolean'||stateKeys.has(k))throw Error('Estado semántico inválido');stateKeys.add(k);return Object.fromEntries(['campaign','course','group','mode','respondentId','code','state','present'].map(k=>[k,r[k]]));});
  const prior=new Set(existing.map(key));
  if(safeSub.some(r=>prior.has(key(r)))||safe.some(r=>prior.has(key(r))))throw Error('Participante ya importado en otro lote');
  const summary={id,campaign,records:safe.length,participants:new Set(safe.map(key)).size,submitted:new Set(safeSub.map(key)).size,issues:issues.length,mode:'TEST',status:'active',createdAt:new Date().toISOString(),source:source?{hash:source.hash,course:source.course,sheet:source.sheet}:null,review:review.map(r=>({row:r.row,reason:r.reason,code:r.code,action:r.action})),assignments:[...new Map(safe.filter(r=>r.scope==='subject').map(r=>{const a={course:r.course,group:r.group,subjectCode:r.code.slice(0,r.code.lastIndexOf('_')),level:r.level??null,teacher:r.teacher};return [JSON.stringify(a),a];})).values()]};
  batches.set(id,{summary,records:structuredClone(safe),submissions:structuredClone(safeSub),answerStates:structuredClone(safeStates)});
  return structuredClone(summary);
 }
 return {commit,annul,answerStates:()=>structuredClone(active().flatMap(b=>b.answerStates)),submissions:()=>structuredClone(active().flatMap(b=>b.submissions)),setCensus,roster:()=>structuredClone([...census.values()]),history:()=>Array.from(batches.values(),b=>structuredClone(b.summary)),addVoice,voiceRecords:()=>structuredClone(qualitative),records:()=>structuredClone(active().flatMap(b=>b.records)),list:()=>active().map(b=>structuredClone(b.summary)),clear:()=>{batches.clear();qualitative.length=0;census.clear();}};
}
export const testStore=createTestStore();
