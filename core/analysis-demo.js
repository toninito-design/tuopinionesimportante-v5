import {executiveDemo,demoRows} from './executive-demo.js';
export function participation(rows,roster,campaign,submissions=rows){
 if(!campaign||[...rows,...submissions].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const keys=new Set([...submissions.filter(r=>r.campaign===campaign).map(r=>JSON.stringify([r.course,r.group])),...roster.filter(r=>r.campaign===campaign).map(r=>JSON.stringify([r.course,r.group]))]);
 return [...keys].map(key=>{
 const [course,group]=JSON.parse(key);
 const n=new Set(rows.filter(r=>r.campaign===campaign&&r.course===course&&r.group===group&&Number.isInteger(r.value)&&r.value>=1&&r.value<=4).map(r=>r.respondentId)).size;
 const submitted=new Set(submissions.filter(r=>r.campaign===campaign&&r.course===course&&r.group===group).map(r=>r.respondentId)).size;
 const matches=roster.filter(r=>r.campaign===campaign&&r.course===course&&r.group===group);
 const expected=matches.length===1&&Number.isInteger(matches[0].expected)&&matches[0].expected>0?matches[0].expected:null;
 return {course,group,expected,responded:submitted>=10?submitted:null,valid:n>=10&&submitted>=10?n:null,rate:submitted>=10&&expected!==null&&submitted<=expected?100*submitted/expected:null,review:expected!==null&&submitted>expected};
 });
}
export function summarizeParticipation(metrics){
 const available=metrics.filter(metric=>metric.rate!==null);
 const responded=available.reduce((total,metric)=>total+metric.responded,0);
 const expected=available.reduce((total,metric)=>total+metric.expected,0);
 return {responded,expected,rate:expected?100*responded/expected:null,included:available.length};
}
export function heatmap(rows,campaign){
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const selected=rows.filter(r=>r.campaign===campaign);
 const keys=[...new Set(selected.map(r=>JSON.stringify([r.course,r.group])))];
 return keys.map(key=>{const [course,group]=JSON.parse(key);return {course,group,dimensions:executiveDemo(selected.filter(r=>r.course===course&&r.group===group),{campaign}).dimensions};});
}
export const demoRoster=()=>['DEMO-1','DEMO-2'].flatMap(campaign=>['6P','2ESO','1BAC'].map((course,i)=>({campaign,course,group:'A',expected:24+i*2})));
export {demoRows};
