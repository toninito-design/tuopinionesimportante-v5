import {markFavorability,favorabilityLabel,distributionFavorability} from './favorability-scale.js';
const answers=['Nada','Poco','Bastante','Mucho'];
function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
const formatPercent=new Intl.NumberFormat('es-ES',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
export const formatCourse=course=>course.replace(/^(\d+)(P|ESO|BAC)$/,(_,year,stage)=>
 year+'.º '+({P:'Primaria',ESO:'ESO',BAC:'Bachillerato'}[stage]));

export function distributionSummary(result){
 const share=count=>formatPercent.format(count/result.ratings);
 const favorable=share(result.counts[2]+result.counts[3]);
 const breakdown=result.counts.map((count,i)=>answers[i]+' '+share(count)).join(' · ');
 return favorable+' favorable · '+result.participants+' participantes · '+breakdown;
}

export function distributionCell(cell,result,hasData){
 if(!result){
  markFavorability(cell,null);
  cell.textContent=hasData?'Evidencia insuficiente':'Sin datos';
  return;
 }
 const bar=el('div'),detail=el('small');
 bar.className='subject-stack';
 const percentages=result.counts.map(count=>count/result.ratings);
 const breakdown=percentages.map((share,index)=>answers[index]+': '+formatPercent.format(share)).join(' · ');
 bar.setAttribute('role','img');
 bar.setAttribute('aria-label',breakdown);
 bar.title=breakdown;
 for(const [index,share] of percentages.entries()){
  if(!share)continue;
  const segment=el('span');
  segment.className='answer-'+index;
  segment.style.flexGrow=String(share);
  bar.append(segment);
 }
 detail.replaceChildren(...percentages.map((share,index)=>{
  const key=el('span',formatPercent.format(share));
  key.className='answer-'+index;
  key.title=answers[index];
  return key;
 }));
 detail.className='subject-stack-values';
 const favorable=formatPercent.format(percentages[2]+percentages[3]);
 const score=distributionFavorability(result);
 cell.append(markFavorability(el('strong',favorable+' favorable'),score),favorabilityLabel(score),bar,detail,el('small',result.participants+' participantes'));
}

export function overviewLegend(){
 const legend=el('div'),key=el('ul');
 legend.className='analysis-legend subject-overview';
 for(const [index,answer] of answers.entries()){
  const entry=el('li',answer);
  entry.className='answer-'+index;
  key.append(entry);
 }
 legend.append(el('p','Cada barra reparte las respuestas en cuatro categorías. La favorabilidad suma Bastante y Mucho. Se necesitan al menos 10 participantes distintos en cada resultado.'),key);
 return legend;
}

