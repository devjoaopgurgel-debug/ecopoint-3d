import {access,privateHeaders} from '../../../../lib/access';
async function forward(req:Request,params:Promise<{action:string}>){
 const denied=access(req);if(denied)return denied;
 const {action}=await params;
 if(!(req.method==='GET'?['user','result','status','history']:['start','complete','fair-identify','fair-start','fair-complete','fair-cancel']).includes(action))return new Response(null,{status:404,headers:privateHeaders});
 if(!process.env.ECOPOINT_SITE_URL||!process.env.DEMO_API_TOKEN)return Response.json({error:'Integração indisponível.'},{status:503,headers:privateHeaders});
 try{
  const upstream=new URL(process.env.ECOPOINT_SITE_URL);
  const local=process.env.NODE_ENV!=='production'&&upstream.protocol==='http:'&&['127.0.0.1','localhost'].includes(upstream.hostname);
  if((upstream.protocol!=='https:'&&!local)||upstream.username||upstream.password||upstream.pathname!=='/'||upstream.search||upstream.hash)
   return Response.json({error:'Integração indisponível.'},{status:503,headers:privateHeaders});
  if(action==='history'){
   const history=new URL('/painel/historico',upstream);
   if(!local)history.hash='simulacoes';
   return new Response(null,{status:303,headers:{...privateHeaders,Location:history.href}});
  }
  const target=new URL('/api/v1/demo/'+action,upstream);
  if(action==='result')target.searchParams.set('id',new URL(req.url).searchParams.get('id')??'');
  let body:string|undefined;
  if(req.method==='POST'){
   const origin=req.headers.get('origin');
   const requestURL=new URL(req.url);
   // Next dev may normalize req.url to localhost. Host retains the browser's original authority.
   const host=req.headers.get('host');
   const scheme=process.env.NODE_ENV==='production'?'https:':requestURL.protocol;
   const sameOrigin=!origin||origin===requestURL.origin||(host&&origin===scheme+'//'+host);
   if(req.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!=='application/json'||
     req.headers.get('sec-fetch-site')==='cross-site'||!sameOrigin)
    return new Response(null,{status:403,headers:privateHeaders});
   if(Number(req.headers.get('content-length'))>1024)return new Response(null,{status:413,headers:privateHeaders});
   const reader=req.body?.getReader();
   const chunks:Uint8Array[]=[];
   let size=0;
   if(reader){
    for(;;){
     const {done,value}=await reader.read();
     if(done)break;
     size+=value.byteLength;
     if(size>1024){void reader.cancel().catch(()=>{});return new Response(null,{status:413,headers:privateHeaders});}
     chunks.push(value);
    }
   }
   body=Buffer.concat(chunks).toString('utf8');
  }
  const response=await fetch(target,{method:req.method,headers:{Authorization:'Bearer '+process.env.DEMO_API_TOKEN,'Content-Type':'application/json'},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
  return new Response(response.body,{status:response.status,headers:{...privateHeaders,'Content-Type':'application/json'}});
 }catch{return Response.json({error:'Conexão demonstrativa indisponível.'},{status:503,headers:privateHeaders});}
}
export function GET(req:Request,ctx:{params:Promise<{action:string}>}){return forward(req,ctx.params);}
export function POST(req:Request,ctx:{params:Promise<{action:string}>}){return forward(req,ctx.params);}
