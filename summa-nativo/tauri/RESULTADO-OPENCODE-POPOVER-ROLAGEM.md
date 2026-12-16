# RESULTADO — rolagem do popover de modelos + recaptura da fiel (opencode-popover-rolagem)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem`,
branch `t3/opencode-popover-rolagem`, base `f19b19e9`. Prova local no Mac
(OpenCode real em cópia isolada; nada de CI). `casca-real/src`, `ESTADO.md` e
`PARIDADE.md` não foram editados. Nenhum segredo neste arquivo nem nos
artefatos: só metadados de modelos, caminhos de captura, contagens e caixas.

## Escopo e método

- **Estado travado**: chip no modelo grátis `opencode/muse-ember-1.1-free`
  (“Muse Ember 1.1 Free”), popover aberto com busca vazia, ponteiro fora da
  janela e catálogo estável. Nenhum prompt foi enviado.
- **Custo zero**: `GET /api/model` em `opencode serve` isolado na cópia
  (`scripts/provar-custo-zero-opencode-rolagem.mjs`) gravou
  `capturas-opencode-popover-rolagem/custo-zero.json`: `cost.input=0`,
  `cost.output=0`, `cache.read=0`, `cache.write=0`, `custoZero: true` para
  `opencode/muse-ember-1.1-free`. Catálogo cru observado: **92 modelos em 6
  provedores** (`opencode-go` 32, `opencode` 11, `openai` 22, `meta` 6, `xai` 7,
  `claude-agent` 14). O `fiel-*-modelos.json` do connect da fiel registrou
  126 modelos em 4 provedores (`opencode-go` 32, `openai` 81, `meta` 6, `xai` 7,
  como na fatia anterior); o popover das duas pontas renderizou **94
  `role=option`** = 1 “Automático” + 93 linhas de modelo (92 do catálogo vivo
  + a selecionada repetida em Recentes), nas duas pontas e nos dois temas.
- **Posições**: 5 medidas em sequência a partir do topo: `topo` (0),
  `y1200` (scrollTop=1200), `y2400` (2400), `y3600` (3600) e `fim`
  (`scrollTop = scrollHeight` em laço até estabilizar no máximo). A lista é
  rolada por script nas duas pontas (CDP na fiel; sonda `modelosrolagem` no
  shim do porte, em `casca-real/shim-boot.mjs:5854-5980`), com o mesmo
  viewport 1100×700 (`body` 1100×668) e a mesma caixa do listbox
  `[773,133,314,321]`.
- **Métricas por posição**: `scrollTop`, `scrollHeight`, `clientHeight`,
  `maxScrollTop`, caixa do listbox, linhas/visíveis, foco/`buscaFocada`. Em
  cada posição foi feito o despejo estrutural completo (mesmo formato da
  varredura) e comparado com o `comparar-opencode-popover-rolagem.mjs`:
  escopo no diálogo do popover e **recorte visível = linhas que cruzam a caixa
  do listbox** (excluído o contêiner `role=group`, cuja caixa abrange linhas
  fora da vista; título e linhas do grupo entram individualmente).
- **Isolamento**: fiel via Electron 1.5.3 isolado (`--user-data-dir` temporário,
  HOME/TMP temporários) e porte via `.app` Tauri isolado, ambos com
  `XDG_DATA_HOME`/`XDG_CONFIG_HOME` apontando para a **cópia** dos dados do
  OpenCode (`.../opencode-popover-rolagem-copia-PQfI/fiel`), nunca os reais.
  Fiel e porte usaram a mesma cópia e o mesmo `scripts/isolamento-captura.mjs`.
- **Antes × depois**: o app “antes” tem só a instrumentação da sonda (sem o
  override CSS); o “depois” tem o override no shim. Binários construídos pela
  trava `scripts/build-macos-assinado.sh` (sem `/Applications`), guardados na
  cópia e apagados com ela.

## Medidas por posição e tema (fiel × porte antes × porte depois)

Cada célula traz `scrollTop/scrollHeight/clientHeight/max` (px), linhas
visíveis (fiel/porte) e **CAIXA > 1 px nas linhas visíveis**. `CAIXA total` é o
escopo inteiro do popover (inclui linhas fora da vista).

| Tema | Posição | Fiel (metricas) | Porte ANTES | Porte DEPOIS | CAIXA visível ANTES | CAIXA visível DEPOIS | CAIXA total ANTES → DEPOIS |
|---|---|---|---|---|---|---|---|
| claro | topo | 0/4844/321/4523, vis 6 | 0/4744/321/4423, vis 6 | 0/5532/321/5211, vis 6 | 0 (4 ESTILO) | **0** (4 ESTILO) | 636 → 400 |
| claro | y1200 | 1200/4892/321/4571, vis 6 | 1200/4744/321/4423, vis 7 | 1200/5532/321/5211, vis 6 | **40** (70 falhas) | **0** (6 ESTILO) | 636 → 376 |
| claro | y2400 | 2400/5260/321/4939, vis 6 | 2400/4872/321/4551, vis 6 | 2400/5532/321/5211, vis 6 | **30** (68 falhas) | **0** (6 ESTILO) | 636 → 184 |
| claro | y3600 | 3600/5436/321/5115, vis 6 | 3600/4984/321/4663, vis 6 | 3600/5532/321/5211, vis 6 | **4** (85 falhas) | **0** (6 ESTILO) | 636 → 49 |
| claro | fim | 5211/5532/321/5211, vis 5 | 4775/5096/321/4775, vis 5 | 5211/5532/321/5211, vis 5 | 0 (5 ESTILO) | **0** (5 ESTILO) | 719 → **0** |
| escuro | topo | 0/4844/321/4523, vis 6 | 0/4744/321/4423, vis 6 | 0/5532/321/5211, vis 6 | 0 (4 ESTILO) | **0** (4 ESTILO) | 636 → 400 |
| escuro | y1200 | 1200/4892/321/4571, vis 6 | 1200/4744/321/4423, vis 7 | 1200/5532/321/5211, vis 6 | **40** (70 falhas) | **0** (6 ESTILO) | 636 → 376 |
| escuro | y2400 | 2400/5260/321/4939, vis 6 | **2408**/4872/321/4551, vis 6 | 2400/5532/321/5211, vis 6 | **30** (68 falhas) | **0** (6 ESTILO) | 777 → 184 |
| escuro | y3600 | 3600/5436/321/5115, vis 6 | 3600/4984/321/4663, vis 6 | 3600/5532/321/5211, vis 6 | **4** (85 falhas) | **0** (6 ESTILO) | 636 → 49 |
| escuro | fim | 5211/5532/321/5211, vis 5 | 4775/5096/321/4775, vis 5 | 5211/5532/321/5211, vis 5 | 0 (5 ESTILO) | **0** (5 ESTILO) | 719 → **0** |

- **Fim da lista**: antes, fiel `scrollTop=5211, max=5211, scrollHeight=5532`
  × porte `scrollTop=4775, max=4775, scrollHeight=5096`; a última linha
  `[777,384,304,64]` coincidia só porque os dois grudam no rodapé, mas o fim
  ficava **436 px acima** e `fimOk=false` nos dois temas. Depois:
  `scrollTop=5211`, `max=5211`, `scrollHeight=5532`, última linha
  `[777,384,304,64]` e `fimOk=true` nos dois temas (o `clientHeight` também
  volta a 321 em todas as posições).
