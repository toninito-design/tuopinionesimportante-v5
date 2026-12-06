import {executiveDemo,demoRows} from '../core/executive-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderExecutive(root){
 root.append(el('p','DEMOSTRACIÓN TEST. Datos generados, no resultados del centro. Índice global pendiente de aprobación.'));
 const campaign=el('select'),stage=el('select');for(const v of ['DEMO-1','DEMO-2'])campaign.append(el('option',v));for(const v of ['Todas','Primaria','ESO','Bachillerato'])stage.append(el('option',v));const out=el('div');root.append(el('p','Convocatoria'),campaign,el('p','Etapa'),stage,out);
 function draw(){const result=executiveDemo(demoRows(),{campaign:campaign.value,stage:stage.value});out.replaceChildren(el('h3','Acción tutorial: '+(result.iat===null?'No disponible':result.iat.toFixed(1)+' %')),el('h3','Dimensiones de materia'));
 const table=el('table');const h=table.insertRow();for(const t of ['Dimensión','Favorabilidad','Media / 4','Participantes'])h.append(el('th',t));for(const m of result.dimensions){const r=table.insertRow();for(const v of [m.label,m.suppressed?'Protegido':m.favorable.toFixed(1)+' %',m.mean?.toFixed(2)??'—',m.n??'—'])r.insertCell().textContent=v;}out.append(table,el('p','Participación, tendencias y planes de acción: pendientes de datos y denominadores validados.'));}
 campaign.onchange=draw;stage.onchange=draw;draw();
}
