export const isElche = typeof location !== 'undefined' && new URLSearchParams(location.search).get('centro') === 'elche';
export const centerName = isElche ? 'Devesa Elche' : 'Julio Verne School';
