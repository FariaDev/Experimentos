# RESULTADO — catálogo de modelos do OpenCode + título/sufixo da sessão (opencode-catalogo)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/opencode-catalogo`, branch
`t3/opencode-catalogo`, base `e79b427541264825faae54cf8b96b98a6605489b` (fase-1 com
`opencode-paridade-estrutural`). Prova local no Mac (rede + login em cópia isolada; nada de CI).
Nenhum segredo ou conteúdo de `auth.json` foi lido/impresso; `casca-real/src`, `ESTADO.md`,
`PARIDADE.md` e `DEVIN.md` não foram tocados. **As diferenças abaixo são medidas e propostas;
o aceite é do Duet.**

## Método e catálogo dinâmico do serve

- Cópia única `opencode-catalogo-copia-Y2PHji` criada com `rsync -a` de
  `~/.local/share/opencode` (1,2 GB) e `~/.config/opencode` (76 MB). Toda abertura da fiel e do
  porte usou `scripts/isolamento-captura.mjs` (base temporária, `HOME`/`TMPDIR`/pasta da casca
  isolados, `XDG_DATA_HOME`/`XDG_CONFIG_HOME` apontando só para a cópia). Nunca os dados reais.
- **`SUMMA_NATIVO_SEM_REDE=1`**: removido de propósito **só** no lançamento do porte nas sondas de
  catálogo (`scripts/provar-tauri-opencode-catalogo.mjs`), para a lista pública do Zen ser
  consultada e o aviso “pode ter saído do plano gratuito” (`maybeLeft`) poder ser medido; a fiel
  sempre consulta (`refreshLive`). Nenhum prompt foi enviado; só `connect`, `settings` e leitura
  de DOM.
- Scripts novos: `scripts/provar-fiel-opencode-catalogo.mjs` (Electron 1.5.3 só leitura do ref153
  via CDP) e `scripts/provar-tauri-opencode-catalogo.mjs` (modo de prova `catalogo` do shim,
  allowlist `src-tauri/src/janela.rs:48` e lista do teste em `src-tauri/src/lib.rs:2358`). Ambos
  fazem a mesma sequência: 4 `window.desk.connect()`, seleção de 7 modelos grátis **antes** de
  `settings({})` (o caminho direto do teste do Xournal), `settings({})` (refresh do seletor),
  seleção **depois**, e leitura de `#session-title`, `.study-plan-trigger`, `.study-plan-now`.
- **O catálogo do `opencode serve` 2.5.1 na cópia é dinâmico no aquecimento** (sonda direta ao
  `/api/model` a cada 100 ms): `0` em 1,03 s → **124** em 1,15 s (primeiro catálogo, 4 provedores:
  opencode-go 30, openai 81, meta 6, xai 7) → **90** em 1,26 s (estável, 6 provedores, 11 grátis do
  Zen). A janela do primeiro catálogo dura ~110 ms. Além disso, entre 13h e 14h o `models.dev`
  alternou timeout/refresh e o catálogo estável passou de **92** (opencode-go 32) para **90**
  (opencode-go 30; faltaram `muse-spark-1.2-contributor` e `muse-spark-1.3-contributor`).
- Por isso “antes” (base `e79b4275`, build `app-base`) e “depois” (HEAD corrigido, build
  `app-after`) foram medidos na mesma cópia, no mesmo estágio do serve; a rodada final pareada foi
  fiel 15:39 e porte 15:14 (mesmo catálogo 124 → 90). Artefatos sanitizados em
  `capturas-opencode-catalogo/{antes,depois}/` (listas completas, resumos, `comparacao.json`,
  `logs/`); caminhos da cópia e da casa foram normalizados (`<COPIA>`, `~`).

## Tabela fiel × porte — antes × depois

### Connect (`window.desk.connect()`, catálogo em cache como `controls.catalog`)

