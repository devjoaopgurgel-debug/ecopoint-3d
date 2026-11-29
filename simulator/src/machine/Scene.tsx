import {tour,type TourPosition,type TourDisplay} from '../ui/tour';
import {emptyCapacity,storeItem} from '../simulation/engineering';
import {initialDemo} from '../simulation/engine';
import type {DisplayNotice} from './screen-content';
import {pose,routeFrames} from '../simulation/motion';
import {available,bins,evaluateSample,materials,sampleFor,type Capacity,type Material,type Point} from '../simulation/engineering';
import {Box as Plate,CompartmentModel,Item,Levels,PaperBranch,Trough,routeOrigin,routeEnds} from './EngineeringParts';
import Display from './Display';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {CameraRig,type View} from './CameraRig';
import {GestureContext,PointerGesture,useSceneClick} from './gesture';
import {Html,RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import Label from './Label';
import type {ComponentId} from '../data/components';
import {makePlan,steps,type DemoState,type Plan} from '../simulation/engine';
export type {View} from './CameraRig';
export type Screen='inicio'|'identificacao'|'selecao'|'deposito'|'pesagem'|'resultado'|'compactacao'|'coleta'|'final'|'rejeicao';
type Props={guide?:TourPosition|null;tourDisplay?:TourDisplay;clipStarted?:number;material:Material;setMaterial:(m:Material)=>void;onManual:()=>void;reset:number;inspection:number;view:View;interior:boolean;exploded:boolean;wires:boolean;selected:ComponentId|null;onSelect:(id:ComponentId)=>void;screen:Screen;setScreen:(s:Screen)=>void;user:string|null;balance:number|null;notice:DisplayNotice|null;saving:boolean;pending:boolean;teaching:boolean;onScan:()=>void;onDemo:()=>void;demo:DemoState;reading:number|null;doorOpen:boolean;drawer:Material|null;capacity:Capacity;blocked:string;economy:boolean;showPath:boolean;};
const silver='#aab4b8',graphite='#252b30';
function visibleHit(object:THREE.Object3D){for(let node:THREE.Object3D|null=object;node;node=node.parent)if(!node.visible)return false;return true}
function Part({id,children,onSelect,selected}: {id:ComponentId;children:React.ReactNode;onSelect:(id:ComponentId)=>void;selected:boolean}){const canClick=useSceneClick();const [hover,setHover]=useState(false);const highlight=useRef<THREE.Group>(null);useEffect(()=>{if(!hover&&!selected)return;const originals:{m:THREE.MeshStandardMaterial;c:THREE.Color;i:number}[]=[];highlight.current?.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material;if(m instanceof THREE.MeshStandardMaterial){originals.push({m,c:m.emissive.clone(),i:m.emissiveIntensity});m.emissive.set('#2fa98d');m.emissiveIntensity=.45}}});return()=>originals.forEach(({m,c,i})=>{m.emissive.copy(c);m.emissiveIntensity=i})},[hover,selected]);return <group ref={highlight} onPointerOver={e=>{if(!visibleHit(e.object))return;e.stopPropagation();setHover(true);document.body.style.cursor='pointer'}} onPointerOut={e=>{e.stopPropagation();setHover(false);document.body.style.cursor='auto'}} onClick={e=>{if(!visibleHit(e.object))return;e.stopPropagation();if(!canClick(e.delta))return;onSelect(id)}}>{children}{(hover||selected)&&<pointLight color='#6affc8' intensity={1.5} distance={5}/ >}{hover&&<Html center position={[0,.3,0]} style={{pointerEvents:'none'}}><span className="part-tip">{id.toUpperCase()}</span></Html>}</group>}
const skipPicking: THREE.Mesh['raycast'] = () => {};

function Box({pos, size, color, metalness=.25, opacity=1, radius=.06}: {
 pos: [number,number,number];
 size: [number,number,number];
 color: string;
 metalness?: number;
 opacity?: number;
 radius?: number;
}){
 if (opacity <= 0) return null;
 const translucent = opacity < 1;
 return (
  <RoundedBox
   position={pos}
   args={size}
   radius={Math.min(radius, Math.min(...size)/2-.001)}
   smoothness={3}
   {...(translucent ? {raycast: skipPicking} : {})}
  >
   <meshStandardMaterial
    color={color}
    metalness={metalness}
    roughness={.38}
    transparent={translucent}
    opacity={opacity}
    depthWrite={!translucent}
   />
  </RoundedBox>
 );
}

