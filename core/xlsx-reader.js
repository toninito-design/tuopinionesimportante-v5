// Restricted XLSX reader: ZIP central directory, bounded inflation, no external links.
export async function readXlsx(buffer){
 const bytes=new Uint8Array(buffer),v=new DataView(buffer);
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){end=i;break;}
 if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error('ZIP inválido o multidisco');
 const count=v.getUint16(end+10,true);if(count>1000)throw Error('Demasiadas entradas');
 let pos=v.getUint32(end+16,true),total=0;const entries=new Map(),decoder=new TextDecoder();
 for(let i=0;i<count;i++){
 if(pos+46>bytes.length||v.getUint32(pos,true)!==0x02014b50)throw Error('Directorio ZIP inválido');
 const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),plain=v.getUint32(pos+24,true),n=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),offset=v.getUint32(pos+42,true);
 const name=decoder.decode(bytes.slice(pos+46,pos+46+n));pos+=46+n+extra+comment;total+=plain;
 if(total>30000000||flags&1||entries.has(name)||offset+30>bytes.length)throw Error('ZIP no permitido');
 if(v.getUint32(offset,true)!==0x04034b50)throw Error('Entrada ZIP inválida');
 const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);
 if(start+size>bytes.length)throw Error('Entrada truncada');
 entries.set(name,{method,plain,start,size});
 }
 async function xml(name){
 const e=entries.get(name);if(!e)throw Error('Parte XLSX ausente: '+name);
 let data=bytes.slice(e.start,e.start+e.size);
 if(e.method===8){const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>e.plain||n>30000000)throw Error('Descompresión excedida');chunks.push(value);}}finally{await reader.cancel();}data=new Uint8Array(n);let p=0;for(const c of chunks){data.set(c,p);p+=c.length;}}
 else if(e.method!==0)throw Error('Compresión no admitida');
 if(data.length!==e.plain)throw Error('Tamaño ZIP incorrecto');
 const raw=decoder.decode(data);if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('XML no permitido');
 const doc=new DOMParser().parseFromString(raw,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('XML inválido');return doc;
 }
 const nodes=(n,t)=>Array.from(n.getElementsByTagNameNS('*',t));
 const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
 const strings=entries.has('xl/sharedStrings.xml')?nodes(await xml('xl/sharedStrings.xml'),'si').map(n=>nodes(n,'t').map(t=>t.textContent).join('')):[];
 const sheets=[];
 for(const sheet of nodes(book,'sheet')){
 const rid=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
 const rel=nodes(rels,'Relationship').find(r=>r.getAttribute('Id')===rid);
 if(!rel||rel.getAttribute('TargetMode')==='External')throw Error('Hoja externa no admitida');
 const target=rel.getAttribute('Target'),path=target.startsWith('/')?target.slice(1):'xl/'+target;
 if(!/^xl\/worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(path))throw Error('Ruta de hoja no admitida');
 sheets.push({name:sheet.getAttribute('name'),async rows(){
 const doc=await xml(path),rows=[];let width=0;
 for(const row of nodes(doc,'row')){
 const index=Number(row.getAttribute('r'));if(!Number.isInteger(index)||index<1||index>20000||rows[index-1])throw Error('Fila fuera de límites');
 const cells=[];for(const c of nodes(row,'c')){
 const match=/^([A-Z]+)([0-9]+)$/.exec(c.getAttribute('r'));if(!match||Number(match[2])!==index)throw Error('Referencia inválida');
 let col=0;for(const ch of match[1])col=col*26+ch.charCodeAt(0)-64;if(col>512||Object.hasOwn(cells,col-1))throw Error('Columna fuera de límites');
 if(nodes(c,'f').length)throw Error('No se admiten fórmulas');
 const type=c.getAttribute('t'),value=nodes(c,'v')[0]?.textContent??'';
 if(type==='s'&&value!==''&&(!/^\d+$/.test(value)||Number(value)>=strings.length))throw Error('Cadena compartida inválida');
 cells[col-1]=type==='s'&&value!==''?strings[Number(value)]:type==='inlineStr'?nodes(c,'t').map(t=>t.textContent).join(''):value;
 width=Math.max(width,col);
 }rows[index-1]=cells;
 }
 if(rows.length*width>2000000)throw Error('Hoja demasiado grande');
 return Array.from({length:rows.length},(_,i)=>Array.from({length:width},(_,j)=>rows[i]?.[j]??''));
 }});
 }
 return sheets;
}
