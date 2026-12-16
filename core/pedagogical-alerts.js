// Provisional descriptive policy. TEST only; no automatic personnel decisions.
export const alertPolicy=Object.freeze({version:'4.4-draft.1',strength:75,improvement:60,coverage:80,gap:10,decline:10});
export function pedagogicalAlerts({mode,metric,coverage=null,comparison=null,history=null,target=null}){
 if(mode!=='TEST')throw Error('Solo TEST');
 const pct=v=>Number.isFinite(v)&&v>=0&&v<=100;
 const alerts=[];
 const add=(code,kind,label)=>alerts.push({code,kind,label});
 if(!metric||metric.suppressed||metric.status==='insufficient'||!Number.isInteger(metric.n)||metric.n<10){add('INSUFFICIENT','quality','Evidencia insuficiente');return {alerts,classification:null,actionAllowed:false,policy:alertPolicy.version};}
 if(!pct(metric.favorable))throw Error('Favorabilidad inválida');
 if(coverage?.status!=='available'||!pct(coverage.coverage)){add('COVERAGE_UNKNOWN','quality','Cobertura no confirmada');return {alerts,classification:null,actionAllowed:false,policy:alertPolicy.version};}
 if(coverage.coverage<alertPolicy.coverage){add('LOW_COVERAGE','quality','Cobertura reducida');return {alerts,classification:null,actionAllowed:false,policy:alertPolicy.version};}
 const p=metric.favorable;
 const classification=p>=alertPolicy.strength?'strength':p>=alertPolicy.improvement?'improvement':'priority_review';
 add(classification,'pedagogical',classification==='strength'?'Fortaleza percibida':classification==='improvement'?'Área de mejora':'Prioridad de análisis');
 if(comparison?.status==='available'&&pct(comparison.reference)&&p-comparison.reference<=-alertPolicy.gap)add('CONTEXT_GAP','context','Diferencia contextual');
 if(history?.status==='available'&&pct(history.reference)&&p-history.reference<=-alertPolicy.decline)add('DECLINE','context','Retroceso entre convocatorias');
 if(target!==null){if(!pct(target))throw Error('Objetivo inválido');if(p<target)add('TARGET_GAP','context','Desviación del objetivo');}
 return {alerts,classification,actionAllowed:false,requiresHumanReview:true,policy:alertPolicy.version};
}
