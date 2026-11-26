import {createContext,useContext} from 'react';

// A drag that ends where it started must still be treated as a drag.
export class PointerGesture {
 private pointers=new Set<number>();
 private x=0;
 private y=0;
 private moved=false;
 down(id:number,x:number,y:number,button:number){
  if(this.pointers.size===0){this.x=x;this.y=y;this.moved=button!==0;}
  else this.moved=true;
  this.pointers.add(id);
 }
 move(id:number,x:number,y:number){
  if(this.pointers.has(id)&&Math.hypot(x-this.x,y-this.y)>5)this.moved=true;
 }
 up(id:number,x:number,y:number,cancelled=false){
  this.move(id,x,y);
  this.pointers.delete(id);
  if(cancelled)this.moved=true;
 }
 canClick(delta:number){return !this.moved&&delta<=5;}
}
export const GestureContext=createContext<PointerGesture|null>(null);
export function useSceneClick(){
 const gesture=useContext(GestureContext);
 return (delta:number)=>gesture?.canClick(delta)??delta<=5;
}
