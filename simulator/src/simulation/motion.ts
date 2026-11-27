import {steps,type DemoState,type Phase,type Plan} from './engine';
import {bins,chuteExit,entry,feed,landing,paperBend,paperExit,platform,pressCenter,pressExit,type Point} from './engineering';

export type Pose={point:Point;rotation:number;gate:number;press:number;hatch:number;compression:number;selector:number;ready:number;guard:number;lift:number;visible:boolean};
const horizontal=Math.PI/2;
const home:Pose={point:entry,rotation:horizontal,gate:0,press:0,hatch:0,compression:0,selector:0,ready:0,guard:0,lift:0,visible:false};
type Segment={from:Pose;to:Pose};
export function routeFrames(plan:Plan):Segment[]{
 const paper=plan.material==='Papel';
 const selector=bins[plan.material].x/.64;
 const geometryOffset=plan.sample.shape==='stone'?.035:plan.sample.shape==='battery'?.053:0;
 const loaded:Point=[platform[0],platform[1]-geometryOffset,platform[2]];
 const outside:Point=plan.sample.fits?entry:[0,-.18,1.42];
 const ends:Partial<Record<Phase,Partial<Pose>>>={
  present:{guard:1},intake:{point:plan.sample.fits?feed:[0,-.18,1.26]},detect:{guard:0},
  settle:{point:loaded,rotation:0},select:{selector,ready:1},open:{gate:1.45},
  transfer:{point:paper?paperBend:pressCenter,rotation:paper?horizontal:0},close:{gate:0},
  compact:{point:[.1,-1.238,.36],press:1,compression:1},retract:{press:0},
  dispatch:{point:paper?paperExit:pressExit,hatch:paper?0:1},
  route:{point:chuteExit(plan.material),hatch:0},drop:{point:landing(plan.material,plan.slot)},
  stored:{selector:0,ready:0},
  returnLift:{point:feed,rotation:horizontal,lift:1,guard:1},
  returnSlide:{point:outside,guard:1,lift:0},rejected:{guard:0},
 };
 let from={...home,point:outside};
 return plan.sequence.map((phase,index)=>{
  const visible=index>=1;
  const to={...from,...ends[phase],visible};
  const frame={from:{...from,visible},to};
  from=to;
  return frame;
 });
}
const clamp=(ratio:number)=>Math.max(0,Math.min(1,ratio));
const ease=(t:number)=>t*t*(3-2*t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const mixPoint=(a:Point,b:Point,t:number):Point=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export function pose(state:DemoState,frames:readonly Segment[]=[]):Pose{
 if(!state.plan||state.phase==='idle')return {...home};
 const {from,to}=frames[state.index]??routeFrames(state.plan)[state.index];
 const ratio=clamp(state.elapsed/steps[state.phase].seconds);
 let motion=ease(ratio);
 let mechanical=motion;
 if(state.phase==='compact')motion=clamp((mechanical-.74)/.26);
 if(state.phase==='dispatch'&&state.plan.material!=='Papel'){
  mechanical=ease(clamp(ratio/.43));
  motion=ease(clamp((ratio-.43)/.57));
 }
 if(state.phase==='drop')motion=ratio*ratio;
 if(state.phase==='route')mechanical=ease(clamp(ratio*1.8));
 let point=mixPoint(from.point,to.point,motion);
 let rotation=mix(from.rotation,to.rotation,motion);
 if(state.phase==='settle'){
  rotation=mix(from.rotation,to.rotation,ease(clamp(ratio*2)));
  point[1]=mix(from.point[1],to.point[1],ease(clamp(ratio*2-1)));
 }
 if(state.phase==='transfer'&&state.plan.material==='Papel'){
  const inlet:Point=[0,-.8425,.33];
  point=ratio<.45?mixPoint(from.point,inlet,ease(ratio/.45)):mixPoint(inlet,to.point,ease((ratio-.45)/.55));
  rotation=mix(from.rotation,to.rotation,ease(clamp(ratio/.45)));
 }
 if(state.phase==='drop'){
  // Align the item with its slot after clearing the rim.
  const side=ease(clamp((ratio-.22)/.65));
  point[0]=mix(from.point[0],to.point[0],side);
  point[2]=mix(from.point[2],to.point[2],side);
 }
 return {
  point,rotation,gate:mix(from.gate,to.gate,mechanical),press:mix(from.press,to.press,mechanical),
  hatch:mix(from.hatch,to.hatch,mechanical),compression:mix(from.compression,to.compression,motion),
  selector:mix(from.selector,to.selector,mechanical),ready:mix(from.ready,to.ready,mechanical),guard:mix(from.guard,to.guard,mechanical),
  lift:mix(from.lift,to.lift,mechanical),visible:to.visible,
 };
}
