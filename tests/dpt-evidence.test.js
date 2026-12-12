import assert from 'node:assert/strict';
import matrix from '../config/dpt-activities.js';
import ev from '../config/evidencias-dpt.js';
import {d} from '../core/dictionary.js';
import {activityEvidence} from '../core/dpt-evidence.js';
import {activityPlan,selectPlanLevel} from '../core/dpt-action-plans.js';
const counts={docencia:[10,14,8,6,5,9,9],tutoria_docencia:[10,14,8,8,5,9,9,8]};
const expected=Object.entries(counts).flatMap(([role,groups])=>groups.flatMap((n,i)=>Array.from({length:n},(_,j)=>role+':'+(i+1)+'.'+(j+1))));
assert.deepEqual(matrix.activities.map(a=>a.id).sort(),expected.sort());
assert.equal(new Set(expected).size,132);
const codes=Object.values(d.courses).flat().map(q=>q.code);
for(const a of matrix.activities){
 assert.ok(a.label&&a.complementarySources.length);
 if(!a.links.length)assert.equal(a.evidence,'C');
 for(const l of a.links){
  assert.ok(['A','B'].includes(l.evidence)&&l.limitations&&l.indicators.length);
  assert.ok(['subject','course_group'].includes(l.scope));
  assert.equal(new Set(l.indicators).size,l.indicators.length);
  for(const id of l.indicators){
   assert.notEqual(id,'TU05');
   if(l.scope==='course_group'){assert.equal(a.role,'tutoria_docencia');assert.match(id,/^TU0[1-4]$/);assert.ok(codes.includes(id));}
   else {assert.ok(!id.startsWith('TU'));assert.ok(codes.some(c=>c.endsWith('_'+id)));}
  }
 }
}
assert.equal(ev.competencies.length,24);
assert.equal(new Set(ev.competencies.map(c=>c.id)).size,24);
assert.equal(ev.responsibilities.length,7);
assert.ok(ev.competencies.every(c=>c.indicators.length||c.evidence==='C'));
const f={role:'tutoria_docencia',ref:'3.7',scope:'course_group',course:'2ESO',group:'A',campaign:'C1'};
const rows=Array.from({length:10},(_,i)=>({scope:'course_group',course:'2ESO',group:'A',campaign:'C1',code:'TU03',respondentId:String(i),mode:'REAL',status:'valid',value:4}));
assert.equal(activityEvidence(rows,f).metrics[0].favorable,100);
assert.throws(()=>activityEvidence(rows,{...f,teacher:'T1'}));
assert.equal(activityPlan(rows.slice(0,9),f).suggestions.length,0);
const p=activityPlan(rows,f).suggestions[0];
assert.equal(p.planLevel,null);
assert.equal(p.suggestedLevel,'Consolidación');
assert.throws(()=>selectPlanLevel(p,'Liderazgo',{reviewConfirmed:true}));
assert.throws(()=>selectPlanLevel(p,'Desarrollo'));
assert.equal(selectPlanLevel(p,'Liderazgo',{reviewConfirmed:true,transferEvidence:'Registro de formación interna'}).planLevel,'Liderazgo');
assert.equal(activityEvidence(rows,{...f,ref:'8.1'}).evidence,'C');
console.log('OK: 132 DPT references, EvCoGSE structure and plan safeguards');

import {validateDptCatalog,dptCatalog} from '../core/dpt-catalog.js';
assert.equal(validateDptCatalog(),true);
const catalogs=['docencia','tutoria_docencia'].map(dptCatalog);
assert.equal(catalogs.reduce((n,c)=>n+c.linked,0),36);
assert.equal(catalogs.reduce((n,c)=>n+c.unlinked,0),96);
assert.throws(()=>dptCatalog('institutional'));
const altered=structuredClone(matrix);altered.activities[0].links=[{scope:'course_group',evidence:'A',indicators:['TU05'],limitations:'TEST'}];assert.throws(()=>validateDptCatalog(altered));
assert.throws(()=>validateDptCatalog({...matrix,officialGrade:true}));

