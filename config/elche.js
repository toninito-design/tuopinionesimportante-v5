// Adapt the JVS dictionary without changing its questions or saved data.
const changes = {
 '1ESO': {SPE:'CAM', BIO:'SCI', FYQ:null},
 '2ESO': {SPE:'CAM', SCI:null, ART:'TMA', ART_CL01:null},
 '3ESO': {SPE:'CAM', ART:null},
 '4ESO': {SPE:'CAM', MUS:null, ART:null, BIO:'LATBIO'},
 '1BAC': {SPE:null, FIS:'FYQ', QUI:null},
 '2BAC': {SPE:null}
};

export const elcheSubjectNames = {
 CAM:'Cambridge', SCI:'Science', TMA:'Taller de Matemáticas', LATBIO:'Latín y Biología', FYQ:'Física y Química'
};

export function elcheCode(course, code) {
 const table = changes[course];
 const prefix = code.split('_')[0];
 const replacement = table && (Object.hasOwn(table,code) ? table[code] : table[prefix]);
 return replacement === null ? null : replacement ? replacement + code.slice(prefix.length) : code;
}

export function elcheGroups(course) {
 if (course.endsWith('BAC')) return ['A','B'];
 const groups = course.startsWith('1') || course.startsWith('2') ? ['A','B','C'] : ['A','B'];
 const levels = groups.length === 3 ? ['1','2','3','4'] : ['1','2','3'];
 return groups.flatMap(group => levels.map(level => `Grupo ${group} – Nivel ${level}`));
}

export function elcheIdentity(course, raw) {
 const label = String(raw ?? '').normalize('NFKC').trim().split(/\s*\/\s*/)[0];
 if (course.endsWith('BAC')) {
  const match = /^(?:grupo(?:\s+clase)?\s+)?([AB])$/i.exec(label);
  return match ? {GRUPO_REF:match[1].toUpperCase(),ENG_NIVEL:null,SPE_NIVEL:null} : null;
 }
 const match = /^(?:grupo(?:\s+clase)?\s+)?([ABC])\s*(?:[-–—,:·()+]\s*|\s+)?(?:(?:cambridge\s*)?(?:nivel\s*)?|nivel\s+cambridge\s+)([1-4])\s*\)?$/i.exec(label);
 if (!match) return null;
 const [,group,level] = match;
 if (!elcheGroups(course).includes(`Grupo ${group.toUpperCase()} – Nivel ${level}`)) return null;
 return {GRUPO_REF:group.toUpperCase(),ENG_NIVEL:null,SPE_NIVEL:null,CAM_NIVEL:level};
}

export function elcheDictionary(base) {
 const courses = Object.fromEntries(Object.entries(base.courses).map(([course, questions]) => {
  if (!changes[course]) return [course, questions];
  return [course, questions.flatMap(question => {
   const code = elcheCode(course, question.code);
   if (!code) return [];
   if (code === 'GRUPO') return [{
    ...question,
    elcheCourse:course,
    es:course.endsWith('BAC') ? '¿A qué grupo de clase perteneces?' : '¿A qué grupo de clase perteneces y qué nivel de Cambridge cursas?',
    en:course.endsWith('BAC') ? 'Which class group are you in?' : 'Which class group and Cambridge level are you in?',
    options:elcheGroups(course)
   }];
   const section = elcheCode(course, question.section);
   return [{...question, code, section}];
  })];
 }));
 const mappings = base.mappings.flatMap(mapping => {
  const course = mapping.Curso;
  const from = elcheCode(course,mapping['Código Forms']);
  const to = elcheCode(course,mapping['Código destino']);
  return from && to ? [{...mapping,'Código Forms':from,'Código destino':to}] : [];
 });
 return {...base,courses,mappings};
}

export function elcheCatalog(base) {
 return Object.fromEntries(Object.entries(base).map(([stage, entries]) => [stage, entries.flatMap(entry => {
  const code = elcheCode(entry.Curso,entry.Código);
  if (!code) return [];
  if (code === entry.Código) return [entry];
  const subject = {...entry,Código:code,Materia:elcheSubjectNames[code] ?? entry.Materia};
  if (code === 'TMA' && subject.CL01 === '1') {
   subject.CL01 = '0';
   subject.Total = String(Number(subject.Total)-1);
  }
  return [subject];
 })]));
}
