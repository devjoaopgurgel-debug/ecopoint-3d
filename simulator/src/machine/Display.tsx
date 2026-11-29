import {screenContent,type DisplayNotice} from './screen-content';
import type {DemoState} from '../simulation/engine';
import {useSceneClick} from './gesture';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import {bins,materials,type Material} from '../simulation/engineering';
import type {Screen} from './Scene';

type Props={tourDisplay?:import('../ui/tour').TourDisplay;onFocus:()=>void;screen:Screen;setScreen:(s:Screen)=>void;user:string|null;balance:number|null;notice:DisplayNotice|null;saving:boolean;pending:boolean;teaching:boolean;onScan:()=>void;onDemo:()=>void;
 material:Material;setMaterial:(m:Material)=>void;onManual:()=>void;reading:number|null;blocked:string;demo:DemoState};
export default function Display(p:Props){
 const canvas=useMemo(()=>Object.assign(document.createElement('canvas'),{width:600,height:480}),[]);
 const texture=useMemo(()=>{const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[canvas]);
 const actionList=()=>{
  if(p.notice||p.pending||p.saving||p.demo.running||p.demo.stopped||p.blocked)return [];
  if(p.screen==='inicio')return [{label:'INICIAR',act:()=>p.setScreen('identificacao')}];
  if(p.screen==='identificacao')return [
   {label:'LER QR CODE',act:p.onScan},{label:'CÓDIGO MANUAL',act:p.onManual},{label:'ESCOLHER MODO',act:p.onDemo},
  ];
  if(p.screen==='selecao')return materials.map(m=>({label:bins[m].label,act:()=>{p.setMaterial(m);p.setScreen('deposito');}}));
  if(p.screen==='deposito')return [{label:'DEMONSTRAR',act:p.onDemo}];
  return [];
 };
 const actions=p.tourDisplay?[]:actionList();
 const labels=(p.tourDisplay?.labels??actions.map(action=>action.label)).join('|');
 const lines=(p.tourDisplay?.lines??screenContent({phase:p.demo.phase,firstName:p.user,balance:p.balance,notice:p.notice,blocked:p.blocked,
  paused:p.demo.paused,stopped:p.demo.stopped,saving:p.saving,pending:p.pending,screen:p.screen,reading:p.reading,teaching:p.teaching,accepted:p.demo.plan?.decision.accepted})).join('\n');
 useEffect(()=>{
  const c=canvas.getContext('2d')!;
  c.textAlign='left';c.fillStyle='#102529';c.fillRect(0,0,600,480);
  c.font='bold 26px sans-serif';c.fillStyle='#bce6db';c.fillText('ECOPOINT',28,40);
  c.textAlign='right';c.font='19px sans-serif';c.fillText(p.tourDisplay?'EXEMPLO · SEM REGISTRO':'MÁQUINA VIRTUAL',572,39);
  c.textAlign='center';const copy=lines.split('\n');
  const compact=Boolean(labels);
  copy.forEach((line,index)=>{
   c.fillStyle=index===1&&p.notice?.kind==='complete'?'#87eca8':'#f3faf6';
   c.font=(index===0?'bold '+(compact?40:46):'bold '+(compact?27:33))+'px sans-serif';
   c.fillText(line,300,compact?90+index*38:119+index*66,552);
  });
  if(labels)labels.split('|').forEach((label,index)=>{
   const y=220+index*72;
   c.fillStyle='#37675e';c.fillRect(30,y,540,57);
   c.fillStyle='#fff';c.font='bold 22px sans-serif';c.fillText(label,300,y+36);
  });
  c.textAlign='left';texture.needsUpdate=true;
 },[canvas,texture,lines,labels,p.notice,p.tourDisplay]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 const canClick=useSceneClick();
 return <mesh position={[0,1.39,.842]} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor='pointer'}}
  onPointerOut={()=>document.body.style.cursor='auto'} onClick={e=>{
   e.stopPropagation();if(!canClick(e.delta)||!e.uv)return;
   const y=(1-e.uv.y)*480,x=e.uv.x*600,i=Math.floor((y-220)/72);
   if(x>=30&&x<=570&&i>=0&&i<actions.length&&y<220+i*72+57)actions[i].act();
   else p.onFocus();
  }}>
  <planeGeometry args={[1.52,1.216]}/>
  <meshPhysicalMaterial map={texture} roughness={.25} metalness={0} clearcoat={1} clearcoatRoughness={.12}
   emissive="#ffffff" emissiveMap={texture} emissiveIntensity={.6}/>
 </mesh>;
}
