import assert from 'node:assert/strict';
import {participation,summarizeParticipation,heatmap,demoRows,demoRoster} from '../core/analysis-demo.js';
const rows=demoRows(),roster=demoRoster(),c='DEMO-1';
const p=participation(rows,roster,c);
assert.equal(p.length,3);
assert.equal(p[0].responded,20);
assert.equal(p[0].rate,100*20/24);
assert.deepEqual(participation([...rows,...rows],roster,c),p);
assert.equal(participation(rows,[],c)[0].rate,null);
assert.equal(participation(rows,roster.map(r=>({...r,expected:1})),c)[0].review,true);
assert.equal(participation(rows.filter(r=>r.respondentId==='DEMO-0'),roster,c)[0].responded,null);
assert.equal(heatmap(rows,c).length,3);
assert.equal(heatmap(rows,c)[0].dimensions.length,14);
assert.throws(()=>heatmap([{...rows[0],mode:'REAL'}],c));
console.log('OK: participation and heatmap');

const submitted=Array.from({length:12},(_,i)=>({mode:'TEST',campaign:'DEMO-X',course:'2ESO',group:'A',respondentId:'DEMO-'+i}));const valid=submitted.slice(0,10).map(r=>({...r,value:4}));const census=[{campaign:'DEMO-X',course:'2ESO',group:'A',expected:20}];const pm=participation(valid,census,'DEMO-X',submitted)[0];assert.equal(pm.responded,12);assert.equal(pm.valid,10);assert.equal(pm.rate,60);

assert.deepEqual(summarizeParticipation([
 {rate:50,responded:10,expected:20},
 {rate:100,responded:30,expected:30},
 {rate:null,responded:null,expected:50}
]),{rate:80,responded:40,expected:50,included:2});
assert.equal(summarizeParticipation([{rate:null,responded:null,expected:20}]).rate,null);
