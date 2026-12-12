import {classifyAnswer} from './indicator-semantics.js';
import {d,testRow} from './dictionary.js';
import {evaluate} from './curriculum.js';
import {templates} from './action-proposals.js';
export function parseCSV(text,delimiter=';'){
 if(![';',',','\t'].includes(delimiter))throw Error('Separador inválido');
 const rows=[];let row=[],cell='',quoted=false,closed=false;
 for(const ch of String(text).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')){
 if(quoted){if(ch==='"'){quoted=false;closed=true;}else cell+=ch;continue;}
 if(closed&&ch==='"'){cell+='"';quoted=true;closed=false;continue;}
 if(closed&&ch!==delimiter&&ch!=='\n')throw Error('CSV inválido');
 if(ch==='"'){if(cell)throw Error('CSV inválido');quoted=true;continue;}
 if(ch===delimiter||ch==='\n'){row.push(cell);cell='';closed=false;if(ch==='\n'){rows.push(row);row=[];}}else cell+=ch;
 }
 if(quoted)throw Error('Comillas sin cerrar');
 if(row.length||cell||closed){row.push(cell);rows.push(row);}
 return rows;
}
export function resolveTeacher(assignments,key){
 const matches=assignments.filter(a=>['campaign','course','group','subjectCode','level'].every(k=>(a[k]??null)===(key[k]??null)));
 return matches.length===1&&typeof matches[0].teacher==='string'&&matches[0].teacher.trim()?matches[0].teacher:null;
}
// Staging only. No persistence or promotion to production.
export function stageImport({course,campaign,mode,headers,rows,assignments=[],participantColumn=0,localForms=false}){
 if(!d.courses[course]||!campaign||!['TEST','REAL'].includes(mode))throw Error('Contexto inválido');
 if(!Number.isInteger(participantColumn)||participantColumn<0||participantColumn>=headers.length)throw Error('Columna de identificador inválida');
 const records=[],issues=[],submissions=[],answerStates=[];
 const ids=new Map();for(const cells of rows){const id=String(cells[participantColumn]??'').trim();if(id)ids.set(id,(ids.get(id)||0)+1);}
 rows.forEach((cells,index)=>{
 const issue=(reason,code)=>issues.push({row:index+2,reason,code});
 if(cells.length!==headers.length){issue('COLUMN_COUNT');return;}
 const respondentId=String(cells[participantColumn]??'').trim();
 if(!respondentId){issue('MISSING_ID');return;}
 if(ids.get(respondentId)>1){issue('DUPLICATE_PARTICIPANT');return;}
 const parsed=testRow(course,headers.map((h,i)=>[h,cells[i]]),mode);
 for(const x of parsed.issues)issue(x.reason,x.code);
 if(parsed.blocked.some(c=>['GRUPO','ITIN','IT_CONF','MOD','G_QUI','L2_SEL','GO00'].includes(c))){issue('CONTEXT_DUPLICATE');return;}
 const result=evaluate(course,parsed.row),identity=result.context.identity;
 if(!identity||result.context.issues.length){issue('CONTEXT_REVIEW');return;}
 submissions.push({campaign,course,group:identity.GRUPO_REF,mode,respondentId});
 for(const a of result.answers){
 const mappings=d.mappings.filter(m=>m.Curso===course&&m['Código Forms']===a.code&&Object.hasOwn(templates,m['Código destino'].split('_').at(-1)));if(mappings.length){const state=classifyAnswer(a,{blocked:parsed.blocked.includes(a.code)});const attribution=[];
 for(const dest of new Set(mappings.map(m=>m['Código destino']))){
 const suffix=dest.split('_').at(-1);if(suffix.startsWith('TU'))continue;
 const subjectCode=dest.slice(0,-suffix.length-1),level=course.endsWith('P')?null:subjectCode==='ENG'?identity.ENG_NIVEL:subjectCode==='SPE'?identity.SPE_NIVEL:null;
 const teacher=resolveTeacher(assignments,{campaign,course,group:identity.GRUPO_REF,subjectCode,level});
 if(!teacher||(['ENG','SPE'].includes(subjectCode)&&!course.endsWith('P')&&!['A','B','C'].includes(level)))continue;
 const attributedState=a.destinations.includes(dest)?state:state==='review'?'review':'not_applicable';
 attribution.push({code:dest,teacher,level,state:attributedState});
 }
 answerStates.push({campaign,course,group:identity.GRUPO_REF,mode,respondentId,code:a.code,state,present:Object.hasOwn(parsed.row,a.code),attribution});}
 if(parsed.blocked.includes(a.code))continue;
 if(a.status!=='valid'){if(['invalid','missing','review','unexpected_answer'].includes(a.status))issue(a.status,a.code);continue;}
 if(!Number.isInteger(a.value)||a.value<1||a.value>4)continue;
 for(const code of new Set(a.destinations)){
 const suffix=code.split('_').at(-1);
 if(!Object.hasOwn(templates,suffix))continue;
 const group=identity.GRUPO_REF,base={campaign,course,group,mode,respondentId,code,value:a.value,status:'valid'};
 if(/^TU0[1-5]$/.test(code)){records.push({...base,scope:'course_group'});continue;}
 if(suffix.startsWith('TU'))continue;
 const subjectCode=code.slice(0,-suffix.length-1);
 const level=subjectCode==='ENG'?identity.ENG_NIVEL:subjectCode==='SPE'?identity.SPE_NIVEL:null;
 if(['ENG','SPE'].includes(subjectCode)&&!course.endsWith('P')&&!['A','B','C'].includes(level)){issue('LEVEL_REVIEW',code);continue;}
 const teacher=resolveTeacher(assignments,{campaign,course,group,subjectCode,level});
 if(!teacher&&!(localForms&&mode==='TEST')){issue('ASSIGNMENT_REVIEW',code);continue;}
 records.push({...base,scope:'subject',teacher,level});
 }
 }
 });
 return {records,issues,submissions,answerStates,mode,staged:true};
}
