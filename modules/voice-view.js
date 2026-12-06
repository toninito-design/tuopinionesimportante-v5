import {voiceSummary,demoVoice} from '../core/voice-demo.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n};
export function renderVoice(root){
 root.append(el('p','DEMOSTRACIÓN TEST: etiquetas temáticas ficticias, sin comentarios originales ni análisis automático de texto.'));
 const campaign=el('select'),scope=el('select'),out=el('div');
 for(const v of ['DEMO-1','DEMO-2'])campaign.append(el('option',v));
 for(const [v,t] of [['institutional','Centro'],['subject','Materia'],['course_group','Acción tutorial']]){const o=el('option',t);o.value=v;scope.append(o);}
 root.append(el('p','Convocatoria'),campaign,el('p','Ámbito'),scope,out);
 function draw(){const result=voiceSummary(demoVoice(),{campaign:campaign.value,scope:scope.value});out.replaceChildren(el('p','Participantes con etiquetas revisadas: '+(result.n??'Protegido')));
 for(const [kind,title] of [['strength','Fortalezas percibidas'],['improvement','Necesidades de mejora'],['suggestion','Propuestas']]){
 out.append(el('h3',title));const visible=result.counts.filter(x=>x.kind===kind&&x.count!==null).sort((a,b)=>b.count-a.count);
 if(!visible.length)out.append(el('p','Sin temas publicables.'));
 for(const x of visible){const p=el('p',x.theme+' · '+x.count+' participantes');const bar=el('progress');bar.max=result.n;bar.value=x.count;out.append(p,bar);}
 }
 if(result.reviewRequired)out.append(el('p','Existen registros pendientes de revisión; no se muestran.'));
 out.append(el('p','Los temas pueden solaparse. Contrastar con otras evidencias antes de formular acuerdos. No se generan valoraciones nominales.'));}
 campaign.onchange=draw;scope.onchange=draw;draw();
}
