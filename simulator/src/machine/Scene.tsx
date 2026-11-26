import type {Quote} from '../ui/demoBridge';
import {pose} from '../simulation/motion';
import Display,{type Material} from './Display';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {CameraRig,type View} from './CameraRig';
import {GestureContext,PointerGesture,useSceneClick} from './gesture';
import {Html,RoundedBox,Text} from '@react-three/drei';
import * as THREE from 'three';
import type {ComponentId} from '../data/components';
import type {DemoState} from '../simulation/engine';
export type {View} from './CameraRig';
export type Screen='inicio'|'identificacao'|'selecao'|'deposito'|'pesagem'|'resultado'|'compactacao'|'coleta'|'final';
type Props={material:Material;setMaterial:(m:Material)=>void;onManual:()=>void;reset:number;inspection:number;view:View;interior:boolean;exploded:boolean;wires:boolean;selected:ComponentId|null;onSelect:(id:ComponentId)=>void;screen:Screen;setScreen:(s:Screen)=>void;user:string|null;onScan:()=>void;onDemo:()=>void;demo:DemoState;quote:Quote|null;doorOpen:boolean;trayOut:boolean;contents:Material[];blocked:string;};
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
type Point=[number,number,number];
function Pipe({points,color,r=.014}: {points:Point[];color:string;r?:number}){const curve=useMemo(()=>new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)),false,'centripetal'),[points]);return <mesh><tubeGeometry args={[curve,24,r,8,false]}/><meshStandardMaterial color={color} roughness={.5}/></mesh>}
function Wire({points,color,onSelect,label,selected}: {points:Point[];color:string;onSelect:()=>void;label:string;selected:boolean}){const canClick=useSceneClick();const [hover,setHover]=useState(false);const highlight=useRef<THREE.Group>(null);useEffect(()=>{if(!hover&&!selected)return;const originals:{m:THREE.MeshStandardMaterial;c:THREE.Color;i:number}[]=[];highlight.current?.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material;if(m instanceof THREE.MeshStandardMaterial){originals.push({m,c:m.emissive.clone(),i:m.emissiveIntensity});m.emissive.set('#2fa98d');m.emissiveIntensity=.45}}});return()=>originals.forEach(({m,c,i})=>{m.emissive.copy(c);m.emissiveIntensity=i})},[hover,selected]);return <group ref={highlight} onPointerOver={e=>{if(!visibleHit(e.object))return;e.stopPropagation();setHover(true);document.body.style.cursor='pointer'}} onPointerOut={e=>{e.stopPropagation();setHover(false);document.body.style.cursor='auto'}} onClick={e=>{if(!visibleHit(e.object)||!canClick(e.delta))return;e.stopPropagation();onSelect()}}><Pipe points={points} color={hover||selected?'#eaffaa':color} r={hover||selected?.023:.014}/>{hover&&<Html position={points[points.length-1]} style={{pointerEvents:'none'}}><span className="part-tip">{label}</span></Html>}</group>}

