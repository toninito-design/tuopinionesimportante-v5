const bands={
 high:{key:'high',label:'Fortaleza',pdf:'0.08 0.35 0.21'},
 middle:{key:'middle',label:'Mejora',pdf:'0.45 0.27 0.02'},
 low:{key:'low',label:'Prioridad',pdf:'0.58 0.12 0.18'},
 missing:{key:'missing',label:'No disponible',pdf:'0.31 0.33 0.37'}
};

export function favorabilityBand(value){
 if(!Number.isFinite(value))return bands.missing;
 return value>=75?bands.high:value>=60?bands.middle:bands.low;
}

export function markFavorability(element,value){
 element.classList.add('favorability-'+favorabilityBand(value).key);
 return element;
}

export function favorabilityLabel(value){
 const label=document.createElement('span');
 label.className='favorability-label';
 label.textContent=favorabilityBand(value).label;
 return markFavorability(label,value);
}

export function distributionFavorability(result){
 return result?.ratings?100*(result.counts[2]+result.counts[3])/result.ratings:null;
}
