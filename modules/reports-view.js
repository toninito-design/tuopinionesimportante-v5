import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {renderIndividualReport} from './individual-report-view.js';
import {renderParticipationReport} from './participation-report-view.js';
import {renderExecutiveReport} from './executive-report-view.js';
import {campaignCode} from '../core/configuration.js';
import {userMessage} from './user-message.js';
import {testStore} from '../core/test-store.js';
import {reportDemo,reportCSV,reportContextRows} from '../core/reports-demo.js';
import {stages,weights} from '../core/executive-indicators.js';
import {individualTestContexts} from '../core/individual-panel.js';
import {getConfiguration,teacherName} from './configuration-view.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function renderReports(root){
 root.append(el('p','Informes del archivo local. CSV compatible con Excel; PDF mediante impresión del navegador.'));
 const previousLabel=el('label','Convocatoria anterior '),previous=el('select');previousLabel.append(previous);const rows=testStore.records();const type=el('select'),campaign=el('select'),stage=el('select'),out=el('div');
 for(const [v,t] of [['executive','Ejecutivo'],['tutorial','Acción tutorial'],['participation','Participación'],['trends','Tendencias'],['individual','Individual por materia']]){const o=el('option',t);o.value=v;type.append(o);}
 for(const v of [...new Set(getConfiguration().campaigns.map(r=>r.id))]){campaign.append(new Option(campaignCode(v),v));previous.append(new Option(campaignCode(v),v));}for(const v of stages)stage.append(el('option',v));
 const weight=el('select');for(const [v,t] of Object.entries(weights)){const o=el('option',t);o.value=v;weight.append(o);}const weightLabel=el('label','Ponderación de materia ');weightLabel.append(weight);
 const assignment=el('select'),assignmentLabel=el('label','Asignación docente ');
 assignmentLabel.append(assignment);
 const contexts=individualTestContexts(rows);
 function refreshAssignments(){
  assignment.replaceChildren();
  contexts.forEach((f,i)=>{
   if(f.campaign!==campaign.value)return;
   const option=el('option',[teacherName(f.teacher),f.course,f.group,f.subjectCode,f.level].filter(Boolean).join(' · '));
   option.value=String(i);
   assignment.append(option);
  });
 }
 const csv=el('button','Exportar CSV'),print=el('button','Imprimir / guardar PDF'),backup=el('button','Exportar configuración');
 root.append(type,campaign,previousLabel,stage,weightLabel,assignmentLabel,csv,print,backup,out);
 let report=null;
 function draw(){assignmentLabel.hidden=type.value!=='individual';stage.hidden=type.value==='individual';previousLabel.hidden=type.value!=='trends';weightLabel.hidden=!['executive','trends'].includes(type.value);report=null;out.replaceChildren();try{report=reportDemo({type:type.value,tutorialDetail:true,campaign:campaign.value,stage:stage.value,rows,roster:testStore.roster(),submissions:testStore.submissions(),previous:previous.value,weight:weight.value,selection:assignment.value?contexts[Number(assignment.value)]:null,answerStates:testStore.answerStates()});if(report.context)report.context.teacher=teacherName(report.context.teacher);if(testStore.list().some(batch=>batch.source?.localForms&&(batch.campaign===report.campaign||batch.campaign===report.previous)))report.notice='Datos procesados localmente. Informe descriptivo, sin calificación oficial EvCoGSE.';report.campaign=campaignCode(report.campaign);if(report.previous)report.previous=campaignCode(report.previous);out.append(el('h3',type.selectedOptions[0].textContent),el('p',[report.campaign,report.stage].filter(Boolean).join(' · ')),el('p',report.notice));for(const [label,value] of reportContextRows(report))out.append(el('p',label+' · '+value));if(report.previous)out.append(el('p','Convocatoria anterior '+report.previous));if(report.weight)out.append(el('p','Ponderación de materia · '+weights[report.weight]));if(['executive','tutorial'].includes(report.type))out.append(renderExecutiveReport(report.body,{tutorial:report.type==='tutorial'}),el('h4','Tabla de resultados'));if(report.type==='participation')out.append(renderParticipationReport(report.body,report.stage),el('h4','Tabla de resultados'));if(report.type==='individual')out.append(renderIndividualReport(report.body,report.context.course),el('h4','Tabla de resultados'));const t=el('table');const scoreColumns=report.type==='trends'?[1,2]:[report.headers.indexOf('Favorabilidad %')];
 for(const [index,row] of [report.headers,...report.body].entries()){
  const tr=t.insertRow();
  for(const [column,v] of row.entries()){
   const cell=tr.insertCell();
   cell.textContent=v===null?'—':typeof v==='number'?Number(v.toFixed(2)):v;
   if(index&&scoreColumns.includes(column)){
    markFavorability(cell,v);
    if(Number.isFinite(v))cell.append(favorabilityLabel(v));
   }
  }
 }out.append(t);}catch(e){out.append(el('p',userMessage(e)));}csv.disabled=print.disabled=!report;}
 csv.onclick=()=>{if(report)download('V5-LOCAL-'+report.type+'.csv',reportCSV(report),'text/csv;charset=utf-8');};
 print.onclick=()=>{if(report)window.print();};
 backup.onclick=()=>download('V5-config.json',JSON.stringify({version:1,mode:'TEST',configuration:getConfiguration()},null,2),'application/json');
 type.onchange=previous.onchange=stage.onchange=weight.onchange=assignment.onchange=draw;campaign.onchange=()=>{refreshAssignments();draw();};refreshAssignments();draw();
 root.append(el('p','La copia incluye únicamente configuración local. No incluye respuestas, restauración ni copias de seguridad de producción.'));
}
