# Método de medição — fase 0 (GPUI vs Tauri vs Summa 1.5.3)

Este método foi escrito **antes** de medir a linha de base. Ele vale para os três
alvos igualmente, e todo número publicado carrega: número de repetições, dispersão
(mín/máx/p25/p75) e o que o limita — conforme
`principle-explain-the-number` e `benchmark-checklist` (pstack).

## A decisão que o número informa

A fase 0 decide entre GPUI+gpui-component e Tauri 2 para a fatia do leitor de PDF
da Summa. Um número só entra nessa decisão se a diferença entre os alvos for maior
que a dispersão entre rodadas do mesmo alvo (piso de ruído). Se a dispersão engole
a diferença, o veredito é "sem diferença mensurável" ou "inconclusivo" — nunca um
vencedor por ruído.

Documento de entrada igual para os três: o PDF sintético de 1000 páginas gerado por
`comum/gerar_pdf.py` (arquivo único em `/tmp/summa-nativo-1000.pdf`), aberto no
zoom e tamanho de janela padrão de cada app. Builds de produção (`--release` nos
protótipos; `.app` publicado na Summa). Para reconduzir o contrato no Tauri, o
`.app` precisa ser o build de harness (`sh summa-nativo/tauri/scripts/construir-prova-harness.sh`):
`SUMMA_NATIVO_ROLAR` e `SUMMA_NATIVO_CASCA=0` são costuras de prova inertes no
release normal.

## Relógios: onde começa e onde termina cada medida

| Medida | Começo do relógio | Fim do relógio |
|---|---|---|
| Partida até a 1ª pintura | `t_spawn`: `Date.now()` imediatamente antes do `spawn()` do processo principal, medido pela ferramenta | `primeira_pintura.epoch_ms` (contrato de REGRAS.md) |
| Partida até a 1ª página do PDF | `t_spawn` (idem) | `primeira_pagina_pdf.epoch_ms` |
| Rolagem do PDF inteiro | `primeira_pagina_pdf.epoch_ms` | `rolagem_fim.epoch_ms` |

- Os `epoch_ms` vêm do próprio app (stdout, contrato de REGRAS.md), na mesma
  máquina, então não há erro de relógio entre processos além da granularidade do
  relógio do app (1 ms).
- Pela ferramenta entra o custo do `spawn()` no Node (sub-milissegundo a poucos
  ms); a fila do pipe de stdout **não** vicia a duração, porque o carimbo é do app.
  Atraso de leitura só afeta *quando a ferramenta reage* (começo da espera de 10 s
  e da rolagem), e esse atraso é registrado por evento (`atraso_deteccao_ms`).
- Para a Summa publicada (que não emite o contrato), ver "Adaptação da Summa
  publicada" abaixo: o começo interno `summa:main-boot` é reportado junto com o
  `t_spawn` externo, e a diferença entre os dois é o custo de subir o Electron
  fora do processo (a medida `partida-externa` do script oficial).

## Partida fria, morna e o que "frio" significa aqui

**Não fazemos `sudo purge`.** O Mac é compartilhado com outra thread: purgar a
cache de páginas afetaria o trabalho dela e exigiria admin. Portanto, nenhuma
rodada deste método tem cache de sistema fria de verdade, e nenhum número daqui
é "partida a frio" no sentido estrito. O que medimos, com estes nomes:

- **Aquecimento (1 rodada, descartada):** a primeira subida de cada sessão de
  medição. Não entra em nenhuma estatística. Serve para aquecer dyld, cache de
  arquivo do binário/PDF e JIT.
- **Primeira morna:** a 1ª rodada medida logo após o aquecimento. É reportada a
  separada (`rodadas[0]`), porque ainda carrega restos do tropeço do aquecimento
  (cache de shader, primeira leitura do asar/disco). A mediana das 7 a inclui;
  se ela for outlier, a dispersão mostra.
- **Morna (mediana das 7):** cache de SO quente, disco quente. É o número de
  manchete. A partida fria verdadeira (cache vazia) é maior — o script oficial
  registra na CI que a primeira subida fria passou de 2× a mediana morna em
  várias medidas. Quem comparar estes números com partida fria real deve somar
  essa incerteza, não tratar a mediana como fria.

Se um protótipo medir logo após o build, a 1ª execução do binário é mais fria que
as seguintes (dyld cache do binário novo, Gatekeeper). O aquecimento absorve
isso; a primeira morna fica registrada para esse efeito ficar visível.

## Repetições e estatística

