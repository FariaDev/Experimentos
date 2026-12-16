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