- **Contagens do estrutural** (`resumo.json`):
  - **ANTES** (`antes/resumo.json`): 10 posições (2 temas × 5); escopo total
    **7607 falhas / 6667 CAIXA**; recorte visível **464 falhas / 148 CAIXA**
    (40/30/4 por tema em y1200/y2400/y3600); `alturaDiferente=10`,
    `fimDiferente=2`. Em y2400 escuro o scroll anchoring do WebKit ainda moveu
    o `scrollTop` para 2408 ao materializar linhas acima.
  - **DEPOIS** (`resumo.json`): 10 posições; escopo total **2958 falhas /
    2018 CAIXA**; recorte visível **54 falhas / 0 CAIXA** — as 54 são só
    `ESTILO display: fiel=flow-root × porte=-webkit-box` em `.model-row-note`
    (4/6/6/6/5 por tema, a mesma serialização de motor já registrada na fatia
    anterior); avisos de métrica 0; **0 CAIXA > 1 px nas linhas visíveis em
    todas as posições e temas**; no `fim` o escopo total tem **0 CAIXA** (só
    94 ESTILO de motor) e `fimOk=true`.
- **Residual de escopo total nas posições intermediárias (não decidimos
  aceite, medimos e propomos)**: depois, no topo/y1200/y2400/y3600 o CAIXA do
  escopo total é 400/376/184/49 por tema e o `scrollHeight` da fiel ainda é
  parcial (4844/4892/5260/5436) contra o porte estável em 5532. Isso é a
  própria fiel materializando tardiamente as linhas de duas linhas fora da
  vista (o Chromium amplia a faixa de proximidade ao rolar); no `fim` a fiel
  já materializou todas (50 linhas de 64 px) e os dois lados batem em
  `5532`, `scrollTop=5211` e 0 CAIXA total. **Proposta**: aceitar como meta
  “0 CAIXA > 1 px nas linhas visíveis em cada posição + mesma altura total e
  mesmo fim” (atendido); se o Duet exigir `scrollHeight` igual também nos
  saltos intermediários, seria preciso replicar o ritmo de materialização do
  Chromium ou mexer no renderer (`casca-real/src`, intocável nesta fatia).

## Causa raiz

As duas hipóteses do pedido foram testadas e a causa é mais específica:

1. **O WebKit aprende o `contain-intrinsic-size: auto`**, mas com uma faixa de
   proximidade menor que o Chromium. As linhas de duas linhas reais medem
   **64 px** (nome 18 + gap 2 + nota 2×16 = 52 px de conteúdo + 12 px de
   padding); a reserva `auto 36px` vale 36 px de conteúdo + 12 px = **48 px**
   e subestima 16 px por linha. Com o catálogo observado, **50 das 94 linhas
   de opção** (as 93 de modelo + o “Automático”) têm nota de duas linhas.
   - Na fiel (Chromium), a faixa de proximidade larga já materializa no topo as
     6 linhas `meta` (y1009..1329), e ao rolar aprende 10/33/44/50 linhas em
     y1200/y2400/y3600/fim; o `scrollHeight` da própria fiel cresce
     4844 → 4892 → 5260 → 5436 → 5532.
   - No porte (WebKit) sem o override, só as linhas junto ao scrollport são
     materializadas: 1/1/9/16/23 linhas aprendidas nas mesmas posições; o
     `scrollHeight` fica 4744/4744/4872/4984/5096, 100 px menor no topo e
     436 px menor no fim; as linhas visíveis deslocam (CAIXA 40/30/4 e
     FALTA/SOBRA no recorte visível) e no escuro y2400 o scroll anchoring
     ainda reajusta o `scrollTop` para 2408.
2. **Título de grupo 1 px mais baixo no WebKit**: `.model-group-title` (11px,
   `font-weight:600`) tem linha normal de **14,6 px** no Chromium (altura 27px:
   14,6 + padding 12) contra **14 px** no WebKit (altura 26px). São 7 grupos;
   ao desligar só a virtualização das linhas, o primeiro teste “depois” ainda
   deu `scrollHeight=5528` × fiel `5532` e CAIXA visível por deslocamento de
   1–2 px (topo com popover 452×91 em vez de 451×92). O `line-height:14.6px`
   escopado em `.model-pop .model-group-title` repôs os 27 px e fechou
   `scrollHeight=5532` e 0 CAIXA visível.
3. **Corrida de geometria no harness**: `refreshModelCatalog()` (ao abrir o
   popover) chama `updateSettings → setTutorChoice → syncIndicator → fitPop` e
   o poll de saúde de 15 s também re-chama `fitPop`; a primeira pintura do
   porte ficou 452/322 até esse assentamento (~8–15 s). O harness do porte
   passou a esperar 18 s após abrir antes de liberar a sonda e a fiel espera a
   geometria ficar estável 5 leituras (2,5 s). Não é mudança de produto.

## Correção no shim (sem tocar em `casca-real/src`)

- `casca-real/shim-boot.mjs:1952-1975` — nova `aplicarEstiloModelosRolagem()`
  injeta `<style id="shim-modelos-rolagem">` com
  `.model-row[data-row]{content-visibility:visible;contain-intrinsic-size:none}`
  (todas as linhas com altura real 48/64, sem reserva mágica) e
  `.model-pop .model-group-title{line-height:14.6px}`. Chamada no boot em
  `shim-boot.mjs:4164`, ao lado dos outros overrides.
- `casca-real/shim-boot.mjs:5854-5953,7656` — sonda `modelosrolagem` (posições
  `topo/y1200/y2400/y3600/fim`, despejo estrutural + métricas em
  `ggb-kept/sonda-rolagem-<pos>.kept.json`; `fim` itera até o máximo real e
  espera ack do harness para cada foto). `src-tauri/src/janela.rs:48` e
  `src-tauri/src/lib.rs:2358` incluem o modo na allowlist/teste.
- `casca.html` gerado por `scripts/gerar-shim-casca.mjs` (não editado à mão).
- Scripts novos: `scripts/modelos-rolagem.mjs` (posições/recortes),
  `scripts/capturar-153-opencode-popover-rolagem.mjs` (fiel por CDP, clique de
  mouse real em `#model-indicator` via `Input.dispatchMouseEvent` detail=1 +
  blur explícito antes das fotos, e recuperação do link pelo botão real
  `#model-pop-connect` quando o serve frio derruba o primeiro connect),
  `scripts/provar-tauri-opencode-popover-rolagem.mjs` (porte por gestos reais
  e ack de fotos), `scripts/provar-custo-zero-opencode-rolagem.mjs`,
  `capturas-opencode-popover-rolagem/comparar-opencode-popover-rolagem.mjs`.
- Teste novo `tests/casca-opencode-popover-rolagem.test.mjs` (comportamento do
  override de altura real + `line-height` do título, allowlist/despacho da
  sonda e recorte visível pela caixa do listbox).

## Recaptura da fiel sem o anel de foco

- As fotos de modelos da fiel foram refeitas em
  `capturas-opencode-popover-rolagem/fiel-{claro,escuro}-modelos.png` (topo) e
  `fiel-{claro,escuro}-modelos-{topo,y1200,y2400,y3600,fim}.png`, com clique de
  mouse real (`detail=1`) e blur explícito; as métricas registram
  `buscaFocada=false`, `foco=body`, `focoVisivel=0` nas 5 posições dos 2 temas.
  O antigo `.click()` programático (`detail=0`) e o anel de foco sumiram.
