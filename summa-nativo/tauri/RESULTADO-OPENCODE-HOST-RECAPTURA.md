# RESULTADO — Host OpenCode: estado travado sem B.7, telas e validadores (opencode-host-recaptura)

**Worktree:** `/Volumes/Hd 1tb/summa-slices/opencode-host-recaptura` · **branch:** `t3/opencode-host-recaptura` · **base:** `424f6e84`
**Código/CI (headSha):** `d9135b47ad0c641889b653f263b7957ab7d8ca8b`
**CI:** run `50452318154` — https://github.com/FariaDev/Experimentos/actions/runs/50452318154 — `conclusion: success` (attempt 1), `headSha: d9135b47ad0c641889b653f263b7957ab7d8ca8b` (conferido). Verdes: `confirmar SHA`, `checagem rápida` (macos/windows/linux), `testes` (macos/windows/linux), `dois monitores Linux`, `notificacao Linux`. Sem instaladores (path filter); sem app/captura/Mac suite.
**Commit único (sem `Co-Authored-By`):** `d9135b47` — estado travado, telas, runner e testes. Este relatório entra em commit próprio `[skip ci]` no topo (mesmo código do CI).
Nada em `casca-real/src`, `casca.html`, Rust, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias, prazos ou workflow. Nenhum dado real tocado.

## O que foi criado
- `scripts/estado-travado/nucleo.mjs`: estado `opencode-host` em `NOMES_ESTADO_TRAVADO` + `ESTADO_OPENCODE_HOST`, `MODELO_OPENCODE_HOST` (`opencode/deepseek-v4.1-flash-free`, o default do serve fake), `NOME_MODELO_OPENCODE_HOST` (`DeepSeek V4.1 Flash Free`). Preset sem B.7: `planoCongelado('vazio')` (plano vazio canônico), `review: null` (sem `review.json`/`review-schedule.json`), `pdfNotes: {}\n`, `study-stats.json` **fresco** (`montarStoreStatsVazio`/`textoStoreStatsVazio`: `createdAt/resetAt 0`, `frozen:false`, timer parado — o ciclo `show` do boot regrava os mesmos campos projetados nos dois lados). Opção `modelo` (padrão o do fake; validada `provedor/id`, aceita override p.ex. `opencode/gpt-5.5`): grava `model` no descritor da conversa dos dois lados (`conversations/opencode-<uuid>.json`), `modelRecents: {opencode:[[provider,id]]}`, `modelFavorites:{}`, `modelDefault:null`, `modelLast:{provider,id,effort:'default'}` no `desk.json` da fiel e no `estado.json` do porte (`camposDoModelo`). O descritor entra na projeção (`conversations[].model`), então trocar o modelo muda o hash; `modelRecents`/`modelLast` ficam fora só como no host real.
- `scripts/semente-estado-travado.mjs`: reexporta os nomes novos (`ESTADO_OPENCODE_HOST`, `MODELO_OPENCODE_HOST`, `NOME_MODELO_OPENCODE_HOST`, `montarStoreStatsVazio`, `textoStoreStatsVazio`).
- `scripts/capturar-par-tela.mjs`: `ambienteDaTela(definicao, lado)` exportada — definição de tela pode declarar `ambienteFiel`/`ambientePorte` (objetos opcionais de env do cenário, espalhados no `ambienteIsolado` de cada lado; nada existente muda).
- `scripts/par-telas/opencode-apoio.mjs`: peças comuns (espera/abertura no fluxo CDP da fiel e validadores por texto/aria/role/estrutura; erros sempre com recebido/esperado).
- `scripts/par-telas/opencode-chip.mjs`: estado connect assentado, chip `#model-indicator` com "DeepSeek V4.1 Flash Free" e popover fechado; escopo `#model-indicator`; valida texto+`aria-label` e recusa "Tutor sem resposta"/"Chamando o tutor"/"Tutor desligado"/"Sem internet".
- `scripts/par-telas/opencode-provedores.mjs`: Configurações (⌘,) → aba "Pastas e programas" (6ª; clique `0.10, 0.5486`); escopo `#cfg-opencode-providers`; exige `role=list`, título/conteúdo "Entrar com uma conta", curados ChatGPT/OpenAI e Grok/xAI, 2× "Não conectado" e "Entrar". Fiel abre por `desk-open-settings` `{section:'pastas'}`.
- `scripts/par-telas/opencode-popover.mjs`: popover `#model-pop` aberto por clique real no chip (fiel: CDP `detail=1`; porte: fração `0.9132, 0.9143` da medição r2 em 1100×700), busca vazia (`#model-search` combobox `value=""`), `#model-list` listbox, ≥60 `role=option` (Automático `model-opt-default` + 80 modelos + selecionada em Recentes), textos Recentes/Big Pickle/GPT 5.5/Modelo caseiro/modelo. Usa `FAKE_OPENCODE_MANY_MODELS=80` (`ambienteFiel`/`ambientePorte`, env já lida por `modelsFromEnv` no fake) para o catálogo grande e as linhas fora da vista como no par de origem.
- `scripts/par-telas/index.mjs` (+3 telas) e `tests/par-telas.test.mjs` (`ESPERADAS` +3). Novo `tests/opencode-host-recaptura.test.mjs` (7 testes).

