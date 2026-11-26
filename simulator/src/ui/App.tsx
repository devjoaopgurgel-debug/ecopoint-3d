import {startRecord,finishRecord,abandonRecord,identifyAccount,type Identity,type Quote} from './demoBridge';
import {tick} from '../simulation/motion';
import {type Material} from '../machine/Display';
import {Suspense,useCallback,useEffect,useRef,useState} from 'react';
import Scene,{type View,type Screen} from '../machine/Scene';
import Scanner from '../qr/Scanner';
import {components,byId,type ComponentId} from '../data/components';
import {initialDemo,steps,type DemoState} from '../simulation/engine';
const views:{id:View;label:string}[]=[{id:'frente',label:'FRENTE'},{id:'traseira',label:'TRASEIRA'},{id:'esquerda',label:'LATERAL ESQUERDA'},{id:'direita',label:'LATERAL DIREITA'},{id:'superior',label:'SUPERIOR'},{id:'inferior',label:'INFERIOR'},{id:'geral',label:'VISÃO GERAL'}];
export default function App(){
 const [material,setMaterial]=useState<Material>('Plástico'),[reset,setReset]=useState(0),[inspection,setInspection]=useState(0),[toolsOpen,setToolsOpen]=useState(false);
 const [view,setView]=useState<View>('geral'),[interior,setInterior]=useState(false),[exploded,setExploded]=useState(false),[wires,setWires]=useState(false),[selected,setSelected]=useState<ComponentId|null>(null),[screen,setScreen]=useState<Screen>('inicio'),[user,setUser]=useState<string|null>(null),[scanning,setScanning]=useState(false),[code,setCode]=useState(''),[identityError,setIdentityError]=useState(''),[demo,setDemo]=useState<DemoState>(initialDemo),[presentation,setPresentation]=useState(false),[clean,setClean]=useState(false);
 const [integration,setIntegration]=useState(''),[showDemo,setShowDemo]=useState(false);
 const [identity,setIdentity]=useState<Identity|null>(null),[quote,setQuote]=useState<Quote|null>(null),[identifying,setIdentifying]=useState(false);
 const [doorOpen,setDoorOpen]=useState(false),[trayOut,setTrayOut]=useState(false),[fault,setFault]=useState(false);
 const [contents,setContents]=useState<Material[]>([]),[busy,setBusy]=useState(false);
 const action=useRef(0),identityAttempt=useRef(0),finished=useRef(false),starting=useRef(false);
 const block=fault?'Falha simulada':exploded?'Remonte a máquina':trayOut?'Em manutenção · recoloque o recipiente':doorOpen?'Feche a porta traseira':contents.length>=6?'Recipiente cheio · esvazie o recipiente':'';
 const startDemo=useCallback(async()=>{
  if(demo.running||starting.current||identifying)return;
  if(block){setIntegration(block+' antes de iniciar.');return;}
  starting.current=true;setBusy(true);const current=++action.current;
  setIntegration('');
  try{
   const result=await startRecord(material,identity);
   if(!result||current!==action.current)return;
   finished.current=false;setQuote(result);setShowDemo(false);
   setUser(identity?.firstName??'Visitante');setSelected(null);setToolsOpen(false);
   setInterior(true);setScreen('deposito');setDemo({elapsed:0,step:0,running:true,paused:false});
  }catch(error){if(current===action.current)setIntegration(error instanceof Error?error.message:'Não foi possível iniciar o ciclo.');}
  finally{if(current===action.current){starting.current=false;setBusy(false);}}
 },[identity,material,block,demo.running,identifying]);
 useEffect(()=>{const id=window.setInterval(()=>setDemo(s=>tick(s,.05)),50);return()=>clearInterval(id)},[]);
 useEffect(()=>{
  if(demo.step<0)setScreen('inicio');
  else if(demo.step<5)setScreen('deposito');
  else if(demo.step===5)setScreen('pesagem');
  else if(demo.step===6)setScreen('resultado');
  else if(demo.step===10||demo.step===11)setScreen(material==='Papel'?'coleta':'compactacao');
  else if(demo.step===12)setScreen('coleta');
  else if(demo.step===13){
   setScreen('final');
   if(!finished.current){finished.current=true;setContents(items=>[...items,material]);void finishRecord(setIntegration);}
  }
 },[demo.step,material]);
 const interrupt=()=>{
  action.current++;starting.current=false;setBusy(false);
  void abandonRecord().catch(()=>setIntegration('Ciclo interrompido. Consulte o histórico para confirmar o estado.'));
  setDemo({...initialDemo,elapsed:0});setScreen('inicio');setQuote(null);
 };
 const restore=()=>{
  interrupt();identityAttempt.current++;setIdentifying(false);setIntegration('');setMaterial('Plástico');setIdentity(null);setUser(null);setCode('');setIdentityError('');
  setDoorOpen(false);setTrayOut(false);setFault(false);setInterior(false);setExploded(false);setWires(false);
  setSelected(null);setView('geral');setReset(r=>r+1);setToolsOpen(false);setScanning(false);
 };
 const select=(id:ComponentId)=>{
  if(demo.running||busy)return;
  setSelected(id);setInspection(r=>r+1);
  if(id==='porta'&&!trayOut)setDoorOpen(open=>!open);
  if(id==='recipiente'){setDoorOpen(true);setTrayOut(out=>!out);}
  if(['esp32','celula','hx711','plataforma'].includes(id))setWires(true);
  if(!['carcaca','display','entrada','porta','leds'].includes(id))setInterior(true);
 };
 const manual=async(value=code)=>{
  if(demo.running||starting.current)return;
  const attempt=++identityAttempt.current;
  setScreen('identificacao');setIdentifying(true);
  setIdentity(null);setUser(null);setScanning(false);setToolsOpen(true);setIdentityError('');
  try{
   const account=await identifyAccount(value);
   if(attempt!==identityAttempt.current)return;
   setIdentity(account);setUser(account.firstName);setCode('');setScreen('selecao');
  }catch(error){if(attempt===identityAttempt.current)setIdentityError(error instanceof Error?error.message:'Código não reconhecido.');}
  finally{if(attempt===identityAttempt.current)setIdentifying(false);}
 };
 const viewMenu=useRef<HTMLDetailsElement>(null);
 const materialSelect=useRef<HTMLSelectElement>(null);
 const component=selected?byId[selected]:null;
 useEffect(()=>{
  const sync=()=>setPresentation(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',sync);
  return ()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 const fullscreen=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch{setClean(value=>!value);}
 };
 const setAngle=(angle:View)=>{setView(angle);setReset(value=>value+1);if(viewMenu.current)viewMenu.current.open=false;};
 useEffect(()=>{if(showDemo)materialSelect.current?.focus();},[showDemo]);
 return <div className="app" onKeyDown={event=>{
  if(event.key==='Escape'){setShowDemo(false);setToolsOpen(false);if(viewMenu.current)viewMenu.current.open=false;}
 }}>
  <header className="topbar">
   <div className="brand"><picture className="brand-lockup">
     <source media="(max-width: 370px)" srcSet="/assets/ecopoint-favicon.png"/>
     <img src="/assets/ecopoint-dark.png" alt="ECOPOINT" width={640} height={134}/>
    </picture><span>Visualizador 3D</span></div>
   <div className="header-actions">
    <button className="quiet" aria-pressed={clean} onClick={()=>{setClean(!clean);setToolsOpen(false);setShowDemo(false);}}>{clean?'Mostrar controles':'Ocultar controles'}</button>
    <button className="quiet" onClick={fullscreen}>{presentation?'Sair da tela cheia':'Tela cheia'}</button>
   </div>
  </header>
  <main className="stage" aria-label="Modelo tridimensional interativo">
   <Suspense fallback={<div className="loading" role="status">Carregando modelo 3D…</div>}>
    <Scene material={material} setMaterial={setMaterial} reset={reset} inspection={inspection}
     onManual={()=>{setToolsOpen(true);setClean(false);}} view={view} interior={interior} exploded={exploded}
     wires={wires} selected={selected} onSelect={select} screen={screen} setScreen={setScreen} user={user}
     onScan={()=>setScanning(true)} onDemo={startDemo} demo={demo} quote={quote} doorOpen={doorOpen} trayOut={trayOut} contents={contents} blocked={block}/>
   </Suspense>
   {!clean&&<>
    <div className="controls">
     {!demo.running&&(block||integration)&&<p className="cycle-hud" role="status">{integration||block}</p>}
     {demo.running&&<section className="cycle-hud" aria-label="Demonstração em andamento">
      <div role="status"><strong>{material} · {demo.paused?'Pausado':material==='Papel'&&[10,11].includes(demo.step)?'Coleta sem prensagem':steps[demo.step].title}</strong>
       <small>Simulação{demo.step>=5&&quote&&' · '+quote.weight+' g simulados · +'+quote.points+' pts demonstrativos'}{integration&&<><br/>{integration}</>}</small>
      </div>
      <button onClick={()=>setDemo(s=>({...s,paused:!s.paused}))}>{demo.paused?'Continuar':'Pausar'}</button>
      <button disabled={demo.step===13} onClick={()=>{interrupt();setIntegration('Ciclo cancelado.');}}>Cancelar ciclo</button>
     </section>}
     {showDemo&&<section className="demo-pop" aria-label="Preparar demonstração">
      <label>Material<select ref={materialSelect} aria-label="Material da demonstração" value={material} onChange={e=>setMaterial(e.target.value as Material)}>
       {(['Plástico','Metal','Papel'] as Material[]).map(m=><option key={m}>{m}</option>)}
      </select></label>
      <button className="primary" disabled={busy||identifying||Boolean(block)} onClick={startDemo}>{busy?'Preparando…':'Iniciar ciclo'}</button>
      <button className="quiet" aria-label="Fechar demonstração" onClick={()=>setShowDemo(false)}>×</button>
     </section>}
     <nav className="stage-toolbar" aria-label="Controles do visualizador">
      <button onClick={()=>setAngle('geral')}>Visualizar</button>
      <button aria-pressed={interior&&!exploded} onClick={()=>{setInterior(!interior||exploded);setExploded(false);}}>{interior&&!exploded?'Ver exterior':'Ver interior'}</button>
      <button aria-pressed={exploded} disabled={demo.running||busy} onClick={()=>{setExploded(!exploded);setInterior(true);}}>{exploded?'Remontar':'Vista explodida'}</button>
      <button className="primary" aria-expanded={showDemo} disabled={demo.running||busy} onClick={()=>{setShowDemo(!showDemo);setToolsOpen(false);}}>Demonstrar</button>
      <button onClick={()=>{restore();setShowDemo(false);}}>Restaurar</button>
      <details ref={viewMenu}><summary>Vistas</summary><div className="view-menu">
       {views.map(v=><button key={v.id} onClick={()=>setAngle(v.id)}>{v.label}</button>)}
      </div></details>
      <button aria-expanded={toolsOpen} onClick={()=>{setToolsOpen(!toolsOpen);setShowDemo(false);}}>Recursos</button>
     </nav>
    </div>
    {component&&!toolsOpen&&<aside className="floating-panel component-info" aria-label="Ficha do componente">
     <div className="panel-head"><h2>{component.name}</h2><button className="quiet" aria-label="Fechar ficha" onClick={()=>setSelected(null)}>×</button></div>
     <p>{component.function}</p>
     {['plataforma','celula','hx711'].includes(component.id)&&<button onClick={()=>setAngle('balanca')}>Aproximar balança</button>}
     <details><summary>Detalhes técnicos</summary><dl>
      <dt>Como funciona</dt><dd>{component.how}</dd><dt>Material</dt><dd>{component.material}</dd>
      <dt>Localização</dt><dd>{component.location}</dd><dt>Conexões</dt><dd>{component.connections}</dd>
      <dt>Participação no ciclo</dt><dd>{component.role}</dd>
     </dl></details>
    </aside>}
    {toolsOpen&&<aside className="floating-panel resources" aria-label="Recursos do visualizador">
     <div className="panel-head"><h2>Recursos</h2><button className="quiet" aria-label="Fechar recursos" onClick={()=>setToolsOpen(false)}>×</button></div>
     <p>Arraste para girar. Use a roda para aproximar e o botão direito para deslocar. No toque, arraste ou faça o gesto de pinça.</p>
     <button disabled={demo.running||busy} onClick={()=>setScanning(true)}>Ler QR Code</button>
     <label>Código pessoal ECOPOINT
      <span className="manual"><input value={code} onChange={e=>setCode(e.target.value)} placeholder="ECO-…" onKeyDown={e=>{if(e.key==='Enter')manual();}}/><button disabled={demo.running||busy} onClick={()=>void manual()}>OK</button></span>
     </label>
     {identifying&&<p role="status">Identificando…</p>}
     {identityError&&<p className="error" role="alert">{identityError}</p>}
     {identity&&<div><p role="status">Usuário identificado: {identity.firstName}</p>
     <button disabled={demo.running||busy} onClick={()=>{setIdentity(null);setUser(null);setScreen('inicio');}}>Remover identificação</button></div>}
     <details><summary>Manutenção simulada</summary><div className="parts-list">
      <button disabled={demo.running||busy||trayOut} onClick={()=>select('porta')}>{doorOpen?'Fechar porta traseira':'Abrir porta traseira'}</button>
      <button disabled={demo.running||busy} onClick={()=>select('recipiente')}>{trayOut?'Recolocar recipiente':'Retirar recipiente'}</button>
      <button disabled={!trayOut||demo.running||!contents.length} onClick={()=>setContents([])}>Esvaziar recipiente ({contents.length}/6)</button>
      <button onClick={()=>{if(!fault&&(demo.running||busy))interrupt();setIntegration('');setFault(!fault);}}>{fault?'Resolver falha':'Simular falha'}</button>
     </div></details>
     <details><summary>Componentes</summary><div className="parts-list">
      {components.map(c=><button disabled={demo.running||busy} key={c.id} onClick={()=>{select(c.id);setToolsOpen(false);}}>{c.name}</button>)}
     </div></details>
    </aside>}
   </>}
  </main>
  {scanning&&<Scanner onClose={()=>setScanning(false)} onFound={value=>void manual(value)}/>}
 </div>;
}
