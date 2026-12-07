import assert from 'node:assert/strict';
import {emptyConfiguration,addCampaign,addAssignment,subjects,campaignCode} from '../core/configuration.js';
let s=addCampaign(emptyConfiguration(),{id:'DEMO-1',year:'2026/27',label:'Prueba'});
assert.throws(()=>addCampaign(s,{id:'DEMO-1',year:'2026/27',label:'Prueba'}));
assert.ok(subjects('2ESO').includes('ENG'));
const a={campaign:'DEMO-1',course:'2ESO',group:'A',subjectCode:'ENG',level:'A',teacher:'DEMO-T1'};
s=addAssignment(s,a);
assert.throws(()=>addAssignment(s,{...a,teacher:'DEMO-T2'}));
assert.throws(()=>addAssignment(s,{...a,level:null}));
assert.equal(addAssignment(s,{...a,level:'B'}).assignments.length,2);
console.log('OK: configuration');

assert.throws(()=>addAssignment(s,{...a,group:'GRUPO-INEXISTENTE'}));
assert.throws(()=>addAssignment(s,{...a,subjectCode:'MAT',level:'A'}));

const december=addCampaign(emptyConfiguration(),{id:'diciembre 2026-1',year:'2026/27',label:'Primera recogida'});
assert.equal(december.campaigns[0].id,'DEMO-DICIEMBRE-2026');
assert.throws(()=>addCampaign(december,{id:'DICIEMBRE 2026-1',year:'2026-27',label:'Duplicada'}),/Ya existe/);
assert.equal(addCampaign(emptyConfiguration(),{id:'Nueva',year:'2026–2027',label:'Otra recogida'}).campaigns[0].year,'2026/27');

assert.equal(campaignCode(december.campaigns[0].id),'DICIEMBRE-2026');
assert.throws(()=>addCampaign(december,{id:'DICIEMBRE 2026',year:'2026/27',label:'Duplicada'}),/Ya existe/);
