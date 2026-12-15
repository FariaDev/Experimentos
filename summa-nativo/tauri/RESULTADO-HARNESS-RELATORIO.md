# Harness de captura com relógio congelado + recaptura de Estatísticas — harness-relogio

Branch `t3/harness-relogio`, base `1fc9797` (pdf-escala e altura-linha
mesclados). Worktree exclusiva desta fatia; sem push, sem PR.

## Progresso

- 2026-12-15T02:16-03:00 — Leitura dos três documentos obrigatórios
  (`pedido-harness-relogio.md`, `regras-comuns.md`, `REGRAS.md`; no
  conflito do trailer vale o pedido: sem `Co-Authored-By`).
  Carga/disco: `uptime` load 5,13 (< 8); `df -k /` 48.209.288 KiB
  livres (≥ 28.311.896 KiB).
- 2026-12-15T02:16-03:00 — Causa mapeada nos dois lados:
  - Fiel 1.5.3: resumo e batimento rodam no processo principal
    (`services.cjs`: `beat` chama `recordActivity` sem `at`/`now`,
    logo `Date.now()` do main; `statsSummary` chama `summary` sem
    `now`, logo `Date.now()` do main). O rótulo do timer é o
    `timer.label` do host (`durationLabel(timer.seconds)`).
  - Porte: resumo e batimento rodam no WebKit
    (`estudo-shim.mjs`: `agora()` vem de `deps.agora`, hoje
    `() => Date.now()` em `shim-boot.mjs`/`obterEstudoB7`; batimento
    de 15 s em `shim-boot.mjs` chama `studyStatsEvent`).
  - Sem congelamento, o tempo vivo acumulado até abrir o diálogo
    diverge (fiel "2 min" × porte "menos de 1 min" na recaptura da
    altura-linha, 18 falhas nos dois temas).
- 2026-12-15T02:16-03:00 — Mecanismos provados em prova mínima fora
  do produto (`/tmp/relogio-prova`, app Electron mínimo, sem dados):
  `NODE_OPTIONS=--require` é ignorado pelo Electron (marcador
  ausente); `--inspect=<porta>` anuncia o ws do inspector do main e
  `Runtime.evaluate` trocando `Date.now` congela os ticks seguintes
  no processo principal (1 tick real `1797311706522`, depois ticks em
  `1734188400000`). O porte ganha costura inerte análoga
  (`SUMMA_NATIVO_RELOGIO_PROVA` → comando Rust validado →
  `deps.agora` do estudo), sem env = comportamento atual.
- 2026-12-15T02:20-03:00 — Teste comportamental
  (`tests/relogio-estatisticas.test.mjs`): vermelho antes (módulo da
  semente ausente, exit 1); verde depois (4/4): a mesma semente
  congelada no mesmo instante dá o mesmo resumo calculado pela fiel
  vendorizada e pelo porte (labels, série, totais, curso e timer),
  e o caso de sensibilidade mostra o timer divergindo (120 → 210)
  quando os batimentos avançam sem congelar. Semente em
  `scripts/semente-estatisticas-congelada.mjs` (instante
  2026-12-14T15:00:00Z, timer 120 s rodando, régua zerada, uso do
  tutor vazio como no par da altura-linha — os leitores divergem no
  formato do balde de uso, divergência prévia fora desta fatia).
- 2026-12-15T02:20-03:00 — Costura do porte: `casca_relogio_prova`
  (Rust, `relogio_prova_de` puro + teste) e `agora` do estudo no
  shim lendo o valor uma vez no boot (log `relogioProva` no
  desk.log); sem env = relógio real. `casca.html` pelo gerador;
  `npm run check` ok (323 arquivos) e `verify:fidelidade` ok
  (673 arquivos).

## Como o relógio foi congelado dos dois lados

Mesma semente + mesmo instante, sem forçar texto no despejo — os
dois apps leem o arquivo e calculam:

- **Semente idêntica** (`scripts/semente-estatisticas-congelada.mjs`):
  o mesmo `study-stats.json` byte a byte na raiz do runtime da fiel
  e em `estudo/` na casca do porte. Instante
  `2026-12-14T15:00:00Z` (segunda 14/12, a data do par inválido):
  baldes de 08–14/12 (1800/2700/1200/3600/900/2400 s), 4 prompts com
  `attempt: 1`, timer rodando com 120 s (`startedAt` = instante −
  120 s), `meta.frozen: true` e régua (`beats`) zerada — o primeiro
  batimento de cada lado conta 0 mesmo se disparar antes do
  congelamento entrar.
- **Fiel** (harness, sem tocar no produto): `--inspect=<porta>` no
  lançamento isolado; via inspector do Node, `Date.now` do processo
  principal vira o instante fixo (enable/resume tolerantes à corrida
  de boot, patch verificado por leitura de volta). O resumo e o
  batimento da fiel rodam no main (`services.cjs` sem `at`/`now`),
  então congelar o main congela a conta. No renderer, o mesmo patch
  via CDP. Provado antes em app Electron mínimo fora do produto
  (`NODE_OPTIONS=--require` é ignorado pelo Electron).
- **Porte** (costura inerte): env `SUMMA_NATIVO_RELOGIO_PROVA`
  (ms) → `casca_relogio_prova` no Rust (`relogio_prova_de` puro:
  só decimal com magnitude de instante plausível passa) → shim lê
  uma vez no boot (log `relogioProva` no desk.log) e o `agora` do
  estudo devolve sempre esse instante. Sem env ou valor inválido,
  `None` e o relógio real manda; só o estudo lê (as sondas seguem no
  relógio real). Coberto pelo teste Rust da função pura e pelo
  teste comportamental de paridade (abaixo).
