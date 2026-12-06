import {testStore} from '../core/test-store.js';
import {voiceSummary,themes} from '../core/voice-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderVoice(root){
 root.append(el('p','DEMOSTRACIÓN TEST: etiquetas temáticas TEST vinculadas a registros importados, sin comentarios originales ni análisis automático de texto.'));
 const campaign=el('select'),scope=el('select'),out=el('div');
 for(const v of [...new Set(testStore.list().map(x=>x.campaign))])campaign.append(el('option',v));
 for(const [v,t] of [['institutional','Centro'],['subject','Materia'],['course_group','Acción tutorial']]){const o=el('option',t);o.value=v;scope.append(o);}
 root.append(el('p','Convocatoria'),campaign,el('p','Ámbito'),scope,out);
 const person=el('select'),theme=el('select'),kind=el('select');for(const t of themes)theme.append(el('option',t));for(const k of ['strength','improvement','suggestion'])kind.append(el('option',k));const add=el('button','Añadir etiqueta sintética revisada');root.append(el('p','Codificación manual TEST (sin texto original)'),person,theme,kind,add);let people=[];function refresh(){people=[...new Map(testStore.records().filter(r=>r.campaign===campaign.value).map(r=>[JSON.stringify([r.course,r.group,r.respondentId]),r])).values()];person.replaceChildren();for(const [i,r] of people.entries()){const o=el('option',[r.course,r.group,r.respondentId].join(' · '));o.value=String(i);person.append(o);}add.disabled=!people.length;}add.onclick=()=>{const r=people[Number(person.value)];if(!r)return;testStore.addVoice({...r,scope:scope.value,theme:theme.value,kind:kind.value,reviewed:true,sensitive:false});draw();};
 function draw(){if(!campaign.value){out.replaceChildren(el('p','Importa primero un lote TEST.'));return;}const result=voiceSummary(testStore.voiceRecords(),{campaign:campaign.value,scope:scope.value});out.replaceChildren(el('p','Participantes con etiquetas revisadas: '+(result.n??'Protegido')));
 for(const [kind,title] of [['strength','Fortalezas percibidas'],['improvement','Necesidades de mejora'],['suggestion','Propuestas']]){
 out.append(el('h3',title));const visible=result.counts.filter(x=>x.kind===kind&&x.count!==null).sort((a,b)=>b.count-a.count);
 if(!visible.length)out.append(el('p','Sin temas publicables.'));
 for(const x of visible){const p=el('p',x.theme+' · '+x.count+' participantes');const bar=el('progress');bar.max=result.n;bar.value=x.count;out.append(p,bar);}
 }
 if(result.reviewRequired)out.append(el('p','Existen registros pendientes de revisión; no se muestran.'));
 out.append(el('p','Los temas pueden solaparse. Contrastar con otras evidencias antes de formular acuerdos. No se generan valoraciones nominales.'));}
 campaign.onchange=()=>{refresh();draw();};scope.onchange=draw;refresh();draw();
}
