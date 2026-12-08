import {runE2E} from './browser-e2e.js';
import {runSecureReports} from './browser-secure-reports.js';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.');
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root+sep))throw Error('Path');const data=await readFile(path);res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.html'?'text/html':extname(path)==='.css'?'text/css':'text/plain');res.end(data);}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/tests/browser-xlsx.html');await page.waitForFunction(()=>/^(PASS|FAIL)/.test(document.querySelector('#result').textContent));const result=await page.locator('#result').innerText();console.log(result);if(!result.startsWith('PASS')||errors.length)throw Error(result+' '+errors.join('; '));await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');await page.locator('#nav button').first().waitFor();const nav=page.locator('#nav button');if(await nav.count()!==20)throw Error('Navegación incompleta');for(const name of await nav.allTextContents()){await page.locator('#nav').getByRole('button',{name,exact:true}).click();if(/\bTEST\b/i.test(await page.locator('#content').innerText()))throw Error('Etiqueta interna visible en '+name);if(await page.locator('#content h2').first().innerText()!==name)throw Error('Módulo no disponible: '+name);}if(errors.length)throw Error(errors.join('; '));console.log('PASS: navigation across 20 modules');await runE2E(page);await runSecureReports(page);if(errors.length)throw Error(errors.join('; '));}finally{await browser?.close();await new Promise(r=>server.close(r));}
