import {runE2E} from './browser-e2e.js';
import {runSecureReports} from './browser-secure-reports.js';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.');
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root+sep))throw Error('Path');const data=await readFile(path);res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.html'?'text/html':extname(path)==='.css'?'text/css':extname(path)==='.pdf'?'application/pdf':'text/plain');res.end(data);}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/tests/browser-xlsx.html');await page.waitForFunction(()=>/^(PASS|FAIL)/.test(document.querySelector('#result').textContent));const result=await page.locator('#result').innerText();console.log(result);if(!result.startsWith('PASS')||errors.length)throw Error(result+' '+errors.join('; '));await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');const links=page.locator('.center-card');if((await links.locator('strong').allTextContents()).join('|')!=='Devesa Elche|Julio Verne School|Devesa Carlet')throw Error('Orden de centros incorrecto');await page.waitForFunction(()=>[...document.querySelectorAll('.center-card img')].every(img=>img.complete&&img.naturalWidth>0));for(const center of ['Devesa Elche','Devesa Carlet']){await links.filter({hasText:center}).click();await page.locator('#center-notice').getByText(new RegExp(center)).waitFor();if(await page.locator('#center-workspace').isVisible())throw Error('Centro pendiente habilitado');if((await page.evaluate(()=>indexedDB.databases())).length)throw Error('Un centro pendiente abrió el archivo local');}await links.filter({hasText:'Julio Verne School'}).click();await page.getByText('Centro activo · Julio Verne School',{exact:true}).waitFor();await page.locator('#nav button').first().waitFor();const nav=page.locator('#nav button');if(await nav.count()!==21)throw Error('Navegación incompleta');for(const name of await nav.allTextContents()){await page.locator('#nav').getByRole('button',{name,exact:true}).click();if(/\bTEST\b/i.test(await page.locator('#content').innerText()))throw Error('Etiqueta interna visible en '+name);if(await page.locator('#content h2').first().innerText()!==name)throw Error('Módulo no disponible: '+name);}if(errors.length)throw Error(errors.join('; '));console.log('PASS: navigation across 21 modules');const docs=page.locator('#content');await docs.getByRole('button',{name:'Consultar PDF · Preguntas globales',exact:true}).click();if(!(await docs.locator('iframe').getAttribute('src')).endsWith('/preguntas-globales.pdf'))throw Error('Vista previa incorrecta');await docs.getByRole('button',{name:'Cerrar consulta'}).click();const pdf=page.waitForEvent('download');await docs.getByRole('link',{name:'Descargar PDF · Preguntas globales',exact:true}).click();const file=await pdf;if(file.suggestedFilename()!=='preguntas-globales.pdf'||!(await readFile(await file.path())).subarray(0,4).equals(Buffer.from('%PDF')))throw Error('Descarga del tutorial incorrecta');const imports=docs.locator('section').filter({has:page.getByRole('heading',{name:'Importación encuestas en la V5',exact:true})});
await imports.getByRole('button',{name:'Consultar PDF · Importar encuestas en la V5'}).click();
const url=await docs.locator('iframe').getAttribute('src');
if(!url.endsWith('/importacion-encuestas-v5.pdf')||!(await page.request.get(url)).ok())throw Error('Consulta incorrecta');
await docs.getByRole('button',{name:'Cerrar consulta'}).click();
const print=imports.getByRole('link',{name:'Abrir para imprimir · Importar encuestas en la V5'});
if(await print.getAttribute('href')!==url||await print.getAttribute('target')!=='_blank')throw Error('Impresión incorrecta');
const importedPdf=page.waitForEvent('download');
await imports.getByRole('link',{name:'Descargar PDF · Importar encuestas en la V5'}).click();
if((await importedPdf).suggestedFilename()!=='importacion-encuestas-v5.pdf')throw Error('Descarga incorrecta');
console.log('PASS: consulta, descarga y enlace de impresión de la guía de importación');
const analysis=docs.locator('section').filter({has:page.getByRole('heading',{name:'Tutoriales módulo de análisis',exact:true})});
const analysisCards=analysis.locator('article');
if(await analysisCards.count()!==10)throw Error('Guías de análisis incompletas');
for(const card of await analysisCards.all()){
 const download=card.getByRole('link',{name:/Descargar PDF/});
 const print=card.getByRole('link',{name:/Abrir para imprimir/});
 const url=await download.getAttribute('href');
 if(await print.getAttribute('href')!==url||await print.getAttribute('target')!=='_blank')throw Error('Impresión incorrecta: '+url);
 if(!(await (await page.request.get(url)).body()).subarray(0,4).equals(Buffer.from('%PDF')))throw Error('Guía no disponible: '+url);
 await card.getByRole('button',{name:/Consultar PDF/}).click();
 if(await docs.locator('iframe').getAttribute('src')!==url)throw Error('Consulta incorrecta: '+url);
 await docs.getByRole('button',{name:'Cerrar consulta'}).click();
}
console.log('PASS: diez guías de análisis con consulta, descarga e impresión');
const followUp=docs.locator('section').filter({has:page.getByRole('heading',{name:'Tutoriales de seguimiento pedagógico',exact:true})});
const followUpCards=followUp.locator('article');
if(await followUpCards.count()!==4)throw Error('Guías de seguimiento incompletas');
for(const card of await followUpCards.all()){
 const download=card.getByRole('link',{name:/Descargar PDF/});
 const print=card.getByRole('link',{name:/Abrir para imprimir/});
 const url=await download.getAttribute('href');
 if(await print.getAttribute('href')!==url||await print.getAttribute('target')!=='_blank')throw Error('Impresión incorrecta: '+url);
 await card.getByRole('button',{name:/Consultar PDF/}).click();
 if(await docs.locator('iframe').getAttribute('src')!==url)throw Error('Consulta incorrecta: '+url);
 await docs.getByRole('button',{name:'Cerrar consulta'}).click();
 const saved=page.waitForEvent('download');
 await download.click();
 const result=await saved;
 if(!url.endsWith('/'+result.suggestedFilename())||!(await readFile(await result.path())).subarray(0,4).equals(Buffer.from('%PDF')))throw Error('Descarga incorrecta: '+url);
}
await runE2E(page);await runSecureReports(page);if(errors.length)throw Error(errors.join('; '));}finally{await browser?.close();await new Promise(r=>server.close(r));}
