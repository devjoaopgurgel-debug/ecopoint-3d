export const steps=[
{title:'Preparação',detail:'Máquina pronta para receber material.',screen:'PRONTA'},
{title:'Objeto na entrada',detail:'Objeto virtual ilustrativo apresentado na entrada.',screen:'INSERIR'},
{title:'Inserção',detail:'Objeto atravessa o duto.',screen:'INSERINDO'},
{title:'Detecção',detail:'Sensor virtual detecta a passagem.',screen:'DETECTADO'},
{title:'Acomodação',detail:'Objeto se acomoda sobre a plataforma.',screen:'AGUARDE'},
{title:'Pesagem',detail:'Plataforma, célula de carga e HX711 simulam a pesagem.',screen:'PESANDO'},
{title:'Resultado',detail:'O servidor informa o peso demonstrativo e os pontos calculados.',screen:'RESULTADO'},
{title:'Abertura',detail:'Servo abre a comporta.',screen:'ABRINDO'},
{title:'Câmara',detail:'Objeto cai na câmara de compactação.',screen:'COLETANDO'},
{title:'Fechamento',detail:'Comporta retorna à posição de apoio.',screen:'FECHANDO'},
{title:'Compactação',detail:'Prensa horizontal atua conceitualmente.',screen:'COMPACTANDO'},
{title:'Retorno da prensa',detail:'Placa retorna e prepara a liberação.',screen:'RETORNANDO'},
{title:'Coleta',detail:'Fundo móvel libera o objeto para o recipiente.',screen:'COLETANDO'},
{title:'Concluído',detail:'Pontos demonstrativos. Retorno automático ao início.',screen:'CONCLUÍDO'}
] as const;
export type DemoState={elapsed?:number;step:number;running:boolean;paused:boolean};
export const initialDemo:DemoState={step:-1,running:false,paused:false};
export function nextDemo(s:DemoState):DemoState{return s.step>=steps.length-1?{...s,running:false,paused:false}:{elapsed:0,step:s.step+1,running:true,paused:false}}

