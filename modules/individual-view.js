import {individualPanel} from '../core/individual-panel.js';
import {d} from '../core/dictionary.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
export function renderIndividual(root){
 root.append(el('p','DEMOSTRACIÓN SINTÉTICA — no contiene resultados reales ni calificaciones profesionales.'));
 const form=el('div'),fields={};
 function field(key,label,values){const l=el('label',label+' '),s=el('select');for(const v of values){const o=el('option',v);o.value=v;s.append(o);}fields[key]=s;l.append(s);form.append(l);}
 field('campaign','Convocatoria',['DEMO-1','DEMO-2']);field('teacher','Docente ficticio',['DEMO-T1','DEMO-T2']);field('course','Curso',['2ESO']);field('group','Grupo',['A','B']);field('subjectCode','Materia',['ENG']);field('level','Nivel',['A','B','C']);root.append(form);
 const output=el('div');root.append(output);
 function draw(){
  const filter=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));
  const codes=[...new Set(d.mappings.filter(m=>m.Curso==='2ESO').map(m=>m['Código destino']).filter(c=>c.startsWith('ENG_')))];
  const records=codes.flatMap((code,j)=>Array.from({length:filter.group==='B'?9:20},(_,i)=>({...filter,code,scope:'subject',mode:'TEST',status:'valid',respondentId:'DEMO-'+i,value:i<(j%3===0?16:j%3===1?13:10)?3+(i%2):1+(i%2)})));
  output.replaceChildren();
  try{for(const item of individualPanel(records,{...filter,mode:'TEST'})){
   const m=item.metric,section=el('section');section.append(el('h3',m.code),el('p',item.interpretation));
   if(!m.suppressed){section.append(el('p','Favorabilidad: '+m.favorable.toFixed(1)+' % · Media: '+m.mean.toFixed(2)+' / 4 · n='+m.n),el('p','Distribución 1–4: '+m.distribution.join(' / ')));}
   section.append(el('p','DPT (provisional): '+(item.activities.map(a=>a.ref+' '+a.label).join('; ')||'Sin correspondencia')),el('p','Competencias (provisional): '+(item.competencies.map(c=>c.label).join('; ')||'Sin correspondencia')));
   if(item.proposal){const p=item.proposal;section.append(el('h4','Borrador de actuación'));for(const [label,value] of [['Acción',p.action],['Seguimiento',p.followUp],['Responsable',''],['Objetivo',''],['Plazo','']]){const l=el('label',label+' '),input=el('input');input.value=value;input.type=label==='Plazo'?'date':'text';l.append(input);section.append(l);}section.append(el('p','Edición temporal; no se guarda ni constituye acuerdo oficial.'));}
   output.append(section);
  }}catch(e){output.append(el('p','Consulta no disponible: '+e.message));}
 }
 for(const s of Object.values(fields))s.onchange=draw;draw();
}
