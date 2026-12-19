# RESULTADO — dossiê de causa única: barra de rolagem clássica no Linux/WebKitGTK (`GTK_OVERLAY_SCROLLING=0`)

19/12/2026. Fatia `scrollbar-classica-linux-dossie` (branch `t3/scrollbar-classica-linux-dossie`,
base `7fea6fcd` = `origin/t3/tutor-linux-pre-lh-fiel-json`; Duet 19/12 19:2x, item 3).
**Sem código de app**: `casca-real/`, `src-tauri/` e `casca.html` intocados; `darwin`/`win32`
byte-idênticos. Sem merge na `fase-1`; **sem dispatch** — o experimento fica pronto e pushado
para a orquestradora disparar (`[skip ci]` no commit; nenhum push paga os passos novos).

## 1. Hipótese (causa única)

No Linux, Electron/Chromium reserva **10–11 px** para a barra de rolagem; o WebKitGTK do porte
usa barra **overlay (0 px)**. A mesma causa explica os dois resíduos de medição registrados:

| Lado | Run / commit | Fiel Linux (Chromium) | Porte Linux (WebKitGTK) | Δ |
| --- | --- | --- | --- | --- |
| Tutor | `50544754706` / `c30c013d` | `div.codeblock` **356**, `pre` **354**, `b4` **356** | **366**, **364**, **366** | **+10 px** |
| Host OpenCode | `50544683337` / `19296505` | `.model-list` `larguraLinha` **293** (barra **11**) | **304** (barra **0**) | **+11 px** |

`b4` é `medicao.katex[4]` (wrapper `.katex` de largura de coluna; os demais são fórmulas
inline). No Tutor, o `#messages` (`overflow:auto`, padding horizontal 12 px) perde 10 px de
largura útil no Chromium (`390 − 24 − 10 = 356`) e nenhum no WebKitGTK (`390 − 24 − 0 = 366`);
no popover de modelos, `.model-list` perde 11 px (`314 − 10 − 11 = 293` × `314 − 10 − 0 = 304`).

## 2. Experimento (1 único dispatch, claro e escuro)

- Env **`GTK_OVERLAY_SCROLLING=0` só no processo filho**: os harnesses Linux aceitam
  `--gtk-overlay-scrolling 0` e acrescentam a chave ao `env` isolado do filho
  (`ambienteComGtkOverlayScrolling`), sem alterar `process.env` do harness e sem opção no
  caminho normal (default `null` = comportamento atual, overlay).
- **Tutor** (`provar-tauri-tutormesa-linux.mjs --gtk-overlay-scrolling 0`, Xvfb `:96`, DPR 2,
  dois temas) contra a **fiel 1.5.3 Linux real** capturada no MESMO run pelos passos do gate
  (checkout público → `preparar-fiel-cdp.mjs` → `capturar-153-tutormesa-linux.mjs`, Xvfb
  `:97`). A pasta `provas-scrollbar-classica/` recebe a fiel do run e roda os comparadores
  existentes: `analisar-tutormesa-katex-codigo.mjs` e `comparar-fiel-porte-linux.mjs`, que
  agora imprime o resumo `rolagem`: `#messages`, `article`, `paddingH`, **barra derivada**
  (`largura(#messages) − 2×paddingH − largura(article)`; padding 12 px de
  `#messages{padding:var(--space-4) var(--space-5)}`), `.codeblock`, `pre` e `b4`/`katex[4]`,
  com fiel × porte × delta (validado nos artefatos `c30c013d`: barra fiel 10 × porte 0;
  codeblock/pre/b4 356/354/356 × 366/364/366, Δ 10).
- **Host OpenCode** (`provar-tauri-opencode-rolagem-linux.mjs --gtk-overlay-scrolling 0`,
  incluído de `origin/t3/medir-rolagem-thin-linux` `19296505`, Xvfb `:95`, DPR 1, dois temas,
  5 posições): `resumo-{claro,escuro}.json` com `larguraLista`, `larguraLinha` e
  `larguraBarra` (`314 − 10 − linha`), além de `linhaComPaddingRight4`.
- Gate manual **`medir_scrollbar_classica_linux`** (`type: boolean`, `default: false`),
  separado de `medir_tutor_linux`; os 3 passos da fiel 1.5.3 também rodam pelo gate novo
  (`medir_tutor_linux == true || medir_scrollbar_classica_linux == true`), então **um único
  dispatch** com `-f medir_scrollbar_classica_linux=true` já mede a fiel Linux real, o porte
  clássico e o Host OpenCode. Push em `t3/*`/`fase-1` paga **0** (todos os passos novos no
  gate manual; commit com `[skip ci]`).

## 3. Custo e artefato

