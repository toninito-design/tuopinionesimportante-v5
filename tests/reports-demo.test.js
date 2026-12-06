import assert from 'node:assert/strict';
import {reportDemo,reportCSV} from '../core/reports-demo.js';
for(const type of ['executive','stage','tutorial','participation','trends']){
 const r=reportDemo({type,stage:'ESO'});
 assert.equal(r.mode,'TEST');assert.ok(r.body.length);assert.ok(r.body.every(row=>row.length===r.headers.length));assert.ok(reportCSV(r).includes('Datos sintéticos'));assert.ok(!reportCSV(r).includes('respondentId'));
}
assert.equal(reportDemo({type:'participation',stage:'ESO'}).body.length,1);
assert.throws(()=>reportDemo({type:'trends',campaign:'DEMO-1'}));
assert.throws(()=>reportDemo({type:'individual'}));
assert.throws(()=>reportCSV({mode:'REAL'}));
assert.ok(reportCSV({mode:'TEST',notice:'TEST',campaign:'DEMO-1',stage:'ESO',headers:['x'],body:[['=1+1']]}).includes("'=1+1"));
console.log('OK: TEST reports');