- **7 rodadas medidas + 1 de aquecimento** por alvo, por sessão.
- Manchete = **mediana** das 7 válidas; junto sempre mín, máx, p25 e p75
  (quartis por interpolação linear, tipo 7), n, e o valor da primeira morna.
- Rodada inválida = evento esperado não chegou no prazo, processo morreu antes,
  ou a página 1 não pintou (ver "O trabalho aconteceu"). Inválida é contada,
  fica nas amostras com o erro, sai da mediana, e a sessão repete rodadas até
  juntar 7 válidas ou estourar 12 tentativas (aí reporta o que tem e diz).
- Sessões de alvos diferentes **intercaladas** (A, B, B, A…) quando a comparação
  for entre protótipos: duas sessões separadas no tempo veem cargas de fundo
  diferentes, e o Mac é compartilhado. A trava `comum/pesado.sh` garante um
  pesado por vez; ela **não** garante intercalação — quem compara roda as sessões
  alternadas em volta dela.

## Estado da máquina em cada rodada (registrado, não presumido)

No início e no fim de cada rodada a ferramenta grava no JSON da rodada:

- `carga`: `os.loadavg()` (1/5/15 min) — `uptime` no macOS;
- `energia`: saída de `pmset -g batt` (bateria ou AC; em bateria o teto térmico
  e o escalonamento de frequência mudam);
- `nucleos`: `os.cpus().length`;
- `topCpu`: 3 processos de fora do alvo com mais %CPU no instante (`ps`);
- `discoLivreGB` na abertura da sessão.

A carga de fundo é o limitador provável nº 1 neste Mac compartilhado. Regras:

- `pesado.sh` só libera a sessão com carga de 1 min < 7 (8 núcleos); a ferramenta
  registra a carga de cada rodada mesmo assim.
- Rodada que **começa** com carga de 1 min ≥ 7 é marcada `cargaAlta: true`,
  entra nas amostras, sai da mediana principal e conta em `invalidas` com motivo
  `carga-alta`. Se a carga variar muito dentro da sessão (máx − mín da carga de
  1 min ≥ 3), a sessão inteira é sinalizada `cargaVariou: true` no resumo e no
  relatório — leitor deve desconfiar dela.

## Memória: parado e depois de rolar

Duas métricas, uma manchete:

- **Manchete — `footprint` somado (KB):** a soma do *physical footprint* de todos
  os processos do app, lido de `footprint <pid>` nos checkpoints. É a métrica
  que o Monitor de Atividade mostra na coluna Memória: conta páginas sujas e
  comprimidas, não superconta páginas compartilhadas como o RSS faz. Custa
  ~dezenas de ms por processo — cara demais para amostrar a cada 250 ms, por
  isso só nos checkpoints.
- **Série — RSS somado (KB):** soma do RSS da árvore a cada 250 ms durante a
  rodada inteira. Serve para ver a forma da curva (subida na rolagem, platô) e
  para pegar vazamento entre formações rápidas. RSS superconta compartilhamento
  (ex.: Chromium compartilha), então RSS **nunca** é manchete de comparação
  entre frameworks diferentes.

Checkpoints:

- **Parado:** 10 s depois da detecção da primeira página pintada (app parado, sem
  interagir). Um `footprint` completo na hora + a amostra RSS do instante.
- **Depois de rolar:** 2 s depois de `rolagem_fim` (a rolagem terminada libera
  material e espera a coleta). Idem: footprint + RSS. Sem esta espera, o
  pós-rolagem mediria o pico transitório da última página, não o retido.

### Quais processos entram na soma

A memória conta **todos** os processos do app (REGRAS.md):

- o processo principal (raiz do `spawn`) e **todos os descendentes** por cadeia
  de `ppid` (helpers do Electron: GPU, renderer, utility, player; no Tauri,
  qualquer filho que o binário Rust suba);
- os serviços XPC `com.apple.WebKit.*` do WKWebView/Tauri, que **não são filhos**
  do app (a launchd os sobe): antes de cada rodada a ferramenta fotografa o
  conjunto de PIDs WebKit existentes; PIDs WebKit que **aparecem depois** do
  spawn e persistem durante a rodada são atribuídos ao alvo. Um WebKit de outro
  app que nascer exatamente na janela de ~segundos de uma rodada é o resíduo
  conhecido deste método (raro; e o checkpoint de footprint lista os PIDs, então
  é auditável no JSON);
- no caso da Summa: o `serve` do motor de tutor (fake nos testes e na nossa
  medição publicada, igual ao script oficial) é descendente do main — entra como
  qualquer filho. Está discriminado por PID no checkpoint.

