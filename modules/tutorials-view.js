import {tutoriales} from '../config/tutoriales.js';

function el(tag,text){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 return node;
}

export function renderTutorials(root){
 const list=el('div'),preview=el('section');
 list.className='tutorial-library';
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

 for(const item of tutoriales){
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
  list.append(card);
 }
}
