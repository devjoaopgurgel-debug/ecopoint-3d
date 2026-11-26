import type {Material} from '../machine/Display';
const materialCode={Plástico:'PET',Metal:'METAL',Papel:'PAPEL'} as const;
export type Quote={weight:number;points:number};
export type Identity={sessionId:string;firstName:string;expiresAt:string};
type Operation=Quote&{id:string;sessionId?:string};
const offlineWeights={Plástico:38,Metal:24,Papel:15} as const;
let active:Operation|null=null;
let generation=0;

class DemoError extends Error{
 constructor(message:string,readonly status:number){super(message);}
}
async function endpoint<T>(path:string,body:object):Promise<T>{
 const response=await fetch('/api/demo/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw new DemoError(result?.error??'Integração demonstrativa indisponível.',response.status);
 return result as T;
}
export const identifyAccount=(code:string)=>endpoint<Identity>('fair-identify',{code:code.trim()});

export async function startRecord(material:Material,identity:Identity|null):Promise<Quote|null>{
 const current=++generation;
 const request={material:materialCode[material],requestId:crypto.randomUUID()};
 try{
  const operation=identity
   ?{...await endpoint<Operation>('fair-start',{...request,sessionId:identity.sessionId}),sessionId:identity.sessionId}
   :await endpoint<{id:string;simulated_grams:number;simulated_points:number}>('start',request).then(result=>({id:result.id,weight:result.simulated_grams,points:result.simulated_points}));
  if(current!==generation){await cancel(operation);return null;}
  active=operation;return operation;
 }catch(error){
  if(current!==generation)return null;
  if(identity)throw error;
  return {weight:offlineWeights[material],points:0};
 }
}
async function cancel(operation:Operation){
 if(operation.sessionId)await endpoint('fair-cancel',{id:operation.id,sessionId:operation.sessionId});
}
export async function abandonRecord(){
 generation++;
 const operation=active;active=null;
 if(operation)await cancel(operation);
}
export async function finishRecord(onResult:(message:string)=>void){
 const current=generation,operation=active;active=null;
 const report=(message:string)=>{if(current===generation)onResult(message);};
 if(!operation){report('Simulação local concluída · sem registro ou crédito');return;}
 const linked=Boolean(operation.sessionId);
 const body=linked?{id:operation.id,sessionId:operation.sessionId}:{id:operation.id};
 const action=linked?'fair-complete':'complete';
 try{
  const complete=()=>endpoint<{weight?:number;points?:number;scope?:'online'}>(action,body);
  const result=await complete().catch(async error=>{
   if(error instanceof DemoError&&error.status<500)throw error;
   return complete();
  });
  if(result.scope==='online'){
   report('Simulação online registrada · +'+result.points+' pontos simulados');
   return;
  }
  report(linked?'Depósito de feira registrado · +'+result.points+' pontos demonstrativos':'Demonstração registrada · 0 pontos reais');
 }catch(error){report(error instanceof DemoError?error.message:'Não foi possível confirmar o registro do ciclo. Confira com a equipe.');}
}
