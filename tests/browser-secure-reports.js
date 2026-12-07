import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createTestHTTP} from '../server/test-http.js';
import {makeTestVerifier} from '../server/test-access.js';
import {openTestRepository} from '../server/test-repository.js';
import {groupIdentities} from '../core/configuration.js';

export async function runSecureReports(page){
 const repository=openTestRepository(':memory:');
 const campaign='DEMO-BROWSER',course='2ESO',group=groupIdentities(course)[0].GRUPO_REF;
 repository.replace({mode:'TEST',batches:[{id:'DEMO-SECURE-BROWSER',campaign,records:
  Array.from({length:10},(_,i)=>({mode:'TEST',campaign,course,group,respondentId:'DEMO-'+i,
   status:'valid',code:'TU03',scope:'course_group',value:4}))
 }]},0);
 const password=randomBytes(24).toString('base64url');
 const account={id:'DEMO-USER-1',role:'DOP',verifier:await makeTestVerifier(password),
  grants:[{type:'tutorial',campaign,stage:'ESO',download:true}]};
 const server=createTestHTTP({repository,config:{mode:'TEST',allReportsCampaigns:[campaign],accounts:[account]}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.getByLabel('Cuenta ficticia').fill(account.id);
  await page.getByLabel('Credencial TEST').fill(password);
  await page.getByRole('button',{name:'Iniciar sesión'}).click();
  await page.getByLabel('Permiso de consulta').selectOption({label:campaign+' · Todas · tutorial'});
  await page.getByRole('button',{name:'Consultar'}).click();
  await page.getByRole('cell',{name:'TU03',exact:true}).waitFor();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Descargar CSV'}).click();
  const file=await download;
  assert.equal(file.suggestedFilename(),'V5-TEST-tutorial.csv');
  assert.match(await readFile(await file.path(),'utf8'),/"TU03";"100";"10"/);
  await page.getByRole('button',{name:'Cerrar sesión'}).click();
  await page.getByRole('button',{name:'Iniciar sesión'}).waitFor();
  console.log('PASS: authenticated TEST report and download in Chromium');
 }finally{
  await new Promise(resolve=>server.close(resolve));
  repository.close();
 }
}