- As duas PNGs antigas de modelos da pasta anterior
  (`capturas-opencode-paridade-estrutural/fiel-{claro,escuro}-modelos.png`)
  foram substituídas por estas recapturas (mesmas dimensões 2200×1400; o
  recorte da busca difere ~5637 px da foto antiga com anel). Dumps e relatórios
  daquela pasta não foram tocados.

## Gates (saídas reais)

- **Teste vermelho antes da correção**
  (`node --test tests/casca-opencode-popover-rolagem.test.mjs`):
  `pass 2 / fail 1` — falha
  `AssertionError [ERR_ASSERTION]: o shim tem o override da rolagem de modelos`
  em `tests/casca-opencode-popover-rolagem.test.mjs:18`.
- **Teste verde depois** (`node --test tests/casca-opencode-popover-rolagem.test.mjs`):
  **3/3 pass, 0 fail**; `node --test tests/casca-estrutural.test.mjs`: **20/20
  pass, 0 fail**; `node --test tests/casca-tutor.test.mjs`: **23/23 pass, 0
  fail**.
- **`npm run check`**: `check: sintaxe ok em 368 arquivos.`
- **`npm run verify:fidelidade`**: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- **Rust relevante** pela trava (`cargo test --offline --release --lib` filtrado):
  `test test_costuras_inertes::lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam ... ok`,
  `1 passed; 0 failed; 353 filtered out`.
- **Gerador/hashes 3×**: `node scripts/gerar-shim-casca.mjs` 3× →
  `shim inalterado (sha256-YDgDLme+kj2ss4gxjG/R2YVKI9mcF6sVBbjC35sT3Wo=)`;
  `casca.html` sha256 `4c53bd4792a91fc4a93ea822e40898413df198c9e3217152413519851a2cd8db`
  nas 3 leituras; shim `cc19646c80f1aa46339834eb2a50b8b78f16e84e98b90b86dc10085af108b9ee`.
- **Comparador vermelho** (`antes/`: porte sem override × fiel):
  `resumo.json: 10 posições; escopo total 7607 falha(s), 6667 CAIXA; recorte
  visível 464 falha(s), 148 CAIXA; altura diferente em 10; fim diferente em 2`.
  **Verde** (depois): `10 posições; escopo total 2958 falha(s), 2018 CAIXA;
  recorte visível 54 falha(s), 0 CAIXA; altura diferente em 8; fim diferente
  em 0` (residual explicado acima; 54 ESTILO de motor).
- Logs das execuções em `capturas-opencode-popover-rolagem/logs/` (fiel,
  porte antes/depois, comparador antes/depois).

## Cópia apagada, auth e limpeza

- Cópia `/Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem-copia-PQfI`
  removida com `rm -rf`; `ls -ld` depois:
  `ls: /Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem-copia-PQfI: No such file or directory`
  (`test ! -e` → `copia_inexistente=sim`). Prova em
  `capturas-opencode-popover-rolagem/limpeza-prova.txt`.
- `~/.local/share/opencode/auth.json` (só `stat`, nunca lido): antes e depois
  **2316 bytes, mtime_ns 1789229617905086667**.
- Processos: nenhum `summa-nativo-tauri`/`Summa.app`/`Electron`/`opencode serve`
  da fatia vivo; os serves do Lucas (PIDs 27840, 76726, 90596) intocados (o
  86105 já existia antes da fatia e não foi tocado). Bases temporárias da
  fatia no cache removidas.
- Disco final: `/` com **31.706.216 KiB** livres (piso 28.311.896 KiB
  atendido); `/Volumes/Hd 1tb` com 244.566.356 KiB livres.

## Lacunas / DECISÃO para o Duet

1. `scrollHeight` intermediário da fiel é dinâmico (materialização tardia do
   `content-visibility:auto` do Chromium); o porte ficou estável em 5532 e
   igual à fiel no `fim` (mesmo `scrollTop`/máximo/última linha/altura total e
   0 CAIXA em todo o escopo). Se o aceite exigir igualdade também nos saltos
   intermediários, é preciso fatia autorizada para mexer no renderer ou
   replicar a faixa de proximidade do Chromium; não decidimos aceite.
2. Permanecem 54 falhas ESTILO de motor na vista (27/tema, `display` de
   `.model-row-note`: `flow-root` × `-webkit-box`), já registradas na fatia
   anterior; 0 CAIXA.
3. Catálogo vivo oscilou entre 126/4 no connect da fiel e 92/6 no `/api/model`
   e no popover (94 opções com “Automático” + selecionada em Recentes); as
   duas pontas usaram o mesmo catálogo nas capturas finais.
4. A recaptura da fiel pode expor o botão `#model-pop-connect` quando o serve
   frio estoura o connect inicial; o script usa o botão real e o texto de
   estado no log, sem prompt nenhum.

## Commit

- Código, teste, scripts, capturas e provas: `71a1bd2b3bd2484fd90c5595e6afb6f68009b4f8`
  (local, sem push, sem trailer). Este documento entra em commit de fechamento
  próprio na mesma branch.

## Rodada 2 (16/12/2026)

Merge obrigatório de `origin/summa-nativo/fase-1` (`7efcf683`) feito em
`f33b3ad7` (union das allowlists em `janela.rs`/`lib.rs`; `casca.html`
regenerado pelo gerador). Trabalho só nesta worktree; `casca-real/src`,
`ESTADO.md` e `PARIDADE.md` intocados. **Estado travado**: popover de modelos
com busca vazia, ponteiro fora da janela, tema claro e escuro. **Modelo grátis
sem fixo**: `opencode-go/subq-savant-1.4-free` (“SubQ Savant 1.4 Free”),
escolhido do `GET /api/model` da própria cópia em
`capturas-opencode-popover-rolagem/r2/custo-zero.json` (`cost.input=0`,
`output=0`, `cache.read=0`, `write=0`, `custoZero=true`; catálogo de 90
modelos em 6 provedores). Os dois lados usam a mesma prova (`--prova`), e
nenhum prompt foi enviado.

### 1. Gate de motor (win32 × darwin/linux)

- Módulo novo `casca-real/modelos-rolagem-shim.mjs` importa e reutiliza
  `plataformaUsaCorrecoesWebKit` de `pre-mono-shim.mjs` (não duplica o gate).
  `shim-boot.mjs` chama `aplicarCorrecoesModelosRolagem(documento,
  plataformaAtual(), registrarReal)` no boot; o gerador embute o módulo.
  Em `win32` (WebView2/Chromium) retorna `false` antes de qualquer `<style>`
  ou observador: nada é inserido e `.model-row[data-row]` mantém
  `content-visibility:auto;contain-intrinsic-size:auto 36px` da folha
  vendorizada. Em `darwin`/`linux` o `<style id="shim-modelos-rolagem">` entra
  uma vez (idempotente) e o observador de materialização é instalado.
