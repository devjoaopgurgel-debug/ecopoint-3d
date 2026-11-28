import type {Material} from '../simulation/engineering';

const materialCode={Plástico:'PET',Metal:'METAL',Papel:'PAPEL'} as const;
export type Identity={sessionId:string;firstName:string;balance:number;expiresAt:string};
export type Platform='online';
type Receipt={id:string;state:'started'|'completed'|'cancelled';weight:number;points:number;scope?:Platform;firstName?:string;balance?:number;realCredits:0};
type Pending={requestId:string;sessionId:string;material:'PET'|'METAL'|'PAPEL';id?:string;arrived:boolean};
const key='ecopoint.pending.v1';

export class DemoError extends Error{
 constructor(message:string,readonly status:number){super(message);}
}
async function endpoint<T>(path:string,body?:object):Promise<T>{
 let response:Response;
 try{
  response=await fetch('/api/demo/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',
   headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(18000)});
 }catch{throw new DemoError('Sem resposta da plataforma. Confira a conexão e tente novamente.',0);}
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw new DemoError(
  response.status===401?'Acesso à integração indisponível. Confira o login do visualizador e a configuração da equipe.':
  result?.error??'Integração demonstrativa indisponível.',response.status);
 return result as T;
}
export async function checkPlatform():Promise<Platform>{
 const result=await endpoint<{mode?:string}>('status');
 if(result.mode==='online')return result.mode;
 throw new DemoError('A plataforma não confirmou o ambiente.',503);
}
export const identifyAccount=(code:string)=>endpoint<Identity>('fair-identify',{code:code.trim()});
function read():Pending|null{
 const value=sessionStorage.getItem(key);
 return value?JSON.parse(value) as Pending:null;
}
function write(item:Pending){sessionStorage.setItem(key,JSON.stringify(item));}
export function hasPending(){return read()!==null;}
async function start(item:Pending){
 const receipt=await endpoint<Receipt>('fair-start',{requestId:item.requestId,sessionId:item.sessionId,material:item.material});
 if(!receipt.id||receipt.state!=='started'||receipt.realCredits!==0)throw new DemoError('O servidor não confirmou o início.',409);
 item.id=receipt.id;write(item);
}
let starting:Promise<void>|null=null;
export async function startRecord(material:Material,account:Identity|null){
 if(hasPending())throw new DemoError('Confira o ciclo anterior antes de iniciar outro.',409);
 if(!account)throw new DemoError('Identifique sua conta para iniciar.',403);
 const item:Pending={sessionId:account.sessionId,requestId:crypto.randomUUID(),material:materialCode[material],arrived:false};
 write(item);
 starting=start(item);
 try{await starting;}
 catch(error){
  if(error instanceof DemoError&&error.status>=400&&error.status<500)sessionStorage.removeItem(key);
  throw error;
 }finally{starting=null;}
}
type Outcome={state:'cancelled';message:string}|{state:'completed';points:number;firstName?:string;balance?:number;message:string};
function describe(receipt:Receipt):Outcome{
 if(receipt.state==='cancelled')return {state:'cancelled',message:'Cancelamento confirmado pelo servidor · sem pontuação.'};
 if(receipt.state!=='completed'||receipt.realCredits!==0||!Number.isSafeInteger(receipt.points)||receipt.points<0)
  throw new DemoError('O servidor não confirmou o resultado do ciclo.',503);
 const points=receipt.points;
 const details=typeof receipt.firstName==='string'&&Number.isSafeInteger(receipt.balance)&&receipt.balance!>=0?{firstName:receipt.firstName,balance:receipt.balance}:{};
 return {state:'completed',points,...details,message:'Reciclagem virtual registrada'+' · +'+points+
  (points===1?' ponto ECOPOINT':' pontos ECOPOINT')};
}
async function reconcile(){
 if(starting)await starting.catch(()=>{});
 const item=read();
 if(!item)return null;
 // A start response may have been lost. Reuse its original key, then cancel an interrupted animation.
 try{if(!item.id)await start(item);}
 catch(error){
  if(error instanceof DemoError&&[403,404,409].includes(error.status))sessionStorage.removeItem(key);
  throw error;
 }
 const body={sessionId:item.sessionId,id:item.id};
 let receipt:Receipt;
 try{receipt=await endpoint<Receipt>(item.arrived?'fair-complete':'fair-cancel',body);}
 catch(error){
  if(!item.arrived||!(error instanceof DemoError)||![403,409].includes(error.status))throw error;
  // An expired identification may have completed just before the response was lost.
  receipt=await endpoint<Receipt>('fair-cancel',body);
  if(receipt.state==='cancelled'){sessionStorage.removeItem(key);throw error;}
 }
 if(receipt.id!==item.id)throw new DemoError('Resposta de outro ciclo recebida.',503);
 const message=describe(receipt);
 sessionStorage.removeItem(key);return message;
}
let checking:Promise<Outcome|null>|null=null;
export function recoverRecord(){
 if(!checking)checking=reconcile().finally(()=>{checking=null;});
 return checking;
}
export const abandonRecord=recoverRecord;
export function finishRecord(){
 const item=read();
 if(!item?.id)throw new DemoError('Registro do ciclo indisponível.',409);
 write({...item,arrived:true});
 return recoverRecord();
}
