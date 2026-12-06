import {indicator,interpretation} from './evidence.js';
import {proposal} from './action-proposals.js';
import matrix from '../config/dpt-activities.js';
import ev from '../config/evidencias-dpt.js';
import {d} from './dictionary.js';
export function individualPanel(records,filter){
 const {campaign,teacher,course,group,subjectCode,level}=filter;
 if(!campaign||!teacher||!course||!group||!subjectCode)throw Error('Selección incompleta');
 const codes=[...new Set(d.mappings.filter(m=>m.Curso===course).map(m=>m['Código destino']).filter(c=>c.slice(0,c.lastIndexOf('_'))===subjectCode&&Object.hasOwn(templatesSafe,c.split('_').at(-1))))];
 const metrics=codes.map(code=>indicator(records,{campaign,teacher,course,group,level,mode:filter.mode??'REAL',scope:'subject',code}));
 return metrics.map(m=>{const id=m.code.split('_').at(-1);return {metric:m,interpretation:interpretation(m),activities:matrix.activities.filter(a=>a.role==='docencia'&&a.links.some(l=>l.scope==='subject'&&l.indicators.includes(id))).map(a=>({ref:a.ref,label:a.label})),competencies:ev.competencies.filter(c=>c.indicators.includes(id)).map(c=>({id:c.id,label:c.competency})),proposal:proposal(m)}});
}
import {templates as templatesSafe} from './action-proposals.js';
