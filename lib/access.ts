import {createHash,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';

export const privateHeaders={
 'Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'X-Frame-Options':'DENY',
 'Permissions-Policy':'camera=(self), microphone=(), geolocation=()',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};

const digest=(value:string)=>createHash('sha256').update(value).digest();
const attempts=new Map<string,{failures:number;until:number}>();
const windowMs=60_000,limit=8,maxKeys=1024;
function clientKey(request:Request){
 const client=process.env.VERCEL==='1'?request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim():undefined;
 return client&&isIP(client)?digest(client).toString('base64url'):'local';
}
function bucketFor(key:string,now:number){
 const prior=attempts.get(key);
 if(prior&&prior.until>now)return prior;
 attempts.delete(key);
 if(attempts.size>=maxKeys){
  for(const [entry,bucket] of attempts)if(bucket.until<=now)attempts.delete(entry);
  if(attempts.size>=maxKeys)return null;
 }
 const bucket={failures:0,until:now+windowMs};
 attempts.set(key,bucket);
 return bucket;
}

export function access(request:Request):Response|null{
 let members:Record<string,string>;
 try{
  members=JSON.parse(process.env.ECOPOINT_3D_MEMBERS??'{}');
  if(!members||Object.keys(members).length!==1||typeof members.ecopoint!=='string'||members.ecopoint.length<12||members.ecopoint.length>128)throw Error();
 }catch{return new Response('Ambiente privado indisponível.',{status:503,headers:privateHeaders});}
 const authorization=request.headers.get('authorization');
 if(authorization?.startsWith('Basic ')&&authorization.length<512){
  const now=Date.now(),key=clientKey(request),bucket=bucketFor(key,now);
  if(!bucket||bucket.failures>=limit){
   return new Response('Aguarde antes de tentar novamente.',{status:429,
    headers:{...privateHeaders,'Retry-After':String(bucket?Math.ceil((bucket.until-now)/1000):60)}});
  }
  const decoded=Buffer.from(authorization.slice(6),'base64').toString('utf8');
  const colon=decoded.indexOf(':');
  const name=colon<0?'':decoded.slice(0,colon);
  const secret=colon<0?'':decoded.slice(colon+1);
  const known=name==='ecopoint'?members.ecopoint:undefined;
  if(timingSafeEqual(digest(secret),digest(known??'invalid-account'))&&known){attempts.delete(key);return null;}
  bucket.failures++;
 }
 return new Response('Acesso restrito à equipe ECOPOINT.',{status:401,
  headers:{...privateHeaders,'WWW-Authenticate':'Basic realm="ECOPOINT 3D", charset="UTF-8"'}});
}
