import assert from 'node:assert/strict';
import {d,identity,normalize} from '../core/dictionary.js';
import {parseCSV,stageImport} from '../core/import-staging.js';

export const previous='DEMO-PILOT-1',current='DEMO-PILOT-2',course='2ESO',stage='ESO';
const questions=d.courses[course];
const question=code=>questions.find(row=>row.code===code);
const groupOption=question('GRUPO').options[0];
const group=identity(course,groupOption);
const teacher='DEMO-T1';
const source=d.mappings.find(m=>m.Curso===course&&m['Código destino']==='ENG_PD01')['Código Forms'];
const context=['L2_SEL','ITIN','IT_CONF','MOD','G_QUI','GO00'].filter(question);
const codes=['GRUPO',...context,source,'TU01','TU02','TU03','TU04','TU05'];
const option=(code,value)=>question(code).options.find(entry=>normalize(question(code),entry).value===value);
export const assignment={course,group:group.GRUPO_REF,subjectCode:'ENG',level:group.ENG_NIVEL,teacher};

function importCampaign(campaign,favorable){
 const lines=[['DEMO_ID',...codes.map(code=>'['+code+']')]];
 for(let i=0;i<10;i++){
  const rating=i<favorable?4:2;
  lines.push(['DEMO-'+i,groupOption,...context.map(code=>question(code).options[0]),
   option(source,rating),...codes.slice(-5).map(code=>option(code,rating))]);
 }
 const file=lines.map(row=>row.map(value=>'"'+value.replaceAll('"','""')+'"').join(';')).join('\n');
 const [headers,...rows]=parseCSV(file);
 const batch=stageImport({course,campaign,mode:'TEST',headers,rows,assignments:[{campaign,...assignment}]});
 assert.equal(batch.records.length,60);
 return {id:campaign+'-B1',campaign,...batch};
}

export function pilotSnapshot(){
 const batches=[importCampaign(previous,8),importCampaign(current,10)];
 const roster=[previous,current].map(campaign=>({campaign,course,group:group.GRUPO_REF,expected:20}));
 return {mode:'TEST',batches,roster};
}
