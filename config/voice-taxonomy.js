// Provisional taxonomy; no automatic attribution to staff.
export const taxonomyVersion='4.6-draft.1';
export const taxonomy=Object.freeze([
 ['Explicaciones',['PD01','PD02']],
 ['Cooperativo',['AC01']],
 ['Pensamiento',['CP01','MA03']],
 ['Evaluación',['EV03']],
 ['Personalización',['PE01']],
 ['Convivencia',['PE03']],
 ['Tecnología',['CD04']],
 ['Organización',['PL01']],
 ['Escucha',[]]
].map(([theme,codes])=>Object.freeze({theme,codes:Object.freeze(codes)})));
export const voiceKinds=Object.freeze(['strength','improvement','suggestion']);
export const voiceScopes=Object.freeze(['institutional','subject','course_group']);
