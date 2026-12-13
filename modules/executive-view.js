import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {renderDashboardAnalysis} from './dashboard-analysis-view.js';
import {campaignCode} from '../core/configuration.js';
import {executiveIndicators,stages,weights} from '../core/executive-indicators.js';
import {domains} from '../config/pedagogical-domains.js';
import {testStore} from '../core/test-store.js';
import {executiveTutorial} from '../core/executive-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
const weightingDescriptions={
 byRating:'Cada valoración válida cuenta por igual.',
 byParticipant:'Cada participante cuenta por igual, aunque haya valorado varias materias.',
 byGroup:'Cada grupo cuenta por igual, aunque tenga más valoraciones que otro.'
};

function chartLegend(weight){
 const legend=el('div'),items=el('dl');
 legend.className='analysis-legend';
 for(const [term,description] of [
  ['Barra de color','Favorabilidad de 0 a 100 %. Son favorables las valoraciones de 3 o 4.'],
  ['Ponderación · '+weights[weight],weightingDescriptions[weight]],
  ['Participantes y valoraciones','Una persona puede aportar varias valoraciones, una por cada materia que haya valorado para ese indicador.'],
  ['No disponible','Faltan valoraciones suficientes para mostrar el resultado con estos filtros. En materia se necesitan al menos 10 participantes por indicador. Si ponderas por grupo, el mínimo se aplica a cada grupo que aporta valoraciones.']
 ]){
  items.append(el('dt',term),el('dd',description));
 }
 legend.append(el('h4','Cómo leer el gráfico'),items);
 return legend;
}

function favorabilityChart(metrics,weight){
 const panel=el('section'),title=el('h3','Favorabilidad por indicador');
 title.id='executive-favorability-title';
 panel.className='favorability-chart';
 panel.setAttribute('aria-labelledby',title.id);
 panel.append(title,chartLegend(weight));
 const available=metrics.filter(metric=>metric.favorable!==null);
 if(!available.length){
  panel.append(el('p','No hay indicadores de materia disponibles con estos filtros.'));
  return panel;
 }

 const axis=el('div');
 axis.className='favorability-axis';
 axis.setAttribute('aria-hidden','true');
 for(const tick of [0,25,50,75,100])axis.append(el('span',tick+' %'));
 panel.append(axis);
 const list=el('ul');
 for(const metric of available){
  const row=el('li'),label=metric.code+' · '+metric.label,percent=metric.favorable.toFixed(1)+' %';
  const meter=el('meter');
  meter.min=0;
  meter.max=100;
  meter.value=metric.favorable;
  meter.setAttribute('aria-label',label);
  meter.setAttribute('aria-valuetext',percent);
  row.append(markFavorability(el('span',label),metric.favorable),markFavorability(meter,metric.favorable),markFavorability(el('span',percent),metric.favorable));
  row.lastChild.append(favorabilityLabel(metric.favorable));
  list.append(row);
 }
 panel.append(list);
 if(available.length<metrics.length)panel.append(el('p','Los indicadores sin resultado disponible figuran en las tablas.'));
 return panel;
}

export function renderExecutive(root){
 const analysisButton=el('button','Análisis dashboard');
 const summaryButton=el('button','Vista general');
 const navigation=el('div'),summary=el('div'),analysis=el('div');
 navigation.className='dashboard-course-controls';
 analysis.hidden=true;
 analysisButton.setAttribute('aria-pressed','false');
 summaryButton.setAttribute('aria-pressed','true');
 navigation.append(summaryButton,analysisButton);
 root.append(navigation,summary,analysis);
 analysisButton.onclick=()=>{
  if(!analysis.firstChild)renderDashboardAnalysis(analysis);
  summary.hidden=true;
  analysis.hidden=false;
  analysisButton.setAttribute('aria-pressed','true');
  summaryButton.setAttribute('aria-pressed','false');
 };
 summaryButton.onclick=()=>{
  analysis.hidden=true;
  summary.hidden=false;
  summaryButton.setAttribute('aria-pressed','true');
  analysisButton.setAttribute('aria-pressed','false');
 };
 renderExecutiveSummary(summary);
}

function renderExecutiveSummary(root){
 root.append(el('p','Datos importados en este navegador. El índice global está pendiente de aprobación.'));
 const campaign=el('select'),stage=el('select');for(const v of [...new Set(testStore.list().map(x=>x.campaign))])campaign.append(new Option(campaignCode(v),v));for(const v of stages)stage.append(el('option',v));const weight=el('select');for(const [v,t] of Object.entries(weights)){const o=el('option',t);o.value=v;weight.append(o);}const out=el('div');root.append(el('p','Convocatoria'),campaign,el('p','Etapa'),stage,el('p','Ponderación de indicadores de materia (provisional)'),weight,out);
 function draw(){if(!campaign.value){out.replaceChildren(el('p','Importa primero un lote.'));return;}const result=executiveTutorial(testStore.records(),{campaign:campaign.value,stage:stage.value});const tutorialTitle=markFavorability(el('h3','Acción tutorial: '+(result.iat===null?'No disponible':result.iat.toFixed(1)+' %')),result.iat);
 if(result.iat!==null)tutorialTitle.append(favorabilityLabel(result.iat));
 out.replaceChildren(tutorialTitle);
 const metrics=executiveIndicators(testStore.records(),{campaign:campaign.value,stage:stage.value,weight:weight.value});
 out.append(favorabilityChart(metrics,weight.value),el('h3','Dimensiones de materia'));
 for(const domain of domains){out.append(el('h4',domain.label));const table=el('table');const h=table.insertRow();for(const t of ['Indicador','Favorabilidad','Media / 4','Participantes','Valoraciones'])h.append(el('th',t));for(const code of domain.codes){const m=metrics.find(x=>x.code===code);const r=table.insertRow();for(const v of [code+' · '+m.label,m.favorable===null?'No disponible':m.favorable.toFixed(1)+' %',m.mean?.toFixed(2)??'—',m.participants??'—',m.ratings??'—'])r.insertCell().textContent=v;markFavorability(r.cells[0],m.favorable);markFavorability(r.cells[1],m.favorable);if(m.favorable!==null)r.cells[1].append(favorabilityLabel(m.favorable));}out.append(table);}
 out.append(el('p','Ámbitos organizativos provisionales, sin índice compuesto. Participantes únicos por curso e indicador. Acción tutorial independiente de la ponderación seleccionada. Cobertura atribuida y alertas pendientes de integración.'));}
 campaign.onchange=draw;stage.onchange=draw;weight.onchange=draw;draw();
}
