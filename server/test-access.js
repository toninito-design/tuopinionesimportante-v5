import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive=promisify(scrypt);
export const roles=Object.freeze([
 'Dirección','DOP','DOE','CoordPrim','CoordSECBAC','HabCom','Metodologica','TIC','Innovacion'
]);
export const reportTypes=Object.freeze(['executive','stage','tutorial','participation','trends','individual']);
const campaignPattern=/^DEMO-[A-Z0-9-]+$/;
const demoAccount=/^DEMO-USER-[0-9]+$/;
const stageNames=['Primaria','ESO','Bachillerato'];
const verifierPattern=/^[0-9a-f]{32}:[0-9a-f]{64}$/;
const dummyVerifier=randomBytes(16).toString('hex')+':'+randomBytes(32).toString('hex');

export async function makeTestVerifier(password){
 if(typeof password!=='string'||password.length<16||password.length>128)throw Error('Longitud de credencial TEST inválida');
 const salt=randomBytes(16);
 return salt.toString('hex')+':'+(await derive(password,salt,32)).toString('hex');
}

export function loadTestAccounts(config){
 if(config?.mode!=='TEST'||!Array.isArray(config.accounts))throw Error('Configuración TEST inválida');
 const accounts=new Map();
 for(const user of config.accounts){
  const {id,role,verifier,grants}=user;
  if(!demoAccount.test(id)||accounts.has(id)||!roles.includes(role)||!verifierPattern.test(verifier)||
     !Array.isArray(grants)||grants.some(g=>!campaignPattern.test(g.campaign)||
      !stageNames.includes(g.stage)||!reportTypes.includes(g.type)||typeof g.download!=='boolean')){
   throw Error('Cuenta o permiso TEST inválido');
  }
  accounts.set(id,{id,role,verifier,grants:structuredClone(grants)});
 }
 return accounts;
}

export async function authenticate(accounts,id,password){
 const user=accounts.get(id);
 if(typeof password!=='string'||password.length<16||password.length>128)return null;
 const [salt,expected]=(user?.verifier??dummyVerifier).split(':');
 const digest=await derive(password,Buffer.from(salt,'hex'),32);
 return timingSafeEqual(digest,Buffer.from(expected,'hex'))?user??null:null;
}

export function allows(user,{type,campaign,stage,previous},download){
 const grantFor=target=>user.grants.some(g=>g.campaign===target&&g.stage===stage&&g.type===type&&(!download||g.download));
 return grantFor(campaign)&&(type!=='trends'||grantFor(previous));
}
