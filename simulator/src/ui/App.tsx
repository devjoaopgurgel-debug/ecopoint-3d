import {advance,begin,canRecord,freeze,initialDemo,makePlan,steps,tick} from '../simulation/engine';
import {available,bins,emptyCapacity,emptyCompartment,evaluateSample,faults,interlock,materials,occupancy,sampleFor,scenarios,storeItem,
 type Capacity,type Fault,type Material,type Scenario} from '../simulation/engineering';
import {abandonRecord,finishRecord,identifyAccount,startRecord,type Identity} from './demoBridge';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import type {View,Screen} from '../machine/Scene';
import {components,byId,type ComponentId} from '../data/components';

const Scene=lazy(()=>import('../machine/Scene'));
const Scanner=lazy(()=>import('../qr/Scanner'));
const views:{id:View;label:string}[]=[
 {id:'frente',label:'Frente'},{id:'traseira',label:'Traseira'},{id:'esquerda',label:'Lateral esquerda'},
 {id:'direita',label:'Lateral direita'},{id:'superior',label:'Superior'},{id:'inferior',label:'Inferior'},{id:'geral',label:'Visão geral'},
];
const focus:Partial<Record<ComponentId,{view:View;label:string}>>={
 plataforma:{view:'balanca',label:'Aproximar balança'},celula:{view:'balanca',label:'Aproximar balança'},hx711:{view:'eletronica',label:'Aproximar eletrônica'},
 esp32:{view:'eletronica',label:'Aproximar eletrônica'},alimentacao:{view:'eletronica',label:'Aproximar eletrônica'},
 sensor:{view:'balanca',label:'Aproximar sensores'},optico:{view:'balanca',label:'Aproximar sensores'},indutivo:{view:'balanca',label:'Aproximar sensores'},
 rejeicao:{view:'balanca',label:'Aproximar devolução'},prensa:{view:'prensa',label:'Aproximar prensa'},
 seletor:{view:'coleta',label:'Aproximar direcionador'},recipiente:{view:'coleta',label:'Aproximar compartimentos'},
 nivel:{view:'coleta',label:'Aproximar sensores de nível'},
};
function CapacityStatus({capacity}:{capacity:Capacity}){
 return <ul className="capacity-list">{materials.map(material=>{
  const percent=Math.round(100*occupancy(capacity,material));
  const content=capacity[material],bin=bins[material];
  return <li key={material}>
   <strong><span className="bin-dot" style={{background:bin.color}} aria-hidden="true"/>{bin.label}</strong>
   <meter min={0} max={100} value={percent} high={75} aria-label={'Ocupação simulada de '+bin.label}/>
   <small>{percent}% · {content.count} {content.count===1?'item':'itens'} · {content.grams} g simulados</small>
   <span>{percent===100?'Cheio · esvaziar':percent>=75?'Quase cheio':'Disponível'}</span>
  </li>;
 })}</ul>;
}

