# RESULTADO — Lógica de restauração de janela multimonitor virtual

Fatia `janela-multimonitor-virtual` (decisão Lucas 15:07, fatia D).
Item 1 da PARIDADE (geometria de janela do SO, B.9) segue `[~]` até o
teste do Lucas com monitores físicos — esta fatia não o fecha. O que
ela entrega é a lógica pura de restaurar posição/tamanho/tela provada
por testes automatizados nos cenários virtuais, com as divergências
do porte corrigidas onde a fiel 1.5.3 manda diferente.

Base `8ad6ec0`, branch `t3/janela-multimonitor-virtual`, worktree
`/Volumes/Hd 1tb/summa-slices/janela-multimonitor-virtual`. Fiel lida
só leitura em `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`
(a árvore é plana: `lib.cjs` na raiz, não em `desk/`).

- 2026-12-15 18:02 — Leitura do pedido, de `regras-comuns.md`, de
  `summa-nativo/REGRAS.md`, do porte e da fiel. Mapeamento fiel×porte
  abaixo.
- 2026-12-15 18:05 — Testes dos seis cenários escritos em
  `src-tauri/src/geometria_multimonitor_testes.rs` (módulo
  `testes_multimonitor_virtual`), valores esperados tirados dos
  testes da fiel. Rodada vermelha lançada pela trava
  (`comum/pesado.sh`, HOME temporário no cargo); duas tentativas
  morreram por ambiente antes de compilar (HOME temporário sem
  `RUSTUP_HOME`; `Cargo.toml` só em `src-tauri/`), a terceira entrou
  na fila da trava atrás de um build de outra fatia.
- 2026-12-15 18:39 — Vermelho confirmado (12 erros `E0425`); correções
  aplicadas em `geometria.rs`/`lib.rs`.
- 2026-12-15 18:54 — Verde: geometria 35/0, janela 24/0, JS
  adjacentes 35/35 e 22/22, `check` e `verify:fidelidade` ok.

## 1. Fontes fiel × porte

| Papel | Fiel 1.5.3 (só leitura) | Porte (`summa-nativo/tauri/src-tauri/src/`) |
|---|---|---|
| Altura da barra de título | `lib.cjs:48` `TITLEBAR_HEIGHT=32`; `:50-56` `titleBarVisible` (metade da faixa na área útil) | `geometria.rs:29` `ALTURA_TITULO`; `:36-45` `titulo_visivel` — idêntico |
| Lugar no boot | `lib.cjs:64-77` `placeWindow` (externo primeiro; salvo só manda na tela alvo com a barra visível; senão offset 20 e clamp 1600×1020 / piso 900×650; sem tela só `{width,height}`) | `geometria.rs:51-73` `colocar`; `:93-114` `indice_alvo`/`colocar_com_fichas`; borda em `lib.rs:1168-1236` `colocar_janela` |
| Escolha da tela | `lib.cjs:66-67` (find `internal===false`, senão `id!==primaryId`; alvo = externo, senão interno, senão primário, senão primeiro) | `geometria.rs:93-105` `indice_alvo`/`ficha_externa` — espelho exato; marca `internal` só no macOS (`lib.rs:1096-1162`), fora dele `None` e vale o fallback |
| Bounds sanados | `desk-state-sanitize.cjs:35-41` `asBounds` (objeto, x/y/width/height finitos, tamanho positivo) | `geometria.rs:168-178` `limites_do_valor`; `:184-192` `ler_guardados_do_estado`/`bounds_do_estado` (mesma chave `bounds` do estado) |
| O que se salva | `course-state-host.cjs:146` `deskPayload`: `miniMode.windowBounds() \|\| win.getBounds() \|\| state.bounds`, a cada `persist`; `main.cjs:223` no close | `lib.rs:711-728` `limites_atuais_da_janela` funde no save (`:788-802`); espelho `janela-limites.json` em `geometria.rs:231-247` |
| Resgate em runtime | `window-display-host.cjs:45-66` `keepWindowOnDisplays` escuta `display-removed`/`display-metrics-changed` e chama `rescueBounds` (`:34-37`: visível em alguma tela fica; fora de todas, `placeWindow` na primária); mini reconcilia em `mini-mode-host.cjs:210-216`; lateral em `sidechat-window-host.cjs:226-228` | Lógica pura `geometria.rs:465-473` `resgatar_normais` (usada na saída do mini, `janela.rs:619`); **sem escuta de evento de monitor no Tauri** (ver lacunas). Lateral: `resolver_lateral` `geometria.rs:318-338`; mini: `resolver_mini` `:430-459` |
| Mini entra/sai | `mini-mode-host.cjs:160-175` (foto com `getNormalBounds()` se maximizada/tela cheia, sai do estado, encolhe) e `:189-202` (resgata, `setBounds`, remaximiza/tela cheia) | `janela.rs:528-601` `entrar_no_mini` (sai de tela cheia/maximizada antes de ler os bounds) e `:606-659` `sair_do_mini` (resgata, remaximiza, tela cheia) |
| Testes da fiel | `tests/lib.test.mjs:38-104` (placeWindow), `tests/window-display-host.test.mjs:48-98` (runtime), `tests/mini-mode-host.test.mjs:139-152` (maximizada) | `geometria.rs` inline (`testes_geometria` `:524-758`, `testes_lateral_solta`, `testes_mini`) + esta fatia |

