import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {question} from '../core/dictionary.js';
import indicators from '../config/indicadores.js';

const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
const averageScore=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const questions=new Map(indicators.map(item=>[item.Código,item.Pregunta]));
export const percent=value=>number.format(value)+' %';
export const score=value=>averageScore.format(value)+' / 4';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
function available(row){return Number.isFinite(row.favorability)&&Number.isFinite(row.mean);}
function averages(rows){
 const valid=rows.filter(available);
 if(!valid.length)return null;
 return {
  favorability:valid.reduce((sum,row)=>sum+row.favorability,0)/valid.length,
  mean:valid.reduce((sum,row)=>sum+row.mean,0)/valid.length,
  count:valid.length
 };
}
function signedPoints(delta){
 const rounded=Math.round(delta*10)/10;
 if(rounded===0)return 'en la media del informe';
 return number.format(Math.abs(rounded))+' pp por '+(rounded>0?'encima':'debajo')+' de la media del informe';
}
export function chartBar(label,value,max,formatted,color){
 const line=el('div'),title=el('span',label),meter=el('meter'),detail=el('strong',formatted);
 line.className='executive-report-bar '+color;
 if(color==='favorability'){
  markFavorability(meter,value);
  markFavorability(detail,value);
  detail.append(favorabilityLabel(value));
 }
 meter.max=max;
 meter.value=value;
 meter.setAttribute('aria-label',label);
 meter.setAttribute('aria-valuetext',formatted);
 line.append(title,meter,detail);
 return line;
}

const tutorialFollowUp={
 TU01:'Revisar con el grupo qué actividades de orientación, valores y técnicas de estudio reconoce haber realizado.',
 TU02:'Identificar qué actividades han resultado útiles para el alumnado y cuáles conviene ajustar.',
 TU03:'Revisar cómo puede pedir ayuda el alumnado y si dispone de espacios para ser escuchado.',
 TU04:'Contrastar con el grupo qué dinámicas de tutoría ayudan a la convivencia.'
};

export function renderExecutiveReport(body,{tutorial=false}={}){
 const rows=body.map(([domain,code,label,favorability,mean,participants,ratings])=>({domain,code,label,favorability,mean,participants,ratings}));
 const root=el('div'),summary=el('section');
 root.className='executive-report';
 summary.append(el('h4','Lectura global'));
 const overview=tutorial?rows.filter(row=>row.code!=='TU05'):rows;
 const total=averages(overview);
 if(!total){
  summary.append(el('p','Evidencia insuficiente para calcular una lectura global con esta selección.'));
  root.append(summary);
  if(!tutorial)return root;
 }else{
  const cards=el('div');
  cards.className='executive-report-summary';
  for(const [label,value] of [
   ['Favorabilidad global',percent(total.favorability)],
   ['Media global',score(total.mean)],
   [tutorial?'Preguntas de tutoría con datos':'Dimensiones con datos',total.count+' de '+overview.length]
  ]){
   const card=el('div');
   if(label==='Favorabilidad global'){
    markFavorability(card,total.favorability);
    card.append(favorabilityLabel(total.favorability));
   }
   card.append(el('p',label),el('strong',value));
   cards.append(card);
  }
  summary.append(cards,el('p',tutorial?'El resultado global promedia por igual las preguntas TU01 a TU04 con muestra suficiente. TU05 describe los canales de ayuda del centro.':'El resultado global promedia las dimensiones disponibles, con el mismo peso para cada una. Las dimensiones sin muestra suficiente quedan fuera. Es una síntesis descriptiva de esta selección.'));
  if(total.count>1){
   const valid=overview.filter(available).sort((a,b)=>b.favorability-a.favorability);
   const top=valid[0],bottom=valid.at(-1);
   summary.append(el('p',top.favorability===bottom.favorability
    ?(tutorial?'Las preguntas de tutoría disponibles':'Las dimensiones disponibles')+' comparten la misma favorabilidad ('+percent(top.favorability)+').'
    :'Mayor favorabilidad observada: '+top.label+' ('+percent(top.favorability)+'). Menor: '+bottom.label+' ('+percent(bottom.favorability)+').'));
   if(tutorial&&top.favorability!==bottom.favorability)summary.append(el('p','La distancia entre ambos resultados es de '+number.format(top.favorability-bottom.favorability)+' pp. '+tutorialFollowUp[bottom.code]));
  }
  root.append(summary);
 }
 const groups=new Map();
 for(const row of rows){
  if(!groups.has(row.domain))groups.set(row.domain,[]);
  groups.get(row.domain).push(row);
 }
 const analysis=el('div');
 analysis.append(el('h4',tutorial?'Análisis por pregunta':'Análisis por dimensión'),el('p','La barra de color representa respuestas Bastante o Mucho (0–100 %). La verde representa la media (0–4). pp significa puntos porcentuales.'));
 for(const [domain,items] of groups){
  const section=el('section'),stats=averages(items),grid=el('div');
  grid.className='executive-report-grid';
  section.append(markFavorability(el('h5',domain),stats?.favorability));
  if(!tutorial)section.append(el('p',stats
   ?'Promedio del ámbito: '+percent(stats.favorability)+' favorable · '+score(stats.mean)+' · '+stats.count+' de '+items.length+' dimensiones con datos.'
   :'Evidencia insuficiente en las dimensiones del ámbito.'));
  for(const item of items){
   const card=el('article');
   card.className='executive-report-card';
   card.append(markFavorability(el('h6',item.code+' · '+item.label),item.favorability),el('p',tutorial?question('2ESO',item.code)?.es:questions.get(item.code)));
   if(available(item)){
    card.append(chartBar('Favorabilidad',item.favorability,100,percent(item.favorability),'favorability'),
     chartBar('Media',item.mean,4,score(item.mean),'mean'),
     el('p',item.participants+' participantes'+(tutorial?'.':' · '+item.ratings+' valoraciones.')));
    if(item.code==='TU05')card.append(el('p','Este resultado indica si el alumnado sabe a quién acudir cuando tiene un problema en el centro.'));
    else if(total)card.append(el('p','Favorabilidad '+signedPoints(item.favorability-total.favorability)+'.'));
   }else card.append(el('p','Evidencia insuficiente. No se calcula la comparativa.'));
   grid.append(card);
  }
  section.append(grid);
  analysis.append(section);
 }
 root.append(analysis);
 return root;
}