function Screw({position,rotation}: {position:[number,number,number];rotation?:[number,number,number]}){return <group position={position} rotation={rotation}><mesh><cylinderGeometry args={[.035,.035,.015,16]}/><meshStandardMaterial color="#d9e1e1" metalness={.9} roughness={.25}/></mesh><mesh position={[0,.009,0]} rotation={[0,Math.PI/4,0]}><boxGeometry args={[.035,.003,.006]}/><meshBasicMaterial color="#343c40"/></mesh></group>}
function Pipe({points,color,r=.014}: {points:Point[];color:string;r?:number}){const curve=useMemo(()=>new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)),false,'centripetal'),[points]);return <mesh><tubeGeometry args={[curve,24,r,8,false]}/><meshStandardMaterial color={color} roughness={.5}/></mesh>}
function Wire({points,color,onSelect,label,selected}: {points:Point[];color:string;onSelect:()=>void;label:string;selected:boolean}){const canClick=useSceneClick();const [hover,setHover]=useState(false);const highlight=useRef<THREE.Group>(null);useEffect(()=>{if(!hover&&!selected)return;const originals:{m:THREE.MeshStandardMaterial;c:THREE.Color;i:number}[]=[];highlight.current?.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material;if(m instanceof THREE.MeshStandardMaterial){originals.push({m,c:m.emissive.clone(),i:m.emissiveIntensity});m.emissive.set('#2fa98d');m.emissiveIntensity=.45}}});return()=>originals.forEach(({m,c,i})=>{m.emissive.copy(c);m.emissiveIntensity=i})},[hover,selected]);return <group ref={highlight} onPointerOver={e=>{if(!visibleHit(e.object))return;e.stopPropagation();setHover(true);document.body.style.cursor='pointer'}} onPointerOut={e=>{e.stopPropagation();setHover(false);document.body.style.cursor='auto'}} onClick={e=>{if(!visibleHit(e.object)||!canClick(e.delta))return;e.stopPropagation();onSelect()}}><Pipe points={points} color={hover||selected?'#eaffaa':color} r={hover||selected?.023:.014}/>{hover&&<Html position={points[points.length-1]} style={{pointerEvents:'none'}}><span className="part-tip">{label}</span></Html>}</group>}

const wireRoutes:{id:ComponentId;label:string;color:string;points:Point[]}[]=[
 {id:'hx711',label:'Sinal · HX711 → ESP32',color:'#d4ae60',points:[[.31,1.22,-.435],[.19,1.13,-.405],[-.08,1.13,-.405],[-.21,1.12,-.428]]},
 {id:'celula',label:'Sinal · célula → HX711',color:'#dfae69',points:[[.54,1.23,-.435],[.85,1.16,-.60],[.86,.74,-.62],[.86,-.68,-.62],[.68,-.85,-.48],[.34,-.79,-.20]]},
 {id:'sensor',label:'Sinal · presença → ESP32',color:'#5ba9a2',points:[[-.58,1.07,-.42],[-.91,.94,-.57],[-.91,-.14,-.57],[-.91,-.25,.22],[-.58,-.25,.34]]},
 {id:'servo',label:'Comando · ESP32 → servo',color:'#ba8f79',points:[[-.22,1.19,-.43],[.2,.97,-.44],[.89,.89,-.61],[.89,-.65,-.61],[.9,-.76,.02],[.86,-.75,.15]]},
 {id:'display',label:'Interface · ESP32 → display',color:'#7f96c7',points:[[-.56,1.53,-.42],[-.92,1.78,-.5],[-.92,1.95,.61],[-.92,1.88,.72]]},
 {id:'optico',label:'Sinal · câmera e leitura de formato',color:'#5ba9a2',points:[[-.58,1.05,-.45],[-.92,.88,-.53],[-.92,.23,-.48],[-.62,.11,-.16]]},
 {id:'indutivo',label:'Sinal · proximidade metálica',color:'#5ba9a2',points:[[-.34,1.13,-.45],[.79,1.01,-.53],[.91,.84,-.55],[.91,-.31,.28],[.60,-.35,.46]]},
 {id:'alimentacao',label:'Controle · fonte isolada → placas',color:'#c27468',points:[[.46,.59,-.48],[.34,.87,-.39],[-.33,.89,-.39],[-.55,.98,-.42]]},
 {id:'alimentacao',label:'Potência · fonte → acionamento',color:'#d18b63',points:[[.74,.58,-.48],[.91,.46,-.52],[.92,-.85,-.49],[.82,-1.06,-.46],[-.84,-1.08,-.42],[-.86,-1.16,.32]]},
 {id:'nivel',label:'Sinal · detectores de ocupação',color:'#5ba9a2',points:[[.85,.95,-.57],[.88,-1.53,-.58],[.65,-1.69,-.56],[0,-1.68,-.57],[-.64,-1.69,-.57]]},
];
function CourseTrace({plan}:{plan:Plan}){
 const line=useMemo(()=>{
  const frames=routeFrames(plan);
  const points=plan.sequence.flatMap((phase,index)=>Array.from({length:5},(_,sample)=>{
   const frame={phase,index,elapsed:sample*steps[phase].seconds/5,running:true,paused:false,stopped:false,plan};
   return new THREE.Vector3(...pose(frame,frames).point);
  }));
  const geometry=new THREE.BufferGeometry().setFromPoints(points);
  const material=new THREE.LineDashedMaterial({color:plan.decision.accepted?bins[plan.material].color:'#bb6335',
   dashSize:.073,gapSize:.038,depthTest:false,transparent:true,opacity:.88});
  const path=new THREE.Line(geometry,material);path.computeLineDistances();path.renderOrder=5;path.raycast=skipPicking;
  return path;
 },[plan]);
 useEffect(()=>()=>{line.geometry.dispose();line.material.dispose();},[line]);
 return <primitive object={line}/>;
}

