function pdfString(text){
 // The built-in PDF fonts use WinAnsi. Octal escapes keep the PDF byte offsets ASCII.
 const replacements={'€':128,'–':150,'—':151,'−':45,'‘':145,'’':146,'“':147,'”':148,'…':133,'≥':62};
 return '('+Array.from(text).map(char=>{
  if(char==='\\'||char==='('||char===')')return '\\'+char;
  const code=replacements[char]??char.charCodeAt(0);
  return code<32||code>255?'?':code>126?'\\'+code.toString(8).padStart(3,'0'):char;
 }).join('')+')';
}

export function textPdf(render){
 const context=document.createElement('canvas').getContext('2d');
 const pages=[[]];
 let y=794;
 function line(text,{size=10,bold=false,color='0.14 0.11 0.14',after=0}={}){
  context.font=(bold?'bold ':'')+size+'px Arial';
  let current='';
  for(const word of text.split(/\s+/)){
   const combined=current?current+' '+word:word;
   if(current&&context.measureText(combined).width>490){
    draw(current);
    current=word;
   }else current=combined;
  }
  if(current)draw(current);
  y-=after;
  function draw(content){
   if(y<55){pages.push([]);y=794;}
   pages.at(-1).push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 48 '+y+' Td '+pdfString(content)+' Tj ET');
   y-=size+3;
  }
 }
 render(line);
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
 ];
 for(const [index,lines] of pages.entries()){
  const stream=lines.join('\n')+'\n';
  objects.push(
   '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+index*2)+' 0 R >>',
   '<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'
  );
 }
 let pdf='%PDF-1.4\n';
 const offsets=[0];
 for(const [index,object] of objects.entries()){
  offsets.push(pdf.length);
  pdf+=(index+1)+' 0 obj\n'+object+'\nendobj\n';
 }
 const xref=pdf.length;
 pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n';
 for(const offset of offsets.slice(1))pdf+=String(offset).padStart(10,'0')+' 00000 n \n';
 return new Blob([pdf+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n'],{type:'application/pdf'});
}

export function downloadPdf(pdf,filename){
 const url=URL.createObjectURL(pdf);
 const link=document.createElement('a');
 link.href=url;
 link.download=filename;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
