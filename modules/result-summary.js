import {distributionFavorability,favorabilityBand,favorabilityLabel,markFavorability} from './favorability-scale.js';

const percent=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1});
const mean=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2,minimumFractionDigits:2});

export function resultSummary(title,distributions,unit){
 const available=distributions.filter(result=>result?.ratings);
 const count=available.length;
 const favorable=count?available.reduce((total,result)=>total+distributionFavorability(result),0)/count:null;
 const score=count?available.reduce((total,result)=>
  total+result.counts.reduce((sum,n,i)=>sum+n*(i+1),0)/result.ratings,0)/count:null;
 return {title,favorable,
  scoreText:count?percent.format(favorable)+' % favorable':'Sin resultado disponible',
  detail:(count?'Media '+mean.format(score)+' / 4 · ':'')+count+' de '+distributions.length+' '+unit+' con resultado'};
}

export function renderResultSummaries(summaries,note){
 const section=document.createElement('section'),grid=document.createElement('div'),caption=document.createElement('p');
 section.setAttribute('aria-label','Resumen de resultados');
 grid.className='subject-results-grid';
 caption.textContent=note;
 for(const summary of summaries){
  const card=document.createElement('article'),title=document.createElement('h4'),score=document.createElement('strong'),detail=document.createElement('p');
  card.className='executive-report-card';
  title.textContent=summary.title;
  score.textContent=summary.scoreText;
  detail.textContent=summary.detail;
  card.append(markFavorability(title,summary.favorable),markFavorability(score,summary.favorable));
  if(summary.favorable!==null)card.append(favorabilityLabel(summary.favorable));
  card.append(detail);
  grid.append(card);
 }
 section.append(grid,caption);
 return section;
}

export function writeResultSummaries(line,summaries,note){
 for(const summary of summaries){
  const band=favorabilityBand(summary.favorable);
  line(summary.title,{bold:true,color:band.pdf});
  line(summary.scoreText+(summary.favorable===null?'':' · '+band.label),{color:band.pdf});
  line(summary.detail,{after:4});
 }
 line(note,{after:8});
}
