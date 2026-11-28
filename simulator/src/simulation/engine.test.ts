import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {advance,begin,canRecord,freeze,initialDemo,makePlan,steps,tick,type Phase} from './engine';
import {available,bins,emptyCapacity,emptyCompartment,evaluateSample,faults,interlock,materials,occupancy,sampleFor,scenarios,storeItem,type Scenario} from './engineering';
import {abandonRecord,finishRecord,identifyAccount,startRecord,recoverRecord,hasPending} from '../ui/demoBridge';

afterEach(()=>vi.unstubAllGlobals());
const standard=(material:typeof materials[number],teaching=false)=>{
 const sample=sampleFor(material,'standard');
 return makePlan(material,sample,evaluateSample(material,sample),0,teaching);
};

describe('fluxo de reciclagem e intertravamentos',()=>{
 it.each(materials)('prepara a rota de %s, só registra após chegada e volta à condição inicial',(material)=>{
  const plan=standard(material);
  expect(plan.sequence.indexOf('select')).toBeLessThan(plan.sequence.indexOf('open'));
  expect(plan.sequence.indexOf('weigh')).toBeLessThan(plan.sequence.indexOf('validate'));
  expect(plan.sequence.includes('compact')).toBe(material!=='Papel');
  expect(plan.sequence.slice(-3)).toEqual(['route','drop','stored']);
  expect(plan.sequence.reduce((sum,phase)=>sum+steps[phase].seconds,0)-steps.stored.seconds).toBeGreaterThan(20);
  let s=begin(plan);
  for(const phase of plan.sequence){
   expect(s.phase).toBe(phase);
   expect(canRecord(s)).toBe(phase==='stored');
   s=advance(s);
  }
  expect(s).toBe(initialDemo);
 });
 it.each((Object.keys(scenarios) as Scenario[]).filter(s=>s!=='standard'))('devolve sem compactar ou registrar a amostra %s',(scenario)=>{
  const sample=sampleFor('Plástico',scenario);
  const decision=evaluateSample('Plástico',sample);
  expect(decision.accepted).toBe(false);
  const plan=makePlan('Plástico',sample,decision,0);
  expect(plan.sequence.slice(-2)).toEqual(['returnSlide','rejected']);
  expect(plan.sequence.includes('returnLift')).toBe(scenario!=='oversize');
  for(const step of ['select','open','compact','drop','stored'] as Phase[])expect(plan.sequence).not.toContain(step);
 });
 it('rejeita metal mesmo com indução quando as outras evidências são insuficientes',()=>{
  const sample=sampleFor('Metal','standard');
  expect(evaluateSample('Metal',{...sample,optical:null}).accepted).toBe(false);
  expect(evaluateSample('Metal',{...sample,inductive:false}).accepted).toBe(false);
 });
 it('separa massa, contagem e volume e impede que um recipiente cheio bloqueie os demais',()=>{
  let contents=emptyCapacity();
  for(let i=0;i<3;i++)contents=storeItem(contents,'Plástico',38);
  expect(occupancy(contents,'Plástico')).toBe(.75);
  contents=storeItem(contents,'Plástico',38);
  expect(contents.Plástico).toEqual({count:4,grams:152,volume:8});
  expect(available(contents,'Plástico')).toBe(false);
  expect(storeItem(contents,'Plástico',38)).toBe(contents);
  expect(available(contents,'Metal')).toBe(true);
  contents=storeItem(contents,'Metal',24);
  expect(contents.Metal).toEqual({count:1,grams:24,volume:1.5});
  contents={...contents,Plástico:emptyCompartment()};
  expect(available(contents,'Plástico')).toBe(true);
  expect(contents.Metal.count).toBe(1);
 });
 it('intertrava porta, gaveta, desmontagem e todas as condições de falha',()=>{
  const ready={fault:null,door:false,drawer:null,exploded:false};
  expect(interlock(ready)).toBe('');
  expect(interlock({...ready,door:true})).toContain('manutenção');
  expect(interlock({...ready,drawer:'Metal'})).toContain('manutenção');
  expect(interlock({...ready,exploded:true})).toContain('Remonte');
  for(const fault of Object.keys(faults) as (keyof typeof faults)[])expect(interlock({...ready,fault})).toBe(faults[fault]);
  const s=freeze(tick(begin(standard('Metal')),1));
  expect(s.stopped).toBe(true);
  expect(tick(s,120)).toBe(s);
  expect(canRecord(s)).toBe(false);
  expect(begin(standard('Metal')).phase).toBe('tare');
 });
 it('modo didático chega ao recipiente sem liberar registro',()=>{
  let s=begin(standard('Papel',true));
  while(s.running&&s.phase!=='stored')s=advance(s);
  expect(s.phase).toBe('stored');
  expect(canRecord(s)).toBe(false);
 });
 it('mantém 38 g PET, 24 g metal, 15 g papel como exemplos',()=>{
  expect(materials.map(m=>bins[m].grams)).toEqual([38,24,15]);
 });
});