| Lado / fase | 4 connects (modelos) | Total estável | Provedores (ids) | Marcas grátis | Grupos / ordem visível do seletor |
|---|---|---|---|---|---|
| Fiel antes | 126, 126, 126, 126 | **126** | opencode-go 32, openai 81, meta 6, xai 7 | 0 | meta 6, OpenAI 81, OpenCode Go 32, xAI 7 |
| Porte antes | 81, 81, 81, 81 | **81** | opencode-go 32, openai 22, meta 6, xai 7, claude-agent 14 | **0** (os 11 grátis do Zen foram removidos) | meta 6, OpenAI 22, OpenCode Go 32, xAI 7, Claude 14 |
| Fiel depois | 0, 0, 124, 124 (1ª/2ª chamadas da sonda em corrida com o boot do renderer; 5ª leitura 124) | **124** | opencode-go 30, openai 81, meta 6, xai 7 | 0 | meta 6, OpenAI 81, OpenCode Go 30, xAI 7 |
| Porte depois | 124, 124, 124, 124 | **124** | opencode-go 30, openai 81, meta 6, xai 7 | 0 | meta 6, OpenAI 81, OpenCode Go 30, xAI 7 |

- Antes: 59 ids só na fiel (openai 81 × 22) e 14 ids só no porte (claude-agent 14); o porte ainda
  removia os 11 modelos do provedor `opencode` (Zen) que o catálogo do serve já tinha no estágio
  estável (connect do porte = 81, não 92).
- Depois: mesmos 124 ids, mesmos campos por chave (`name`, `variants`, `cost`, `contextWindow`,
  `input`, `reasoning`, `free`: **0 divergências**), mesmos grupos e **mesma ordem visível** no
  seletor. A ordem crua do JSON do `/api/model` variou entre processos do serve dentro do mesmo
  provedor (ex.: famílias OpenAI em ordem diferente); o `model-picker.mjs` ordena por provedor e
  nome/id, então a lista que a UI mostra é idêntica.

### `settings({})` (refresh ao abrir o seletor)

| Lado / fase | Total | Provedores (ids) | Grátis anotados | `maybeLeft` | Grupos |
|---|---|---|---|---|---|
| Fiel antes | **92** | opencode-go 32, opencode 11, openai 22, meta 6, xai 7, claude-agent 14 | 11 | — (fetch ao vivo sem lista nesta corrida) | Claude 14, meta 6, OpenAI 22, OpenCode Go 32, OpenCode Zen 11, xAI 7 |
| Porte antes | **92** | opencode-go 32, opencode 11, openai 22, meta 6, xai 7, claude-agent 14 | 11 | `tidepool-alpha-free` | Claude 14, meta 6, OpenAI 22, OpenCode Go 32, OpenCode Zen 11, xAI 7 |
| Fiel depois | **90** | opencode-go 30, opencode 11, openai 22, meta 6, xai 7, claude-agent 14 | 11 | `tidepool-alpha-free` | Claude 14, meta 6, OpenAI 22, OpenCode Go 30, OpenCode Zen 11, xAI 7 |
| Porte depois | **90** | opencode-go 30, opencode 11, openai 22, meta 6, xai 7, claude-agent 14 | 11 | `tidepool-alpha-free` | Claude 14, meta 6, OpenAI 22, OpenCode Go 30, OpenCode Zen 11, xAI 7 |

- Depois: **0 divergências por chave** em todos os campos, inclusive `free` (política e cauda:
  `deepseek-v4.1-flash-free` `zero`; `nemotron-3.5-*` `trial`; `mimo-v2.6-flash-free`/`big-pickle`
  `improve`; demais `unknown`; `tidepool-alpha-free` com `maybeLeft` nos dois lados) e `input`
  (visão). **Ordem visível idêntica** (o recorte acima). O catálogo do seletor depois do refresh
  já era o mesmo conjunto de 92 antes; a divergência de comportamento estava no connect e no aceite.

### Seleção de modelos grátis (7 candidatos)

Mensagem de recusa observada nos dois lados depois (idêntica à fiel):
`\uE000opencode.controls.modelUnavailable\uE001model\uE001<provider/id>\uE001effort\uE001`
(`reason: model_unknown`, `notSent: true`; nenhum `POST /api/session/:id/model` é enviado).

