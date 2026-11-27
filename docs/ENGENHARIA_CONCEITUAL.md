# ECOPOINT 2.0 · Engenharia conceitual

O modelo representa uma máquina de recebimento unitário de garrafas PET vazias, latas de bebida vazias e papel seco dobrado. As dimensões no código são unidades da cena. Massa, capacidade, leitura de sensores e movimentos são demonstrativos. A webcam do navegador lê um QR verdadeiro gerado pelo software. A classificação dos resíduos usa amostras e sinais definidos no simulador.

## Percurso e condições de operação

```mermaid
flowchart TD
 A[Disponível: conta por QR ou demonstração] --> B[Material escolhido e capacidade conferida]
 B --> C[Tara com plataforma vazia]
 C --> D[Entrada abre para uma unidade]
 D --> E[Presença e inspeção, fecha entrada]
 E --> F[Acomodação e pesagem]
 F --> G{Forma, massa, metal e compatibilidade}
 G -->|Incompatível ou incerto| H[Berço eleva e devolve pela frente]
 G -->|Compatível| I[Seletor confirma posição e libera a comporta]
 I -->|PET ou lata| J[Câmara fechada, avanço e retorno da placa]
 I -->|Papel| K[Desvio traseiro sem prensagem]
 J --> L[Abre saída inferior e libera para a calha frontal]
 L --> M[PET vermelho ou metal amarelo]
 K --> N[Papel azul]
 M --> O[Chegada confirmada e nível muda]
 N --> O
 O --> P[Registro demonstrativo e repouso]
```

