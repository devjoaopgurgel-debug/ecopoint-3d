import {describe,expect,it} from 'vitest';
import {freeze,makePlan,steps,tick,type DemoState,type Phase,type Plan} from './engine';
import {bins,chuteExit,evaluateSample,landing,materials,sampleFor,type Material,type Scenario} from './engineering';
import {pose,routeFrames} from './motion';
const planFor=(material:Material,scenario:Scenario='standard')=>{
 const sample=sampleFor(material,scenario);
 return makePlan(material,sample,evaluateSample(material,sample),1);
};
function at(plan:Plan,phase:Phase,ratio=0):DemoState{
 return {phase,index:plan.sequence.indexOf(phase),elapsed:steps[phase].seconds*ratio,
  running:true,paused:false,stopped:false,plan};
}
describe('trajetórias e limites dos mecanismos',()=>{
 it.each(materials)('mantém continuidade a cada transição de %s',(material)=>{
  const plan=planFor(material),frames=routeFrames(plan);
  for(let i=1;i<plan.sequence.length;i++){
   const previous=pose(at(plan,plan.sequence[i-1],1),frames);
   const next=pose(at(plan,plan.sequence[i]),frames);
   previous.point.forEach((coordinate,index)=>expect(coordinate).toBeCloseTo(next.point[index],8));
   for(const channel of ['rotation','gate','press','hatch','compression','selector','ready','guard','lift'] as const)
    expect(previous[channel]).toBeCloseTo(next[channel],8);
  }
  expect(pose(at(plan,'route',1),frames).point).toEqual(chuteExit(material));
  expect(pose(at(plan,'stored'),frames).point).toEqual(landing(material,1));
  expect(pose(at(plan,'stored',1),frames).ready).toBe(0);
 });
 it('faz tara vazia, fecha entrada e posiciona a calha antes de liberar a queda',()=>{
  const plan=planFor('Plástico');
  expect(pose(at(plan,'tare',.5)).visible).toBe(false);
  expect(pose(at(plan,'intake',.5)).guard).toBe(1);
  expect(pose(at(plan,'weigh',.5)).guard).toBe(0);
  expect(pose(at(plan,'select',.5)).gate).toBe(0);
  expect(pose(at(plan,'open')).selector).toBe(-1);
  expect(pose(at(plan,'transfer')).gate).toBeCloseTo(1.45);
  expect(pose(at(plan,'transfer',.6)).point[1]).toBeLessThan(pose(at(plan,'open',1)).point[1]);
 });
 it.each(['Plástico','Metal'] as const)('prensa %s com proteção fechada e recolhe antes de descarregar',(material)=>{
  const plan=planFor(material);
  for(let i=0;i<=20;i++){
   const t=i/20, current=pose(at(plan,'compact',t));
   expect(current.gate).toBe(0);expect(current.guard).toBe(0);expect(current.hatch).toBe(0);
   const ramFace=-.55+.5915*current.press+.0225;
   const left=current.point[0]-.092*(1-.60*current.compression);
   expect(ramFace).toBeLessThanOrEqual(left+.006);
   expect(pose(at(plan,'retract',t)).hatch).toBe(0);
  }
  expect(pose(at(plan,'compact',1)).compression).toBe(1);
  expect(pose(at(plan,'dispatch',.2)).press).toBe(0);
  expect(pose(at(plan,'dispatch',.25)).point).toEqual(pose(at(plan,'dispatch')).point);
  expect(pose(at(plan,'dispatch',1)).point[1]+.169).toBeLessThan(-1.3875);
 });
 it('passa o papel atrás da câmara, sem mover prensa ou fundo',()=>{
  const plan=planFor('Papel');
  expect(plan.sequence).not.toContain('compact');
  expect(pose(at(plan,'transfer',1)).point[2]).toBeLessThan(.02);
  expect(pose(at(plan,'dispatch',1)).point[2]).toBeLessThan(-.2);
  expect(pose(at(plan,'route',1)).point[0]).toBe(bins.Papel.x);
  for(const phase of plan.sequence){
   const sample=pose(at(plan,phase,.6));
   expect(sample.press).toBe(0);expect(sample.hatch).toBe(0);expect(sample.compression).toBe(0);
  }
 });
 it('mantém a devolução contínua pela frente e limita a amostra muito grande à entrada',()=>{
  const plan=planFor('Metal','unknown');
  const before=pose(at(plan,'returnLift'));
  const raised=pose(at(plan,'returnLift',1));
  const outside=pose(at(plan,'returnSlide',1));
  expect(raised.point[1]).toBeGreaterThan(before.point[1]);
  expect(outside.point[2]).toBeGreaterThan(1);
  expect(outside.point).toEqual(pose(at(plan,'rejected')).point);
  for(const phase of plan.sequence)expect(pose(at(plan,phase,.5)).gate).toBe(0);
  const oversized=planFor('Plástico','oversize');
  for(const phase of oversized.sequence)expect(pose(at(oversized,phase,.6)).point[2]).toBeGreaterThan(1.16);
 });
 it('congela todos os canais em pausa e após uma condição insegura',()=>{
  const plan=planFor('Metal');
  for(const phase of ['transfer','compact','retract','dispatch','route'] as const){
   const paused={...at(plan,phase,.6),paused:true};
   const stopped=freeze(at(plan,phase,.6));
   expect(pose(tick(paused,2))).toEqual(pose(paused));
   expect(pose(tick(stopped,2))).toEqual(pose(stopped));
  }
 });
});
