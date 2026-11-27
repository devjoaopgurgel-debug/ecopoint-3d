import Label from './Label';
import {useMemo,type RefObject} from 'react';
import * as THREE from 'three';
import {bins,binFloor,chuteExit,landing,paperBend,paperExit,pressExit,type Compartment,type Material,type Point,type Shape} from '../simulation/engineering';

const ignoredRaycast:THREE.Mesh['raycast']=()=>{};
export function Box({pos,size,color,metalness=.25,opacity=1,radius=.06}:{
 pos:Point;size:Point;color:string;metalness?:number;opacity?:number;radius?:number;
}){
 // Dedicated engineering parts use few vertices and a visible material edge.
 const transparent=opacity<1;
 return <mesh position={pos} {...(transparent?{raycast:ignoredRaycast}:{})}>
  <boxGeometry args={size}/>
  <meshStandardMaterial color={color} metalness={metalness} roughness={radius>.02?.46:.34}
   transparent={transparent} opacity={opacity} depthWrite={!transparent}/>
 </mesh>;
}

const bottleOutline=[
 [0,-.166],[.059,-.166],[.088,-.146],[.086,-.105],[.082,-.089],[.089,-.073],
 [.092,-.016],[.086,.012],[.092,.039],[.091,.085],[.086,.112],[.064,.139],
 [.040,.166],[.032,.185],[.033,.217],[0,.217],
].map(([x,y])=>new THREE.Vector2(x,y));

export function Item({shape}:{shape:Shape}){
 const body=shape==='glass'?'#87b38c':'#71c6ae';
 if(shape==='stone')return <mesh rotation={[.2,.5,.31]} scale={[1.15,1,.88]}>
  <icosahedronGeometry args={[.124,0]}/><meshStandardMaterial color="#747b81" roughness={.92}/>
 </mesh>;
 if(shape==='battery')return <group>
  <mesh><cylinderGeometry args={[.05,.05,.21,16]}/><meshStandardMaterial color="#b696e0" metalness={.35}/></mesh>
  <mesh position={[0,.108,0]}><cylinderGeometry args={[.022,.022,.021,12]}/><meshStandardMaterial color="#dadddf" metalness={.7}/></mesh>
 </group>;
 if(shape==='oversize')return <group>
  <Box pos={[0,0,0]} size={[.94,.42,.48]} color="#9a704c"/>
  <Box pos={[0,0,.244]} size={[.94,.048,.011]} color="#d2b890"/>
 </group>;
 if(shape==='Papel')return <group>
  <Box pos={[0,0,0]} size={[.18,.32,.115]} color="#e0ba79"/>
  {[-.10,-.055,.065].map(y=><Box key={y} pos={[0,y,.059]} size={[.153,.008,.006]} color="#aa895e"/>)}
 </group>;
 if(shape==='Metal')return <group>
  <mesh><cylinderGeometry args={[.089,.088,.303,20]}/><meshStandardMaterial color="#7e9fbd" metalness={.62} roughness={.28}/></mesh>
  {[-.151,.151].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[.091,.091,.016,20]}/><meshStandardMaterial color="#d7e0e5" metalness={.78} roughness={.24}/></mesh>)}
  <Box pos={[0,.162,.011]} size={[.044,.008,.039]} color="#626e7a"/>
 </group>;
 return <group>
  <mesh><latheGeometry args={[bottleOutline,20]}/><meshStandardMaterial color={body} metalness={.16} roughness={.28} emissive="#104236" emissiveIntensity={.16}/></mesh>
  <mesh position={[0,.226,0]}><cylinderGeometry args={[.036,.036,.028,14]}/><meshStandardMaterial color="#326b64"/></mesh>
 </group>;
}

