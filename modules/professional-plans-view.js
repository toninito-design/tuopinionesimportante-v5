import {userMessage} from './user-message.js';
import {professionalDrafts,reviewProfessionalDraft} from '../core/professional-plans.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderProfessionalPlans(root,input,f){
 const drafts=professionalDrafts(input,f);
 root.append(el('p','Docencia · Borradores temporales, sin aprobación oficial ni persistencia.'));
 if(!drafts.length){root.append(el('p','Sin propuestas con cobertura y evidencia suficientes.'));return;}
 const picker=el('select'),out=el('div');
 for(const [i,d] of drafts.entries()){const o=el('option',d.code+' · '+d.suggestedLevel);o.value=String(i);picker.append(o);}
 const label=el('label','Indicador del plan ');label.append(picker);root.append(label,out);
 function draw(){
 const d=drafts[Number(picker.value)];out.replaceChildren(el('h4',d.code),el('p',d.evidence),el('p','Cobertura: '+d.baseline.coverage.toFixed(1)+' %'),el('p','DPT: '+d.activities.map(a=>a.id).join(', ')),el('p','EvCoGSE: '+[...d.competencies,...d.responsibilities.map(x=>'Ev'+x)].join(', ')),el('p',d.activities.map(a=>a.limitations+' '+a.sources.join('; ')).join(' | ')));
 const controls={};
 function field(key,title,tag='input',type='text',value=''){const l=el('label',title+' '),n=el(tag);if(tag==='input')n.type=type;n.value=value;n.setAttribute('aria-label',title);l.append(n);out.append(l);controls[key]=n;return n;}
 const level=field('level','Nivel','select');for(const v of ['Consolidación','Desarrollo','Liderazgo'])level.append(el('option',v));level.value=d.suggestedLevel;
 field('objective','Objetivo','textarea');field('action','Actuación','textarea','text',d.action);field('successIndicator','Indicador de éxito','textarea');field('owner','Responsable','input','text',f.teacher);field('dueDate','Fecha de cumplimiento','input','date');field('reviewDate','Fecha de revisión','input','date');
 const transfer=field('transferEvidence','Evidencia independiente de transferencia','textarea');const toggle=()=>{transfer.parentElement.hidden=level.value!=='Liderazgo';};level.onchange=toggle;toggle();
 const confirm=field('reviewConfirmed','Confirmo el contraste profesional','input','checkbox');
 const save=el('button','Revisar borrador'),status=el('p');status.setAttribute('role','status');out.append(save,status);
 const invalidate=()=>{status.textContent='Cambios pendientes de revisión';};out.oninput=invalidate;out.onchange=invalidate;
 save.onclick=()=>{try{const fields=Object.fromEntries(Object.entries(controls).map(([k,n])=>[k,k==='reviewConfirmed'?confirm.checked:n.value]));const reviewed=reviewProfessionalDraft(d,fields);status.textContent='Borrador revisado · '+reviewed.planLevel+' · revisión '+reviewed.reviewDate+' · No guardado';}catch(e){status.textContent=userMessage(e);}};
 }
 picker.onchange=draw;draw();
}
