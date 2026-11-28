import type {Phase} from '../simulation/engine';
export type DisplayNotice=
 | {kind:'complete';points:number;firstName?:string;balance?:number}
 | {kind:'cancel'|'reject'|'pending'|'expired'};
export type DisplayState={phase:Phase|'idle';firstName:string|null;balance:number|null;notice:DisplayNotice|null;
 blocked:string;paused:boolean;stopped:boolean;saving:boolean;pending:boolean;screen:string;reading:number|null;teaching:boolean;accepted?:boolean};
export function screenContent(s:DisplayState){
 if(s.saving)return ['Confirmando operação','Aguarde a resposta do ECOPOINT.'];
 if(s.pending||s.notice?.kind==='pending')return ['Aguardando confirmação','Confira o ciclo anterior em Recursos ou na tela.'];
 if(s.stopped||s.blocked)return ['Operação interrompida',s.blocked||'Movimento bloqueado.'];
 if(s.notice?.kind==='expired')return ['Sessão encerrada','Identifique-se novamente.'];
 if(s.notice?.kind==='complete'){
  const r=s.notice;
  return ['Reciclagem concluída!', '+'+r.points+(r.points===1?' ponto ECOPOINT':' pontos ECOPOINT'),
   ...(r.balance===undefined?[]:['Saldo atualizado: '+r.balance+' pts']),
   r.firstName?'Obrigado por reciclar, '+r.firstName+'!':'Obrigado por reciclar!','Sua atitude faz a diferença.'];
 }
 if(s.notice?.kind==='cancel')return ['Operação cancelada','Nenhum ponto foi adicionado.'];
 if(s.notice?.kind==='reject'||['returnLift','returnSlide','rejected'].includes(s.phase)||(s.phase==='validate'&&s.accepted===false))
  return ['Material não aceito','Objeto diferente do selecionado.','Retire o objeto devolvido.','Nenhum ponto adicionado.'];
 if(s.paused)return ['Ciclo pausado','Aguardando continuação.'];
 if(s.phase!=='idle'){
  const names:Record<Phase,string>={tare:'Preparando a balança',present:'Insira o material',intake:'Recebendo o objeto',detect:'Identificando material',settle:'Acomodando a amostra',weigh:'Realizando pesagem',validate:'Material aceito',select:'Selecionando o percurso',open:'Liberando a comporta',transfer:'Transferindo o material',close:'Fechando a comporta',compact:'Compactando o material',retract:'Recolhendo a prensa',dispatch:'Encaminhando ao recipiente',route:'Encaminhando ao recipiente',drop:'Chegada ao recipiente',stored:'Chegada confirmada',returnLift:'Devolução',returnSlide:'Devolução',rejected:'Material não aceito'};
  return [names[s.phase],s.phase==='weigh'&&s.reading!==null?s.reading+' g · pesagem virtual':s.teaching?'Modo didático · sem pontos':'Reciclagem virtual'];
 }
 if(s.firstName!==null)return [s.firstName?'Olá, '+s.firstName+'!':'Boas-vindas!','Identificação confirmada','Seus pontos: '+s.balance,s.screen==='deposito'?'Insira o material.':'Selecione o material.'];
 return ['Boas-vindas!',s.teaching?'Modo didático · sem pontos':'Aguardando identificação'];
}
