import {useEffect,useRef,useState} from 'react';
import jsQR from 'jsqr';
type Props={onFound:(name:string)=>void;onClose:()=>void};
export default function Scanner({onFound,onClose}:Props){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null),found=useRef(onFound);found.current=onFound;
 const [error,setError]=useState('');
 useEffect(()=>{let stream:MediaStream|undefined,frame=0,active=true;
  async function open(){try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('A câmera requer localhost ou uma origem segura.');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(!active){stream.getTracks().forEach(t=>t.stop());return}const v=video.current!;v.srcObject=stream;await v.play();scan()}catch(e){setError(e instanceof Error?e.message:'Não foi possível abrir a câmera.')}}
  function scan(){const v=video.current,c=canvas.current;if(v&&c&&v.readyState>=2){c.width=v.videoWidth;c.height=v.videoHeight;const ctx=c.getContext('2d',{willReadFrequently:true});if(ctx){ctx.drawImage(v,0,0);const data=ctx.getImageData(0,0,c.width,c.height);const code=jsQR(data.data,data.width,data.height);if(code){found.current(code.data);return}}}if(active)frame=requestAnimationFrame(scan)}
  open();return()=>{active=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop())}
 },[]);
 return <div className="modal-backdrop"><div className="scanner panel" role="dialog" aria-modal="true" aria-label="Leitura de QR Code"><div className="panel-head"><h2>LER QR CODE</h2><button onClick={onClose} aria-label="Fechar">✕</button></div><p>Aponte seu QR Code ECOPOINT para a webcam. A leitura ocorre neste computador.</p><video ref={video} playsInline muted/><canvas ref={canvas} hidden/>{error&&<p className="error" role="alert">{error}</p>}<button onClick={onClose}>FECHAR CÂMERA</button></div></div>
}
