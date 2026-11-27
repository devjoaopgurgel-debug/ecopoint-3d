import {useSceneClick} from './gesture';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import {bins,materials,type Material} from '../simulation/engineering';
import type {Screen} from './Scene';

type Props={onFocus:()=>void;screen:Screen;setScreen:(s:Screen)=>void;user:string|null;onScan:()=>void;onDemo:()=>void;
 material:Material;setMaterial:(m:Material)=>void;onManual:()=>void;reading:number|null;blocked:string;demo:{running:boolean;paused:boolean;stopped:boolean}};
const titles:Record<Screen,string>={
 inicio:'Bem-vindo!',identificacao:'Identifique-se',selecao:'Selecione o material',
 deposito:'Entrada protegida',pesagem:'Pesagem simulada',resultado:'Amostra aceita',
 compactacao:'Compactação',coleta:'Encaminhamento',final:'Chegada confirmada',rejeicao:'Objeto recusado',
};

export default function Display(p:Props){
 const canvas=useMemo(()=>Object.assign(document.createElement('canvas'),{width:600,height:480}),[]);
 const texture=useMemo(()=>{const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[canvas]);
 const actionList=()=>{
  if(p.demo.running||p.demo.stopped||p.blocked)return [];
  if(p.screen==='inicio')return [{label:'INICIAR',act:()=>p.setScreen('identificacao')}];
  if(p.screen==='identificacao')return [
   {label:'LER QR CODE',act:p.onScan},{label:'CÓDIGO MANUAL',act:p.onManual},{label:'DEMONSTRAÇÃO',act:()=>p.setScreen('selecao')},
  ];
  if(p.screen==='selecao')return materials.map(m=>({label:bins[m].label,act:()=>{p.setMaterial(m);p.setScreen('deposito');}}));
  if(p.screen==='deposito')return [{label:'DEMONSTRAR',act:p.onDemo}];
  return [];
 };
 const actions=actionList();
 const labels=actions.map(action=>action.label).join('|');
 const heading=p.blocked||p.demo.stopped?'OPERAÇÃO BLOQUEADA':p.demo.paused?'PAUSADO':titles[p.screen];
 const subtitle=p.reading!==null&&p.screen==='pesagem'?p.reading+' g simulados':
  p.screen==='rejeicao'?'Devolução pela entrada · zero pontos':
  p.demo.running?bins[p.material].label+' · material virtual':p.user?'Olá, '+p.user:'Reciclagem consciente';
 useEffect(()=>{
  const c=canvas.getContext('2d')!;
  c.fillStyle='#14252b';c.fillRect(0,0,600,480);
  c.font='bold 23px sans-serif';c.fillStyle='#bce6db';c.fillText('ECO POINT',28,40);
  c.font='15px sans-serif';c.fillStyle='#79c9ad';c.fillText('DEMONSTRAÇÃO',410,40);
  c.textAlign='center';c.fillStyle='#eff9f5';c.font='bold 31px sans-serif';c.fillText(heading,300,118,540);
  c.font='21px sans-serif';c.fillText(subtitle,300,165,540);
  if(labels)labels.split('|').forEach((label,index)=>{
   const y=220+index*72;
   c.fillStyle='#37675e';c.fillRect(30,y,540,57);
   c.fillStyle='#fff';c.font='bold 22px sans-serif';c.fillText(label,300,y+36);
  });
  c.textAlign='left';texture.needsUpdate=true;
 },[canvas,texture,heading,subtitle,labels]);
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
