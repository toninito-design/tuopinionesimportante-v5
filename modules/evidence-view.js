import {evcogseEvidence} from '../core/evcogse-evidence.js';
import {testStore} from '../core/test-store.js';
import {tutorialIndex} from '../core/evidence.js';
import {qualifiedDptEvidence} from '../core/dpt-qualified-evidence.js';
import matrix from '../config/dpt-activities.js';
import ev from '../config/evidencias-dpt.js';
import {templates} from '../core/action-proposals.js';
const el=(tag,value)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;return n};
function table(headers,rows){const t=el('table'),head=t.createTHead().insertRow();for(const h of headers)head.append(el('th',h));const body=t.createTBody();for(const row of rows){const tr=body.insertRow();for(const v of row)tr.append(el('td',v));}return t;}
export function renderEvidence(root,section){
 root.append(el('p','Versión de revisión documental. Correspondencias provisionales; no constituye una evaluación oficial. Solo registros sintéticos TEST.'));
 liveEvidence(root,section);
 if(section==='Planes de acción'){
  root.append(el('h3','Plantillas de actuación'));
  root.append(el('p','Consolidación y Desarrollo requieren revisión pedagógica. Liderazgo exige evidencia independiente de transferencia. No se asignan niveles automáticamente.'));
  root.append(table(['Indicador','Aspecto','Actuación propuesta','Seguimiento'],Object.entries(templates).filter(([id])=>id!=='TU05').map(([id,t])=>[id,...t])));
  return;
 }
 if(section==='Evaluación competencial GSE'){
  root.append(el('h3','Competencias y comportamientos'));
  root.append(table(['Competencia','Comportamiento','Evidencia','Indicadores','Limitaciones'],ev.competencies.map(c=>[c.competency,c.behavior,c.evidence,c.indicators.join(', ')||'—',c.limitations])));
  root.append(el('h3','Responsabilidades EvCoGSE'));
  root.append(table(['EvCoGSE','DPT','Responsabilidad','Evidencia','Limitaciones'],ev.responsibilities.map(r=>[r.ev,r.dpt,r.label,r.evidence,r.limitations])));
 }
 const tutorial=section==='Acción tutorial';
 root.append(el('h3',tutorial?'Actividades tutoriales por curso y grupo':'Actividades DPT'));
 const role=el('select');for(const [v,label] of [['docencia','Docencia'],['tutoria_docencia','Tutoría–Docencia']]){if(tutorial&&v==='docencia')continue;const o=el('option',label);o.value=v;role.append(o);}
 const category=el('select');for(const v of ['Todas','A','B','C'])category.append(el('option',v));
 const controls=el('div');const l=el('label','Puesto: ');l.append(role);const c=el('label',' Categoría: ');c.append(category);controls.append(l,c);root.append(controls);
 const output=el('div');root.append(output);
 function draw(){const scope=tutorial?'course_group':'subject';const rows=matrix.activities.filter(a=>a.role===role.value).map(a=>{const link=a.links.find(l=>l.scope===scope);return [a.ref,a.label,link?.evidence||'C',link?.indicators.join(', ')||'—',link?.limitations||'Sin correspondencia específica en este ámbito.',a.complementarySources.join('; ')];}).filter(r=>category.value==='Todas'||r[2]===category.value);output.replaceChildren(el('p',rows.length+' actividades'),table(['Ref.','Actividad','Evidencia','Indicadores','Limitaciones','Contraste'],rows));}
 role.onchange=draw;category.onchange=draw;draw();
}

