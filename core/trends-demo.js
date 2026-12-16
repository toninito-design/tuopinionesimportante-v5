import {executiveDemo,demoRows} from './executive-demo.js';
export function trends(rows,{previous,current,stage='Todas',targets={},weight='byRating'}){
 if(!previous||!current||previous===current)throw Error('Seleccionar convocatorias distintas en orden cronológico');
 const a=executiveDemo(rows,{campaign:previous,stage,weight}),b=executiveDemo(rows,{campaign:current,stage,weight});
 const compare=(code,label,old,value)=>{
 const target=Object.hasOwn(targets,code)?targets[code]:null;
 if(target!==null&&(!Number.isFinite(target)||target<0||target>100))throw Error('Meta inválida');
 return {code,label,previous:old,current:value,target,change:old===null||value===null?null:value-old,gap:value===null||target===null?null:value-target,achieved:value===null||target===null?null:value>=target};
 };
 return {mode:'TEST',stage,previous,current,weight,dimensions:b.dimensions.map((m,i)=>compare(m.code,m.label,a.dimensions[i].favorable,m.favorable)),tutorial:compare('IAT','Índice de Acción Tutorial',a.iat,b.iat),official:false};
}
export {demoRows};
