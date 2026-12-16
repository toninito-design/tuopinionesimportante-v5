import matrix from '../config/dpt-activities.js';
import {indicator} from './evidence.js';
import {d} from './dictionary.js';

// Explicit scope selection: never mix tutorial and subject evidence.
export function activityEvidence(records,{role,ref,scope,subjectCode,...filter}){
 const activity=matrix.activities.find(a=>a.role===role&&a.ref===ref);
 if(!activity)throw Error('Unknown DPT reference');
 if(!['subject','course_group'].includes(scope))throw Error('Invalid scope');
 if(scope==='course_group'&&(filter.teacher!=null||filter.level!=null||subjectCode!=null))throw Error('Invalid tutorial attribution');
 const link=activity.links.find(l=>l.scope===scope);
 const base={id:activity.id,label:activity.label,scope,validation:matrix.status,officialGrade:false,complementarySources:activity.complementarySources};
 if(!link)return {...base,evidence:'C',metrics:[],limitations:'Sin correspondencia específica en este ámbito.'};
 if(scope==='subject'&&!subjectCode)throw Error('Missing subject code');
 const metrics=link.indicators.map(id=>{
  const code=scope==='subject'?subjectCode+'_'+id:id;
  if(!d.mappings.some(m=>m.Curso===filter.course&&m['Código destino']===code))return {code,applicable:false};
  return {...indicator(records,{...filter,scope,code}),applicable:true};
 });
 return {...base,evidence:link.evidence,limitations:link.limitations,metrics};
}