export default function App(){
 const [material,setMaterial]=useState<Material>('Plástico');
 const [scenario,setScenario]=useState<Scenario>('standard'),[teaching,setTeaching]=useState(false);
 const [view,setView]=useState<View>('geral'),[reset,setReset]=useState(0),[inspection,setInspection]=useState(0);
 const [interior,setInterior]=useState(false),[exploded,setExploded]=useState(false),[wires,setWires]=useState(false);
 const [showPath,setShowPath]=useState(false);
 const [selected,setSelected]=useState<ComponentId|null>(null);
 const [screen,setScreen]=useState<Screen>('inicio'),[scanning,setScanning]=useState(false),[code,setCode]=useState('');
 const [identity,setIdentity]=useState<Identity|null>(null),[identifying,setIdentifying]=useState(false),[identityError,setIdentityError]=useState('');
 const [demo,setDemo]=useState(initialDemo),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false),[showDemo,setShowDemo]=useState(false),[clean,setClean]=useState(false);
 const [presentation,setPresentation]=useState(false),[economy,setEconomy]=useState(()=>window.matchMedia('(max-width: 650px)').matches);
 const [door,setDoor]=useState(false),[drawer,setDrawer]=useState<Material|null>(null),[maintenance,setMaintenance]=useState<Material>('Plástico');
 const [fault,setFault]=useState<Fault|null>(null),[faultChoice,setFaultChoice]=useState<Fault>('jam');
 const [capacity,setCapacity]=useState(emptyCapacity);
 const startGuard=useRef(false),stopped=useRef(false),committed=useRef(false),completing=useRef(false);
 const identityAttempt=useRef(0),sequence=useRef(0);
 const cancellation=useRef<Promise<void>>(Promise.resolve());
 const viewMenu=useRef<HTMLDetailsElement>(null),materialSelect=useRef<HTMLSelectElement>(null);
 const block=interlock({fault,door,drawer,exploded})||(demo.stopped?'Restabeleça o ciclo após a parada.':'');
 const headroom=available(capacity,material);
 const component=selected?byId[selected]:null;
 const stage=demo.phase==='idle'?null:steps[demo.phase];
 const activeMaterial=demo.plan?.material??material;
 const user=identity?.firstName??null;

 function setAngle(angle:View){
  setView(angle);setReset(value=>value+1);
  if(viewMenu.current)viewMenu.current.open=false;
 }
 function stop(message:string,hold=false){
  sequence.current++;stopped.current=true;startGuard.current=false;setBusy(false);
  if(!completing.current){
   const pending=abandonRecord().catch(()=>{});
   cancellation.current=Promise.all([cancellation.current,pending]).then(()=>{});
  }
  setDemo(current=>hold?freeze(current):initialDemo);
  setStatus(message);
  if(!hold)setScreen('inicio');
 }
 function safety(event:Fault){
  stop(faults[event]+' · movimento interrompido.',true);
  setFault(event);
 }
 function toggleDoor(){
  if(drawer)return;
  if(!door){
   if(demo.running||busy)stop('Porta aberta · movimento interrompido.',true);
   setDoor(true);setInterior(true);
  }else setDoor(false);
 }
 function moveDrawer(){
  if(demo.running||busy)return;
  if(drawer){setDrawer(null);return;}
  setDoor(true);setDrawer(maintenance);setInterior(true);setAngle('traseira');
 }
 function recover(){
  setFault(null);setDemo(initialDemo);setScreen('inicio');setStatus('Simulação restabelecida. Inicie um novo ciclo.');
 }
 function restore(){
  stop('');identityAttempt.current++;setIdentifying(false);setIdentity(null);setCode('');setIdentityError('');
  setMaterial('Plástico');setScenario('standard');setTeaching(false);
  setDoor(false);setDrawer(null);setFault(null);setInterior(false);setExploded(false);setWires(false);setShowPath(false);
  setSelected(null);setAngle('geral');setToolsOpen(false);setShowDemo(false);setScanning(false);
 }
 function select(id:ComponentId){
  if(busy)return;
  if(id==='porta'&&!demo.running){toggleDoor();}
  setSelected(id);setInspection(value=>value+1);
  if(['esp32','celula','hx711','plataforma','alimentacao'].includes(id))setWires(true);
  if(!['carcaca','display','entrada','leds'].includes(id))setInterior(true);
 }
 async function manual(value=code){
  if(demo.running||busy||identifying)return;
  const attempt=++identityAttempt.current;
  setScreen('identificacao');setIdentifying(true);
  setIdentity(null);setScanning(false);setToolsOpen(true);setIdentityError('');
  try{
   const account=await identifyAccount(value);
   if(attempt!==identityAttempt.current)return;
   setIdentity(account);setCode('');setScreen('selecao');
  }catch(error){if(attempt===identityAttempt.current)setIdentityError(error instanceof Error?error.message:'Código não reconhecido.');}
  finally{if(attempt===identityAttempt.current)setIdentifying(false);}
 }
 async function startDemo(){
  if(demo.running||startGuard.current||identifying||completing.current)return;
  if(block){setStatus(block);return;}
  if(!headroom){setStatus('Compartimento de '+bins[material].label+' cheio. Escolha outro material.');return;}
  if(identity&&!teaching&&!(Date.parse(identity.expiresAt)>Date.now())){
   setIdentity(null);setStatus('Identificação expirada. Leia o QR novamente.');return;
  }
  const sample=sampleFor(material,scenario);
  const decision=evaluateSample(material,sample);
  const plan=makePlan(material,sample,decision,capacity[material].count,teaching);
  const current=++sequence.current;
  startGuard.current=true;stopped.current=false;setBusy(true);setStatus('');
  try{
   if(decision.accepted&&!teaching){
    await cancellation.current;
    if(current!==sequence.current)return;
    const result=await startRecord(material,identity);
    if(!result||current!==sequence.current)return;
   }
   if(current!==sequence.current)return;
   committed.current=false;
   setShowDemo(false);setSelected(null);setToolsOpen(false);setInterior(true);
   setScreen('deposito');setDemo(begin(plan));
  }catch(error){
   if(current===sequence.current)setStatus(error instanceof Error?error.message:'Não foi possível preparar o registro.');
  }finally{
   if(current===sequence.current){startGuard.current=false;setBusy(false);}
  }
 }
 useEffect(()=>{
  const timer=window.setInterval(()=>setDemo(state=>tick(state,.05)),50);
  return ()=>clearInterval(timer);
 },[]);
 useEffect(()=>{
  const plan=demo.plan;
  if(demo.phase==='idle'){setScreen('inicio');return;}
  if(demo.stopped||stopped.current||!plan)return;
  switch(demo.phase){
   case 'tare':case 'weigh':setScreen('pesagem');break;
   case 'validate':setScreen(plan.decision.accepted?'resultado':'rejeicao');break;
   case 'compact':case 'retract':setScreen('compactacao');break;
   case 'dispatch':case 'route':case 'drop':setScreen('coleta');break;
   case 'returnLift':case 'returnSlide':case 'rejected':setScreen('rejeicao');break;
   case 'stored':setScreen('final');break;
   default:setScreen('deposito');
  }
  if(demo.phase==='rejected'&&!plan.decision.accepted)setStatus(plan.decision.reason+' Objeto devolvido, sem pontuação.');
  if(demo.phase!=='stored'||committed.current||!plan.decision.accepted)return;
  committed.current=true;
  setCapacity(previous=>storeItem(previous,plan.material,plan.sample.grams));
  if(canRecord(demo)){
   completing.current=true;setSaving(true);
   void finishRecord(setStatus).finally(()=>{completing.current=false;setSaving(false);});
  }else setStatus('Demonstração didática concluída, sem registro ou pontuação.');
 },[demo.phase,demo.plan,demo.stopped]);
 useEffect(()=>{
  const sync=()=>setPresentation(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',sync);
  return ()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 useEffect(()=>{if(showDemo)materialSelect.current?.focus();},[showDemo]);
 async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{setClean(value=>!value);}
 }

 const sample=demo.plan?.sample;
 const progress=demo.phase==='weigh'?Math.min(1,demo.elapsed/steps.weigh.seconds):0;
 const weighValue=demo.phase==='tare'?0:demo.phase==='weigh'&&sample
  ?Math.round(sample.grams+Math.sin(progress*26)*7*(1-progress))
  :sample?.fits&&['validate','select','open','transfer','close','compact','retract','dispatch','route','drop','stored'].includes(demo.phase)?sample.grams:null;
 const decision=demo.plan?.decision;
 const reason=decision?.accepted===false&&['validate','returnLift','returnSlide','rejected'].includes(demo.phase)?decision.reason:'';
 const focusView=component?focus[component.id]:undefined;
 const inactive=demo.running||busy||saving;
 const canStart=!inactive&&!identifying&&!block&&headroom;

 return <div className="app" onKeyDown={event=>{
  if(event.key==='Escape'){setShowDemo(false);setToolsOpen(false);if(viewMenu.current)viewMenu.current.open=false;}
 }}>
  <header className="topbar">
   <div className="brand"><picture className="brand-lockup">
    <source media="(max-width: 370px)" srcSet="/assets/ecopoint-favicon.png"/>
    <img src="/assets/ecopoint-dark.png" alt="ECOPOINT" width={640} height={134}/>
   </picture><span>Visualizador 3D</span></div>
   <div className="header-actions">
    <button className="quiet" aria-pressed={clean} disabled={demo.running&&!clean} onClick={()=>{setClean(!clean);setToolsOpen(false);setShowDemo(false);}}>{clean?'Mostrar controles':'Ocultar controles'}</button>
    <button className="quiet" onClick={fullscreen}>{presentation?'Sair da tela cheia':'Tela cheia'}</button>
   </div>
  </header>
  <main className="stage" aria-label="Modelo tridimensional interativo">
   <Suspense fallback={<div className="loading" role="status">Carregando modelo 3D…</div>}>
    <Scene material={material} setMaterial={setMaterial} reset={reset} inspection={inspection}
     onManual={()=>{setToolsOpen(true);setClean(false);}} view={view} interior={interior} exploded={exploded}
     wires={wires} selected={selected} onSelect={select} screen={screen} setScreen={setScreen} user={user}
     onScan={()=>setScanning(true)} onDemo={()=>setShowDemo(true)} demo={demo} reading={weighValue} doorOpen={door} drawer={drawer}
     capacity={capacity} blocked={block} economy={economy} showPath={showPath}/>
   </Suspense>
   {!clean&&<>
    <div className="controls">
     {!demo.running&&(block||status||saving)&&<p className="cycle-hud" role="status">{saving?'Confirmando registro demonstrativo…':block||status}</p>}
     {demo.running&&stage&&<section className="cycle-hud" aria-label="Demonstração em andamento">
      <div>
       <strong role="status">{bins[activeMaterial].label} · {demo.paused?'Pausado':stage.title}</strong>
       <small>{reason||stage.detail}</small>
       {weighValue!==null&&<small className="readout">{weighValue} g simulados</small>}
       {(status||saving)&&<small role="status">{status||'Confirmando registro demonstrativo…'}</small>}
      </div>
      <button onClick={()=>setDemo(state=>({...state,paused:!state.paused}))}>{demo.paused?'Continuar':'Pausar'}</button>
      {demo.plan?.teaching&&<button disabled={demo.phase==='stored'||demo.phase==='rejected'} onClick={()=>setDemo(state=>({...advance(state),paused:true}))}>Próxima etapa</button>}
      <button disabled={demo.phase==='stored'} onClick={()=>stop('Ciclo cancelado, sem pontuação.')}>Cancelar ciclo</button>
      <button className="emergency" onClick={()=>safety('emergency')}>Parada de emergência</button>
     </section>}
     {showDemo&&<section className="demo-pop" aria-label="Preparar demonstração">
      <label>Material<select ref={materialSelect} aria-label="Material da demonstração" value={material} onChange={e=>setMaterial(e.target.value as Material)}>
       {materials.map(m=><option key={m} value={m}>{m==='Plástico'?'Garrafa PET':m==='Metal'?'Lata de metal':'Papel seco'}</option>)}
      </select></label>
      <label>Amostra<select aria-label="Amostra virtual" value={scenario} onChange={e=>setScenario(e.target.value as Scenario)}>
       {Object.entries(scenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="checkbox"><input type="checkbox" checked={teaching} onChange={e=>setTeaching(e.target.checked)}/> Modo didático sem registro</label>
      {!headroom&&<small className="error" role="status">Compartimento de {bins[material].label} cheio.</small>}
      <button className="primary" disabled={!canStart} onClick={startDemo}>{busy?'Preparando…':'Iniciar ciclo'}</button>
      <button className="quiet" aria-label="Fechar demonstração" onClick={()=>setShowDemo(false)}>×</button>
     </section>}
     <nav className="stage-toolbar" aria-label="Controles do visualizador">
      <button onClick={()=>setAngle('geral')}>Visualizar</button>
      <button aria-pressed={interior&&!exploded} onClick={()=>{setInterior(!interior||exploded);setExploded(false);}}>{interior&&!exploded?'Ver exterior':'Ver interior'}</button>
      <button aria-pressed={exploded} disabled={inactive} onClick={()=>{setExploded(!exploded);setInterior(true);}}>{exploded?'Remontar':'Vista explodida'}</button>
      <button className="primary" aria-expanded={showDemo} disabled={inactive} onClick={()=>{setShowDemo(!showDemo);setToolsOpen(false);}}>Demonstrar</button>
      <button onClick={restore}>Restaurar</button>
      <details ref={viewMenu}><summary>Vistas</summary><div className="view-menu">
       {views.map(v=><button key={v.id} onClick={()=>setAngle(v.id)}>{v.label}</button>)}
      </div></details>
      <button aria-expanded={toolsOpen} onClick={()=>{setToolsOpen(!toolsOpen);setShowDemo(false);}}>Recursos</button>
     </nav>
    </div>
    {component&&!toolsOpen&&<aside className="floating-panel component-info" aria-label="Ficha do componente">
     <div className="panel-head"><h2>{component.name}</h2><button className="quiet" aria-label="Fechar ficha" onClick={()=>setSelected(null)}>×</button></div>
     <p>{component.function}</p>
     {focusView&&<button onClick={()=>setAngle(focusView.view)}>{focusView.label}</button>}
     <details><summary>Detalhes técnicos</summary><dl>
      <dt>Como funciona</dt><dd>{component.how}</dd><dt>Material</dt><dd>{component.material}</dd>
      <dt>Localização</dt><dd>{component.location}</dd><dt>Conexões</dt><dd>{component.connections}</dd>
      <dt>Participação no ciclo</dt><dd>{component.role}</dd>
     </dl></details>
     {component.id==='recipiente'&&<CapacityStatus capacity={capacity}/>}
    </aside>}
    {toolsOpen&&<aside className="floating-panel resources" aria-label="Recursos do visualizador">
     <div className="panel-head"><h2>Recursos</h2><button className="quiet" aria-label="Fechar recursos" onClick={()=>setToolsOpen(false)}>×</button></div>
     <button disabled={inactive||identifying} onClick={()=>setScanning(true)}>Ler QR Code</button>
     <label>Código pessoal ECOPOINT
      <span className="manual"><input value={code} maxLength={48} autoComplete="off" onChange={e=>setCode(e.target.value)} placeholder="ECO-…" onKeyDown={e=>{if(e.key==='Enter')void manual();}}/>
       <button disabled={inactive||identifying} onClick={()=>void manual()}>OK</button></span>
     </label>
     {identifying&&<p role="status">Identificando…</p>}
     {identityError&&<p className="error" role="alert">{identityError}</p>}
     {identity&&<div><p role="status">Usuário identificado: {identity.firstName}</p>
      <button disabled={inactive} onClick={()=>{setIdentity(null);setScreen('inicio');}}>Remover identificação</button></div>}
     <details><summary>Capacidade simulada</summary><CapacityStatus capacity={capacity}/>
      <button onClick={()=>{setInterior(true);setAngle('coleta');setToolsOpen(false);}}>Ver compartimentos</button>
     </details>
     <details><summary>Manutenção simulada</summary><div className="parts-list">
      <button disabled={Boolean(drawer)} onClick={toggleDoor}>{door?'Fechar porta traseira':'Abrir porta traseira'}</button>
      <label>Recipiente<select aria-label="Recipiente em manutenção" disabled={Boolean(drawer)||inactive} value={maintenance} onChange={e=>setMaintenance(e.target.value as Material)}>
       {materials.map(m=><option key={m} value={m}>{bins[m].label}</option>)}
      </select></label>
      <button disabled={inactive} onClick={moveDrawer}>{drawer?'Recolocar recipiente':'Retirar recipiente'}</button>
      <button disabled={!drawer||!capacity[drawer].count} onClick={()=>{if(drawer)setCapacity(previous=>({...previous,[drawer]:emptyCompartment()}));}}>Esvaziar recipiente</button>
      <label>Falha<select aria-label="Tipo de falha" value={faultChoice} onChange={e=>setFaultChoice(e.target.value as Fault)}>
       {Object.entries(faults).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <button onClick={()=>fault?recover():safety(faultChoice)}>{fault?'Resolver falha':'Simular falha'}</button>
      {demo.stopped&&!fault&&<button onClick={recover}>Restabelecer ciclo</button>}
     </div></details>
     <details><summary>Componentes</summary><div className="parts-list">
      {components.map(c=><button key={c.id} onClick={()=>{select(c.id);setToolsOpen(false);}}>{c.name}</button>)}
     </div></details>
     <label className="checkbox"><input type="checkbox" checked={showPath} onChange={e=>{
      setShowPath(e.target.checked);
      if(e.target.checked){setInterior(true);setExploded(false);}
     }}/> Traçar percurso do material</label>
     <label className="checkbox"><input type="checkbox" checked={economy} onChange={e=>setEconomy(e.target.checked)}/> Modo gráfico leve</label>
    </aside>}
   </>}
  </main>
  {scanning&&<Suspense fallback={<div className="modal-backdrop"><div className="scanner" role="status">Carregando leitor de QR…</div></div>}>
   <Scanner onClose={()=>setScanning(false)} onFound={value=>void manual(value)}/>
  </Suspense>}
 </div>;
}