No fim de cada rodada a ferramenta encerra a árvore inteira (TERM na raiz e nos
descendentes, 3 s de espera, KILL nos sobreviventes, incluindo os XPC atribuídos)
e registra se restou algum PID vivo.

## CPU ao rolar

- Janela: `[primeira_pagina_pdf, rolagem_fim]` — rolagem automática da fatia
  (`SUMMA_NATIVO_ROLAR=1`, costura do build de harness `prova-harness`: uma tela
  por vez, 16 ms entre passos, esperando cada página aparecer).
- **Tempo de CPU somado (s):** para cada processo da árvore, `TIME` acumulado do
  `ps` (centésimos de segundo) no fim da janela menos no começo, somado. Processo
  que nasce no meio da janela entra com baseline = seu `TIME` na primeira
  amostra em que aparece (correção conhecida: subestima o que ele gastou entre
  nascer e aparecer, ≤ 250 ms de amostragem).
- **% média = cpu_s / janela_s × 100.** 100% = um núcleo inteiro. Pode passar de
  100% (paralelismo). Reportada com a janela em segundos do lado, porque % sem
  janela não diz nada.

## Tamanho

- `.app`: `du -sk` (KB) do pacote inteiro = tamanho instalado.
- Binário principal: tamanho em bytes do executável da raiz.
- Instalador: bytes do `.dmg` (`--dmg` opcional na ferramenta).

## O trabalho aconteceu? (checagem por rodada)

Antes de aceitar uma rodada, a ferramenta confere evidência do trabalho, não só
dos carimbos:

- eventos na ordem `primeira_pintura` → `primeira_pagina_pdf` (→ `rolagem_fim`
  quando rola), todos com `epoch_ms` crescente;
- na Summa publicada, via CDP: a marca `summa:pdf-page-rendered` existe e, na
  rolagem, o nº de páginas renderizadas cresceu e o viewport chegou ao fim;
- processo principal vivo no checkpoint parado (sem ele, não há árvore para medir);
- erros de página/rota que o app logue no stdout durante a rodada são gravados
  (`errosStderr` truncado) — rejeição rápida pode fingir partida rápida, e é a
  pergunta 4 do benchmark-checklist.

## O que limita cada medida (hipótese a confirmar na rodada, com evidência)

O checklist pede o limitador **medido** (perfil ou contador durante a rodada), não
chute de leitura de código. A hipótese entra aqui para ser testada; o RESULTADOS
confirma ou corrige com a evidência por-processo (CPU/memória por PID nos
checkpoints e na janela de rolagem).

| Medida | Limitador provável | Evidência que confirma/refuta |
|---|---|---|
| Partida → 1ª pintura | Subir runtime + montar a árvore de módulos do main/renderer (1 núcleo) | CPU path da rodada: processo principal domina; se GPU/renderer dominar, a hipótese muda |
| → 1ª página do PDF | Parse do documento + layout/render da página 1 | Tempo entre pintura e página vs CPU na janela; no Tauri, WebContent XPC presente na soma |
| Memória parado | Baseline do runtime (Chromium×3 processos na Summa; WebKit no Tauri; só o binário no GPUI) + retenção do doc | Footprint por PID no checkpoint parado nomeia o dono |
| Memória pós-rolagem | Política de retenção do cache de páginas/canvas | Footprint pós-rolagem − parado, por PID; se o dono é o renderer/WebContent, é retenção de página |
| CPU ao rolar | Rasterização das páginas ao entrar na tela | cpu_s por PID na janela; comparar com o teto: N páginas × custo por página |
| Tamanho | Runtime embutido (Electron+Chromium vs WebKit do sistema vs GPUI) | `.app` e binário; framework domina quando é Electron |

Pergunta "por que não o dobro?" (checklist Q1): para partida, o dobro exigiria
paralelizar subida de módulos (não paraleliza: grafo de require é sequencial);
para memória pós-rolagem, o "dobro" é retenção — quem descarta página mais cedo
paga com re-raster ao voltar. Os números dirão qual lado paga.

## Adaptação da Summa publicada (o app não emite o contrato)

O `.app` da release não aceita `--pdf` nem `SUMMA_NATIVO_*`. A ferramenta comum
mede a Summa por um adaptador (`medir-summa.mjs`) que usa as marcas que o app já
emite — as mesmas do script oficial — lidas assim:

- marcas do processo main: arquivo `SUMMA_TEMPO_LOG` (JSONL que o próprio
  `main.cjs` escreve quando a variável está posta);
