import {taxonomy,voiceKinds,voiceScopes} from '../config/voice-taxonomy.js';
export const voiceIdentity=r=>JSON.stringify([r.campaign,r.course,r.group,r.respondentId]);

// Import only structured synthetic labels. Never accept free text or claim anonymization.
export function reviewVoiceLabels(rows,submissions){
 if(!Array.isArray(rows)||!Array.isArray(submissions)||rows.length>20000)throw Error('Lote TEST inválido');
 const keys=['mode','campaign','course','group','respondentId','scope','theme','kind','reviewed','sensitive'];
 if(submissions.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const known=new Set(submissions.map(voiceIdentity)),accepted=new Map();let excluded=0;
 for(const r of rows){
 if(!r||Object.keys(r).some(k=>!keys.includes(k))||r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)||!/^DEMO-[A-Z0-9-]+$/.test(r.campaign)||!known.has(voiceIdentity(r))||!voiceScopes.includes(r.scope)||!voiceKinds.includes(r.kind)||!taxonomy.some(t=>t.theme===r.theme)||typeof r.reviewed!=='boolean'||typeof r.sensitive!=='boolean')throw Error('Etiqueta estructurada TEST inválida');
 if(!r.reviewed||r.sensitive)excluded++;
 const clean=Object.fromEntries(keys.map(k=>[k,r[k]]));
 accepted.set(JSON.stringify(clean),clean);
 }
 return {labels:[...accepted.values()],reviewRequired:excluded>0,rawTextAccepted:false};
}