export function CompartmentModel({material,content,cut,groupRef}:{
 material:Material;content:Compartment;cut:boolean;groupRef:RefObject<THREE.Group|null>;
}){
 const bin=bins[material], x=bin.x;
 return <group ref={groupRef}>
  <Box pos={[x,binFloor-.033,0]} size={[.555,.066,1.23]} color={bin.color}/>
  {[-1,1].map(sign=><group key={sign}>
   <Box pos={[x+sign*.262,-2.025,0]} size={[.032,.365,1.23]} color={bin.color} opacity={cut?.66:1}/>
   <Box pos={[x+sign*.261,-1.827,0]} size={[.048,.04,1.23]} color={bin.light}/>
   <Box pos={[x+sign*.215,-2.278,0]} size={[.055,.036,1.27]} color="#a8b4b4" metalness={.67}/>
  </group>)}
  <Box pos={[x,-2.021,.60]} size={[.55,.375,.036]} color={bin.color} opacity={cut?.30:1}/>
  <Box pos={[x,-2.021,-.60]} size={[.55,.375,.036]} color={bin.color}/>
  <Box pos={[x,-1.83,.608]} size={[.56,.042,.046]} color={bin.light}/>
  <Box pos={[x,-1.83,-.608]} size={[.56,.042,.046]} color={bin.light}/>
  {[.627,-.643].map(z=><group key={z} position={[x,-1.921,z]} rotation={[0,z<0?Math.PI:0,0]}>
   <Box pos={[0,0,-.002]} size={[.27,.083,.014]} color="#253338"/>
   <Label position={[0,0,.009]} fontSize={.064} letterSpacing={.075} color={bin.light}>{bin.label}</Label>
  </group>)}
  <Box pos={[x,-2.067,-.649]} size={[.28,.055,.063]} color="#c5cdce" metalness={.59}/>
  {Array.from({length:content.count},(_,index)=><group key={index} position={landing(material,index)}
   rotation={[material==='Papel'?Math.PI/2:0,0,0]} scale={material==='Papel'?[1,1,1]:[.4,.7,1]}><Item shape={material}/></group>)}
 </group>;
}

export function Levels({filled,ready}:{filled:boolean[];ready:Material|null}){
 return <group>{Object.values(bins).map((bin,index)=><group key={bin.label}>
  <Box pos={[bin.x,-1.704,-.57]} size={[.12,.07,.098]} color="#3b4c52"/>
  <mesh position={[bin.x,-1.744,-.545]}>
   <boxGeometry args={[.07,.016,.056]}/>
   <meshStandardMaterial color={filled[index]?'#ff7557':bin.light} emissive={filled[index]?'#ff2919':bin.light}
    emissiveIntensity={ready===Object.keys(bins)[index]||filled[index]?.64:.18}/>
  </mesh>
 </group>)}</group>;
}

const yAxis=new THREE.Vector3(0,1,0);
export function Trough({from,to,width,color,opacity=1}:{
 from:Point;to:Point;width:number;color:string;opacity?:number;
}){
 const {center,orientation,distance}=useMemo(()=>{
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),diff=b.clone().sub(a);
  const distance=diff.length();
  // Route along local Z. Keep the channel upright even when it slopes sideways.
  const matrix=new THREE.Matrix4().lookAt(a,b,yAxis);
  return {center:a.lerp(b,.5),orientation:new THREE.Quaternion().setFromRotationMatrix(matrix),distance};
 },[from,to]);
 return <group position={center} quaternion={orientation}>
  <Box pos={[0,0,0]} size={[width,.029,distance+.025]} color={color} metalness={.54} opacity={opacity}/>
  {[-1,1].map(x=><Box key={x} pos={[x*(width/2-.013),.045,0]} size={[.026,.09,distance+.025]} color={color} opacity={opacity}/>)}
 </group>;
}

export const floorOfRoute=(point:Point,offset=.10):Point=>[point[0],point[1]-offset,point[2]];
const transform=(point:Point,dy:number):Point=>[point[0],point[1]+dy,point[2]];
export const routeOrigin={press:transform(pressExit,-.12),paper:transform(paperExit,-.058)};
export const routeEnds={
 Plástico:transform(chuteExit('Plástico'),-.12),
 Metal:transform(chuteExit('Metal'),-.12),
 Papel:transform(chuteExit('Papel'),-.058),
} as const;
const paperSlope:[Point,Point,Point]=[[0,-.90,.33],floorOfRoute(paperBend,.0575),routeOrigin.paper];
export function PaperBranch(){
 return <group>
  <Trough from={paperSlope[0]} to={paperSlope[1]} width={.32} color="#527491" opacity={.83}/>
  <Trough from={paperSlope[1]} to={paperSlope[2]} width={.32} color="#527491" opacity={.83}/>
 </group>;
}
