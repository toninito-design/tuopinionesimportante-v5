import {testStore} from '../core/test-store.js';
import {executiveDemo} from '../core/executive-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderExecutive(root){
 root.append(el('p','DEMOSTRACIÓN TEST. Datos importados TEST de la sesión, sin datos reales. Índice global pendiente de aprobación.'));
 const campaign=el('select'),stage=el('select');for(const v of [...new Set(testStore.list().map(x=>x.campaign))])campaign.append(el('option',v));for(const v of ['Todas','Primaria','ESO','Bachillerato'])stage.append(el('option',v));const out=el('div');root.append(el('p','Convocatoria'),campaign,el('p','Etapa'),stage,out);
 function draw(){if(!campaign.value){out.replaceChildren(el('p','Importa primero un lote TEST.'));return;}const result=executiveDemo(testStore.records().map(r=>({...r,stage:r.course.endsWith('BAC')?'Bachillerato':r.course.endsWith('ESO')?'ESO':'Primaria'})),{campaign:campaign.value,stage:stage.value});out.replaceChildren(el('h3','Acción tutorial: '+(result.iat===null?'No disponible':result.iat.toFixed(1)+' %')),el('h3','Dimensiones de materia'));
 const table=el('table');const h=table.insertRow();for(const t of ['Dimensión','Favorabilidad','Media / 4','Participantes'])h.append(el('th',t));for(const m of result.dimensions){const r=table.insertRow();for(const v of [m.label,m.suppressed?'Protegido':m.favorable.toFixed(1)+' %',m.mean?.toFixed(2)??'—',m.n??'—'])r.insertCell().textContent=v;}out.append(table,el('p','Participación, tendencias y planes de acción: pendientes de datos y denominadores validados.'));}
 campaign.onchange=draw;stage.onchange=draw;draw();
}
