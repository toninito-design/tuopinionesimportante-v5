// In-memory TEST repository. No production authorization or persistence.
export function createTestStore(){
 const batches=new Map();
 function commit({id,campaign,records,issues}){
  if(!/^DEMO-[A-Z0-9-]+$/.test(id)||!/^DEMO-[A-Z0-9-]+$/.test(campaign)||batches.has(id))throw Error('Lote TEST inválido o duplicado');
  if(!Array.isArray(records)||!Array.isArray(issues))throw Error('Lote inválido');
  if(records.some(r=>r.mode!=='TEST'||r.campaign!==campaign||!/^DEMO-[0-9]+$/.test(r.respondentId)||!['subject','course_group'].includes(r.scope)||!Number.isInteger(r.value)||r.value<1||r.value>4||(r.scope==='subject'?!/^DEMO-T[0-9]+$/.test(r.teacher):r.teacher!=null||r.level!=null)))throw Error('Registro no permitido');
  const safe=records.map(r=>Object.fromEntries(['campaign','course','group','mode','respondentId','code','value','status','scope','teacher','level'].filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])));
  const summary={id,campaign,records:safe.length,issues:issues.length,mode:'TEST'};
  batches.set(id,{summary,records:structuredClone(safe)});
  return structuredClone(summary);
 }
 return {commit,list:()=>Array.from(batches.values(),b=>structuredClone(b.summary)),clear:()=>batches.clear()};
}
export const testStore=createTestStore();