## 2. Cenários × esperado (fiel) × obtido (porte)

Geometrias dos testes: interna `{0,0,2560,1664}` e externa
`{-1920,-292,1920,1080}` (as do autor/fiel).

1. **Tela removida (boot).** Bounds salvos no externo
   `{-1900,-272,1500,900}`, só a interna resta → renasce
   `{20,20,1500,900}` na interna (fiel: `rescueBounds`/
   `placeWindow` idem). Encosto de 20 px do monitor removido não
   reaproveita (fiel `lib.test.mjs:77-80`).
2. **Parcialmente fora.** Exatamente metade da barra visível fica
   intacta; um pixel a menos renasce; barra acima da área útil
   (`y=-40`) renasce; corpo metade fora com meia barra visível fica
   intacto (a fiel nunca clampa o corpo de quem está visível).
3. **Totalmente fora** nas quatro direções → offset 20 com o tamanho
   salvo adaptado ao teto/área.
4. **Primário trocado.** Sem marca `internal`, o alvo é o
   não-primário e troca com o primário (fiel); com a marca, o
   externo marcado é o alvo nos dois casos.
5. **Bounds inválidos/zerados.** `asBounds`/`limites_do_valor`
   recusam zero/negativo/não-finito (inclusive `1e999`) e a
   colocação cai no padrão; no cálculo direto, o zero segue o
   `saved?.width || 1600` fiel (vale o padrão, não o piso).
   Sem monitor nenhum, zero vale o reserva `{1200,800}` fiel.
6. **DPI/escala diferente.** A reconversão lógico→físico do boot usa
   a escala do **monitor alvo**, não a da janela (que nasce na
   primária) — antes, alvo externo @1.0 com janela @2.0 dobrava
   posição e tamanho.
7. **Maximizada/minimizada ao salvar.** Porte preserva os bounds
   normais do espelho (decisão deliberada, commit `f80ee87`
   "Preserva os bounds normais durante estados transitórios");
   a fiel grava o `getBounds()` corrente (o frame maximizado, se
   for o caso) e reabre nesse retângulo sem maximizar. Nos dois
   lados a janela reabre acessível; o retângulo difere (ver §5).
   No mini, os dois lados fotografam os normais e voltam a
   maximizar/tela cheia ao sair.
8. **Tela removida em runtime (lógica pura).** `resgatar_normais`
   espelha o `rescueBounds` fiel: visível em alguma tela fica
   (mesmo que não seja a primária); invisível em todas volta à
   primária pelo clamp; sem primária nomeada, fica como está.

## 3. Mudanças

- `geometria.rs` — `colocar` segue o falsy do JS no fallback (zero/
  NaN valem o padrão 1600×1020 ou o reserva 1200×800, como o
  `savedBounds?.width || 1600` de `lib.cjs:68,74-75`);
  `ler_guardados` exige tamanho finito (o `asBounds` fiel);
  funções puras novas `escala_fisica_do_alvo` (escala do alvo com
  quedas para a da janela e para 1.0) e `bounds_para_salvar`
  (matriz transitório/mini/atuais/espelho do save).
- `lib.rs` — `colocar_janela` converte pelo monitor alvo
  (`escala_fisica_do_alvo` sobre as escalas dos monitores) e não
  fixa posição quando não há monitor alvo (a fiel devolve só
  `{width,height}` e o Electron centraliza; aqui a janela fica no
  lugar da config); `limites_atuais_da_janela` passa a decidir pela
  pura `bounds_para_salvar`, sem mudar o resultado.