## Vermelho → verde e gates
- **Vermelho** antes da implementação (`node --test tests/opencode-host-recaptura.test.mjs`): `tests 7 / pass 0 / fail 7` — `AssertionError: NOMES_ESTADO_TRAVADO sem opencode-host: ["mesa-limpa","plano-congelado","plano-congelado-vazio","revisao-b7a","plano-com-prova-b11f6"]`, `model` do descritor `undefined`, `opencode-chip registrada em par-telas/index.mjs` falso e `Cannot read properties of undefined (reading 'validar')` nas 3 telas.
- **Verde** depois: `tests 7 / pass 7 / fail 0` (hash fiel×porte e conferência no disco nos 2 temas; plano/review/stats sem B.7; `model` no descritor e recentes/last; override/inválido; default do fake confere; definições/escopos/env; validadores bons e negativos). `par-telas.test.mjs` também verde.
- **Gates:** `npm run check` → `sintaxe ok em 642 arquivos` + `guarda-sementes: ok — 57 entrada(s) na allowlist; 157 declarações no módulo`; `npm test` → `tests 1930 / suites 9 / pass 1927 / fail 0 / skipped 3`; `npm run verify:fidelidade` → `673 arquivos conferem com desk/src v1.5.3`; `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`; `git diff --check` exit 0. Sem Rust tocado (não houve `cargo test`).

## Comandos para a orquestradora (em `summa-nativo/tauri`, binário do porte com `prova-relogio` via `SUMMA_TAURI_FEATURES=prova-relogio` como o gate de relógio já manda; `SUMMA_PORTE_BIN` aponta o bundle/cópia)
```
node scripts/capturar-par-tela.mjs opencode-chip claro
node scripts/capturar-par-tela.mjs opencode-chip escuro
node scripts/capturar-par-tela.mjs opencode-provedores claro
node scripts/capturar-par-tela.mjs opencode-provedores escuro
node scripts/capturar-par-tela.mjs opencode-popover claro
node scripts/capturar-par-tela.mjs opencode-popover escuro
```
Saída em `capturas-prova-altura-linha/`; o runner confere hash igual no disco e compara a estrutura escopada. O fake (`testes-fakes/fake-opencode.mjs`) sobe nos dois lados no lugar do opencode real (`LEARNING_DESK_OPENCODE` na fiel; `SUMMA_NATIVO_TUTOR_FAKE=1` no porte), sem credencial.

## O que pode falhar na primeira execução
- **Frações do porte:** `0.9132, 0.9143` (chip) vêm do r2 em 1100×700, mas o nome do modelo agora é "DeepSeek V4.1 Flash Free" (largura próxima à do grátis do r2); o centro do chip pode deslocar ~1% se a largura mudar e o clique erra o alvo — `validar` nomeia o recebido/esperado; ajustar `porte.ops`. A aba `pastas` em `0.10, 0.5486` foi calculada pela ordem das abas (`materias, leitores, abas, mesa, avisos, pastas`) + barra de título de ~32 px, conferida contra a 2ª aba medida em `leitores.mjs` (`0.1305, 0.3086`).
- **Lista Zen ao vivo na fiel:** o runner não usa `DESK_TEST`, e `LEARNING_DESK_OPENCODE_BASE` só vale em `TEST_MODE` (`desk/main.cjs:357`), então `refreshLive` da fiel pode consultar a rede e marcar "Pode ter saído do plano gratuito" nas 2 linhas grátis do fake (`deepseek-v4.1-flash-free`, `big-pickle`) que o porte isolado (`SUMMA_NATIVO_SEM_REDE=1`) não marca; se a lista pública não tiver os ids, o comparador acusa ATTR/TEXTO só nessas linhas grátis. Travar exige a prova do Zen (arquivo + patch do fiel / `prova-zen`), infra da fatia r3 fora do escopo.
- **Catálogo grande do popover:** se o env `FAKE_OPENCODE_MANY_MODELS=80` não chegar ao fake em algum lado (ex.: spawn filtrando env), `validar` acusa `recebido 5 opção(ões) role=option; esperado ao menos 60`.
- **Boot:** o ciclo `show` grava `study-stats.json` (fresco, `frozen:false`) e o connect grava `nativeSessionId` no descritor (fora da projeção); os campos de boot já excluídos comparam `false` nos dois lados. O plano vazio canônico é regravado igual.