- **Vermelho real** (gate desligado temporariamente com `if (false)` em
  `aplicarCorrecoesModelosRolagem`): `node --test
  tests/casca-opencode-popover-rolagem.test.mjs` → `pass 5 / fail 1`:
  `AssertionError [ERR_ASSERTION]: win32 fica fora pelo gate`
  (o verde anterior já acusava `nenhum 14.6px...` antes de regenerar
  `casca.html`: `pass 5 / fail 1`). Módulo restaurado com sha256
  `4a5c16181e9e30fe71edf7ed4fcf1098bd59d674b99e9531ead834e9badcc644`.
- **Verde** (saída real):
  `✔ gate de motor: win32 não insere nada e mantém content-visibility:auto; darwin/linux inserem uma vez`
  `ℹ tests 6 / pass 6 / fail 0`; a suíte inteira (`npm test` em bash) fechou
  `tests 986 / pass 983 / fail 0 / skipped 3`, e `casca-estrutural` 20/20,
  `casca-tutor` 23/23, `casca-tutor-pre-mono` 6/6.

### 2. Altura do título de grupo derivada (sem `14.6px` fixo)

- Métricas lidas dos próprios woff2 da fiel (hhea/OS/2 de
  `IBMPlexSans-{Regular,Medium,SemiBold}.woff2`, iguais nos três):
  `unitsPerEm=1000`, `hhea.ascent=1025`, `hhea.descent=-275`,
  `lineGap=0`. O Chromium/Skia arredonda ascendente e descendente ao meio px
  mais próximo antes de somar o `line-height:normal`:
  `asc = round(1025/1000 × fs × 2)/2`; `desc = round(275/1000 × fs × 2)/2`;
  `+ lineGap`.
- **Conta para `--fs-xs = 11px`**: `1025/1000×11 = 11,275 → 11,5`;
  `275/1000×11 = 3,025 → 3,0`; `lineGap 0`; **14,5px**. Altura do título =
  `14,5 + padding 8 + 4 = 26,5px` (o despejo arredonda para 27px, igual à
  fiel). A fórmula foi conferida contra o Chromium 45.6.1 medido em
  11/11,5/12/14/16/100px → **14,5 / 15 / 16 / 18,5 / 21 / 130** e está no
  teste `altura do título deriva das métricas da IBM Plex Sans`.
- O módulo lê o `font-size` resolvido (`--fs-xs`) no motor e emite
  `.model-pop .model-group-title{line-height:14.5px}`; não resta `14.6px` no
  shim, no módulo nem no `casca.html` gerado (os `14.6px` de outras telas,
  como Livros, ficam fora do escopo).

### 3. Virtualização: proximidade do Chromium replicada em lote

- **Premissa atacada e medida**: a fiel mantém `content-visibility:auto` nas
  linhas; o Chromium usa `DisplayLockDocumentState::kViewportMarginPercentage
  = 150` (margem de **150% do viewport raiz** aplicada ao retângulo da linha
  antes do recorte do scrollport do `.model-list` e do viewport). Com viewport
  1100×668, a margem vertical real é **1,5 × 668 = 1002 px** acima e abaixo;
  no topo, com a lista em y133..480, o corte é `480 + 1002 = 1482px`: as
  linhas de duas linhas 16..21 (última em y1313, 64px) materializam e a
  próxima de duas linhas fora da vista fica em 48px. Ao rolar, o lote é
  avaliado sobre o layout **pré-lote** e o tamanho real (64px) fica
  lembrado; por isso o `scrollHeight` da fiel cresce 4732 → 4780 → 5148 →
  5324 → 5388. O porte agora calcula o mesmo lote (observador de scroll/
  mutação + viewport) e marca a classe `shim-modelo-materializado`
  (`content-visibility:visible;contain-intrinsic-size:none`) só nas linhas
  elegíveis; o CSS base `auto` continua o da fiel. A conta corrige
  desbloqueios que o WebKit já tenha feito sozinho antes do lote (desconta
  `altura − 48` das linhas seguintes), e não roda em `win32`.
- **Linhas largas**: a barra `scrollbar-width:thin` ocupa **13px no WebKit ×
  11px no Chromium** (medido em WKWebView e no `scrollHeight` real), o que
  deixava a linha com 291px em vez dos 293px da fiel (`314 − padding 10 −
  barra 11`). No WebKit, o shim escopa `.model-pop .model-list{padding-right:4px}`
  para repor os 293px sem tocar em `casca-real/src`; a fiel e o porte agora
  medem linha `[777,…,293,…]`.

### Medidas finais por posição e tema (fiel × porte, rodada 2)

`scrollTop/scrollHeight/clientHeight/maxScrollTop`, visíveis, e **CAIXA > 1 px**
no recorte visível (caixa do listbox) e no escopo total do popover. O recorte
visível usa a caixa do listbox e exclui o contêiner `role=group`. Dumps, PNGs
e relatórios em `capturas-opencode-popover-rolagem/r2/` (fiel e porte, mesmas
92 linhas `role=option` = 1 “Automático” + 90 modelos + a selecionada em
Recentes; PNGs 2200×1400).

| Tema | Posição | Fiel (st/sh/ch/max, vis) | Porte (st/sh/ch/max, vis) | CAIXA visível | CAIXA total (fiel→porte) |
|---|---|---|---|---|---|
| claro | topo | 0/4732/347/4385, vis 6 | 0/4732/348/4384, vis 6 | 0 | 0 → **0** |
| claro | y1200 | 1200/4780/347/4433, vis 7 | 1200/4780/348/4432, vis 7 | 0 | 0 → **0** |
| claro | y2400 | 2400/5148/347/4801, vis 7 | 2400/5148/348/4800, vis 7 | 0 | 0 → **0** |
| claro | y3600 | 3600/5324/347/4977, vis 7 | 3600/5324/347/4977, vis 7 | 0 | 0 → **0** |
| claro | fim | 5041/5388/347/5041, vis 6 | 5041/5388/347/5041, vis 6 | 0 | 0 → **0** |
| escuro | topo | 0/4732/347/4385, vis 6 | 0/4732/348/4384, vis 6 | 0 | 0 → **0** |
| escuro | y1200 | 1200/4780/347/4433, vis 7 | 1200/4780/348/4432, vis 7 | 0 | 0 → **0** |
| escuro | y2400 | 2400/5148/347/4801, vis 7 | 2400/5148/348/4800, vis 7 | 0 | 0 → **0** |
| escuro | y3600 | 3600/5324/347/4977, vis 7 | 3600/5324/347/4977, vis 7 | 0 | 0 → **0** |
| escuro | fim | 5041/5388/347/5041, vis 6 | 5041/5388/347/5041, vis 6 | 0 | 0 → **0** |

- **Comparador (`r2/resumo.json`)**: 10 posições; **0 CAIXA** no escopo total
  (0 nas 10) e **0 CAIXA** no recorte visível; `posicoesComAlturaRolavelDiferente=0`
  e `posicoesComFimDiferente=0` (`fimOk=true` nos dois temas; última linha
  `[777,…,293,64]` idêntica). As 935 falhas restantes não são CAIXA: 92
  `ESTILO` por posição (o mesmo `display` de motor em `.model-row-note`:
  `flow-root` no Chromium × `-webkit-box` no WebKit; 5/7/6/6/6 visíveis) e,
  só no claro desta captura, 2 `ATTR` + 1 `TEXTO` do aviso “Pode ter saído do
  plano gratuito” (lista ao vivo do Zen: a fiel buscou, o porte em prova
  isolada não consulta rede por decisão da fase-1 `SUMMA_NATIVO_SEM_REDE=1`).
  No escuro o total é 92 `ESTILO` por posição.
