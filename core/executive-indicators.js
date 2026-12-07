import {aggregateIndicator} from './pedagogical-aggregation.js';
import {domains} from '../config/pedagogical-domains.js';
import indicators from '../config/indicadores.js';
export const weights=Object.freeze({
 byRating:'Por valoración',byParticipant:'Por participante',byGroup:'Por grupo'
});
export const stages=Object.freeze(['Todas','Primaria','ESO','Bachillerato']);
export function stageMatches(course,stage){
 return stage==='Todas'||(course.endsWith('BAC')?'Bachillerato':course.endsWith('ESO')?'ESO':'Primaria')===stage;
}

export function executiveIndicators(rows,{campaign,stage='Todas',weight='byRating'}){
 if(!stages.includes(stage)||!Object.hasOwn(weights,weight))throw Error('Filtro inválido');
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const selected=rows.filter(r=>stageMatches(r.course,stage));
 return domains.flatMap(domain=>domain.codes.map(code=>{const a=aggregateIndicator(selected,{campaign,code}),m=a[weight];return {domain:domain.label,code,label:indicators.find(i=>i.Código===code).Dimensión,favorable:m?.favorable??null,mean:m?.mean??null,participants:m?a.participants:null,ratings:m?a.ratings:null};}));
}
