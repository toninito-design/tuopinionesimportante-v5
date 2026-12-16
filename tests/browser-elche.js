import assert from 'node:assert/strict';

export async function runElche(page) {
 const home = page.url();
 await page.locator('.center-card').filter({hasText:'Devesa Elche'}).click();
 const root = page.locator('#content');
 await page.getByText('Centro activo · Devesa Elche',{exact:true}).waitFor();
 const nav = page.locator('#nav');
 await nav.getByRole('button',{name:'Convocatorias e incidencias',exact:true}).click();
 await root.getByLabel('Código').fill('DEMO-ELCHE');
 await root.getByLabel('Curso académico').fill('2026/27');
 await root.getByLabel('Descripción ficticia').fill('Prueba Elche');
 await root.getByRole('button',{name:'Añadir',exact:true}).click();
 await root.getByText('Registro añadido.',{exact:true}).waitFor();
 await nav.getByRole('button',{name:'Centro de importaciones',exact:true}).click();

 const cases = [
  ['1ESO','Grupo C – Nivel 4 / Class C – Level 4','CAM','', 'FYQ'],
  ['2ESO','Grupo B – Nivel 4','TMA','', 'SCI'],
  ['3ESO','Grupo A – Nivel 3','CAM','', 'ART'],
  ['4ESO','Grupo B – Nivel 2','LATBIO','Ciencias Sociales / Social Sciences','MUS'],
  ['1BAC','Grupo B / Class B','FYQ','Ciencias Tecnológicas (Dibujo Técnico + Física + Química) / Technological Sciences (Technical Drawing)','FIS'],
  ['2BAC','A','ENG','', 'SPE']
 ];
 for (const [course, group, subject, route, removed] of cases) {
  const result = await page.evaluate(async ({course,group,subject,route,removed}) => {
   const {d,identity,question} = await import('../core/dictionary.js');
   const {prepareLocalForms} = await import('../core/forms-local.js');
   const {createReview} = await import('../core/import-review.js');
   const {createTestStore} = await import('../core/test-store.js');
   const campaign = 'DEMO-ELCHE';
   const headers = ['ID', ...d.courses[course].map(q => '['+q.code+']')];
   const row = ['1', ...d.courses[course].map(q => {
    if (q.code === 'GRUPO') return group;
    if (q.code === subject+'_PD01') return q.options[0];
    if (q.code === 'ITIN' || q.code === 'IT_CONF') return route;
    return '';
   })];
   const data = await prepareLocalForms(headers,[row],course,campaign);
   const preview = createReview({...data,course,campaign,mode:'TEST',localForms:true}).preview();
   const record = preview.records.find(r => r.code === subject+'_PD01');
   const store = createTestStore();
   const summary = store.commit({...preview,id:'DEMO-TEST',campaign,source:{course,sheet:0,hash:'a'.repeat(64),localForms:true}});
   return {group:record?.group,level:record?.level,removed:!!question(course,removed+'_PD01'),submitted:summary.submitted,identity:identity(course,group)};
  }, {course,group,subject,route,removed});
  assert.equal(result.removed,false,course);
  assert.equal(result.submitted,1,course);
  assert.equal(result.group,result.identity.GRUPO_REF,course);
  assert.equal(result.level,subject==='CAM' ? result.identity.CAM_NIVEL : null,course);
 }

 await root.locator('.import-fields select').nth(1).selectOption('1ESO');
 await root.getByLabel('Archivo de resultados').setInputFiles({
  name:'elche-1eso.csv',mimeType:'text/csv',
  buffer:Buffer.from('ID,[GRUPO],[CAM_PD01],[ENG_PD01]\n1,Grupo C – Nivel 4,Nada / Not at all,Nada / Not at all\n')
 });
 await root.getByRole('button',{name:'Prevalidar archivo'}).click();
 await root.getByText('Configuración de prevalidación: Devesa Elche · 1ESO',{exact:true}).waitFor();
 await root.getByRole('button',{name:'Guardar importación'}).click();
 await root.getByText(/elche-1eso.*2 registros/).waitFor();
 await page.locator('#archive-status').getByText('Cambios guardados en este navegador').waitFor();
 await page.reload();
 await root.locator('.import-fields select').first().getByRole('option',{name:'DEMO-ELCHE'}).waitFor({state:'attached'});
 assert.deepEqual(await page.evaluate(async ()=>(await indexedDB.databases()).map(x=>x.name)),['v5-archivo-local-elche']);
 await page.goto(home);
 await page.locator('.center-card').filter({hasText:'Julio Verne School'}).click();
 await root.getByText('Crea una convocatoria para agrupar los archivos e informes.').waitFor();
 await page.goto(home);
 console.log('PASS: Elche curriculum, local import, persistence and center isolation');
}
