const login=document.querySelector('#login');
const report=document.querySelector('#report');
const workspace=document.querySelector('#workspace');
const status=document.querySelector('#status');
const output=document.querySelector('#output');
const download=document.querySelector('#download');
let grants=[];

async function request(path,data){
 const response=await fetch('/api/'+path,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
 });
 if(!response.ok){
  if(response.status===401&&path!=='login')signedOut();
  throw Error((await response.json()).error);
 }
 return response;
}
function signedOut(){
 workspace.hidden=true;
 login.hidden=false;
 grants=[];
 output.replaceChildren();
}
function updateGrant(){
 output.replaceChildren();
 status.textContent='';
 const grant=grants[report.elements.grant.value];
 document.querySelector('#view').disabled=!grant;
 download.disabled=!grant?.download;
 document.querySelector('#individual').hidden=grant?.type!=='individual';
 document.querySelector('#previous').hidden=grant?.type!=='trends';
 report.elements.previous.replaceChildren();
 for(const prior of grants.filter(g=>g.stage===grant?.stage&&g.type==='trends'&&g.campaign!==grant.campaign)){
  report.elements.previous.add(new Option(prior.campaign,prior.campaign));
 }
}
login.onsubmit=async event=>{
 event.preventDefault();
 try{
  const data=await (await request('login',Object.fromEntries(new FormData(login)))).json();
  grants=data.grants;
  report.elements.grant.replaceChildren();
  grants.forEach((g,i)=>report.elements.grant.add(new Option([g.campaign,g.stage,g.type].join(' · '),String(i))));
  document.querySelector('#role').textContent=data.role;
  login.hidden=true;
  workspace.hidden=false;
  updateGrant();
  if(!grants.length)status.textContent='Cuenta TEST sin permisos asignados.';
 }catch(error){status.textContent=error.message;}
 finally{login.reset();}
};
report.elements.grant.onchange=updateGrant;
document.querySelector('#logout').onclick=async()=>{
 try{await request('logout',{});signedOut();status.textContent='Sesión cerrada.';}
 catch(error){status.textContent=error.message;}
};
async function run(exportCSV){
 output.replaceChildren();
 status.textContent='';
 const data=Object.fromEntries(new FormData(report));
 const grant=grants[data.grant];
 if(!grant)return;
 const {campaign,stage,type}=grant;
 const {teacher,course,group,subjectCode,level,previous}=data;
 try{
  const response=await request(exportCSV?'download':'report',{
   campaign,stage,type,previous,selection:{campaign,teacher,course,group,subjectCode,level:level||null,mode:'TEST'}
  });
  if(exportCSV){
   const url=URL.createObjectURL(await response.blob());
   const link=document.createElement('a');
   link.href=url;
   link.download='V5-TEST-'+type+'.csv';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }else{
   const result=await response.json();
   const table=document.createElement('table');
   const head=table.createTHead().insertRow();
   for(const name of result.headers){
    const cell=document.createElement('th');
    cell.scope='col';
    cell.textContent=name;
    head.append(cell);
   }
   for(const values of result.body){
    const row=table.insertRow();
    for(const value of values)row.insertCell().textContent=value??'—';
   }
   status.textContent=result.notice;
   output.append(table);
  }
 }catch(error){status.textContent=error.message;}
}
report.onsubmit=event=>{event.preventDefault();run(false);};
download.onclick=()=>run(true);
