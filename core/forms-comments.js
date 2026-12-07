import {codeOf} from './dictionary.js';

export const voiceQuestions=Object.freeze({
 VA01:'¿Qué es lo que más te ayuda a aprender en el colegio?',
 VA02:'¿Qué cambiarías de las clases para ayudarte a aprender mejor?'
});

export function collectFormsComments(headers,rows,submissions){
 const byId=new Map(submissions.map(row=>[row.respondentId,row]));
 const columns=Object.keys(voiceQuestions).flatMap(code=>{
  const matches=headers.flatMap((header,index)=>codeOf(header)===code?[index]:[]);
  return matches.length===1?[[code,matches[0]]]:[];
 });
 return rows.flatMap(row=>{
  const participant=byId.get(row[0]);
  if(!participant)return [];
  return columns.flatMap(([code,index])=>{
   const text=String(row[index]??'').trim();
   return text?[{...participant,code,text}]:[];
  });
 });
}
