import {isFormsHeader} from './forms-local.js';
import {d,codeOf,inspectHeaders} from './dictionary.js';
export function detectHeaders(headers){
 const codes=new Set(headers.map(codeOf).filter(Boolean));
 const candidates=Object.keys(d.courses).map(course=>{const audit=inspectHeaders(course,headers);return {course,matched:codes.size-new Set(audit.unknown).size,...audit};}).sort((a,b)=>b.matched-a.matched||a.unknown.length-b.unknown.length);
 const compatible=candidates.filter(c=>c.matched>0&&c.unknown.length===0);
 return {candidates,compatible:compatible.map(c=>c.course),suggested:compatible.length===1?compatible[0].course:null,participantColumn:headers.indexOf('DEMO_ID'),codedColumns:codes.size};
}
export function detectCSV(text,parse){
 const candidates=[';',',','\t'].flatMap(delimiter=>{try{const [headers,...rows]=parse(text,delimiter);if(!headers||headers.length<2||!(headers.includes('DEMO_ID')||isFormsHeader(headers))||!headers.some(codeOf))return [];return [{delimiter,headers,rows,consistent:rows.every(r=>r.length===headers.length)}];}catch{return [];}});
 if(candidates.length!==1)throw Error('Separador ambiguo o encabezados no reconocidos');
 return candidates[0];
}
