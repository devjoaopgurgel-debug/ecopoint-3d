import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
if(!process.env.ECOPOINT_TEST_MAILBOX||!process.env.DEMO_API_TOKEN)throw Error('Use apenas o ambiente de testes local.');
const members=Object.fromEntries([1,2,3].map(i=>['membro'+i,randomBytes(40).toString('base64url')]));
const server=spawn(process.execPath,[resolve('node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','-p','3001'],{
 stdio:'inherit',
 env:{...process.env,ECOPOINT_3D_MEMBERS:JSON.stringify(members),ECOPOINT_SITE_URL:'http://127.0.0.1:3000'}
});
const auth='Basic '+Buffer.from('membro1:'+members.membro1).toString('base64');
const address='http://127.0.0.1:3001';
let ready=false;
try{
 for(let i=0;i<35;i++){
  try{ready=(await fetch(address)).status===401;if(ready)break;}catch{}
  await new Promise(r=>setTimeout(r,300));
 }
 if(!ready)throw Error('Servidor privado não iniciou.');
 const html=await fetch(address,{headers:{Authorization:auth}});
 if(!html.ok||html.headers.get('cache-control')!=='private, no-store')throw Error('Não foi possível verificar o acesso privado.');
 for(const [name,secret] of Object.entries(members)){
  const result=await fetch(address,{headers:{Authorization:'Basic '+Buffer.from(name+':'+secret).toString('base64')}});
  if(!result.ok)throw Error('Uma credencial autorizada foi recusada.');
 }
 const outsider=await fetch(address,{headers:{Authorization:'Basic '+Buffer.from('visitante:'+members.membro1).toString('base64')}});
 if(outsider.status!==401)throw Error('A rota aceitou uma conta fora da lista.');
 const path=(await html.text()).match(/src="\.?(\/assets\/[^"]+\.js)"/)?.[1];
 if(!path)throw Error('Build do simulador ausente.');
 if((await fetch(address+path)).status!==401||(await fetch(address+path,{headers:{Authorization:auth}})).status!==200)throw Error('Proteção dos assets falhou.');
 if((await fetch(address+'/api/demo/user')).status!==401)throw Error('Bridge aberta para visitantes.');
 const response=await fetch(address+'/api/demo/user',{headers:{Authorization:auth}});
 if(!response.ok||(await response.json()).alias!=='visitante-teste')throw Error('Bridge local indisponível.');
 const post=(action,body)=>fetch(address+'/api/demo/'+action,{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const created=await post('start',{requestId:crypto.randomUUID(),material:'PAPEL'});
 if(!created.ok)throw Error('Início demonstrativo indisponível.');
 const finished=await post('complete',{id:(await created.json()).id});
 if(!finished.ok||(await finished.json()).realCredits!==0)throw Error('Conclusão demonstrativa inválida.');
 console.log('✓ HTML, assets e bridge privados; integração de demonstração pelo gateway confirmada.');
}finally{server.kill();}