| Candidato | Fiel antes (sem refresh) | Porte antes (sem refresh) | Fiel depois (sem refresh) | Porte depois (sem refresh) | Fiel × Porte depois do refresh |
|---|---|---|---|---|---|
| `opencode/nemotron-3.5-super-vl-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |
| `opencode/deepseek-v4.1-flash-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |
| `opencode/muse-ember-1.1-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |
| `opencode/hy4-flash-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |
| `opencode/mimo-v2.6-flash-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |
| `opencode-go/subq-savant-1.4-free` | aceita | aceita | aceita | aceita | ambos aceitam |
| `opencode/subq-savant-1.4-free` | recusa `modelUnavailable` | **aceita** | recusa `modelUnavailable` | **recusa `modelUnavailable`** | ambos aceitam |

- Antes: o porte aceitava os 7 porque `settings` chamava `POST /model` sem conferir o catálogo; a
  fiel recusava 6 (5 grátis do Zen + `opencode/subq...`) contra o catálogo 124/126 do connect e
  aceitava só `opencode-go/subq...` (está no primeiro catálogo).
- Depois: resultado e `stateModel` idênticos nos 7, antes e depois do refresh; os 7 aceitos depois
  do refresh (90) com o mesmo nome/effort (`default`) nos dois lados.

### Título da sessão e sufixo do Plano (DOM real)

| Texto | Fiel | Porte antes | Porte depois |
|---|---|---|---|
| título no `init` (semente) | `16/12, HH:MM` → renderer `Sessão de 16/12, HH:MM` | **`Summa`** (era o título de servidor `opencode.session.title`, não o rótulo do cabeçalho) | `16/12, HH:MM` → `Sessão de 16/12, HH:MM` |
| `#session-title` após boot/connect | `Sessão de 16/12, 14:54` (fiel) / `15:39` (final) | `Sessão de 16/12, 13:01` (já corrigido por `282d6afd` no pós-connect; a semente inicial continuava `Summa`) | `Sessão de 16/12, 15:14` (final) — mesmo padrão |
| `.study-plan-trigger` | `Plano` | **`Plano · agora: Fazer o exercício 1.2 (f(3))`** | `Plano` |
| `.study-plan-now` | vazio (`""`) | **`· agora: Fazer o exercício 1.2 (f(3))`** | vazio (`""`) |
| `data-tip` do gatilho | `Plano de estudo` | **`· agora: Fazer o exercício 1.2 (f(3))`** | `Plano de estudo` |

Origem na fiel: `study-plan-view.mjs:78-89` só preenche `.study-plan-now` quando há tarefa atual
(`plan.studyPlanSnapshot()` vazio no boot => “Plano” seco e `plan.title` no `data-tip`); o
renderer copiado é o mesmo. O shim do porte chamava `semearPlanoSeVazio` → `estudo-shim.planoSemeado`
quando `studyPlan` era vazio, criando o “agora” sintético da prova B.7. Título: o host fiel monta o
rótulo com `formatSessionLabel` (`desk/lib.cjs:141-161`, `DD/MM, HH:MM`) e o renderer
(`session-labels.mjs:31-46`) mostra “Sessão de `<data, hora>`”; o porte inicializava
`sessaoAtualVar` com `label/title: 'Summa'`.

## Causas raízes e correções (arquivos/linhas)

1. **`keepFree:false` no connect do porte — 11 grátis do Zen sumiam do connect.**
   `casca-real/shim-boot.mjs` (bloco antigo do `deskReal.connect`, ~5189-5195) re-anotava
   `cargaFresca.models` com `anotarModelos(..., {keepFree:false})`, interpretando errado o
   `pi-connect` fiel: em `tutor-session-ipc.cjs:87` a fiel usa
   `annotate(models?.models||[], {keepFree: kind === 'opencode'})`, ou seja **`true`** para
   OpenCode. O porte ainda chamava a anotação duas vezes (uma no `lerCatalogoTutor`, outra no
   wrapper), removendo os 11 modelos `opencode/*` do catálogo estável (92 → 81) e mudando o
   conjunto/marcas. **Correção:** `shim-boot.mjs:5265` devolve `connectAntesLegado()` sem
   re-anotar; `lerCatalogoTutor` usa `keepFree:true` por padrão (connect e seletor iguais à fiel).

