import {codeOf} from './dictionary.js';

const formsId=header=>/^(id|identificador|response id|id de respuesta)$/i.test(String(header).trim());
let sessionKey;

export const isFormsHeader=headers=>headers.filter(formsId).length===1&&headers.some(codeOf);

export async function prepareLocalForms(headers,rows,course,campaign){
 if(!isFormsHeader(headers))throw Error('El archivo Forms necesita una columna ID y preguntas con códigos V5 entre corchetes.');
 const idColumn=headers.findIndex(formsId);
 const questionColumns=headers.flatMap((header,index)=>codeOf(header)?[index]:[]);
 sessionKey??=crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'},false,['sign']);
 const key=await sessionKey;
 const encoder=new TextEncoder();
 const encoded=[];
 for(const row of rows){
  const id=String(row[idColumn]??'').trim();
  let pseudonym='';
  if(id){
   const signature=await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify([campaign,course,id])));
   const hex=Array.from(new Uint8Array(signature),v=>v.toString(16).padStart(2,'0')).join('');
   pseudonym='DEMO-'+BigInt('0x'+hex);
  }
  encoded.push([pseudonym,...questionColumns.map(index=>row[index]??'')]);
 }
 return {headers:['DEMO_ID',...questionColumns.map(index=>'['+codeOf(headers[index])+']')],rows:encoded};
}
