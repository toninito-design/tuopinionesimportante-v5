import {campaignCode,emptyConfiguration} from '../core/configuration.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration,setConfiguration,removeConfigurations} from './workspace.js';

function element(tag,text){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 return node;
}

export function renderArchive(root,reopen,invalidate){
 const panel=element('section'),files=element('div');
 const year=element('select'),yearLabel=element('label','Curso académico ');
 year.setAttribute('aria-label','Filtrar archivos por curso académico');
 yearLabel.append(year);
 const remove=element('button','Eliminar archivos seleccionados');
 const removeYear=element('button','Eliminar este curso académico');
 const clear=element('button','Limpiar toda la plataforma');
 const status=element('p');
 status.setAttribute('role','status');
 panel.append(element('h3','Archivo local de importaciones'),
  element('p','Aquí puedes quitar archivos de resultados concretos o borrar un curso académico completo. Los datos se conservan en este perfil del navegador.'),yearLabel,files,remove,removeYear,clear,status);
 root.append(panel);
 const selected=new Set();
 function draw(){
  const {campaigns,assignments,tutors=[]}=getConfiguration();
  const byId=new Map(campaigns.map(c=>[c.id,c]));
  const previous=year.value;
  year.replaceChildren(new Option('Todos los cursos académicos',''),...[...new Set(campaigns.map(c=>c.year))].sort().reverse().map(y=>new Option(y,y)));
  year.value=[...year.options].some(option=>option.value===previous)?previous:'';
  const entries=testStore.history();
  const visible=entries.filter(entry=>!year.value||byId.get(entry.campaign)?.year===year.value);
  files.replaceChildren();
  if(!visible.length)files.append(element('p','No hay archivos de resultados guardados.'));
  for(const entry of visible){
   const line=element('div'), label=element('label'),check=element('input');
   check.type='checkbox';
   check.checked=selected.has(entry.id);
   check.onchange=()=>{
    if(check.checked)selected.add(entry.id);
    else selected.delete(entry.id);
    remove.disabled=!selected.size;
   };
   label.append(check,document.createTextNode(' '+[entry.name??entry.id,campaignCode(entry.campaign),entry.source?.course,entry.status==='annulled'?'Anulado':entry.records+' registros'].filter(Boolean).join(' · ')));
   line.append(label);
   const detail=element('details');
   detail.append(element('summary','Trazabilidad del lote'),element('pre',JSON.stringify({source:entry.source,review:entry.review,assignments:entry.assignments,annulledAt:entry.annulledAt},null,2)));
   line.append(detail);
   if(entry.status==='active'){
    const undo=element('button','Anular lote');
    undo.onclick=()=>{
     if(!window.confirm('¿Anular este lote y sus etiquetas asociadas?'))return;
     testStore.annul(entry.id);
     invalidate();
     draw();
    };
    line.append(undo);
   }
   files.append(line);
  }
  remove.disabled=!selected.size;
  removeYear.disabled=!year.value;
  clear.disabled=!campaigns.length&&!entries.length&&!assignments.length&&!tutors.length&&!testStore.roster().length&&!testStore.voiceRecords().length;
 }
 year.onchange=()=>{selected.clear();status.textContent='';draw();};
 remove.onclick=()=>{
  const count=selected.size;
  if(!count||!window.confirm('¿Eliminar definitivamente '+count+' archivos de resultados y sus aportaciones asociadas?'))return;
  testStore.removeBatches(selected);
  selected.clear();
  invalidate();
  draw();
  status.textContent=count===1?'Archivo eliminado.':'Archivos eliminados.';
 };
 removeYear.onclick=()=>{
  const chosen=year.value;
  if(!chosen||!window.confirm('¿Eliminar definitivamente el curso '+chosen+' con todas sus convocatorias, resultados, censos, profesorado y tutorías?'))return;
  const ids=getConfiguration().campaigns.filter(c=>c.year===chosen).map(c=>c.id);
  testStore.removeCampaigns(ids);
  removeConfigurations(ids);
  reopen();
 };
 clear.onclick=()=>{
  if(!window.confirm('¿Limpiar toda la plataforma? Se borrarán todas las convocatorias, importaciones, censos, asignaciones y aportaciones guardadas en este navegador.'))return;
  testStore.clear();
  setConfiguration(emptyConfiguration());
  reopen();
 };
 draw();
 return draw;
}
