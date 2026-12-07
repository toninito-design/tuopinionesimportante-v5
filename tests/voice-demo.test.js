import assert from 'node:assert/strict';
import {voiceSummary,demoVoice} from '../core/voice-demo.js';
const rows=demoVoice(),filter={campaign:'DEMO-1',scope:'subject'};
const a=voiceSummary(rows,filter);
assert.equal(a.n,24);
assert.equal(a.counts.find(x=>x.theme==='Explicaciones'&&x.kind==='strength').count,24);
assert.equal(a.counts.find(x=>x.theme==='Evaluación'&&x.kind==='improvement').count,12);
assert.equal(a.counts.find(x=>x.theme==='Escucha'&&x.kind==='strength').count,null);
assert.deepEqual(voiceSummary([...rows,...rows],filter),a);
assert.throws(()=>voiceSummary([{...rows[0],mode:'REAL'}],filter));
const sensitive={...rows.find(r=>r.scope==='subject'),sensitive:true};
const b=voiceSummary([...rows,sensitive],filter);
assert.equal(b.n,23);assert.equal(b.reviewRequired,true);
assert.equal(voiceSummary(rows.filter(r=>r.respondentId==='DEMO-0'),filter).n,null);
assert.equal(a.officialGrade,null);
console.log('OK: qualitative TEST isolation and suppression');

import {reviewVoiceLabels} from '../core/voice-review.js';
assert.equal(reviewVoiceLabels([...rows,...rows],rows).labels.length,rows.length);
assert.throws(()=>reviewVoiceLabels([{...rows[0],comment:'DEMO texto'}],rows));
assert.throws(()=>reviewVoiceLabels(rows,[]));
assert.equal(reviewVoiceLabels([sensitive],rows).reviewRequired,true);

import indicators from '../config/indicadores.js';
import {taxonomy,voiceKinds} from '../config/voice-taxonomy.js';
import {voiceEvidence} from '../core/voice-evidence.js';
assert.equal(new Set(taxonomy.map(row=>row.theme)).size,taxonomy.length);
assert.equal(new Set(voiceKinds).size,voiceKinds.length);
assert.ok(taxonomy.every(row=>row.codes.every(code=>indicators.some(item=>item.Código===code))));
const ratings=Array.from({length:10},(_,i)=>({
 mode:'TEST',campaign:'DEMO-1',course:'2ESO',group:'A',respondentId:'DEMO-'+(100+i),
 code:'ENG_PD01',teacher:'DEMO-T1',scope:'subject',status:'valid',value:i<8?4:2
}));
const linked=voiceEvidence(rows,ratings,filter);
assert.deepEqual(linked.themes.find(r=>r.theme==='Explicaciones').related,[
 {code:'PD01',participants:10,favorable:80},
 {code:'PD02',participants:null,favorable:null}
]);
assert.ok(!/respondentId|teacher|officialGrade/.test(JSON.stringify(linked)));
assert.equal(voiceEvidence(rows,ratings.slice(1),filter).themes[0].related[0].favorable,null);
assert.equal(voiceEvidence(rows,ratings,{...filter,campaign:'DEMO-2'}).themes[0].related[0].favorable,null);
for(const scope of ['institutional','course_group']){
 assert.ok(voiceEvidence(rows,ratings,{...filter,scope}).themes.every(row=>row.related.length===0));
}
assert.deepEqual(voiceEvidence(rows.slice(0,1),ratings,filter).themes,[]);