import {qualifiedDptEvidence} from '../core/dpt-qualified-evidence.js';
const tf={...f,campaign:'DEMO-DPT',mode:'TEST'};
const tr=rows.map((r,i)=>({...r,campaign:tf.campaign,mode:'TEST',respondentId:'DEMO-'+i}));
const states=tr.map(r=>({...r,state:'valid',present:true}));
const input={records:tr,states,submissions:tr};
assert.equal(qualifiedDptEvidence(input,tf).suggestions.length,1);
assert.equal(qualifiedDptEvidence({...input,states:[]},tf).suggestions.length,0);
assert.equal(qualifiedDptEvidence({...input,states:[]},tf).evidence.metrics[0].assessment.classification,null);
assert.throws(()=>qualifiedDptEvidence(input,{...tf,mode:'REAL'}));

import {evcogseEvidence} from '../core/evcogse-evidence.js';
const ef={mode:'TEST',scope:'subject',role:'docencia',campaign:'DEMO-EV',course:'2ESO',group:'A',teacher:'DEMO-T1',subjectCode:'ENG',level:'A'};
const er=Array.from({length:10},(_,i)=>({...ef,code:'ENG_PD01',respondentId:'DEMO-'+i,status:'valid',value:4}));
const ei={records:er,states:[],submissions:er};
const ee=evcogseEvidence(ei,ef);
assert.equal(ee.competencies.length,24);assert.equal(ee.responsibilities.length,7);assert.equal(ee.officialGrade,null);assert.equal(ee.globalTeacherScore,null);
const em=ee.competencies.find(x=>x.id==='E02.1').metrics.find(m=>m.code==='ENG_PD01');assert.equal(em.favorable,100);assert.equal(em.assessment.classification,null);
assert.equal(ee.competencies.find(x=>x.id==='C01.2').metrics.length,0);
assert.equal(ee.uniqueIndicators.filter(m=>m.code==='ENG_PD01').length,1);
assert.throws(()=>evcogseEvidence(ei,{...ef,role:'tutoria_docencia'}));assert.throws(()=>evcogseEvidence(ei,{...ef,mode:'REAL'}));

import {professionalDrafts,reviewProfessionalDraft} from '../core/professional-plans.js';
assert.deepEqual(professionalDrafts(ei,ef),[]);
assert.throws(()=>professionalDrafts(ei,{...ef,mode:'REAL'}));
const draft={context:{mode:'TEST'},status:'draft',officialGrade:null};
const fields={reviewConfirmed:true,level:'Desarrollo',objective:'DEMO objetivo',action:'DEMO acción',successIndicator:'DEMO indicador',owner:'DEMO-T1',dueDate:'2027-01-20',reviewDate:'2027-01-30'};
assert.equal(reviewProfessionalDraft(draft,fields).status,'reviewed_draft');
assert.throws(()=>reviewProfessionalDraft(draft,{...fields,reviewConfirmed:false}));
assert.throws(()=>reviewProfessionalDraft(draft,{...fields,level:'Liderazgo'}));
assert.throws(()=>reviewProfessionalDraft(draft,{...fields,dueDate:'2027-02-30'}));
assert.equal(reviewProfessionalDraft(draft,{...fields,level:'Liderazgo',transferEvidence:'DEMO registro independiente'}).officialGrade,null);

const src=d.mappings.find(m=>m.Curso===ef.course&&m['Código destino']==='ENG_PD01')['Código Forms'];
const qualifiedInput={...ei,states:er.map(r=>({...r,code:src,state:'valid',present:true,attribution:[{code:r.code,teacher:r.teacher,level:r.level,state:'valid'}]}))};
const plans=professionalDrafts(qualifiedInput,ef);
assert.equal(plans.length,1);
assert.equal(plans[0].code,'ENG_PD01');
assert.equal(plans[0].baseline.coverage,100);
assert.equal(plans[0].baseline.n,10);
assert.deepEqual(plans[0].activities.map(a=>a.id).sort(),matrix.activities.filter(a=>a.role==='docencia'&&a.links.some(l=>l.scope==='subject'&&l.indicators.includes('PD01'))).map(a=>a.id).sort());
assert.equal(new Set(plans[0].activities.map(a=>a.id)).size,plans[0].activities.length);
assert.ok(plans[0].competencies.includes('E02.1'));
assert.equal(plans[0].officialGrade,null);
assert.deepEqual(professionalDrafts({...qualifiedInput,states:qualifiedInput.states.slice(1)},ef),[]);
assert.equal(reviewProfessionalDraft(plans[0],fields).status,'reviewed_draft');
