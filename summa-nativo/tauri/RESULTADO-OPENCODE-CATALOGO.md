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

## Rodada 2 (16/12/2026) — regressão no boot achada pela suíte do Mac

Base `49a2a703` (rodada 1 + sync fase-1). Suíte da orquestradora
(`orq5/suite-opencode-catalogo.log`, 17:03): `npm run test:janela` **8/10** —
`casca-livre` “recebido livre desvio=0 após 30 s” (44,9 s) e `casca-curso`
“desvio=3” (37,5 s); a mesa nunca pintou. Um agente desta rodada caiu no meio
(queda do provedor) com as mudanças já escritas; o diff dele foi lido, medido de
novo e mantido por inteiro (as duas correções abaixo), completando os gates que
faltavam. Artefatos em `capturas-opencode-catalogo/rodada2/`.

### Causa raiz (duas, medidas no `desk.log` com timestamps)

1. **O boot da aba Livre esperava o catálogo (`GET /api/model`) e a lista do
   Zen.** No `desk.log` da suíte (`rodada2/antes-casca-livre-desk.log`,
   17:03:54): `desk.init` em +0,00 s → `desk.newSession` +0,38 s →
   `desk.livre.criarSessao` **+8,77 s** → `desk.livre.boot` **+10,72 s**. A
   origem é da rodada 1: o `newSession` do apoio chama
   `lerCatalogoTutor` (agora com o ciclo de aquecimento de até 8×1 s de
   `carregarCatalogoTutor` + `esperarZenAoVivoTutor(1500)`) e o
   `novoCaminhoNativo` do boot da sessão livre passava por esse caminho
   inteiro para alocar o caminho nativo — contra o serve fake do teste de
   janela (sem `/api/model`) isso queimava o ciclo todo antes de devolver o
   caminho. Na fase-1 sem a fatia, `init → livre.boot` era 1,8 s: quem chama
   o `novoCaminhoNativo` só precisa da `session` (loja + `POST /api/session`),
   o catálogo/Zen é espera de `connect`/seletor.
2. **`registrar_log` gravava o `desk.log` de forma síncrona no thread
   principal.** Depois do `livre.boot`, as ~30 linhas do boot do renderer
   (overrides, cada uma com um `registrar_log`) levaram **18,89 s** — 0,5 a
   2,5 s por linha (ex.: ts 1797451449740 → 1797451453415, 2 553 ms) no mesmo
   log da suíte. Comando síncrono do Tauri 2 roda no thread principal; a
   escrita no Hd externo sob a contenção da suíte segurava o thread (e a
   pintura da mesa) atrás do log. Com as duas causas somadas, `init → mesa
   pintada` passou de 30 s e o caso morreu no timeout.

### Correção

- `casca-real/shim-boot.mjs:2090-2098`: `novoCaminhoNativo` chama o apoio com
  `{engine, alocarCaminho: true}`; `casca-real/apoio-shim.mjs:836-841`: com
  `alocarCaminho` o `newSession` devolve `{session: descricao.path}` logo
  depois da loja + `POST /api/session`, **sem** ler catálogo/Zen (o
  `newSession` normal da UI devolve o estado completo como antes). `casca.html`
  espelha as duas pelo gerador (2ª passagem “shim inalterado”).
- `src-tauri/src/desklog.rs:38-76`: gravador único em segundo plano
  (`enfileirar`/`sincronizar` por `mpsc`, ordem de chegada preservada);
  `registrar_log` (`src-tauri/src/lib.rs:1072`) enfileira sem tocar disco no
  thread principal; `casca_abrir_log` sincroniza antes de ler
  (`desklog.rs:155`) e o `RunEvent::Exit` drena a fila antes de sair
  (`lib.rs:2005`). Teste novo `fila_grava_em_ordem_e_sincroniza`
  (`desklog.rs:224-242`).
- Teste comportamental novo `tests/casca-boot-catalogo.test.mjs`: boot Livre
  com tutor e `GET /api/model`/Zen pendentes (promessas que nunca resolvem) —
  `desk.init()` tem que entregar os dados da mesa (`mesa-free`, `studyPlan`
  null, `tutor/ses_local_1`) **sem nenhuma** leitura de `/api/model`; segundo
  caso: sem tutor o init resolve com caminho `free-session:` sem chamar o
  tutor.