| Item | Custo |
| --- | --- |
| Runner/build | **0 novo**: reusa apt/Node/Rust/npm/`tauri build --debug --no-bundle`, Xvfb e `xdotool` do job `dois-monitores-linux` |
| Dispatch manual | ≈ **+2 min** no job existente: fiel Linux (~1 min: checkout público + `npm ci`/Electron + Xvfb `:97` × 2 temas) + porte clássico Tutor (2 temas, ~35 s) + Host OpenCode (2 temas × 5 posições, ~30 s) + comparadores (<5 s); `import` só é instalado se faltar |
| Push em `t3/*`/fase-1 | **0**: `medir_scrollbar_classica_linux` nasce `false`; passos novos no gate manual |
| Artefato | `scrollbar-classica-linux-webkitgtk` com `provas-scrollbar-classica/` (fiel × porte clássico, JSONs/PNGs/`analise-katex-codigo.*`/`comparacao-fiel-linux.*`) e `provas-scrollbar-classica-opencode/` (`resumo-*`, `metricas-*`, `despejo-*`) |

## 4. Os 2 desfechos possíveis (decisão do Duet)

| # | Se a medição mostrar… | Consequência |
| --- | --- | --- |
| **1** | `GTK_OVERLAY_SCROLLING=0` reserva **10–11 px** nos 2 lugares: Tutor `barra ≈ 10` e `.codeblock`/`pre`/`b4` caem para **356/354/356** (iguais à fiel Linux); Host OpenCode `larguraBarra ≈ 10–11` e `larguraLinha ≈ 293` | **Causa única confirmada** → correção global de 1 linha: definir `GTK_OVERLAY_SCROLLING=0` no processo do app em Linux antes de subir o WebKit (sem padding por elemento) |
| **2** | `GTK_OVERLAY_SCROLLING=0` não muda (barra segue 0) ou reserva outra largura (ex.: 15 px, diferente dos 10–11 do Chromium) | Hipótese da env rejeitada → testar `::-webkit-scrollbar` (escopado) **ou** voltar à proposta de padding dinâmico por elemento (decisão explícita do Duet) |

O experimento só mede; o aceite dos números e o caminho de correção são do Duet.

## 5. Diff preparado

- `.github/workflows/summa-nativo-tauri-builds.yml`: input `medir_scrollbar_classica_linux`
  (`default: false`), gate combinado nos 3 passos da fiel 1.5.3 (checkout/preparo/medição) e 2
  passos + artefato novos no job `dois-monitores-linux` (Xvfb `:96`/`:95`, 2 temas, hard-fail
  nomeado se a fiel do run não sair; zero custo no push).
- `summa-nativo/tauri/scripts/provar-tauri-tutormesa-linux.mjs`: `--gtk-overlay-scrolling
  0|1` (opção validada, default `null`) aplicado só no env do filho.
- `summa-nativo/tauri/scripts/provar-tauri-opencode-rolagem-linux.mjs` (novo, incluído de
  `19296505`): harness da `.model-list` com a mesma opção de env no filho.
- `summa-nativo/tauri/scripts/comparar-fiel-porte-linux.mjs`: resumo `rolagem` (`#messages`,
  barra derivada, `.codeblock`, `pre`, `b4`) no JSON e no texto.
- `summa-nativo/tauri/tests/scrollbar-classica-linux.test.mjs` (novo) e ajustes de gate em
  `tests/tutor-linux-workflow.test.mjs` / `tests/tutor-linux-fiel-json.test.mjs`.

## 6. Gates desta entrega

- `node --test tests/scrollbar-classica-linux.test.mjs tests/tutor-linux-workflow.test.mjs tests/tutor-linux-fiel-json.test.mjs`: 12/12 pass, 0 fail.
- `node --test tests/guardas-ci.test.mjs`: 27/27 pass, 0 fail.
- `npm test` (suíte inteira): 2171 testes, 2168 pass, 0 fail, 3 skip.
- `npm run check`: `sintaxe ok em 723 arquivos` + `guarda-sementes: ok`.
- `npm run verify:fidelidade`: 673 arquivos conferem (nenhum byte mudou em `casca-real/src`).
- `git diff --check` limpo; YAML dos 2 workflows carrega sem erro (0 erros).

## 7. Dispatch (para a orquestradora; NÃO disparado nesta fatia)

```bash
gh workflow run summa-nativo-tauri-builds.yml \
  --ref t3/scrollbar-classica-linux-dossie \
  -f medir_scrollbar_classica_linux=true
```

(Opcional: acrescentar `-f medir_tutor_linux=true` para também medir o porte overlay como
baseline no mesmo run — +~40 s; o baseline já válido é o do run `50544754706`.)
