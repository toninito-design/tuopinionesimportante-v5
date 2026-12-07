import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {previous,current,stage,assignment,pilotSnapshot} from '../fixtures/pilot-scenario.js';
import {openTestRepository} from '../server/test-repository.js';
import {copyTestDatabase} from '../server/test-copy.js';
import {createTestHTTP} from '../server/test-http.js';
import {makeTestVerifier,reportTypes,roles} from '../server/test-access.js';

const folder=await mkdtemp(join(tmpdir(),'gse-v5-pilot-'));
const path=join(folder,'pilot.sqlite');
let repository,server;
try{
 repository=openTestRepository(path);
 assert.equal(repository.replace(pilotSnapshot(),0),1);
 repository.close();
 // Reopen the data before the first user signs in.
 repository=openTestRepository(path);
 assert.equal(repository.read().submissions.length,20);
 const accounts=await Promise.all(roles.map(async(role,index)=>{
  const password=randomBytes(24).toString('base64url');
  return {id:'DEMO-USER-'+index,role,password,verifier:await makeTestVerifier(password)};
 }));
 const config={mode:'TEST',allReportsCampaigns:[previous,current],accounts:accounts.map(({id,role,verifier})=>({id,role,verifier}))};
 server=createTestHTTP({repository,config});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const request=(endpoint,data,cookie)=>fetch(origin+'/api/'+endpoint,{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)
 });
 const cells={
  executive:'"PD01";"Explicaciones";"100";"4";"10";"10"',
  stage:'"PD01";"Explicaciones";"100";"4";"10";"10"',
  tutorial:'"TU03";"100";"10"',
  participation:'"20";"10";"10";"50"',
  trends:'"Explicaciones";"80";"100";"20"',
  individual:'"ENG_PD01";"Disponible";"100";"4";"10";"100"'
 };
 for(const {id,role,password} of accounts){
  const login=await request('login',{user:id,password});
  assert.equal(login.status,200,role);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  for(const type of reportTypes){
   const filter={type,campaign:current,stage,previous,selection:{mode:'TEST',campaign:current,...assignment}};
   const response=await request('download',filter,cookie);
   assert.equal(response.status,200,role+' / '+type);
   const csv=await response.text();
   assert.ok(csv.includes(cells[type]),role+' / '+type);
   assert.doesNotMatch(csv,/respondentId|(?:^|")DEMO-0"/);
  }
  assert.equal((await request('download',{type:'executive',campaign:'DEMO-UNLISTED',stage},cookie)).status,403);
  assert.equal((await request('logout',{},cookie)).status,200);
  assert.equal((await request('download',{type:'executive',campaign:current,stage},cookie)).status,401);
 }
 const audit=new DatabaseSync(path,{readOnly:true});
 const downloaded=audit.prepare("SELECT COUNT(*) AS n FROM test_audit WHERE action='report.download'").get().n;
 const denied=audit.prepare("SELECT COUNT(*) AS n FROM test_audit WHERE action='report.denied'").get().n;
 audit.close();
 assert.equal(downloaded,roles.length*reportTypes.length);
 assert.equal(denied,roles.length);
 const backup=join(folder,'copy.sqlite');
 const restored=join(folder,'restored.sqlite');
 assert.deepEqual(await copyTestDatabase(path,backup),{revision:1,events:1+downloaded+denied});
 // A later event in the original must stay outside the restored checkpoint.
 repository.record('CLI-TEST','pilot.after-backup',{});
 assert.deepEqual(await copyTestDatabase(backup,restored),{revision:1,events:1+downloaded+denied});
 await assert.rejects(copyTestDatabase(backup,restored),{code:'EEXIST'});
 const corrupt=join(folder,'corrupt.sqlite'),rejected=join(folder,'rejected.sqlite');
 await writeFile(corrupt,'archivo inválido');
 await assert.rejects(copyTestDatabase(corrupt,rejected));
 const recovered=openTestRepository(restored);
 try{assert.deepEqual(recovered.read(),repository.read());}
 finally{recovered.close();}
 function auditEntries(file){
  const database=new DatabaseSync(file,{readOnly:true});
  try{return database.prepare('SELECT * FROM test_audit ORDER BY id').all();}
  finally{database.close();}
 }
 assert.deepEqual(auditEntries(restored),auditEntries(path).slice(0,-1));
 console.log('PASS: TEST backup and independent restoration preserve snapshot and historical audit');
 console.log('PASS: pilot TEST, 2 CSV campaigns, SQLite restart, 9 roles, 54 audited downloads, 9 isolated denials');
}finally{
 if(server?.listening)await new Promise(resolve=>server.close(resolve));
 repository?.close();
 await rm(folder,{recursive:true,force:true});
}
