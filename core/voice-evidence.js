import {taxonomy, taxonomyVersion} from '../config/voice-taxonomy.js';
import {aggregateIndicator} from './pedagogical-aggregation.js';
import {voiceSummary} from './voice-demo.js';

// Compare aggregates within a campaign and scope. No respondent join or score.
export function voiceEvidence(labels, ratings, filter) {
 const summary=voiceSummary(labels,filter);
 const indicators=new Map();
 const themes=summary.counts.filter(cell=>cell.count!==null).map(cell=>{
  const mapping=taxonomy.find(entry=>entry.theme===cell.theme);
  const related=filter.scope==='subject'?mapping.codes.map(code=>{
   if(!indicators.has(code)){
    indicators.set(code,aggregateIndicator(ratings,{
     campaign:filter.campaign,code,minDistinct:filter.minDistinct
    }));
   }
   const result=indicators.get(code);
   return result.status==='available'
    ? {code,participants:result.participants,favorable:result.byParticipant.favorable}
    : {code,participants:null,favorable:null};
  }):[];
  return {...cell,related};
 });
 return {n:summary.n,reviewRequired:summary.reviewRequired,themes,taxonomyVersion};
}
