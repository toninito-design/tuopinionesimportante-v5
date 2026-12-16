import {d} from '../core/dictionary.js';
import {campaignCode} from '../core/configuration.js';
import {stageMatches,stages} from '../core/executive-indicators.js';
import {voiceQuestions} from '../core/forms-comments.js';
import {taxonomy} from '../config/voice-taxonomy.js';
import {testStore} from '../core/test-store.js';

const themes=[...taxonomy.map(item=>item.theme),'Otros'];

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

function filter(root,labelText,options){
 const label=el('label',labelText+' '),control=el('select');
 control.setAttribute('aria-label',labelText);
 control.append(...options.map(([value,name])=>new Option(name,value)));
 label.append(control);
 root.append(label);
 return control;
}

export function renderFormsComments(root){
 const panel=el('section'),title=el('h3','Respuestas abiertas de Forms');
 title.id='forms-voice-heading';
 panel.setAttribute('aria-labelledby',title.id);
 root.append(panel);
 panel.append(title,el('p','Se muestran los comentarios originales del archivo local, sin nombres ni identificadores añadidos por la V5. El propio texto puede incluir información personal escrita por el alumnado.'));
 const comments=testStore.formsComments();
 if(!comments.length){
  panel.append(el('p','Importa un Excel de Forms con las columnas VA01 o VA02 y conserva el lote para consultar las aportaciones.'));
  return;
 }

 const filters=el('div'),out=el('div');
 filters.className='subject-result-filters';
 const campaign=filter(filters,'Convocatoria de las aportaciones',[...new Set(comments.map(r=>r.campaign))].map(id=>[id,campaignCode(id)]));
 const scope=filter(filters,'Ver aportaciones por',[['centre','Centro'],['stage','Etapa'],['course','Curso']]);
 const stage=filter(filters,'Etapa',stages.slice(1).map(s=>[s,s]));
 const course=filter(filters,'Curso',Object.keys(d.courses).map(c=>[c,c]));
 const question=filter(filters,'Pregunta',[['','Ambas preguntas'],...Object.entries(voiceQuestions)]);
 const topic=filter(filters,'Tema',[['','Todos los temas'],['pending','Sin clasificar'],...themes.map(t=>[t,t])]);
 panel.append(filters,out);

 function draw(){
  stage.parentElement.hidden=scope.value!=='stage';
  course.parentElement.hidden=scope.value!=='course';
  const filtered=testStore.formsComments().filter(entry=>
   entry.campaign===campaign.value&&
   (scope.value!=='stage'||stageMatches(entry.course,stage.value))&&
   (scope.value!=='course'||entry.course===course.value)&&
   (!question.value||entry.code===question.value)&&
   (!topic.value||(entry.theme??'pending')===topic.value)
  );
  out.replaceChildren(el('p',filtered.length+' aportaciones'));
  if(!filtered.length){out.append(el('p','No hay aportaciones con estos filtros.'));return;}
  for(const [code,name] of Object.entries(voiceQuestions)){
   const entries=filtered.filter(entry=>entry.code===code);
   if(!entries.length)continue;
   const list=el('ul');
   list.className='forms-comment-list';
   for(const entry of entries){
    const row=el('li');
    row.append(el('small',entry.course),el('p',entry.text));
    const choice=filter(row,'Clasificar por tema',[['','Sin clasificar'],...themes.map(t=>[t,t])]);
    choice.value=entry.theme??'';
    choice.onchange=()=>{
     testStore.classifyComment(entry.id,choice.value||null);
     if(topic.value)draw();
    };
    list.append(row);
   }
   out.append(el('h4',code+' · '+name),list);
  }
 }
 for(const input of [campaign,scope,stage,course,question,topic])input.onchange=draw;
 draw();
}
