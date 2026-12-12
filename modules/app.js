import {renderTutorials} from './tutorials-view.js';
import {queueActionPlan,renderActionAgreements} from './action-agreements-view.js';
import {renderTutorialProfile} from './tutorial-profile-view.js';
import {renderEvcogseProfile} from './evcogse-profile-view.js';
import {renderGlobalResults} from './global-results-view.js';
import {renderParticipationResults} from './participation-results-view.js';
import {startArchive} from './archive-status.js';
import {renderStaffResults} from './staff-results-view.js';
import {renderSubjectResults} from './subject-results-view.js';
import {renderReports} from './reports-view.js';
import {renderTrends} from './trends-view.js';
import {renderVoice} from './voice-view.js';
import {renderAnalysis} from './analysis-view.js';
import {renderExecutive} from './executive-view.js';
import {renderConfiguration} from './configuration-view.js';
import {renderImports} from './import-view.js';
import {renderIndividual} from './individual-view.js';
import {renderEvidence} from './evidence-view.js';
import {d} from '../core/dictionary.js';
const groups=[
 ['Datos y configuración',['Diccionario V5','Convocatorias e incidencias','Centro de importaciones','Profesorado','Participación']],
 ['Análisis',['Dashboard ejecutivo','Resultados de participación','Resultados y dimensiones','Resultados por materia','Resultado profesorado','Resultado tutoría','Mapas de calor','Resultados globales','La voz del alumnado','Metas y tendencias']],
 ['Seguimiento pedagógico',['Evaluación individual y comparativas','Evaluación competencial GSE','Acción tutorial','Planes de acción']],
 ['Exportación',['Informes y copias']],
 ['Documentación',['Tutoriales']]
];
const openActionPlan=origin=>{queueActionPlan(origin);navButtons.get('Planes de acción').click();};
const content=document.querySelector('#content');function show(name){content.replaceChildren();const h=document.createElement('h2');h.id='module-title';h.textContent=name;content.append(h);if(['Profesorado','Convocatorias e incidencias'].includes(name)){renderConfiguration(content,name);return;}if(['Participación','Resultados y dimensiones','Mapas de calor'].includes(name)){renderAnalysis(content,name);return;}if(name==='Resultados de participación'){renderParticipationResults(content);return;}if(name==='Resultados globales'){renderGlobalResults(content);return;}if(name==='Resultados por materia'){renderSubjectResults(content);return;}if(['Resultado profesorado','Resultado tutoría'].includes(name)){renderStaffResults(content,name==='Resultado tutoría');return;}if(name==='La voz del alumnado'){renderVoice(content);return;}if(name==='Metas y tendencias'){renderTrends(content);return;}if(name==='Tutoriales'){renderTutorials(content);return;}if(name==='Informes y copias'){renderReports(content);return;}if(name==='Dashboard ejecutivo'){renderExecutive(content);return;}if(name==='Centro de importaciones'){renderImports(content,()=>navButtons.get('Convocatorias e incidencias').click());return;}if(name==='Evaluación individual y comparativas'){renderIndividual(content);return;}if(name==='Evaluación competencial GSE'){renderEvcogseProfile(content,openActionPlan);return;}if(name==='Acción tutorial'){renderTutorialProfile(content,openActionPlan);return;}if(name==='Planes de acción'){renderActionAgreements(content,panel=>renderEvidence(panel,name));return;}if(name!=='Diccionario V5'){const p=document.createElement('p');p.textContent='Módulo previsto. Pendiente de implementación y validación en su fase correspondiente.';content.append(p);return;}const p=document.createElement('p');p.textContent=`${Object.values(d.courses).flat().length} preguntas · ${d.mappings.length} correspondencias`;content.append(p);const table=document.createElement('table');for(const [c,qs] of Object.entries(d.courses)){const tr=table.insertRow();tr.insertCell().textContent=c;tr.insertCell().textContent=qs.length+' preguntas';}content.append(table);}
const sidebar=document.querySelector('#app-sidebar');
const sidebarToggle=document.querySelector('#sidebar-toggle');
sidebarToggle.onclick=()=>{
 sidebar.hidden=!sidebar.hidden;
 document.body.classList.toggle('sidebar-hidden',sidebar.hidden);
 sidebarToggle.setAttribute('aria-expanded',String(!sidebar.hidden));
 sidebarToggle.textContent=sidebar.hidden?'Mostrar menú':'Ocultar menú';
};
const nav=document.querySelector('#nav');
const navButtons=new Map();
const storageReady=await startArchive(document.querySelector('#archive-status'));
for(const [title,modules] of storageReady?groups:[]){
 const group=document.createElement('div');
 group.className='nav-group';
 const text=document.createElement('p');
 text.className='nav-label';
 text.textContent=title;
 group.append(text);
 for(const name of modules){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{
   nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
   button.setAttribute('aria-current','page');
   show(name);
  };
  navButtons.set(name,button);
  group.append(button);
 }
 nav.append(group);
}
navButtons.get('Centro de importaciones')?.click();