### Saídas reais — vermelho → verde e gates

- **Vermelho** (reproduzido revertendo só o `alocarCaminho` no
  `novoCaminhoNativo`, sem stash): `✖ boot Livre com tutor não espera GET
  /api/model nem Zen: init entrega os dados da mesa — Error: tempo esgotado
  após 1000 ms esperando desk.init() livre com catálogo/Zen pendentes`;
  `ℹ tests 2, pass 1, fail 1` (`rodada2/vermelho-boot-catalogo.txt`).
  **Verde** (restaurado): `ℹ tests 2, pass 2, fail 0` em 0,35 s
  (`rodada2/verde-boot-catalogo.txt`).
- **Timestamps depois** (mesma saída em Hd da suíte, `rodada2/depois-casca-livre-desk.log`,
  build corrigido): `desk.init` +0,00 s → `newSession` +0,00 s →
  `desk.livre.criarSessao`/`desk.livre.boot` **+2,03 s** (só loja +
  `POST /api/session` do serve fake no Hd lento; fase-1: 1,8 s); os overrides
  do renderer a ~10–60 ms por linha (o mesmo trecho que levava 18,89 s).
- **`npm run test:janela` 10/10** com o `.app` meu, buildado pela trava
  (`--bundles app`, identidade “Learning Canvas Code Signing”, cópia em pasta
  temporária própria, binário md5 `d8440bb34ffaf4925d6fa2e774612cf0`):
  `casca-livre (10,4 s) desvio=10` e `casca-curso (11,6 s) desvio=13`;
  `10/10 casos passaram em 55,9 s` (`rodada2/janela-10casos-final.log`; fotos
  em `testes-janela/saida/`). Rodadas intermediárias do agente que caiu:
  `rodada2/janela-2casos-antes-fix-hd.log` (2/2, 43,3 s no Hd) e
  `janela-2casos-ssd-interno.log` (2/2, 16,8 s no SSD interno).
- **`npm test` inteiro em bash**: `ℹ tests 989, pass 986, fail 0, skipped 3`
  (`rodada2/npm-test-resumo.txt`).
- **Rust** (`../comum/pesado.sh cargo test --offline --release --lib
  testes_desklog`, pela trava, `CARGO_HOME`/`CARGO_TARGET_DIR` compartilhados):
  `test result: ok. 4 passed; 0 failed` — inclui `fila_grava_em_ordem_e_sincroniza`
  (`rodada2/cargo-desklog.txt`).
- **`npm run check`**: `check: sintaxe ok em 388 arquivos.`
- **`npm run verify:fidelidade`**: `ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).`
- **Gerador 2×**: `gerar-shim-casca: shim inalterado
  (sha256-NalQJ4i38AUvPEVVxn5RgcodsI0Q/BS4gQQsRVXnYyo=)` nas duas passagens;
  `shasum -a 256 casca.html` = `ed42d57f8ffb96c84bd2776745fccfb7b3343eb7f4ed6f72686889642daaf444`
  estável.

### Lacunas da rodada 2 (não decido aceite)

1. **Morte abrupta pode perder o fim do `desk.log`**: com o gravador em
   segundo plano, SIGKILL/panic perde as linhas ainda na fila (o gravador
   síncrono antigo não perdia). As saídas normais drenam (`Exit` e
   `casca_abrir_log`); o formato/rotação de cada linha é o mesmo.
2. **`TAMANHO_LOG` global por processo** (compartilhado entre diretórios de
   casca distintos no mesmo processo) é comportamento pré-existente, não
   mudado nesta rodada.
3. **`init → livre.boot` 2,03 s no Hd externo × 1,8 s da fase-1**: a
   diferença é o `POST /api/session` do serve fake + gravação da loja no disco
   lento; no SSD interno a rodada 2 mediu o caso inteiro em 10,1 s. Ruído de
   volume, não de código.
4. **O teste de janela roda com serve fake (`SUMMA_NATIVO_SEM_REDE=1`)**, então
   o boot com catálogo real não é exercitado ali; a garantia de que o boot não
   espera catálogo/Zen vem do teste unitário com as promessas pendentes
   (`tests/casca-boot-catalogo.test.mjs`).

## Rodada 3 (16/12/2026) — fila do desk.log removida; asserts conferidos na fiel 1.5.3

