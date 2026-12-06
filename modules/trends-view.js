import {trends,demoRows} from '../core/trends-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
const goals=new Map();
export function renderTrends(root){
 root.append(el('p','Demostración TEST. Convocatorias ficticias en orden DEMO-1 → DEMO-2. Metas de sesión no oficiales.'));
 const stage=el('select');for(const v of ['Todas','Primaria','ESO','Bachillerato'])stage.append(el('option',v));const out=el('div');root.append(el('p','Etapa'),stage,out);
 function draw(){const targets=goals.get(stage.value)||{};const r=trends(demoRows(),{previous:'DEMO-1',current:'DEMO-2',stage:stage.value,targets});out.replaceChildren();const t=el('table');const h=t.insertRow();for(const v of ['Indicador','Anterior %','Actual %','Variación pp','Meta %','Desviación pp','Cumplimiento'])h.append(el('th',v));const fmt=v=>v===null?'—':v.toFixed(1);
 for(const m of [...r.dimensions,r.tutorial]){const tr=t.insertRow();for(const v of [m.label,fmt(m.previous),fmt(m.current),fmt(m.change)])tr.insertCell().textContent=v;const input=el('input');input.type='number';input.min=0;input.max=100;input.step='0.1';input.value=m.target??'';input.setAttribute('aria-label','Meta '+m.label);tr.insertCell().append(input);input.onchange=()=>{if(input.value!==''&&(!input.checkValidity()||!Number.isFinite(Number(input.value)))){input.reportValidity();return;}goals.set(stage.value,{...targets,[m.code]:input.value===''?null:Number(input.value)});draw();};tr.insertCell().textContent=fmt(m.gap);tr.insertCell().textContent=m.achieved===null?'—':m.achieved?'Alcanzada':'Pendiente';}
 const wrap=el('div');wrap.style.overflowX='auto';wrap.append(t);out.append(wrap,el('p','Variación descriptiva, no evidencia causal ni significación estadística. Comparabilidad curricular y de población pendiente de validación.'));
 }
 stage.onchange=draw;draw();
}
