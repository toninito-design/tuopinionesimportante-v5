import {aggregateIndicator} from '../core/pedagogical-aggregation.js';
import {domains} from '../config/pedagogical-domains.js';
import {testStore} from '../core/test-store.js';
import {executiveDemo} from '../core/executive-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderExecutive(root){
 root.append(el('p','DEMOSTRACIÓN TEST. Datos importados TEST de la sesión, sin datos reales. Índice global pendiente de aprobación.'));
 const campaign=el('select'),stage=el('select');for(const v of [...new Set(testStore.list().map(x=>x.campaign))])campaign.append(el('option',v));for(const v of ['Todas','Primaria','ESO','Bachillerato'])stage.append(el('option',v));const weight=el('select');for(const [v,t] of [['byRating','Por valoración'],['byParticipant','Por participante'],['byGroup','Por grupo']]){const o=el('option',t);o.value=v;weight.append(o);}const out=el('div');root.append(el('p','Convocatoria'),campaign,el('p','Etapa'),stage,el('p','Ponderación de indicadores de materia (provisional)'),weight,out);
 function draw(){if(!campaign.value){out.replaceChildren(el('p','Importa primero un lote TEST.'));return;}const result=executiveDemo(testStore.records().map(r=>({...r,stage:r.course.endsWith('BAC')?'Bachillerato':r.course.endsWith('ESO')?'ESO':'Primaria'})),{campaign:campaign.value,stage:stage.value});out.replaceChildren(el('h3','Acción tutorial: '+(result.iat===null?'No disponible':result.iat.toFixed(1)+' %')),el('h3','Dimensiones de materia'));
 const rows=testStore.records().filter(r=>stage.value==='Todas'||(r.course.endsWith('BAC')?'Bachillerato':r.course.endsWith('ESO')?'ESO':'Primaria')===stage.value);
 for(const domain of domains){out.append(el('h4',domain.label));const table=el('table');const h=table.insertRow();for(const t of ['Indicador','Favorabilidad','Media / 4','Participantes','Valoraciones'])h.append(el('th',t));for(const code of domain.codes){const label=result.dimensions.find(m=>m.code===code)?.label??code;const a=aggregateIndicator(rows,{campaign:campaign.value,code});const m=a[weight.value];const r=table.insertRow();for(const v of [code+' · '+label,m?m.favorable.toFixed(1)+' %':'No disponible',m?m.mean.toFixed(2):'—',m?a.participants:'—',m?a.ratings:'—'])r.insertCell().textContent=v;}out.append(table);}
 out.append(el('p','Ámbitos organizativos provisionales, sin índice compuesto. Participantes únicos por curso e indicador. Acción tutorial independiente de la ponderación seleccionada. Cobertura atribuida y alertas pendientes de integración.'));}
 campaign.onchange=draw;stage.onchange=draw;weight.onchange=draw;draw();
}
