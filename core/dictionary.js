import base from '../config/diccionario-v5.js';
import {isElche} from '../config/center.js';
import {elcheDictionary,elcheIdentity} from '../config/elche.js';
export const d = isElche ? elcheDictionary(base) : base;

export function subjectLevels(course, subject) {
 if (course.endsWith('P')) return [];
 if (!isElche) return ['ENG','SPE'].includes(subject) ? ['A','B','C'] : [];
 if (subject !== 'CAM' || !course.endsWith('ESO')) return [];
 return ['1ESO','2ESO'].includes(course) ? ['1','2','3','4'] : ['1','2','3'];
}

export function subjectLevel(course, subject, groupIdentity) {
 return subjectLevels(course,subject).length ? groupIdentity[`${subject}_NIVEL`] ?? null : null;
}
export const isRetiredPrimarySubject=(course,subject)=>
 (course==='5P'||course==='6P')&&subject==='GP';
export const isRetiredPrimaryQuestion=(course,code)=>
 code?.startsWith('GP_')&&isRetiredPrimarySubject(course,'GP');
export const clean=x=>String(x??'').normalize('NFC').trim().replace(/\s+/g,' ');
export const codeOf=x=>clean(x).match(/^\[([A-Z0-9_]+)\]/)?.[1]??null;
export function question(course,code){return d.courses[course]?.find(q=>q.code===code)}
export function normalize(q,raw){const v=clean(raw);if(!v)return {status:'blank'};if(q.elcheCourse)return elcheIdentity(q.elcheCourse,v)?{status:'valid',value:v}:{status:'invalid'};if(q.type==='Texto')return {status:'valid',value:String(raw)};if(q.type==='Selección múltiple'){const parts=v.split(';').map(clean).filter(Boolean);const values=parts.map(p=>q.options.find(o=>clean(o)===p));if(values.some(x=>!x)||new Set(values).size!==values.length||values.length>1&&values.some(x=>x.startsWith('Ninguno')))return {status:'invalid'};return {status:'valid',value:values};}const option=q.options.find(o=>clean(o)===v);if(!option)return {status:'invalid'};const e=d.equivalences.find(e=>e['Etiqueta Forms']===option);if(e&&/^[1-4]$/.test(e['Valor / regla']))return {status:'valid',value:Number(e['Valor / regla'])};if(option.startsWith('No utilizamos tecnología')||option.startsWith('No conozco estas actividades'))return {status:'special',value:option};return {status:'valid',value:option};}
export function identity(course,raw){if(isElche&&!course.endsWith('P'))return elcheIdentity(course,raw);const q=question(course,'GRUPO');if(normalize(q,raw).status!=='valid')return null;if(course.endsWith('P'))return {GRUPO_REF:clean(raw),ENG_NIVEL:null,SPE_NIVEL:null};const r=d.levels.find(x=>clean(x['Etiqueta Forms'])===clean(raw));return r?{GRUPO_REF:r.GRUPO_REF,ENG_NIVEL:r.ENG_NIVEL,SPE_NIVEL:r.SPE_NIVEL}:null;}
export function inspectHeaders(course,headers){const expected=new Set(d.courses[course].map(q=>q.code)),seen=new Set(),duplicates=[],unknown=[];for(const h of headers){const c=codeOf(h);if(!c||isRetiredPrimaryQuestion(course,c))continue;if(seen.has(c))duplicates.push(c);seen.add(c);if(!expected.has(c))unknown.push(c);}return {duplicates,unknown,missing:[...expected].filter(c=>!seen.has(c))};}

// Legacy aliases are deliberately opt-in and limited to TEST imports.
export function testRow(course,entries,mode='REAL'){
 const row=Object.create(null),issues=[],blocked=new Set();
 for(const [header,raw] of entries){let code=codeOf(header);if(!code||isRetiredPrimaryQuestion(course,code))continue;
 if(mode==='TEST'&&['1ESO','2ESO'].includes(course)&&code==='SOC_PE01')code='HYG_PE01';
 if(mode==='TEST'&&course.endsWith('BAC')&&code==='PL03'){issues.push({code,reason:'TEST_REMOVED'});continue;}
 if(!question(course,code)){issues.push({code,reason:'UNKNOWN_CODE'});continue;}
 let value=raw;
 if(mode==='TEST'&&course==='5P'&&code==='OR01'){
 const aliases={'30–59 min':1,'Entre 1h y 2h / 1 to under 2 hours':2,'Entre 2h y 3h / 2 to under 3 hours':3,'1–<2 h / 1 to under 2 hours':2,'2–<3 h / 2 to under 3 hours':3};
 const i=aliases[clean(raw)];if(Number.isInteger(i))value=question(course,code).options[i];}
 if(Object.hasOwn(row,code)){const allowed=mode==='TEST'&&course==='2ESO'&&code==='ART_CL01'&&clean(row[code])===clean(value);issues.push({code,reason:allowed?'TEST_DUPLICATE_EQUAL':'DUPLICATE_CONFLICT'});if(!allowed)blocked.add(code);continue;}
 row[code]=value;
 }return {row,issues,blocked:[...blocked]};
}