Base `8972a425` (rodada 2 + fase-1). Artefatos em
`capturas-opencode-catalogo/rodada3/`.

### 1. Fila do `desk.log` removida desta fatia

`src-tauri/src/desklog.rs` e `src-tauri/src/lib.rs` voltaram ao conteúdo da
fase-1 (`git diff e717a94 -- src-tauri/src` = só `janela.rs`, +1 linha do modo
`catalogo`). Diferença contra a rodada 2 em
`capturas-opencode-catalogo/rodada3/fila-removida.diff`:

- `desklog.rs`: saíram `PedidoDesklog`, `FILA_DESKLOG`, `remetente_desklog`,
  `enfileirar`, `sincronizar`, `gravar_linha` e o teste
  `fila_grava_em_ordem_e_sincroniza`; `anexar` voltou a calcular `agora_ms` e
  gravar direto (síncrono), e `casca_abrir_log` não chama mais `sincronizar`.
- `lib.rs` (`registrar_log`): voltou `desklog::anexar(&dir_casca(), "casca",
  &mensagem)`; saiu o comentário da fila e o `desklog::sincronizar()` do
  `RunEvent::Exit`.

Ficaram a correção do boot (`alocarCaminho` em `apoio-shim.mjs`/`shim-boot.mjs`
e `tests/casca-boot-catalogo.test.mjs`) e o resto da fatia.

**`test:janela` 10/10 sem a fila** (`.app` buildado pela trava, `--bundles app`,
identidade “Learning Canvas Code Signing”, cópia em pasta temporária própria,
binário md5 `e503916efa84b4a8d9de7ae9c69135de`):
`casca-livre (12.4 s) ... livre_px desvio=11` e `casca-curso (10.1 s) linhas
casca=127 ... desvio=13`; `10/10 casos passaram em 55.1 s`
(`rodada3/janela-10casos-final.log`).

### 2. Asserts (a)/(b)/(c) conferidos na fiel 1.5.3 (Electron isolado)

Script novo `scripts/capturar-fiel-153-opencode-rotulos.mjs`: lança o Electron
do `ref153` por `lancarAppIsolado`/`criarBaseIsolada`/`ambienteIsolado` (base
temporária apagada no fim) com o `fake-opencode.mjs` da própria fiel
(`LEARNING_DESK_OPENCODE`), matéria sintética conferida por
`exigirMateriaSintetica`, sem rede e sem tocar dados reais. Duas capturas:

- `capturas-opencode-catalogo/rodada3/fiel-rotulos.json` (cenário parcial:
  `FAKE_OPENCODE_PARTIAL_CATALOG_READS=1` + hide dos dois grátis do Zen na 1ª
  leitura do `/api/model`): connect frio devolve **1** (`opencode/gpt-5.5`);
  tentar selecionar `opencode/deepseek-v4.1-flash-free` antes do refresh dá
  `opencode.controls.modelUnavailablemodel...effort`; `settings({})` relê e
  devolve **3** (`deepseek-v4.1-flash-free` e `big-pickle` com `free.is=true`,
  `gpt-5.5` `free.is=false`); connect seguinte e connect do chip devolvem os
  **3** com o grátis anotado; `state.model = opencode/deepseek-v4.1-flash-free`
  (`name: "DeepSeek V4.1 Flash Free"`).
- `capturas-opencode-catalogo/rodada3/fiel-rotulos-completo.json` (catálogo do
  fake completo desde a 1ª leitura): o connect frio já devolve **3** com os dois
  grátis anotados; seleção antes do refresh aceita.
- Fotos da janela (viewport CDP): `rodada3/fiel-sessao-inicial.png` e
  `rodada3/fiel-sessao-inicial-completo.png` — cabeçalho mostra
  `Sessão de 16/12, 19:35`.
- Sessão inicial nas duas: `sessions[0].label = "16/12, 19:35"` (a fiel não
  manda campo `title` em `sessions[0]`), DOM `#session-title` =
  `Sessão de 16/12, 19:35`; o `POST /api/session` da fiel leva
  `body.title = "Summa"` (`sessoesCriadas` no JSON), que é o
  `opencode.session.title`, não o rótulo do cabeçalho.