describe('contrato do gateway',()=>{
 beforeEach(()=>{
  const items=new Map<string,string>();
  vi.stubGlobal('sessionStorage',{getItem:(k:string)=>items.get(k)??null,setItem:(k:string,v:string)=>items.set(k,v),removeItem:(k:string)=>items.delete(k)});
 });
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
 const account={sessionId:'sessao',firstName:'Conta',balance:0,expiresAt:'data'};
 const receipt=(state:string,points=3)=>Response.json({id:'ciclo',weight:38,points,state,scope:'online',realCredits:0});
 it('concilia início perdido com a mesma chave e cancela a animação interrompida',async()=>{
  const api=vi.fn().mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce(receipt('started')).mockResolvedValueOnce(receipt('cancelled'));
  vi.stubGlobal('fetch',api);
  await expect(startRecord('Plástico',account)).rejects.toThrow('Sem resposta');
  await expect(startRecord('Metal',account)).rejects.toThrow('ciclo anterior');
  await expect(recoverRecord()).resolves.toMatchObject({state:'cancelled',message:expect.stringContaining('Cancelamento confirmado')});
  expect(api.mock.calls[0][1].body).toBe(api.mock.calls[1][1].body);
  expect(hasPending()).toBe(false);
 });
 it('mantém a chegada pendente após perda de resposta e reenvia a mesma conclusão',async()=>{
  const api=vi.fn().mockResolvedValueOnce(receipt('started')).mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce(receipt('completed',1));
  vi.stubGlobal('fetch',api);
  await startRecord('Papel',account);
  await expect(finishRecord()).rejects.toThrow('Sem resposta');
  expect(hasPending()).toBe(true);
  await expect(recoverRecord()).resolves.toEqual({state:'completed',points:1,message:'Reciclagem virtual registrada · +1 ponto ECOPOINT'});
  expect(api.mock.calls[1][1].body).toBe(api.mock.calls[2][1].body);
  expect(hasPending()).toBe(false);
 });
 it('cancela sem chamar a conclusão e exige confirmação de estado do servidor',async()=>{
  const api=vi.fn().mockResolvedValueOnce(receipt('started')).mockResolvedValueOnce(receipt('cancelled'));
  vi.stubGlobal('fetch',api);await startRecord('Metal',account);
  await expect(abandonRecord()).resolves.toMatchObject({state:'cancelled',message:expect.stringContaining('sem pontuação')});
  expect(()=>finishRecord()).toThrow();
  expect(api.mock.calls.map(call=>call[0])).toEqual(['/api/demo/fair-start','/api/demo/fair-cancel']);
 });
 it('consulta o resultado final quando a identificação expirou após o envio',async()=>{
  const api=vi.fn().mockResolvedValueOnce(receipt('started')).mockResolvedValueOnce(Response.json({error:'Identificação expirada.'},{status:403})).mockResolvedValueOnce(receipt('completed'));
  vi.stubGlobal('fetch',api);await startRecord('Plástico',account);
  await expect(finishRecord()).resolves.toMatchObject({state:'completed',message:expect.stringContaining('+3 pontos ECOPOINT')});
 });
});
