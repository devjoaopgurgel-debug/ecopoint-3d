import {createHash,timingSafeEqual} from 'node:crypto';
export const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
export function access(request:Request):Response|null{
 let members:Record<string,string>;
 try {
  members=JSON.parse(process.env.ECOPOINT_3D_MEMBERS??'{}');
  const values=Object.values(members);
  if(Object.keys(members).length!==3||values.some(v=>typeof v!=='string'||v.length<32||v.length>128)||new Set(values).size!==3)throw Error();
 }catch{return new Response('Ambiente privado indisponível.',{status:503,headers:privateHeaders});}
 const authorization=request.headers.get('authorization');
 if(authorization?.startsWith('Basic ')&&authorization.length<512){
  const decoded=Buffer.from(authorization.slice(6),'base64').toString('utf8');
  const colon=decoded.indexOf(':');
  const name=decoded.slice(0,colon);
  const secret=colon===-1?'':decoded.slice(colon+1);
  const known=Object.hasOwn(members,name)?members[name]:undefined;
  const digest=(value:string)=>createHash('sha256').update(value).digest();
  if(timingSafeEqual(digest(secret),digest(known??'invalid-account'))&&known)return null;
 }
 return new Response('Acesso restrito à equipe ECOPOINT.',{status:401,headers:{...privateHeaders,'WWW-Authenticate':'Basic realm="ECOPOINT 3D", charset="UTF-8"'}});
}
