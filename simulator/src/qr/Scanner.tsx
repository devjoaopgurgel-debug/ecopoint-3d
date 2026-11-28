import {useEffect,useRef,useState} from 'react';
import jsQR from 'jsqr';
type Props={onFound:(name:string)=>void;onClose:()=>void};
export default function Scanner({onFound,onClose}:Props){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null),found=useRef(onFound);found.current=onFound;
 const [error,setError]=useState('');
 useEffect(()=>{
  let stream:MediaStream|undefined,frame=0,active=true,last=0;
  async function open(){
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('A câmera requer localhost ou uma origem segura.');
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
    if(!active){stream.getTracks().forEach(track=>track.stop());return;}
    const live=video.current!;
    live.srcObject=stream;
    await live.play();
    frame=requestAnimationFrame(scan);
   }catch(e){if(active)setError(e instanceof DOMException&&e.name==='NotAllowedError'?'Permita o uso da câmera no navegador ou informe o código pessoal.':'Câmera indisponível. Feche o leitor e informe o código pessoal.');}
  }
  function scan(now:number){
   const v=video.current,c=canvas.current;
   if(v&&c&&v.readyState>=2&&now-last>=100){
    last=now;
    const scale=Math.min(1,600/v.videoWidth);
    const width=Math.round(v.videoWidth*scale),height=Math.round(v.videoHeight*scale);
    if(c.width!==width)c.width=width;
    if(c.height!==height)c.height=height;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    if(ctx){
     ctx.drawImage(v,0,0,width,height);
     const image=ctx.getImageData(0,0,width,height);
     const code=jsQR(image.data,width,height);
     if(code){found.current(code.data);return;}
    }
   }
   if(active)frame=requestAnimationFrame(scan);
  }
  void open();
  return()=>{active=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(track=>track.stop());};
 },[]);
 return <div className="modal-backdrop"><div className="scanner panel" role="dialog" aria-modal="true" aria-label="Leitura de QR Code" onKeyDown={event=>{if(event.key==='Escape')onClose();}}><div className="panel-head"><h2>LER QR CODE</h2><button autoFocus onClick={onClose} aria-label="Fechar">✕</button></div><p>Aponte seu QR Code ECOPOINT para a webcam. A leitura ocorre neste computador.</p><video ref={video} playsInline muted/><canvas ref={canvas} hidden/>{error&&<p className="error" role="alert">{error}</p>}<button onClick={onClose}>FECHAR CÂMERA</button></div></div>
}
