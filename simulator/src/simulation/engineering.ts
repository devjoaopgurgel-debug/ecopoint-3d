export const materials=['Plástico','Metal','Papel'] as const;
export type Material=typeof materials[number];
export type Point=[number,number,number];
export const bins={
 Plástico:{label:'PET',color:'#b43c3d',light:'#ff8c86',x:-.64,capacity:8,volume:2,grams:38,range:[16,65]},
 Metal:{label:'METAL',color:'#b68a22',light:'#ffe28b',x:0,capacity:6,volume:1.5,grams:24,range:[10,45]},
 Papel:{label:'PAPEL',color:'#387aaf',light:'#9fddff',x:.64,capacity:4,volume:1,grams:15,range:[5,28]},
} as const;
export type Compartment={count:number;grams:number;volume:number};
export type Capacity=Record<Material,Compartment>;
export const emptyCompartment=():Compartment=>({count:0,grams:0,volume:0});
export const emptyCapacity=():Capacity=>({Plástico:emptyCompartment(),Metal:emptyCompartment(),Papel:emptyCompartment()});
export const occupancy=(capacity:Capacity,material:Material)=>Math.min(1,capacity[material].volume/bins[material].capacity);
export const available=(capacity:Capacity,material:Material)=>capacity[material].volume+bins[material].volume<=bins[material].capacity;
export function storeItem(capacity:Capacity,material:Material,grams:number):Capacity{
 if(!available(capacity,material))return capacity;
 const current=capacity[material];
 return {...capacity,[material]:{count:current.count+1,grams:current.grams+grams,volume:current.volume+bins[material].volume}};
}

export const scenarios={
 standard:'Amostra compatível',
 mismatch:'Material diferente do selecionado',
 unknown:'Pedra ou objeto sem identificação',
 glass:'Embalagem de vidro',
 battery:'Pilha ou bateria',
 filled:'Embalagem com conteúdo',
 oversize:'Objeto grande demais',
 weight:'Peso incompatível',
} as const;
export type Scenario=keyof typeof scenarios;
export type Shape=Material|'stone'|'glass'|'battery'|'oversize';
export type Sample={shape:Shape;grams:number;optical:Material|null;inductive:boolean;fits:boolean;empty:boolean;hazard:boolean};
export type Decision={accepted:true}|{accepted:false;reason:string};
export function sampleFor(material:Material,scenario:Scenario):Sample{
 const actual=scenario==='mismatch'?materials[(materials.indexOf(material)+1)%materials.length]:material;
 const base:Sample={shape:actual,grams:bins[actual].grams,optical:actual,inductive:actual==='Metal',fits:true,empty:true,hazard:false};
 switch(scenario){
  case 'unknown':return {...base,shape:'stone',grams:96,optical:null,inductive:false};
  case 'glass':return {...base,shape:'glass',grams:145,optical:null,inductive:false};
  case 'battery':return {...base,shape:'battery',grams:32,optical:null,inductive:true,hazard:true};
  case 'filled':return {...base,grams:base.grams+92,empty:false};
  case 'oversize':return {...base,shape:'oversize',fits:false};
  case 'weight':return {...base,grams:base.grams+110};
  default:return base;
 }
}
export function evaluateSample(expected:Material,sample:Sample):Decision{
 if(!sample.fits)return {accepted:false,reason:'Dimensões incompatíveis com a entrada.'};
 if(sample.hazard)return {accepted:false,reason:'Objeto possivelmente perigoso. Retire pela entrada.'};
 if(!sample.optical)return {accepted:false,reason:'Material sem identificação confiável.'};
 if(sample.optical!==expected)return {accepted:false,reason:'O objeto difere do material selecionado.'};
 if(sample.inductive!==(expected==='Metal'))return {accepted:false,reason:'Sinais óptico e indutivo incompatíveis.'};
 if(!sample.empty)return {accepted:false,reason:'Suspeita de conteúdo na embalagem.'};
 const [min,max]=bins[expected].range;
 if(sample.grams<min||sample.grams>max)return {accepted:false,reason:'Peso fora da faixa simulada.'};
 return {accepted:true};
}
export const faults={
 jam:'Travamento simulado',
 sensor:'Falha de sensor',
 communication:'Falha de comunicação',
 power:'Interrupção de energia',
 emergency:'Parada de emergência',
} as const;
export type Fault=keyof typeof faults;
export function interlock({fault,door,drawer,exploded}:{fault:Fault|null;door:boolean;drawer:Material|null;exploded:boolean}){
 if(fault)return faults[fault];
 if(door||drawer)return 'Em manutenção · feche a porta e recoloque o recipiente';
 if(exploded)return 'Remonte a máquina';
 return '';
}

export const entry:Point=[0,-.18,1.30];
export const feed:Point=[0,-.18,.28];
export const platform:Point=[0,-.465,.36];
export const pressCenter:Point=[0,-1.190,.36];
export const pressExit:Point=[.1,-1.566,.36];
export const paperBend:Point=[0,-1.10,-.14];
export const paperExit:Point=[0,-1.52,-.27];
export const binFloor=-2.211;
export function chuteExit(material:Material):Point{
 return [bins[material].x,material==='Papel'?-1.755:-1.697,material==='Papel'?-.27:.35];
}
export function landing(material:Material,index:number):Point{
 return [bins[material].x+(index%2===0?-.109:.109),binFloor+(material==='Papel'?.0575:.116),index<2?.28:-.27];
}
