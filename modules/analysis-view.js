import {markFavorability,favorabilityLabel,favorabilityBand} from './favorability-scale.js';
import {campaignCode} from '../core/configuration.js';
import {userMessage} from './user-message.js';
import {getConfiguration} from './configuration-view.js';
import {groupIdentities} from '../core/configuration.js';
import {d} from '../core/dictionary.js';
import {testStore} from '../core/test-store.js';
import {participation,heatmap} from '../core/analysis-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
const displayFavorability=metric=>metric?metric.suppressed?'Protegido':metric.favorable.toFixed(1)+' %':'Sin datos';

function renderDimensionChart(out,courses){
 const panel=el('section'),heading=el('h3','Favorabilidad por dimensión');
 heading.id='dimension-chart-title';
 panel.className='favorability-chart dimension-chart';
 panel.setAttribute('aria-labelledby',heading.id);
 const label=el('label','Dimensión '),select=el('select'),chart=el('div');
 const dimensions=courses[0].dimensions;
 const defaultDimension=dimensions.find(({code})=>courses.some(({metricsByGroup})=>
  [...metricsByGroup.values()].some(metrics=>metrics.get(code)?.suppressed===false)));
 for(const {code,label:name} of dimensions)select.append(new Option(name,code));
 select.value=defaultDimension?.code??dimensions[0].code;
 label.append(select);
 const axis=el('div');
 axis.className='favorability-axis';
 axis.setAttribute('aria-hidden','true');
 for(const tick of [0,25,50,75,100])axis.append(el('span',tick+' %'));
 panel.append(heading,label,axis,chart);
 const draw=()=>{
  chart.replaceChildren();
  for(const {course,groups,metricsByGroup} of courses){
   const list=el('ul');
   list.setAttribute('aria-label',course);
   for(const group of groups){
    const row=el('li'),metric=metricsByGroup.get(group)?.get(select.value),value=displayFavorability(metric);
    row.append(el('span','Grupo '+group));
    if(metric&&!metric.suppressed){
     const bar=el('meter');
     bar.max=100;
     bar.value=metric.favorable;
     bar.setAttribute('aria-label',course+' · Grupo '+group);
     bar.setAttribute('aria-valuetext',value);
     const score=markFavorability(el('span',value),metric.favorable);
     score.append(favorabilityLabel(metric.favorable));
     row.append(markFavorability(bar,metric.favorable),score);
    }else{
     const status=el('span',value);
     status.className='dimension-unavailable';
     markFavorability(status,null);
     row.append(status);
    }
    list.append(row);
   }
   chart.append(el('h4',course),list);
  }
 };
 select.onchange=draw;
 draw();
 out.append(panel);
}

function groupByCourse(data){
 const byCourse=new Map();
 for(const entry of data){
  if(!byCourse.has(entry.course))byCourse.set(entry.course,new Map());
  byCourse.get(entry.course).set(entry.group,entry.dimensions);
 }
 return Object.keys(d.courses).filter(code=>byCourse.has(code)).map(course=>{
  const results=byCourse.get(course);
  const groups=[...new Set([...groupIdentities(course).map(g=>g.GRUPO_REF),...results.keys()])].sort();
  const dimensions=[...results.values()][0];
  const metricsByGroup=new Map([...results].map(([group,metrics])=>[group,new Map(metrics.map(m=>[m.code,m]))]));
  return {course,groups,dimensions,metricsByGroup};
 });
}

function renderHeatmap(out,data){
 if(!data.length){
  out.append(el('p','Importa y conserva un lote de esta convocatoria para ver el mapa de calor.'));
  return;
 }
 const courses=groupByCourse(data);
 const table=el('table');
 table.className='heatmap-table';
 table.setAttribute('aria-label','Mapa de calor por indicador, curso y grupo');
 const head=table.createTHead(),courseHeader=head.insertRow(),groupHeader=head.insertRow();
 const label=el('th','Indicador');
 label.scope='col';
 label.rowSpan=2;
 courseHeader.append(label);
 for(const {course,groups} of courses){
  const cell=el('th',course);
  cell.scope='colgroup';
  cell.classList.add('heatmap-course-start');
  cell.colSpan=groups.length;
  courseHeader.append(cell);
  for(const group of groups){
   const header=el('th',group);
   header.scope='col';
   if(group===groups[0])header.classList.add('heatmap-course-start');
   groupHeader.append(header);
  }
 }
 const body=table.createTBody();
 for(const {code,label} of courses[0].dimensions){
  const row=body.insertRow(),name=el('th',code+' · '+label);
  name.scope='row';
  row.append(name);
  for(const {groups,metricsByGroup} of courses)for(const group of groups){
   const metric=metricsByGroup.get(group)?.get(code);
   const cell=row.insertCell();
   cell.textContent=displayFavorability(metric);
   cell.className=!metric||metric.suppressed?'heatmap-missing':
    'heatmap-'+favorabilityBand(metric.favorable).key;
   if(group===groups[0])cell.classList.add('heatmap-course-start');
  }
 }
 const wrap=el('div'),legend=el('p');
 wrap.className='analysis-table-scroll';
 wrap.append(table);
 legend.className='heatmap-legend';
 for(const [style,text] of [['high','≥75 % · Fortaleza'],['middle','60 % a <75 % · Mejora'],['low','<60 % · Prioridad'],['missing','Sin datos o protegido']]){
  const item=el('span',text);
  item.className='heatmap-'+style;
  legend.append(item);
 }
 out.append(legend,wrap);
}

