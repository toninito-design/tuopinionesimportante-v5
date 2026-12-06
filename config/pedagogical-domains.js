// Proposed presentation taxonomy; not a scoring model.
export const domainVersion='4.4-draft.1';
export const domains=[
 {id:'practice',label:'Práctica docente',codes:['PD01','PD02','PL01']},
 {id:'active',label:'Metodologías activas',codes:['AC01','CP01','MA03']},
 {id:'learning',label:'Evaluación y aprendizaje',codes:['EV03','AP02']},
 {id:'personal',label:'Personalización y clima',codes:['PE01','PE03']},
 {id:'digital',label:'Competencia digital',codes:['CD04']},
 {id:'language',label:'Competencia lingüística',codes:['CL01','CL06','CL07']}
];
export const domainOf=code=>domains.find(d=>d.codes.includes(code))??null;
