import matrix from '../config/dpt-activities.js';
import ev from '../config/evidencias-dpt.js';
import {templates} from '../core/action-proposals.js';
const el=(tag,value)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;return n};
function table(headers,rows){const t=el('table'),head=t.createTHead().insertRow();for(const h of headers)head.append(el('th',h));const body=t.createTBody();for(const row of rows){const tr=body.insertRow();for(const v of row)tr.append(el('td',v));}return t;}
export function renderEvidence(root,section){
 root.append(el('p','Versión de revisión documental. Correspondencias provisionales; no constituye una evaluación oficial. No hay resultados reales conectados.'));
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
