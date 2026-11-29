import {tour,type TourPosition} from './tour';
import type {DisplayNotice} from '../machine/screen-content';
import {advance,begin,canRecord,freeze,initialDemo,makePlan,steps,tick} from '../simulation/engine';
import {available,bins,emptyCapacity,emptyCompartment,evaluateSample,interlock,materials,occupancy,sampleFor,storeItem,
 type Capacity,type Material,type Scenario} from '../simulation/engineering';
import {finishRecord,identifyAccount,startRecord,checkPlatform,hasPending,recoverRecord,DemoError,type Identity,type Platform} from './demoBridge';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import type {View,Screen} from '../machine/Scene';
import {components,byId,type ComponentId} from '../data/components';

const Scene=lazy(()=>import('../machine/Scene'));
const Scanner=lazy(()=>import('../qr/Scanner'));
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
 const [guide,setGuide]=useState<TourPosition|null>(null);
 const guideEntry=useRef<HTMLButtonElement>(null),guideExit=useRef<HTMLButtonElement>(null);
 const guiding=guide!==null;
 function moveGuide(delta:number){
  setGuide(current=>{
   if(!current)return null;
   const step=current.step+delta;
   if(step<0||step>=tour.length)return current;
   return {step,take:current.take+1,started:performance.now()};
  });
 }
 function leaveGuide(){
  setGuide(null);
  requestAnimationFrame(()=>guideEntry.current?.focus());
 }
 useEffect(()=>{
  if(!guiding)return;
  guideExit.current?.focus();
  const key=(event:KeyboardEvent)=>{
   if(event.ctrlKey||event.altKey||event.metaKey)return;
   if(!['ArrowRight','ArrowLeft',' ','Escape'].includes(event.key))return;
   event.preventDefault();if(event.repeat)return;
   if(event.key==='Escape')leaveGuide();
   else moveGuide(event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0);
  };
  window.addEventListener('keydown',key);
  return ()=>window.removeEventListener('keydown',key);
 },[guiding]);
 const [material,setMaterial]=useState<Material>('Plástico');
 const [scenario,setScenario]=useState<Scenario>('standard'),[teaching,setTeaching]=useState(false);
 const [view,setView]=useState<View>('geral'),[reset,setReset]=useState(0),[inspection,setInspection]=useState(0);
 const [interior,setInterior]=useState(false),[wires,setWires]=useState(false);
 const [showPath,setShowPath]=useState(false);
 const [selected,setSelected]=useState<ComponentId|null>(null);
 const [screen,setScreen]=useState<Screen>('inicio'),[scanning,setScanning]=useState(false),[code,setCode]=useState('');
 const [identity,setIdentity]=useState<Identity|null>(null),[identifying,setIdentifying]=useState(false),[identityError,setIdentityError]=useState('');
 const [platform,setPlatform]=useState<Platform|'checking'|'down'>('checking');
 const [pending,setPending]=useState(hasPending);
 const [expired,setExpired]=useState(false);
 const [registered,setRegistered]=useState(false);
 const [notice,setNotice]=useState<DisplayNotice|null>(null);
 const [demo,setDemo]=useState(initialDemo),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false),[showDemo,setShowDemo]=useState(false),[clean,setClean]=useState(false);
 const [presentation,setPresentation]=useState(false),[economy,setEconomy]=useState(()=>window.matchMedia('(max-width: 650px)').matches);
 const [door,setDoor]=useState(false),[drawer,setDrawer]=useState<Material|null>(null),[maintenance,setMaintenance]=useState<Material>('Plástico');
 const [capacity,setCapacity]=useState(emptyCapacity);
 const startGuard=useRef(false),stopped=useRef(false),committed=useRef(false),completing=useRef(false);
 const identityAttempt=useRef(0),sequence=useRef(0);
 const healthAttempt=useRef(0);
 const materialSelect=useRef<HTMLSelectElement>(null);
 const block=interlock({fault:null,door,drawer,exploded:false})||(demo.stopped?'Restabeleça o ciclo após a parada.':'');
 const headroom=available(capacity,material);
 const component=selected?byId[selected]:null;
 const stage=demo.phase==='idle'?null:steps[demo.phase];
 const activeMaterial=demo.plan?.material??material;
 const user=identity?.firstName??null;

 async function health(){
  const attempt=++healthAttempt.current;
  setPlatform('checking');
  try{const mode=await checkPlatform();if(attempt===healthAttempt.current)setPlatform(mode);}
  catch{if(attempt===healthAttempt.current)setPlatform('down');}
 }
 function reportError(error:unknown){
  if(error instanceof DemoError&&error.status===403&&/identifica|expirada|revogada/i.test(error.message)){
   setIdentity(null);setNotice({kind:'expired'});setRegistered(false);setExpired(true);
  }
  setStatus(error instanceof Error?error.message:'Não foi possível confirmar com a plataforma.');
 }
 async function settle(finish=false){
  if(completing.current)return;
  const attempt=sequence.current;
  completing.current=true;setSaving(true);
  try{
   const receipt=await (finish?finishRecord():recoverRecord());
   if(receipt&&sequence.current===attempt){
    setStatus(receipt.message);setRegistered(receipt.state==='completed');
    if(receipt.state==='completed'){
     setNotice({kind:'complete',points:receipt.points,balance:receipt.balance,firstName:receipt.firstName});
     if(receipt.balance!==undefined)setIdentity(old=>old?{...old,balance:receipt.balance!}:null);
    }else setNotice({kind:'cancel'});
   }
  }
  catch(error){if(sequence.current===attempt){setNotice({kind:'pending'});reportError(error);}}
  finally{setPending(hasPending());completing.current=false;setSaving(false);}
 }
 useEffect(()=>{void health();if(hasPending())void settle();},[]);
 useEffect(()=>{
  if(!identity)return;
  const timer=window.setTimeout(()=>{setIdentity(null);setNotice({kind:'expired'});setRegistered(false);setExpired(true);},Math.max(0,Date.parse(identity.expiresAt)-Date.now()));
  return ()=>clearTimeout(timer);
 },[identity]);
 useEffect(()=>{
  if(notice?.kind!=='complete')return;
  const timer=window.setTimeout(()=>{
   identityAttempt.current++;setIdentity(null);setNotice(null);setRegistered(false);setCode('');setIdentityError('');setStatus('');
   setDemo(initialDemo);setScreen('inicio');setToolsOpen(false);setShowDemo(false);setScanning(false);setInterior(false);
  },15000);
  return ()=>clearTimeout(timer);
 },[notice]);
 function identifyPanel(){
  if(completing.current||startGuard.current||demo.running)return;
  if(notice){setNotice(null);setIdentity(null);setRegistered(false);setDemo(initialDemo);setStatus('');setCode('');}
  setTeaching(false);setClean(false);setShowDemo(false);setToolsOpen(true);
 }
 function setAngle(angle:View){
  setView(angle);setReset(value=>value+1);

 }
 function stop(message:string,hold=false){
  sequence.current++;setNotice(message?{kind:'cancel'}:null);setRegistered(false);stopped.current=true;startGuard.current=false;setBusy(false);
  if(!completing.current&&hasPending())void settle();
  setDemo(current=>hold?freeze(current):initialDemo);
  setStatus(message);
  if(!hold)setScreen('inicio');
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
  setDemo(initialDemo);setScreen('inicio');setStatus('Simulação restabelecida. Inicie um novo ciclo.');
 }
 function restore(){
  stop('');sequence.current++;identityAttempt.current++;manualInFlight.current=false;setIdentifying(false);setIdentity(null);setCode('');setIdentityError('');
  setMaterial('Plástico');setScenario('standard');setTeaching(false);setExpired(false);
  setDoor(false);setDrawer(null);setInterior(false);setWires(false);setShowPath(false);
  setSelected(null);setAngle('geral');setToolsOpen(false);setShowDemo(false);setScanning(false);
 }
 function select(id:ComponentId){
  if(busy)return;
  if(id==='porta'&&!demo.running){toggleDoor();}
  setSelected(id);setInspection(value=>value+1);
  if(['esp32','celula','hx711','plataforma','alimentacao'].includes(id))setWires(true);
  if(!['carcaca','display','entrada','leds'].includes(id))setInterior(true);
 }
 const manualInFlight=useRef(false);
 async function manual(value=code){
  if(demo.running||busy||saving||pending||manualInFlight.current)return;
  const attempt=++identityAttempt.current;
  setDemo(initialDemo);setNotice(null);setScreen('identificacao');setIdentifying(true);
  setTeaching(false);setExpired(false);setRegistered(false);setIdentity(null);setScanning(false);setToolsOpen(true);setIdentityError('');
  if(!/^ECO-[A-F0-9]{32}$/i.test(value.trim())){
   setIdentifying(false);
   setIdentityError(value.trim()?'Confira o código completo em Meu QR no site.':'Cole o código pessoal que aparece em Meu QR no site.');
   return;
  }
  manualInFlight.current=true;
  try{
   const account=await identifyAccount(value);
   if(attempt!==identityAttempt.current)return;
   setIdentity(account);setStatus('');setCode('');setScreen('selecao');if(platform==='down')void health();
  }catch(error){if(attempt===identityAttempt.current)setIdentityError(error instanceof Error?error.message:'Código não reconhecido.');}
  finally{if(attempt===identityAttempt.current){manualInFlight.current=false;setIdentifying(false);}}
 }
 async function startDemo(){
  if(demo.running||startGuard.current||identifying||completing.current)return;
  if(pending||(!teaching&&(!identity||platform!=='online')))return;
  if(block){setStatus(block);return;}
  if(!headroom){setStatus('Compartimento de '+bins[material].label+' cheio. Escolha outro material.');return;}
  if(identity&&!teaching&&!(Date.parse(identity.expiresAt)>Date.now())){
   setIdentity(null);setStatus('Identificação expirada. Leia o QR novamente.');return;
  }
  const sample=sampleFor(material,scenario);
  const decision=evaluateSample(material,sample);
  const plan=makePlan(material,sample,decision,capacity[material].count,teaching);
  const current=++sequence.current;
  startGuard.current=true;setNotice(null);setRegistered(false);stopped.current=false;setBusy(true);setStatus('');
  try{
   if(decision.accepted&&!teaching){
    if(!identity)return;
    await startRecord(material,identity);
    if(current!==sequence.current)return;
   }
   if(current!==sequence.current)return;
   committed.current=false;
   setShowDemo(false);setSelected(null);setToolsOpen(false);setInterior(true);
   setScreen('deposito');setDemo(begin(plan));
  }catch(error){
   if(current===sequence.current){reportError(error);setPending(hasPending());}
  }finally{
   if(current===sequence.current){startGuard.current=false;setBusy(false);}
  }
 }
 useEffect(()=>{
  if(!demo.running||demo.paused)return;
  let last=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),delta=Math.min(.15,(now-last)/1000);last=now;
   setDemo(state=>tick(state,delta));
  },50);
  return ()=>clearInterval(timer);
 },[demo.running,demo.paused]);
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
  if(demo.phase==='rejected'&&!plan.decision.accepted){setNotice({kind:'reject'});setStatus(plan.decision.reason+' Objeto devolvido, sem pontuação.');}
  if(demo.phase!=='stored'||committed.current||!plan.decision.accepted)return;
  committed.current=true;
  setCapacity(previous=>storeItem(previous,plan.material,plan.sample.grams));
  if(canRecord(demo)){
   void settle(true);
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
 const linked=platform==='online';
 const canStart=!inactive&&!pending&&!identifying&&!block&&headroom&&(teaching||(linked&&Boolean(identity)));
 const mode=platform==='online'?'Integrado online':'Integrado à plataforma';
 const connection=teaching?'Modo didático · sem registro':platform==='checking'?'Verificando conexão…':platform==='down'?'Integração indisponível':
  saving?'Confirmando operação…':pending?'Registro a conferir':expired?'Sessão expirada':registered?'Operação registrada':busy||demo.running?'Operação em andamento':
  identity?mode+' · conta identificada':mode+' · aguardando identificação';

 return <div className="app" onKeyDown={event=>{
  if(!guide&&event.key==='Escape'){setShowDemo(false);setToolsOpen(false);}
 }}>
  <header className="topbar">
   <div className="brand"><picture className="brand-lockup">
    <source media="(max-width: 370px)" srcSet="/assets/ecopoint-favicon.png"/>
    <img src="/assets/ecopoint-dark.png" alt="ECOPOINT" width={640} height={134}/>
   </picture><span>Visualizador 3D</span></div>
   {!guide&&<div className="header-actions">
    <button ref={guideEntry} className="tour-entry" disabled={inactive||pending||identifying||scanning} onClick={()=>setGuide({step:0,take:0,started:performance.now()})}>Modo apresentação</button>
    <button className="quiet" aria-pressed={clean} disabled={demo.running&&!clean} onClick={()=>{setClean(!clean);setToolsOpen(false);setShowDemo(false);}}>{clean?'Mostrar controles':'Ocultar controles'}</button>
    <button className="quiet" onClick={fullscreen}>{presentation?'Sair da tela cheia':'Tela cheia'}</button>
   </div>}
  </header>
  <main className="stage" aria-label="Modelo tridimensional interativo">
   <Suspense fallback={<div className="loading" role="status">Carregando modelo 3D…</div>}>
    <Scene guide={guide} material={material} setMaterial={setMaterial} reset={reset} inspection={inspection}
     onManual={identifyPanel} view={view} interior={interior} exploded={false}
     wires={wires} selected={selected} onSelect={select} screen={screen} setScreen={setScreen} user={user} balance={identity?.balance??null} notice={notice} saving={saving} pending={pending} teaching={teaching}
     onScan={()=>{identifyPanel();setScanning(true);}} onDemo={()=>{setClean(false);setShowDemo(true);}} demo={demo} reading={weighValue} doorOpen={door} drawer={drawer}
     capacity={capacity} blocked={block} economy={economy} showPath={showPath}/>
   </Suspense>
   {!guide&&!clean&&<>
    <div className="connection" aria-live="polite"><span>{connection}</span>
     {!teaching&&platform==='down'&&<button onClick={()=>void health()}>Verificar conexão</button>}
     {registered&&!teaching&&!pending&&!saving&&<>
      <a href="/api/demo/history" target="_blank" rel="noopener noreferrer">Ver registro no site</a>
      {platform==='online'&&<small>Consulte seus pontos no painel do site.</small>}
     </>}
     {pending&&!saving&&<button onClick={()=>void settle()}>Conferir ciclo anterior</button>}
    </div>
    <div className="controls">
     {!demo.running&&(block||status||saving)&&<p className="cycle-hud" role="status">{saving?'Confirmando registro…':block||status}</p>}
     {demo.running&&stage&&<section className="cycle-hud" aria-label="Demonstração em andamento">
      <div>
       <strong role="status">{bins[activeMaterial].label} · {demo.paused?'Pausado':stage.title}</strong>
       <small>{reason||stage.detail}</small>
       {weighValue!==null&&<small className="readout">{weighValue} g simulados</small>}
       {(status||saving)&&<small role="status">{status||'Confirmando registro…'}</small>}
      </div>
      <button onClick={()=>setDemo(state=>({...state,paused:!state.paused}))}>{demo.paused?'Continuar':'Pausar'}</button>
      {demo.plan?.teaching&&<button disabled={demo.phase==='stored'||demo.phase==='rejected'} onClick={()=>setDemo(state=>({...advance(state),paused:true}))}>Próxima etapa</button>}
      <button disabled={demo.phase==='stored'} onClick={()=>stop('Ciclo cancelado, sem pontuação.')}>Cancelar ciclo</button>
     </section>}
     {showDemo&&<section className="demo-pop" aria-label="Preparar demonstração">
      <label>Modo<select aria-label="Modo da demonstração" disabled={inactive||pending||identifying} value={teaching?'teaching':'linked'} onChange={e=>{
       const local=e.target.value==='teaching';setTeaching(local);setRegistered(false);setStatus('');setExpired(false);
       if(local){setIdentity(null);setNotice(null);setDemo(initialDemo);setIdentityError('');setCode('');}else void health();
      }}><option value="linked">{mode}</option><option value="teaching">Didático · sem registro</option></select></label>
      {!teaching&&!identity&&<button disabled={inactive||pending} onClick={identifyPanel}>Identificar conta ECOPOINT</button>}
      <label>Material<select ref={materialSelect} disabled={inactive||identifying} aria-label="Material da demonstração" value={material} onChange={e=>setMaterial(e.target.value as Material)}>
       {materials.map(m=><option key={m} value={m}>{m==='Plástico'?'Garrafa PET':m==='Metal'?'Lata de metal':'Papel seco'}</option>)}
      </select></label>
      <label>Amostra<select disabled={inactive||identifying} aria-label="Amostra virtual" value={scenario} onChange={e=>setScenario(e.target.value as Scenario)}>
       <option value="standard">Material correto</option><option value="mismatch">Objeto diferente do selecionado</option>
      </select></label>

      {!headroom&&<small className="error" role="status">Compartimento de {bins[material].label} cheio.</small>}
      <button className="primary" disabled={!canStart} onClick={startDemo}>{busy?'Preparando…':'Demonstrar'}</button>
      <button className="quiet" aria-label="Fechar demonstração" onClick={()=>setShowDemo(false)}>×</button>
     </section>}
     <nav className="stage-toolbar" aria-label="Controles do visualizador">
      <button aria-pressed={interior} onClick={()=>{setInterior(!interior);}}>{interior?'Ver exterior':'Ver interior'}</button>
      <button className="primary" aria-expanded={showDemo} disabled={inactive} onClick={()=>{setShowDemo(!showDemo);setToolsOpen(false);}}>{showDemo?'Fechar preparação':'Demonstrar'}</button>
      <button onClick={restore}>Restaurar</button>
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
     <label>Código manual do site ECOPOINT
      <span className="manual"><input value={code} maxLength={96} autoComplete="off" onChange={e=>setCode(e.target.value)} placeholder="ECO-…" onKeyDown={e=>{if(e.key==='Enter')void manual();}}/>
       <button disabled={inactive||identifying} onClick={()=>void manual()}>OK</button></span>
     </label>
     {identifying&&<p role="status">Identificando…</p>}
     {identityError&&<p className="error" role="alert">{identityError}</p>}
     {identity&&<div><p role="status">Usuário identificado: {identity.firstName}</p>
      <button disabled={inactive} onClick={()=>{setIdentity(null);setNotice(null);setDemo(initialDemo);setCode('');setExpired(false);setRegistered(false);setStatus('');setScreen('inicio');}}>Remover identificação</button></div>}
     {identity&&<button className="primary" onClick={()=>{setToolsOpen(false);setShowDemo(true);}}>Escolher material</button>}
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
      {demo.stopped&&<button onClick={recover}>Restabelecer ciclo</button>}
     </div></details>
     <details><summary>Componentes</summary><div className="parts-list">
      {components.map(c=><button key={c.id} onClick={()=>{select(c.id);setToolsOpen(false);}}>{c.name}</button>)}
     </div></details>
     <label className="checkbox"><input type="checkbox" checked={showPath} onChange={e=>{
      setShowPath(e.target.checked);
      if(e.target.checked){setInterior(true);}
     }}/> Traçar percurso do material</label>
     <label className="checkbox"><input type="checkbox" checked={economy} onChange={e=>setEconomy(e.target.checked)}/> Modo gráfico leve</label>
    </aside>}
   </>}
  </main>
  {guide&&<section className="tour-bar" aria-label="Modo apresentação">
   <div className="tour-copy" aria-live="polite" aria-atomic="true"><small>Etapa {guide.step+1} de {tour.length}</small>
    <h2>{tour[guide.step].title}</h2><p>{tour[guide.step].description}</p></div>
   <nav aria-label="Controles da apresentação">
    <button disabled={guide.step===0} onClick={()=>moveGuide(-1)}>Anterior</button>
    <button className="primary" disabled={guide.step===tour.length-1} onClick={()=>moveGuide(1)}>Próximo</button>
    <button onClick={()=>moveGuide(0)}>Repetir etapa</button>
    <button ref={guideExit} onClick={leaveGuide}>Sair da apresentação</button>
   </nav>
  </section>}
  {scanning&&<Suspense fallback={<div className="modal-backdrop"><div className="scanner" role="status">Carregando leitor de QR…</div></div>}>
   <Scanner onClose={()=>setScanning(false)} onFound={value=>void manual(value)}/>
  </Suspense>}
 </div>;
}
