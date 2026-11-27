import type {Decision,Material,Sample} from './engineering';

export const steps={
 tare:{title:'Tara',detail:'Plataforma vazia. A leitura simulada começa em zero.',seconds:1.6},
 present:{title:'Liberação da entrada',detail:'A proteção abre para receber uma unidade.',seconds:1.5},
 intake:{title:'Inserção',detail:'O objeto virtual chega ao sensor de presença.',seconds:2},
 detect:{title:'Detecção',detail:'Presença, formato e sinal indutivo são comparados.',seconds:1.2},
 settle:{title:'Acomodação',detail:'O objeto se apoia na superfície ligada à célula de carga.',seconds:2},
 weigh:{title:'Estabilização da leitura',detail:'O HX711 representa a aquisição do sinal da célula.',seconds:2.5},
 validate:{title:'Validação',detail:'Peso simulado e sinais dos sensores determinam a aceitação.',seconds:1.7},
 select:{title:'Preparação do percurso',detail:'O seletor assume a posição do material e confirma o fim de curso.',seconds:2},
 open:{title:'Liberação da pesagem',detail:'A comporta abre depois de o percurso estar pronto.',seconds:1.8},
 transfer:{title:'Transferência',detail:'O objeto segue para a câmara ou para a calha exclusiva de papel.',seconds:2.3},
 close:{title:'Fechamento da comporta',detail:'A passagem de pesagem fecha antes do movimento seguinte.',seconds:1.5},
 compact:{title:'Compactação',detail:'A placa horizontal comprime PET ou lata na câmara protegida.',seconds:2.3},
 retract:{title:'Retorno da placa',detail:'A placa recolhe antes da abertura da saída.',seconds:1.9},
 dispatch:{title:'Entrada na calha',detail:'O objeto deixa a câmara ou segue pelo desvio traseiro.',seconds:1.5},
 route:{title:'Direcionamento',detail:'A calha conduz o item ao recipiente identificado.',seconds:2.6},
 drop:{title:'Chegada ao recipiente',detail:'O sensor de nível representa a confirmação da chegada.',seconds:1.9},
 stored:{title:'Armazenamento confirmado',detail:'O recipiente é atualizado e o ciclo pode ser registrado.',seconds:2.9},
 returnLift:{title:'Retenção e devolução',detail:'A comporta permanece fechada enquanto o berço eleva o item.',seconds:2},
 returnSlide:{title:'Devolução pela entrada',detail:'O berço conduz o objeto para retirada.',seconds:2.1},
 rejected:{title:'Objeto devolvido',detail:'Retire o objeto da entrada. Nenhum ponto gerado.',seconds:3.2},
} as const;

export type Phase=keyof typeof steps;
export type Plan={material:Material;sample:Sample;decision:Decision;slot:number;teaching:boolean;sequence:readonly Phase[]};
export type DemoState={phase:Phase|'idle';elapsed:number;running:boolean;paused:boolean;stopped:boolean;plan:Plan|null;index:number};
export const initialDemo:DemoState={phase:'idle',elapsed:0,running:false,paused:false,stopped:false,plan:null,index:0};

export function makePlan(material:Material,sample:Sample,decision:Decision,slot:number,teaching=false):Plan{
 const initial:Phase[]=['tare','present','intake','detect'];
 if(sample.fits)initial.push('settle','weigh');
 initial.push('validate');
 const moving:Phase[]=decision.accepted
  ?['select','open','transfer','close',...(material==='Papel'?[]:['compact','retract'] as const),'dispatch','route','drop','stored']
  :[...(sample.fits?['returnLift'] as const:[]),'returnSlide','rejected'];
 return {material,sample,decision,slot,teaching,sequence:[...initial,...moving]};
}
export function begin(plan:Plan):DemoState{
 return {...initialDemo,phase:plan.sequence[0],running:true,plan};
}
export function advance(state:DemoState):DemoState{
 if(!state.running||!state.plan)return state;
 const index=state.index+1;
 const phase=state.plan.sequence[index];
 return phase?{...state,index,phase,elapsed:0}:initialDemo;
}
export function tick(state:DemoState,seconds:number):DemoState{
 if(!state.running||state.paused||state.phase==='idle')return state;
 const elapsed=state.elapsed+seconds;
 return elapsed>=steps[state.phase].seconds?advance(state):{...state,elapsed};
}
export function freeze(state:DemoState):DemoState{
 return state.running?{...state,running:false,paused:false,stopped:true}:state;
}
export const canRecord=(state:DemoState)=>state.running&&state.phase==='stored'&&state.plan?.decision.accepted===true&&!state.plan.teaching;
