import {describe,expect,it} from 'vitest';
import {PointerGesture} from './gesture';
describe('interação com a cena',()=>{
 it('aceita toque ou clique com deslocamento mínimo',()=>{
  const g=new PointerGesture();
  g.down(1,5,5,0);g.up(1,7,6);
  expect(g.canClick(2)).toBe(true);
 });
 it('bloqueia arrasto que volta ao ponto inicial e recupera no clique seguinte',()=>{
  const g=new PointerGesture();
  g.down(1,0,0,0);g.move(1,20,0);g.up(1,0,0);
  expect(g.canClick(0)).toBe(false);
  g.down(1,0,0,0);g.up(1,0,0);
  expect(g.canClick(0)).toBe(true);
 });
 it('bloqueia pinça, botão direito e gestos cancelados',()=>{
  const g=new PointerGesture();
  g.down(1,0,0,0);g.down(2,10,0,0);g.up(1,0,0);g.up(2,10,0);
  expect(g.canClick(0)).toBe(false);
  g.down(1,0,0,2);g.up(1,0,0);expect(g.canClick(0)).toBe(false);
  g.down(1,0,0,0);g.up(1,0,0,true);expect(g.canClick(0)).toBe(false);
 });
});
