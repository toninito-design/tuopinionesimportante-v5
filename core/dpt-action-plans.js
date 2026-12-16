import {activityEvidence} from './dpt-evidence.js';
import {proposal} from './action-proposals.js';

export function activityPlan(records,filter){
 const evidence=activityEvidence(records,filter);
 const suggestions=evidence.metrics.filter(m=>m.applicable&&!m.suppressed).map(proposal).filter(Boolean).map(p=>({...p,activityId:evidence.id,limitations:evidence.limitations,complementarySources:evidence.complementarySources,planLevel:null,suggestedLevel:p.priority==='consolidation'?'Consolidación':'Desarrollo',requiresHumanReview:true}));
 return {evidence,suggestions,officialGrade:null,leadershipRequiresIndependentEvidence:true};
}
// Selection by the responsible professional, not by survey scores.
export function selectPlanLevel(draft,level,{reviewConfirmed=false,transferEvidence=''}={}){
 if(!draft||draft.status!=='draft'||!reviewConfirmed)throw Error('Human review required');
 if(!['Consolidación','Desarrollo','Liderazgo'].includes(level))throw Error('Invalid plan level');
 if(level==='Liderazgo'&&(typeof transferEvidence!=='string'||!transferEvidence.trim()))throw Error('Independent transfer evidence required');
 return {...draft,planLevel:level,transferEvidence:level==='Liderazgo'?transferEvidence:null,officialGrade:null,status:'draft'};
}
