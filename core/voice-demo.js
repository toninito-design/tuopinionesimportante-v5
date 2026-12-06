// Synthetic qualitative coding only. No raw comments, NLP or production privacy guarantees.
export const themes=['Explicaciones','Cooperativo','Pensamiento','Evaluación','Personalización','Convivencia','Tecnología','Organización','Escucha'];
export function voiceSummary(rows,{campaign,scope,minDistinct=10}){
 if(!campaign||!['institutional','subject','course_group'].includes(scope)||!Number.isInteger(minDistinct)||minDistinct<10)throw Error('Filtro inválido');
 if(rows.some(r=>r.mode!=='TEST'||!/^DEMO-[0-9]+$/.test(r.respondentId)))throw Error('Solo TEST');
 const selected=rows.filter(r=>r.campaign===campaign&&r.scope===scope);
 const review=selected.filter(r=>r.sensitive===true||r.reviewed!==true);
 const valid=selected.filter(r=>r.reviewed===true&&r.sensitive===false&&themes.includes(r.theme)&&['strength','improvement','suggestion'].includes(r.kind));
 const key=r=>JSON.stringify([r.course,r.group,r.respondentId]);
 const blocked=new Set(review.map(key));
 const eligible=valid.filter(r=>!blocked.has(key(r)));
 const n=new Set(eligible.map(key)).size;
 const counts=themes.flatMap(theme=>['strength','improvement','suggestion'].map(kind=>{
 const count=new Set(eligible.filter(r=>r.theme===theme&&r.kind===kind).map(key)).size;
 return {theme,kind,count:n>=minDistinct&&count>=minDistinct?count:null};
 }));
 return {scope,n:n>=minDistinct?n:null,counts,reviewRequired:review.length>0,mode:'TEST',officialGrade:null};
}
export function demoVoice(){
 return ['DEMO-1','DEMO-2'].flatMap((campaign,c)=>['institutional','subject','course_group'].flatMap((scope,s)=>Array.from({length:24},(_,i)=>({campaign,scope,course:'2ESO',group:'A',respondentId:'DEMO-'+i,mode:'TEST',reviewed:true,sensitive:false})).flatMap((r,i)=>[{...r,theme:['Organización','Explicaciones','Escucha'][s],kind:'strength'},...(i<12+c*3?[{...r,theme:['Tecnología','Evaluación','Convivencia'][s],kind:'improvement'}]:[]),...(i<10?[{...r,theme:'Personalización',kind:'suggestion'}]:[])])));
}
