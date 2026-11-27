import {afterEach,describe,expect,it,vi} from 'vitest';
import {access,privateHeaders} from '../../../lib/access';

const password='senha-fixture-sem-uso-real';
const basic=(user:string,secret:string)=>'Basic '+Buffer.from(user+':'+secret).toString('base64');
const request=(ip:string,authorization?:string)=>new Request('https://visualizador.example.test/',{headers:{
 'x-vercel-forwarded-for':ip,...(authorization?{Authorization:authorization}:{})
}});
function environment(){
 vi.stubEnv('VERCEL','1');
 vi.stubEnv('ECOPOINT_3D_MEMBERS',JSON.stringify({ecopoint:password}));
}
afterEach(()=>{vi.unstubAllEnvs();vi.useRealTimers();});

describe('proteção do visualizador',()=>{
 it('exige login único e conserva cache privado',()=>{
  environment();
  expect(access(request('192.0.2.10'))?.status).toBe(401);
  expect(access(request('192.0.2.10',basic('outro',password)))?.status).toBe(401);
  expect(access(request('192.0.2.10',basic('ecopoint',password)))).toBe(null);
  expect(privateHeaders['Cache-Control']).toBe('private, no-store');
  expect(privateHeaders['Content-Security-Policy']).toContain("frame-ancestors 'none'");
 });
 it('limita tentativas incorretas por origem até expirar a janela',()=>{
  environment();vi.useFakeTimers();vi.setSystemTime(10_000);
  for(let i=0;i<8;i++)expect(access(request('192.0.2.20',basic('ecopoint','erro')))?.status).toBe(401);
  const denied=access(request('192.0.2.20',basic('ecopoint','erro')));
  expect(denied?.status).toBe(429);expect(denied?.headers.get('Retry-After')).toBe('60');
  expect(access(request('192.0.2.21',basic('ecopoint',password)))).toBe(null);
  vi.setSystemTime(75_000);
  expect(access(request('192.0.2.20',basic('ecopoint',password)))).toBe(null);
 });
 it('falha fechado quando a configuração privada está ausente',()=>{
  vi.stubEnv('ECOPOINT_3D_MEMBERS','');expect(access(request('192.0.2.30'))?.status).toBe(503);
 });
});
