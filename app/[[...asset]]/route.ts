import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {access,privateHeaders} from '../../lib/access';
const extensions:Record<string,string>={js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',woff:'font/woff',woff2:'font/woff2',png:'image/png',txt:'text/plain; charset=utf-8'};
export async function GET(req:Request,{params}:{params:Promise<{asset?:string[]}>}){
 const denied=access(req);if(denied)return denied;
 const parts=(await params).asset??[];
 const path=parts.length?parts.join('/'):'index.html';
 if(!/^(index\.html|assets\/[A-Za-z0-9_.-]+)$/.test(path))return new Response(null,{status:404,headers:privateHeaders});
 const type=path==='index.html'?'text/html; charset=utf-8':extensions[path.split('.').pop()??''];
 if(!type)return new Response(null,{status:404,headers:privateHeaders});
 try{
  const bytes=await readFile(resolve(process.cwd(),'simulator','dist',path));
  return new Response(new Uint8Array(bytes),{headers:{...privateHeaders,'Content-Type':type}});
 }catch{return new Response(null,{status:404,headers:privateHeaders});}
}
