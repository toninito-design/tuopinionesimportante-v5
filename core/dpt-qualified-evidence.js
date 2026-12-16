import {activityEvidence} from './dpt-evidence.js';
import {attributedCoverage} from './attributed-coverage.js';
import {formsCoverage} from './indicator-coverage.js';
import {pedagogicalAlerts} from './pedagogical-alerts.js';
import {proposal} from './action-proposals.js';
export function qualifiedDptEvidence({records,states,submissions},filter){
 if(filter.mode!=='TEST'||[...records,...states,...submissions].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const evidence=activityEvidence(records,filter);
 const metrics=evidence.metrics.map(m=>{
 if(!m.applicable)return {...m,coverage:null,assessment:null};
 const coverage=filter.scope==='subject'?attributedCoverage(states,submissions,records,{...filter,code:m.code}):formsCoverage(states,submissions,{...filter,code:m.code});
 const assessment=pedagogicalAlerts({mode:'TEST',metric:m,coverage});
 return {...m,coverage:{status:coverage.status,coverage:coverage.coverage},assessment};
 });
 const suggestions=metrics.filter(m=>m.assessment?.classification!=null).map(proposal).filter(Boolean).map(p=>({...p,activityId:evidence.id,limitations:evidence.limitations,complementarySources:evidence.complementarySources,planLevel:null,suggestedLevel:p.priority==='consolidation'?'Consolidación':'Desarrollo',requiresHumanReview:true}));
 return {evidence:{...evidence,metrics},suggestions,officialGrade:null,leadershipRequiresIndependentEvidence:true};
}
