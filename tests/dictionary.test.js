import {emptyConfiguration,subjects} from '../core/configuration.js';
import {importTeacherSheet} from '../core/teacher-import.js';
import assert from 'node:assert/strict';import {d,identity,normalize,question,inspectHeaders} from '../core/dictionary.js';import {summarize} from '../core/statistics.js';
assert.deepEqual(Object.values(d.courses).map(q=>q.length),[175,174,188,200,198,199,166,164]);assert.equal(d.mappings.length,1604);for(const [c,qs] of Object.entries(d.courses)){assert.equal(new Set(qs.map(q=>q.code)).size,qs.length);assert.deepEqual(inspectHeaders(c,qs.map(q=>`[${q.code}] ${q.es}`)),{duplicates:[],unknown:[],missing:[]});for(const q of qs)assert.ok(d.mappings.some(m=>m.Curso===c&&m['Código Forms']===q.code));}for(const r of d.levels)assert.deepEqual(identity('2ESO',r['Etiqueta Forms']),{GRUPO_REF:r.GRUPO_REF,ENG_NIVEL:r.ENG_NIVEL,SPE_NIVEL:r.SPE_NIVEL});assert.equal(normalize(question('5P','LEN_PD01'),'Mucho / A lot').value,4);assert.equal(normalize(question('5P','LEN_CD04'),'No utilizamos tecnología en esta asignatura / We do not use technology in this subject').status,'special');assert.equal(summarize([{status:'valid',value:4},{status:'valid',value:2},{status:'special'}]).favorable,50);console.log('OK: 8 formularios, 1464 códigos, 1604 correspondencias, niveles y normalización básica');

for(const course of ['5P','6P']){
 assert.equal(question(course,'GP_PD01'),undefined);
 assert.deepEqual(inspectHeaders(course,['[GP_PD01] Antigua']).unknown,[]);
}
assert.ok(question('1ESO','GP_PD01'));

const campaign='DEMO-DICIEMBRE-2026';
const base={...emptyConfiguration(),campaigns:[{id:campaign}]};
const imported=importTeacherSheet(base,campaign,[
 ['Curso','Grupo','Materia','Docente'],
 ['5P','A','GP','DEMO-T1'],
 ['6P','A','Global Perspective','DEMO-T1'],
 ['5P','A','LEN','DEMO-T2'],
 ['1ESO','A','GP','DEMO-T3']
]);
assert.deepEqual(imported.issues,[]);
assert.deepEqual(imported.state.assignments.map(row=>[row.course,row.subjectCode]),[['5P','LEN'],['1ESO','GP']]);
for(const course of ['5P','6P'])assert.ok(!subjects(course).includes('GP'));
