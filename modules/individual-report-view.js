import {markFavorability} from './favorability-scale.js';
import {d,question} from '../core/dictionary.js';
import indicators from '../config/indicadores.js';
import {chartBar,percent,score} from './executive-report-view.js';

const byCode=new Map(indicators.map(item=>[item.Código,item]));

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

export function renderIndividualReport(body,course){
 const section=el('section'),grid=el('div');
 section.className='executive-report individual-report';
 grid.className='executive-report-grid';
 section.append(el('h4','Resultados por indicador'),
  el('p','La barra morada muestra la proporción de respuestas Bastante o Mucho. La verde muestra la media sobre 4.'));
 const mappings=d.mappings.filter(item=>item.Curso===course);
 for(const [code,status,favorability,mean,participants,coverage] of body){
  const suffix=code.slice(code.lastIndexOf('_')+1);
  const indicator=byCode.get(suffix);
  const prompts=[...new Set(mappings.filter(item=>item['Código destino']===code)
   .map(item=>question(course,item['Código Forms'])?.es).filter(Boolean))];
  const card=el('article');
  card.className='executive-report-card';
  card.append(markFavorability(el('h5',indicator?code+' · '+indicator.Dimensión:code),favorability));
  for(const prompt of prompts.length?prompts:[indicator?.Pregunta].filter(Boolean))card.append(el('p',prompt));
  if(favorability===null||mean===null){
   card.append(el('p',status));
  }else{
   card.append(chartBar('Favorabilidad',favorability,100,percent(favorability),'favorability'),
    chartBar('Media',mean,4,score(mean),'mean'),
    el('p',participants+' participantes · '+(coverage===null?'Cobertura no confirmada':'Cobertura atribuida '+percent(coverage))));
  }
  grid.append(card);
 }
 section.append(grid);
 return section;
}
