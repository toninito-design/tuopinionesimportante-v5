import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openTestRepository} from '../server/test-repository.js';
import {allows,loadTestAccounts,makeTestVerifier,reportTypes,roles} from '../server/test-access.js';
import {createTestHTTP} from '../server/test-http.js';
import {groupIdentities} from '../core/configuration.js';

const folder=await mkdtemp(join(tmpdir(),'gse-test-'));
const path=join(folder,'data.sqlite');
let repo,server;
try{
 const campaign='DEMO-SECURE';
 const course='2ESO',group=groupIdentities(course)[0].GRUPO_REF;
 const records=Array.from({length:10},(_,i)=>({
  mode:'TEST',campaign,course,group,respondentId:'DEMO-'+i,status:'valid',
  code:'TU03',scope:'course_group',value:4
 }));
 const snapshot={mode:'TEST',batches:[{id:'DEMO-BATCH',campaign,records}]};
 repo=openTestRepository(path);
 assert.equal(repo.replace(snapshot,0),1);
 assert.throws(()=>repo.replace(snapshot,0),/obsoleta/);
 assert.throws(()=>repo.replace({...snapshot,mode:'REAL'},1));
 assert.equal(repo.read().revision,1);
 repo.close();
 repo=openTestRepository(path);
 assert.equal(repo.read().rows.length,10);
 const password=randomBytes(24).toString('base64url');
 const verifier=await makeTestVerifier(password);
 const shared=loadTestAccounts({mode:'TEST',allReportsCampaigns:[campaign,'DEMO-PREV'],accounts:
  roles.map((role,i)=>({id:'DEMO-USER-'+i,role,verifier}))
 });
 for(const user of shared.values()){
  for(const type of reportTypes){
   assert.ok(allows(user,{type,campaign,stage:'Todas',previous:'DEMO-PREV'},true));
   assert.ok(!allows(user,{type,campaign:'DEMO-OTHER',stage:'Todas',previous:'DEMO-PREV'},true));
  }
 }
 const grant={type:'tutorial',campaign,stage:'ESO',download:false};
 const accounts=[
  {id:'DEMO-USER-1',role:'CoordSECBAC',verifier,grants:[grant]},
  {id:'DEMO-USER-2',role:'DOP',verifier,grants:[{...grant,download:true}]},
  {id:'DEMO-USER-3',role:'TIC',verifier,grants:[]}
 ];
 server=createTestHTTP({repository:repo,config:{mode:'TEST',accounts}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const call=(route,data,cookie,source=origin)=>fetch(origin+'/api/'+route,{
  method:'POST',headers:{Origin:source,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)
 });
 const login=async user=>{
  const response=await call('login',{user,password});
  assert.equal(response.status,200);
  const cookie=response.headers.get('set-cookie');
  assert.match(cookie,/HttpOnly; SameSite=Strict/);
  return cookie.split(';')[0];
 };
 assert.equal((await fetch(origin)).status,200);
 assert.equal((await call('report',grant)).status,401);
 assert.equal((await call('login',{user:'DEMO-USER-1',password},null,'http://127.0.0.1:1')).status,403);
 assert.equal((await call('login',{user:'DEMO-USER-1',password:randomBytes(24).toString('base64url')})).status,401);
 const reader=await login('DEMO-USER-1');
 const report=await call('report',grant,reader);
 assert.equal(report.status,200);
 assert.deepEqual((await report.json()).body.find(r=>r[0]==='TU03'),['TU03',100,10]);
 assert.equal((await call('download',{...grant,download:true},reader)).status,403);
 assert.equal((await call('report',{...grant,stage:'Todas'},reader)).status,403);
 assert.equal((await call('report',{...grant,campaign:'DEMO-OTHER'},reader)).status,403);
 assert.equal((await call('report',{...grant,type:'executive'},reader)).status,403);
 const noRights=await login('DEMO-USER-3');
 assert.equal((await call('report',grant,noRights)).status,403);
 const exporter=await login('DEMO-USER-2');
 const csv=await call('download',grant,exporter);
 assert.equal(csv.status,200);
 assert.equal(csv.headers.get('cache-control'),'no-store');
 assert.match(await csv.text(),/"TU03";"100";"10"/);
 assert.equal((await call('logout',{},exporter)).status,200);
 assert.equal((await call('download',grant,exporter)).status,401);
 const audit=new DatabaseSync(path,{readOnly:true});
 const events=audit.prepare('SELECT actor,action,detail FROM test_audit ORDER BY id').all();
 audit.close();
 assert.ok(events.some(e=>e.actor==='DEMO-USER-2'&&e.action==='report.download'));
 assert.ok(events.some(e=>e.actor==='DEMO-USER-1'&&e.action==='report.denied'));
 assert.ok(!JSON.stringify(events).includes(password));
 console.log('OK: secure TEST sign-in, scoped reports, download authorization, restart persistence and audit');
}finally{
 if(server?.listening)await new Promise(resolve=>server.close(resolve));
 repo?.close();
 await rm(folder,{recursive:true,force:true});
}
