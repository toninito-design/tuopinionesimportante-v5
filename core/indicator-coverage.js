// Forms-level coverage, TEST only. No attribution to a teacher or destination.
import {d} from './dictionary.js';
export function formsCoverage(states,submissions,{campaign,course,group,code,minDistinct=10}){
 if(!campaign||!group||!d.courses[course]?.some(q=>q.code===code)||!Number.isInteger(minDistinct)||minDistinct<10)throw Error('Contexto inválido');
 if([...states,...submissions].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const matches=r=>r.campaign===campaign&&r.course===course&&r.group===group;
 const ids=new Set(submissions.filter(matches).map(r=>r.respondentId));
 const seen=new Map();
 for(const r of states.filter(r=>matches(r)&&r.code===code)){
 if(!ids.has(r.respondentId)||seen.has(r.respondentId)||!['valid','missing','not_applicable','special','invalid','review','non_rating'].includes(r.state)||typeof r.present!=='boolean')throw Error('Estado incoherente');
 seen.set(r.respondentId,r);
 }
 const counts={valid:0,missing:0,not_applicable:0,special:0,invalid:0,review:0,non_rating:0,absent_column:0,untracked:0};
 for(const id of ids){const r=seen.get(id);if(!r)counts.untracked++;else if(r.state==='not_applicable'||r.state==='review')counts[r.state]++;else if(!r.present)counts.absent_column++;else counts[r.state]++;}
 const applicable=counts.valid+counts.missing+counts.special+counts.invalid+counts.absent_column;
 const hidden=ids.size<minDistinct||applicable<minDistinct;
 return {code,status:hidden?'insufficient':counts.untracked||counts.review||counts.non_rating?'incomplete':'available',submitted:hidden?null:ids.size,applicable:hidden?null:applicable,counts:hidden?null:counts,coverage:hidden||counts.untracked||counts.review||counts.non_rating?null:100*counts.valid/applicable};
}
