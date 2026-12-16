import {readXlsx} from '../core/xlsx-reader.js';
const enc=new TextEncoder();
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const parts={
 'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="TEST A" sheetId="1" r:id="r1"/><sheet name="TEST B" sheetId="2" r:id="r2"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>',
 'xl/sharedStrings.xml':`<sst xmlns="${ns}"><si><t>DEMO_ID</t></si><si><t>DEMO-1</t></si></sst>`,
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>[TU03]</t></is></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" t="s"/><c r="C2"><v>4</v></c></row></sheetData></worksheet>`,
 'xl/worksheets/sheet2.xml':`<worksheet xmlns="${ns}"><sheetData><row r="1"><c r="A1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>`
};
async function zip(method){
 const chunks=[],central=[];let offset=0;
 const header=n=>{const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,u16:(p,x)=>v.setUint16(p,x,true),u32:(p,x)=>v.setUint32(p,x,true)};};
 for(const [name,xml] of Object.entries(parts)){const n=enc.encode(name),raw=enc.encode(xml),data=method?new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()):raw;
 const l=header(30);l.u32(0,0x04034b50);l.u16(4,20);l.u16(8,method);l.u32(18,data.length);l.u32(22,raw.length);l.u16(26,n.length);
 const c=header(46);c.u32(0,0x02014b50);c.u16(6,20);c.u16(10,method);c.u32(20,data.length);c.u32(24,raw.length);c.u16(28,n.length);c.u32(42,offset);chunks.push(l.b,n,data);central.push(c.b,n);offset+=30+n.length+data.length;}
 const e=header(22);e.u32(0,0x06054b50);e.u16(8,Object.keys(parts).length);e.u16(10,Object.keys(parts).length);e.u32(12,central.reduce((a,b)=>a+b.length,0));e.u32(16,offset);return new Blob([...chunks,...central,e.b]).arrayBuffer();
}
try{for(const method of [0,8]){const sheets=await readXlsx(await zip(method));if(sheets.length!==2||JSON.stringify(await sheets[0].rows())!==JSON.stringify([['DEMO_ID','','[TU03]'],['DEMO-1','','4']]))throw Error('Lectura incorrecta');let rejected=false;try{await sheets[1].rows();}catch(e){rejected=/fórmulas/.test(e.message);}if(!rejected)throw Error('Fórmula no rechazada');}document.querySelector('#result').textContent='PASS: stored, deflate, shared strings, inline, sparse cells, sheets, formula rejection';}catch(e){document.querySelector('#result').textContent='FAIL: '+e.message;throw e;}