| Assert | Teste antigo (fase-1) | Fiel 1.5.3 (captura) | Decisão |
|---|---|---|---|
| (a) sessão inicial | `label === 'Summa'` e `title === 'Summa'` | `label = "16/12, 19:35"`, DOM `Sessão de 16/12, 19:35`; `Summa` só no título do servidor | **Mantido o teste novo** (rótulo `DD/MM, HH:MM`, `title === label`; o porte já bate) |
| (b) connect do opencode | `models[0].id === 'gpt-5.5'`, `length === 1` | catálogo completo: **3** modelos, os 2 grátis do Zen com `free.is=true`; o `1` do cenário parcial é o warm-up do catálogo, não `keepFree:false` (`tutor-session-ipc.cjs:87` usa `keepFree: kind==='opencode'`) | **Mantido o teste novo** (fixture de 2 modelos: `deepseek-v4.1-flash-free` `free.is=true` + `gpt-5.5`; o porte já bate) |
| (c) settings/seletor/chip e sonda | `settings mantem o gratis do Zen no seletor e o chip resolve a selecao salva fora do connect`, connect sem o grátis (`length === 1`); sonda com `lerCatalogoTutor(true)` | `settings({})` relê e mantém os grátis; depois de escolher o grátis, o connect do chip devolve os 3 com o grátis anotado e `state.model` com nome; seleção antes do refresh é recusada (`modelUnavailable`) e só o refresh do seletor traz o catálogo completo | **Mantido o teste novo** (`connect` com o grátis `free.is=true`, `length === 2`) e o assert novo da sonda **`lerCatalogoTutor(true, {forcar: true})`** (refresh forçado como abrir o popover) |

Não foi preciso corrigir o porte para (a)/(b)/(c): as correções da rodada 1 já
produzem o observável da fiel capturado.

### 3. Gates da rodada 3

- `node --test tests/casca-boot-catalogo.test.mjs`: `ℹ tests 2, pass 2, fail 0`
  (`rodada3/casca-boot-catalogo.txt`).
- `node --test tests/casca-tutor.test.mjs`: `ℹ tests 24, pass 24, fail 0`
  (`rodada3/casca-tutor.txt`).
- Fatia + adjacentes + `tests/guardas-ci.test.mjs` (inclui o script novo):
  `ℹ tests 88, pass 88, fail 0` (`rodada3/fatia-adjacentes.txt`).
- `npm test` inteiro em bash: `ℹ tests 990, pass 987, fail 0, skipped 3`
  (`rodada3/npm-test-resumo.txt`).
