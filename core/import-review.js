import {stageImport} from './import-staging.js';
export function createReview(input){
 const original=structuredClone(input),initial=stageImport(original),decisions=new Map();
 function decide(index,action){
 if(!Number.isInteger(index)||!initial.issues[index]||!['pending','correct','exclude','review'].includes(action))throw Error('Decisión inválida');
 if(action==='pending')decisions.delete(index);else decisions.set(index,action);
 }
 function preview(){
 const excluded=new Set([...decisions].filter(([,a])=>a==='exclude').map(([i])=>initial.issues[i].row));
 // Validate the entire original file before excluding rows: duplicate rows cannot be rescued by exclusion.
 const result=stageImport(original);
 const blockedIds=new Set([...excluded].map(i=>String(original.rows[i-2]?.[original.participantColumn??0]??'').trim()));
 return {...result,answerStates:result.answerStates.filter(r=>!blockedIds.has(r.respondentId)),submissions:result.submissions.filter(r=>!blockedIds.has(r.respondentId)),records:result.records.filter(r=>!blockedIds.has(r.respondentId)),review:[...decisions].map(([i,action])=>({row:initial.issues[i].row,reason:initial.issues[i].reason,code:initial.issues[i].code,action})),excludedRows:excluded.size,pending:initial.issues.length-decisions.size,requiresCorrection:[...decisions.values()].some(a=>a==='correct'||a==='review')};
 }
 return {issues:structuredClone(initial.issues),decide,preview};
}