- **Pós-conferência no harness**: depois de cada lado, a loja
  gravada pelo app é relida e exige `timer.seconds=120` e balde de
  hoje `1800`; qualquer tempo vivo somado reprova o par na hora.
  Nas quatro capturas, os dois lados passaram.

## Recaptura (harness versionado)

`scripts/capturar-par-estatisticas-relogio.mjs <claro|escuro>` —
lançamentos só por `lancarAppIsolado` (bases temporárias próprias,
semente sintética, pt-BR, bounds 1100×700, tutor fake); fiel pelo
fluxo Caderno → Plano → botão Buscar da paleta → item Estatísticas
(o ⌘K via CDP não acordava sem janela-chave; o item da paleta não
é `button`, o clique vai pelo texto exato); porte pelos gestos HID
do cenário `estatisticas` da B.7 com a sonda `estrutura`. Saída em
`capturas-prova-estatisticas-relogio/` (PNG 2200×1400 fiel/porte,
despejos JSON fiel/porte, porte-renorm e `*-estrutural.txt` de
`scripts/estrutural-comparar.mjs` com escopo no diálogo e renorm do
`dialog:nth-of-type` — nesta recaptura os dois lados saíram em
`dialog:nth-of-type(16)`, renorm sem efeito).

Comandos (build pela trava, um por vez; `.app` copiado para
`~/Library/Caches/summa-nativo/casca-relogio-prova/`):

```
npm ci
CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" \
CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" \
  sh scripts/build-macos-assinado.sh            # 3m16s, via comum/pesado.sh
../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml relogio_prova
node scripts/capturar-par-estatisticas-relogio.mjs claro
node scripts/capturar-par-estatisticas-relogio.mjs escuro
```

PNGs lidos dos dois lados nos dois temas: diálogos com os mesmos
textos, barras (40/15/60/20/45/30) e tabela.

## Comparador: antes (inválido) × depois (válido)

| tema | antes (`capturas-altura-linha/`) | depois (`capturas-prova-estatisticas-relogio/`) |
|---|---|---|
| claro | 18 falhas, todas de relógio/estado ("2 min" × "menos de 1 min", larguras da tabela) | **4 falhas** (tooltip/×, abaixo); zero de relógio/estado, zero CAIXA de tabela |
| escuro | 18 falhas, idem | **1 falha** (caixa do ×, abaixo); zero de relógio/estado |

Textos de tempo iguais dos dois lados (extraídos dos despejos
escopados no diálogo, nos dois temas):

```
3 h 30 min de estudo em 12 blocos
4 perguntas ao tutor · melhor dia: sexta, 60 min
Contando agora · 2 min neste bloco
Tempo de estudo por dia, em minutos: 7 dias, total de 210 minutos, pico de 60 minutos.
ter (08/12) · 0 min    qua (09/12) · 40 min   qui (10/12) · 15 min
sex (11/12) · 1 h      sáb (12/12) · 20 min   dom (13/12) · 45 min
seg (14/12) · 30 min   · tabela: 3 h 30 min · 12 blocos · 4 perguntas · 4 tentativas
```

## O que restou (nada de relógio)

- **Tooltip do gráfico (estilo/harness)**: no claro, a fiel mostra
  a caixa preta "sáb (12/12) · 20 min" sobre a barra e o porte não
  (o conteúdo é o mesmo texto, em nó diferente: título na barra no
  porte × div de tooltip na fiel — são 3 das 4 falhas claras).
  Presença da caixa depende da posição do ponteiro na captura.
- **× do diálogo (estilo)**: a fiel tem `title="Fechar"` no botão e
  o porte não (1 falha clara); no escuro o contêiner do × mede
  14 px deslocado na fiel (única falha escura) — o mesmo resto de
  tooltip/anel já registrado na altura-linha, sem regra nesta fatia.
- **Marcador "Contando agora" (estilo, visível nos PNGs)**: quadrado
  na fiel × redondo no porte; o despejo estrutural não lê raio de
  borda, então não entra no comparador. Já registrado na altura-linha.
- **Fundo fora do escopo (harness)**: atrás do diálogo, a fiel
  mostra o Caderno (a paleta fechou o popover do Plano) e o porte
  mantém o popover do Plano aberto; o comparador é escopado no
  diálogo, como no par da altura-linha.

## Verificação

- `tests/relogio-estatisticas.test.mjs`: 4/4 (vermelho antes:
  módulo ausente; verde depois; sensibilidade sem congelar).
- `cargo test relogio_prova` pela trava: 1 passou (costura inerte).
- `node --test tests/casca-estudo.test.mjs`: 37/37.
- `node --test tests/guardas-ci.test.mjs` + o da fatia: 31/31
  (varredura real aprova o harness novo).
- `npm run check`: sintaxe ok em 323 arquivos.
  `npm run verify:fidelidade`: ok, 673 arquivos.
- Suíte completa não roda no Mac (fica para o CI, como nas demais
  fatias). Nenhum app/serve iniciado por esta fatia sobreviveu
  (os `opencode serve` da máquina são de 07–08/12, HOME real, de
  outras sessões — intocados); nada de dados reais foi lido.
- Disco em `/` ao fim: 47.826.596 KiB livres (≥ 28.311.896 KiB).

## Progresso (fecho)

- 2026-12-15T02:39-03:00 — Recapturas dos dois temas concluídas e
  lidas, comparador antes/depois registrado, verificações verdes;
  commit local a seguir (hash na entrega ao Duet).
