import {afterEach,describe,it,expect,vi} from 'vitest';
import {initialDemo,nextDemo,steps} from './engine';
import {identifyAccount} from '../ui/demoBridge';

afterEach(()=>vi.unstubAllGlobals());
describe('demonstração e identificação',()=>{
 it('percorre as etapas e termina sem ultrapassar o fim',()=>{let state=initialDemo;for(let i=0;i<steps.length;i++)state=nextDemo(state);expect(state.step).toBe(steps.length-1);expect(state.running).toBe(true);state=nextDemo(state);expect(state.running).toBe(false);expect(state.step).toBe(steps.length-1)});
 it('consulta a conta no gateway privado e rejeita um QR desconhecido',async()=>{
  const api=vi.fn().mockResolvedValueOnce(Response.json({firstName:'Pessoa',sessionId:'sessao',expiresAt:'data'}))
   .mockResolvedValueOnce(Response.json({error:'Código desconhecido.'},{status:404}));
  vi.stubGlobal('fetch',api);
  const code='ECO-0123456789ABCDEF0123456789ABCDEF';
  await expect(identifyAccount(' '+code+' ')).resolves.toMatchObject({firstName:'Pessoa'});
  expect(api.mock.calls[0][0]).toBe('/api/demo/fair-identify');
  expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({code});
  await expect(identifyAccount('QR qualquer')).rejects.toThrow('Código desconhecido.');
 });
});
