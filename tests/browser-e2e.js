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
 await nav('Centro de importaciones');await sel(0).selectOption('DEMO-E2E');await sel(1).selectOption(course);await root.locator('input[type=file]').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await btn('Prevalidar archivo TEST').click();await root.getByText('Registros preparados: 60',{exact:true}).waitFor();await sel(1).selectOption('1ESO');assert.equal(await btn('Conservar lote TEST en sesión').count(),0,'Cambiar curso invalida prevalidación');await sel(1).selectOption(course);await btn('Prevalidar archivo TEST').click();await root.getByText('Registros preparados: 60',{exact:true}).waitFor();await btn('Conservar lote TEST en sesión').click();await root.getByText('Lote temporal: 60 registros',{exact:true}).waitFor();
 await nav('Participación');await sel(0).selectOption('DEMO-E2E');await sel(1).selectOption(course);await sel(2).selectOption(id.GRUPO_REF);await root.locator('input[type=number]').fill('20');await btn('Guardar censo TEST').click();await root.getByText('50.0 %',{exact:true}).waitFor();
 await nav('Dashboard ejecutivo');await root.getByText('Acción tutorial: 80.0 %',{exact:true}).waitFor();await root.getByRole('heading',{name:'Práctica docente',exact:true}).waitFor();await sel(2).selectOption('byParticipant');await root.getByRole('cell',{name:'80.0 %',exact:true}).first().waitFor();await sel(2).selectOption('byGroup');await root.getByRole('cell',{name:'80.0 %',exact:true}).first().waitFor();
 await nav('Evaluación individual y comparativas');await root.getByText('Favorabilidad: 80.0 % · Media: 3.60 / 4 · n=10',{exact:true}).waitFor();await root.getByText('Comparativa: evidencia insuficiente',{exact:true}).first().waitFor();await sel(1).selectOption('target');await root.getByText('Referencia: 80.0 % · Diferencia: 0.0 pp',{exact:true}).waitFor();await root.locator('input[type=number]').fill('90');await root.locator('input[type=number]').press('Tab');await root.getByText('Referencia: 90.0 % · Diferencia: -10.0 pp',{exact:true}).waitFor();await root.getByText('Cobertura atribuida: 100.0 %',{exact:true}).waitFor();await root.getByText('Fortaleza percibida',{exact:true}).waitFor();await root.getByText('Desviación del objetivo',{exact:true}).waitFor();
 await nav('La voz del alumnado');
 await root.getByLabel('Ámbito').selectOption('subject');
 await root.getByText('Participantes con etiquetas revisadas: Protegido',{exact:true}).waitFor();
 await root.getByText('Importar y revisar etiquetas TEST',{exact:true}).click();
 const tags=lines.slice(1).map(([respondentId],i)=>({
  respondentId,mode:'TEST',campaign:'DEMO-E2E',course,group:id.GRUPO_REF,scope:'subject',
  theme:'Explicaciones',kind:'strength',reviewed:i!==0,sensitive:false
 }));
 const voiceFile=root.getByLabel('Archivo JSON de etiquetas TEST');
 const setVoiceFile=rows=>voiceFile.setInputFiles({
  name:'etiquetas.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rows))
 });
 await setVoiceFile([{...tags[0],comment:'DEMO texto'}]);
 await btn('Prevalidar etiquetas TEST').click();
 await root.getByRole('status').getByText('Archivo de etiquetas TEST inválido para esta convocatoria.').waitFor();
 assert.ok(await btn('Conservar etiquetas TEST').isDisabled());
 await setVoiceFile(tags);
 await btn('Prevalidar etiquetas TEST').click();
 await root.getByText('Etiquetas estructuradas preparadas: 10',{exact:true}).waitFor();
 await btn('Conservar etiquetas TEST').click();
 await root.getByText('Hay aportaciones pendientes o retenidas.',{exact:true}).waitFor();
 assert.equal(await root.getByText('PD01',{exact:false}).count(),0);
 await btn('Aprobar etiqueta').click();
 await root.getByText('Explicaciones · 10 participantes',{exact:true}).waitFor();
 await root.getByText('PD01 · 80.0 % favorable · n=10',{exact:true}).waitFor();
 assert.ok(!(await root.locator('section').innerText()).includes('DEMO-0'));
 await root.getByLabel('Ámbito').selectOption('course_group');
 await root.getByText('Participantes con etiquetas revisadas: Protegido',{exact:true}).waitFor();
 assert.equal(await root.getByText('PD01',{exact:false}).count(),0);
 console.log('PASS: E2E structured voice import, review, suppression and triangulation');
 await nav('Planes de acción');await root.getByText('Cobertura: 100.0 %',{exact:true}).waitFor();await btn('Revisar borrador').click();await root.getByText('Revisión humana TEST obligatoria',{exact:true}).waitFor();await root.getByLabel('Objetivo',{exact:true}).fill('DEMO objetivo');await root.getByLabel('Indicador de éxito',{exact:true}).fill('DEMO indicador');await root.getByLabel('Fecha de cumplimiento').fill('2027-01-20');await root.getByLabel('Fecha de revisión').fill('2027-01-30');await root.getByLabel('Confirmo el contraste profesional').check();await root.getByLabel('Nivel',{exact:true}).selectOption('Liderazgo');await btn('Revisar borrador').click();await root.getByText('Evidencia independiente obligatoria',{exact:true}).waitFor();await root.getByLabel('Evidencia independiente de transferencia').fill('DEMO formación');await btn('Revisar borrador').click();await root.getByText('Borrador revisado · Liderazgo · revisión 2027-01-30 · No guardado',{exact:true}).waitFor();
 await nav('Informes y copias');await sel(0).selectOption('executive');await sel(1).selectOption('DEMO-E2E');await sel(4).selectOption('byParticipant');const executiveDownload=page.waitForEvent('download');await btn('Exportar CSV').click();const executiveText=await readFile(await (await executiveDownload).path(),'utf8');assert.ok(executiveText.includes('"Ponderación";"byParticipant"'));assert.ok(executiveText.split(/\r?\n/).some(line=>line.includes('"PD01"')&&line.endsWith('"80";"3.6";"10";"10"')),'CSV ejecutivo debe coincidir con dashboard');await sel(0).selectOption('participation');await sel(1).selectOption('DEMO-E2E');const download=page.waitForEvent('download');await btn('Exportar CSV').click();const exported=await download;assert.equal(exported.suggestedFilename(),'V5-TEST-participation.csv');const exportedText=await readFile(await exported.path(),'utf8');assert.ok(exportedText.includes(['2ESO',id.GRUPO_REF,20,10,10,50,'—'].map(v=>'"'+v+'"').join(';')),'CSV debe reflejar censo y participación');
 await nav('Participación');await sel(1).selectOption(course);await sel(2).selectOption(id.GRUPO_REF);await root.locator('input[type=number]').fill('9');await btn('Guardar censo TEST').click();await root.getByText('Envíos superiores al censo',{exact:true}).waitFor();await root.getByText('No disponible',{exact:true}).waitFor();await nav('Centro de importaciones');page.once('dialog',dialog=>dialog.accept());await btn('Anular lote').click();await root.locator('p').filter({hasText:' · annulled · '}).waitFor();await nav('Dashboard ejecutivo');await root.getByText('Importa primero un lote TEST.',{exact:true}).waitFor();
 await nav('Participación');await root.getByText('No disponible',{exact:true}).waitFor();console.log('PASS: E2E configuration, CSV, census, evidence, export, annulment');
 await nav('Centro de importaciones');await sel(1).selectOption(course);
 const altered=lines.map(r=>[...r]);altered[1][altered[1].length-1]='TEST_INVALID';
 const bad=altered.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\n');
 const input=root.locator('input[type=file]');
 await input.setInputFiles({name:'incidencias.csv',mimeType:'text/csv',buffer:Buffer.from(bad)});
 await btn('Prevalidar archivo TEST').click();await root.getByText('Registros preparados: 59',{exact:true}).waitFor();
 await root.getByText('Detalle de incidencias (primeras 200)',{exact:true}).click();
 const decision=root.locator('details label').filter({hasText:'Fila 2 · invalid · TU05'}).locator('select');
 await decision.selectOption('correct');assert.ok(await btn('Conservar lote TEST en sesión').isDisabled());
 await decision.selectOption('exclude');assert.ok(await btn('Conservar lote TEST en sesión').isEnabled());
 await root.getByText(/Filas excluidas: 1 · Registros conservables: 54/).waitFor();
 await page.evaluate(()=>{const original=File.prototype.arrayBuffer;let release;window.__testRelease=()=>release();File.prototype.arrayBuffer=async function(){File.prototype.arrayBuffer=original;await new Promise(r=>release=r);return original.call(this);};});
 await btn('Prevalidar archivo TEST').click();await page.waitForFunction(()=>document.querySelector('#content button:disabled')!==null);
 await input.setInputFiles({name:'nuevo.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
 await page.evaluate(()=>window.__testRelease());await page.waitForFunction(()=>[...document.querySelectorAll('#content button')].some(b=>b.textContent==='Prevalidar archivo TEST'&&!b.disabled));
 assert.equal(await btn('Conservar lote TEST en sesión').count(),0,'Lectura obsoleta no debe permitir confirmar');
 await btn('Prevalidar archivo TEST').click();await root.getByText('Registros preparados: 60',{exact:true}).waitFor();
 console.log('PASS: interactive review and stale file protection');
}