function Machine(p:Props){
 const drive=useRef<THREE.Group>(null),gate=useRef<THREE.Group>(null),guard=useRef<THREE.Group>(null);
 const rod=useRef<THREE.Mesh>(null),ram=useRef<THREE.Group>(null),floor=useRef<THREE.Group>(null);
 const door=useRef<THREE.Group>(null),front=useRef<THREE.Group>(null),back=useRef<THREE.Group>(null);
 const item=useRef<THREE.Group>(null),cradle=useRef<THREE.Group>(null),splitter=useRef<THREE.Group>(null);
 const selector=useRef<THREE.Group>(null),chute=useRef<THREE.Group>(null),pet=useRef<THREE.Group>(null);
 const metal=useRef<THREE.Group>(null),paper=useRef<THREE.Group>(null);
 const preview=useRef(0);
 const invalidate=useThree(state=>state.invalidate);
 useEffect(()=>invalidate(),[p,invalidate]);
 const plan=p.demo.plan;
 const frames=useMemo(()=>plan?routeFrames(plan):[],[plan]);
 const vectors=useMemo(()=>({from:new THREE.Vector3(...routeOrigin.press),end:new THREE.Vector3(),
  up:new THREE.Vector3(0,1,0),rotation:new THREE.Matrix4()}),[]);
 useEffect(()=>{preview.current=0},[p.selected,p.inspection,p.demo.running]);
 const open=p.interior||p.exploded,cut=p.interior&&!p.exploded;
 const phase=p.demo.phase;
 const weighing=['plataforma','celula','hx711'].includes(p.selected??'')||['tare','settle','weigh','validate'].includes(phase);
 const detecting=phase==='detect'||phase==='validate';
 const material=plan?.material??p.material;
 const standard=useMemo(()=>{
  const sample=sampleFor(material,'standard');
  return makePlan(material,sample,evaluateSample(material,sample),0,true);
 },[material]);
 const revealGuard=cut&&(weighing||['sensor','optico','indutivo','rejeicao'].includes(p.selected??''));
 const part=(id:ComponentId,node:React.ReactNode)=><Part id={id}
  selected={(p.guide&&tour[p.guide.step].parts.includes(id))||p.selected===id||(weighing&&['plataforma','celula','hx711'].includes(id))} onSelect={p.onSelect}>{node}</Part>;

 useFrame((_,dt)=>{
  let frame=p.demo;
  if(p.clipStarted!==undefined&&frame.phase!=='idle'){
   const duration=steps[frame.phase].seconds;
   const elapsed=Math.min(duration,Math.max(0,(performance.now()-p.clipStarted)/1000));
   frame={...frame,elapsed};if(elapsed<duration)invalidate();
  }
  const state=pose(frame,frames);
  const reviewing=!p.guide&&!p.demo.running&&!p.demo.stopped&&!p.blocked&&
   ['servo','comporta','prensa','seletor'].includes(p.selected??'');
  if(reviewing){
   preview.current=Math.min(4,preview.current+dt);
   const wave=Math.sin(Math.min(1,preview.current/3)*Math.PI);
   if(p.selected==='servo'||p.selected==='comporta')state.gate=1.45*wave;
   if(p.selected==='prensa')state.press=wave;
   if(p.selected==='seletor'){state.ready=wave;state.selector=(bins[material].x/.64)*wave;}
  }
  if(guard.current)guard.current.position.y=.84*state.guard;
  if(gate.current)gate.current.rotation.x=state.gate;
  if(drive.current)drive.current.rotation.x=state.gate;
  const ramX=-.55+state.press*.5915;
  if(ram.current)ram.current.position.x=ramX;
  if(rod.current){rod.current.position.x=(-.79+ramX)/2;rod.current.scale.y=ramX+.79;}
  if(floor.current)floor.current.position.x=-state.hatch*.65;
  if(item.current){
   item.current.position.set(...state.point);
   item.current.scale.set(1-.60*state.compression,1-.30*state.compression,1);
   item.current.rotation.x=state.rotation;
   item.current.visible=state.visible&&phase!=='stored';
  }
  if(cradle.current){
   const returning=phase==='returnLift'||phase==='returnSlide';
   cradle.current.position.set(0,returning?state.point[1]-(.09+.07*Math.cos(state.rotation)):-.806,returning?Math.min(.83,state.point[2]):.37);
  }
  if(splitter.current)splitter.current.rotation.x=material==='Papel'&&state.ready>.02?-.68*state.ready:.24*state.ready;
  if(selector.current)selector.current.position.x=state.selector*.64;
  if(chute.current){
   const {from,end,up,rotation}=vectors;
   const to=routeEnds.Metal;
   end.set(state.selector<0?-.64*(-state.selector):to[0],to[1]+(1-state.ready)*.13,to[2]+(1-state.ready)*.18);
   if(material==='Papel')end.set(.11,to[1]+.15,.53);
   rotation.lookAt(from,end,up);
   chute.current.position.copy(from).lerp(end,.5);
   chute.current.quaternion.setFromRotationMatrix(rotation);
   chute.current.scale.z=from.distanceTo(end)+.025;
  }
  const binsOut=[pet,metal,paper];
  const opened=p.doorOpen||p.drawer||binsOut.some(ref=>(ref.current?.position.z??0)<-.12);
  if(door.current)door.current.rotation.y=THREE.MathUtils.damp(door.current.rotation.y,opened?2.04:0,5,dt);
  if(back.current)back.current.visible=!cut||p.selected==='porta'||!!opened||(door.current?.rotation.y??0)>.015;
  const blend=(n:number,target:number)=>Math.abs(n-target)<.001?target:THREE.MathUtils.lerp(n,target,Math.min(1,dt*5));
  if(front.current)front.current.position.z=blend(front.current.position.z,p.exploded?.65:0);
  if(back.current)back.current.position.z=blend(back.current.position.z,p.exploded?-.65:0);
  binsOut.forEach((ref,index)=>{
   if(!ref.current)return;
   ref.current.position.y=blend(ref.current.position.y,p.exploded?-.36:0);
   ref.current.position.z=blend(ref.current.position.z,p.drawer===materials[index]&&(door.current?.rotation.y??0)>1.67?-1.30:0);
  });
  const movingDoor=Math.abs((door.current?.rotation.y??0)-(opened?2.04:0))>.003;
  const movingDrawer=binsOut.some((ref,index)=>Math.abs((ref.current?.position.z??0)-(p.drawer===materials[index]?-1.30:0))>.003);
  const movingShell=Math.abs((front.current?.position.z??0)-(p.exploded?.65:0))>.003;
  if((reviewing&&preview.current<3)||movingDoor||movingDrawer||movingShell)invalidate();
 });
 const face=useMemo(()=>{const s=new THREE.Shape();s.moveTo(-1.02,-2.25);s.lineTo(1.02,-2.25);s.lineTo(1.02,2.25);s.lineTo(-1.02,2.25);s.closePath();const hole=new THREE.Path();hole.absarc(0,-.18,.435,0,Math.PI*2,true);s.holes.push(hole);const display=new THREE.Path();display.moveTo(-.8,.75);display.lineTo(-.8,2.03);display.lineTo(.8,2.03);display.lineTo(.8,.75);display.closePath();s.holes.push(display);return s},[]);
 return <group>
 {cut&&p.demo.running&&!p.economy&&<pointLight position={phase==='drop'?[0,-1.78,.90]:
    ['compact','retract','dispatch'].includes(phase)?[0,-1.17,.94]:[0,-.36,1.04]}
    color='#efffff' intensity={.42} distance={1.8}/>}
 <group ref={item} visible={false}><Item shape={plan?.sample.shape??p.material}/></group>
 {cut&&p.showPath&&<CourseTrace plan={plan??standard}/>}
 {part('carcaca',<group>
 {[-1,1].map(x=><group key={x}><Box pos={[x*1.09,0,cut?.18:0]} size={[.13,4.7,cut?1.24:1.6]} color={cut?'#78969f':silver} metalness={cut?.12:.58} radius={.055} opacity={p.exploded?0:cut?.23:1}/><Box pos={[x*1.04,0,.82]} size={[.09,4.54,.09]} color="#d5dada" metalness={.65} radius={.035} opacity={p.exploded?0:1}/></group>)}
 <Box pos={[0,2.3,0]} size={[2.22,.14,1.65]} color={silver} metalness={.6} radius={.06} opacity={p.exploded?0:1}/>
 <Box pos={[0,-2.4,0]} size={[2.5,.12,1.9]} color="#abb5b9" metalness={.65} radius={.05}/>
 {[-1,1].flatMap(x=>[-1,1].map(z=><group key={`${x}${z}`}><mesh position={[x*.94,-2.5,z*.65]}><cylinderGeometry args={[.12,.13,.12,24]}/><meshStandardMaterial color="#171c1e" roughness={.8}/></mesh><Screw position={[x*1.1,-2.33,z*.78]}/></group>))}
 </group>)}
 <group ref={front} visible={!p.interior||p.exploded}>
 {part('carcaca',<mesh position={[0,0,.805]} castShadow receiveShadow><extrudeGeometry args={[face,{depth:.045,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2,steps:1}]}/><meshStandardMaterial color={graphite} metalness={.22} roughness={.52} transparent={false} opacity={1} depthWrite={true}/></mesh>)}
 {part('display',<group>
 <Box pos={[0,1.39,.747]} size={[1.68,1.4,.09]} color="#05090c" radius={.045}/>
 {[-1,1].map(x=><Box key={x} pos={[x*.8,1.39,.861]} size={[.045,1.33,.065]} color="#080c0e" radius={.015}/>)}
 {[-1,1].map(y=><Box key={y} pos={[0,1.39+y*.64,.861]} size={[1.63,.055,.065]} color="#080c0e" radius={.016}/>)}
 </group>)}
 {!open&&<Display {...p} onFocus={()=>p.onSelect('display')}/>}
 <Label position={[0,.48,.87]} fontSize={.245} color="#e8eceb" letterSpacing={.05}>ECO POINT</Label>
 {part('entrada',<group><mesh position={[0,-.18,.87]}><torusGeometry args={[.455,.047,20,80]}/><meshStandardMaterial color="#cbd2d3" metalness={.75} roughness={.23}/></mesh><mesh position={[0,-.18,.72]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.405,.33,.34,48,1,true]}/><meshStandardMaterial color="#252d31" metalness={.45} roughness={.35} side={THREE.DoubleSide}/></mesh></group>)}
 <Box pos={[0,-1.87,.86]} size={[1.97,.68,.035]} color="#292f32" radius={.025} opacity={p.interior&&!p.exploded?0:1}/>
 {[-1,1].map(x=><Screw key={x} position={[x*.88,-1.6,.89]} rotation={[Math.PI/2,0,0]}/>)}
 </group>
 <group ref={back} visible={!p.interior||p.exploded||p.selected==='porta'}><group ref={door} position={[-1.035,0,-.89]}><group position={[1.035,0,.89]}>{part('porta',<group><Box pos={[0,0,-.82]} size={[2.04,4.48,.06]} color="#252c30" radius={.055}/><Box pos={[0,.32,-.865]} size={[1.78,2.91,.035]} color="#30373b" radius={.05}/>{[-1,1].map(y=><group key={y}><Box pos={[-.984,y*1.04,-.873]} size={[.108,.17,.036]} color={silver} metalness={.7}/><mesh position={[-1.035,y*1.04,-.89]}><cylinderGeometry args={[.038,.038,.23,16]}/><meshStandardMaterial color={silver} metalness={.7}/></mesh></group>)}<Box pos={[.71,.12,-.894]} size={[.21,.41,.035]} color='#12191d'/><Box pos={[.71,.12,-.93]} size={[.1,.32,.055]} color={silver} metalness={.7}/><Label position={[0,1.06,-.91]} rotation={[0,Math.PI,0]} fontSize={.14} color="#cbd3d4">ECO POINT</Label>{[1.92,-1.46].flatMap(y=>Array.from({length:5},(_,i)=> <Box key={`${y}${i}`} pos={[0,y+i*.055,-.86]} size={[1.48,.025,.028]} radius={.011} color="#05090b"/>))}</group>)}</group></group></group>
 {/* Retain the frame and the rear quarter panels in the inspection cut. */}
 {p.interior&&!p.exploded&&<group>
   {[-1,1].map(x=><Box key={x} pos={[x*1.09,0,-.615]} size={[.13,4.62,.35]} color={silver} metalness={.58}/>)}
   <Box pos={[0,2.17,.82]} size={[2.05,.24,.08]} color={graphite}/>
   <Box pos={[0,-2.28,.82]} size={[2.05,.15,.08]} color={graphite}/>
   <mesh position={[0,-.18,.87]}><torusGeometry args={[.435,.035,12,48]}/><meshStandardMaterial color={silver} metalness={.65}/></mesh>
   <mesh position={[0,-.18,.72]} rotation={[Math.PI/2,0,0]} raycast={skipPicking}>
     <cylinderGeometry args={[.405,.33,.34,48,1,true]}/>
     <meshStandardMaterial color="#5a9c9d" transparent opacity={.16} depthWrite={false}/>
   </mesh>
 </group>}
 {[-1,1].flatMap(x=>[-1,1].map(z=><Box key={x+':'+z} pos={[x*.96,-.015,z*.69]} size={[.083,4.62,.083]} color="#647880" metalness={.58}/>))}
 {[2.19,.68,-.91,-1.57,-2.30].map(y=><Box key={y} pos={[0,y,-.69]} size={[1.92,.065,.075]} color="#62757d" metalness={.58}/>)}
 {[-1,1].flatMap(x=>[2.17,-.91,-1.57,-2.3].map(y=><Box key={x+':'+y} pos={[x*.96,y,0]} size={[.077,.067,1.38]} color="#62757d" metalness={.58}/>))}
 {[-1,1].map(x=><Box key={x} pos={[x*.7,-.18,.715]} size={[.55,.065,.08]} color="#6c8088" metalness={.65}/>)}
 {[-1,1].map(x=><Box key={x} pos={[x*.29,-.38,.72]} size={[.041,.037,.33]} color="#788d93" metalness={.55}/>)}
 {open&&<Plate pos={[0,1.11,-.53]} size={[1.72,1.57,.052]} color="#39515a" opacity={.34}/>}
 <group>{[.4,1.84].map(y=><Box key={y} pos={[0,y,-.57]} size={[1.66,.08,.04]} color="#56656c" metalness={.5}/>)}{[-.78,.78].map(x=><Box key={x} pos={[x,1.12,-.57]} size={[.08,1.45,.04]} color="#56656c" metalness={.5}/>)}{[.98,1.3,1.62].map(y=><Box key={y} pos={[0,y,-.57]} size={[1.66,.07,.04]} color='#56656c' metalness={.5}/>)}<Box pos={[0,1.3,-.57]} size={[1.66,.07,.04]} color="#56656c" metalness={.5}/></group>
 {part('esp32',<group><Box pos={[-.4,1.3,-.49]} size={[.44,.7,.035]} color="#14685d" radius={.015}/><Box pos={[-.4,1.45,-.45]} size={[.26,.27,.04]} color="#c0c8ca" metalness={.7} radius={.01}/><Box pos={[-.4,1.12,-.44]} size={[.16,.14,.04]} color="#171c21" radius={.008}/>{[-1,1].flatMap(x=>Array.from({length:10},(_,i)=><Box key={`${x}${i}`} pos={[-.4+x*.2,1.02+i*.055,-.43]} size={[.025,.022,.04]} radius={.005} color="#c6b587" metalness={.6}/>))}<Label position={[-.4,1.68,-.43]} fontSize={.07}>ESP32</Label></group>)}
 {part('hx711',<group><Box pos={[.4,1.27,-.49]} size={[.36,.34,.035]} color="#207c65" radius={.01}/><Box pos={[.4,1.27,-.45]} size={[.11,.15,.025]} color="#161d20" radius={.006}/><Label position={[.4,1.52,-.43]} fontSize={.06}>HX711</Label></group>)}
 {[-.59,-.21,.25,.55].map((x,i)=><group key={x}><Box pos={[x,i<2?1.62:1.3,-.53]} size={[.047,.048,.075]} color={silver}/><Screw position={[x,i<2?1.62:1.3,-.457]} rotation={[Math.PI/2,0,0]}/></group>)}
 <Box pos={[-.952,1.88,.742]} size={[.103,.08,.073]} color='#536e77'/>
 <Box pos={[.872,.32,-.675]} size={[.18,.052,.066]} color='#687e85'/>
 <Box pos={[-.96,-.26,.51]} size={[.074,.08,.43]} color='#6e858b' metalness={.6}/>
 <Box pos={[-.753,-.25,.34]} size={[.42,.05,.22]} color='#6e858b' metalness={.6}/>
 {cut&&weighing&&<Label position={[-.49,-.546,.595]} fontSize={.059}
  color="#054135" outlineColor="#c9f6e2" outlineWidth={.003}>BALANÇA</Label>}
 {cut&&!p.guide&&(p.demo.running||p.demo.stopped||p.notice||p.user!==null||p.saving||p.pending)&&<Display {...p} onFocus={()=>{}}/>}
 {part('entrada',<group>
  {[-1,1].map(sign=><Plate key={sign} pos={[sign*.371,.21,.554]} size={[.038,1.22,.073]} color="#627881" metalness={.6}/>)}
  <group ref={guard}>
   <mesh position={[0,-.18,.56]} rotation={[Math.PI/2,0,0]} {...(revealGuard?{raycast:skipPicking}:{})}>
    <cylinderGeometry args={[.345,.345,.042,32]}/>
    <meshStandardMaterial color={cut?'#86a0a5':'#243439'} metalness={.62} roughness={.41} transparent={revealGuard} opacity={revealGuard?.30:1} depthWrite={!revealGuard}/>
   </mesh>
   <Plate pos={[0,-.18,.587]} size={[.41,.066,.024]} color="#536d74" opacity={revealGuard?.28:1}/>
  </group>
 </group>)}
 {part('sensor',<group>{[-1,1].map(sign=><group key={sign}>
  <Plate pos={[sign*.49,-.24,.46]} size={[.13,.17,.118]} color={detecting?'#68b694':'#375e58'}/>
  <Plate pos={[sign*.417,-.24,.46]} size={[.028,.044,.052]} color="#113e33"/>
 </group>)}</group>)}
 {part('optico',<group>
  <Plate pos={[-.584,.037,.036]} size={[.16,.16,.185]} color="#314c55"/>
  <mesh position={[-.487,.025,.105]} rotation={[0,0,Math.PI/2]}>
   <cylinderGeometry args={[.043,.046,.052,16]}/><meshStandardMaterial color={detecting?'#6dc9b1':'#121b25'}/>
  </mesh>
  <Plate pos={[-.69,.095,.008]} size={[.14,.041,.16]} color="#627984"/>
 </group>)}
 {part('indutivo',<mesh position={[.553,-.35,.46]} rotation={[0,0,Math.PI/2]}>
  <cylinderGeometry args={[.054,.054,.194,18]}/>
  <meshStandardMaterial color={detecting?'#dcb35f':'#8e783e'} metalness={.53} roughness={.37}/>
 </mesh>)}

 {/* Fixed end of the cell is below the left pad. The tray only contacts the right, live end. */}
 {part('celula',<group>
  <Plate pos={[0,-.875,-.23]} size={[1.88,.058,.36]} color="#576f7a" metalness={.58}/>
  <Plate pos={[-.265,-.813,-.17]} size={[.177,.081,.211]} color="#728f97" metalness={.58}/>
  <Box pos={[0,-.753,-.17]} size={[.667,.071,.171]} color={weighing?'#edbe69':'#b9cacd'} metalness={.67} radius={.011}/>
  <Plate pos={[.004,-.753,-.079]} size={[.208,.036,.013]} color="#433d33"/>
  <Screw position={[-.269,-.713,-.17]}/><Screw position={[.268,-.711,-.17]}/>
 </group>)}
 {part('plataforma',<group>
  <Plate pos={[.27,-.689,-.17]} size={[.135,.055,.153]} color="#b48449" metalness={.56}/>
  <Box pos={[0,-.64,-.17]} size={[1.35,.048,.62]} color={weighing?'#bde5d8':'#bac7ca'} metalness={.65} radius={.02}/>
  {[-1,1].map(x=><group key={x}>
   <Plate pos={[x*.652,-.595,.036]} size={[.038,.121,1.013]} color="#a3b1b6" metalness={.58}/>
   <Plate pos={[x*.653,-.654,.15]} size={[.057,.094,.12]} color="#627c86"/>
  </group>)}
  <Plate pos={[0,-.563,-.473]} size={[1.33,.158,.035]} color="#a3b1b6" metalness={.56}/>
 </group>)}
 <mesh position={[0,-.64,.15]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.021,.021,1.36,18]}/><meshStandardMaterial color="#b7c7cb" metalness={.7}/></mesh>
 {part('servo',<group>
  <Plate pos={[.73,-.634,.15]} size={[.191,.114,.23]} color="#798e95"/>
  <Box pos={[.782,-.606,.15]} size={[.185,.178,.205]} color="#264659" radius={.029}/>
  <group ref={drive} position={[0,-.64,.15]}><Plate pos={[.724,0,.09]} size={[.062,.038,.23]} color="#d4aa62" metalness={.62}/></group>
 </group>)}
 {part('comporta',<group ref={gate} position={[0,-.64,.15]}>
  <Plate pos={[0,0,.155]} size={[1.25,.032,.31]} color={weighing?'#bcdfd4':'#8ea6aa'} metalness={.6}/>
  <Plate pos={[.693,0,.081]} size={[.095,.037,.195]} color="#c4d1d2" metalness={.65}/>
 </group>)}
 {part('rejeicao',<group>
  {[-1,1].map(sign=><Plate key={sign} pos={[sign*.385,-.41,.406]} size={[.042,.39,.104]} color="#506873" metalness={.56}/>)}
  <group ref={cradle}>
   <Plate pos={[0,0,0]} size={[.256,.030,.243]} color="#bb925e" opacity={cut?.82:1}/>
   {[-1,1].map(sign=><Plate key={sign} pos={[sign*.119,.026,0]} size={[.027,.072,.243]} color="#b99766"/>)}
  </group>
 </group>)}
 {part('seletor',<group>
  <group ref={splitter} position={[0,-.902,.332]}>
   <Plate pos={[0,0,-.055]} size={[.338,.036,.228]} color="#7894a4" metalness={.63}/>
  </group>
  <PaperBranch/>
  <Trough from={routeOrigin.paper} to={routeEnds.Papel} width={.29} color={bins.Papel.color}/>
  <group ref={chute}>
   <Plate pos={[0,0,0]} size={[.283,.035,1]} color="#788c90" metalness={.58}/>
   {[-1,1].map(sign=><Plate key={sign} pos={[sign*.129,.042,0]} size={[.025,.087,1]} color="#9caeac"/>)}
  </group>
  <Plate pos={[0,-1.552,.641]} size={[1.51,.055,.057]} color="#445c62" metalness={.59}/>
  <group ref={selector}><Plate pos={[0,-1.554,.68]} size={[.096,.095,.057]} color="#bcd9d4" metalness={.63}/></group>
  {materials.map(m=><group key={m}>
   <Plate pos={[bins[m].x,-1.479,.653]} size={[.093,.053,.058]} color={bins[m].color}/>
  </group>)}
 </group>)}
 {part('prensa', <group position={[0,.11,0]}>
   {/* Fixed chamber, actuator seat and reaction bracket. */}
   <Box pos={[-.86,-1.395,.36]} size={[.19,.09,.53]} color='#435961' metalness={.65}/>
   <Box pos={[.165,-1.29,.36]} size={[.06,.4,.52]} color='#91a4ab' metalness={.7}/>
   <Box pos={[.218,-1.29,.36]} size={[.055,.33,.36]} color='#465e69' metalness={.6}/>
   <Box pos={[.14,-1.29,-.015]} size={[.09,.35,.2]} color='#536e77' metalness={.55}/>
   <Box pos={[-.2,-1.29,.08]} size={[.78,.36,.035]} color='#536e77' metalness={.55}/>
   <Box pos={[-.21,-1.42,.635]} size={[.79,.09,.045]} color='#425c66' metalness={.55}/>

   {/* Bearings travel with the ram, while the guide rods stay on the chassis. */}
   {[.1,.62].map(z=><group key={z}>
     <Box pos={[-.65,-1.377,z]} size={[.1,.13,.08]} color='#405964' metalness={.6}/>
     <Box pos={[.24,-1.377,z]} size={[.075,.13,.08]} color='#405964' metalness={.6}/>
     <mesh position={[-.2,-1.35,z]} rotation={[0,0,Math.PI/2]}>
       <cylinderGeometry args={[.018,.018,.92,16]}/>
       <meshStandardMaterial color='#d4dee0' metalness={.72} roughness={.26}/>
     </mesh>
     {[-.65,.24].map(x=><Screw key={x} position={[x,-1.307,z]}/>)}
   </group>)}
   <group ref={ram} position={[-.55,0,0]}>
     <Box pos={[0,-1.29,.36]} size={[.045,.36,.46]} color='#b2c2c5' metalness={.7}/>
     <Box pos={[-.033,-1.29,.36]} size={[.04,.128,.29]} color='#566b75' metalness={.58}/>
     {[.1,.62].map(z=><mesh key={z} position={[-.023,-1.35,z]} rotation={[0,0,Math.PI/2]}>
       <cylinderGeometry args={[.037,.037,.075,16]}/>
       <meshStandardMaterial color='#b59b71' metalness={.66} roughness={.35}/>
     </mesh>)}
   </group>
   <mesh ref={rod} position={[-.67,-1.29,.36]} rotation={[0,0,Math.PI/2]} scale={[1,.24,1]}>
     <cylinderGeometry args={[.035,.035,1,20]}/>
     <meshStandardMaterial color='#b8d1d6' metalness={.8} roughness={.25}/>
   </mesh>
   <group position={[-.868,-1.29,.36]} rotation={[0,0,Math.PI/2]}>
     <mesh>
       <cylinderGeometry args={[.094,.094,.155,24]}/>
       <meshStandardMaterial color='#304c58' metalness={.55} roughness={.37}/>
     </mesh>
     {[-.074,.074].map(y=><mesh key={y} position={[0,y,0]}>
       <cylinderGeometry args={[.107,.107,.026,24]}/>
       <meshStandardMaterial color='#8ca2aa' metalness={.68} roughness={.31}/>
     </mesh>)}
   </group>
   <group ref={floor}>
     <Box pos={[-.12,-1.48,.36]} size={[.66,.035,.52]} color='#a7b6bc' metalness={.6}/>
   </group>
   {[-.94,.94].map(x=><Box key={x} pos={[x,-1.56,.12]} size={[.055,.065,1.2]} color='#71878f' metalness={.6}/>)}
   {[-.02,.72].map(z=><Box key={z} pos={[0,-1.56,z]} size={[1.92,.045,.055]} color='#71878f' metalness={.6}/>)}
   <Label position={[-.21,-1.42,.661]} fontSize={.045} color='#e4edef'>CÂMARA DE COMPACTAÇÃO</Label>
 </group>)}

 {materials.flatMap(m=>[-1,1].map(side=><Plate key={m+side} pos={[bins[m].x+side*.214,-2.311,0]} size={[.074,.039,1.38]} color="#678088" metalness={.6}/>))}
 {part('recipiente',<group>
  <CompartmentModel material="Plástico" content={p.capacity.Plástico} cut={cut} groupRef={pet}/>
  <CompartmentModel material="Metal" content={p.capacity.Metal} cut={cut} groupRef={metal}/>
  <CompartmentModel material="Papel" content={p.capacity.Papel} cut={cut} groupRef={paper}/>
 </group>)}
 {part('nivel',<Levels ready={phase==='drop'||phase==='stored'?material:null} filled={materials.map(m=>!available(p.capacity,m))}/>)}
 {part('alimentacao',<group>
  <Plate pos={[.46,.762,-.487]} size={[.363,.291,.097]} color="#30424c"/>
  <Plate pos={[.76,.72,-.477]} size={[.188,.222,.109]} color="#704e46"/>
  {[.682,.738,.794].map(y=><Plate key={y} pos={[.46,y,-.429]} size={[.252,.018,.014]} color="#8da1a6"/>)}
  <Label position={[.45,.548,-.422]} fontSize={.043}>FONTE</Label>
  <Label position={[.754,.550,-.414]} fontSize={.033}>ACIONAMENTO</Label>
 </group>)}
 {(open||p.wires||p.selected==='porta')&&wireRoutes.map(w=><Wire
   key={w.label}
   selected={p.selected==='esp32'||p.selected===w.id||(['celula','plataforma','hx711'].includes(p.selected??'')&&['celula','hx711'].includes(w.id))}
   points={w.points} color={w.color} onSelect={()=>p.onSelect(w.id)}
   label={w.label}
 />)}
 {[-.65,-.38,.3,.91].map(y=><Box key={y} pos={[.875,y,-.625]} size={[.125,.035,.095]} color='#526870' metalness={.4}/>)}
 </group>
}

