import {emptyConfiguration} from '../core/configuration.js';

import {isRetiredPrimarySubject} from '../core/dictionary.js';

let configuration=emptyConfiguration();
let changed=()=>{};
export const getConfiguration=()=>configuration;
export function setConfiguration(next){
 configuration={
  ...next,
  assignments:next.assignments.filter(row=>!isRetiredPrimarySubject(row.course,row.subjectCode))
 };
 changed();
}
export function observeConfiguration(onChange){changed=onChange;}
export function removeConfigurations(ids){
 const selected=new Set(ids);
 const assignments=configuration.assignments.filter(row=>!selected.has(row.campaign));
 const codes=new Set(assignments.map(row=>row.teacher));
 setConfiguration({
  campaigns:configuration.campaigns.filter(row=>!selected.has(row.id)),
  assignments,
  tutors:(configuration.tutors??[]).filter(row=>!selected.has(row.campaign)),
  actionPlans:(configuration.actionPlans??[]).filter(plan=>!selected.has(plan.origin.campaign)),
  tutorialTargets:Object.fromEntries(Object.entries(configuration.tutorialTargets??{}).filter(([campaign])=>!selected.has(campaign))),
  evcogseTargets:Object.fromEntries(Object.entries(configuration.evcogseTargets??{}).filter(([campaign])=>!selected.has(campaign))),
  teacherNames:Object.fromEntries(Object.entries(configuration.teacherNames??{}).filter(([code])=>codes.has(code)))
 });
}
