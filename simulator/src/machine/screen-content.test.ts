import {describe,expect,it} from 'vitest';
import {screenContent,type DisplayState} from './screen-content';
const idle:DisplayState={phase:'idle',firstName:null,balance:null,notice:null,blocked:'',paused:false,stopped:false,saving:false,pending:false,screen:'inicio',reading:null,teaching:false};
describe('display integrado',()=>{
 it('mostra os dados recebidos da identificação e os remove em repouso',()=>{
  expect(screenContent({...idle,firstName:'Lia',balance:12})).toContain('Seus pontos: 12');
  expect(screenContent(idle)).toEqual(['Boas-vindas!','Aguardando identificação']);
 });
 it.each([['weigh','Realizando pesagem'],['compact','Compactando o material'],['route','Encaminhando ao recipiente'],['returnSlide','Material não aceito']] as const)('acompanha %s',(phase,line)=>expect(screenContent({...idle,phase})[0]).toEqual(line));
 it('aguarda confirmação e só agradece com recibo',()=>{
  const notice={kind:'complete' as const,firstName:'Lia',balance:15,points:3};
  expect(screenContent({...idle,notice,saving:true})[0]).toEqual('Confirmando operação');
  expect(screenContent({...idle,notice,pending:true})[0]).toEqual('Aguardando confirmação');
  expect(screenContent({...idle,notice})).toContain('Obrigado por reciclar, Lia!');
  expect(screenContent({...idle,notice})).toContain('Saldo atualizado: 15 pts');
 });
 it.each(['reject','cancel','expired'] as const)('não divulga dados ou atribui crédito em %s',kind=>{
  const msg=screenContent({...idle,firstName:'Lia',balance:10,notice:{kind}}).join(' ');
  expect(msg).not.toMatch(/Lia|10|concluída|Obrigado|\+/);
 });
});
