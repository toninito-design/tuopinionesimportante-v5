import {groupIdentities,subjects} from './configuration.js';
import {themes} from './voice-demo.js';
import {d} from './dictionary.js';
// In-memory TEST repository. No production authorization or persistence.
export function createTestStore(){
 const batches=new Map(), qualitative=[];
 function addVoice(r){if(r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)||!/^DEMO-[A-Z0-9-]+$/.test(r.campaign)||!d.courses[r.course]||!r.group||!['institutional','subject','course_group'].includes(r.scope)||!themes.includes(r.theme)||!['strength','improvement','suggestion'].includes(r.kind)||typeof r.reviewed!=='boolean'||typeof r.sensitive!=='boolean')throw Error('Etiqueta TEST inválida');if(![...batches.values()].some(b=>b.records.some(x=>x.campaign===r.campaign&&x.course===r.course&&x.group===r.group&&x.respondentId===r.respondentId)))throw Error('Participante TEST no importado');qualitative.push(Object.fromEntries(['mode','respondentId','campaign','course','group','scope','theme','kind','reviewed','sensitive'].map(k=>[k,r[k]])));}
 function commit({id,campaign,records,issues}){
  if(!/^DEMO-[A-Z0-9-]+$/.test(id)||!/^DEMO-[A-Z0-9-]+$/.test(campaign)||batches.has(id))throw Error('Lote TEST inválido o duplicado');
  if(!Array.isArray(records)||!Array.isArray(issues))throw Error('Lote inválido');
  if(records.some(r=>r.mode!=='TEST'||r.campaign!==campaign||!/^DEMO-[0-9]+$/.test(r.respondentId)||!['subject','course_group'].includes(r.scope)||!Number.isInteger(r.value)||r.value<1||r.value>4||(r.scope==='subject'?!/^DEMO-T[0-9]+$/.test(r.teacher):r.teacher!=null||r.level!=null)))throw Error('Registro no permitido');
  const safe=records.map(r=>Object.fromEntries(['campaign','course','group','mode','respondentId','code','value','status','scope','teacher','level'].filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])));
  if(safe.some(r=>r.status!=='valid'||!r.group||!d.mappings.some(m=>m.Curso===r.course&&m['Código destino']===r.code)))throw Error('Destino o estado inválido');
  for(const r of safe){const subject=r.code.slice(0,r.code.lastIndexOf('_'));const tutorial=/^TU0[1-5]$/.test(r.code);if(tutorial!==(r.scope==='course_group'))throw Error('Ámbito incompatible');const linguistic=!tutorial&&['ENG','SPE'].includes(subject)&&!r.course.endsWith('P');if(!tutorial&&!subjects(r.course).includes(subject))throw Error('Materia incompatible');if(!linguistic&&r.level!=null)throw Error('Nivel incompatible');if(!groupIdentities(r.course).some(g=>g.GRUPO_REF===r.group&&(!linguistic||(subject==='ENG'?g.ENG_NIVEL:g.SPE_NIVEL)===r.level)))throw Error('Grupo o nivel incompatible');}
  const existing=[...batches.values()].flatMap(b=>b.records);
  const key=r=>JSON.stringify([r.campaign,r.course,r.respondentId]);
  const prior=new Set(existing.map(key));
  if(safe.some(r=>prior.has(key(r))))throw Error('Participante ya importado en otro lote');
  const summary={id,campaign,records:safe.length,issues:issues.length,mode:'TEST'};
  batches.set(id,{summary,records:structuredClone(safe)});
  return structuredClone(summary);
 }
 return {commit,addVoice,voiceRecords:()=>structuredClone(qualitative),records:()=>structuredClone([...batches.values()].flatMap(b=>b.records)),list:()=>Array.from(batches.values(),b=>structuredClone(b.summary)),clear:()=>{batches.clear();qualitative.length=0;}};
}
export const testStore=createTestStore();