- **Antes × depois**: na rodada 1 o porte tinha 636/400/376/184/49 CAIXA no
  escopo total por posição e até 40/30/4 no visível; nesta rodada todos os
  10 pontos ficam em **0 CAIXA** no total e no visível, com o mesmo
  `scrollHeight`/`scrollTop`/fim. A diferença de `clientHeight` (348 × 347 nos
  três primeiros pontos) é arredondamento inteiro do WebKit; as caixas
  ficam dentro da tolerância de 1px e o `scrollHeight`/fim são exatos.
- **Recaptura sem anel de foco**: conferido nas métricas da fiel desta rodada
  (5 posições × 2 temas): `buscaFocada=false`, `foco=body`, `focoVisivel=0`;
  no porte `foco=section#chat`, `fv=0` em todas. O harness do porte usa
  clique real de mouse na fração estável do chip (0,9132; 0,9143; nunca
  AXPress na busca), reabre o popover após o assentamento do chip (âncora
  final igual à fiel) e recupera connect frio pelo botão real “Chamar o
  tutor” sem enviar prompt. Seed do porte usa `modelRecents` indexado pelo
  motor (`opencode`) com o modelo da prova; sem isso o grupo Recentes sumia
  e o popover rolava até o modelo no fundo, materializando linhas no caminho.

### Gates da rodada 2 (saídas reais)

- `node --test tests/casca-opencode-popover-rolagem.test.mjs`: **6/6 pass,
  0 fail** (gate win32, derivação 11px→14.5px e 6 tamanhos, materialização em
  lote/correção WebKit, DOM idempotente, allowlist/despacho da sonda, recorte
  visível).
- `npm test` (bash, inteiro): **tests 986, suites 9, pass 983, fail 0,
  cancelled 0, skipped 3**.
- `npm run check`: `check: sintaxe ok em 386 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Rust do alvo pela trava (`cargo test --offline --release --lib
  test_costuras_inertes`): **9 passed; 0 failed; 346 filtered out**.
- Gerador 2×: `gerar-shim-casca: shim inalterado
  (sha256-ypxGJBmvssOoqMvNE21D/1gR4Qtbkm1sMHpgilMNYPM=)`;
  `casca.html` sha256 `095875d0a37a659837df8a086f5372141d3d0bb2cf36632b344257145d588fac`;
  `shim-boot.mjs` `e6eca703025dd437016d1078ce6b4d1b484f580ffbcacf66e01488d184323ff3`;
  `modelos-rolagem-shim.mjs` `4a5c16181e9e30fe71edf7ed4fcf1098bd59d674b99e9531ead834e9badcc644`.

### Cópia apagada, auth e limpeza

- Cópia `/Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem-copia-16kGVR`
  (continha os `.app` da rodada 2, runtimes e o `opencode.db` copiado)
  apagada com `rm -rf` (`rm_exit=0`, 17:32–17:36); `ls -ld` depois:
  `No such file or directory` (`copia_inexistente=sim`). Prova completa em
  `capturas-opencode-popover-rolagem/r2/limpeza-prova.txt`; bases
  `iso-custo-zero-rolagem-8MLmO7`/`BIelj4` e `src-tauri/target`/`dist`
  removidos; nenhum processo nosso vivo (só os quatro serves do OpenCode do
  Lucas, PIDs 27840/76726/90596/86105, intocados).
- `~/.local/share/opencode/auth.json` só por `stat`, nunca lido/imprimido:
  antes e depois da limpeza **2316 bytes, mtime_ns 1789229617905086667**
  (idênticos).
- Disco final: `/` com **47.087.228 KiB livres** (piso 28.311.896 KiB
  atendido).

### Lacunas / DECISÃO para o Duet

1. Permanecem 92 falhas `ESTILO` de motor por posição (`.model-row-note`
   `display: flow-root` × `-webkit-box`; 5–7 visíveis por posição), já
   registradas nas rodadas anteriores; **0 CAIXA** em todo o escopo e no
   recorte visível. Proposta: aceitar como meta desta fatia “0 CAIXA > 1px nas
   linhas visíveis e fora da vista, mesma altura rolável e mesmo fim” — foi
   atingido 10/10 posições.
2. O aviso “Pode ter saído do plano gratuito” é intermitente na fiel (lista
   pública do Zen, rede/timeout de 4 s) e o porte em prova isolada não
   consulta a rede por decisão da fase-1 (`SUMMA_NATIVO_SEM_REDE=1`): na
   captura final a fiel clara tinha o aviso (2 ATTR + 1 TEXTO) e a escura
   não; o porte não tem em nenhum dos temas. Não é CAIXA e não é decidido
   aqui.
3. No topo/y1200/y2400 o `clientHeight` inteiro do WebKit dá 348 contra 347
   da fiel (caixa 1px dentro da tolerância; `scrollHeight`, `scrollTop` e
   `fim` exatos); o `maxScrollTop` acompanha essa diferença de 1px.
4. O catálogo vivo variou entre 90 modelos/6 provedores no `/api/model` da
   cópia e 124/4 no connect da fiel; o popover renderizou as mesmas 92 linhas
   `role=option` (1 “Automático” + 90 modelos + a selecionada em Recentes)
   nos dois lados e temas na captura final. O preço/estado grátis do `opencode-go/subq-savant-1.4-free` deve
   ser re-conferido em nova prova `custo-zero.json` a cada rodada.

### Commit

- Código, módulo, casca gerada, scripts, testes e capturas/provas da rodada 2:
  `ce2bb711` (local, sem push, sem trailer). Este documento entra no commit
  de fechamento seguinte da mesma branch.

## Rodada 3 (16/12/2026)

Trabalho só nesta worktree (`t3/opencode-popover-rolagem`, partindo de
`a465cc45`, sem descartar nada); `casca-real/src`, `ESTADO.md` e `PARIDADE.md`
intocados; sem subagentes, stash, push ou trailer. **Estado travado**: popover
de modelos com busca vazia, ponteiro fora da janela, tema claro e escuro,
mesmo modelo grátis de custo zero da prova viva
`capturas-opencode-popover-rolagem/r3/custo-zero.json`
(`opencode-go/subq-savant-1.4-free`, `cost.input=0`, `output=0`,
`cache.read=0`, `write=0`, `custoZero=true`; catálogo de **96 modelos em 6
provedores** na cópia isolada). Nenhum prompt enviado.

### 1. Observer só com o popover aberto (sem observer no body)

Em `casca-real/modelos-rolagem-shim.mjs`, o ciclo agora intercepta a atribuição
de `.hidden` no próprio `#model-pop` (o fluxo real de `openPop`/
`closeTutorPops` em `tutor-header.mjs` abre/fecha por `.hidden`), sem
`MutationObserver` no `document.body`. Ao abrir, liga um `MutationObserver`
**no nó `#model-pop .model-list`**, um listener de `scroll` nessa lista e um
de `resize` na janela; ao fechar, desconecta o observer, remove os dois
listeners e cancela rAF pendente. Abrir já aberto não duplica nada; ciclos
repetidos não vazam.

