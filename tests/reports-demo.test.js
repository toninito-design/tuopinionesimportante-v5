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

import {d} from '../core/dictionary.js';
import {executiveIndicators} from '../core/executive-indicators.js';
const course='2ESO',campaign='DEMO-AUDIT';
const codes=[...new Set(d.mappings.filter(m=>m.Curso===course&&m['Código destino'].endsWith('_PD01')).map(m=>m['Código destino']))];
assert.ok(codes.length>=2);
const rows=Array.from({length:30},(_,i)=>({mode:'TEST',campaign,course,stage:'ESO',group:i<10?'A':'B',respondentId:'DEMO-'+i,scope:'subject',status:'valid',code:codes[0],teacher:'DEMO-T1',value:i<10?4:2}));
rows.push(...rows.slice(0,10).map(r=>({...r,code:codes[1]})));
for(const [weight,expected] of [['byRating',50],['byParticipant',100/3],['byGroup',50]]){
 const metrics=executiveIndicators(rows,{campaign,stage:'ESO',weight});
 const r=reportDemo({type:'executive',campaign,stage:'ESO',weight,rows});
 assert.equal(metrics.length,14);
 assert.deepEqual(r.body,metrics.map(m=>[m.domain,m.code,m.label,m.favorable,m.mean,m.participants,m.ratings]));
 assert.ok(Math.abs(metrics.find(m=>m.code==='PD01').favorable-expected)<1e-9);
 assert.equal(metrics.find(m=>m.code==='PD02').favorable,null);
 assert.ok(reportCSV(r).includes('"Ponderación";"'+weight+'"'));
}
assert.ok(executiveIndicators(rows,{campaign,stage:'Primaria'}).every(m=>m.favorable===null));
assert.ok(executiveIndicators(rows.slice(0,9),{campaign}).every(m=>m.favorable===null));
assert.throws(()=>executiveIndicators([...rows,{...rows[0],mode:'REAL'}],{campaign}));
console.log('OK: shared executive calculation, unequal weights, stage filters and suppression');
