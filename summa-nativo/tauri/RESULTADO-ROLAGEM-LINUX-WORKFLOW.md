# RESULTADO — medição da barra fina do popover de modelos no Linux/WebKitGTK

Preparação **estática, sem merge, sem dispatch e sem código de app**:
nada em `src-tauri/src/`, `casca-real/`, `casca.html`, `PARIDADE.md` ou `ESTADO.md`
foi tocado. A branch sai de `origin/summa-nativo/fase-1` (`aa908472`) e é entregue
pushada ao remoto; o dispatch manual fica para depois do OK do Duet.

## 1. Diff preparado

- `.github/workflows/summa-nativo-tauri-builds.yml`: input `medir_rolagem_linux`
  (boolean, `default: false`) e, no fim do job existente `dois-monitores-linux`,
  dois passos no gate `workflow_dispatch && inputs.medir_rolagem_linux == true`:
  (1) medir (Xvfb `:97`, DPR 1, temas claro e escuro) e (2) artefato
  `rolagem-linux-webkitgtk`. Sem `continue-on-error`; push nenhum paga os passos.
- `summa-nativo/tauri/scripts/provar-tauri-opencode-rolagem-linux.mjs` (novo):
  reusa a sonda `modelosrolagem` já existente (`janela.rs:73` +
  `shim-boot.mjs`, 5 posições), a semente travada `opencode-host`
  (`montarEstadoTravado`), o tutor fake (`SUMMA_NATIVO_TUTOR_FAKE=1`,
  `FAKE_OPENCODE_MANY_MODELS=60`) e o binário debug do job. Semeia a base
  isolada (`isolamento-captura.mjs`), clica o chip por `xdotool` na fração
  estável 1100×700 (0,9132; 0,9143), libera os acks de cada posição e grava
  `resumo-<tema>.json` + `metricas-*` + `despejo-*`.
- `summa-nativo/tauri/tests/opencode-rolagem-linux.test.mjs` (novo): argumentos,
  decodificação do kept, conta `larguraBarra = larguraLista − 10 − larguraLinha`
  (314 − 10 − linha), projeção com `padding-right:4px` (padding total 8) e
  guardas do harness/workflow.
- `RESULTADO-ROLAGEM-LINUX-WORKFLOW.md` (este).

## 2. Desenho da medição

- A sonda `modelosrolagem` já grava, em cada posição, `listRect`/`caixaLista`,
  `textoLinhas.linhas[].rect` (largura de cada `.model-row[data-row]` visível) e
  o despejo estrutural. O harness não altera o app nem a sonda.
- Largura da barra derivada: `larguraLista − 10 − larguraLinha` (o `.model-list`
  tem padding horizontal `4 + 6 = 10` px: `--space-1`/`--space-2`). No artefato
  também sai `linhaComPaddingRight4 = larguraLista − 8 − larguraBarra`, a largura
  que a regra `.model-pop .model-list{padding-right:4px}` produziria se a barra
  medida for 13 px (a linha alvo da fiel é 293 px).
- Geometria: a janela é 1100×700 (semente `opencode-host`), DPR 1 por Xvfb `:97`
  a 96 dpi; a coluna do chat termina sobre a barra da calculadora (40 px), então
  a fração do chip é a mesma medida no macOS (`0,9132; 0,9143`).
- O harness só reprova se a medição não sair (kept ausente, sonda sem lista,
  app saiu). A leitura da largura/aceite é decisão do Duet.

## 3. Custo estimado de CI

| Item | Custo |
| --- | --- |
| Runner/build | **0 novo**: reusa apt/Node/Rust/npm/`tauri build --debug --no-bundle`, Xvfb e `xdotool` do job `dois-monitores-linux` |
| Dispatch manual (`-f medir_rolagem_linux=true`) | ≈ **+1–2 min** no job existente (Xvfb ~1 s; 2 temas × [boot fake ~3–5 s + quiescência ≥10 s + 5 posições ~10 s]) |
| Push em `t3/*`/fase-1 | **0** nos passos novos (gate por input; nem entram) |
| Job novo equivalente | +8–12 min por dispatch (build/deps duplicados) — não escolhido |
| Artefato | ~1–3 MB (10 posições × métricas + despejos + resumos + logs) |

## 4. Riscos e mitigação

- **Clique no chip**: fração medida no macOS (1100×700); no Linux sem moldura o
  conteúdo tem os mesmos 700 px de altura (barra da calculadora de 40 px no pé),
  então a coordenada cai no mesmo ponto. `xdotool windowfocus` é tentado sem
  falhar se o Xvfb não tiver WM.
- **Catálogo fake**: `FAKE_OPENCODE_MANY_MODELS=60` garante rolagem (60 linhas ×
  48 px > `max-height` ~406 px); a sonda espera `.model-row[data-row]` e só
  prossegue quando o `connect` fake registra `GET /api/model`.
- **Alvo não medido**: o harness só mede; se a barra do WebKitGTK não for 13 px
  (por exemplo overlay/sem gutters), o artefato mostra o número real e a regra
  `padding-right:4px` não deve valer em `linux` como está.
- **Flakiness**: sem retry; dispatch manual; timeouts nomeados (240 s).

## 5. DECISÃO PARA O DUET

| # | Opção | Efeito |
| --- | --- | --- |
| **a** | **Aprovar push da branch + dispatch manual** (`gh workflow run summa-nativo-tauri-builds.yml --ref t3/medir-rolagem-thin-linux -f medir_rolagem_linux=true`) e revisar `rolagem-linux-webkitgtk/resumo-{claro,escuro}.json` | Responde com a largura da linha/barra no WebKitGTK para decidir o `padding-right:4px` em `linux`; +1–2 min só no dispatch |
| b | Ajustar escopo antes (ex.: só um tema) | Economiza ~30 s; perde a checagem nos dois temas (barato) |
| c | Não medir e manter `padding-right` só em `darwin` | Mantém a lacuna declarada em `PARIDADE.md` L279 |

Recomendação: **(a)**. Depois da medição, decidir o valor do padding em `linux`
(app/shim) em fatia própria.

## 6. Gates locais

- `node --test tests/opencode-rolagem-linux.test.mjs`: 3/3 pass, 0 fail.
- `npm test` (suíte inteira, `NODE_ENV=development npm ci --include=dev`):
  2115 testes, 2112 pass, 0 fail, 3 skip.
- `npm run check`: `check: sintaxe ok em 712 arquivos.` + `guarda-sementes: ok`.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem`.
- `git diff --check` limpo; YAML do workflow validado.

## 7. Registro

- Branch `t3/medir-rolagem-thin-linux` a partir de `origin/summa-nativo/fase-1`
  (`aa908472`); 0 arquivo em `src-tauri/src/`, `casca-real/`, `casca.html`.
- Os passos novos ficam no gate manual; push não paga a medição. `[skip ci]` no
  commit de entrega evita disparar a matriz antes do OK do Duet.
