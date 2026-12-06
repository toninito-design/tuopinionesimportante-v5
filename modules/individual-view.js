import {testStore} from '../core/test-store.js';
import {individualPanel} from '../core/individual-panel.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
export function renderIndividual(root){
 root.append(el('p','REGISTROS IMPORTADOS TEST — no contiene resultados reales ni calificaciones profesionales.'));
 const records=testStore.records().filter(r=>r.scope==='subject');
 const selections=[...new Map(records.map(r=>{const f={campaign:r.campaign,teacher:r.teacher,course:r.course,group:r.group,subjectCode:r.code.slice(0,r.code.lastIndexOf('_')),level:r.level??null,mode:'TEST'};return [JSON.stringify(f),f]})).values()];
 if(!selections.length){root.append(el('p','Importa primero registros TEST con asignación docente.'));return;}
 const selector=el('select');for(const [i,f] of selections.entries()){const o=el('option',[f.campaign,f.teacher,f.course,f.group,f.subjectCode,f.level].filter(Boolean).join(' · '));o.value=String(i);selector.append(o);}root.append(selector);
 const output=el('div');root.append(output);
 function draw(){
  const filter=selections[Number(selector.value)];
  output.replaceChildren();
  try{for(const item of individualPanel(records,{...filter,mode:'TEST'})){
   const m=item.metric,section=el('section');section.append(el('h3',m.code),el('p',item.interpretation));
   if(!m.suppressed){section.append(el('p','Favorabilidad: '+m.favorable.toFixed(1)+' % · Media: '+m.mean.toFixed(2)+' / 4 · n='+m.n),el('p','Distribución 1–4: '+m.distribution.join(' / ')));}
   section.append(el('p','DPT (provisional): '+(item.activities.map(a=>a.ref+' '+a.label).join('; ')||'Sin correspondencia')),el('p','Competencias (provisional): '+(item.competencies.map(c=>c.label).join('; ')||'Sin correspondencia')));
   if(item.proposal){const p=item.proposal;section.append(el('h4','Borrador de actuación'));for(const [label,value] of [['Acción',p.action],['Seguimiento',p.followUp],['Responsable',''],['Objetivo',''],['Plazo','']]){const l=el('label',label+' '),input=el('input');input.value=value;input.type=label==='Plazo'?'date':'text';l.append(input);section.append(l);}section.append(el('p','Edición temporal; no se guarda ni constituye acuerdo oficial.'));}
   output.append(section);
  }}catch(e){output.append(el('p','Consulta no disponible: '+e.message));}
 }
 selector.onchange=draw;draw();
}
