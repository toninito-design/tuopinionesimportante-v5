import {campaignCode} from '../core/configuration.js';
import {getConfiguration,setConfiguration} from './workspace.js';

let pendingOrigin=null;
export function queueActionPlan(origin){pendingOrigin=origin;}
const levels=['Consolidación','Desarrollo','Liderazgo'];
const stateLabel={draft:'Borrador',agreed:'Acuerdo',reviewed:'Revisado'};
const sameOrigin=(a,b)=>a.campaign===b.campaign&&a.kind===b.kind&&a.key===b.key;

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
function field(parent,title,tag='input',type='text'){
 const label=el('label',title+' '),control=el(tag);
 if(tag==='input')control.type=type;
 control.setAttribute('aria-label',title);
 label.append(control);
 parent.append(label);
 return control;
}

export function renderActionAgreements(root,renderLegacy){
 const intro=el('p','Puedes iniciar un plan desde Evaluación competencial GSE o Acción tutorial. Los acuerdos y el seguimiento se conservan en este navegador.');
 const selectWrap=el('div'),select=field(selectWrap,'Planes guardados','select');
 const editor=el('div'),legacy=el('details');
 legacy.append(el('summary','Borradores por materia y plantillas'));
 legacy.addEventListener('toggle',()=>{
  if(legacy.open&&legacy.children.length===1)renderLegacy(legacy);
 });
 root.append(intro,selectWrap,editor,legacy);
 const origin=pendingOrigin;
 pendingOrigin=null;
 const saved=()=>getConfiguration().actionPlans??[];
 const matching=origin&&saved().find(plan=>sameOrigin(plan.origin,origin));

 function list(selectedId=''){
  const plans=saved();
  select.replaceChildren(new Option(plans.length?'Selecciona un plan':'Aún no hay planes guardados',''));
  for(const plan of plans)select.append(new Option([stateLabel[plan.status],plan.origin.person,plan.origin.title,campaignCode(plan.origin.campaign)].join(' · '),plan.id));
  select.value=selectedId;
  select.disabled=!plans.length;
 }
 function draw(plan){
  editor.replaceChildren();
  if(!plan)return;
  const source=plan.origin;
  const title=el('h3',source.title),baseline=el('section'),details=el('details');
  baseline.append(el('h4','Punto de partida'),el('p',source.data),el('p',source.reading));
  details.append(el('summary','Ver evidencia de origen'),el('p',source.references));
  if(source.contrast?.length){
   const lines=el('ul');
   for(const line of source.contrast)lines.append(el('li',line));
   details.append(lines);
  }
  baseline.append(details);
  const agreement=el('section'),follow=el('section');
  agreement.className='action-agreement-fields';
  follow.className='action-agreement-fields';
  agreement.append(el('h4','Acuerdo'));
  follow.append(el('h4','Seguimiento'));
  const level=field(agreement,'Tipo de plan','select');
  level.append(new Option('Selecciona el tipo',''),...levels.map(value=>new Option(value,value)));
  const fields={
   level,
   objective:field(agreement,'Objetivo del acuerdo','textarea'),
   action:field(agreement,'Actuación acordada','textarea'),
   owner:field(agreement,'Responsable del acuerdo'),
   dueDate:field(agreement,'Fecha prevista','input','date'),
   transfer:field(agreement,'Evidencia independiente de transferencia','textarea'),
   evidence:field(follow,'Evidencia que se revisará','textarea'),
   reviewDate:field(follow,'Fecha de revisión del acuerdo','input','date'),
   reviewNotes:field(follow,'Qué se observó en la revisión','textarea')
  };
  for(const [key,input] of Object.entries(fields))input.value=plan.fields[key]??'';
  fields.transfer.parentElement.hidden=level.value!=='Liderazgo';
  level.onchange=()=>{fields.transfer.parentElement.hidden=level.value!=='Liderazgo';};
  const saveDraft=el('button','Guardar borrador'),saveAgreement=el('button','Guardar acuerdo'),status=el('p');
  status.setAttribute('role','status');
  status.textContent=plan.savedLabel??stateLabel[plan.status];
  function save(draft){
   const values=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()]));
   if(!draft){
    if(!['level','objective','action','owner','dueDate','evidence','reviewDate'].every(key=>values[key])){
     status.textContent='Completa el tipo de plan, objetivo, actuación, responsable, fechas y evidencia de seguimiento.';
     return;
    }
    if(values.reviewDate<values.dueDate){
     status.textContent='La fecha de revisión debe ser igual o posterior a la fecha prevista.';
     return;
    }
    if(values.level==='Liderazgo'&&!values.transfer){
     status.textContent='Liderazgo requiere evidencia independiente de que la práctica se ha compartido o transferido.';
     return;
    }
   }
   const next={id:plan.id,origin:source,fields:values,status:draft?'draft':values.reviewNotes?'reviewed':'agreed'};
   const current=getConfiguration();
   setConfiguration({...current,actionPlans:[...(current.actionPlans??[]).filter(item=>item.id!==next.id),next]});
   list(next.id);
   status.textContent=draft?'Borrador registrado.':values.reviewNotes?'Acuerdo y revisión registrados.':'Acuerdo registrado.';
  }
  saveDraft.onclick=()=>save(true);
  saveAgreement.onclick=()=>save(false);
  editor.append(title,el('p',[source.person,source.context,campaignCode(source.campaign)].filter(Boolean).join(' · ')),
   baseline,agreement,follow,saveDraft,saveAgreement,status);
 }
 select.onchange=()=>draw(saved().find(plan=>plan.id===select.value));
 list(matching?.id);
 if(origin)draw(matching??{id:crypto.randomUUID(),origin,status:'draft',fields:{owner:origin.person,evidence:origin.suggestedEvidence??''}});
}