- **Antes (vermelho real)**: com o módulo antigo restaurado temporariamente,
  `node --test --test-name-pattern='ciclo do popover'
  tests/casca-opencode-popover-rolagem.test.mjs` → `pass 0 / fail 1`
  (`AssertionError [ERR_ASSERTION]: abertura 1: exatamente um observer ativo`,
  `0 !== 1`); o módulo novo foi restaurado em seguida
  (`logs/vermelho-ciclo-r3.log`).
- **Depois (verde)**: o teste novo
  `ciclo do popover: fechado não tem observer nem listener de rolagem/resize;
  abrir liga, fechar desliga sem vazar` passa em **7/7** da fatia, provando:
  fechado = 0 observers e 0 listeners de `scroll`/`resize`; abrir = 1 observer
  no nó da lista (não no body) + 1 de cada listener; fechar = observer
  desconectado e listeners removidos; 3 ciclos = 3 observers criados e todos
  desconectados, sem acúmulo; abrir duas vezes já aberto mantém 1 e 1.

### 2. `padding-right:4px` só no macOS (`darwin`)

A regra `.model-pop .model-list{padding-right:4px}` entrou apenas quando
`plataforma === 'darwin'`; `linux` (WebKitGTK) continua recebendo a
materialização por proximidade e o `line-height` derivado do título, mas sem
o padding (fica `[~]` até medir a barra lá); `win32` segue fora pelo gate de
motor. O teste da fatia confere o `<style>` em `darwin` (com padding),
`linux` (sem padding, com o resto) e `win32` (nada inserido).

### 3. Corte de texto nas capturas (`display flow-root × -webkit-box`)

Medição no DOM vivo das capturas r3 pela mesma função nos dois lados
(`medirTextoLinhasModelos`, em `casca-real/modelos-rolagem-shim.mjs`):
`Range.getClientRects` por linha visível do listbox dá o número de linhas
renderizadas e overflow/`-webkit-line-clamp` dá a elipse, no nome e na nota.
Tabela completa (resumo + por linha do modelo) em
`capturas-opencode-popover-rolagem/r3/tabela-corte-texto.md`; dados em
`capturas-opencode-popover-rolagem/r3/texto-resumo.json`.

| Tema | Posição | Visíveis (fiel/porte) | Nome 1 linha (fiel/porte) | Nome com elipse (fiel/porte) | Nota 1 linha (fiel) | Nota 2 linhas (fiel) | Nota com elipse (fiel/porte) | Títulos iguais | Divergências de corte |
|---|---|---|---|---|---|---|---|---|---|
| claro | topo | 5/5 | 5/5 | 0/0 | 5 | 0 | 0/0 | sim | 0 |
| claro | y1200 | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| claro | y2400 | 8/8 | 8/8 | 0/0 | 8 | 0 | 0/0 | sim | 0 |
| claro | y3600 | 7/7 | 7/7 | 0/0 | 1 | 6 | 0/0 | sim | 0 |
| claro | fim | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| escuro | topo | 5/5 | 5/5 | 0/0 | 5 | 0 | 0/0 | sim | 0 |
| escuro | y1200 | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| escuro | y2400 | 8/8 | 8/8 | 0/0 | 8 | 0 | 0/0 | sim | 0 |
| escuro | y3600 | 7/7 | 7/7 | 0/0 | 1 | 6 | 0/0 | sim | 0 |
| escuro | fim | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |

- **Resultado**: 10 posições, **0 divergências de corte**, mesmos textos de
  nome/nota e mesmas quebras (1 ou 2 linhas) em 100% das linhas visíveis dos
  dois lados. Nas linhas visíveis dessas 5 posições nenhum nome/nota chegou à
  elipse (0/0); a diferença de `display` computado da nota
  (`flow-root` × `-webkit-box`) não mudou o corte visível. O comparador de
  texto sai 1 se qualquer linha divergir (`comparar-texto-opencode-popover-rolagem.mjs`).
- **Pares para o Duet (2 pares fiel × porte, posição topo, PNG 2200×1400)** em
  `capturas-opencode-popover-rolagem/r3/pares-duet/`:
  - claro: `par-claro-fiel.png` × `par-claro-porte.png`
  - escuro: `par-escuro-fiel.png` × `par-escuro-porte.png`
  (`LEIA.txt` no mesmo diretório).

### 4. Aviso do Zen travado na mesma resposta gravada

- **Causa**: em r2 a fiel consultava a lista pública do Zen ao vivo e o porte
  isolado não consultava rede (`SUMMA_NATIVO_SEM_REDE=1`), então o aviso “Pode
  ter saído do plano gratuito” aparecia só na fiel no tema claro (2 `ATTR` + 1
  `TEXTO` em `model-opt-83`).
- **Trava do estado**: a resposta pública `GET
  https://opencode.ai/inference/v1/models` foi gravada uma vez antes da
  captura em `capturas-opencode-popover-rolagem/r3/zen-models.json` (130 ids,
  10 `*-free`, sha256 `0438da57f6e18af0a745af3137a7e0b660a44f8779236ab165e33c30b0aee8ec`;
  resumo em `r3/zen-prova.json`). A fiel recebeu exatamente esse corpo por um
  patch temporário de `fetch` no processo principal (`NODE_OPTIONS=--require`,
  apontando `SUMMA_NATIVO_ZEN_PROVA`), criado na base isolada e apagado com
  ela; o porte recebeu o mesmo arquivo por `SUMMA_NATIVO_ZEN_PROVA` em
  `casca_zen_ao_vivo`/`zen_ao_vivo_do_arquivo_prova` (Rust só lê o arquivo no
  ramo já sem rede do isolamento; teste Rust novo
  `zen_da_prova_le_a_resposta_gravada_sem_rede` passou). Nenhum critério ou
  tolerância do comparador foi alterado.
- **Antes (r2, claro, `model-opt-83`)**: fiel `title="1 mi · raciocínio · Sem
  informação de privacidade · Pode ter saído do plano gratuito"` × porte
  `title="1 mi · raciocínio · Sem informação de privacidade"` (2 `ATTR` + 1
  `TEXTO`).
- **Depois (r3, claro e escuro, `model-opt-89`)**: os dois lados veem a mesma
  resposta e o mesmo aviso: `title="1 mi · raciocínio · Sem informação de
  privacidade · Pode ter saído do plano gratuito"` na fiel **e** no porte;
  `r3/resumo.json` tem **0 `ATTR` e 0 `TEXTO`** nas 10 posições
  (`titulosIguais=true` em todas) — a diferença sumiu.
- `clientHeight` (item 5): nesta rodada todos os 10 pontos mediram
  **347 × 347** (fiel = porte); o 348×347 aceito pelo Duet nem aparece mais.

### Tabela final de diferenças por posição e tema (r3)

`scrollTop/scrollHeight/clientHeight/maxScrollTop`, visíveis (contagem do
`metricas`, inclui a linha “Automático” quando visível), **CAIXA > 1 px** no
recorte visível e no escopo total, e falhas por categoria. Dumps, métricas,
PNGs e relatórios em `capturas-opencode-popover-rolagem/r3/`.