const emptyBins=emptyCapacity();
const exampleBins=materials.reduce((capacity,m)=>storeItem(capacity,m,bins[m].grams),emptyBins);
export default function Scene(normal:Props){
 const guide=normal.guide, stop=guide?tour[guide.step]:null;
 const [playback,setPlayback]=useState<{guide:TourPosition;index:number;started:number}|null>(null);
 const index=guide&&playback?.guide===guide?playback.index:0;
 const started=guide&&playback?.guide===guide?playback.started:guide?.started;
 const cue=stop?.cues?.[index];
 useEffect(()=>{
  if(!guide||!cue||!stop?.cues||index+1>=stop.cues.length)return;
  const timer=window.setTimeout(()=>setPlayback({guide,index:index+1,started:performance.now()}),cue.seconds*1000);
  return ()=>window.clearTimeout(timer);
 },[guide,cue,stop,index]);
 const props:Props=stop&&guide?{...normal,view:stop.view,interior:!!stop.cut,reset:guide.take,selected:stop.parts[0],
  demo:cue?.demo??initialDemo,doorOpen:!!cue?.door,drawer:cue?.drawer??null,capacity:stop.filled?exampleBins:emptyBins,
  clipStarted:started,tourDisplay:stop.display,screen:'inicio',teaching:true,user:null,balance:null,notice:null,
  blocked:'',pending:false,saving:false,showPath:!!stop.trace,wires:false,reading:null}:normal;
 const gesture=useRef(new PointerGesture()).current;
 return <div className="canvas-wrap" inert={!!guide}
  onPointerDownCapture={e=>gesture.down(e.pointerId,e.clientX,e.clientY,e.button)}
  onPointerMoveCapture={e=>gesture.move(e.pointerId,e.clientX,e.clientY)}
  onPointerUpCapture={e=>gesture.up(e.pointerId,e.clientX,e.clientY)}
  onPointerCancelCapture={e=>gesture.up(e.pointerId,e.clientX,e.clientY,true)}>
 <GestureContext.Provider value={gesture}><Canvas frameloop="demand" fallback={<div className="loading" role="status">Ative o WebGL no navegador para ver o modelo.</div>} dpr={props.economy ? 0.8 : [1,1.5]} shadows={!props.economy} camera={{position:[5,3.2,6.3],fov:40,near:.1,far:100}} gl={{antialias:true}}><color attach="background" args={['#dce3e3']}/><ambientLight intensity={.85}/><directionalLight position={[4,8,7]} intensity={2.5} castShadow={!props.economy} shadow-mapSize={[1024,1024]}/><directionalLight position={[-5,4,-6]} intensity={1.3}/><Machine {...props}/>{!props.economy&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.57,0]} receiveShadow><planeGeometry args={[60,60]}/><shadowMaterial opacity={.14}/></mesh>}<CameraRig guided={!!guide} view={props.view} reset={props.reset} exploded={props.exploded}/></Canvas></GestureContext.Provider>{stop?.compare&&cue?.demo.plan&&<span className="tour-material">{bins[cue.demo.plan.material].label}</span>}</div>;
}
