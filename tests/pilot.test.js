import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {d,identity,normalize} from '../core/dictionary.js';
import {parseCSV,stageImport} from '../core/import-staging.js';
import {openTestRepository} from '../server/test-repository.js';
import {createTestHTTP} from '../server/test-http.js';
import {makeTestVerifier,reportTypes,roles} from '../server/test-access.js';

const previous='DEMO-PILOT-1',current='DEMO-PILOT-2',course='2ESO',stage='ESO';
const questions=d.courses[course];
const question=code=>questions.find(row=>row.code===code);
const groupOption=question('GRUPO').options[0];
const group=identity(course,groupOption);
const teacher='DEMO-T1';
const source=d.mappings.find(m=>m.Curso===course&&m['Código destino']==='ENG_PD01')['Código Forms'];
const context=['L2_SEL','ITIN','IT_CONF','MOD','G_QUI','GO00'].filter(question);
const codes=['GRUPO',...context,source,'TU01','TU02','TU03','TU04','TU05'];
const option=(code,value)=>question(code).options.find(entry=>normalize(question(code),entry).value===value);
const assignment={course,group:group.GRUPO_REF,subjectCode:'ENG',level:group.ENG_NIVEL,teacher};

function importCampaign(campaign,favorable){
 const lines=[['DEMO_ID',...codes.map(code=>'['+code+']')]];
 for(let i=0;i<10;i++){
  const rating=i<favorable?4:2;
  lines.push(['DEMO-'+i,groupOption,...context.map(code=>question(code).options[0]),
   option(source,rating),...codes.slice(-5).map(code=>option(code,rating))]);
 }
 const file=lines.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(';')).join('\n');
 const [headers,...rows]=parseCSV(file);
 const batch=stageImport({course,campaign,mode:'TEST',headers,rows,assignments:[{campaign,...assignment}]});
 assert.equal(batch.records.length,60);
 return {id:campaign+'-B1',campaign,...batch};
}

const folder=await mkdtemp(join(tmpdir(),'gse-v5-pilot-'));
const path=join(folder,'pilot.sqlite');
let repository,server;
try{
 const batches=[importCampaign(previous,8),importCampaign(current,10)];
 const roster=[previous,current].map(campaign=>({campaign,course,group:group.GRUPO_REF,expected:20}));
 repository=openTestRepository(path);
 assert.equal(repository.replace({mode:'TEST',batches,roster},0),1);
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
 console.log('PASS: pilot TEST, 2 CSV campaigns, SQLite restart, 9 roles, 54 audited downloads, 9 isolated denials');
}finally{
 if(server?.listening)await new Promise(resolve=>server.close(resolve));
 repository?.close();
 await rm(folder,{recursive:true,force:true});
}
