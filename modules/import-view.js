import {collectFormsComments} from '../core/forms-comments.js';
import {campaignCode} from '../core/configuration.js';
import {userMessage} from './user-message.js';
import {prepareLocalForms} from '../core/forms-local.js';
import {createReview} from '../core/import-review.js';
import {readXlsx} from '../core/xlsx-reader.js';
import {detectHeaders,detectCSV} from '../core/import-inspection.js';
import {testStore} from '../core/test-store.js';
import {getConfiguration} from './configuration-view.js';
import {parseCSV,stageImport} from '../core/import-staging.js';
import {d} from '../core/dictionary.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
function labeled(title,control){
 const label=el('label',title);
 label.append(control);
 return label;
}

export function renderImports(root,openCampaigns){
 root.append(el('p','Carga un Excel de Forms con códigos V5. Los archivos se procesan en esta pestaña y los lotes se pierden al recargar.'));
 const config=getConfiguration();
 const campaign=el('select');
 for(const c of config.campaigns)campaign.append(new Option(campaignCode(c.id),c.id));
 if(!campaign.options.length)campaign.append(new Option('Sin convocatorias',''));
 const course=el('select');
 for(const c of Object.keys(d.courses))course.append(new Option(c,c));
 const delimiter=el('select');
 for(const [value,name] of [['auto','Automático'],[';','Punto y coma'],[',','Coma'],['\t','Tabulador']]){
  delimiter.append(new Option(name,value));
 }
 const file=el('input');
 file.type='file';
 file.accept='.csv,.tsv,.xlsx';
 const sheet=el('select');
 const sheetField=labeled('Hoja del Excel',sheet);
 sheet.hidden=true;
 sheetField.hidden=true;
 const b=el('button','Prevalidar archivo'),out=el('div');
 const fields=el('div');
 fields.className='import-fields';
 fields.append(labeled('Convocatoria',campaign),labeled('Curso',course),labeled('Archivo de resultados',file),labeled('Separador CSV',delimiter),sheetField);
 const controls=el('section');
 controls.className='import-controls';
 controls.append(fields,b);
 if(!campaign.value){
  campaign.disabled=true;
  b.disabled=true;
  const setup=el('div');
  setup.className='import-setup';
  const create=el('button','Crear convocatoria');
  create.onclick=openCampaigns;
  setup.append(el('p','Crea una convocatoria para agrupar los archivos e informes.'),create);
  root.append(setup);
 }
 root.append(controls,out);
 const history=el('div'),batches=el('section'),clear=el('button','Vaciar lotes');
 const refresh=()=>{
  history.replaceChildren();
  const entries=testStore.history();
  batches.hidden=!entries.length;
  for(const x of entries){
   const line=el('div');
   line.append(el('p',[x.id,campaignCode(x.campaign),x.source?.course,x.createdAt,x.status,x.participants+' participantes',x.records+' registros',x.issues+' incidencias'].filter(Boolean).join(' · ')));
   const detail=el('details');
   detail.append(el('summary','Trazabilidad del lote'),el('pre',JSON.stringify({source:x.source,review:x.review,assignments:x.assignments,annulledAt:x.annulledAt},null,2)));
   line.append(detail);
   if(x.status==='active'){
    const undo=el('button','Anular lote');
    undo.onclick=()=>{
     if(window.confirm('¿Anular este lote y sus etiquetas asociadas?')){
      testStore.annul(x.id);
      out.replaceChildren();
      refresh();
     }
    };
    line.append(undo);
   }
   history.append(line);
  }
 };
 clear.onclick=()=>{testStore.clear();refresh();out.replaceChildren();};
 batches.append(el('h3','Lotes de sesión'),history,clear);
 root.append(batches);
 refresh();
 let workbook=null,revision=0;const invalidate=()=>{revision++;out.replaceChildren();};campaign.onchange=course.onchange=delimiter.onchange=sheet.onchange=invalidate;file.onchange=()=>{invalidate();workbook=null;sheet.hidden=true;sheetField.hidden=true;sheet.replaceChildren();out.replaceChildren();};
 b.onclick=async()=>{const token=++revision;out.replaceChildren();b.disabled=true;try{if(!file.files[0])throw Error('Seleccionar archivo');if(file.files[0].size>5000000)throw Error('Archivo demasiado grande');const selectedFile=file.files[0];const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await selectedFile.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(token!==revision)return;let data;if(/\.xlsx$/i.test(file.files[0].name)){if(!workbook){const loaded=await readXlsx(await selectedFile.arrayBuffer());if(token!==revision)return;workbook=loaded;if(!workbook.length)throw Error('Libro sin hojas');sheet.replaceChildren();for(const [i,w] of workbook.entries()){const o=el('option',w.name);o.value=String(i);sheet.append(o);}sheet.hidden=false;sheetField.hidden=false;if(workbook.length>1){out.append(el('p','Selecciona la hoja y vuelve a prevalidar.'));return;}}data=await workbook[Number(sheet.value)].rows();}else{const raw=await file.files[0].text();const parsed=delimiter.value==='auto'?detectCSV(raw,parseCSV):null;data=parsed?[parsed.headers,...parsed.rows]:parseCSV(raw,delimiter.value);}if(token!==revision)return;let [headers,...rows]=data;const localForms=Boolean(headers&&headers[0]!=='DEMO_ID');if(localForms){({headers,rows}=await prepareLocalForms(headers,rows,course.value,campaign.value));if(token!==revision)return;}if(!headers)throw Error('Archivo sin encabezados');if(!localForms&&rows.some(r=>!/^DEMO-[0-9]+$/.test(r[0])))throw Error('Solo identificadores sintéticos DEMO-n');const audit=detectHeaders(headers);out.append(el('p','Columnas V5: '+audit.codedColumns),el('p','Cursos compatibles: '+(audit.compatible.join(', ')||'Ninguno sin incidencias')),el('p','Curso sugerido: '+(audit.suggested??'Requiere confirmación')));const selected= audit.candidates.find(c=>c.course===course.value);out.append(el('p','Encabezados duplicados: '+selected.duplicates.join(', ')),el('p','Códigos desconocidos: '+selected.unknown.join(', ')),el('p','Preguntas ausentes: '+selected.missing.length));const selectedCampaign=campaign.value;const source={hash,localForms,course:course.value,sheet:/\.xlsx$/i.test(selectedFile.name)?Number(sheet.value):0};const review=createReview({course:course.value,campaign:selectedCampaign,mode:'TEST',localForms,headers,rows,assignments:config.assignments});const result=review.preview();out.append(el('p','Registros preparados: '+result.records.length),el('p','Incidencias: '+result.issues.length));const counts=new Map();for(const i of result.issues)counts.set(i.reason,(counts.get(i.reason)||0)+1);for(const [reason,n] of counts)out.append(el('p',reason+': '+n));out.append(el('p','Los resultados generales se calculan sin asignar docentes. Los informes individuales requieren una asignación.'));const detail=el('details');detail.append(el('summary','Detalle de incidencias (primeras 200)'));const status=el('p');const filter=el('select');for(const v of ['Todas',...counts.keys()])filter.append(el('option',v));detail.append(filter,status);const items=el('div');detail.append(items);const choices=new Map();function renderIssues(){items.replaceChildren();for(const [index,i] of result.issues.entries()){if(filter.value!=='Todas'&&i.reason!==filter.value)continue;const line=el('label','Fila '+i.row+' · '+i.reason+' · '+(i.code??'—')+' ');const select=el('select');for(const [v,t] of [['pending','Pendiente'],['correct','Solicitar corrección'],['exclude','Excluir fila completa'],['review','Revalidar archivo']]){const o=el('option',t);o.value=v;select.append(o);}select.value=choices.get(index)||'pending';select.onchange=()=>{review.decide(index,select.value);choices.set(index,select.value);refreshReview();};line.append(select);items.append(line,el('div'));if(items.children.length>=400)break;}}filter.onchange=renderIssues;renderIssues();out.append(detail);const save=el('button','Conservar lote en sesión');out.append(save);function refreshReview(){const p=review.preview();status.textContent='Pendientes: '+p.pending+' · Filas excluidas: '+p.excludedRows+' · Registros conservables: '+p.records.length;save.disabled=!p.submissions.length||p.requiresCorrection;}refreshReview();save.onclick=()=>{if(token!==revision)return;try{const approved=review.preview();
 const keep=new Set(approved.submissions.map(r=>r.respondentId));
 const rebuild=localForms?assignments=>{
  const updated=stageImport({course:source.course,campaign:selectedCampaign,mode:'TEST',localForms,headers,rows,assignments});
  const retained=r=>keep.has(r.respondentId);
  return {...updated,records:updated.records.filter(retained),submissions:updated.submissions.filter(retained),answerStates:updated.answerStates.filter(retained)};
 }:null;
 const comments=localForms?collectFormsComments(headers,rows,approved.submissions):[];
 const summary=testStore.commit({comments,rebuild,id:'DEMO-'+crypto.randomUUID().toUpperCase(),campaign:selectedCampaign,records:review.preview().records,issues:result.issues,source,review:review.preview().review,submissions:review.preview().submissions,answerStates:review.preview().answerStates});out.append(el('p','Lote temporal: '+summary.records+' registros'));if(comments.length)out.append(el('p',comments.length+' aportaciones disponibles en La voz del alumnado.'));save.disabled=true;refresh();}catch(e){out.append(el('p',userMessage(e)));}};}catch(e){if(token===revision)out.append(el('p','No se ha completado la prevalidación: '+userMessage(e)));}finally{b.disabled=false;}};
}
