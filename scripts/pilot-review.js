import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {previous,current,stage,assignment,pilotSnapshot} from '../fixtures/pilot-scenario.js';
import {openTestRepository} from '../server/test-repository.js';
import {reportTypes} from '../server/test-access.js';
import {reportDemo,reportCSV} from '../core/reports-demo.js';

const destination=process.argv[2];
if(!destination)throw Error('Indica una carpeta de salida nueva: npm run pilot:review -- /ruta/pilotaje-test');
const output=resolve(destination);
const repository=openTestRepository(':memory:');
try{
 repository.replace(pilotSnapshot(),0);
 const snapshot=repository.read();
 await mkdir(output);
 for(const type of reportTypes){
  const report=reportDemo({
   ...snapshot,type,campaign:current,stage,previous,
   selection:{mode:'TEST',campaign:current,...assignment}
  });
  await writeFile(join(output,'V5-TEST-'+type+'.csv'),reportCSV(report),{flag:'wx'});
 }
 console.log('Seis informes sintéticos preparados en '+output);
}finally{
 repository.close();
}
