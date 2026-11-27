import {useEffect,useMemo} from 'react';
import {CanvasTexture,SRGBColorSpace} from 'three';
import type {Point} from '../simulation/engineering';

export default function Label({position,rotation,fontSize,color='#f3f7f6',letterSpacing=0,outlineColor,outlineWidth=0,children}:{
 position:Point;rotation?:Point;fontSize:number;color?:string;letterSpacing?:number;
 outlineColor?:string;outlineWidth?:number;children:string;
}){
 const {texture,width,height}=useMemo(()=>{
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d')!;
  const pixelSize=88,padding=13;
  const font='600 '+pixelSize+'px "Segoe UI", Arial, sans-serif';
  context.font=font;
  context.letterSpacing=String(pixelSize*letterSpacing)+'px';
  canvas.width=Math.ceil(context.measureText(children).width)+padding*2;
  canvas.height=128;
  context.font=font;context.letterSpacing=String(pixelSize*letterSpacing)+'px';
  context.textAlign='center';context.textBaseline='middle';
  context.lineJoin='round';context.lineWidth=outlineWidth*pixelSize/fontSize*2;
  if(outlineColor&&outlineWidth>0){
   context.strokeStyle=outlineColor;
   context.strokeText(children,canvas.width/2,canvas.height/2);
  }
  context.fillStyle=color;
  context.fillText(children,canvas.width/2,canvas.height/2);
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  const scale=fontSize/pixelSize;
  return {texture,width:canvas.width*scale,height:canvas.height*scale};
 },[children,fontSize,color,letterSpacing,outlineColor,outlineWidth]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={position} rotation={rotation} raycast={()=>{}}>
  <planeGeometry args={[width,height]}/>
  <meshBasicMaterial map={texture} transparent alphaTest={.065} depthWrite={false} toneMapped={false}/>
 </mesh>;
}