function renderGroupComparison(out,data){
 if(!data.length){
  out.append(el('p','Importa y conserva un lote de esta convocatoria para ver los resultados.'));
  return;
 }
 out.append(el('p','Consulta el mismo indicador lado a lado. «Sin datos» indica que el grupo no tiene registros y «Protegido» que el indicador no alcanza la muestra mínima.'));
 const legend=el('div'),terms=el('dl');
 legend.className='analysis-legend';
 for(const [name,meaning] of [
  ['Favorabilidad','Porcentaje de valoraciones válidas de 3 o 4.'],
  ['Media / 4','Promedio de las valoraciones válidas, en una escala de 1 a 4.'],
  ['Participantes','Personas distintas con al menos una valoración válida para esa dimensión en ese grupo.']
 ]){
  terms.append(el('dt',name),el('dd',meaning));
 }
 legend.append(el('h4','Cómo leer la tabla'),terms);
 out.append(legend);
 const courses=groupByCourse(data);
 renderDimensionChart(out,courses);
 for(const {course,groups,dimensions,metricsByGroup} of courses){
  const table=el('table');
  table.className='group-comparison';
  table.setAttribute('aria-label',course);
  const head=table.createTHead(),heading=head.insertRow(),metricsHeader=head.insertRow();
  const dimension=el('th','Dimensión');
  dimension.rowSpan=2;
  dimension.scope='col';
  heading.append(dimension);
  for(const group of groups){
   const groupHeader=el('th','Grupo '+group);
   groupHeader.scope='colgroup';
   groupHeader.colSpan=3;
   heading.append(groupHeader);
   for(const name of ['Favorabilidad','Media / 4','Participantes']){
    const cell=el('th',name);
    cell.scope='col';
    metricsHeader.append(cell);
   }
  }
  const body=table.createTBody();
  for(const dimension of dimensions){
   const row=body.insertRow(),label=el('th',dimension.label);
   label.scope='row';
   row.append(label);
   for(const group of groups){
    const metric=metricsByGroup.get(group)?.get(dimension.code);
    const score=metric?.suppressed?null:metric?.favorable;
    const favorable=markFavorability(row.insertCell(),score);
    favorable.textContent=displayFavorability(metric);
    if(Number.isFinite(score))favorable.append(favorabilityLabel(score));
    for(const value of [metric?.mean?.toFixed(2)??'—',metric?.n??'—']){
     row.insertCell().textContent=value;
    }
   }
  }
  const wrap=el('div');
  wrap.className='analysis-table-scroll';
  wrap.append(table);
  out.append(el('h3',course),wrap);
 }
}

export function renderAnalysis(root,section){
 root.append(el('p',section==='Participación'?'Introduce el número de personas convocadas de cada curso y grupo. Consulta los gráficos en Análisis → Resultados de participación.':'Resultados de los archivos importados en este navegador.'));
 const campaign=el('select');for(const v of [...new Set(getConfiguration().campaigns.map(x=>x.id))])campaign.append(new Option(campaignCode(v),v));const out=el('div');root.append(campaign,out);if(section==='Participación'){const course=el('select'),group=el('select'),expected=el('input'),save=el('button','Guardar censo'),msg=el('p');for(const c of Object.keys(d.courses))course.append(el('option',c));const groups=()=>group.replaceChildren(...[...new Set(groupIdentities(course.value).map(g=>g.GRUPO_REF))].map(g=>el('option',g)));course.onchange=groups;groups();expected.type='number';expected.min='1';expected.max='1000';expected.placeholder='Convocados';save.onclick=()=>{try{testStore.setCensus({campaign:campaign.value,course:course.value,group:group.value,expected:Number(expected.value)});msg.textContent='Censo guardado';draw();}catch(e){msg.textContent=userMessage(e);}};root.insertBefore(course,out);root.insertBefore(group,out);root.insertBefore(expected,out);root.insertBefore(save,out);root.insertBefore(msg,out);}
 function draw(){out.replaceChildren();if(!campaign.value){out.append(el('p','Importa primero un lote.'));return;}const rows=testStore.records();if(section==='Resultados y dimensiones'){renderGroupComparison(out,heatmap(rows,campaign.value));return;}if(section==='Mapas de calor'){renderHeatmap(out,heatmap(rows,campaign.value));return;}const t=el('table');const header=t.insertRow();const add=(r,v,tag='td')=>{const c=el(tag,v);r.append(c);return c;};
 for(const h of ['Curso','Grupo','Convocados','Envíos identificables','Con evidencia válida','Participación identificable','Revisión'])add(header,h,'th');
 for(const m of participation(rows,testStore.roster(),campaign.value,testStore.submissions())){const r=t.insertRow();for(const v of [m.course,m.group,m.expected??'—',m.responded??'Protegido',m.valid??'Protegido',m.rate===null?'No disponible':m.rate.toFixed(1)+' %',m.review?'Envíos superiores al censo':'—'])add(r,v);}

 const wrap=el('div');
 wrap.className='analysis-table-scroll';
 wrap.append(t);
 out.append(wrap);

 }
 campaign.onchange=draw;draw();
}
