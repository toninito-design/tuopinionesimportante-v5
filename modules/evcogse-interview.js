import {centerName} from '../config/center.js';
import {favorabilityBand} from './favorability-scale.js';
import {downloadPdf,textPdf} from './text-pdf.js';

const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});

const prompts={
 PD01:'Revisar qué formas de explicar facilitan la comprensión.',
 PD02:'Revisar cómo se detectan y resuelven las dudas en clase.',
 AC01:'Contrastar con ejemplos de estructuras cooperativas utilizadas.',
 CP01:'Revisar tareas en las que el alumnado explica y justifica sus respuestas.',
 MA03:'Revisar actividades que permiten aportar ideas y aplicar lo aprendido.',
 PL01:'Revisar cuándo se comunican las tareas y las fechas de examen.',
 EV03:'Contrastar con instrucciones y trabajos corregidos.',
 PE01:'Revisar cómo se ofrece ayuda al alumnado cuando tiene dificultades.',
 AP02:'Revisar actividades que ayudan a comprender y aplicar lo aprendido.',
 PE03:'Comentar qué facilita que el alumnado pregunte cuando tiene dudas.',
 CD04:'Revisar qué actividades digitales resultan útiles para aprender.',
 CL01:'Contrastar el uso del idioma vehicular en las actividades.',
 CL06:'Revisar oportunidades para hablar y exponer ideas en la materia.',
 CL07:'Revisar actividades de comprensión de textos y mensajes orales.'
};

export function interviewSections(sections,measure,targetFor){
 const used=new Set();
 return sections.map(([title,items])=>{
  const candidates=new Map();
  for(const item of items)for(const code of item.codes){
   const evidence=measure(code);
   if(evidence.result?.byParticipant&&!used.has(code)&&!candidates.has(code)){
    candidates.set(code,{...evidence,item});
   }
  }
  const ranked=[...candidates.values()].map(item=>{
   const score=Math.round(item.result.byParticipant.favorable*10)/10;
   const target=targetFor(item.code);
   return {...item,score,target,delta:(Math.round(score*10)-target*10)/10,ready:item.adequate===item.contexts};
  }).sort((a,b)=>Number(b.ready)-Number(a.ready)||Math.abs(b.delta)-Math.abs(a.delta));
  const selected=ranked.slice(0,2);
  return {title,findings:selected.map(item=>{
   used.add(item.code);
   const comparison=item.delta===0?'Coincide con la meta provisional.':
    'Queda '+number.format(Math.abs(item.delta))+' puntos '+(item.delta>0?'por encima':'por debajo')+' de la meta provisional.';
   const reading=item.ready?comparison:
    'Cobertura pendiente de contraste: '+item.confirmed+' de '+item.contexts+' contextos confirmados y '+item.adequate+' con al menos un 80 %.';
   return {
    score:item.score,
    title:item.item.title+' · '+item.label,
    data:number.format(item.score)+' % favorable · Meta '+item.target+' % · '+(item.delta>0?'+':'')+number.format(item.delta)+' pp · '+item.result.participants+' participantes',
    reading:reading+' '+prompts[item.code]
   };
  })};
 });
}

export function interviewPdf({teacher,campaign,subjects,groups,sections,title='Resumen para la entrevista docente',scope}){
 return textPdf(line=>{
  line(centerName+' · Tu opinión es importante V5',{size:10,color:'0.57 0.16 0.55',after:5});
  line(title,{size:20,bold:true,after:5});
  line(teacher+' · '+campaign,{size:12,bold:true});
  line(scope??(subjects+' materias · '+groups+' grupos con valoraciones'),{after:8});
  for(const section of sections){
   line(section.title,{size:13,bold:true,color:'0.57 0.16 0.55',after:3});
   if(!section.findings.length)line('Sin resultados adicionales que mostrar en este resumen.',{after:5});
   for(const entry of section.findings){
    const band=favorabilityBand(entry.score);
    line(entry.title,{bold:true,color:band.pdf});
    line(entry.data+(Number.isFinite(entry.score)?' · '+band.label:''));
    line(entry.reading,{after:7});
   }
  }
  line('Acuerdo para el seguimiento',{size:13,bold:true,after:5});
  line('Aspecto acordado: ___________________________________________________________');
  line('Evidencia que revisaremos: ____________________________________________________',{after:5});
  line('Favorabilidad: respuestas Bastante o Mucho. pp: puntos porcentuales.');
  line('Uso interno · Evidencia descriptiva de la encuesta.');
 });
}

export function downloadInterview(model){
 const filename=(model.filenamePrefix??'Resumen_entrevista_')+model.campaign.replace(/[^\w-]/g,'_')+'.pdf';
 downloadPdf(interviewPdf(model),filename);
}
