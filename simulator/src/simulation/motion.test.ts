import {describe,it,expect} from 'vitest';
import {pose,tick,duration} from './motion';
import type {DemoState} from './engine';
const state=(step:number,elapsed=0):DemoState=>({step,elapsed,running:true,paused:false});
describe('trajetória e relógio',()=>{
 it('compacta somente com objeto na câmara e comporta fechada',()=>{const ready=pose(state(10));expect(ready.y).toBe(-1.3);expect(ready.gate).toBe(0);expect(ready.compression).toBe(0);expect(pose(state(10,.5)).compression).toBe(0);const pressed=pose(state(10,2));expect(pressed.press).toBe(1);expect(pressed.compression).toBeCloseTo(1);expect(pressed.hatch).toBe(0)});
 it('retrai a prensa antes de abrir o fundo e liberar a coleta',()=>{for(let elapsed=0;elapsed<=2;elapsed+=.1){const retract=pose(state(11,elapsed));expect(retract.hatch).toBe(0);expect(retract.y).toBeCloseTo(-1.348)}expect(pose(state(12)).press).toBe(0);expect(pose(state(12,.5)).y).toBeCloseTo(-1.348);expect(pose(state(12,.6)).hatch).toBe(1);expect(pose(state(12,1)).y).toBeLessThan(-1.348)});
 it('encaminha papel dobrado sem mover a prensa e mantém continuidade',()=>{
   for(let step=9;step<=13;step++){
     const start=pose(state(step),'Papel'), end=pose(state(step,duration(step)),'Papel');
     expect(end.press).toBe(0);
     expect(end.compression).toBe(0);
     if(step<13)expect(end.y).toBeCloseTo(pose(state(step+1),'Papel').y);
     if(step<12)expect(start.hatch).toBe(0);
   }
   expect(pose(state(13),'Papel').y-.16).toBeCloseTo(-2.1175);
 });
 it('congela também prensa, deformação e fundo durante pausa',()=>{for(const step of [10,11,12]){const s={...state(step,1),paused:true};expect(pose(tick(s,4))).toEqual(pose(s))}});

 it('congela tempo e pose na pausa',()=>{const s={...state(8,.7),paused:true};expect(tick(s,5)).toBe(s);expect(pose(tick(s,5))).toEqual(pose(s))});
 it('só permite queda depois da abertura',()=>{expect(pose(state(7,2)).gate).toBeCloseTo(1.45);expect(pose(state(7,2)).y).toBe(-.44);expect(pose(state(8,1)).y).toBeLessThan(-.44)});
 it('mantém continuidade entre etapas e objeto acima do fundo',()=>{for(let i=1;i<13;i++){const a=pose(state(i,duration(i))),b=pose(state(i+1));expect(a.y).toBeCloseTo(b.y);expect(a.z).toBeCloseTo(b.z);expect(a.rotation).toBeCloseTo(b.rotation);expect(a.gate).toBeCloseTo(b.gate);expect(a.press).toBeCloseTo(b.press);expect(a.hatch).toBeCloseTo(b.hatch);expect(a.compression).toBeCloseTo(b.compression)}expect(pose(state(13)).y-.112).toBeGreaterThan(-2.1175)});
 it('termina todos os materiais no estado inicial',()=>{let s=state(0);for(let i=0;i<650;i++)s=tick(s,.05);expect(s.step).toBe(-1);expect(s.running).toBe(false);expect(pose(s).visible).toBe(false)});
});
