import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {MOUSE,TOUCH,Spherical,Vector3} from 'three';
import type {OrbitControls as Controls} from 'three-stdlib';

export type View='geral'|'frente'|'traseira'|'esquerda'|'direita'|'superior'|'inferior'|'balanca';
const directions:Record<View,[number,number,number]>={
 geral:[4.15,2.55,6.4],frente:[0,.35,8],traseira:[0,.35,-8],
 balanca:[1.55,1.04,3.65],esquerda:[-8,.35,0],direita:[8,.35,0],superior:[0,8,.27],inferior:[0,-8,.27],
};
const mouse={LEFT:MOUSE.ROTATE,MIDDLE:MOUSE.DOLLY,RIGHT:MOUSE.PAN};
const touch={ONE:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN};

export function CameraRig({view,reset,exploded}:{view:View;reset:number;exploded:boolean}){
 const camera=useThree(state=>state.camera);
 const size=useThree(state=>state.size);
 const controls=useRef<Controls>(null);
 const active=useRef(true);
 const mode=useRef(exploded);
 mode.current=exploded;
 const {destination,center,offset,from,to}=useMemo(()=>({
  destination:new Vector3(), center:new Vector3(0,-.13,0), offset:new Vector3(),
  from:new Spherical(), to:new Spherical(),
 }),[]);
 const aspect=size.width/Math.max(1,size.height);
 // Fit the tall model on portrait canvases while reserving room for controls.
 const scale=Math.max(1,.58/Math.max(.2,aspect));
 useEffect(()=>{
  destination.set(...directions[view]).multiplyScalar(scale*(mode.current?1.19:1.11));
  center.set(0,view==='balanca'?-.64:-.13,0);
  active.current=true;
 },[view,reset,scale,destination,center]);
 useFrame((_,dt)=>{
  const orbit=controls.current;
  if(!orbit)return;
  if(active.current){
   const blend=1-Math.exp(-8*dt);
   // Orbit to the next preset along an arc, including opposite views.
   from.setFromVector3(offset.copy(camera.position).sub(orbit.target));
   to.setFromVector3(destination);
   const angle=Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta));
   from.theta+=angle*blend;
   from.phi+=(to.phi-from.phi)*blend;
   from.radius+=(to.radius-from.radius)*blend;
   orbit.target.lerp(center,blend);
   camera.position.copy(orbit.target).add(offset.setFromSpherical(from));
   orbit.update();
   if(Math.abs(angle)<.003&&Math.abs(to.phi-from.phi)<.003&&Math.abs(to.radius-from.radius)<.02&&orbit.target.distanceToSquared(center)<.0004)active.current=false;
  }
  // Keep panning bounded so the zoom limit remains centred around the machine.
  if(orbit.target.lengthSq()>.92*.92){
   offset.copy(orbit.target).clampLength(0,.92).sub(orbit.target);
   orbit.target.add(offset);
   camera.position.add(offset);
  }
 });
 return <OrbitControls ref={controls} enableDamping dampingFactor={.09} rotateSpeed={.82}
  minDistance={3.75} maxDistance={Math.max(15,10*scale)}
  minPolarAngle={.035} maxPolarAngle={Math.PI-.035}
  mouseButtons={mouse} touches={touch} onStart={()=>{active.current=false;}}/>;
}