const wireRoutes:{id:ComponentId;label:string;color:string;points:Point[]}[]=[
 {id:'hx711',label:'Sinal · HX711 → ESP32',color:'#d4ae60',points:[[.31,1.22,-.435],[.19,1.13,-.405],[-.08,1.13,-.405],[-.21,1.12,-.428]]},
 {id:'celula',label:'Sinal · célula → HX711',color:'#dfae69',points:[[.54,1.23,-.435],[.85,1.16,-.60],[.86,.74,-.62],[.86,-.68,-.62],[.68,-.78,-.48],[.32,-.79,-.24]]},
 {id:'sensor',label:'Sinal · presença → ESP32',color:'#5ba9a2',points:[[-.58,1.07,-.42],[-.91,.94,-.57],[-.91,-.14,-.57],[-.91,-.25,.22],[-.58,-.25,.34]]},
 {id:'servo',label:'Comando · ESP32 → servo',color:'#ba8f79',points:[[-.22,1.19,-.43],[.2,.97,-.44],[.89,.89,-.61],[.89,-.65,-.61],[.9,-.76,.02],[.86,-.75,.15]]},
 {id:'display',label:'Interface · ESP32 → display',color:'#7f96c7',points:[[-.56,1.53,-.42],[-.92,1.78,-.5],[-.92,1.95,.61],[-.92,1.88,.72]]},
 {id:'alimentacao',label:'Alimentação · distribuição esquemática',color:'#c27468',points:[[.74,.49,-.55],[.92,.63,-.56],[.92,1.81,-.59],[.3,1.92,-.51],[-.55,1.78,-.46],[-.55,1.64,-.424]]},
];
function Machine(p:Props){
 const drive=useRef<THREE.Group>(null);
 const rod=useRef<THREE.Mesh>(null);const door=useRef<THREE.Group>(null),ram=useRef<THREE.Group>(null),floor=useRef<THREE.Group>(null);const preview=useRef(0);useEffect(()=>{preview.current=0},[p.selected,p.inspection,p.demo.running]);
 const bottle=useRef<THREE.Group>(null),gate=useRef<THREE.Group>(null);
 const front=useRef<THREE.Group>(null),back=useRef<THREE.Group>(null),tray=useRef<THREE.Group>(null);
 const open=p.interior||p.exploded;
 const cut=p.interior&&!p.exploded;
 useFrame((_,dt)=>{const t=Math.min(1,dt*5);const state=pose(p.demo,p.material);if(!p.demo.running&&!p.blocked){preview.current=Math.min(4,preview.current+dt);const cycle=Math.sin(Math.min(1,preview.current/3)*Math.PI);if(p.selected==='servo'||p.selected==='comporta')state.gate=1.45*cycle;if(p.selected==='prensa'){state.press=Math.sin(Math.min(1,preview.current/2)*Math.PI);state.hatch=preview.current>2?Math.sin(Math.min(1,preview.current-2)*Math.PI):0}}
 if(door.current)door.current.rotation.y=THREE.MathUtils.damp(door.current.rotation.y,(p.doorOpen||p.trayOut||(tray.current?.position.z??0)<-.12)?2.04:0,5,dt);if(ram.current)ram.current.position.x=-.55+state.press*.5915;if(rod.current){const end=-.55+state.press*.5915;rod.current.position.x=(-.79+end)/2;rod.current.scale.y=end+.79}if(floor.current)floor.current.position.x=-state.hatch*.65;if(bottle.current){bottle.current.position.set(.1*state.compression,state.y,state.z);bottle.current.scale.set(1-.6*state.compression,1-.3*state.compression,1);bottle.current.rotation.x=state.rotation;bottle.current.visible=state.visible}if(gate.current)gate.current.rotation.x=state.gate;
 if(drive.current)drive.current.rotation.x=state.gate;
 if(back.current)back.current.visible=!p.interior||p.exploded||p.selected==='porta'||p.selected==='recipiente'||p.doorOpen||p.trayOut||(door.current?.rotation.y??0)>.015;
 const blend=(n:number,target:number)=>Math.abs(n-target)<.001?target:THREE.MathUtils.lerp(n,target,t);
 if(front.current)front.current.position.z=blend(front.current.position.z,p.exploded?.65:0);if(back.current)back.current.position.z=blend(back.current.position.z,p.exploded?-.65:0);if(tray.current){tray.current.position.y=blend(tray.current.position.y,p.exploded?-.35:0);tray.current.position.z=blend(tray.current.position.z,!p.demo.running&&p.trayOut&&door.current&&door.current.rotation.y>1.6?-1.22:0)}});
 const weighing=['plataforma','celula','hx711'].includes(p.selected??'')||[5,6].includes(p.demo.step);
 const part=(id:ComponentId,node:React.ReactNode)=><Part id={id} selected={p.selected===id||(weighing&&['plataforma','celula','hx711'].includes(id))} onSelect={p.onSelect}>{node}</Part>;
 const face=useMemo(()=>{const s=new THREE.Shape();s.moveTo(-1.02,-2.25);s.lineTo(1.02,-2.25);s.lineTo(1.02,2.25);s.lineTo(-1.02,2.25);s.closePath();const hole=new THREE.Path();hole.absarc(0,-.18,.435,0,Math.PI*2,true);s.holes.push(hole);const display=new THREE.Path();display.moveTo(-.8,.75);display.lineTo(-.8,2.03);display.lineTo(.8,2.03);display.lineTo(.8,.75);display.closePath();s.holes.push(display);return s},[]);
 return <group>
 {cut&&<pointLight position={p.demo.step>=12?[0,-1.78,.9]:p.demo.step>=8?[0,-1.15,.97]:[0,-.36,1.04]} color='#efffff' intensity={p.demo.running?.42:0} distance={1.8}/>}
 <group ref={bottle} position={[0,-.18,1.18]} visible={p.demo.step>=1}>{p.material==='Papel'?<group><Box pos={[0,0,0]} size={[.18,.32,.115]} color='#e4bc71' radius={.016}/>{[-.1,-.06,.07].map(y=><Box key={y} pos={[0,y,.058]} size={[.155,.008,.006]} color='#a8875c'/>)}</group>:p.material==='Metal'?<group><mesh><cylinderGeometry args={[.09,.089,.31,32]}/><meshStandardMaterial color='#779abf' metalness={.62} roughness={.28} emissive='#1f3550' emissiveIntensity={.3}/></mesh>{[-.152,.152].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[.092,.092,.016,32]}/><meshStandardMaterial color='#d7e0e5' metalness={.78} roughness={.24}/></mesh>)}<Box pos={[0,.164,.01]} size={[.047,.008,.04]} color='#667685'/></group>:<group><mesh><cylinderGeometry args={[.085,.09,.32,24]}/><meshPhysicalMaterial color='#6bdacb' metalness={.06} emissive='#176558' emissiveIntensity={.24} roughness={.25}/></mesh><mesh position={[0,.2,0]}><cylinderGeometry args={[.034,.055,.08,16]}/><meshStandardMaterial color='#7bccc2'/></mesh><mesh position={[0,.25,0]}><cylinderGeometry args={[.035,.035,.025,16]}/><meshStandardMaterial color='#2b6871'/></mesh></group>}</group>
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
 <Text font="/assets/roboto-latin-400-normal.woff" position={[0,.48,.87]} fontSize={.245} color="#e8eceb" letterSpacing={.05}>ECO POINT</Text>
 {part('entrada',<group><mesh position={[0,-.18,.87]}><torusGeometry args={[.455,.047,20,80]}/><meshStandardMaterial color="#cbd2d3" metalness={.75} roughness={.23}/></mesh><mesh position={[0,-.18,.72]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.405,.33,.34,48,1,true]}/><meshStandardMaterial color="#252d31" metalness={.45} roughness={.35} side={THREE.DoubleSide}/></mesh></group>)}
 <Box pos={[0,-1.87,.86]} size={[1.97,.68,.035]} color="#292f32" radius={.025} opacity={p.interior&&!p.exploded?0:1}/>
 {[-1,1].map(x=><Screw key={x} position={[x*.88,-1.6,.89]} rotation={[Math.PI/2,0,0]}/>)}
 </group>
 <group ref={back} visible={!p.interior||p.exploded||p.selected==='porta'||p.selected==='recipiente'}><group ref={door} position={[-1.035,0,-.89]}><group position={[1.035,0,.89]}>{part('porta',<group><Box pos={[0,0,-.82]} size={[2.04,4.48,.06]} color="#252c30" radius={.055}/><Box pos={[0,.32,-.865]} size={[1.78,2.91,.035]} color="#30373b" radius={.05}/>{[-1,1].map(y=><group key={y}><Box pos={[-.984,y*1.04,-.873]} size={[.108,.17,.036]} color={silver} metalness={.7}/><mesh position={[-1.035,y*1.04,-.89]}><cylinderGeometry args={[.038,.038,.23,16]}/><meshStandardMaterial color={silver} metalness={.7}/></mesh></group>)}<Box pos={[.71,.12,-.894]} size={[.21,.41,.035]} color='#12191d'/><Box pos={[.71,.12,-.93]} size={[.1,.32,.055]} color={silver} metalness={.7}/><Text font="/assets/roboto-latin-400-normal.woff" position={[0,1.06,-.91]} rotation={[0,Math.PI,0]} fontSize={.14} color="#cbd3d4">ECO POINT</Text>{[1.92,-1.46].flatMap(y=>Array.from({length:5},(_,i)=> <Box key={`${y}${i}`} pos={[0,y+i*.055,-.86]} size={[1.48,.025,.028]} radius={.011} color="#05090b"/>))}</group>)}</group></group></group>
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
 <group>{[.4,1.84].map(y=><Box key={y} pos={[0,y,-.57]} size={[1.66,.08,.04]} color="#56656c" metalness={.5}/>)}{[-.78,.78].map(x=><Box key={x} pos={[x,1.12,-.57]} size={[.08,1.45,.04]} color="#56656c" metalness={.5}/>)}{[.98,1.3,1.62].map(y=><Box key={y} pos={[0,y,-.57]} size={[1.66,.07,.04]} color='#56656c' metalness={.5}/>)}<Box pos={[0,1.3,-.57]} size={[1.66,.07,.04]} color="#56656c" metalness={.5}/></group>
 {part('esp32',<group><Box pos={[-.4,1.3,-.49]} size={[.44,.7,.035]} color="#14685d" radius={.015}/><Box pos={[-.4,1.45,-.45]} size={[.26,.27,.04]} color="#c0c8ca" metalness={.7} radius={.01}/><Box pos={[-.4,1.12,-.44]} size={[.16,.14,.04]} color="#171c21" radius={.008}/>{[-1,1].flatMap(x=>Array.from({length:10},(_,i)=><Box key={`${x}${i}`} pos={[-.4+x*.2,1.02+i*.055,-.43]} size={[.025,.022,.04]} radius={.005} color="#c6b587" metalness={.6}/>))}<Text font="/assets/roboto-latin-400-normal.woff" position={[-.4,1.68,-.43]} fontSize={.07}>ESP32</Text></group>)}
 {part('hx711',<group><Box pos={[.4,1.27,-.49]} size={[.36,.34,.035]} color="#207c65" radius={.01}/><Box pos={[.4,1.27,-.45]} size={[.11,.15,.025]} color="#161d20" radius={.006}/><Text font="/assets/roboto-latin-400-normal.woff" position={[.4,1.52,-.43]} fontSize={.06}>HX711</Text></group>)}
 {[-.59,-.21,.25,.55].map((x,i)=><group key={x}><Box pos={[x,i<2?1.62:1.3,-.53]} size={[.047,.048,.075]} color={silver}/><Screw position={[x,i<2?1.62:1.3,-.457]} rotation={[Math.PI/2,0,0]}/></group>)}
 <Box pos={[-.952,1.88,.742]} size={[.103,.08,.073]} color='#536e77'/>
 <Box pos={[.872,.32,-.675]} size={[.18,.052,.066]} color='#687e85'/>
 <Box pos={[-.96,-.26,.51]} size={[.074,.08,.43]} color='#6e858b' metalness={.6}/>
 <Box pos={[-.753,-.25,.34]} size={[.42,.05,.22]} color='#6e858b' metalness={.6}/>
 {cut&&p.demo.step===3&&<pointLight position={[-.43,-.18,.43]} color="#56ffaf" intensity={1.4} distance={.7}/>}
 {cut&&weighing&&<Text font="/assets/roboto-latin-400-normal.woff" position={[-.17,-.57,.57]} fontSize={.065} color="#054135" outlineColor="#afdfc9" outlineWidth={.003}>BALANÇA</Text>}
 {cut&&p.demo.running&&<Display {...p} onFocus={()=>{}}/>}
 {part('sensor',<group><Box pos={[-.52,-.18,.32]} size={[.12,.23,.19]} color={p.demo.step===3?"#6effb4":"#166957"} radius={.012}/><mesh position={[-.46,-.18,.4]} rotation={[0,Math.PI/2,0]}><cylinderGeometry args={[.04,.04,.06,20]}/><meshStandardMaterial color="#0a0f14"/></mesh></group>)}
 {part('plataforma',<group><Box pos={[0,-.64,-.17]} size={[1.38,.065,.66]} color={weighing?'#b9e5d5':'#bac7ca'} metalness={.65} radius={.025}/>{[-1,1].map(x=><Box key={x} pos={[x*.67,-.53,.05]} size={[.035,.2,1.08]} color="#a3b1b6" metalness={.6} radius={.015}/>)}<Box pos={[0,-.53,-.48]} size={[1.35,.2,.035]} color="#a3b1b6" metalness={.6} radius={.015}/></group>)}
 {[-1,1].map(x=><Box key={x} pos={[x*.25,-.7,-.17]} size={[.08,.09,.16]} color='#819299' metalness={.6}/>)}{part('celula',<group><Box pos={[0,-.79,-.17]} size={[.66,.12,.19]} color={weighing?'#e1bb6a':'#d0d7d9'} metalness={.7} radius={.015}/>{[-1,1].map(x=><Screw key={x} position={[x*.25,-.72,-.17]}/>)}<Box pos={[0,-.9,-.25]} size={[1.92,.065,.38]} color="#6d7e87" metalness={.55}/></group>)}
 {[-1,1].map(x=><Box key={x} pos={[x*.67,-.64,.15]} size={[.07,.11,.1]} color='#57717b' metalness={.6}/>)}
 <mesh position={[0,-.64,.15]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.025,.025,1.55,20]}/><meshStandardMaterial color='#b7c7cb' metalness={.7}/></mesh><Box pos={[.83,-.9,.17]} size={[.31,.05,.4]} color='#778990'/>{part('servo',<group><Box pos={[.77,-.72,.15]} size={[.22,.3,.3]} color="#264659" radius={.025}/><group ref={drive} position={[0,-.64,.15]}><Box pos={[.72,0,.09]} size={[.07,.045,.23]} color='#d4aa62' metalness={.6}/></group></group>)}
 {part('comporta',<group ref={gate} position={[0,-.64,.15]}><Box pos={[.72,0,.1]} size={[.12,.045,.24]} color="#c4d1d2" metalness={.7}/><Box pos={[0,0,.21]} size={[1.24,.03,.42]} color="#809498" metalness={.6} radius={.01}/></group>)}
 {part('prensa', <group>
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
   <Text font='/assets/roboto-latin-400-normal.woff' position={[-.21,-1.42,.661]} fontSize={.045} color='#e4edef'>CÂMARA DE COMPACTAÇÃO</Text>
 </group>)}

 {[-1,1].map(x=><group key={x}><Box pos={[x*.76,-2.2,0]} size={[.12,.045,1.55]} color='#80969c' metalness={.65}/><Box pos={[x*.76,-2.265,0]} size={[.08,.09,1.36]} color='#475e68' metalness={.6}/></group>)}
 <group ref={tray}>
 {p.contents.map((item,i)=><Box key={i} pos={[(i%3-1)*.34,-2.08,.18-Math.floor(i/3)*.35]} size={[.23,.08,.18]} color={item==='Plástico'?'#598f7a':item==='Metal'?'#aab5ba':'#c3bda4'} radius={.024}/>)}
 {part('recipiente',<group>{[-1,1].map(x=><Box key={x} pos={[x*.76,-2.183,.16]} size={[.07,.026,1.55]} color='#adc2c5' metalness={.68}/>)}<Box pos={[0,-1.89,-.666]} size={[.4,.06,.09]} color='#93a8ad' metalness={.6}/><Box pos={[0,-2.15,0]} size={[1.64,.065,1.22]} color="#355259" radius={.025}/>{[-1,1].map(x=><Box key={x} pos={[x*.8,-1.93,0]} size={[.045,.45,1.22]} color="#47656c" radius={.018}/>)}{[-1,1].map(z=><Box key={z} pos={[0,p.interior&&z===1&&p.selected!=='recipiente'?-2.09:-1.93,z*.59]} size={[1.6,p.interior&&z===1&&p.selected!=='recipiente'?.13:.45,.045]} color="#47656c" radius={.018}/>)}{[-1,1].map(x=><Box key={x} pos={[x*.8,-1.69,0]} size={[.075,.055,1.25]} color="#8ea4a7" radius={.02}/>)}</group>)}</group>
 {part('alimentacao',<group><Box pos={[.77,.32,-.61]} size={[.29,.34,.13]} color='#25343c' radius={.025}/><Box pos={[.87,.32,-.68]} size={[.19,.39,.06]} color='#687e85'/></group>)}
 {(open||p.wires||p.selected==='porta')&&wireRoutes.map(w=><Wire
   key={w.id}
   selected={p.selected==='esp32'||p.selected===w.id||(['celula','plataforma','hx711'].includes(p.selected??'')&&['celula','hx711'].includes(w.id))}
   points={w.points} color={w.color} onSelect={()=>p.onSelect(w.id)}
   label={w.label}
 />)}
 {[-.65,-.38,.3,.91].map(y=><Box key={y} pos={[.875,y,-.625]} size={[.125,.035,.095]} color='#526870' metalness={.4}/>)}
 </group>
}

export default function Scene(props:Props){
 const gesture=useRef(new PointerGesture()).current;
 return <div className="canvas-wrap"
  onPointerDownCapture={e=>gesture.down(e.pointerId,e.clientX,e.clientY,e.button)}
  onPointerMoveCapture={e=>gesture.move(e.pointerId,e.clientX,e.clientY)}
  onPointerUpCapture={e=>gesture.up(e.pointerId,e.clientX,e.clientY)}
  onPointerCancelCapture={e=>gesture.up(e.pointerId,e.clientX,e.clientY,true)}>
 <GestureContext.Provider value={gesture}><Canvas shadows camera={{position:[5,3.2,6.3],fov:40,near:.1,far:100}} gl={{antialias:true}}><color attach="background" args={['#dce3e3']}/><ambientLight intensity={.85}/><directionalLight position={[4,8,7]} intensity={2.5} castShadow shadow-mapSize={[2048,2048]}/><directionalLight position={[-5,4,-6]} intensity={1.3}/><Machine {...props}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.57,0]} receiveShadow><planeGeometry args={[200,200]}/><shadowMaterial opacity={.14}/></mesh><CameraRig view={props.view} reset={props.reset} exploded={props.exploded}/></Canvas></GestureContext.Provider></div>;
}















