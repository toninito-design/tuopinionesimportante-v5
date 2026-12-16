import {markFavorability,favorabilityLabel} from './favorability-scale.js';
import {renderFormsComments} from './forms-comments-view.js';
import {campaignCode} from '../core/configuration.js';
import {testStore} from '../core/test-store.js';
import {reviewVoiceLabels} from '../core/voice-review.js';
import {voiceEvidence} from '../core/voice-evidence.js';
import {taxonomy,voiceKinds} from '../config/voice-taxonomy.js';

const scopes=[['institutional','Centro'],['subject','Materia'],['course_group','Acción tutorial']];
const kinds={
 strength:'Fortalezas percibidas',improvement:'Necesidades de mejora',suggestion:'Propuestas'
};

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

function field(root,title,input){
 const label=el('label',title+' ');
 label.append(input);
 root.append(label);
 return input;
}

function select(root,title,options){
 const input=el('select');
 for(const [value,name] of options){
  const option=el('option',name);
  option.value=value;
  input.append(option);
 }
 return field(root,title,input);
}

export function renderVoice(root){
 renderFormsComments(root);
 const structured=el('section');
 structured.append(el('h3','Resumen de etiquetas'));
 root.append(structured);
 root=structured;
 root.append(el('p','Aportaciones sintéticas codificadas mediante etiquetas. El panel reúne todos los cursos y grupos de la convocatoria para el ámbito seleccionado.'));
 const campaigns=[...new Set(testStore.list().map(batch=>batch.campaign))];
 const campaign=select(root,'Convocatoria',campaigns.map(value=>[value,campaignCode(value)]));
 const scope=select(root,'Ámbito',scopes);
 const out=el('section');
 out.setAttribute('aria-label','Resultados de etiquetas');
 root.append(out);

 const editor=el('details');
 editor.append(el('summary','Importar y revisar etiquetas'));
 root.append(editor);
 const status=el('p');
 status.setAttribute('role','status');
 const file=field(editor,'Archivo JSON de etiquetas',el('input'));
 file.type='file';
 file.accept='.json,application/json';
 const prevalidate=el('button','Prevalidar etiquetas');
 const save=el('button','Conservar etiquetas');
 save.disabled=true;
 editor.append(prevalidate,save,el('p','El archivo debe ser un array de etiquetas estructuradas. Marca reviewed como false para revisar una etiqueta en esta pantalla.'),status);
 const person=select(editor,'Participante ficticio',[]);
 const theme=select(editor,'Tema',taxonomy.map(({theme})=>[theme,theme]));
 const kind=select(editor,'Tipo de aportación',voiceKinds.map(value=>[value,kinds[value]]));
 const add=el('button','Añadir etiqueta sintética revisada');
 const pending=el('div');
 editor.append(add,pending);

 let staged,readVersion=0,people=[];
 function resetImport(){
  readVersion++;
  staged=null;
  save.disabled=true;
  status.textContent='';
 }

 file.onchange=resetImport;
 prevalidate.onclick=async()=>{
  resetImport();
  const version=readVersion;
  const source=file.files[0];
  const target=campaign.value;
  try{
   if(!source||source.size>5_000_000)throw Error();
   const rows=JSON.parse(await source.text());
   if(version!==readVersion)return;
   if(!Array.isArray(rows)||!rows.length||rows.some(row=>row?.campaign!==target))throw Error();
   staged=reviewVoiceLabels(rows,testStore.submissions()).labels;
   status.textContent='Etiquetas estructuradas preparadas: '+staged.length;
   save.disabled=false;
  }catch{
   if(version===readVersion)status.textContent='Archivo de etiquetas inválido para esta convocatoria.';
  }
 };

 save.onclick=()=>{
  if(!staged)return;
  try{
   const result=testStore.importVoice(staged);
   resetImport();
   status.textContent='Etiquetas guardadas: '+result.labels;
   draw();
  }catch{
   resetImport();
   status.textContent='Las etiquetas ya no corresponden a un lote activo.';
  }
 };
 add.onclick=()=>{
  const submission=people[Number(person.value)];
  if(!submission)return;
  testStore.addVoice({...submission,scope:scope.value,theme:theme.value,kind:kind.value,reviewed:true,sensitive:false});
  draw();
 };

 function refreshPeople(){
  people=testStore.submissions().filter(row=>row.campaign===campaign.value);
  person.replaceChildren();
  people.forEach((row,index)=>{
   const option=el('option',[row.course,row.group,row.respondentId].join(' · '));
   option.value=String(index);
   person.append(option);
  });
  add.disabled=!people.length;
  prevalidate.disabled=!people.length;
 }

 function drawPending(labels){
  pending.replaceChildren();
  for(const label of labels.filter(row=>row.campaign===campaign.value&&row.scope===scope.value&&!row.reviewed&&!row.sensitive)){
   const row=el('p',[label.course,label.group,label.respondentId,label.theme,kinds[label.kind]].join(' · '));
   for(const [reviewed,name] of [[true,'Aprobar etiqueta'],[false,'Excluir etiqueta']]){
    const button=el('button',name);
    button.onclick=()=>{
     testStore.reviewVoice({...label,reviewed});
     draw();
    };
    row.append(button);
   }
   pending.append(row);
  }
 }

 function draw(){
  if(!campaign.value){
   out.replaceChildren(el('p','Importa primero un lote.'));
   return;
  }
  const labels=testStore.voiceRecords();
  const result=voiceEvidence(labels,testStore.records(),{campaign:campaign.value,scope:scope.value});
  out.replaceChildren(el('p','Participantes con etiquetas revisadas: '+(result.n??'Protegido')));
  for(const [value,title] of Object.entries(kinds)){
   out.append(el('h3',title));
   const visible=result.themes.filter(row=>row.kind===value).sort((a,b)=>b.count-a.count);
   if(!visible.length)out.append(el('p','Sin temas publicables.'));
   for(const row of visible){
    const text=row.theme+' · '+row.count+' participantes';
    const bar=el('progress');
    bar.setAttribute('aria-label',text);
    bar.max=result.n;
    bar.value=row.count;
    out.append(el('p',text),bar);
    for(const indicator of row.related){
     const metric=indicator.favorable===null?'evidencia insuficiente':indicator.favorable.toFixed(1)+' % favorable · n='+indicator.participants;
     const result=markFavorability(el('p',indicator.code+' · '+metric),indicator.favorable);
     if(indicator.favorable!==null){
      const line=el('div');
      line.append(result,favorabilityLabel(indicator.favorable));
      out.append(line);
     }else out.append(result);
    }
   }
  }
  if(result.reviewRequired)out.append(el('p','Hay aportaciones pendientes o retenidas.'));
  out.append(el('p','Los temas pueden solaparse. Los indicadores vinculados corresponden a la misma convocatoria, pueden tener otra base de participantes y se muestran con el mismo peso por participante. Taxonomía '+result.taxonomyVersion+'.'));
  drawPending(labels);
 }

 campaign.onchange=()=>{resetImport();file.value='';refreshPeople();draw();};
 scope.onchange=draw;
 refreshPeople();
 draw();
}
