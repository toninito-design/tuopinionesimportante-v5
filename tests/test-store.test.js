import assert from 'node:assert/strict';
import {createTestStore} from '../core/test-store.js';
const store=createTestStore();
const row={campaign:'DEMO-1',course:'2ESO',group:'A',mode:'TEST',respondentId:'DEMO-1',code:'TU03',value:4,status:'valid',scope:'course_group'};
const batch={id:'DEMO-B1',campaign:'DEMO-1',records:[row],issues:[]};
assert.throws(()=>store.commit({...batch,records:[{...row,mode:'REAL'}]}));
assert.throws(()=>store.commit({...batch,records:[{...row,teacher:'DEMO-T1'}]}));
assert.throws(()=>store.commit({...batch,records:[{...row,respondentId:'123'}]}));
assert.equal(store.commit(batch).records,1);
assert.throws(()=>store.commit(batch));
const list=store.list();list[0].records=999;
assert.equal(store.list()[0].records,1);
assert.equal(Object.hasOwn(store.list()[0],'respondentId'),false);
assert.throws(()=>store.commit({...batch,id:'DEMO-B2'}));
assert.throws(()=>store.commit({...batch,id:'DEMO-B3',records:[{...row,code:'CENTRO_PD01'}]}));
const snapshot=store.records();snapshot[0].value=1;assert.equal(store.records()[0].value,4);
store.clear();assert.equal(store.records().length,0);assert.equal(store.list().length,0);
console.log('OK: TEST store isolation');

const q=createTestStore();q.commit(batch);const {mode,campaign,course,group,respondentId}=row;const tag={mode,campaign,course,group,respondentId,scope:'institutional',theme:'Organización',kind:'strength',reviewed:true,sensitive:false};assert.throws(()=>q.addVoice({...tag,comment:'DEMO text'}));q.addVoice(tag);assert.equal(q.voiceRecords().length,1);assert.equal(Object.hasOwn(q.voiceRecords()[0],'comment'),false);assert.throws(()=>q.addVoice({...tag,respondentId:'DEMO-999'}));assert.throws(()=>q.addVoice({...tag,mode:'REAL'}));q.clear();assert.equal(q.voiceRecords().length,0);

const h=createTestStore(),source={hash:'a'.repeat(64),course:'2ESO',sheet:0};h.commit({...batch,source});h.addVoice(tag);assert.throws(()=>h.commit({...batch,id:'DEMO-B2',source,records:[{...row,respondentId:'DEMO-2'}]}),/Archivo ya importado/);h.annul(batch.id);assert.equal(h.records().length,0);assert.equal(h.voiceRecords().length,0);assert.equal(h.list().length,0);assert.equal(h.history()[0].status,'annulled');assert.throws(()=>h.annul(batch.id));h.commit({...batch,id:'DEMO-B3',source});assert.equal(h.records().length,1);assert.equal(h.history().length,2);

const voice=createTestStore();
voice.commit({...batch,records:[],submissions:[tag]});
assert.throws(()=>voice.importVoice([tag,{...tag,comment:'DEMO text'}]));
assert.deepEqual(voice.voiceRecords(),[]);
const pendingLabel={...tag,reviewed:false};
voice.importVoice([pendingLabel,tag]);
assert.deepEqual(voice.voiceRecords(),[pendingLabel]);
voice.reviewVoice(tag);
assert.deepEqual(voice.voiceRecords(),[tag]);
const excluded={...pendingLabel,kind:'suggestion'};
voice.importVoice([excluded]);
voice.reviewVoice(excluded);
assert.deepEqual(voice.voiceRecords(),[tag]);
voice.importVoice([{...tag,reviewed:false,sensitive:true}]);
voice.importVoice([tag]);
assert.throws(()=>voice.reviewVoice(tag));
assert.equal(voice.voiceRecords()[0].sensitive,true);
assert.equal(voice.voiceRecords()[0].reviewed,false);
voice.annul(batch.id);
assert.deepEqual(voice.voiceRecords(),[]);

{
 const {collectGlobalAnswers,globalDistribution}=await import('../core/global-results.js');
 const {question,identity}=await import('../core/dictionary.js');
 const course='3ESO',campaign='DEMO-COMPAT',groupOption=question(course,'GRUPO').options[0];
 const group=identity(course,groupOption).GRUPO_REF;
 const headers=['DEMO_ID','[GRUPO]','[PC_LIST]','[GO00]','[GO01]','[GO03]'];
 const submissions=Array.from({length:12},(_,i)=>({mode:'TEST',campaign,course,group,respondentId:'DEMO-'+i}));
 const rows=submissions.map(({respondentId},i)=>[respondentId,groupOption,question(course,'PC_LIST').options.slice(0,2).join(';'),question(course,'GO00').options[i<10?0:1],question(course,'GO01').options[3],question(course,'GO03').options[4]]);
 const initial=createTestStore();
 initial.commit({id:'DEMO-ANTERIOR',campaign,records:[],issues:[],submissions,source:{course,hash:'3'.repeat(64),sheet:0,localForms:true},rebuild:{headers,rows}});
 const reloaded=createTestStore();
 reloaded.restore(structuredClone(initial.snapshot()));
 const results=reloaded.globalResults(campaign);
 const distribution=code=>globalDistribution(results.filter(row=>row.code===code),question(course,code).options.length);
 assert.deepEqual(distribution('PC_LIST'),{n:12,counts:[12,12,0,0,0]});
 assert.deepEqual(distribution('GO01'),{n:10,counts:[0,0,0,10]});
 assert.deepEqual(distribution('GO03'),{n:12,counts:[0,0,0,0,12]});
 const modern=createTestStore();
 modern.commit({id:'DEMO-NUEVO',campaign,records:[],issues:[],submissions,globalAnswers:collectGlobalAnswers(headers,rows,submissions,course)});
 assert.deepEqual(modern.globalResults(campaign),results);
 modern.annul('DEMO-NUEVO');
 assert.deepEqual(modern.globalResults(campaign),[]);
}
