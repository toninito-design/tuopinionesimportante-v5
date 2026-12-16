import {isElche} from '../config/center.js';
let connection;
function database(){
 return connection??=new Promise((resolve,reject)=>{
  const request=indexedDB.open(isElche?'v5-archivo-local-elche':'v5-archivo-local',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('archive');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Cierra las otras pestañas de la V5 y vuelve a abrirla.'));
 });
}

export async function readArchive(){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const request=db.transaction('archive').objectStore('archive').get('workspace');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}

export async function writeArchive(data,previous){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('archive','readwrite');
  const store=tx.objectStore('archive');
  const read=store.get('workspace');
  let conflict=false;
  read.onsuccess=()=>{
   if((read.result?.revision??0)!==previous){conflict=true;tx.abort();return;}
   store.put({...data,revision:previous+1},'workspace');
  };
  tx.oncomplete=()=>resolve(previous+1);
  tx.onabort=()=>reject(conflict?new Error('Otra pestaña ha guardado cambios. Recarga antes de seguir trabajando.'):tx.error);
 });
}

export async function formsKey(){
 const key=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'},false,['sign']);
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('archive','readwrite');
  const store=tx.objectStore('archive');
  const read=store.get('forms-key');
  let saved;
  read.onsuccess=()=>{
   saved=read.result??key;
   if(!read.result)store.put(saved,'forms-key');
  };
  tx.oncomplete=()=>resolve(saved);
  tx.onabort=()=>reject(tx.error);
 });
}
