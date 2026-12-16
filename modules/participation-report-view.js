import {summarizeParticipation} from '../core/analysis-demo.js';
import {stages,stageMatches} from '../core/executive-indicators.js';
import {formatCourse} from './subject-overview-chart.js';
import {participationCard} from './participation-results-view.js';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}
function section(title,cards){
 const result=el('section'),grid=el('div');
 grid.className='participation-grid';
 grid.append(...cards);
 result.append(el('h4',title),grid);
 return result;
}

export function renderParticipationReport(body,stage){
 const metrics=body.map(([course,group,expected,responded,valid,rate,review])=>({
  course,group,expected,responded,valid,rate,review:review==='Envíos superiores al censo'
 }));
 const root=el('div'),summary=el('section');
 root.className='participation-report';
 summary.append(el('h4','Participación total'));
 if(!metrics.length){
  summary.append(el('p','No hay grupos con envíos registrados o censo en esta selección.'));
  root.append(summary);
  return root;
 }
 const totals=summarizeParticipation(metrics);
 summary.append(participationCard(stage==='Todas'?'Centro':stage,metrics,metrics.length),
  el('p',totals.included+' de '+metrics.length+' grupos registrados con un porcentaje calculable. El porcentaje total divide la suma de envíos identificables entre la suma de convocados de esos grupos.'));
 if(totals.included<metrics.length){
  const review=metrics.filter(item=>item.review).length;
  summary.append(el('p','Se requiere un censo válido y al menos 10 envíos identificables por grupo.'+
   (review?' Revisa '+review+(review===1?' grupo con más envíos que convocados.':' grupos con más envíos que convocados.') : '')));
 }
 root.append(summary);
 if(stage==='Todas'){
  const byStage=stages.slice(1).map(label=>({label,rows:metrics.filter(row=>stageMatches(row.course,label))}));
  root.append(section('Por etapa',byStage.filter(item=>item.rows.length).map(({label,rows})=>participationCard(label,rows,rows.length))));
 }
 const byCourse=new Map();
 for(const entry of metrics){
  if(!byCourse.has(entry.course))byCourse.set(entry.course,[]);
  byCourse.get(entry.course).push(entry);
 }
 root.append(section('Por curso',[...byCourse].map(([course,rows])=>participationCard(formatCourse(course),rows,rows.length))),
  section('Por grupo',metrics.map(row=>participationCard(formatCourse(row.course)+' · '+row.group,[row],1))));
 return root;
}
