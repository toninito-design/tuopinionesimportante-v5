import {collectGlobalAnswers,globalChoicesValid} from './global-results.js';
import {voiceQuestions} from './forms-comments.js';
import {taxonomy} from '../config/voice-taxonomy.js';
import {groupIdentities,subjects} from './configuration.js';
import {reviewVoiceLabels, voiceIdentity} from './voice-review.js';
import {d,isRetiredPrimaryQuestion} from './dictionary.js';
import {stageImport} from './import-staging.js';
export function createTestStore(){
 const batches=new Map(), qualitative=new Map(), census=new Map();
 function setCensus({campaign,course,group,expected}){if(!/^DEMO-[A-Z0-9-]+$/.test(campaign)||!groupIdentities(course).some(g=>g.GRUPO_REF===group)||!Number.isInteger(expected)||expected<1||expected>1000)throw Error('Censo TEST inválido');census.set(JSON.stringify([campaign,course,group]),{campaign,course,group,expected});}

 const active=()=>[...batches.values()].filter(b=>b.summary.status==='active');
 const submissions=()=>active().flatMap(b=>b.submissions);

 function annul(id){
  const b=batches.get(id);
  if(!b||b.summary.status!=='active')throw Error('Lote no activo');
  const removed=new Set(b.submissions.map(voiceIdentity));
  for(const [key,label] of qualitative){
   if(removed.has(voiceIdentity(label)))qualitative.delete(key);
  }
  b.records=[];b.submissions=[];b.answerStates=[];b.comments=[];b.globalAnswers=[];b.rebuild=null;
  b.summary.status='annulled';b.summary.annulledAt=new Date().toISOString();
  return structuredClone(b.summary);
 }

 function importVoice(rows){
  const result=reviewVoiceLabels(rows,submissions());
  for(const label of result.labels){
   const key=JSON.stringify([voiceIdentity(label),label.scope,label.theme,label.kind]);
   const previous=qualitative.get(key);
   if(previous){
    // Reimporting a label cannot release a pending or sensitive record.
    label.reviewed=previous.reviewed&&label.reviewed;
    label.sensitive=previous.sensitive||label.sensitive;
   }
   qualitative.set(key,label);
  }
  return {labels:result.labels.length,reviewRequired:result.labels.some(r=>!r.reviewed||r.sensitive)};
 }

 function reviewVoice(label){
  const candidate=reviewVoiceLabels([label],submissions()).labels[0];
  const key=JSON.stringify([voiceIdentity(candidate),candidate.scope,candidate.theme,candidate.kind]);
  const pending=qualitative.get(key);
  if(!pending||pending.sensitive||pending.reviewed)throw Error('Etiqueta no disponible para revisión');
  if(!candidate.reviewed){
   qualitative.delete(key);
   return;
  }
  qualitative.set(key,{...pending,reviewed:true});
 }

 function commit({id,campaign,records,issues,source=null,review=[],submissions=null,answerStates=[],rebuild=null,name=null,comments=[],globalAnswers=null}){
  if(!/^DEMO-[A-Z0-9-]+$/.test(id)||!/^DEMO-[A-Z0-9-]+$/.test(campaign)||batches.has(id))throw Error('Lote TEST inválido o duplicado');
  if(!Array.isArray(records)||!Array.isArray(issues))throw Error('Lote inválido');
  if(records.some(r=>r.mode!=='TEST'||r.campaign!==campaign||!/^DEMO-[0-9]+$/.test(r.respondentId)||!['subject','course_group'].includes(r.scope)||!Number.isInteger(r.value)||r.value<1||r.value>4||(r.scope==='subject'?!(source?.localForms===true&&r.teacher===null)&&!/^DEMO-T[0-9]+$/.test(r.teacher):r.teacher!=null||r.level!=null)))throw Error('Registro no permitido');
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
  if(!Array.isArray(answerStates))throw Error('Estados inválidos');const stateKeys=new Set();const safeStates=answerStates.map(r=>{const k=JSON.stringify([r.course,r.respondentId,r.code]);if(r.mode!=='TEST'||r.campaign!==campaign||!identities.has(key(r))||identities.get(key(r))!==r.group||!d.courses[r.course]?.some(q=>q.code===r.code)||!['valid','missing','not_applicable','special','invalid','review','non_rating'].includes(r.state)||typeof r.present!=='boolean'||stateKeys.has(k))throw Error('Estado semántico inválido');stateKeys.add(k);const attribution=r.attribution??[];if(!Array.isArray(attribution))throw Error('Atribución inválida');const dests=new Set();const clean=attribution.map(a=>{const subject=a.code.slice(0,a.code.lastIndexOf('_'));const linguistic=['ENG','SPE'].includes(subject)&&!r.course.endsWith('P');if(dests.has(a.code)||!/^DEMO-T[0-9]+$/.test(a.teacher)||!subjects(r.course).includes(subject)||!d.mappings.some(m=>m.Curso===r.course&&m['Código Forms']===r.code&&m['Código destino']===a.code)||![r.state,'not_applicable','review'].includes(a.state)||(!linguistic&&a.level!==null)||!groupIdentities(r.course).some(g=>g.GRUPO_REF===r.group&&(!linguistic||(subject==='ENG'?g.ENG_NIVEL:g.SPE_NIVEL)===a.level)))throw Error('Atribución semántica inválida');if(a.state==='valid'&&!safe.some(v=>key(v)===key(r)&&v.code===a.code&&v.teacher===a.teacher&&(v.level??null)===a.level))throw Error('Estado válido sin valoración');dests.add(a.code);return {code:a.code,teacher:a.teacher,level:a.level,state:a.state};});return {...Object.fromEntries(['campaign','course','group','mode','respondentId','code','state','present'].map(k=>[k,r[k]])),attribution:clean};});
  const prior=new Set(existing.map(key));
  if(safeSub.some(r=>prior.has(key(r)))||safe.some(r=>prior.has(key(r))))throw Error('Participante ya importado en otro lote');
  const summary={id,campaign,name,records:safe.length,participants:new Set(safe.map(key)).size,submitted:new Set(safeSub.map(key)).size,issues:issues.length,mode:'TEST',status:'active',createdAt:new Date().toISOString(),source:source?{hash:source.hash,course:source.course,sheet:source.sheet,...(source.localForms===true?{localForms:true}:{})}:null,review:review.map(r=>({row:r.row,reason:r.reason,code:r.code,action:r.action})),assignments:[...new Map(safe.filter(r=>r.scope==='subject'&&r.teacher!==null).map(r=>{const a={course:r.course,group:r.group,subjectCode:r.code.slice(0,r.code.lastIndexOf('_')),level:r.level??null,teacher:r.teacher};return [JSON.stringify(a),a];})).values()]};
  const safeComments=[],commentKeys=new Set();
  for(const entry of comments){
   const {campaign:entryCampaign,course,group,respondentId,code,text,theme=null}=entry;
   const key=JSON.stringify([course,group,respondentId,code]);
   if(!source?.localForms||entryCampaign!==campaign||!Object.hasOwn(voiceQuestions,code)||
      !identities.has(JSON.stringify([campaign,course,respondentId]))||
      identities.get(JSON.stringify([campaign,course,respondentId]))!==group||
      commentKeys.has(key)||typeof text!=='string'||!text.trim()||
      (theme!==null&&theme!=='Otros'&&!taxonomy.some(item=>item.theme===theme))){
    throw Error('Aportación de Forms inválida');
   }
   commentKeys.add(key);
   safeComments.push({id:id+'-'+safeComments.length,campaign,course,group,respondentId,code,text,theme});
  }
  const globalKeys=new Set();
  const safeGlobal=globalAnswers===null?null:globalAnswers.map(({course,group,respondentId,code,choices})=>{
   const id=JSON.stringify([course,respondentId,code]);
   if(globalKeys.has(id)||!group||identities.get(JSON.stringify([campaign,course,respondentId]))!==group||
      !globalChoicesValid(course,code,choices))throw Error('Respuesta global incompatible');
   globalKeys.add(id);
   return {campaign,course,group,respondentId,code,choices:[...choices]};
  });
  batches.set(id,{summary,rebuild,globalAnswers:safeGlobal,comments:safeComments,records:structuredClone(safe),submissions:structuredClone(safeSub),answerStates:structuredClone(safeStates)});
  return structuredClone(summary);
 }
 function rematch(campaign,assignments){
  const before=new Map(batches);
  let count=0;
  try{
   for(const [id,batch] of before){
    if(batch.summary.campaign!==campaign||batch.summary.status!=='active'||!batch.rebuild)continue;
    const input=batch.rebuild;
    const updated=typeof input==='function'?input(assignments):rebuildLocal(batch,assignments);
    batches.delete(id);
    commit({...updated,id,campaign,name:batch.summary.name,comments:batch.comments,globalAnswers:batch.globalAnswers,source:batch.summary.source,review:batch.summary.review,rebuild:batch.rebuild});
    batches.get(id).summary.createdAt=batch.summary.createdAt;
    count++;
   }
   return count;
  }catch(error){
   batches.clear();
   for(const [id,batch] of before)batches.set(id,batch);
   throw error;
  }
 }
 function classifyComment(id,theme){
  if(theme!==null&&theme!=='Otros'&&!taxonomy.some(item=>item.theme===theme))throw Error('Tema no válido');
  const comment=active().flatMap(batch=>batch.comments).find(entry=>entry.id===id);
  if(!comment)throw Error('La aportación ya no está disponible');
  comment.theme=theme;
 }
 function rebuildLocal(batch,assignments){
  const {headers,rows}=batch.rebuild;
  const {campaign,source}=batch.summary;
  const updated=stageImport({course:source.course,campaign,mode:'TEST',localForms:true,headers,rows,assignments});
  const keep=new Set(batch.submissions.map(r=>r.respondentId));
  const retained=r=>keep.has(r.respondentId);
  return {...updated,records:updated.records.filter(retained),submissions:updated.submissions.filter(retained),answerStates:updated.answerStates.filter(retained)};
 }
 function removeBatches(ids){
  for(const id of ids){
   if(batches.get(id)?.summary.status==='active')annul(id);
   batches.delete(id);
  }
 }
 function removeCampaigns(ids){
  const selected=new Set(ids);
  removeBatches([...batches.values()].filter(b=>selected.has(b.summary.campaign)).map(b=>b.summary.id));
  for(const [key,row] of qualitative)if(selected.has(row.campaign))qualitative.delete(key);
  for(const [key,row] of census)if(selected.has(row.campaign))census.delete(key);
 }
 function snapshot(){
  return {batches:[...batches].map(([id,batch])=>[id,{...batch,rebuild:typeof batch.rebuild==='function'?null:batch.rebuild}]),qualitative:[...qualitative],census:[...census]};
 }
 function restore(saved){
  for(const [target,rows] of [[batches,saved.batches],[qualitative,saved.qualitative],[census,saved.census]]){
   target.clear();
   for(const [key,value] of rows)target.set(key,value);
  }
 }
 function globalResults(campaign){
  return active().filter(batch=>batch.summary.campaign===campaign).flatMap(batch=>{
   if(batch.globalAnswers)return batch.globalAnswers;
   const {rebuild,summary,submissions}=batch;
   return rebuild?.headers&&summary.source?.course
    ?collectGlobalAnswers(rebuild.headers,rebuild.rows,submissions,summary.source.course):[];
  });
 }
 return {globalResults,snapshot,restore,removeBatches,removeCampaigns,commit,rematch,annul,classifyComment,formsComments:()=>active().flatMap(batch=>batch.comments).map(({id,campaign,course,code,text,theme})=>({id,campaign,course,code,text,theme})),answerStates:()=>structuredClone(active().flatMap(b=>b.answerStates).filter(row=>!isRetiredPrimaryQuestion(row.course,row.code))),submissions:()=>structuredClone(submissions()),setCensus,roster:()=>structuredClone([...census.values()]),history:()=>Array.from(batches.values(),b=>structuredClone(b.summary)),addVoice:r=>importVoice([r]),importVoice,reviewVoice,voiceRecords:()=>structuredClone([...qualitative.values()]),records:()=>structuredClone(active().flatMap(b=>b.records).filter(row=>!isRetiredPrimaryQuestion(row.course,row.code))),list:()=>active().map(b=>structuredClone(b.summary)),clear:()=>{batches.clear();qualitative.clear();census.clear();}};
}
export const testStore=createTestStore();
export function observeStoreChanges(onChange){
 for(const method of ['commit','rematch','annul','classifyComment','setCensus','addVoice','importVoice','reviewVoice','clear','removeBatches','removeCampaigns']){
  const mutate=testStore[method];
  testStore[method]=(...args)=>{
   const result=mutate(...args);
   onChange();
   return result;
  };
 }
}
