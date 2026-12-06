import {testStore} from '../core/test-store.js';
import {trends} from '../core/trends-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
const goals=new Map();
export function renderTrends(root){
 root.append(el('p','Demostración TEST. Selecciona convocatorias importadas en orden cronológico. Metas de sesión no oficiales.'));
 const rows=testStore.records().map(r=>({...r,stage:r.course.endsWith('BAC')?'Bachillerato':r.course.endsWith('ESO')?'ESO':'Primaria'}));const previous=el('select'),current=el('select');for(const v of [...new Set(rows.map(r=>r.campaign))]){previous.append(el('option',v));current.append(el('option',v));}if(current.options.length>1)current.selectedIndex=1;root.append(el('p','Anterior'),previous,el('p','Actual'),current);const stage=el('select');for(const v of ['Todas','Primaria','ESO','Bachillerato'])stage.append(el('option',v));const out=el('div');root.append(el('p','Etapa'),stage,out);
 function draw(){out.replaceChildren();if(!previous.value||previous.value===current.value){out.append(el('p','Se necesitan dos convocatorias distintas.'));return;}const key=JSON.stringify([current.value,stage.value]);const targets=goals.get(key)||{};const r=trends(rows,{previous:previous.value,current:current.value,stage:stage.value,targets});out.replaceChildren();const t=el('table');const h=t.insertRow();for(const v of ['Indicador','Anterior %','Actual %','Variación pp','Meta %','Desviación pp','Cumplimiento'])h.append(el('th',v));const fmt=v=>v===null?'—':v.toFixed(1);
 for(const m of [...r.dimensions,r.tutorial]){const tr=t.insertRow();for(const v of [m.label,fmt(m.previous),fmt(m.current),fmt(m.change)])tr.insertCell().textContent=v;const input=el('input');input.type='number';input.min=0;input.max=100;input.step='0.1';input.value=m.target??'';input.setAttribute('aria-label','Meta '+m.label);tr.insertCell().append(input);input.onchange=()=>{if(input.value!==''&&(!input.checkValidity()||!Number.isFinite(Number(input.value)))){input.reportValidity();return;}goals.set(key,{...targets,[m.code]:input.value===''?null:Number(input.value)});draw();};tr.insertCell().textContent=fmt(m.gap);tr.insertCell().textContent=m.achieved===null?'—':m.achieved?'Alcanzada':'Pendiente';}
 const wrap=el('div');wrap.style.overflowX='auto';wrap.append(t);out.append(wrap,el('p','Variación descriptiva, no evidencia causal ni significación estadística. Comparabilidad curricular y de población pendiente de validación.'));
 }
 previous.onchange=current.onchange=stage.onchange=draw;draw();
}
