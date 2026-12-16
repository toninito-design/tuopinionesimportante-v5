import assert from 'node:assert/strict';
import {d} from '../core/dictionary.js';
import {aggregateIndicator,subjectDistribution} from '../core/pedagogical-aggregation.js';
const course='2ESO',codes=[...new Set(d.mappings.filter(m=>m.Curso===course&&m['Código destino'].endsWith('_PD01')).map(m=>m['Código destino']))];assert.ok(codes.length>=2);
const campaign='DEMO-AGG',rows=Array.from({length:30},(_,i)=>({mode:'TEST',campaign,course,group:i<10?'A':'B',respondentId:'DEMO-'+i,scope:'subject',status:'valid',code:codes[0],teacher:'DEMO-T1',value:i<10?4:2}));
const f={campaign,code:'PD01'};const a=aggregateIndicator(rows,f);assert.equal(a.participants,30);assert.equal(a.byGroup.favorable,50);assert.ok(Math.abs(a.byRating.favorable-100/3)<1e-9);
const extra=rows.slice(0,10).map(r=>({...r,code:codes[1]}));const b=aggregateIndicator([...rows,...extra],f);assert.equal(b.byRating.favorable,50);assert.ok(Math.abs(b.byParticipant.favorable-100/3)<1e-9);
assert.equal(aggregateIndicator(rows.slice(0,9),f).status,'insufficient');assert.equal(aggregateIndicator(rows.slice(0,15),f).byGroup,null);assert.equal(aggregateIndicator([...rows,rows[0]],f).ratings,30);assert.equal(aggregateIndicator([...rows,{...rows[0],value:1}],f).ratings,29);assert.throws(()=>aggregateIndicator([{...rows[0],mode:'REAL'}],f));
console.log('OK: aggregation weights, duplicates, suppression and TEST isolation');

const assigned=rows.map((row,index)=>({...row,teacher:index<20?'DEMO-T1':'DEMO-T2'}));
const teacherFilter={...f,subjectCode:codes[0].slice(0,-5),teacher:'DEMO-T1'};
assert.deepEqual(subjectDistribution(assigned,teacherFilter)?.counts,[0,10,0,10]);
assert.deepEqual(subjectDistribution(assigned,{...teacherFilter,group:'B'})?.counts,[0,10,0,0]);
assert.deepEqual(subjectDistribution(assigned,{...teacherFilter,teacher:'DEMO-T2'})?.counts,[0,10,0,0]);

const teacherProfile=[...rows,...extra.map(row=>({...row,value:2})),
 ...rows.map((row,index)=>({...row,respondentId:'DEMO-'+(100+index),teacher:'DEMO-T2',value:4}))];
const profile=aggregateIndicator(teacherProfile,{...f,teacher:'DEMO-T1'});
assert.equal(profile.participants,30);
assert.equal(profile.ratings,40);
assert.ok(Math.abs(profile.byParticipant.favorable-100/6)<1e-9);
