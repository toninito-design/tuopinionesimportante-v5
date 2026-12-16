import {randomBytes} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {makeTestVerifier,roles} from './test-access.js';
import {createTestHTTP} from './test-http.js';
import {copyTestDatabase} from './test-copy.js';
import {openTestRepository} from './test-repository.js';

process.umask(0o077);
const [command,path,input,revision]=process.argv.slice(2);
if(command==='account'&&path&&roles.includes(input)){
 const password=randomBytes(24).toString('base64url');
 const account={id:'DEMO-USER-1',role:input,verifier:await makeTestVerifier(password),grants:[]};
 await writeFile(path,JSON.stringify({mode:'TEST',allReportsCampaigns:[],accounts:[account]},null,2),{flag:'wx',mode:0o600});
 console.log('Usuario TEST: '+account.id+'\nCredencial TEST: '+password);
}else if(command==='load'&&path&&input&&/^[0-9]+$/.test(revision)){
 const snapshot=JSON.parse(await readFile(input,'utf8'));
 const repository=openTestRepository(path);
 try{console.log('Revisión TEST: '+repository.replace(snapshot,Number(revision)));}
 finally{repository.close();}
}else if(['backup','restore'].includes(command)&&path&&input){
 const {revision,events}=await copyTestDatabase(path,input);
 console.log('Copia TEST verificada · revisión '+revision+' · eventos de auditoría '+events);
}else if(command==='serve'&&path&&input){
 const config=JSON.parse(await readFile(input,'utf8'));
 const repository=openTestRepository(path);
 const server=createTestHTTP({repository,config});
 server.on('close',()=>repository.close());
 server.listen(0,'127.0.0.1',()=>console.log(`Informes TEST: http://127.0.0.1:${server.address().port}/`));
}else{
 console.error('Uso: account cuentas.json cargo | load test.sqlite lote.json revisión | backup test.sqlite copia.sqlite | restore copia.sqlite destino.sqlite | serve test.sqlite cuentas.json');
 process.exitCode=1;
}
