import generales from '../config/generales.js';
import {d,normalize,question,testRow} from './dictionary.js';
import {applicability,context} from './curriculum.js';

export const globalBlocks=new Map([
 ['Organización','Organización y hábitos de estudio'],
 ['Proyectos','Proyectos de centro'],
 ['Orientación','Orientación'],
 ['Global','Valoración global']
]);
export const globalQuestions=generales.filter(item=>globalBlocks.has(item.Bloque));
const globalCodes=new Set(globalQuestions.map(item=>item.Código));

export function questionOptions(code){
 const reference=Object.values(d.courses).find(questions=>questions.some(q=>q.code===code));
 return reference?.find(q=>q.code===code)?.options.map(option=>option.split(' / ')[0])??[];
}

export function globalChoicesValid(course,code,choices){
 const q=question(course,code);
 return globalCodes.has(code)&&Array.isArray(choices)&&choices.length>0&&
  (q?.type==='Selección múltiple'||choices.length===1)&&
  choices.every(index=>Number.isInteger(index)&&index>=0&&index<(q?.options.length??0))&&
  new Set(choices).size===choices.length&&
  !(choices.length>1&&choices.some(index=>q.options[index].startsWith('Ninguno')));
}

export function collectGlobalAnswers(headers,rows,submissions,course){
 const accepted=new Map(submissions.map(row=>[row.respondentId,row]));
 const answers=[];
 for(const raw of rows){
  const submitted=accepted.get(String(raw[0]??'').trim());
  if(!submitted)continue;
  const parsed=testRow(course,headers.map((header,index)=>[header,raw[index]]),'TEST');
  const current=context(course,parsed.row);
  for(const [code,value] of Object.entries(parsed.row)){
   if(!globalCodes.has(code)||parsed.blocked.includes(code))continue;
   const q=question(course,code);
   if(applicability(q,current)!=='applicable')continue;
   const answer=normalize(q,value);
   if(!['valid','special'].includes(answer.status))continue;
   const values=Array.isArray(answer.value)?answer.value:[answer.value];
   const choices=values.map(option=>typeof option==='number'?option-1:q.options.indexOf(option));
   if(globalChoicesValid(course,code,choices))answers.push({campaign:submitted.campaign,course,group:submitted.group,respondentId:submitted.respondentId,code,choices});
  }
 }
 return answers;
}

export function globalDistribution(rows,totalOptions){
 if(rows.length<10)return null;
 const counts=Array(totalOptions).fill(0);
 for(const row of rows)for(const choice of row.choices)counts[choice]++;
 return {n:rows.length,counts};
}
