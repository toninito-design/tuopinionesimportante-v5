import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {campaignCode} from '../core/configuration.js';
import {teacherName} from './configuration-view.js';
import {userMessage} from './user-message.js';
import {pedagogicalAlerts} from '../core/pedagogical-alerts.js';
import {attributedCoverage} from '../core/attributed-coverage.js';
import {comparePedagogy} from '../core/pedagogical-comparisons.js';
import {testStore} from '../core/test-store.js';
import {individualPanel,individualTestContexts} from '../core/individual-panel.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
export function renderIndividual(root){
 root.append(el('p','Resultados descriptivos de la sesión, sin calificaciones profesionales.'));
 const records=testStore.records().filter(r=>r.scope==='subject');
 const selections=individualTestContexts(records);
 if(!selections.length){root.append(el('p','Importa primero registros con asignación docente.'));return;}
 const selector=el('select');for(const [i,f] of selections.entries()){const o=el('option',[campaignCode(f.campaign),teacherName(f.teacher),f.course,f.group,f.subjectCode,f.level].filter(Boolean).join(' · '));o.value=String(i);selector.append(o);}root.append(selector);
 const reference=el('select');for(const [v,t] of [['subject','Misma materia y nivel en otros grupos'],['history','Mismo docente y contexto en otra convocatoria'],['target','Objetivo pedagógico provisional']]){const o=el('option',t);o.value=v;reference.append(o);}
 const previous=el('select'),target=el('input');target.type='number';target.min='0';target.max='100';target.step='1';target.value='80';
 const label=el('label','Objetivo (%) ');label.append(target);const priorLabel=el('label','Convocatoria de referencia ');priorLabel.append(previous);
 const output=el('div');root.append(el('p','Referencia descriptiva'),reference,priorLabel,label,output);
 function updateControls(){const f=selections[Number(selector.value)];previous.replaceChildren();for(const c of [...new Set(records.filter(r=>r.campaign!==f.campaign&&r.teacher===f.teacher&&r.course===f.course&&r.group===f.group&&r.code.slice(0,r.code.lastIndexOf('_'))===f.subjectCode&&(r.level??null)===f.level).map(r=>r.campaign))])previous.append(new Option(campaignCode(c),c));priorLabel.hidden=reference.value!=='history';label.hidden=reference.value!=='target';}

 function draw(){
  const filter=selections[Number(selector.value)];
  output.replaceChildren();
  try{for(const item of individualPanel(records,{...filter,mode:'TEST'})){
   const m=item.metric,section=el('section');section.append(markFavorability(el('h3',m.code),m.suppressed?null:m.favorable));
   if(!m.suppressed){
    const summary=el('p','Favorabilidad: '+m.favorable.toFixed(1)+' % · Media: '+m.mean.toFixed(2)+' / 4 · n='+m.n);
    summary.append(favorabilityLabel(m.favorable));
    section.append(summary,el('p','Distribución 1–4: '+m.distribution.join(' / ')));
   }
   const coverage=attributedCoverage(testStore.answerStates(),testStore.submissions(),records,{...filter,code:m.code});section.append(el('p',coverage.status==='available'?'Cobertura atribuida: '+coverage.coverage.toFixed(1)+' %':'Cobertura atribuida: no confirmada'));
   const code=m.code.split('_').at(-1);let comparison=null;
   const targetValue=target.value.trim()===''?NaN:Number(target.value);
   if(reference.value==='history'&&!previous.value||reference.value==='target'&&(!Number.isFinite(targetValue)||targetValue<0||targetValue>100)){section.append(el('p','Comparativa: referencia no disponible'));}
   else {const c=comparison=comparePedagogy(records,{...filter,code,kind:reference.value,previous:previous.value||null,target:reference.value==='target'?targetValue:null,weight:'byParticipant'});section.append(el('p',c.status==='available'?'Referencia: '+c.reference.toFixed(1)+' % · Diferencia: '+(c.delta>0?'+':'')+c.delta.toFixed(1)+' pp':'Comparativa: evidencia insuficiente'));}
   // Contextual references remain descriptive until their own coverage is validated.
   const assessment=pedagogicalAlerts({mode:'TEST',metric:m,coverage,target:reference.value==='target'&&Number.isFinite(targetValue)&&targetValue>=0&&targetValue<=100?targetValue:null});
   const alertBox=el('div');alertBox.append(el('h4','Interpretación pedagógica provisional'));for(const a of assessment.alerts)alertBox.append(el('p',a.label));if(comparison&&reference.value!=='target')alertBox.append(el('p','Referencia descriptiva: alertas de diferencia o retroceso pendientes de validar cobertura de referencia.'));section.append(alertBox);
   section.append(el('p','DPT (provisional): '+(item.activities.map(a=>a.ref+' '+a.label).join('; ')||'Sin correspondencia')),el('p','Competencias (provisional): '+(item.competencies.map(c=>c.label).join('; ')||'Sin correspondencia')));
   if(item.proposal&&assessment.classification!==null){section.append(el('p','Propuesta provisional: requiere contraste y decisión profesional.'));const p=item.proposal;section.append(el('h4','Borrador de actuación'));for(const [label,value] of [['Acción',p.action],['Seguimiento',p.followUp],['Responsable',''],['Objetivo',''],['Plazo','']]){const l=el('label',label+' '),input=el('input');input.value=value;input.type=label==='Plazo'?'date':'text';l.append(input);section.append(l);}section.append(el('p','Edición temporal; no se guarda ni constituye acuerdo oficial.'));}
   output.append(section);
  }}catch(e){output.append(el('p','Consulta no disponible: '+userMessage(e)));}
 }
 selector.onchange=reference.onchange=()=>{updateControls();draw();};previous.onchange=target.onchange=draw;updateControls();draw();
}