2. **Sem cache do `controls.catalog` e leitura fora da ordem da fiel — connect 90/81 × 124/126.**
   O porte relia `/api/model` a cada `connect`/`settings`/`saúde`/`nova sessão`, e
   `buscarCatalogoTutor` esperava `esperarZenAoVivoTutor(1500)` **antes** do `GET /api/model`; a
   fiel carrega o catálogo uma vez no connect (`OpenCodeControls.load` /
   `initializeControls`, `opencode-controls.cjs:52-74`, `opencode-adapter-controls.mts:177-198`),
   só relê com `refresh:true` em `settings({})`, e só espera `liveReady()` depois, para anotar.
   A espera do Zen+1 s de sono fazia o porte perder a janela de ~110 ms do primeiro catálogo
   (124/126) e cair no estável (90/92); o `connect` antigo do porte ainda ficava não determinístico
   entre 0, 81 e 92. **Correção:** `shim-boot.mjs:1036-1098`: `catalogoServeTutor` (cache
   sanitizado), `buscarCatalogoTutor` (erro/status≠200/vazio não apaga o anterior), segunda leitura
   **imediata** quando vazia (como `initializeControls`), espera de aquecimento só de fallback
   (mantém a regressão do chip com catálogo frio), `forcar:true` só em `settings({})`, e
   `esperarZenAoVivoTutor` movido para dentro de `lerCatalogoTutor` depois de obter o catálogo.
   `selecaoCorrenteTutor` (`shim-boot.mjs:1141-1160`) preserva escolha salva fora do catálogo
   como o `view()` fiel (nome vira o id até o refresh trazer o nome).

3. **`settings` não validava a escolha contra o catálogo — por isso aceitava nemotron/deepseek/muse
   etc. antes do refresh.** O porte antigo fazia `POST /api/session/:id/model` direto para qualquer
   `provider/id` e persistia a seleção, sem `compileSelection` nem `set_controls`; a fiel
   (`opencode-controls.cjs:161-178`, `opencode-adapter-controls.mts:233-250`,
   `opencode-catalog.cjs:219-247`) compila contra `controls.catalog` e lança
   `opencode.controls.modelUnavailable` (ou `effortUnsupported`) antes de escrever qualquer coisa;
   `selectionFromChange` (`opencode-controls.cjs:190-202`) zera o esforço ao trocar modelo.
   **Correção:** funções puras novas em `casca-real/tutor-fake.mjs:229-310`: `rotuloDataHoraTutor`,
   `mensagemTutor` (fio i18n `U+E000/U+E001`), `compilarSelecao` (parse de chave, busca no
   catálogo, variantes, `model_unknown`/`model_invalid`/`effort_unknown`) e `selecaoDeMudanca`.
   `shim-boot.mjs:4316-4400` (`settings`): `settings({})` força refresh; mudança de
   modelo/esforço **não** relê o catálogo; compila contra o cache; lança erro codificado com
   `notSent/reason`; só manda `POST …/model` com o `ref` compilado (`{id, providerID, variant?}`);
   atualiza seleção com nome/effort; resposta HTTP não-ok vira `err.opencode.modelRefused`.
   A sonda `xournale2e` (`shim-boot.mjs`) passa a pedir `lerCatalogoTutor(true, {forcar:true})`
   para provar custo zero/imagem no catálogo completo do seletor.

4. **Plano sintético B.7 injetado no shim — sufixo “Plano · agora: …”.** `semearPlanoSeVazio`
   (em `shim-boot.mjs`, chamado em `dadosIniciais` e `enriquecerB7`) e `planoSemeado` (em
   `casca-real/estudo-shim.mjs`) criavam tarefas/exames quando `studyPlan` era vazio; a fiel
   nasce sem plano e mostra só “Plano”. **Correção:** removidos `semearPlanoSeVazio`,
   `planoSemeado` e as chamadas (`shim-boot.mjs:506-509`, `estudo-shim.mjs`); plano salvo com
   tarefas continua vindo do estado. Comentário de `semearPlanoSeVazio` foi substituído pela nota
   da remoção.

