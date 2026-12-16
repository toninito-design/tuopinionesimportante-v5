import {DatabaseSync} from 'node:sqlite';
import {chmod,link,mkdtemp,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';

function inspect(database){
 if(database.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Base TEST dañada');
 const snapshot=database.prepare('SELECT revision,payload FROM test_snapshot WHERE id=1').get();
 const {rows,submissions,answerStates,roster}=JSON.parse(snapshot?.payload??'{}');
 if(!Number.isSafeInteger(snapshot?.revision)||snapshot.revision<1||
    [rows,submissions,answerStates,roster].some(value=>!Array.isArray(value))||
    [...rows,...submissions,...answerStates].some(row=>row.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(row.respondentId))||
    [...rows,...submissions,...answerStates,...roster].some(row=>!/^DEMO-[A-Z0-9-]+$/.test(row.campaign))){
  throw Error('Se requiere una instantánea V5 TEST');
 }
 const {events}=database.prepare('SELECT COUNT(*) AS events FROM test_audit').get();
 return {revision:snapshot.revision,events};
}

// Publish only a verified copy, using an exclusive link on the destination filesystem.
export async function copyTestDatabase(source,destination){
 const target=resolve(destination);
 const folder=await mkdtemp(join(dirname(target),'.gse-test-copy-'));
 const temporary=join(folder,'snapshot.sqlite');
 try{
  const input=new DatabaseSync(source,{readOnly:true});
  try{
   inspect(input);
   input.prepare('VACUUM INTO ?').run(temporary);
  }finally{input.close();}
  const copy=new DatabaseSync(temporary,{readOnly:true});
  let summary;
  try{summary=inspect(copy);}
  finally{copy.close();}
  await chmod(temporary,0o600);
  await link(temporary,target);
  return summary;
 }finally{await rm(folder,{recursive:true,force:true});}
}
