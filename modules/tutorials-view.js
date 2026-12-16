import {tutoriales,tutorialesAnalisis,tutorialesSeguimiento} from '../config/tutoriales.js';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

export function renderTutorials(root){
 const list=el('div'),guides=el('div'),imports=el('section'),importGuides=el('div'),preview=el('section');
 guides.className=importGuides.className='tutorial-library';
 imports.append(el('h3','Importación encuestas en la V5'),importGuides);
 const analysis=el('section'),analysisGuides=el('div');
 analysisGuides.className='tutorial-library';
 analysis.append(el('h3','Tutoriales módulo de análisis'),analysisGuides);
 const followUp=el('section'),followUpGuides=el('div');
 followUpGuides.className='tutorial-library';
 followUp.append(el('h3','Tutoriales de seguimiento pedagógico'),followUpGuides);
 const exports=el('section'),exportGuides=el('div');
 exportGuides.className='tutorial-library';
 exports.append(el('h3','Tutoriales de exportación'),exportGuides);
 list.append(guides,imports,analysis,followUp,exports);
 preview.className='tutorial-viewer';
 preview.hidden=true;
 root.append(list,preview);

 function show(item,url,button){
  for(const other of list.querySelectorAll('button'))other.setAttribute('aria-expanded','false');
  const title=el('h3',item.title),close=el('button','Cerrar consulta'),frame=el('iframe');
  title.tabIndex=-1;
  frame.src=url;
  frame.title='PDF · '+item.title;
  close.onclick=()=>{
   preview.hidden=true;
   preview.replaceChildren();
   button.setAttribute('aria-expanded','false');
   button.focus();
  };
  preview.replaceChildren(title,close,frame);
  preview.hidden=false;
  button.setAttribute('aria-expanded','true');
  title.focus();
 }

 function addCard(item,container){
  const card=el('article'),actions=el('div'),read=el('button','Consultar PDF');
  const download=el('a','Descargar PDF'),print=el('a','Abrir para imprimir');
  const url=new URL('../assets/tutoriales/'+item.file,import.meta.url).href;
  download.href=print.href=url;
  download.download=item.file;
  print.target='_blank';
  print.rel='noopener';
  read.type='button';
  read.setAttribute('aria-expanded','false');
  read.setAttribute('aria-label','Consultar PDF · '+item.title);
  download.setAttribute('aria-label','Descargar PDF · '+item.title);
  print.setAttribute('aria-label','Abrir para imprimir · '+item.title);
  read.onclick=()=>show(item,url,read);
  actions.className='tutorial-library-actions';
  actions.append(read,download,print);
  card.append(el('h3',item.title),el('p',item.description),actions);
  container.append(card);
 }
 for(const item of tutoriales)addCard(item,guides);
 addCard({
  title:'Importar encuestas en la V5',
  description:'Convocatorias, importación de Excel de Forms, profesorado, tutorías y participación.',
  file:'importacion-encuestas-v5.pdf'
 },importGuides);
 for(const item of tutorialesAnalisis)addCard(item,analysisGuides);
 for(const item of tutorialesSeguimiento)addCard(item,followUpGuides);
 addCard({
  title:'Informes y copias',
  description:'Preparación de informes, exportación a PDF y CSV y copia de la configuración.',
  file:'informes-y-copias.pdf'
 },exportGuides);
}
