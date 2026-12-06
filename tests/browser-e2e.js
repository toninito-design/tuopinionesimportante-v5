import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {d,identity,normalize} from '../core/dictionary.js';
export async function runE2E(page){
 const course='2ESO',qs=d.courses[course],q=k=>qs.find(x=>x.code===k),groupOption=q('GRUPO').options[0],id=identity(course,groupOption);
 const source=d.mappings.find(m=>m.Curso===course&&m['Código destino']==='ENG_PD01');
 const code=Object.values(source).find(v=>typeof v==='string'&&q(v)&&v.endsWith('_PD01'));
 const context=['L2_SEL','ITIN','IT_CONF','MOD','G_QUI','GO00'].filter(k=>q(k));
 const option=(k,n)=>q(k).options.find(v=>normalize(q(k),v).value===n);
 const codes=['GRUPO',...context,code,'TU01','TU02','TU03','TU04','TU05'];
 const lines=[['DEMO_ID',...codes.map(k=>'['+k+']')],...Array.from({length:10},(_,i)=>['DEMO-'+i,groupOption,...context.map(k=>q(k).options[0]),option(code,i<8?4:2),...Array(5).fill(option('TU03',i<8?4:2))])];
 const csv=lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\n');
 const root=page.locator('#content'),nav=async name=>page.locator('#nav').getByRole('button',{name,exact:true}).click(),btn=name=>root.getByRole('button',{name,exact:true}),sel=i=>root.locator('select').nth(i);
 await nav('Convocatorias e incidencias');await root.getByLabel('Código').fill('DEMO-E2E');await root.getByLabel('Curso académico').fill('2026/27');await root.getByLabel('Descripción ficticia').fill('TEST');await btn('Añadir').click();await root.getByText('Registro TEST añadido.',{exact:true}).waitFor();
 await nav('Configuración docente');await root.getByLabel('Convocatoria').selectOption('DEMO-E2E');await root.getByLabel('Curso',{exact:true}).selectOption(course);await root.getByLabel('Materia').selectOption('ENG');await root.getByLabel('Grupo').fill(id.GRUPO_REF);await root.getByLabel('Nivel').selectOption(id.ENG_NIVEL);await root.getByLabel('Docente ficticio').fill('DEMO-T1');await btn('Añadir').click();await root.getByText('Registro TEST añadido.',{exact:true}).waitFor();
 await nav('Centro de importaciones');await sel(0).selectOption('DEMO-E2E');await sel(1).selectOption(course);await root.locator('input[type=file]').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await btn('Prevalidar archivo TEST').click();await root.getByText('Registros preparados: 60',{exact:true}).waitFor();await btn('Conservar lote TEST en sesión').click();await root.getByText('Lote temporal: 60 registros',{exact:true}).waitFor();
 await nav('Participación');await sel(0).selectOption('DEMO-E2E');await sel(1).selectOption(course);await sel(2).selectOption(id.GRUPO_REF);await root.locator('input[type=number]').fill('20');await btn('Guardar censo TEST').click();await root.getByText('50.0 %',{exact:true}).waitFor();
 await nav('Dashboard ejecutivo');await root.getByText('Acción tutorial: 80.0 %',{exact:true}).waitFor();
 await nav('Evaluación individual y comparativas');await root.getByText('Favorabilidad: 80.0 % · Media: 3.60 / 4 · n=10',{exact:true}).waitFor();
 await nav('Informes y copias');await sel(0).selectOption('participation');await sel(1).selectOption('DEMO-E2E');const download=page.waitForEvent('download');await btn('Exportar CSV').click();const exported=await download;assert.equal(exported.suggestedFilename(),'V5-TEST-participation.csv');const exportedText=await readFile(await exported.path(),'utf8');assert.ok(exportedText.includes(['2ESO',id.GRUPO_REF,20,10,10,50,'—'].map(v=>'"'+v+'"').join(';')),'CSV debe reflejar censo y participación');
 await nav('Participación');await sel(1).selectOption(course);await sel(2).selectOption(id.GRUPO_REF);await root.locator('input[type=number]').fill('9');await btn('Guardar censo TEST').click();await root.getByText('Envíos superiores al censo',{exact:true}).waitFor();await root.getByText('No disponible',{exact:true}).waitFor();await nav('Centro de importaciones');page.once('dialog',dialog=>dialog.accept());await btn('Anular lote').click();await root.getByText(/annulled/).waitFor();await nav('Dashboard ejecutivo');await root.getByText('Importa primero un lote TEST.',{exact:true}).waitFor();
 await nav('Participación');await root.getByText('No disponible',{exact:true}).waitFor();console.log('PASS: E2E configuration, CSV, census, evidence, export, annulment');
}
