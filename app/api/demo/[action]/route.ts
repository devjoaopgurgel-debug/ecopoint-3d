import {access,privateHeaders} from '../../../../lib/access';
async function forward(req:Request,params:Promise<{action:string}>){
 const denied=access(req);if(denied)return denied;
 const {action}=await params;
 if(!(req.method==='GET'?['user','result']:['start','complete','fair-identify','fair-start','fair-complete','fair-cancel']).includes(action))return new Response(null,{status:404,headers:privateHeaders});
 if(!process.env.ECOPOINT_SITE_URL||!process.env.DEMO_API_TOKEN)return Response.json({error:'Integração indisponível.'},{status:503,headers:privateHeaders});
 try{
  const target=new URL('/api/v1/demo/'+action,process.env.ECOPOINT_SITE_URL);
  if(action==='result')target.searchParams.set('id',new URL(req.url).searchParams.get('id')??'');
  if(req.method==='POST'&&(!req.headers.get('content-type')?.includes('application/json')||req.headers.get('sec-fetch-site')==='cross-site'))return new Response(null,{status:403,headers:privateHeaders});
  const body=req.method==='POST'?await req.text():undefined;
  if(body&&body.length>1024)return new Response(null,{status:413,headers:privateHeaders});
  const response=await fetch(target,{method:req.method,headers:{Authorization:'Bearer '+process.env.DEMO_API_TOKEN,'Content-Type':'application/json'},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
  return new Response(response.body,{status:response.status,headers:{...privateHeaders,'Content-Type':'application/json'}});
 }catch{return Response.json({error:'Conexão demonstrativa indisponível.'},{status:503,headers:privateHeaders});}
}
export function GET(req:Request,ctx:{params:Promise<{action:string}>}){return forward(req,ctx.params);}
export function POST(req:Request,ctx:{params:Promise<{action:string}>}){return forward(req,ctx.params);}