- `geometria_multimonitor_testes.rs` (novo) — os testes dos
  cenários acima, no padrão dos arquivos `*_testes.rs` existentes.
- `tests/casca-fatia-janela.test.mjs` — os 2 contratos de fonte do
  transitório passam a asseverar a delegação à `bounds_para_salvar`
  (mesma intenção, forma nova).
- Sem tocar `casca-real/src`, `casca.html`, `ESTADO.md`/`PARIDADE.md`.

## 4. Testes e gates

Tudo pela trava `comum/pesado.sh` (um pesado por vez; a máquina é
compartilhada e a fila da trava ditou o ritmo), com
`HOME` temporário no cargo, `RUSTUP_HOME` real,
`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` e
`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`.
Carga na largada: 2,57 (1 min); `df -k /` com 49.877.432 KiB livres.

- **Vermelho (real):** `cargo test --manifest-path src-tauri/Cargo.toml multimonitor`
  falhou a compilação com 12 erros `E0425` — `escala_fisica_do_alvo`
  e `bounds_para_salvar` ainda não existiam (as asserções de
  comportamento dos testes novos só puderam rodar depois do verde).
- **Verde geometria:** `cargo test ... geometria` →
  `35 passed; 0 failed; 308 filtered out` (inclui os 9 testes novos
  de `testes_multimonitor_virtual` e não quebra nenhum dos
  `bounds`/`placeWindow` existentes).
- **Verde janela (adjacente):** `cargo test ... janela` →
  `24 passed; 0 failed` (`testes_janela` + `testes_revisor_janela`).
- **JS adjacentes/guardas:** `node --test tests/casca-fatia-janela.test.mjs tests/guardas-ci.test.mjs`
  → 35 pass / 0 fail (após atualizar 2 contratos de fonte para a
  delegação à pura `bounds_para_salvar`; a intenção — transitório
  usa o espelho — segue asseverada e agora também provada em Rust).
  `casca-b9` + `casca-b11-r6-minimode` → 22 pass / 0 fail (precisaram
  de `npm ci` pela trava: a worktree nasce sem `node_modules`).
- **Gates:** `npm run check` → `sintaxe ok em 337 arquivos`;
  `npm run verify:fidelidade` → `ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu)`.
- **Não rodado aqui** (roda completo no CI): suíte inteira
  `npm test`, `cargo test` sem filtro, `test:janela` (GUI). Nada de
  `casca.html` foi tocado.

## 5. Lacunas honestas

- **Teste físico do Lucas (item 1 segue `[~]`):** nada aqui abre
  janela em monitores físicos nem no GUI Win/Linux. O provado é a
  lógica pura com a lista de monitores/escalas injetada.
- **Resgate em runtime sem evento:** o Tauri não expõe evento de
  remoção/troca de monitor equivalente ao `screen` do Electron;
  o porte não tem o `keepWindowOnDisplays`/reconcile do mini/
  guarda da lateral em tempo real. A lógica pura do resgate está
  provada (`resgatar_normais`/`resolver_mini`/`resolver_lateral`),
  mas ligar a evento de SO fica para quando houver superficie de
  prova (teste físico/plataforma).
- **DPI no mini e na lateral:** o boot usa a escala do alvo; o mini
  converte pela escala da janela (`janela.rs` `entrar_no_mini`/
  `sair_do_mini`) e a lateral usa tamanhos lógicos do builder —
  com mini salvo noutro monitor de escala diferente, a conversão
  pode desviar. Não provado aqui (sem monitores físicos).
- **Frame lógico por monitor:** as áreas úteis são lógicas por
  monitor (físico/escala daquele monitor); bounds salvos noutro
  monitor de escala diferente só valem na tela alvo — fora dela
  vale o tamanho adaptado, como na fiel, mas em outra moldura
  lógica. Sem prova física.
- **Maximizada ao salvar diverge da fiel** (retângulo salvo: normais
  do porte × frame corrente da fiel), por decisão deliberada do
  porte em `f80ee87`. Acessibilidade igual nos dois lados.

## 6. Hash e disco

Código no commit local `18a256ff5bdbc4c8053090be2f3d42b27a29d0a7`
("janela multimonitor virtual: escala do alvo, bounds zerados fieis
e matriz de save provada", sem push, sem trailer); este RESULTADO
entra no commit seguinte sobre ele. `df -k /` final: 49.425.448 KiB
livres (≥ 28.311.896 KiB exigidos).
