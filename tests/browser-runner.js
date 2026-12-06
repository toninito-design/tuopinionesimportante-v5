import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.');
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root+sep))throw Error('Path');const data=await readFile(path);res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.html'?'text/html':'text/plain');res.end(data);}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/tests/browser-xlsx.html');await page.waitForFunction(()=>/^(PASS|FAIL)/.test(document.querySelector('#result').textContent));const result=await page.locator('#result').innerText();console.log(result);if(!result.startsWith('PASS')||errors.length)throw Error(result+' '+errors.join('; '));}finally{await browser?.close();await new Promise(r=>server.close(r));}