function liveEvidence(root,section){
 const rows=testStore.records(),tutorial=section==='Acción tutorial';
 const filters=[...new Map(rows.filter(r=>r.scope===(tutorial?'course_group':'subject')).map(r=>{const f={campaign:r.campaign,course:r.course,group:r.group,mode:'TEST',...(tutorial?{}:{teacher:r.teacher,subjectCode:r.code.slice(0,r.code.lastIndexOf('_')),level:r.level??null})};return [JSON.stringify(f),f]})).values()];
 root.append(el('h3','Evidencias importadas TEST'));
 if(!filters.length){root.append(el('p','Sin registros aplicables importados.'));return;}
 const select=el('select'),out=el('div');for(const [i,f] of filters.entries()){const o=el('option',[f.campaign,f.course,f.group,f.teacher,f.subjectCode,f.level].filter(Boolean).join(' · '));o.value=String(i);select.append(o);}root.append(select,out);
 function draw(){out.replaceChildren();const f=filters[Number(select.value)];try{
 if(tutorial){const r=tutorialIndex(rows,f);out.append(el('p','IAT provisional: '+(r.index===null?'No disponible':r.index.toFixed(1)+' %')),table(['Indicador','Favorabilidad','Participantes'],r.indicators.map(m=>[m.code,m.favorable===null?'Protegido':m.favorable.toFixed(1)+' %',m.n??'—'])));}
 if(section==='Evaluación competencial GSE'){
 if(!/^\d+ESO$/.test(f.course)){out.append(el('p','Modelo EvCoGSE cotejado solo para Docencia Secundaria ESO.'));return;}
 const e=evcogseEvidence({records:rows,states:testStore.answerStates(),submissions:testStore.submissions()},{...f,scope:'subject',role:'docencia'});
 const display=(items,label)=>table([label,'Tipo de evidencia','Indicador','Favorabilidad','Cobertura','Interpretación','Limitaciones'],items.flatMap(x=>x.metrics.length?x.metrics.map(m=>[x.id??('Ev'+x.ev),x.evidence,m.code,!m.applicable?'No aplicable':m.favorable==null?'Protegido':m.favorable.toFixed(1)+' %',m.coverage?.coverage==null?'No confirmada':m.coverage.coverage.toFixed(1)+' %',m.assessment?.alerts.map(a=>a.label).join('; ')??'—',x.limitations]):[[x.id??('Ev'+x.ev),x.evidence,'—','—','—','Sin evidencia específica',x.limitations]]));
 out.append(el('h4','Comportamientos competenciales'),display(e.competencies,'Comportamiento'),el('h4','Responsabilidades profesionales'),display(e.responsibilities,'Responsabilidad'),el('p','Indicadores compartidos no constituyen evidencias independientes. Sin calificación oficial ni puntuación global.'));return;
 }
 const scope=tutorial?'course_group':'subject',role=tutorial?'tutoria_docencia':'docencia';
 const activities=matrix.activities.filter(a=>a.role===role&&a.links.some(l=>l.scope===scope));
 const result=activities.map(a=>qualifiedDptEvidence({records:rows,states:testStore.answerStates(),submissions:testStore.submissions()},{...f,role,ref:a.ref,scope}));
 if(section==='Planes de acción'){const seen=new Set();for(const r of result)for(const p of r.suggestions){const k=JSON.stringify([p.action,p.followUp]);if(seen.has(k))continue;seen.add(k);out.append(el('h4',p.suggestedLevel+' (propuesta)'),el('p',p.action),el('p',p.followUp));}out.append(el('p','Solo se muestran borradores con evidencia suficiente y cobertura confirmada. Borradores sin aprobación ni persistencia. Liderazgo requiere evidencia independiente.'));}
 else out.append(table(['Actividad DPT','Indicador','Favorabilidad','Evidencia','Cobertura','Interpretación','Límites y contraste'],result.flatMap(r=>r.evidence.metrics.filter(m=>m.applicable).map(m=>[r.evidence.id,m.code,m.favorable===null?'Protegido':m.favorable.toFixed(1)+' %',r.evidence.evidence,m.coverage?.coverage==null?'No confirmada':m.coverage.coverage.toFixed(1)+' %',m.assessment?.alerts.map(a=>a.label).join('; ')??'—',r.evidence.limitations+' '+r.evidence.complementarySources.join('; ')]))));
 }catch(e){out.append(el('p','Consulta no disponible: '+e.message));}}
 select.onchange=draw;draw();
}