- `npm run check`: `check: sintaxe ok em 389 arquivos.`
  (`rodada3/check.txt`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).` (`rodada3/fidelidade.txt`).
- Rust pela trava (`../comum/pesado.sh cargo test --offline --release --lib`):
  `testes_desklog`: `3 passed; 0 failed; 353 filtered out`
  (`rodada3/rust-test-desklog.txt`); `test_costuras_inertes`:
  `10 passed; 0 failed; 346 filtered out`
  (`rodada3/rust-test-costuras.txt`).
- Gerador 2×: `gerar-shim-casca: shim inalterado
  (sha256-ff1nLHpsojei2zFXa4Yuuk9RfWE9Z3hTjB0ytYPHbhA=)` nas duas passagens;
  `shasum -a 256 casca.html` = `e0025314b955dd70501bacb3d787794cfbf209daf48b2b3aa3a27bf6a034976e`
  (`rodada3/gerador-1.txt`, `gerador-2.txt`, `gerador-sha256.txt`).
- Build do `.app` pela trava (`--bundles app`, `--config` da identidade):
  exit 0, `Summa.app` 25.73 MiB; md5 do binário em `rodada3/app-md5.txt`;
  build em `rodada3/build-app.txt`. `test:janela` 10/10 com essa cópia.

### 4. Isolamento, auth e lacunas da rodada 3

- `~/.local/share/opencode/auth.json` conferido só por `stat` antes e depois:
  **2316 bytes, mtime_ns 1789229617905086667** (idêntico). Nenhuma cópia nem
  serve real foi usada nesta rodada (a fiel rodou com o fake da própria 1.5.3);
  base isolada da captura removida (`iso-fiel-153-rotulos-*` ausente).
- Processos da fatia: nenhum `summa-nativo-tauri`, `fake-opencode` ou Electron
  da captura vivo (os `opencode serve`/agentes restantes no `ps` são de outras
  fatias). Cópia temporária do `.app` removida depois do `test:janela`.
- **Lacunas**: (1) a captura usou o `fake-opencode.mjs` da fiel (3 modelos:
  `deepseek-v4.1-flash-free`, `big-pickle`, `gpt-5.5`), não uma cópia nova dos
  dados reais do OpenCode; serve para isolar a regra `keepFree` do catálogo, e
  a rodada 1 já tinha o par real-copy (connect 124 sem provedor Zen × settings
  90 com 11 grátis). (2) No Electron o erro de `settings` chega ao CDP só pela
  mensagem codificada (`reason/notSent` ficam `null`; a mensagem
  `opencode.controls.modelUnavailable...` é a mesma). (3) `sessions[0]` da fiel
  não tem `title` e o `studyPlan` inicial da fiel é objeto vazio
  (`{tasks:[],notes:"",exams:[],examDismissedOn:""}`), enquanto o teste do porte
  mantém `title === label` e `studyPlan === null` como forma interna do porte;
  o observável do DOM (título data/hora e “Plano” seco da rodada 1) é o mesmo.
  (4) O `test:janela` continua com serve fake (`SUMMA_NATIVO_SEM_REDE=1`), como
  registrado na rodada 2.

## Rodada 4 (16/12/2026) — porte 1:1 nos dados: `studyPlan` objeto, `sessions` sem `title`, POST com `title: "Summa"`

Base `12f8a61e` (merge `origin/summa-nativo/fase-1` = `693ae566`, sem conflito).
Artefatos em `capturas-opencode-catalogo/rodada4/`. Fidelidade da fiel 1.5.3 por
código (`~/Developer/summa/desk`, só leitura) e pela captura da rodada 3
(`capturas-opencode-catalogo/rodada3/fiel-rotulos-completo.json`). Nenhuma cópia
real nem `opencode serve` real foi usada; `auth.json` conferido só por `stat`.

### 1. `studyPlan` inicial — antes `null`, depois o objeto vazio da fiel

Origem na fiel: `desk/src/study/study-plan.mjs:267` `sanitizeStudyPlan(value)`
chamado por `sanitizeState`/`sanitizeCourseState` (`desk/desk-state-sanitize.cjs:86`)
em todo carregamento de estado; forma ausente/inválida cai em
`{tasks: [], notes: "", exams: [], examDismissedOn: ""}` (o mesmo do `emptyStudyPlan`
e do `loadStudyPlan`). O porte importa o arquivo fiel já copiado e intocado
`casca-real/src/study/study-plan.mjs` (adicionado ao gerador como módulo embutido;
`verify:fidelidade` continua 673/673) e aplica a MESMA regra em todas as origens:

- `casca-real/shim-boot.mjs:493` `estadoSintetico().studyPlan = sanitizeStudyPlan(undefined)` (estado virgem);
- `:551` `sanitizarLeitorRestaurado` (restauração do `estado.json` no boot);
- `:566` `dadosIniciais` (caminho legado B.1);
- `:4426-4429` `save` (o `saveState` fiel: ausente mantém o atual, presente saneia);
- `:5531` recarga após restauração de backup;
- `:2403`/`:2454` troca de matéria/Livre: `studyPlan` entra no retrato da matéria e
  volta ao plano vazio saneado quando não há retrato salvo (como o `applyCourse` fiel).

| Lado / momento | Valor de `state.studyPlan` no `init` |
|---|---|
| Fiel 1.5.3 (captura rodada 3) | `{"tasks":[],"notes":"","exams":[],"examDismissedOn":""}` |
| Porte antes | `null` |
| Porte depois | `{"tasks":[],"notes":"","exams":[],"examDismissedOn":""}` |

### 2. `sessions[0]` dos dados iniciais — antes `title = label`, depois sem `title`

A fiel (`desk/course-state-host.cjs:65-74` `courseSessions()`) devolve o descritor
`{path, started, preview, engine, label}` sem `title`; o mesmo vale para as `sessions`
do `connect` (`desk/tutor-session-ipc.cjs:87`). O porte removeu `title` dos
descritores de sessão em `casca-real/shim-boot.mjs:660-664` (`sessaoAtualVar`),
`:2115-2118`, `:2379-2385`, `:5183-5190` e em `casca-real/apoio-shim.mjs:462-470`
(`descritorPublico`, usado em `sessions` de connect/newSession/openSession).
O seletor de histórico (`desk.conversations()`) continua com `title = label` porque
o `conversationList` fiel (`desk/sidechat-store.cjs:243-258`) tem esse campo; por
isso `apoio-shim.mjs:474` tem `descritorConversa` só para `conversations()`.

| Lado / momento | `sessions[0]` inicial |
|---|---|
| Fiel 1.5.3 (captura rodada 3) | `{"path":"<BASE>/runtime153/conversations/opencode-e7972879-….json","started":1797460530893,"preview":"","engine":"opencode","label":"16/12, 19:35"}` |
| Porte antes | mesmo descritor com `"title":"16/12, 19:35"` (igual ao `label`) |
| Porte depois | mesmo descritor sem o campo `title` |

### 3. Corpo do `POST /api/session` — título igual ao da fiel (`"Summa"`)

Fiel (captura rodada 3, `sessoesCriadas` e `fakeLog`): `POST /api/session` com
`{"title":"Summa","location":{"directory":"<BASE>/runtime153/opencode-workspaces/e7972879-610a-4ddf-b122-45dc3520cd4d"}}`
(`opencode-adapter.cjs:204` usa `sessionTitle()` = `opencode.session.title` das
locales `pt-BR.json:1967`/`en.json:1967` = `"Summa"`, não o rótulo data/hora).
O porte antes mandava `title` = `"DD/MM, HH:MM"` (`apoio-shim.mjs:483`, e o teste
antigo da linha 404 exigia esse prefixo). Corrigido para
`tituloSessaoServidorTutor()` (`casca-real/tutor-fake.mjs:242`, `"Summa"`), com o
teste ajustado para exigir `"Summa"`:

| Lado | Corpo do POST `/api/session` (chaves e valores; caminho normalizado) |
|---|---|
| Fiel | `{"title":"Summa","location":{"directory":"<BASE>/runtime153/opencode-workspaces/<id-do-registro>"}}` |
| Porte depois | `{"title":"Summa","location":{"directory":"<dirCasca>"}}` (`/tmp/casca-teste-tutor-real` no harness) |

Artefatos: `rodada4/post-session-fiel.json`, `post-session-porte.json`,
`post-session-comparacao.json` (`titleIgual: true`). A diferença de estrutura do
`location.directory` (a fiel usa uma pasta `opencode-workspaces/<id>` por conversa;
o porte usa a pasta da casca porque a sessão real do tutor ainda não tem registro
por conversa) fica registrada como lacuna abaixo.

### 4. Vermelho → verde e gates

- **Vermelho (testes novos antes do produto)**:
  - `node --test tests/casca-tutor.test.mjs` → `ℹ tests 24, pass 21, fail 3`
    (`rodada4/vermelho-casca-tutor.txt`): `init` falha com `sessions[0].title`
    presente (`actual: true, expected: false`; a asserção de `studyPlan` fica depois
    dele); `connect` falha com `sessions` carregando `title`; `tutor real sem o fake`
    falha porque o `POST /api/session` não tem `title === "Summa"`.
  - `node --test tests/casca-boot-catalogo.test.mjs` → `ℹ tests 2, pass 0, fail 2`
    (`rodada4/vermelho-casca-boot-catalogo.txt`): nos dois casos
    `actual: null, expected: { tasks: [], notes: '', exams: [], examDismissedOn: '' }`.
- **Verde**:
  - `tests/casca-tutor.test.mjs`: `ℹ tests 24, pass 24, fail 0`
    (`rodada4/verde-casca-tutor.txt`).
  - `tests/casca-boot-catalogo.test.mjs`: `ℹ tests 2, pass 2, fail 0`
    (`rodada4/verde-casca-boot-catalogo.txt`).
  - Fatia + adjacentes (`casca-tutor`, `casca-boot-catalogo`, `casca-estrutural`,
    `casca-xournal-e2e-sonda`, `casca-b11-exportwhere`, `isolamento-captura`,
    `casca-leitor-conversas`, `casca-b11-biblioteca-restante`,
    `casca-retomada-legada`, `casca-r12-followup`, `casca-shim-bloco`,
    `casca-shim`): `ℹ tests 113, pass 113, fail 0` (`rodada4/fatia-adjacentes.txt`).
  - `npm test` inteiro em bash: `ℹ tests 998, pass 995, fail 0, skipped 3`
    (`rodada4/npm-test-resumo.txt`).
  - `npm run check`: `check: sintaxe ok em 391 arquivos.` (`rodada4/check.txt`).
  - `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com
    desk/src v1.5.3 (nenhum byte divergiu).` (`rodada4/fidelidade.txt`).
  - Gerador 2×: `gerar-shim-casca: shim inalterado
    (sha256-iv7VqzhL2yXkqbduirv0AamUbTcppMdz1DyRlAuTQxo=)` nas duas passagens
    (`rodada4/gerador-1.txt`, `gerador-2.txt`); `shasum -a 256 casca.html` =
    `342bb8a7dda0a13b1246391d684d1712f5cfcaf1cdbdafadc2c3ce7970bf6f1b`
    (`rodada4/gerador-sha256.txt`). O gerador ganhou `src/study/study-plan.mjs` em
    `MODULOS_EMBUTIDOS` e no regex de remoção do import
    (`scripts/gerar-shim-casca.mjs:29` e `:107`); `casca.html` só foi escrito pelo
    gerador.
  - Build `.app` pela trava (`../comum/pesado.sh ./node_modules/.bin/tauri build
    --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}'
    --bundles app`, `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
    `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`): exit 0,
    `Summa.app` 25.73 MiB, md5 do binário na cópia temporária própria
    `efadbb55ba28c06a3ecd2943652cfbb3` (`rodada4/build-app.txt`, `app-md5.txt`);
    prebuild do build registrou `shim inalterado (sha256-iv7Vqz…=)`.
  - `test:janela` 10/10 com essa cópia: `10/10 casos passaram em 58.3 s`
    (`rodada4/janela-10casos-final.log`), incluindo `casca-livre (13.7 s) …
    livre_px desvio=11` e `casca-curso (10.9 s) linhas casca=127 … desvio=13`.