5. **Título inicial “Summa” × data/hora da fiel.** `sessaoAtualVar` nascia com
   `label/title:'Summa'` (o `opencode.session.title` do servidor, não o rótulo do cabeçalho); o
   rótulo fiel é `formatSessionLabel` (`DD/MM, HH:MM`) do descritor nativo. **Correção:**
   `shim-boot.mjs:641-656` usa `rotuloDataHoraTutor(new Date(inicioDaSessaoTutor))` em
   `label`/`title`; `rotuloDataHoraTutor` (`tutor-fake.mjs:229-234`) também substitui a duplicata
   em `apoio-shim.mjs:454-470` (`novaDescricao`). O renderer copiado segue mostrando
   `Sessão de DD/MM, HH:MM`.

6. **Sonda de medição `catalogo`.** `shim-boot.mjs:7400-7495` (`sondarProvaCatalogo`) e
   dispatch `:7867`; `janela.rs:48`/`lib.rs:2358` incluem o modo na allowlist/teste. É só de
   prova (`SUMMA_NATIVO_LADO_PROVA=catalogo`), inerte em produção.

## Saídas reais — vermelho → verde e gates

- **Vermelho (produto HEAD + testes novos; `tests/casca-tutor.test.mjs`)** — `ℹ tests 24, pass 20,
  fail 4` (log em `capturas-opencode-catalogo/logs/vermelho-casca-tutor.txt`):
  - `init com tutor ligado…`: esperado `/^\d{2}\/\d{2}, \d{2}:\d{2}$/`, recebido `Summa`
    (título inicial) e `state.studyPlan` não nulo (semente B.7).
  - `connect devolve estado…`: esperado `deepseek-v4.1-flash-free`, recebido `gpt-5.5` (conectava
    sem os grátis do Zen).
  - `settings mantém o grátis…`: `conectado.models.some(deepseek...)` falso (connect não mantinha
    o grátis).
  - `catálogo estagiado…`: `modelo fora do catálogo corrente é recusado` — `actual: null,
    expected: true` (antigo aceitava o modelo fora do catálogo em vez de `modelUnavailable`).
- **Verde (HEAD corrigido)** — `node --test tests/casca-tutor.test.mjs`:
  `ℹ tests 24, pass 24, fail 0` (log `logs/verde-casca-tutor.txt`).
- Fatia + adjacentes (`node --test tests/casca-tutor.test.mjs tests/casca-estrutural.test.mjs
  tests/casca-xournal-e2e-sonda.test.mjs tests/casca-b11-exportwhere.test.mjs
  tests/isolamento-captura.test.mjs`): `ℹ tests 59, pass 59, fail 0`
  (`logs/verde-fatia-adjacentes.txt`).
