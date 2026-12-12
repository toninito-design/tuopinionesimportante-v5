import {d} from './dictionary.js';
// Conservative TEST coverage: require a complete attribution for every submitted identity.
export function attributedCoverage(states,submissions,records,f){
 if(f.mode!=='TEST'||[...states,...submissions,...records].some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const matches=r=>r.campaign===f.campaign&&r.course===f.course&&r.group===f.group;
 const sources=new Set(d.mappings.filter(m=>m.Curso===f.course&&m['Código destino']===f.code).map(m=>m['Código Forms']));
 const ids=new Set(submissions.filter(matches).map(r=>r.respondentId));
 const incomplete={status:'incomplete',coverage:null};
 if(!sources.size||ids.size<10)return {status:'insufficient',coverage:null};
 // Mixed linguistic groups need explicit participant-level identity snapshots before publishing coverage.
 const found=new Map();
 for(const r of states.filter(r=>matches(r)&&sources.has(r.code))){
 for(const a of r.attribution??[]){if(a.code!==f.code||a.teacher!==f.teacher||a.level!==(f.level??null))continue;
 if(!ids.has(r.respondentId)||found.has(r.respondentId))return incomplete;
 found.set(r.respondentId,{state:a.state,present:r.present});}
 }
 if(found.size!==ids.size)return incomplete;
 let valid=0,applicable=0;
 for(const a of found.values()){if(a.state==='review'||a.state==='non_rating'||!a.present&&a.state!=='not_applicable')return incomplete;if(a.state==='not_applicable')continue;applicable++;if(a.state==='valid')valid++;}
 const rated=new Set(records.filter(r=>matches(r)&&r.code===f.code&&r.teacher===f.teacher&&(r.level??null)===(f.level??null)&&r.status==='valid').map(r=>r.respondentId));
 if(rated.size!==valid||[...rated].some(id=>found.get(id)?.state!=='valid'))return incomplete;
 if(applicable<10||valid<10)return {status:'insufficient',coverage:null};
 return {status:'available',coverage:100*valid/applicable};
}