- marcas do renderer: Chromium DevTools Protocol (`--remote-debugging-port`):
  `performance.getEntriesByType('mark')` por polling de 100 ms. O polling é o
  erro de detecção (≤100 ms) — registrado por marca; o `epoch_ms` lido é o do app,
  então a **duração** entre marcas não carrega esse erro, só o instante em que a
  ferramenta reagiu (começo da rolagem).

Mapeamento para o contrato:

| Contrato | Marca Summa | Por quê |
|---|---|---|
| `primeira_pintura` | `summa:first-paint` (2× rAF após `summa:interactive`) | É o primeiro quadro interativo apresentado pelo renderer; `summa:ready-to-show` (main) é reportada junto como contexto |
| `primeira_pagina_pdf` | primeiro `summa:pdf-page-rendered` | O próprio app marca quando a página 1 termina de pintar |

Diferenças que o leitor precisa saber (também no RESULTADOS):

1. **Janela visível (padrão do adaptador):** tentamos primeiro a escondida
   com `DESK_TEST=1` + screencast (igual ao oficial), mas o `Runtime.evaluate`
   do CDP travava na rolagem (6/6 tentativas: "sem resposta em 10 s", app
   encerrado pelo erro da ferramenta). Sem screencast e com janela visível o
   CDP responde e a rolagem completa. A janela visível é também a condição
   comparável aos protótipos; a diferença contra a medição oficial (escondida)
   fica registrada no RESULTADOS. `SUMMA_NATIVO_SUMMA_VISIVEL=0` volta à
   escondida. Com janela visível vale a trava de instância única: a sessão
   exige que nenhuma outra instância da Summa esteja aberta.
2. **Relógio externo × interno:** reportamos partida do `t_spawn` (como os
   protótipos) **e** do `summa:main-boot` (como o teto oficial). A diferença é o
   custo de lançar o Electron fora do processo.
3. **Rolagem:** sem `SUMMA_NATIVO_ROLAR`, a rolagem roda DENTRO do renderer
   (uma chamada CDP): `scrollTop` do `.pdf-viewport` uma tela a cada 16 ms até
   o fim, depois espera as renderizações estabilizarem. **Desvio do contrato
   dos protótipos:** lá cada passo espera a página aparecer; aqui, esperar a
   marca `summa:pdf-page-rendered` por passo mediu ~14 páginas/min (a marca
   chega espaçada neste PDF/janela — seja qual for a causa interna, o ritmo
   com espera levaria >1 h por rodada). O desvio muda o trabalho medido: na
   passada rápida o pdf.js pode cancelar renders de páginas varridas, então
   CPU de rolagem da Summa é piso do custo por página renderizada, não o
   custo de renderizar as 1000 uma a uma. Memória pós-rolagem (retenção)
   continua comparável. O `rolagem_fim` é sintético (a ferramenta declara ao
   fim da estabilização).
4. **PDF aberto pela restauração**, não por `--pdf`: `desk.json` do runtime
   temporário restaura a cópia sintética como PDF da matéria — o mesmo caminho
   do script oficial.

## Isolamento de dados (vale para as duas medições da Summa)

Nada toca o `config.json`/vault reais (`~/Library/Application Support/Summa*` e
`Mesa de Estudos`):

- Script oficial: cada rodada usa `mkdtemp` próprio (`deskEnv` em
  `tests/helpers.mjs`): `LEARNING_DESK_RUNTIME`, `HOME` e XDG dentro do temporário.
- App publicado: mesma receita — `HOME`, `LEARNING_DESK_RUNTIME` e XDG apontados
  para um temporário novo por rodada, com `config.json`/`desk.json` sintéticos.
- Prova: `stat` das pastas reais antes e depois de cada sessão (mudança de
  `mtime` ou conteúdo denuncia toque). O RESULTADOS traz o antes/depois.

## Limites deste método (resumo honesto)

- Sem cache fria (sem purge): manchete é partida morna; fria real é maior.
- Mac compartilhado: carga de fundo entra como ruído e é medida por rodada;
  sessões não intercaladas entre alvos carregam viés de horário.
- Footprint só em checkpoints; entre eles, RSS (superconta compartilhado).
- Atribuição de XPC WebKit por "PID novo na janela" é heurística auditável, não
  certeza de kernel.
- Um Mac, uma janela, um zoom, tema padrão: nada disto diz sobre hardware fraco,
  janela pequena, ou PDF com figuras/imagens reais (o sintético é texto+vetor).
