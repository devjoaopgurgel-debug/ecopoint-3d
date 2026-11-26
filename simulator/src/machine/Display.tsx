import {useSceneClick} from './gesture';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import type {Screen} from './Scene';
export type Material='Plástico'|'Metal'|'Papel';
type Props={onFocus:()=>void;screen:Screen;setScreen:(s:Screen)=>void;user:string|null;onScan:()=>void;onDemo:()=>void;material:Material;setMaterial:(m:Material)=>void;onManual:()=>void;quote:{weight:number;points:number}|null;blocked:string;demo:{running:boolean;paused:boolean}};
export default function Display(p:Props){
 const canvas=useMemo(()=>Object.assign(document.createElement('canvas'),{width:600,height:480}),[]);
 const texture=useMemo(()=>{const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[canvas]);
 const actions=useMemo(()=>{
 if(p.demo.running||p.blocked)return [];
 if(p.screen==='inicio')return [{label:'INICIAR',act:()=>p.setScreen('identificacao')}];
 if(p.screen==='identificacao')return [{label:'LER QR CODE',act:p.onScan},{label:'CÓDIGO MANUAL',act:p.onManual},{label:'DEMONSTRAÇÃO',act:()=>p.setScreen('selecao')}];
 if(p.screen==='selecao')return (['Plástico','Metal','Papel'] as Material[]).map(m=>({label:m.toUpperCase(),act:()=>{p.setMaterial(m);p.setScreen('deposito')}}));
 if(p.screen==='deposito')return [{label:'DEMONSTRAR',act:p.onDemo}];
 if(p.screen==='final')return [{label:'NOVA OPERAÇÃO',act:()=>p.setScreen('inicio')}];
 return [];
 },[p]);
 useEffect(()=>{const c=canvas.getContext('2d')!;c.fillStyle='#14252b';c.fillRect(0,0,600,480);c.fillStyle='#bce6db';c.font='bold 23px sans-serif';c.fillText('ECO POINT',28,40);c.fillStyle='#79c9ad';c.font='15px sans-serif';c.fillText('DEMONSTRAÇÃO',410,40);c.textAlign='center';c.fillStyle='#eff9f5';c.font='bold 31px sans-serif';const titles={inicio:'Bem-vindo!',identificacao:'Identifique-se',selecao:'Selecione o material',deposito:'Máquina pronta',pesagem:'PESANDO...',resultado:'Resultado simulado',compactacao:'COMPACTANDO...',coleta:'COLETANDO...',final:'DEPÓSITO CONCLUÍDO'};c.fillText(p.blocked?'OPERAÇÃO BLOQUEADA':p.demo.paused?'PAUSADO':titles[p.screen],300,118);c.font='21px sans-serif';const r=p.quote;const subtitle=p.blocked||(r&&(p.screen==='pesagem'||p.screen==='resultado'||p.screen==='final')?[p.material,' · ',r.weight,' g SIMULADOS · +',r.points,' pts'].join(''):p.screen==='deposito'?p.material+' · material virtual':p.user?'Olá, '+p.user:'Reciclagem consciente');c.fillText(subtitle,300,165);actions.forEach((a,i)=>{const y=220+i*72;c.fillStyle='#37675e';c.fillRect(30,y,540,57);c.fillStyle='#fff';c.font='bold 22px sans-serif';c.fillText(a.label,300,y+36)});c.textAlign='left';texture.needsUpdate=true},[p,canvas,texture,actions]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 const canClick=useSceneClick();
 return <mesh position={[0,1.39,.842]} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor='pointer'}} onPointerOut={()=>document.body.style.cursor='auto'} onClick={e=>{e.stopPropagation();if(!canClick(e.delta)||!e.uv)return;const y=(1-e.uv.y)*480;const x=e.uv.x*600;if(x<30||x>570){p.onFocus();return;}const i=Math.floor((y-220)/72);if(i>=0&&i<actions.length&&y<220+i*72+57)actions[i].act();else p.onFocus()}}><planeGeometry args={[1.52,1.216]}/><meshPhysicalMaterial map={texture} roughness={.25} metalness={0} clearcoat={1} clearcoatRoughness={.12} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={.6}/></mesh>
}
