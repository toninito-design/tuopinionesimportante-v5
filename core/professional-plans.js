import matrix from '../config/dpt-activities.js';
import {qualifiedDptEvidence} from './dpt-qualified-evidence.js';
import {evcogseEvidence} from './evcogse-evidence.js';
export function professionalDrafts(input,f){
 if(f.mode!=='TEST'||f.scope!=='subject'||f.role!=='docencia'||!/^DEMO-T[0-9]+$/.test(f.teacher))throw Error('Solo Docencia TEST');
 const ev=/^\d+ESO$/.test(f.course)?evcogseEvidence(input,f):null;
 const drafts=new Map();
 for(const a of matrix.activities.filter(a=>a.role===f.role&&a.links.some(l=>l.scope===f.scope))){
 const r=qualifiedDptEvidence(input,{...f,ref:a.ref});
 for(const p of r.suggestions){
 const m=r.evidence.metrics.find(m=>m.code===p.code);
 if(!drafts.has(p.code))drafts.set(p.code,{...p,context:{campaign:f.campaign,course:f.course,group:f.group,teacher:f.teacher,subjectCode:f.subjectCode,level:f.level??null,mode:'TEST'},baseline:{favorable:m.favorable,n:m.n,coverage:m.coverage.coverage},activities:[],competencies:ev?.competencies.filter(c=>c.metrics.some(x=>x.code===p.code&&x.applicable)).map(c=>c.id)??[],responsibilities:ev?.responsibilities.filter(c=>c.metrics.some(x=>x.code===p.code&&x.applicable)).map(c=>c.ev)??[],objective:null,successIndicator:null,reviewDate:null,officialGrade:null});
 drafts.get(p.code).activities.push({id:a.id,limitations:r.evidence.limitations,sources:r.evidence.complementarySources});
 }
 }
 return [...drafts.values()];
}
export function reviewProfessionalDraft(draft,fields){
 if(draft?.context?.mode!=='TEST'||draft.status!=='draft'||fields.reviewConfirmed!==true)throw Error('Revisión humana TEST obligatoria');
 const {level,objective,action,successIndicator,owner,dueDate,reviewDate,transferEvidence}=fields;
 if(!['Consolidación','Desarrollo','Liderazgo'].includes(level))throw Error('Nivel inválido');
 for(const v of [objective,action,successIndicator])if(typeof v!=='string'||!v.trim())throw Error('Campos obligatorios');
 if(!/^DEMO-T[0-9]+$/.test(owner))throw Error('Responsable sintético obligatorio');
 const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!validDate(dueDate)||!validDate(reviewDate)||reviewDate<dueDate)throw Error('Fechas inválidas');
 if(level==='Liderazgo'&&(typeof transferEvidence!=='string'||!transferEvidence.trim()))throw Error('Evidencia independiente obligatoria');
 return {...structuredClone(draft),planLevel:level,objective,action,successIndicator,owner,dueDate,reviewDate,transferEvidence:level==='Liderazgo'?transferEvidence:null,status:'reviewed_draft',officialGrade:null};
}
