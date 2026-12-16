import {centerName,isElche} from '../config/center.js';

const selected=new URLSearchParams(location.search).get('centro');
const home=document.querySelector('#center-home');

if(selected==='jvs'||isElche){
 home.hidden=true;
 document.body.classList.remove('center-entry');
 document.querySelector('#app-sidebar').hidden=false;
 document.querySelector('#center-workspace').hidden=false;
 document.title='Tu opinión es importante V5 · '+centerName;
 document.querySelector('#center-workspace .school').textContent='Centro activo · '+centerName;
 if(isElche)document.querySelector('#app-sidebar .archive').hidden=true;
 await import('./app.js');
}else{
 const pending={carlet:'Devesa Carlet'};
 if(Object.hasOwn(pending,selected)){
  const notice=document.querySelector('#center-notice');
  notice.textContent=pending[selected]+' está pendiente de configuración. Las importaciones se habilitarán cuando se incorpore su diccionario.';
  notice.hidden=false;
  home.querySelector('a[href="?centro='+selected+'"]').setAttribute('aria-current','page');
 }
}