| Tema | Posição | Fiel (st/sh/ch/max, vis) | Porte (st/sh/ch/max, vis) | CAIXA visível | CAIXA total | Falhas escopo (ESTILO) | Falhas visíveis (ESTILO) | fimOk |
|---|---|---|---|---|---|---|---|---|
| claro | topo | 0/5100/347/4753, vis 6 | 0/5100/347/4753, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 5 | — |
| claro | y1200 | 1200/5132/347/4785, vis 6 | 1200/5132/347/4785, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 6 | — |
| claro | y2400 | 2400/5404/347/5057, vis 8 | 2400/5404/347/5057, vis 8 | 0 | 0 | 98 (97 display + 1 background-color) | 7 | — |
| claro | y3600 | 3600/5628/347/5281, vis 7 | 3600/5628/347/5281, vis 7 | 0 | 0 | 98 (97 display + 1 background-color) | 7 | — |
| claro | fim | 5409/5756/347/5409, vis 6 | 5409/5756/347/5409, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 6 | true |
| escuro | topo | 0/5100/347/4753, vis 6 | 0/5100/347/4753, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 5 | — |
| escuro | y1200 | 1200/5132/347/4785, vis 6 | 1200/5132/347/4785, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 6 | — |
| escuro | y2400 | 2400/5404/347/5057, vis 8 | 2400/5404/347/5057, vis 8 | 0 | 0 | 98 (97 display + 1 background-color) | 7 | — |
| escuro | y3600 | 3600/5628/347/5281, vis 7 | 3600/5628/347/5281, vis 7 | 0 | 0 | 98 (97 display + 1 background-color) | 7 | — |
| escuro | fim | 5409/5756/347/5409, vis 6 | 5409/5756/347/5409, vis 6 | 0 | 0 | 98 (97 display + 1 background-color) | 6 | true |

- **`r3/resumo.json`**: 10 posições; escopo total **980 falhas, 0 CAIXA**;
  recorte visível **62 falhas, 0 CAIXA**; `altura diferente em 0`; `fim
  diferente em 0`. Todas as falhas são `ESTILO` de motor já registradas:
  97 `display: flow-root` × `-webkit-box` em `.model-row-note` + 1
  `background-color` oklab com diferença de precisão do motor por posição
  (no recorte visível só as `display`, 5–7 por posição). **0 `ATTR`, 0
  `TEXTO`, 0 `CAIXA`** em todo o escopo.
- A primeira captura do porte claro teve um ajuste transitório de scroll
  anchoring no `fim` (`st=5369`); a recaptura fechou `st=5409`, igual à fiel e
  ao porte escuro.

### Gates (saídas reais)

- `node --test tests/casca-opencode-popover-rolagem.test.mjs`: **7/7 pass,
  0 fail** (inclui ciclo do popover e gate darwin/linux/win32).
- `node --test tests/casca-estrutural.test.mjs`: **20/20 pass, 0 fail**.
- `node --test tests/casca-tutor.test.mjs`: **23/23 pass, 0 fail**.
- `node --test tests/casca-tutor-pre-mono.test.mjs`: **7/7 pass, 0 fail**.
- `node --test tests/casca-altura-linha.test.mjs`: **5/5 pass, 0 fail**.
- `npm test` inteiro em bash: **tests 994, suites 9, pass 991, fail 0,
  cancelled 0, skipped 3, todo 0**.
- `npm run check`: `check: sintaxe ok em 391 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Rust pela trava (`../../comum/pesado.sh cargo test --offline --release --lib
  test_tutor::zen_da_prova`): `test tutor::test_tutor::zen_da_prova_le_a_resposta_gravada_sem_rede ... ok`,
  `1 passed; 0 failed; 356 filtered out`. Build de captura só `.app` por
  `../comum/pesado.sh ... --bundles app`, assinado com “Learning Canvas Code
  Signing”, copiado para a cópia isolada e apagado com ela.
- Gerador 2×: `gerar-shim-casca: shim inalterado
  (sha256-gU9bu/SFvhu7v7WqviVOOMd4TfM9xdS2yUdb7gdDNZk=)` nas duas passagens;
  `casca.html` sha256 `0f3e88bc74c7b5b1ea98866dc66dd7a0104bf26c354a3546eccd1dc8b6f7e924`;
  `shim-boot.mjs` `3c3b5fe259ead4bb4220b67ca8b03b5419aad7954e4591edb3119f14f9bb4909`;
  `modelos-rolagem-shim.mjs` `fe5a2049585025a7f06f3d0303aa36d7be7523fe69eeff5893fd0f9e6d0d88bf`.

### Cópia apagada, auth e limpeza

- Cópia `/Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem-copia-L8IA`
  (continha `Summa-r3.app`, os runtimes das bases fiel/porte, o `opencode.db`
  copiado, `zen-models.json` e o patch de fetch) apagada com `rm -rf`
  (`rm_exit=0`, 19:57:06–19:57:37); `ls -ld` depois: `No such file or
  directory` (`copia_inexistente=sim`). Prova em
  `capturas-opencode-popover-rolagem/r3/limpeza-prova.txt`.
- `~/.local/share/opencode/auth.json` só por `stat` (nunca lido/imprimido):
  antes e depois **2316 bytes, mtime_ns 1789229617905086667** (idênticos).
- Nenhum processo nosso vivo (`.app`, `Electron`, scripts, `opencode serve`
  da cópia); os serves do Lucas/ambiente (PIDs 27840, 51579, 57502, 90596)
  seguem vivos e intocados. `src-tauri/target` e `dist` locais removidos.
- Disco final: `/` com **45.392.876 KiB livres** (piso 15 GB atendido).

### Lacunas / DECISÃO para o Duet

1. `padding-right:4px` ficou só em `darwin`; em `linux` (WebKitGTK) a medida
   da barra fina continua `[~]` (não medido neste Mac), como o pedido previu.
2. Nas 5 posições × 2 temas, as linhas visíveis não atingiram elipse em
   nenhum dos lados (0/0): o corte observado é só de quebra (1 ou 2 linhas),
   idêntico nos dois motores. A linha com nota mais longa (aviso do Zen,
   `model-opt-89`) tem `title` idêntico nos dois lados no escopo total, mas
   cai fora dessas 5 janelas de rolagem; se o Duet quiser uma captura com
   elipse visível, seria preciso incluir uma posição extra.
3. Restam 98 falhas `ESTILO` por posição (97 `display` de motor em
   `.model-row-note` + 1 `background-color` oklab com diferença de precisão),
   com **0 CAIXA**, **0 `ATTR`**, **0 `TEXTO`**; não decido aceite.
4. O catálogo vivo variou nesta rodada (`/api/model` 96 modelos/6 provedores;
   connect da fiel 175/3), e o popover renderizou as mesmas 98 linhas
   `role=option` (1 “Automático” + 97 linhas de modelo) nos dois lados e
   temas; a prova `custo-zero.json` deve ser refeita a cada rodada.

### Commit

- Código, módulo, casca gerada, Rust, scripts, testes, capturas e provas da
  rodada 3: ``2b3debf71191e3a33a623d4967a01ca054235020`` (local, sem push, sem trailer). Este documento entra
  em commit de fechamento próprio na mesma branch.

## Rodada 4 (16/12/2026)

Trabalho só nesta worktree (`t3/opencode-popover-rolagem`, base `264db558`);
`casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/build-macos-assinado.sh`
e `.github/workflows/summa-nativo-tauri-builds.yml` intocados. Sem subagentes,
stash, push ou trailer. Nenhuma captura nova: o pedido é a feature e as provas
(a)/(b).

### Feature `prova-zen` (desligada por padrão)

- **Sem feature parecida para reutilizar**: `src-tauri/Cargo.toml` só tinha
  `atualizador` e `atualizador-teste` (outra fatia); criei `prova-zen = []`,
  sem `default`.
- **`src-tauri/src/tutor.rs`**: `zen_ao_vivo_do_arquivo_prova` e a leitura de
  `SUMMA_NATIVO_ZEN_PROVA` (`zen_ao_vivo_sem_rede_da_prova`) ficam atrás de
  `#[cfg(feature = "prova-zen")]`. Sem a feature, o ramo sem rede devolve
  `None` como na fase-1 e o texto da variável não é compilado.
