import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {MOUSE,TOUCH,Spherical,Vector3} from 'three';
import type {OrbitControls as Controls} from 'three-stdlib';

export type View='geral'|'frente'|'traseira'|'esquerda'|'direita'|'superior'|'inferior'|'balanca'|'prensa'|'coleta'|'eletronica'|'monitor'|'entrada'|'percursos'|'manutencao';
const directions:Record<View,[number,number,number]>={
 monitor:[.18,.12,3.14],entrada:[1.0,.52,3.75],percursos:[1.65,.68,4.2],manutencao:[2.4,1.2,-7.6],
 geral:[4.15,2.55,6.4],frente:[0,.35,8],traseira:[0,.35,-8],
 balanca:[1.12,.96,3.0],prensa:[1.25,.70,2.92],coleta:[1.18,.50,3.25],eletronica:[1.08,.40,3.40],esquerda:[-8,.35,0],direita:[8,.35,0],superior:[0,8,.27],inferior:[0,-8,.27],
};
const focused:Partial<Record<View,number>>={monitor:1.39,entrada:-.25,percursos:-1.17,manutencao:-.50,balanca:-.45,prensa:-1.11,coleta:-1.82,eletronica:.96};
const mouse={LEFT:MOUSE.ROTATE,MIDDLE:MOUSE.DOLLY,RIGHT:MOUSE.PAN};
const touch={ONE:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN};

export function CameraRig({view,reset,exploded,guided=false}:{view:View;reset:number;exploded:boolean;guided?:boolean}){
 const camera=useThree(state=>state.camera);
 const size=useThree(state=>state.size);
 const invalidate=useThree(state=>state.invalidate);
 const controls=useRef<Controls>(null);
 const active=useRef(true);
 const {destination,center,offset,from,to}=useMemo(()=>({
  destination:new Vector3(), center:new Vector3(0,-.13,0), offset:new Vector3(),
  from:new Spherical(), to:new Spherical(),
 }),[]);
 const saved=useRef<{position:Vector3;target:Vector3;center:Vector3}|null>(null);
 const aspect=size.width/Math.max(1,size.height);
 // Fit the tall model on portrait canvases while reserving room for controls.
 const scale=Math.max(1,(guided?.88:.58)/Math.max(.2,aspect));
 useEffect(()=>{
  const orbit=controls.current;
  if(guided&&!saved.current&&orbit)saved.current={position:camera.position.clone(),target:orbit.target.clone(),center:center.clone()};
  if(!guided&&saved.current&&orbit){
   const previous=saved.current;saved.current=null;active.current=false;
   center.copy(previous.center);orbit.target.copy(previous.target);camera.position.copy(previous.position);orbit.update();invalidate();return;
  }
  destination.set(...directions[view]).multiplyScalar(scale*(exploded?1.19:1.11));
  center.set(0,focused[view]??-.13,0);
  active.current=true;invalidate();
 },[view,reset,scale,exploded,destination,center,invalidate,guided,camera]);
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
   else invalidate();
  }
  // Keep panning bounded so the zoom limit remains centred around the machine.
  if(orbit.target.distanceToSquared(center)>.95*.95){
   offset.copy(orbit.target).sub(center).clampLength(0,.95).add(center).sub(orbit.target);
   orbit.target.add(offset);
   camera.position.add(offset);
  }
 });
 return <OrbitControls ref={controls} enabled={!guided} enableDamping dampingFactor={.09} rotateSpeed={.82}
  minDistance={focused[view]===undefined?3.40:2.30} maxDistance={Math.max(15,10*scale)}
  minPolarAngle={.035} maxPolarAngle={Math.PI-.035}
  mouseButtons={mouse} touches={touch} onStart={()=>{active.current=false;}}/>;
}
