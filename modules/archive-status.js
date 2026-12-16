import {readArchive,writeArchive} from '../core/browser-archive.js';
import {testStore,observeStoreChanges} from '../core/test-store.js';
import {getConfiguration,setConfiguration,observeConfiguration} from './workspace.js';

export async function startArchive(status){
 let saved;
 try{
  saved=await readArchive();
  if(saved){
   testStore.restore(saved.results);
   setConfiguration(saved.configuration);
  }
 }catch{
  status.textContent='No se ha podido abrir el archivo local. Recarga o revisa los permisos de almacenamiento del navegador.';
  return false;
 }
 let revision=saved?.revision??0,dirty=false,writing=false,failed=false;
 const protect=event=>{event.preventDefault();event.returnValue='';};
 async function save(){
  if(writing||failed)return;
  writing=true;
  try{
   while(dirty){
    dirty=false;
    revision=await writeArchive(structuredClone({configuration:getConfiguration(),results:testStore.snapshot()}),revision);
   }
   status.textContent='Cambios guardados en este navegador';
   window.removeEventListener('beforeunload',protect);
  }catch(error){
   failed=true;
   status.textContent=error instanceof Error&&error.name==='Error'
    ?error.message
    :'No se han guardado los últimos cambios. El navegador no ha podido escribir en el archivo local.';
  }finally{writing=false;}
 }
 function onChange(){
  dirty=true;
  window.addEventListener('beforeunload',protect);
  if(!failed)status.textContent='Guardando cambios…';
  queueMicrotask(save);
 }
 observeConfiguration(onChange);
 observeStoreChanges(onChange);
 status.textContent='Archivo local';
 return true;
}
