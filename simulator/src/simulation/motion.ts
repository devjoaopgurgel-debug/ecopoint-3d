import type {Material} from '../machine/Display';
import type {DemoState} from './engine';
export const duration=(step:number)=>step===13?3:2;
const smooth=(t:number)=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)};
export function pose(s:DemoState, material:Material='Plástico'){
 const compact=material!=='Papel';
 const t=smooth((s.elapsed??0)/duration(s.step));let y=-.18,z=1.3,rotation=Math.PI/2,gate=0,press=0,hatch=0,compression=0;
 if(s.step===2)z=1.3+( .25-1.3)*t;
 if(s.step===3)z=.25;
 if(s.step===4){const turn=smooth((s.elapsed??0));const down=smooth((s.elapsed??0)-1);z=.25+.11*down;y=-.18-.26*down;rotation=Math.PI/2*(1-turn)}
 if(s.step>=5){y=-.44;z=.36;rotation=0}
 if(s.step===7)gate=1.45*t;
 if(s.step===8){gate=1.45;y=-.44-.86*t}
 if(s.step>=9){y=-1.3;gate=s.step===9?1.45*(1-t):0}
 if(compact&&s.step===10){press=t;compression=Math.max(0,(t-.739645)/.260355)}
 if(compact&&s.step===11){press=1-t;compression=1}
 if(s.step>=12){compression=compact?1:0;hatch=s.step===12?smooth((s.elapsed??0)/.6):1-t}
 if(s.step>=10)y-=.048*compression;
 if(s.step===12)y-=.656*smooth(((s.elapsed??0)-.6)/1.4);
 if(s.step>=13)y=-1.956-.048*compression;
 return {y,z,rotation,gate,press,hatch,compression,visible:s.step>=1};
}
export function tick(s:DemoState,seconds:number):DemoState{
 if(!s.running||s.paused)return s;
 const elapsed=(s.elapsed??0)+seconds;
 if(elapsed<duration(s.step))return {...s,elapsed};
 if(s.step===13)return {step:-1,running:false,paused:false,elapsed:0};
 return {...s,step:s.step+1,elapsed:0};
}
