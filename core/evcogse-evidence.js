import ev from '../config/evidencias-dpt.js';
import {d} from './dictionary.js';
import {indicator} from './evidence.js';
import {attributedCoverage} from './attributed-coverage.js';
import {pedagogicalAlerts} from './pedagogical-alerts.js';
// Model verified for secondary teaching only; no competency scores.
export function evcogseEvidence({records,states,submissions},f){
 if(f.mode!=='TEST'||f.scope!=='subject'||f.role!=='docencia'||!/^DEMO-T[0-9]+$/.test(f.teacher)||!f.subjectCode||!f.campaign||!f.group||!/^\d+ESO$/.test(f.course)||[...records,...states,...submissions].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo Docencia Secundaria TEST');
 const cache=new Map();
 function metric(id){
 if(cache.has(id))return cache.get(id);
 const code=f.subjectCode+'_'+id;
 let result={code,applicable:false};
 if(d.mappings.some(m=>m.Curso===f.course&&m['Código destino']===code)){
 const m=indicator(records,{...f,code});
 const coverage=attributedCoverage(states,submissions,records,{...f,code});
 result={...m,applicable:true,coverage,assessment:pedagogicalAlerts({mode:'TEST',metric:m,coverage})};
 }
 cache.set(id,result);return result;
 }
 const enrich=x=>({...x,metrics:x.indicators.map(metric),officialGrade:null,requiresHumanReview:true});
 return {version:ev.version,validation:'pending_pedagogical_validation',competencies:ev.competencies.map(enrich),responsibilities:ev.responsibilities.map(enrich),uniqueIndicators:[...cache.values()],officialGrade:null,globalTeacherScore:null};
}