- **Grep de consumidores**: `studyPlan === null`/`studyPlan: null` em
  `casca-real`/`tests`/`scripts` só restou nos testes ajustados (fora `casca-real/src`,
  intocado); `sessions[0].title` não sobrou em shim nem testes. O fallback
  `estadoEmMemoria.studyPlan || {...}` de `planoAtual` continua válido (objeto sempre
  presente).
- **Isolamento/limpeza**: `~/.local/share/opencode/auth.json` por `stat` antes e
  depois: **2316 bytes, mtime_ns 1789229617905086667** (idêntico). Nenhum processo
  da fatia vivo (`ps` final); cópia temporária do `.app` removida; disco final
  `/` com **47.466.860 KiB livres** (≥ 15 GB); árvore limpa após o commit.

### Lacunas da rodada 4 (não decido aceite)

1. **`location.directory` do `POST /api/session` difere em estrutura**: a fiel abre
   a sessão na pasta por conversa `runtime/opencode-workspaces/<id-do-registro>`
   (`tutor-engine-host.cjs:224-236` `prepareNative`/`prepareOpenCode`), o porte
   manda `deps.dirCasca()` (a pasta da casca; o `opencode serve` do Rust roda com
   `current_dir` em `runtime/opencode-workspaces`, `opencode_processo.rs:252`).
   O `title` ficou igual (`"Summa"`) e as chaves do corpo são as mesmas (`title`,
   `location`), mas não há no porte deste round um registro/workspace por conversa
   para o tutor real; alinhar o diretório exigiria criar essa pasta no Rust/host.
2. **Sem nova captura da fiel ou do serve real nesta rodada curta**: a comparação
   usou a captura fiel da rodada 3 (Electron isolado com o `fake-opencode.mjs` da
   própria 1.5.3) e o shim do porte em harness sem rede com `tutorReal: true`; o
   `test:janela` segue com serve fake (`SUMMA_NATIVO_SEM_REDE=1`), como nas rodadas
   2 e 3.
3. **`studyPlan` salvando PDF**: o `sanitizeStudyPlan` do porte é chamado sem
   `{allowed}` no `save` (o fiel passa o conjunto de PDFs autorizados e limpa link
   não autorizado); fora do escopo desta rodada, que pedia o objeto padrão em toda
   origem.
