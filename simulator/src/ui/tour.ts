import type {ComponentId} from '../data/components';
import type {View} from '../machine/CameraRig';
import {evaluateSample,sampleFor, type Material} from '../simulation/engineering';
import {initialDemo,makePlan,steps,type DemoState,type Phase} from '../simulation/engine';

export type TourPosition={step:number;take:number;started:number};
export type TourDisplay={lines:string[];labels?:string[]};
type Cue={seconds:number;demo:DemoState;door?:boolean;drawer?:Material};
type Stop={title:string;description:string;view:View;parts:ComponentId[];cut?:boolean;trace?:boolean;
 cues?:Cue[];display?:TourDisplay;filled?:boolean;compare?:boolean};
function motion(material:Material,phases:Phase[],mismatch=false):Cue[]{
 const sample=sampleFor(material,mismatch?'mismatch':'standard');
 const plan=makePlan(material,sample,evaluateSample(material,sample),0,true);
 return phases.map(phase=>{
  const index=plan.sequence.indexOf(phase);
  if(index<0)throw new Error('Fase incompatível com o percurso: '+phase);
  return {seconds:steps[phase].seconds,demo:{...initialDemo,running:true,phase,plan,index}};
 });
}
const pet=(...phases:Phase[])=>motion('Plástico',phases);
const paper=(...phases:Phase[])=>motion('Papel',phases);
export const tour:Stop[]=[
 {title:'Conheça a ECOPOINT',description:'A tela e a entrada conectam a reciclagem na máquina à conta no ECOPOINT.',view:'geral',parts:['display','entrada']},
 {title:'Identificação da conta',description:'O QR Code ou o código manual identifica a conta. A tela recebe o primeiro nome e o saldo do site.',view:'monitor',parts:['display'],display:{lines:['Olá, Lia!','Identificação confirmada','Seus pontos: 0']}},
 {title:'Escolha do material',description:'A escolha orienta a conferência do objeto e o caminho que ele vai seguir.',view:'monitor',parts:['display'],display:{lines:['Selecione o material'],labels:['PET','METAL','PAPEL']}},
 {title:'Entrada do objeto',description:'A proteção abre e a garrafa chega à área de detecção.',view:'entrada',parts:['entrada'],cues:pet('present','intake')},
 {title:'Detecção e pesagem',description:'O sensor percebe a chegada. A plataforma apoia o objeto e a célula de carga envia a leitura de peso ao HX711.',view:'balanca',cut:true,parts:['plataforma','celula','hx711','sensor'],cues:pet('detect','settle','weigh')},
 {title:'Validação do material',description:'O sensor indutivo ajuda a reconhecer metal. A câmera, a presença e o peso completam a conferência.',view:'balanca',cut:true,parts:['sensor','indutivo','optico'],cues:motion('Metal',['detect','validate'])},
 {title:'Devolução',description:'Aqui foi escolhido papel, mas entrou outro material. O berço devolve o objeto pela entrada e nenhum ponto é concedido.',view:'entrada',cut:true,parts:['rejeicao'],cues:motion('Papel',['validate','returnLift','returnSlide'],true)},
 {title:'Abertura da comporta',description:'Com o material aprovado e o percurso preparado, o servo abre a comporta e libera a passagem.',view:'balanca',cut:true,parts:['servo','comporta'],cues:pet('open','transfer')},
 {title:'Três percursos',description:'O direcionador e as calhas se alinham ao recipiente escolhido. Acompanhe os caminhos de PET, metal e papel.',view:'percursos',cut:true,trace:true,compare:true,parts:['seletor'],cues:[...pet('route'),...motion('Metal',['route']),...paper('route')]},
 {title:'Compactação',description:'A placa comprime a garrafa e a lata dentro da câmara. O papel passa pela calha independente.',view:'prensa',cut:true,compare:true,parts:['prensa'],cues:[...pet('compact','retract'),...motion('Metal',['compact','retract']),...paper('transfer','dispatch')]},
 {title:'Armazenamento',description:'PET, metal e papel chegam a recipientes separados. A cor e o nome identificam cada compartimento.',view:'coleta',cut:true,parts:['recipiente','nivel'],compare:true,cues:[...pet('drop'),...motion('Metal',['drop']),...paper('drop')]},
 {title:'Manutenção e limpeza',description:'A equipe abre a porta traseira e retira o recipiente pelos trilhos para esvaziá-lo e fazer a limpeza.',view:'manutencao',parts:['porta','recipiente'],filled:true,cues:[{seconds:1,demo:initialDemo},{seconds:1.8,demo:initialDemo,door:true},{seconds:2,demo:initialDemo,door:true,drawer:'Plástico'}]},
 {title:'Reciclagem concluída',description:'No uso normal, o agradecimento aparece depois que o servidor confirma os pontos. Este recibo ilustra uma garrafa PET.',view:'monitor',parts:['display'],display:{lines:['Reciclagem concluída!','+3 pontos ECOPOINT','Saldo atualizado: 3 pts','Obrigado por reciclar, Lia!']}},
 {title:'Da máquina para a conta',description:'O ciclo vinculado aparece no histórico. O painel e o perfil mostram o saldo atualizado dos pontos da máquina virtual.',view:'geral',parts:['display'],display:{lines:['Registro no ECOPOINT','Histórico de reciclagem','Painel e perfil atualizados']}}
];
