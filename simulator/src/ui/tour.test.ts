import {describe,expect,it} from 'vitest';
import {tour} from './tour';
describe('Roteiro da apresentação',()=>{
 it('possui 14 etapas manuais com câmera, texto e destaque',()=>{
  expect(tour).toHaveLength(14);
  expect(new Set(tour.map(s=>s.title)).size).toEqual(14);
  for(const step of tour){expect(step.parts.length).toBeGreaterThan(0);expect(step.description).toBeTruthy();expect(step.view).toBeTruthy();}
 });
 it('usa apenas percursos didáticos existentes',()=>{
  for(const stop of tour)for(const {demo,seconds} of stop.cues??[]){
   expect(seconds).toBeGreaterThan(0);
   if(demo.plan){expect(demo.plan.teaching).toBe(true);expect(demo.plan.sequence[demo.index]).toBe(demo.phase);}
  }
 });
 it('devolve o item incompatível, preserva o desvio do papel e abre a porta antes de retirar o recipiente',()=>{
  expect(tour[6].cues?.every(({demo})=>demo.plan?.decision.accepted===false)).toBe(true);
  expect(tour[9].cues?.filter(c=>c.demo.phase==='compact').map(c=>c.demo.plan?.material)).toEqual(['Plástico','Metal']);
  expect(tour[9].cues?.at(-1)?.demo.plan?.material).toBe('Papel');
  expect(tour[11].cues?.map(c=>Boolean(c.door))).toEqual([false,true,true]);expect(tour[11].cues?.at(-1)?.drawer).toBe('Plástico');
 });
});
