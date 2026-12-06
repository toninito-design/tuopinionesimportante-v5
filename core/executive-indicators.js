import {aggregateIndicator} from './pedagogical-aggregation.js';
import {domains} from '../config/pedagogical-domains.js';
import indicators from '../config/indicadores.js';
export function executiveIndicators(rows,{campaign,stage='Todas',weight='byRating'}){
 if(!['Todas','Primaria','ESO','Bachillerato'].includes(stage)||!['byRating','byParticipant','byGroup'].includes(weight))throw Error('Filtro inválido');
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const selected=rows.filter(r=>stage==='Todas'||(r.course.endsWith('BAC')?'Bachillerato':r.course.endsWith('ESO')?'ESO':'Primaria')===stage);
 return domains.flatMap(domain=>domain.codes.map(code=>{const a=aggregateIndicator(selected,{campaign,code}),m=a[weight];return {domain:domain.label,code,label:indicators.find(i=>i.Código===code).Dimensión,favorable:m?.favorable??null,mean:m?.mean??null,participants:m?a.participants:null,ratings:m?a.ratings:null};}));
}