Uma amostra grande fica retida na boca antes da descida. As demais recusas retornam com o auxílio de um berço guiado, mantendo a comporta de pesagem fechada. Há casos preparados para troca de material, pedra, vidro, pilha, embalagem com conteúdo, dimensão e peso incompatíveis. O formato e o peso podem indicar anomalias e o indutivo indica presença de metal. Um código de embalagem ajudaria a confirmar um item cadastrado, com leitura dependente de iluminação e limpeza. Vidro versus plástico transparente, composição de embalagens, líquidos e baterias camufladas exigem validação própria. A operação física deve rejeitar objetos incertos, sujos, molhados ou perigosos antes de qualquer prensagem. [Sensor indutivo, referência OMRON](https://www.ia.omron.com/support/guide/41/introduction.html)

**Pesagem.** A modelagem mostra a célula de carga com um lado fixo ao chassi e o outro ligado à plataforma. Comporta e acionamento acompanham o conjunto pesado. As laterais e a bandeja de devolução preservam folgas na etapa de pesagem. A tara compensa o conjunto em vazio. A célula transforma deformação em sinal elétrico e o HX711 o converte para o controle. Uma montagem física exigirá calibração, compensação de erro por posição do item, verificação de repetibilidade e análise da influência de cabos, vibrações e atrito.

**Compactação.** PET e lata caem sobre o fundo fechado da câmara. A placa corre em guias ao encontro de um apoio fixo. A animação vincula deformação ao contato visual da placa, recolhe a placa e só então abre o fundo. O item acompanha a calha até sua posição no recipiente. O papel dobrado desce por trás da câmara sobre calha própria.

**Separação.** O arranjo escolhido combina um desvio traseiro de papel com uma calha frontal ajustável entre PET e metal. Um cursor com três referências mostra a posição ativa, e a rota é selecionada antes de abrir a comporta. O conjunto usa o espaço livre sob a prensa e conserva a carcaça aprovada. Um tambor rotativo foi considerado conceitualmente, mas ocuparia a zona onde ficam a saída da prensa e os três recipientes. A folga, o atrito da calha, o ângulo exigido para materiais deformados e as tolerâncias precisam de protótipo. Os recipientes vermelho, amarelo e azul seguem as categorias de cores de coleta seletiva. [Resolução Conama 275/2001, anexo](https://www.siam.mg.gov.br/sla/download.pdf?idNorma=291)

**Ocupação.** Cada recipiente tem um sensor de nível ilustrativo e trilhos traseiros de retirada. Massa e contagem são exibidas junto da ocupação estimada por volume virtual. A simulação usa capacidades de 8, 6 e 4 unidades, respectivamente, e volumes de 2, 1,5 e 1 por amostra. O próximo item é bloqueado quando ultrapassaria a capacidade daquele fluxo. A 75% aparece o aviso. O esvaziamento é individual em manutenção. O estado vale para a sessão aberta do visualizador.

## Segurança e eletrônica

```mermaid
flowchart LR
 C[Célula de carga] --> H[HX711]
 H --> E[ESP32 conceitual]
 S[Presença, óptica, indução, fins de curso e níveis] --> E
 E --> I[Tela e indicadores]
 E --> D[Sinais para módulos de acionamento]
 F[Fonte e distribuição conceituais] --> B[Alimentação de controle isolada]
 B --> E
 F --> P[Alimentação de potência e proteções]
 P --> T[Intertravamentos, emergência e corte do movimento]
 T --> D
 D --> A[Acionamentos da proteção, berço, seletor e prensa]
```

A bandeja eletrônica fica atrás e acima do fluxo de resíduos, com acesso de manutenção. A representação usa linhas distintas para sinal, medição e potência. Um protótipo deverá dimensionar ventilação, separação contra líquidos e poeira, proteções e segregação elétrica. O ESP32 envia comandos aos módulos de acionamento. A alimentação dos motores vem do circuito de potência. O esquema é funcional e omite conexões à rede, pinagem, proteção dimensionada e valores de operação. [Documentação técnica ESP32](https://documentation.espressif.com/esp32_datasheet_en.pdf)

Entrada em posição segura, porta fechada, recipientes recolocados, modo remontado e ausência de falha são condições da simulação. A abertura da porta, o travamento, a falha de sensor, a interrupção de energia e a emergência imobilizam o movimento pendente. A interrupção de comunicação encerra o ciclo pendente quando acionada como cenário. O retorno exige restabelecer e iniciar um novo ciclo. Se a chegada já foi confirmada antes da falha, a interface distingue a conclusão da parada posterior. Uma falha de rede durante a confirmação pode deixar o recebimento do resultado incerto. A repetição de uma solicitação preserva o identificador da operação e o servidor impede a duplicação. Proteções e procedimentos são representações educacionais. Uma prensa física exigiria análise de riscos, isolamento de energia, dispositivos de proteção validados e verificação por profissional qualificado. [Referência oficial NR-12](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-12-nr-12)

## Viabilidade preliminar

| Elemento | Necessidade | Verificação antes de fabricar |
| --- | --- | --- |
| Chassi, duto, proteções e bandejas | Elementos essenciais. Chapa conformada ou perfis metálicos para a estrutura, polímero rígido lavável para bandejas. | Acesso de limpeza e retirada, rigidez, estabilidade, folgas, acabamento de bordas e contenção de resíduos. |
| Plataforma, célula e HX711 | Pesagem instrumentada. | Capacidade da célula, posição de aplicação de carga, tara, repetibilidade e recalibração. |
| ESP32 e interface | Controle conceitual, sequência e mensagens. | Interfaces, comportamento offline, gerenciamento de falhas e alimentação de controle. |
| Presença, câmera, indução, nível e posição | Confirmação redundante de eventos e evidências de classificação. | Ensaios com amostras locais, falsos positivos, objetos inseguros, luz, sujeira e vibração. |
| Berço, comportas e calhas | Devolução e separação. | Protótipos de percurso sem prensa, repetição, travamentos e manutenção com energia isolada. |
| Prensa, atuadores, guias, fonte e proteção | Dependem de dimensionamento e análise profissional. | Força, ciclos, esforços, parada, contenção, aquecimento e proteções. |
| Leitura de código de barras | Opcional para embalagens previamente cadastradas. | Cobertura de códigos, baixa qualidade de impressão e método auxiliar de reconhecimento. |

Sequência de prototipagem recomendada pelo conceito implementado. Comece pela triagem e pesagem de bancada, teste percurso e retirada sem partes móveis perigosas, ensaie uma bancada protegida sob supervisão, e só depois avalie a prensa e o funcionamento com público. A equipe deve medir massa real encaminhada, rejeição, manutenção e destino em um piloto. Até esse ensaio o modelo serve para explicar o funcionamento proposto.

## Modo de apresentação

Use **Ver interior** para o corte, **Vista explodida** para a separação visual e **Recursos → Componentes** para abrir as fichas e câmeras de detalhe. **Demonstrar** permite escolher a amostra, pausar ou avançar em modo didático sem registro. **Recursos → Capacidade simulada** mostra os três níveis. Em **Manutenção simulada**, abra a porta, retire uma caixa ou demonstre falhas. Use **Modo gráfico leve** se o notebook precisar reduzir resolução e sombras. O estudo técnico pode ser apresentado com uma conta fictícia na feira, ou em modo didático sem atribuição de pontos.