- `npm run check`: `check: sintaxe ok em 375 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- `node --test tests/guardas-ci.test.mjs`: `ℹ tests 27, pass 27, fail 0` (varredura real inclui os
  dois scripts novos versionados).
- Rust pela trava (`../comum/pesado.sh cargo test --offline --release --manifest-path
  src-tauri/Cargo.toml --lib test_costuras_inertes`, `CARGO_HOME=/Volumes/Hd
  1tb/summa-slices/cargo-home`, `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`):
  `test result: ok. 9 passed; 0 failed; 0 ignored; 346 filtered out`
  (`logs/rust-test-costuras.txt`).
- `node scripts/gerar-shim-casca.mjs` 3× — `shim inalterado
  (sha256-iyENc52qYSSibB17pFfwpz/VfwoiukVu+i3txuww2E0=)` nas 3 passagens; `shasum -a 256
  casca.html` = `f4c4231c8fcb2f8b2b5f2ba1c71063bfb63f59453f3ef7670d1a1a6af56dad8a` nas 3.
- Build do porte pela trava (`scripts/build-macos-assinado.sh` usa `../comum/pesado.sh`, com
  `CARGO_HOME`/`CARGO_TARGET_DIR` compartilhados; `app-after` copiado para a cópia temporária,
  nunca em `/Applications`): exit 0; `Summa.app` 25,74 MiB.

## Cópia apagada, `auth.json` e limpeza

- Cópia única usada por todas as sondas: `/Volumes/Hd
  1tb/summa-slices/opencode-catalogo-copia-Y2PHji`. **Apagada com `rm -rf`**; prova após a
  remoção: `OK: …/opencode-catalogo-copia-Y2PHji não existe`, `ls -ld` → `No such file or
  directory`, busca `find /Volumes/Hd 1tb/summa-slices -maxdepth 1 -name
  'opencode-catalogo-copia-*'` → 0 resultados.
- `~/.local/share/opencode/auth.json` conferido **só por `stat`** (nunca lido/impresso), antes e
  depois: **2316 bytes, mtime_ns 1789229617905086667** (idêntico ao pedido). Nenhum dado real
  escrito; nenhum `opencode serve` real do Lucas (PIDs 27840, 76726, 90596) tocado.
- Processos da fatia: nenhum `summa-nativo-tauri`, `opencode serve` ou script desta fatia vivo
  (`ps` final; os únicos `opencode serve` vivos são os do Lucas/T3 alheios). Bases temporárias
  ficavam sob a cópia e foram apagadas com ela; `node_modules` da worktree é ignorado pelo git.
- Disco final: `/` com **48.387.204 KiB livres** (≥ 28.311.896; medido após apagar a cópia); carga ~2 (< 8).
  `git status` limpo após os commits.

## Lacunas e propostas (não decido aceite)

1. **Ordem crua do JSON `/api/model`**: entre processos separados do serve, os mesmos 124/90 ids
   vieram em ordem diferente dentro de um mesmo provedor (ex.: famílias OpenAI); a ordem visível
   do seletor (`model-picker.mjs`, ordena por provedor/nome/id) ficou idêntica nos dois lados e
   todos os campos por chave tiveram 0 divergência. Proposta: classificar a ordem crua como ruído
   do serve/processo, mantendo a paridade da lista exibida; se o Duet exigir ordem crua byte a
   byte, seria preciso ordenar no host (mudança que a fiel não faz).
2. **Catálogo do serve variou no tempo** (124/126 → 90/92; `models.dev` timeout mudou o estável
   92 → 90 e removeu 2 contributor do opencode-go durante a janela). As tabelas “antes” e “depois”
   usam rodadas pareadas com a mesma cópia/estágio; contagens diferentes entre rodadas não são
   divergência de código. Fica registrado como limite de rede/serve.
3. **Primeiro connect da fiel na sonda** devolveu 0 enquanto o serve/boot aquecia (0,0,124,124;
   a 5ª leitura foi 124); o porte corrigido devolveu 124 nas 4. É corrida de tempo da sonda com o
   connect de boot, não diferença da lista estável. Se o Duet quiser o primeiro connect estrito
   também nessa corrida, é preciso repetir a medição com o boot drenado antes da sonda.
4. **`maybeLeft` na rodada “antes”**: o `tidepool-alpha-free` apareceu com `maybeLeft` no porte
   antes e sem aviso na fiel daquela rodada porque o `fetch` ao vivo da lista Zen (4 s) ainda não
   tinha lista na fiel; na rodada final os dois lados mostraram `maybeLeft` no mesmo modelo e
   caudas idênticas. O artefato antigo do porte também normalizava `reasoning` ausente como
   `false` (só no probe antigo, não no produto).
5. **Escopo**: `casca-real/src` intocável e `LISTA` de fidelidade 673/673; nenhuma alteração em
   `ESTADO.md`/`PARIDADE.md`/`DEVIN.md`; `casca.html` só pelo gerador. O item “Host OpenCode” da
   PARIDADE continua aguardando revisão/aceite do Duet.