## Citações 1.5.3 (arquivo:linha)
- Estado: `desk/src/boot-host.mts:111` (stateFile `desk.json`); `desk/desk-state-sanitize.cjs:114,120` (`modelRecents`/`modelLast`); `desk/src/study/study-plan.mjs:25,267-286` (plano vazio/sanitize); `desk/src/study-data/statistics.cjs:97-110,483-496` (`freshStore`, `recordLifecycle`); `desk/opencode-host.cjs:137,146` (`annotate`/`keepFree`).
- Seleção: `desk/opencode-tutor-host.cjs:148` (`selection: {model: record.model || null}`); `desk/src/agents/opencode-controls.cjs:144-150` (`view()`: modelo do catálogo ou id + `thinkingLevel`).
- Chip: `desk/index.html:187` (`#model-indicator`, `.mi-model`); `desk/src/model-picker-surface.mjs:196-202` (clique real abre; só `event.detail===0` foca a busca).
- Popover: `desk/index.html:204-207` (`#model-pop` role=dialog, `#model-search` combobox aria-label "Modelo", `#model-list` listbox); `desk/src/model-picker-ui.mjs:17,64` (root `#model-pop`, `resetModelSearch`); `desk/src/model-picker-rows.mjs:28-30,111-112,130-132,245` (grupo Recentes, `model-opt-default`, `model-opt-<n>`, `role=option`); `desk/src/model-picker-view.mjs:366` (`recents: picker.recents[picker.engine]`); `desk/src/model-picker.mjs:93,105,252,396-414` (`splitVendor`/`shortModelName`, grupo recente, `normalizeRecents`/`normalizePairs`).
- Provedores: `desk/index.html:604,634` (`#settings-sec-pastas`, `#cfg-opencode-providers`); `core/settingsview.bend:39-40` (ordem das seções); `desk/src/settings/settings.mjs:164-168` (`prepareSettings`); `desk/src/opencode-providers.mjs:308-318,388-403` (linha/`role=list`/título "Entrar com uma conta"); `desk/src/opencode-providers-state.mjs:19-21,96,216` (`CURATED` openai/xai, status `off`, `providerView`).
- Fake: `testes-fakes/fake-opencode.mjs` `DEFAULT_MODELS` (`deepseek-v4.1-flash-free`/"DeepSeek V4.1 Flash Free") e `modelsFromEnv` (`FAKE_OPENCODE_MANY_MODELS`).

## Lacunas / cenas bloqueadas
- **Cena bloqueada — lista de provedores "Conectado" (o par de origem):** a captura estrutural anterior tinha ChatGPT/OpenAI e Grok/xAI "Conectado" via cópia do login real. Com o fake default o `/api/integration` não tem conexões (`connections` só existe na opção em processo de `createFakeOpencodeServe`; o modo executável não tem env para semear conexões) — `validarProvedores` exige "Não conectado". Cobrir o estado conectado sem rede/credencial exige mudar o servidor fake (nova env/opção em `testes-fakes/fake-opencode.mjs`); pela regra 2 ficou de fora. A tela entregue cobre a lista curada no estado default do fake.
- **Nota Zen ao vivo (maybeLeft):** ver "O que pode falhar"; paridade garantida só se a lista pública contiver os ids grátis do fake ou se a fiel não consultar rede; travar com arquivo exige infra da r3 (`prova-zen`/patch de fetch).
- Captura, PNGs, comparador, triagem de CAIXA/line-height, aceite e `[~]` do item 11 (PARIDADE) ficam com a orquestradora/Duet; PARIDADE/ESTADO intocados.

## Diff do app (sem `casca.html`)
App (`casca-real/`, `src-tauri/`, `casca.html`): **vazio** (nenhum byte; só `scripts/` e `tests/`). `git diff --stat 424f6e84..d9135b47 -- summa-nativo/tauri ':(exclude)summa-nativo/tauri/casca.html'`:
```
 summa-nativo/tauri/scripts/capturar-par-tela.mjs   |  14 +-
 .../tauri/scripts/estado-travado/nucleo.mjs        |  50 +++-
 .../tauri/scripts/par-telas/index.mjs              |   6 +
 .../tauri/scripts/par-telas/opencode-apoio.mjs     | 189 +++++++++++++++
 .../tauri/scripts/par-telas/opencode-chip.mjs      |  30 +++
 .../tauri/scripts/par-telas/opencode-popover.mjs   |  38 +++
 .../scripts/par-telas/opencode-provedores.mjs      |  35 +++
 .../tauri/scripts/semente-estado-travado.mjs       |   2 +
 .../tauri/tests/opencode-host-recaptura.test.mjs   | 261 +++++++++++++++++++++
 summa-nativo/tauri/tests/par-telas.test.mjs        |   2 +-
 10 files changed, 620 insertions(+), 7 deletions(-)
```
