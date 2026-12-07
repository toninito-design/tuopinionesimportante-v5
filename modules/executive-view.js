import {campaignCode} from '../core/configuration.js';
import {executiveIndicators,stages,weights} from '../core/executive-indicators.js';
import {domains} from '../config/pedagogical-domains.js';
import {testStore} from '../core/test-store.js';
import {executiveTutorial} from '../core/executive-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderExecutive(root){
 root.append(el('p','Datos importados en esta sesión. El índice global está pendiente de aprobación.'));
 const campaign=el('select'),stage=el('select');for(const v of [...new Set(testStore.list().map(x=>x.campaign))])campaign.append(new Option(campaignCode(v),v));for(const v of stages)stage.append(el('option',v));const weight=el('select');for(const [v,t] of Object.entries(weights)){const o=el('option',t);o.value=v;weight.append(o);}const out=el('div');root.append(el('p','Convocatoria'),campaign,el('p','Etapa'),stage,el('p','Ponderación de indicadores de materia (provisional)'),weight,out);
 function draw(){if(!campaign.value){out.replaceChildren(el('p','Importa primero un lote.'));return;}const result=executiveTutorial(testStore.records(),{campaign:campaign.value,stage:stage.value});out.replaceChildren(el('h3','Acción tutorial: '+(result.iat===null?'No disponible':result.iat.toFixed(1)+' %')),el('h3','Dimensiones de materia'));
 const metrics=executiveIndicators(testStore.records(),{campaign:campaign.value,stage:stage.value,weight:weight.value});
 for(const domain of domains){out.append(el('h4',domain.label));const table=el('table');const h=table.insertRow();for(const t of ['Indicador','Favorabilidad','Media / 4','Participantes','Valoraciones'])h.append(el('th',t));for(const code of domain.codes){const m=metrics.find(x=>x.code===code);const r=table.insertRow();for(const v of [code+' · '+m.label,m.favorable===null?'No disponible':m.favorable.toFixed(1)+' %',m.mean?.toFixed(2)??'—',m.participants??'—',m.ratings??'—'])r.insertCell().textContent=v;}out.append(table);}
 out.append(el('p','Ámbitos organizativos provisionales, sin índice compuesto. Participantes únicos por curso e indicador. Acción tutorial independiente de la ponderación seleccionada. Cobertura atribuida y alertas pendientes de integración.'));}
 campaign.onchange=draw;stage.onchange=draw;weight.onchange=draw;draw();
}
