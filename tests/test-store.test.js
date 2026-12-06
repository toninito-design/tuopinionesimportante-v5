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

const q=createTestStore();q.commit(batch);const tag={...row,scope:'institutional',theme:'Organización',kind:'strength',reviewed:true,sensitive:false,comment:'discard'};q.addVoice(tag);assert.equal(q.voiceRecords().length,1);assert.equal(Object.hasOwn(q.voiceRecords()[0],'comment'),false);assert.throws(()=>q.addVoice({...tag,respondentId:'DEMO-999'}));assert.throws(()=>q.addVoice({...tag,mode:'REAL'}));q.clear();assert.equal(q.voiceRecords().length,0);

const h=createTestStore(),source={hash:'a'.repeat(64),course:'2ESO',sheet:0};h.commit({...batch,source});h.addVoice(tag);assert.throws(()=>h.commit({...batch,id:'DEMO-B2',source,records:[{...row,respondentId:'DEMO-2'}]}),/Archivo ya importado/);h.annul(batch.id);assert.equal(h.records().length,0);assert.equal(h.voiceRecords().length,0);assert.equal(h.list().length,0);assert.equal(h.history()[0].status,'annulled');assert.throws(()=>h.annul(batch.id));h.commit({...batch,id:'DEMO-B3',source});assert.equal(h.records().length,1);assert.equal(h.history().length,2);
