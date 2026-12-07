import {DatabaseSync} from 'node:sqlite';
import {createTestStore} from '../core/test-store.js';

function syntheticRows(rows){
 if(!Array.isArray(rows)||rows.some(row=>typeof row?.respondentId!=='string'||
    (row.teacher!=null&&typeof row.teacher!=='string')||
    row.attribution?.some(entry=>typeof entry.teacher!=='string')))throw Error('Registros TEST inválidos');
 return rows;
}

export function openTestRepository(path){
 const db=new DatabaseSync(path);
 db.exec(`
  CREATE TABLE IF NOT EXISTS test_snapshot (
   id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS test_audit (
   id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, actor TEXT NOT NULL,
   action TEXT NOT NULL, detail TEXT NOT NULL
  );
 `);
 const audit=db.prepare('INSERT INTO test_audit(created_at,actor,action,detail) VALUES (?,?,?,?)');
 const current=db.prepare('SELECT revision,payload FROM test_snapshot WHERE id=1');
 function read(){
  const row=current.get();
  return row?{revision:row.revision,...JSON.parse(row.payload)}:{
   revision:0,rows:[],roster:[],submissions:[],answerStates:[]
  };
 }
 function record(actor,action,detail={}){
  audit.run(new Date().toISOString(),actor,action,JSON.stringify(detail));
 }
 function replace({mode,batches,roster=[]},expectedRevision){
  if(mode!=='TEST'||!Array.isArray(batches)||!Array.isArray(roster)||
     !Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('Instantánea TEST inválida');
  const store=createTestStore();
  for(const {id,campaign,records,submissions,answerStates} of batches){
   if(typeof id!=='string'||typeof campaign!=='string')throw Error('Lote TEST inválido');
   store.commit({id,campaign,records:syntheticRows(records),
    submissions:syntheticRows(submissions??records),answerStates:syntheticRows(answerStates??[]),issues:[]});
  }
  for(const entry of roster){
   if(typeof entry.campaign!=='string')throw Error('Censo TEST inválido');
   store.setCensus(entry);
  }
  const payload=JSON.stringify({
   rows:store.records(),roster:store.roster(),submissions:store.submissions(),answerStates:store.answerStates()
  });
  db.exec('BEGIN IMMEDIATE');
  try{
   if((current.get()?.revision??0)!==expectedRevision)throw Error('Revisión TEST obsoleta');
   const revision=expectedRevision+1;
   db.prepare(`INSERT INTO test_snapshot VALUES (1,?,?)
     ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload`).run(revision,payload);
   record('CLI-TEST','snapshot.replace',{revision});
   db.exec('COMMIT');
   return revision;
  }catch(error){
   db.exec('ROLLBACK');
   throw error;
  }
 }
 return {read,replace,record,close:()=>db.close()};
}
