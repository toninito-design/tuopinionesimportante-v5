import matrix from '../config/dpt-activities.js';
import indicators from '../config/indicadores.js';
const roles=['docencia','tutoria_docencia'];
export function validateDptCatalog(catalog=matrix){
 if(catalog.officialGrade!==false||catalog.status!=='pending_pedagogical_validation'||!catalog.institutionalExcluded.includes('TU05'))throw Error('Política DPT incompatible');
 const ids=new Set(),counts={docencia:0,tutoria_docencia:0};
 for(const a of catalog.activities){
 if(!roles.includes(a.role)||a.id!==a.role+':'+a.ref||!/^\d+\.\d+$/.test(a.ref)||ids.has(a.id)||!a.label||!a.complementarySources?.length)throw Error('Actividad DPT inválida');
 ids.add(a.id);counts[a.role]++;
 if(!a.links.length&&(a.evidence!=='C'||!a.limitations))throw Error('Actividad sin evidencia mal definida');
 const scopes=new Set();
 for(const l of a.links){
 if(scopes.has(l.scope)||!['A','B'].includes(l.evidence)||!l.limitations||!l.indicators.length||new Set(l.indicators).size!==l.indicators.length)throw Error('Correspondencia DPT inválida');
 scopes.add(l.scope);
 if(l.scope==='subject'){if(l.indicators.some(c=>!indicators.some(i=>i.Código===c)))throw Error('Indicador incompatible');}
 else if(l.scope!=='course_group'||a.role!=='tutoria_docencia'||l.indicators.some(c=>!/^TU0[1-4]$/.test(c)))throw Error('Ámbito tutorial incompatible');
 }
 }
 if(counts.docencia!==61||counts.tutoria_docencia!==71)throw Error('Inventario incompleto');
 return true;
}
export function dptCatalog(role){
 validateDptCatalog();
 if(!roles.includes(role))throw Error('Rol DPT inválido');
 const activities=matrix.activities.filter(a=>a.role===role);
 return {role,version:matrix.version,validation:matrix.status,officialGrade:false,source:matrix.sources[role],total:activities.length,linked:activities.filter(a=>a.links.length).length,unlinked:activities.filter(a=>!a.links.length).length,activities:structuredClone(activities)};
}