- **Comando do build da prova** documentado no cabeçalho de
  `scripts/provar-tauri-opencode-popover-rolagem.mjs` e no novo
  `scripts/construir-prova-opencode-popover-rolagem.sh` (pela trava, só
  `.app`, piso 15 GB):

  ```sh
  CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" \
  CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" \
  sh scripts/construir-prova-opencode-popover-rolagem.sh
  # equivale a, em summa-nativo/tauri:
  # ../comum/pesado.sh ./node_modules/.bin/tauri build --features prova-zen \
  #   --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' \
  #   --bundles app
  ```
- `build-macos-assinado.sh` e o workflow seguem sem citar `prova-zen`
  (guarda no teste JS da fatia).

### (a) testes Rust pela trava (com e sem a feature)

- **Sem a feature** (`CARGO_HOME=... CARGO_TARGET_DIR=... ../comum/pesado.sh
  cargo test --manifest-path src-tauri/Cargo.toml --offline --release --lib
  test_tutor::zen`):

  ```
  running 2 tests
  test tutor::test_tutor::zen_ao_vivo_so_fica_sem_rede_com_o_marcador_do_isolamento ... ok
  test tutor::test_tutor::zen_sem_a_feature_devolve_none_mesmo_com_arquivo_de_prova_valido ... ok
  test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 355 filtered out
  ```

  O teste sem a feature grava um arquivo Zen válido, põe
  `SUMMA_NATIVO_SEM_REDE=1` e `SUMMA_NATIVO_ZEN_PROVA=<arquivo>` e chama
  `casca_zen_ao_vivo()` → `None`. Log:
  `capturas-opencode-popover-rolagem/r4/logs/cargo-test-sem-feature.log`.

- **Com a feature** (`... cargo test ... --features prova-zen`):

  ```
  running 3 tests
  test tutor::test_tutor::zen_ao_vivo_so_fica_sem_rede_com_o_marcador_do_isolamento ... ok
  test tutor::test_tutor::zen_da_prova_le_a_resposta_gravada_sem_rede ... ok
  test tutor::test_tutor::zen_da_prova_pelo_comando_le_arquivo_com_sem_rede ... ok
  test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 355 filtered out
  ```

  Log: `capturas-opencode-popover-rolagem/r4/logs/cargo-test-com-feature.log`.

### (b) release real sem a feature × binário da prova com a feature

- **Release normal (sem feature) pela trava**, como a suíte:

  ```sh
  ../comum/pesado.sh ./node_modules/.bin/tauri build \
    --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' \
    --bundles app
  ```

  Log `capturas-opencode-popover-rolagem/r4/logs/build-release-normal.log`;
  `.app` copiado para pasta temporária própria logo após o build. Binário
  `Summa-normal.app/Contents/MacOS/summa-nativo-tauri` (26.909.600 B, sha256
  `e1816f5ffb0fc19a17e352f6a6b316a0427232689de71d91a53e45bb212a439d`):

  ```
  strings -a | grep -c SUMMA_NATIVO_ZEN_PROVA: 0
  grep -a -c SUMMA_NATIVO_ZEN_PROVA: 0
  controle strings -a | grep -c SUMMA_NATIVO_SEM_REDE: 1
  ```

- **Binário da prova com a feature**, pelo
  `scripts/construir-prova-opencode-popover-rolagem.sh` (log
  `capturas-opencode-popover-rolagem/r4/logs/build-com-feature.log`; o cargo
  compilou `--features prova-zen,tauri/custom-protocol`): binário
  `Summa-prova-zen.app/Contents/MacOS/summa-nativo-tauri` (26.915.216 B, sha256
  `c3934d1474c641619cb433bbacfd5456c26d0c91184aab97fb3cdb7d5ce2320e`):

  ```
  strings -a | grep -c SUMMA_NATIVO_ZEN_PROVA: 1
  strings -a | grep SUMMA_NATIVO_ZEN_PROVA (linhas):
  base http://127.0.0.1:<porta> (loopback)SUMMA_NATIVO_ZEN_PROVAtentativacasca-tutor-sse-quedaoverflow when adding durationscasca-tutor-sse-fimcasca_legado_ler_base64
  controle strings -a | grep -c SUMMA_NATIVO_SEM_REDE: 1
  ```

- Saídas completas em
  `capturas-opencode-popover-rolagem/r4/logs/prova-b-normal.txt` e
  `capturas-opencode-popover-rolagem/r4/logs/prova-b-feature.txt`; as duas
  cópias `.app` temporárias foram apagadas (`temp_restante=nao`).

### Gates (saídas reais)

- `node --test tests/casca-opencode-popover-rolagem.test.mjs`: **8/8 pass,
  0 fail** (o 8º é `prova do Zen: feature prova-zen é opt-in e só o build da
  prova a liga pela trava`).
- `npm test` inteiro em bash (`/bin/bash -c 'npm test'`): **tests 1008,
  suites 9, pass 1005, fail 0, cancelled 0, skipped 3, todo 0** (log
  `capturas-opencode-popover-rolagem/r4/logs/npm-test-bash.log`).
- `npm run check`: `check: sintaxe ok em 393 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `gerar-shim-casca: shim inalterado
  (sha256-gU9bu/SFvhu7v7WqviVOOMd4TfM9xdS2yUdb7gdDNZk=)` nas duas passagens
  (`capturas-opencode-popover-rolagem/r4/logs/gerador-r4.log`).

### Limpeza e estado

- Pasta temporária da prova (com os dois `.app`) removida;
  `summa-nativo/tauri/dist` local removido; nenhum processo nosso vivo
  (`pesado.sh`, `tauri`, `cargo`, `npm test`, scripts) ao fim; o build de outra
  fatia (`xournal-captura-real`) segue intocado.
- `~/.local/share/opencode/auth.json` só por `stat` (nunca lido/imprimido):
  **2316 bytes, mtime_ns 1789229617905086667** (idêntico ao início).
- Disco final: `/` com **46.119.580 KiB livres** (piso 15 GB / 14.648.438 KiB
  atendido).

### Lacunas / nota

- A prova (b) usou o release normal `--bundles app` pela trava (regra de build
  de prova do Mac, sem `.dmg`), não o `build-macos-assinado.sh` completo; este
  e o workflow do CI não foram editados e seguem sem a feature.
- O lado fiel (`capturar-153-opencode-popover-rolagem.mjs`) é Electron e não usa
  cargo feature; segue com o patch de `fetch` por `SUMMA_NATIVO_ZEN_PROVA`.

### Commit

- Código, script, teste, logs e provas da rodada 4:
  `c9fc7dd4e1cab598062792a96a424cedb7422a1f` (local, sem push, sem trailer).
  Este documento entra em commit de fechamento próprio na mesma branch.
