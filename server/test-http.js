import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {allows,authenticate,loadTestAccounts,reportTypes} from './test-access.js';
import {reportDemo,reportCSV} from '../core/reports-demo.js';
import {stageMatches} from '../core/executive-indicators.js';

const sessionAge=30*60*1000;
const cookieName='gse_test';
const assets=new Map([
 ['/',['test-reports.html','text/html']],
 ['/test-reports.js',['test-reports.js','text/javascript']]
]);

async function readJSON(req){
 if(req.headers['content-type']!=='application/json')throw Error('Formato inválido');
 let length=0;
 const parts=[];
 for await(const part of req){
  length+=part.length;
  if(length>8192)throw Error('Petición demasiado grande');
  parts.push(part);
 }
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

export function createTestHTTP({repository,config}){
 const accounts=loadTestAccounts(config);
 const sessions=new Map();
 let attempts=0,windowEnd=0;
 const json=(res,status,data)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(data));
 const cookie=(token,age)=>`${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const origin=`http://127.0.0.1:${server.address().port}`;
  if(req.headers.host!==new URL(origin).host)return json(res,403,{error:'Origen TEST no permitido'});
  try{
   const url=new URL(req.url,origin);
   if(req.method==='GET'&&assets.has(url.pathname)){
    const [path,type]=assets.get(url.pathname);
    return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(await readFile(new URL(path,import.meta.url)));
   }
   if(req.method!=='POST'||req.headers.origin!==origin)return json(res,403,{error:'Petición TEST no permitida'});
   const id=req.headers.cookie?.match(/(?:^|; )gse_test=([0-9a-f]{64})(?:;|$)/)?.[1];
   const session=sessions.get(id);
   for(const [key,value] of sessions)if(value.expires<=Date.now())sessions.delete(key);
   if(url.pathname==='/api/login'){
    if(Date.now()>=windowEnd){attempts=0;windowEnd=Date.now()+60_000;}
    if(++attempts>12)return json(res,429,{error:'Límite de intentos TEST'});
    const {user,password}=await readJSON(req);
    const account=await authenticate(accounts,user,password);
    if(!account)return json(res,401,{error:'Credenciales TEST inválidas'});
    sessions.delete(id);
    const token=randomBytes(32).toString('hex');
    sessions.set(token,{account,expires:Date.now()+sessionAge});
    res.setHeader('Set-Cookie',cookie(token,sessionAge/1000));
    return json(res,200,{role:account.role,grants:account.grants});
   }
   if(!session||session.expires<=Date.now())return json(res,401,{error:'Sesión TEST requerida'});
   if(url.pathname==='/api/logout'){
    sessions.delete(id);
    res.setHeader('Set-Cookie',cookie('',0));
    return json(res,200,{});
   }
   const download=url.pathname==='/api/download';
   if(!download&&url.pathname!=='/api/report')return json(res,404,{error:'Ruta TEST desconocida'});
   const {type,campaign,stage,previous,weight='byRating',selection}=await readJSON(req);
   if(!reportTypes.includes(type)||!allows(session.account,{type,campaign,stage,previous},download)){
    repository.record(session.account.id,'report.denied',{download});
    return json(res,403,{error:'Sin permiso para este informe TEST'});
   }
   const snapshot=repository.read();
   const scoped=row=>stageMatches(row.course,stage)&&(row.campaign===campaign||type==='trends'&&row.campaign===previous);
   const report=reportDemo({
    type,campaign,stage,previous,weight,selection,
    rows:snapshot.rows.filter(scoped),roster:snapshot.roster.filter(scoped),
    submissions:snapshot.submissions.filter(scoped),answerStates:snapshot.answerStates.filter(scoped)
   });
   repository.record(session.account.id,download?'report.download':'report.view',{
    type,campaign,stage,revision:snapshot.revision,...(type==='trends'?{previous}:{})
   });
   if(!download)return json(res,200,report);
   return res.writeHead(200,{
    'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="V5-TEST-${type}.csv"`
   }).end(reportCSV(report));
  }catch(error){
   if(!res.headersSent)json(res,400,{error:'Datos o contexto TEST inválidos'});
   else res.destroy();
  }
 });
 return server;
}
