import {attributedCoverage} from '../core/attributed-coverage.js';
import {formsCoverage} from '../core/indicator-coverage.js';
import {createReview} from '../core/import-review.js';
import assert from 'node:assert/strict';
import {d,identity,normalize} from '../core/dictionary.js';
import {parseCSV,stageImport} from '../core/import-staging.js';
import {emptyConfiguration,addCampaign,addAssignment} from '../core/configuration.js';
import {createTestStore} from '../core/test-store.js';
import {indicator,tutorialIndex} from '../core/evidence.js';
import {individualPanel} from '../core/individual-panel.js';
import {activityPlan} from '../core/dpt-action-plans.js';
import {executiveDemo} from '../core/executive-demo.js';
import {reportDemo,reportCSV} from '../core/reports-demo.js';
import {trends} from '../core/trends-demo.js';
const course='2ESO',qs=d.courses[course],q=k=>qs.find(x=>x.code===k);
const groupOption=q('GRUPO').options[0],id=identity(course,groupOption);
const source=d.mappings.find(m=>m.Curso===course&&m['Código destino']==='ENG_PD01');
const sourceCode=Object.values(source).find(v=>typeof v==='string'&&q(v)&&v.endsWith('_PD01'));
assert.ok(sourceCode,'Forms source for English PD01');
const context=['L2_SEL','ITIN','IT_CONF','MOD','G_QUI','GO00'].filter(k=>q(k));
const codes=['GRUPO',...context,sourceCode,'TU01','TU02','TU03','TU04','TU05'];
const option=(k,n)=>q(k).options.find(v=>normalize(q(k),v).value===n);
let config=emptyConfiguration();const store=createTestStore();
for(const [campaign,favorable] of [['DEMO-1',8],['DEMO-2',10]]){
 config=addCampaign(config,{id:campaign,year:'2026/27',label:campaign});
 config=addAssignment(config,{campaign,course,group:id.GRUPO_REF,subjectCode:'ENG',level:id.ENG_NIVEL,teacher:'DEMO-T1'});
 const lines=[['DEMO_ID',...codes.map(k=>'['+k+']')],...Array.from({length:10},(_,i)=>['DEMO-'+i,groupOption,...context.map(k=>q(k).options[0]),option(sourceCode,i<favorable?4:2),...Array(5).fill(0).map(()=>option('TU03',i<favorable?4:2))])];
 const csv=lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\n');
 const [headers,...rows]=parseCSV(csv);
 const staged=stageImport({course,campaign,mode:'TEST',headers,rows,assignments:config.assignments});
 assert.equal(staged.records.filter(r=>r.code==='ENG_PD01').length,10);
 assert.equal(staged.records.filter(r=>r.scope==='course_group').length,50);
 store.commit({id:campaign+'-B1',campaign,...staged});
}
const rows=store.records().map(r=>({...r,stage:'ESO'}));
const f={campaign:'DEMO-1',course,group:id.GRUPO_REF,teacher:'DEMO-T1',level:id.ENG_NIVEL,mode:'TEST',subjectCode:'ENG'};
const m=indicator(rows,{...f,scope:'subject',code:'ENG_PD01'});
assert.equal(m.favorable,80);assert.equal(m.mean,3.6);assert.deepEqual(m.distribution,[0,2,0,8]);
assert.equal(individualPanel(rows,f).find(x=>x.metric.code==='ENG_PD01').metric.favorable,80);
const tf={campaign:f.campaign,course,group:f.group,mode:'TEST'};
assert.equal(tutorialIndex(rows,tf).index,80);
assert.equal(activityPlan(rows,{...f,role:'docencia',ref:'2.1',scope:'subject'}).suggestions.length,1);
assert.equal(executiveDemo(rows,{campaign:f.campaign,stage:'ESO'}).dimensions.find(x=>x.code==='PD01').favorable,80);
const r=reportDemo({type:'executive',campaign:f.campaign,stage:'ESO',rows,roster:[]});
assert.equal(r.body[0][3],80);assert.ok(reportCSV(r).includes('"80"'));
assert.equal(trends(rows,{previous:'DEMO-1',current:'DEMO-2',stage:'ESO'}).dimensions.find(x=>x.code==='PD01').change,20);
assert.equal(indicator(rows,{...f,scope:'subject',code:'ENG_PD01',mode:'REAL'}).n,null);
console.log('OK: CSV to store, evidence, tutorial, trends and report');

const coverageFilter={campaign:f.campaign,course,group:f.group,code:sourceCode};
const coverage=formsCoverage(store.answerStates(),store.submissions(),coverageFilter);
assert.equal(coverage.coverage,100);assert.equal(coverage.counts.valid,10);
const mixed=store.answerStates().map(r=>r.campaign===f.campaign&&r.code===sourceCode&&r.respondentId==='DEMO-0'?{...r,state:'missing'}:r);
assert.equal(formsCoverage(mixed,store.submissions(),coverageFilter).coverage,90);
assert.equal(formsCoverage([],store.submissions(),coverageFilter).coverage,null);
const review=createReview({course,campaign:'DEMO-3',mode:'TEST',headers:['DEMO_ID','[GRUPO]','['+sourceCode+']'],rows:[['DEMO-99',groupOption,'INVALID']],assignments:[]});
const ix=review.issues.findIndex(r=>r.code===sourceCode&&r.reason==='invalid');assert.ok(ix>=0);review.decide(ix,'exclude');assert.equal(review.preview().answerStates.length,0);
const af={...f,code:'ENG_PD01'};
assert.equal(attributedCoverage(store.answerStates(),store.submissions(),store.records(),af).coverage,100);
assert.equal(attributedCoverage([],store.submissions(),store.records(),af).coverage,null);
const reportOptions={type:'individual',campaign:f.campaign,selection:{...f,level:f.level??null},
 rows,submissions:store.submissions(),answerStates:store.answerStates()};
const individual=reportDemo(reportOptions);
assert.deepEqual(individual.body.find(row=>row[0]==='ENG_PD01'),['ENG_PD01','Disponible',80,3.6,10,100]);
assert.ok(individual.body.every(row=>row[0].startsWith('ENG_')));
assert.ok(!/respondentId|DEMO-0"/.test(reportCSV(individual)));
const reduced=reportDemo({...reportOptions,rows:rows.filter(r=>r.respondentId!=='DEMO-0')});
assert.deepEqual(reduced.body.find(row=>row[0]==='ENG_PD01'),['ENG_PD01','Evidencia insuficiente',null,null,null,null]);
for(const selection of [{...f,teacher:'DEMO-T2'},{...f,level:'Z'},{...f,mode:'REAL'}]){
 assert.throws(()=>reportDemo({...reportOptions,selection}));
}
assert.throws(()=>reportDemo({...reportOptions,rows:[...rows,{...rows[0],mode:'REAL'}]}));
store.annul('DEMO-1-B1');assert.equal(store.answerStates().filter(r=>r.campaign===f.campaign).length,0);assert.equal(formsCoverage(store.answerStates(),store.submissions(),coverageFilter).status,'insufficient');
console.log('OK: semantic import, coverage, review and annulment');

assert.throws(()=>reportDemo({...reportOptions,rows:store.records()}));
