# RESULTADO — inventário das sementes do harness e plano de recaptura (parte 1)

16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/plano-lacunas`, branch
`t3/plano-lacunas`, HEAD `0ba8a8ba` (o merge com `origin/summa-nativo/fase-1`
já estava feito em `d9864d71`; nada foi mergeado nesta tarefa). Tarefa de
leitura: sem build, sem mudança de código, `ESTADO.md`/`PARIDADE.md`
intocados. Caminhos relativos a `summa-nativo/tauri/`, salvo indicado.

**Estado do produto no HEAD (para ler as classes):** o merge da fase-1 já
removeu `semearPlanoSeVazio`/`planoSemeado` do shim (`casca-real/shim-boot.mjs:507-509`;
não existem mais por `rg`), mas `semearRevisao` continua em
`casca-real/estudo-shim.mjs:853-883` (chamada em `:900`, guarda
`sementeDeProvaAtiva` `:405`), e também continuam `semearNotas` (`:407`),
`semearStats` (`:1428`), `garantirLivroSemeado` (`casca-real/livros-shim.mjs:385`)
e `semearPrevia` (`casca-real/cartao-atividades-shim.mjs:366`). A branch
`origin/t3/sem-semente-revisao` (`d925c5a8`) ainda não está nesta HEAD.

Legenda das classes:
- **A** = semente própria do harness, reproduzível e destinada a ficar
  IGUAL dos dois lados (candidata ao módulo compartilhado). Inclui as que
  hoje só são montadas num lado quando o estado é o mesmo que o outro lado
  tem por vazio, desde que migradas para o módulo escreverem o mesmo estado
  nos dois lados.
- **B** = semente de um lado só, ou dependente da semente do porte/cópia de
  `VIRGEM`/`TEMPLATE`/`planoSemeado`/estado de produto; precisa virar A
  (pelo módulo) ou sair.
- **C** = morta/sem uso. **Nenhuma função de semente está sem chamada;**
  há 5 scripts sem citação em docs/testes (listados em §2.3) que ficam como
  candidatos a remoção depois de confirmação, não como C comprovado.

Resumo numérico do inventário: **90 declarações `function` de semente**
(9 nos 3 módulos compartilhados + 12 nas 3 `capturar-par-*` [3
`planoCongelado`, 3 `semearLojas`, 3 `semearFiel`, 3 `semearPorte`] + 4
cópias de `planoSemeado` + 65 `semear*` por script) e **~55 blocos
inline/cópias de `VIRGEM`/`TEMPLATE`/lojas** catalogados abaixo.

## 1. Inventário

### 1.1 Módulos compartilhados de semente (A)

| Arquivo:linha | Função / const | O que grava ou devolve | Lado | Par(es) que usa | Classe |
|---|---|---|---|---|---|
| `scripts/semente-b11f3.mjs:14` | `CURSO_ID` | const `'curso-b1'` | ambos | todos abaixo | A |
| `scripts/semente-b11f3.mjs:17` | `diaLocalDe(segundos)` | não grava; dia local via `studystats.dayNumber` | ambos | `sementeRevisao`, `sementeRevisaoFutura` | A |
| `scripts/semente-b11f3.mjs:27` | `montarSementeRevisao(defs)` | em memória: `reviewStore` (`{curso-b1: [...]}` com `ref {name:'sintetico.pdf',page:2,path:''}`) e `scheduleStore` (`{version:1,courses:{...items}}`, id `sha1(keySource(...)).slice(0,16)`, `due` em dia local) | ambos | base de `sementeRevisao`/`sementeRevisaoFutura` | A |
| `scripts/semente-b11f3.mjs:47` | `sementeRevisao()` | devolve 4 itens (perguntas sintéticas) com `due = hoje-1, hoje, hoje+1, hoje+3` e `vencendoHoje:2`; **depende de `Date.now()`** | ambos | `capturar-153-b11f3`, `provar-tauri-b11f3`, `capturar-par-plano-checkbox`, `capturar-par-plano-lacunas`, `capturar-par-estatisticas-relogio` | A (ver ressalva de hash em §3) |
| `scripts/semente-b11f3.mjs:66` | `sementeRevisaoFutura(dias=30)` | devolve 1 item com `due=hoje+30` e `vencendoHoje:0` | ambos | via `semente-mesa-limpa.mjs` | A |
| `scripts/semente-b11f3.mjs:76` | `escreverSementeRevisao(dir, semente)` | grava `<dir>/review.json` e `<dir>/review-schedule.json` (JSON indent 1 + `\n`) | ambos | `capturar-153-b11f3` (raiz), `provar-tauri-b11f3` (`estudo/`), os 3 `capturar-par-*` (`dirDasLojas`), `semente-mesa-limpa` (`estudo/`) | A |
| `scripts/semente-mesa-limpa.mjs:23` | `planoLimpo()` | devolve `studyPlan` limpo: 1 tarefa `tarefa-mesa-limpa` `done:true`, `text:''`; `notes:''`, `exams:[]`, `examDismissedOn:''` | ambos | via `escreverSementeMesaLimpa`/testes | A |
| `scripts/semente-mesa-limpa.mjs:39` | `escreverSementeMesaLimpa(dirEstudo)` | grava `review.json`/`review-schedule.json` em `dirEstudo` via `sementeRevisaoFutura(30)` e devolve `{plano, hoje, due}` | porte hoje (fiel precisa passar a chamar igual) | `provar-tauri-b11attach`, `provar-tauri-b11d23phone`, `provar-tauri-exportwhere`, `provar-tauri-openimage`, `provar-tauri-phone-sonda-fonte`, `provar-tauri-phonepar`, `provar-tauri-r3par`, `medir-acessibilidade-mac` | A |
| `scripts/semente-estatisticas-congelada.mjs:16-17` | `INSTANTE_CONGELADO_MS`, `CURSO_ID_CONGELADO` | const: `2026-12-14T15:00:00.000Z` e `'curso-b1'` | ambos | 3 `capturar-par-*` | A |
| `scripts/semente-estatisticas-congelada.mjs:28` | `diaCongelado()` | não grava; dia local do instante congelado | ambos | `capturar-par-estatisticas-relogio` (`:175`) | A |
| `scripts/semente-estatisticas-congelada.mjs:33` | `montarStoreStatsCongelado()` | devolve `study-stats.json` congelado: `activity` 6 dias (`seconds` 1800/2700/1200/3600/900/2400, `sessions` 1-3), 4 `prompts` `semente-b7-*`, `usage:{}`, `meta` com `createdAt/activeAt/frozen/beats:0/timer running seconds:120/startedAt` | ambos | 3 `capturar-par-*` via `textoStoreStatsCongelado` | A |
| `scripts/semente-estatisticas-congelada.mjs:81` | `textoStoreStatsCongelado()` | devolve string JSON indent 1 + `\n`; gravada por `semearLojas` em `<dirDasLojas>/study-stats.json` | ambos | 3 `capturar-par-*` | A |
| `scripts/semente-estatisticas-congelada.mjs:96` | `extrairTextosDeTempo(linhas)` | **não é semente**; extrai textos de tempo/duração de despejo para a comparação | ambos | `capturar-par-estatisticas-relogio` | fora do módulo (helper de comparação; não precisa de allowlist de semente) |

### 1.2 Blocos inline duplicados nas 3 `capturar-par-*` (A — unificar no módulo)

Os três scripts fazem par consigo mesmos (`semearFiel` + `semearPorte` no
mesmo arquivo) e repetem `planoCongelado`/`semearLojas`. O que gravam:

| Arquivo:linha | Bloco | O que grava | Lado | Par | Classe |
|---|---|---|---|---|---|
| `scripts/capturar-par-plano-checkbox.mjs:77` | `comRelogioCongelado` | helper: congela `Date.now = INSTANTE_CONGELADO_MS` durante a construção | harness | `capturar-par-plano-checkbox` | A (companheiro) |
| `scripts/capturar-par-plano-checkbox.mjs:88` | `planoCongelado()` | em memória: 3 tarefas (`tarefa-b7-1` marcada, `tarefa-b7-2` "Fazer o exercício 1.2 (f(3))", `tarefa-b7-3`), `notes:'Plano sintético da prova B.7.'`, 1 prova `prova-b7-1` `Simulado sintético B.7` em `INSTANTE+3d` (17/12/2026) | ambos | idem | A |
| `scripts/capturar-par-plano-checkbox.mjs:110` | `semearLojas(dir)` | grava `review.json`/`review-schedule.json` (`sementeRevisao`), `pdf-notes.json` `{ }\n`, `study-stats.json` congelado | ambos (`runtime/` fiel, `casca/estudo/` porte) | idem | A |
| `scripts/capturar-par-plano-checkbox.mjs:118` | `semearFiel(iso)` | cria `runtime/` (config/desk/estado/home/tmp), chama `semearLojas(runtime)`, grava `desk.json` com `studyPlan` na raiz + `courseStates[curso].studyPlan` + `state.studyPlan`, sessão nativa criada sob relógio congelado; `estado.json` espelho | fiel | idem | A |
| `scripts/capturar-par-plano-checkbox.mjs:156` | `semearPorte(iso)` | cria `casca/`, `dados/`, chama `semearLojas(casca/estudo)`, grava `estudo/tutor-sessoes.json` (sessão `ses_local_1` com `label` data/hora do instante congelado e `started=INSTANTE`), `config.json`, `estado.json` (`studyPlan: planoCongelado()`), `janela-limites.json` 1100×700 | porte | idem | A |
| `scripts/capturar-par-plano-lacunas.mjs:95` | `comRelogioCongelado` | helper igual | harness | `capturar-par-plano-lacunas` | A |
| `scripts/capturar-par-plano-lacunas.mjs:106` | `planoCongelado()` | normal = igual ao checkbox; `modoCena==='vazio'` (§`:107-111`) = `{tasks:[], notes:'Notas sintéticas do plano vazio.', exams:[], examDismissedOn:''}` | ambos | idem | A |
| `scripts/capturar-par-plano-lacunas.mjs:134` | `semearLojas(dir)` | igual ao checkbox | ambos | idem | A |
| `scripts/capturar-par-plano-lacunas.mjs:142` | `semearFiel(iso)` | igual ao checkbox (sessão nativa sob relógio congelado; `estado.json` espelho) | fiel | idem | A |
| `scripts/capturar-par-plano-lacunas.mjs:180` | `semearPorte(iso)` | igual ao checkbox + `tutor-sessoes.json` e `estado.json` com `courseId`, `activeCourseId`, `composerPins:['check']` | porte | idem | A |
| `scripts/capturar-par-estatisticas-relogio.mjs:87` | `planoCongelado()` | igual ao checkbox (normal) | ambos | `capturar-par-estatisticas-relogio` | A |
| `scripts/capturar-par-estatisticas-relogio.mjs:109` | `semearLojas(dir)` | igual ao checkbox | ambos | idem | A |
| `scripts/capturar-par-estatisticas-relogio.mjs:117` | `semearFiel(iso)` | igual ao checkbox, mas `createNativeConversation` sem relógio congelado (`:136`) | fiel | idem | A |
| `scripts/capturar-par-estatisticas-relogio.mjs:153` | `semearPorte(iso)` | igual ao checkbox, **sem** `tutor-sessoes.json` (só config/estado/janela-limites) | porte | idem | A |

### 1.3 Funções `semear*`/`planoSemeado` por script (B — lado único ou cópia do porte)

Abreviações: **C+D** = grava `config.json` + `desk.json` no runtime isolado
(matéria sintética, sessão nativa, tema/bounds/opções); **C+D+E** = também
`estado.json` (espelho do porte/fiel); **lojas** = review/schedule/stats;
**tutor** = `estudo/tutor-sessoes.json`; **par** = scripts que formam o par
com este (o próprio arquivo quando não há script separado). Todas as
funções abaixo são **B**: só um dos lados as executa e/ou dependem de
semente do produto/cache; o estado final precisa migrar para o módulo (§3)
ou sair.

#### 1.3.1 Lado fiel (`capturar-153-*`, `capturar-fiel-*`)

| Arquivo:linha | Função | O que grava | Par | Classe |
|---|---|---|---|---|
| `scripts/capturar-153-atualizador-local.mjs:46` | `semearRuntime(runtime,tema)` | C+D+E (`curso-b1` "Cálculo ILucas"; desk/estado com tema, 390, 0.5, `passivityNotice`, `releaseNotesSeen 1.5.3`, `pdfs:[]`) | `provar-atualizador-local` (copia `VIRGEM`) | B |
| `scripts/capturar-153-b11attach.mjs:172` | `semear(iso,pastaCursoSeed)` | config em `userDataDir` (vault/runtime/opencode/curso), `pi-<epoch>.jsonl` vazio, vault/`Summa`, pasta de anexo; **`desk.json` inline em `:200-205`** (sessão, tema, bounds 1191×763, pt-BR, releaseNotes, 390/0.5) | `provar-tauri-b11attach` (usa `escreverSementeMesaLimpa`) | B |
| `scripts/capturar-153-b11d23phone.mjs:193` | `semear(iso)` | config em `userDataDir`, `pi-<epoch>.jsonl`, `desk-ui.json {sidebarWidth:392}`; **`escreverDeskTema` inline `:215-222`** | `provar-tauri-b11d23phone` (mesaLimpa) | B |
| `scripts/capturar-153-b11d2d3.mjs:53` | `semearRuntime()` | C+D+E + `free/sessao-prova-d2d3/{workspace.json,materials/Aula-base.pdf}` sintéticos | `provar-tauri-b11d2d3` (inline) | B |
| `scripts/capturar-153-b11editor.mjs:63` | `semearRuntime()` | C+D+E (desk sem `pdfs`, `bounds 1191×763`, matéria sem PDF, PDF sintético em `avulso/`) + `pdf-notes.json` `{"curso-b1": []}` | `provar-tauri-b11editor` | B |
| `scripts/capturar-153-b11f10.mjs:50` | `semearRuntime()` | C+D (curso `curso-b11f10`, `study{xopp}`, sessão nativa) + `exam-rounds/<sha>.json` (`Tentando`, prova `simulado-1` 20/12) quando `cenario==='rodada'` (`:86-98`) | `provar-tauri-b11f10` (copia `TEMPLATE` b11f8) | B |
| `scripts/capturar-153-b11f12.mjs:47` | `semearRuntime()` (async) | C+D + publica peça sintética (`PECA_SINTETICA`) na `activity-store` da cópia fiel (`:79-88`) | `provar-tauri-b11f12` (copia `TEMPLATE` b11f8) | B |
| `scripts/capturar-153-b11f14.mjs:74` | `semearRuntime()` | C+D + copia `PACK938` para `runtime/geogebra` (`:81`) | `provar-tauri-b11f14` (inline) | B |
| `scripts/capturar-153-b11f16.mjs:64` | `semearRuntime()` | C+D (sessão nativa; 1600×1020) | `provar-tauri-b11f16` / `b11f16-lateral` | B |
| `scripts/capturar-153-b11f19.mjs:52` | `semearRuntime()` | C+D (bounds 1191×763; aba Livre) | `provar-tauri-b11f19` | B |
| `scripts/capturar-153-b11f3.mjs:49` | `planoSemeado()` | devolve plano B.7 com prova em hoje+3 (cópia literal do produto); gravado no `desk.json` em `:105-106` (3 lugares) | `provar-tauri-b11f3` | B |
| `scripts/capturar-153-b11f3.mjs:65` | `semearRuntime()` | C+D + copia `VIRGEM/livros` (`:72`), chama `escreverSementeRevisao` (`:73-74`), copia `pdf-notes.json` e `Notas/*.md` do runtime do porte (`:76-90` — semente `semearNotas` do shim), grava desk/estado | `provar-tauri-b11f3` | B |
| `scripts/capturar-153-b11f5.mjs:44` | `semearRuntime()` | C+D (curso `curso-b11f5`, `study{xopp:''}`, `passivityNotice`, bounds 1190×763) | `provar-tauri-b11f5` (`VIRGEM`) | B |
| `scripts/capturar-153-b11f8.mjs:61` | `semearRuntime()` | C+D (curso `curso-b11f8`, `study`, 390/0.5, `sidechatAlwaysOnTop:true`, `sidechatDetached:false`, 1600×1020) | `provar-tauri-b11f8` (inline) | B |
| `scripts/capturar-153-b11follow.mjs:148` | `semearRuntime()` | C+D + descritor de conversa nativa (`SES_ID`/`nativeEstablished`/`preview`/`started T1`/`messages` em `historico`) + `cards/<sha>.json` em `nota` (`:168-176`) + **fake-seed inline `:260-261`** (histórico do fake) | `provar-tauri-b11follow` | B |
| `scripts/capturar-153-b11pend.mjs:78` | `semear(dialogo)` | C+D + `vault/Summa` + `config` em `userData` no modo diálogo; opcional publica peça (`quadro`, `:120-133`) | `provar-tauri-b11pend`/`b11porte` | B |
| `scripts/capturar-153-b11r2.mjs:57` | `semearRuntime()` | C+D + 2 conversas nativas com preview/`started T1/T2` + `chat-library.json` com rótulo da segunda | `provar-tauri-b11r2` | B |
| `scripts/capturar-153-b11r5.mjs:65` | `semearRuntime()` | C+D+E (PDF em `estado.pdfs`, `pdf-notes.json` `{"curso-b1": []}`, bounds 1191×763) | sem `provar-tauri-b11r5` (só fiel) | B |
| `scripts/capturar-153-b11r5menu.mjs:65` | `semearRuntime()` | C+D+E (`pdfs` com `PDF_AULA`, `pdf-notes` vazio, bounds 1191×763) | `provar-tauri-b11r5menu` (TUTOR_FAKE semeia review no boot) | B |
| `scripts/capturar-153-b11sel.mjs:62` | `semearRuntime()` | C+D+E (`pdf-notes` vazio, PDF `PDF_AULA`, bounds 1191×763) | `provar-tauri-b11sel` (TUTOR_FAKE semeia review) | B |
| `scripts/capturar-153-b3.mjs:32` | `semearRuntime()` | C+D + PDF sintético copiado ao curso/sessão | histórico F0 (sem `provar-tauri-b3`) | B |
| `scripts/capturar-153-b4.mjs:26` | `semearRuntime()` | C+D + PDF sintético | histórico F0 | B |
| `scripts/capturar-153-b5.mjs:34` | `semearRuntime()` | C+D (painel vazio, sessão nativa) | histórico F0 | B |
| `scripts/capturar-153-b6.mjs:34` | `semearRuntime()` | C+D + PDF sintético + `idioma`/tema/`releaseNotesSeen` | `provar-tauri-g4` / `provar-tauri-b6` config (via `B6_SEED_ORIGEM`) | B |
| `scripts/capturar-153-b7.mjs:39` | `planoSemeado()` | cópia do plano B.7 (prova hoje+3) gravado no `desk.json` 3 lugares (`:98-99`) | `provar-tauri-b7` | B |
| `scripts/capturar-153-b7.mjs:55` | `semearRuntime()` | C+D+E + **copia `PROVA_TAURI/livros` e `estudo/{review,review-schedule,pdf-notes,study-stats}` (`:64-70`) e `Notas/*.md` (`:71-78`)** — semente antiga do shim no cache | `provar-tauri-b7` | B |
| `scripts/capturar-153-caderno-anotacoes.mjs:48` | `planoSemeado()` | cópia do plano B.7 nos 3 lugares (`:119-120`) | `provar-tauri-caderno-anotacoes` | B |
| `scripts/capturar-153-caderno-anotacoes.mjs:86` | `semearRuntime()` | C+D+E + **copia `TEMPLATE/livros`, `TEMPLATE/estudo/*.json` (`:93-96`) e `Notas/*.md` (`:80`)**; sessão com `started` fixo 15/12 14:32; xopp sintético | `provar-tauri-caderno-anotacoes` | B |
| `scripts/capturar-153-cdp.mjs:48` | `semearRuntime(runtime,tema)` | C+D+E mínimo (curso-b1, tema, 390/0.5, `pdfs:[]`) | helper de capturas CDP (usado por scripts de cdp) | B |
| `scripts/capturar-153-exportwhere.mjs:107` | `semear(iso)` | config em `userData`, `pi-<epoch>.jsonl` vazio, `desk-ui.json`, `desk.json` inline `:120-129` e reescrito por tema em `:208-213` | `provar-tauri-exportwhere` (mesaLimpa) | B |
| `scripts/capturar-153-fatia-janela.mjs:74` | `semearRuntime()` | C+D (`curso-sintetico`, bounds 1100×700, symlink `geogebra/PACK938`) | `provar-tauri-fatia-janela` | B |
| `scripts/capturar-153-fullscreen.mjs:37` | `planoSemeado()` | cópia do plano B.7 nos 3 lugares (`:93-94`) | `provar-tauri-b11f4 fullscreen` | B |
| `scripts/capturar-153-fullscreen.mjs:53` | `semearRuntime()` | C+D+E + **copia `PROVA_TAURI/livros`/`estudo/*.json` (`:62-68`) e `Notas/*.md` (`:69-73`)** | `provar-tauri-b11f4 fullscreen` | B |
| `scripts/capturar-153-g4.mjs:34` | `semearRuntime()` | C+D (curso-estudo-b1, PDF, `releaseNotesSeen` 1.5.3 ou 1.4.0 no cenário novidades) | `provar-tauri-g4` | B |
| `scripts/capturar-153-opencode-estrutural.mjs:64` | `semearRuntime()` | C+D+E (`curso-opencode-real`, `opencodePath` real, estado com `releaseNotesSeen` em `state`) | `provar-tauri-opencode-estrutural` | B |
| `scripts/capturar-153-openimage.mjs:215` | `semear(iso,pastaCursoSeed)` | config em `userData`, sessão `pi-*`, `desk-ui.json`, PNG sintético preparado em `learning/saida/`; **desk inline `:303-308`** | `provar-tauri-openimage` (mesaLimpa) | B |
| `scripts/capturar-153-phone-sonda-fonte.mjs:87` | `semear(iso)` | config em `userData`, sessão `pi-*`, `desk-ui.json`; **`escreverDeskTema` inline `:105-112`** | `provar-tauri-phone-sonda-fonte` (mesaLimpa) | B |
| `scripts/capturar-153-phonepar.mjs:184` | `semear(iso)` | idem `phone-sonda-fonte`; **desk inline `:202-213`** | `provar-tauri-phonepar` (mesaLimpa) | B |
| `scripts/capturar-153-r3par.mjs:156` | `semear(iso,pastaCursoSeed,areaDestino)` | config em `userData`, `pi-*`, `desk-ui.json`, `mesa-backup.json`, material PDF sintético, `learning/Courses`; **desk inline `:311-316`** | `provar-tauri-r3par` (mesaLimpa) | B |
| `scripts/capturar-153-tutormesa.mjs:50` | `semearRuntime()` | C+D (`study`, bounds 1190×763; sessão com `started` fixo) | `provar-tauri-tutormesa` (`VIRGEM`) | B |
| `scripts/capturar-153-tutorreal.mjs:53` | `semearRuntime()` | C+D (igual tutormesa) | `provar-tauri-tutorreal` (`VIRGEM`) | B |
| `scripts/capturar-fiel-153-opencode-rotulos.mjs:43` | `semearRuntime()` | C+D+E (`curso-rotulos-fiel`, tema claro, releaseNotes) | fiel standalone (paridade de rótulos) | B |

Blocos inline do lado fiel sem função `semear*` (além dos citados acima):
`capturar-153-b11-ambitus.mjs:67-88` (config+estado+desk+xopp),
`capturar-153-b11.mjs:68-94` (config+desk+PDF ou desk só tema no virgem),
`capturar-153-b8.mjs:68-94`, `capturar-153-b9.mjs:67-92`,
`capturar-153-b11f6.mjs:80-125` (desk com `studyPlan` próprio
`Revisar derivadas`/`Simulado B.11f6` e curso rico),
`capturar-153-b11f7.mjs:91-110` (config+desk; sem par porte no worktree),
`capturar-153-b11f15.mjs:83-107` (`sementeLeitor`: config+estado+desk com
`PDF_AULA`), `capturar-153-virgem.mjs:37-39` (desk só `bounds`),
`capturar-tauri-webdriver.mjs:134-142` (config+estado mínimo WebDriver).
Todos **B**.

#### 1.3.2 Lado porte / utilitários (`provar-tauri-*`, `provar-*`, `medir-*`, `prova-*`)

| Arquivo:linha | Função | O que grava | Par / uso | Classe |
|---|---|---|---|---|
| `scripts/medir-acessibilidade-mac.mjs:243` | `semearRuntime(iso,tema)` | C+E+desk (`curso-b9`, bounds 80,80 1100×700) + `escreverSementeMesaLimpa(estudo)` (mesaLimpa=plano+review futura) + `janela-limites.json` | medição de acessibilidade (usa `mesaLimpa` A) | B (migra para módulo) |
| `scripts/prova-instalador-windows.mjs:127` | `semearRuntimeIsolado(runtime,marcador)` | config/desk/estado/janela-limites mínimos (`curso-instalador`, tema light) | prova de instalador Windows/CI | B |
| `scripts/prova-isolamento-webview.mjs:48` | `semearCasca(dir)` | config/estado mínimos (`curso-prova`, bounds 1191×763, `estudo/`), guarda `conferirSementeSintetica` | teste de isolamento global | B |
| `scripts/provar-fiel-opencode-catalogo.mjs:42` | `semearRuntime()` | C+D+E (`curso-opencode-real`, opencode real, `state.releaseNotesSeen`) | paridade catálogo fiel | B |
| `scripts/provar-fiel-opencode-real-copia.mjs:64` | `semearRuntime()` | C+D (PDF opcional + `opencodePath` real) | prova OpenCode real | B |
| `scripts/provar-fiel-xournal-e2e.mjs:61` | `semearRuntime()` | C+D (`opencodePath` real, sem PDF) | prova Xournal e2e | B |
| `scripts/provar-fix-livros-progresso.mjs:38` | `semearConfigSintetica()` | config/estado/janela-limites mínimos (`curso-b1`, light, bounds 1100×700) | prova fix livros/CI | B |
| `scripts/provar-mediabox-n37.mjs:94` | `semearPorte()` | config/estado (`free/s1` workspace+`Aula-base.pdf`, `sha256` zero) | prova Mediabox n37 | B |
| `scripts/provar-pdf-escala.mjs:43` | `semearRuntime(runtime)` | config/estado (`free/s1`, PDF sintético, sha real) | prova PDF escala | B |
| `scripts/provar-tauri-anotacao-remover.mjs:40` | `semearRuntime(dir)` | config/estado mínimos (`curso-anotacoes`) | prova anotação | B |
| `scripts/provar-tauri-b11-ambitus-gui.mjs:84` | `semear(runtime)` | config/estado/desk (bounds 1191×763, `inkReading`, `modelDefault`, `study`, xopp sintético) | par Ambitus (fiel `capturar-153-b11-ambitus`) | B |
| `scripts/provar-tauri-b11attach.mjs:93` | `semear(iso)` | config + **`escreverSementeMesaLimpa(estudo)`** (plano/revisão) + estado (`studyPlan: mesaLimpa.plano`) + tutor + anexo sintético | `capturar-153-b11attach` | B (A no helper; fiel precisa escrever igual) |
| `scripts/provar-tauri-b11d23phone.mjs:156` | `semear(iso)` | config + `escreverSementeMesaLimpa` + estado + tutor | `capturar-153-b11d23phone` | B |
| `scripts/provar-tauri-b11editor.mjs:55` | `semearRuntime()` | config/estado + `estudo/pdf-notes.json` `{"curso-b1": []}` (anti-semente de notas) | `capturar-153-b11editor` | B |
| `scripts/provar-tauri-b11r5menu.mjs:57` | `semearRuntime()` | config/estado + `estudo/pdf-notes.json` vazio | `capturar-153-b11r5menu` | B |
| `scripts/provar-tauri-b11sel.mjs:45` | `semearRuntime()` | config/estado + `estudo/pdf-notes.json` vazio | `capturar-153-b11sel` | B |
| `scripts/provar-tauri-b7.mjs:40` | `semearConfigB7()` | cria `DIR_VIRGEM` (config/estado light, `janela-limites` 1100×700, guarda); boot com tutor fake deixa o shim semear revisão/plano e esse runtime é cacheado como `casca-b7-prova/virgem` | `provar-tauri-b7` (cenários `livros`/`plano`/`tinta`/`caderno`/`estatisticas`/`editorpar` usam-no), `capturar-153-b7`, `capturar-153-fullscreen`, `capturar-153-caderno-anotacoes`, `provar-tauri-b11f3/4/5/tutormesa/tutorreal/b11/b8/atualizador` | B |
| `scripts/provar-tauri-caderno-anotacoes.mjs:68` | `semearPorte()` | copia `TEMPLATE/livros` e `TEMPLATE/estudo/*.json`, `Notas/*.md` (do `B7_SEED_DIR`/virgem), xopp, config/estado/janela-limites/tutor com sessão `Sessão de 15/12, 14:32` | `capturar-153-caderno-anotacoes` | B |
| `scripts/provar-tauri-exportwhere.mjs:121` | `semear(iso)` | config + `escreverSementeMesaLimpa` + estado (`studyPlan`) + tutor | `capturar-153-exportwhere` | B |
| `scripts/provar-tauri-g4.mjs:109` | `semear()` | copia `B6_SEED_ORIGEM` (runtime semeado pela fiel b6) + grava `estado.json` (tema/idioma/releaseNotes) | `capturar-153-b6`/`provar-tauri-b6 config` | B |
| `scripts/provar-tauri-nota-markdown.mjs:51` | `semearRuntime(dir,tema)` | config/estado + nota `.md` sintética + `tutor-sessoes.json` + `cards.json` (cartão pending) | prova nota markdown | B |
| `scripts/provar-tauri-opencode-estrutural.mjs:74` | `semear()` | config/estado (`modelRecents`/`modelLast` com modelo grátis ao vivo) + `janela-limites` + `tutor-sessoes` (`sondaSinal:'aguardando'`, `selecao`) | `capturar-153-opencode-estrutural` | B |
| `scripts/provar-tauri-openimage.mjs:206` | `semear(iso)` | config + `escreverSementeMesaLimpa` + estado + tutor + PNG em `saida/` | `capturar-153-openimage` | B |
| `scripts/provar-tauri-phone-sonda-fonte.mjs:58` | `semear(iso)` | config + `escreverSementeMesaLimpa` + estado + tutor | `capturar-153-phone-sonda-fonte` | B |
| `scripts/provar-tauri-phonepar.mjs:191` | `semear(iso)` | config + `escreverSementeMesaLimpa` + estado + tutor | `capturar-153-phonepar` | B |
| `scripts/provar-tauri-r3par.mjs:160` | `semear(iso,areaDestino)` | config + `escreverSementeMesaLimpa` + estado + tutor + `mesa-backup.json` + PDF sintético | `capturar-153-r3par` | B |
| `scripts/retrato-dados-reais.mjs:161` | `semearSentinelasSinteticas(opcoes)` | **não é semente de par**: com `CI=true`, cria sentinelas em pastas de dados reais e runtime sintético `summa-guardas-ci-runtime-real` (`desk.json {"sentinela":"guardas-ci"}`, `livros/` sentinela) | guarda de CI (`retrato-dados-reais.mjs semear`/testes) | fora de par (exceção explícita no check) |

### 1.4 Blocos inline e cópias de `VIRGEM`/`TEMPLATE` do lado porte (B)

Todos são cópia de estado de produto/cache ou seed inline de um lado; não
sobrevivem ao critério "sem semente" sem virarem chamada do módulo A.

| Arquivo:linha | Bloco / origem copiada | O que grava | Par/uso | Classe |
|---|---|---|---|---|
| `scripts/provar-tauri-b11.mjs:23-36` | copia `casca-b7-prova/virgem` (`SEED_ORIGEM`) | runtime `semente/` B.7 inteiro (transcrito+lojas) | `capturar-153-b11` | B |
| `scripts/provar-tauri-b8.mjs:23-36` | copia `casca-b7-prova/virgem` | runtime `semente/` B.7 | `capturar-153-b8` | B |
| `scripts/provar-tauri-b9.mjs:30-48` | copia `casca-b6-prova/virgem` + `remendarEstado` | runtime B.6 remendado | `capturar-153-b9` | B |
| `scripts/provar-tauri-b6.mjs:130-141,208-238` | estado `{uiLanguage:'pt-BR'}`/`janela-limites`; ou copia `B6_SEED_ORIGEM` e espelha `desk.json` em `estado.json` | runtime `DIR_VIRGEM` | `capturar-153-b6`/`provar-tauri-g4` | B |
| `scripts/provar-tauri-b6b.mjs:19-28` | config/estado inline (`curso-b6b`, light, 390/0.5, releaseNotes) | runtime `virgem` | prova b6b | B |
| `scripts/provar-tauri-b11f3.mjs:78-101` | `sementeRevisao`+`escreverSementeRevisao` (A) + copia `VIRGEM/livros` (`:88`) + config/estado/janela-limites + `estudo/pdf-notes.json` `{}` | runtime `casca-<tema>` | `capturar-153-b11f3` | B (livros/fixture fora do módulo) |
| `scripts/provar-tauri-b11f4.mjs:37,97-99` | copia `casca-b7-prova/virgem` (`SUMMA_B11F4_VIRGEM`) | runtime `casca-<tema>` inteiro (review/plano antigos) | `capturar-153-fullscreen` | B |
| `scripts/provar-tauri-b11f5.mjs:40,100-146` | copia `VIRGEM` ou `SUMMA_B11F5_RUNTIME_ORIGEM`; injeta `study`, `passivityNotice`, bounds 1190×763, corrige `config`, `janela-limites`, `tutor-sessoes` (`Conversa 1`, started fixo) | runtime `casca-<cenario>-<tema>` | `capturar-153-b11f5` | B |
| `scripts/provar-tauri-b11f8.mjs:99-127` | config/estado inline (`estudo/` vazio, `study`, 390/0.5, `sidechatAlwaysOnTop`, bounds 1600×1020, TUTOR_FAKE) — boot grava `review.json`/`review-schedule.json` por `semearRevisao` | runtime que vira `casca-b11f8-prova/casca-lado-claro` (TEMPLATE de f10/f12) | `capturar-153-b11f8` | B |
| `scripts/provar-tauri-b11f10.mjs:33,57-74` | copia `casca-b11f8-prova/casca-lado-claro` + `estado.theme/study{xopp}` + `caderno-b11f10.xopp` | runtime `casca-<cenario>-<tema>` | `capturar-153-b11f10` | B |
| `scripts/provar-tauri-b11f12.mjs:28,52-62` | copia o mesmo `TEMPLATE` b11f8 + `estado.theme` | runtime `casca-peca12-<tema>` | `capturar-153-b11f12` | B |
| `scripts/provar-tauri-tutormesa.mjs:32,70-109` | copia `VIRGEM`; ajusta `study`, `passivityNotice`, bounds 1190×763, `config` (`opencodePath:''`, caminhos), `janela-limites`, `tutor-sessoes` (`15/12, 12:00`, started fixo 1797346800000) | runtime `casca-mesa-<tema>` | `capturar-153-tutormesa` | B |
| `scripts/provar-tauri-tutorreal.mjs:37,75-121` | copia `VIRGEM`; mesmo ajuste (study vazio no `desligado`, `tutor-sessoes` igual) | runtime `casca-<cenario>-<tema>` | `capturar-153-tutorreal` | B |
| `scripts/provar-atualizador-local.mjs:142-160` | copia `casca-b7-prova/virgem` (`sementeB7`) ou grava estado mínimo `{uiLanguage:'pt-BR',pdfs:[],releaseNotesSeen:'0.1.0'}` | runtime `casca-prova` | `capturar-153-atualizador-local`/prova atualizador | B |
| `scripts/provar-tauri-g4.mjs:109-121` | copia `B6_SEED_ORIGEM` + grava `estado.json` com tema/idioma/releaseNotes | runtime `DIR` | `capturar-153-b6`/config g4 | B |
| `scripts/provar-tauri-b11f14.mjs:60-88` | config/estado inline (`study/` criado, `curso-b1`, tema, 390/0.5, passivity, releaseNotes, bounds 1600×1020) | runtime `casca` | `capturar-153-b11f14` | B |
| `scripts/provar-tauri-b11f15.mjs:75-120` | config/estado inline (`curso-b1`, `pdfs` com `livro-outline.pdf`, bounds) | runtime `casca` | `capturar-153-b11f15` | B |
| `scripts/provar-tauri-b11f16.mjs:78-104` | config/estado inline (`curso-b1`, 390/0.5, releaseNotes, bounds 1600×1020) | runtime `casca` | `capturar-153-b11f16` | B |
| `scripts/provar-tauri-b11f16-lateral.mjs:30-55` | config/estado inline (`curso-b1`, light, 390/0.5, releaseNotes, bounds 1600×1020) | runtime `casca` | `capturar-153-b11f16` (lateral) | B |
| `scripts/provar-tauri-b11f19.mjs:65-85` | config/estado inline (`curso-b1`, tema, 390/0.5, releaseNotes, bounds 1191×763) | runtime `casca` | `capturar-153-b11f19` | B |
| `scripts/provar-tauri-b11f11.mjs:62-82` | cria `curso-b1/material`, `estudo`, config mínimo se ausente; funde `estado.bounds` com estado reaproveitado | runtime `B11_PROVA_BASE/runtime` | `capturar-153-b11f11` | B |
| `scripts/provar-tauri-b11follow.mjs:147-189` | config/estado/tutor-sessoes (`SES_ID`, preview, T1) + `cards.json` + `fake-seed.json` (histórico de mensagens) | runtime `tauri-...` | `capturar-153-b11follow` | B |
| `scripts/provar-tauri-b11pend.mjs:102-130` | config/estado/tutor-sessoes com 2 sessões (`Conversa 1/2`, T1/T2) | runtime `BASE/casca-...` | `capturar-153-b11pend` | B |
| `scripts/provar-tauri-b11porte.mjs:177-206` | config/estado/tutor-sessoes 2 sessões + guarda local de semente | runtime `BASE/casca-...` | `capturar-153-b11pend`/`b11porte` | B |
| `scripts/provar-tauri-b11r2.mjs:80-115` | config/estado/tutor-sessoes 2 sessões + `estudo/chat-library.json` | runtime `tauri-...` | `capturar-153-b11r2` | B |
| `scripts/provar-tauri-b11d2d3.mjs:110-150` | config/estado (`free/s1` workspace + `Aula-base.pdf` com sha) | runtime `tauri-...` | `capturar-153-b11d2d3` | B |
| `scripts/provar-tauri-fatia-janela.mjs:145-190` | config/estado inline (`curso-b1`, 390/0.5, passivity, releaseNotes, bounds 1100×700) | runtime `casca` | `capturar-153-fatia-janela` | B |
| `scripts/provar-ambitus-real-b11.mjs:90-118` | config/estado/desk inline (`curso-b1`, `inkReading`, `modelDefault`, bounds 1191×763, `study`, xopp) | runtime isolado | prova Ambitus real | B |
| `scripts/provar-opencode-real-copia.mjs:65-81` | config/estado inline (`curso-opencode-real`, tema, releaseNotes, setupCompleted) + `tutor-sessoes.json` com `selecao` do modelo grátis ao vivo | prova OpenCode real | B |
| `scripts/provar-tauri-opencode-catalogo.mjs:42-59` | config/estado/janela-limites + `tutor-sessoes.json` vazio (`selecao:null`) | prova catálogo porte | B |
| `scripts/provar-tauri-xournal-e2e.mjs:70-84` | config/estado + `tutor-sessoes.json` com `selecao` do modelo ao vivo | prova Xournal porte | B |
| `scripts/provar-tutor-opencode-real.mjs:57-67` | config/estado inline (`curso-tutor-real`, tema, releaseNotes, setupCompleted) | prova tutor OpenCode real | B |

Cópia de `casca-b7-prova/virgem` (direta ou via template) também atinge
`provar-tauri-b11f10`/`b11f12` (TEMPLATE b11f8), `provar-tauri-b11f3`
(`livros/`), `provar-atualizador-local`, `provar-tauri-b11`/`b8`/`b9`
(`casca-b6-prova/virgem`), `provar-tauri-b6` e `provar-tauri-g4`
(`B6_SEED_ORIGEM`): todos listados acima.

## 2. Classificação consolidada

### 2.1 A — candidatas ao módulo compartilhado (com ressalva)

- Os 3 módulos `semente-b11f3.mjs`, `semente-mesa-limpa.mjs`,
  `semente-estatisticas-congelada.mjs` (12 funções + 4 consts; `extrairTextosDeTempo`
  fica como helper de comparação).
- As 12 funções duplicadas nas 3 `capturar-par-*` (`planoCongelado`,
  `semearLojas`, `semearFiel`, `semearPorte`) + os helpers
  `comRelogioCongelado`.
- `semente-mesa-limpa` é usada só no porte por 7 `provar-tauri-*` e
  `medir-acessibilidade-mac`; para virar A de fato, a fiel dos mesmos pares
  precisa chamar o módulo e gravar o mesmo plano/revisão (hoje a fiel só
  nasce vazia e o hash não bateria).
- **Ressalva de hash em `semente-b11f3.sementeRevisao()`:** o `due` sai de
  `Date.now()`; o estado muda de um dia para o outro. O módulo deve receber
  `instanteMs` único calculado pelo script do par (ou congelar
  `INSTANTE_CONGELADO_MS`) e o hash declarado é o do estado montado nessa
  corrida; sem isso o "hash do estado travado" não é estável entre dias.
- **Ressalva `pdf-notes.json`:** há dois formatos vazios convivendo
  (`{}` nos `capturar-par-*` e `{"curso-b1": []}` nos scripts de
  sel/r5menu/b11editor/b11f3). O módulo precisa escolher um texto
  canônico, provar que os dois leitores leem vazio e gravar o mesmo byte
  dos dois lados.

### 2.2 B — semente de um lado só ou dependente do porte (migrar ou sair)

- 65 funções `semear*` por script (tabela §1.3) e 4 cópias `planoSemeado`
  (fiel) — todas B.
- ~55 blocos inline/cópias de `VIRGEM`/`TEMPLATE`/`desk.json` (§1.4 e
  complementos §1.3.1) — todos B.
- Dependências diretas da semente ainda viva do shim no HEAD:
  `semearRevisao` (`estudo-shim.mjs:853`) — pega `provar-tauri-b11sel`,
  `provar-tauri-b11r5menu`, `provar-tauri-b11f5`, `provar-tauri-b11f8`
  (e por cópia do template `b11f10`/`b11f12`), `provar-tauri-b7`
  (virgem cacheado) e derivados; `semearPlanoSeVazio` já não existe no
  HEAD, então `provar-tauri-b11f6:73` (comentário/registro) e os
  planos B.7 copiados por `capturar-153-b7`/`fullscreen`/`b11f3`/
  `caderno-anotacoes` estão órfãos do produto — o porte hoje nasce sem o
  plano B.7; os caches `casca-b7-prova/virgem` e
  `casca-b11f8-prova/casca-lado-claro` ainda carregam `review.json`/
  `review-schedule.json` antigos. `capturar-153-b11f3:76-90` ainda copia
  `pdf-notes.json`/`Notas/*.md` semeados por `semearNotas` do porte.
- Portanto, na prática, os pares que dependem de B (os 7 `[~]` + Plano +
  os listados em `RESULTADO-SEM-SEMENTE-REVISAO`) precisam zerar essas
  cópias e passar a montar o estado A pelo módulo (§4).

### 2.3 C — morta/sem uso

- **0 funções comprovadamente mortas** (todas as 90 declarações são
  chamadas ou exportadas e usadas em teste/script).
- Scripts sem referência em docs/testes/scripts no worktree, candidatos a
  remoção depois de confirmação (não classificados como C sem prova):
  `provar-tutor-opencode-real.mjs`, `provar-tauri-nota-markdown.mjs`,
  `provar-tauri-anotacao-remover.mjs`, `provar-tauri-b11f16-lateral.mjs`,
  `provar-tauri-b6b.mjs` (este só citado em texto de teste de sondas).
- `retrato-dados-reais.mjs:161` não é semente de par: guarda de CI; nome
  deve ficar como exceção explícita do check (§3) ou ser renomeado.

## 3. Proposta — módulo de estado travado compartilhado

**Nome:** `scripts/semente-estado-travado.mjs` (um arquivo único, sem
dependência de produto além dos núcleos `reviewschedule.core.js` e
`studystats.core.js` já usados por `semente-b11f3`).

**API mínima (3 exports + 1 lista):**

```js
// estado.ts? não: JS puro, ESM, sem any (// @ts-check)
export const NOMES_ESTADO_TRAVADO = Object.freeze([
  'mesa-limpa',              // planoLimpo + revisão futura(+30d) + pdf-notes vazio
  'plano-congelado',         // planoCongelado normal + lojas (review 4 itens, stats congelado)
  'plano-congelado-vazio',   // tasks [] + notes 'Notas sintéticas do plano vazio.'
  'revisao-b7a',             // sementeRevisao (4 itens, due -1/0/+1/+3 a partir de instanteMs)
  'plano-com-prova-b11f6',   // plano declarado com prova nomeada (fiel×porte)
]);
export function montarEstadoTravado(nome, {lado, raiz, tema, instanteMs, cena, fixture}) {
  // lado: 'fiel' | 'porte'
  // grava os arquivos do lado (config/desk/estado/janela-limites + lojas no
  // caminho de cada lado: fiel raiz do runtime; porte estudo/ e casca/),
  // incluindo studyPlan nos 3 lugares da fiel (desk raiz, courseStates, state)
  // ou no estado do porte; devolve {nome, lado, hash, arquivos, estado}.
}
export function conferirEstadoTravado({nome, lado, raiz, hashDeclarado}) {
  // lê o disco depois do boot (desk.json fiel / estado.json porte + lojas),
  // projeta o estado de dados na mesma forma canônica e devolve {hash, ok,
  // hashDeclarado, divergencias}; ok=false se faltar arquivo ou hash diferir.
}
export function hashEstadoDados(projecao) {
  // sha256 hex de JSON canônico (chaves ordenadas, sem espaços, UTF-8) da
  // projeção de DADOS: {versao, cursoId, studyPlan, review, reviewSchedule,
  // pdfNotes, studyStats, cards, tutorSessoes, notas, livrosDigest}
  // (exclui tema/uiLanguage/chatWidth/pdfSplit/bounds/releaseNotesSeen/
  // passivityNotice/caminhos absolutos/voláteis de boot; stores ausentes
  // entram como null/[] canônico).
}
```

- `montarEstadoTravado` deve aceitar `fixture` (livro sintético `livros/`,
  PDF sintético) com hash declarado (`livrosDigest`/`pdfDigest`) para os
  pares de Livros/B7#2/B7a/B11f12; fixture é asset declarado, não semente
  copiada de cache.
- `conferirEstadoTravado` roda na captura e grava no metadado do par:
  `{estado: nome, hashDeclarado, hashFiel, hashPorte, valido}`; o
  comparador do par só gera RESULTADO se `hashFiel === hashPorte ===
  hashDeclarado` (regra "Prova sem semente", `regras-comuns.md:32-36`).
- **Sementes A que entram no módulo:** `semente-b11f3.mjs` inteiro
  (`diaLocalDe`, `montarSementeRevisao`, `sementeRevisao`,
  `sementeRevisaoFutura`, `escreverSementeRevisao`), `semente-mesa-limpa.mjs`
  inteiro (`planoLimpo`, `escreverSementeMesaLimpa`),
  `semente-estatisticas-congelada.mjs` (`INSTANTE_CONGELADO_MS`,
  `CURSO_ID_CONGELADO`, `diaCongelado`, `montarStoreStatsCongelado`,
  `textoStoreStatsCongelado`) e as 4 funções duplicadas nas 3
  `capturar-par-*` (`planoCongelado` normal/vazio, `semearLojas`,
  `semearFiel`, `semearPorte`). Os 3 arquivos antigos viram re-export ou
  são removidos (atualizar `tests/casca-b11-exportwhere.test.mjs`, que
  importa `semente-mesa-limpa.mjs`).
- **Fora do módulo (B):** todas as 65 `semear*` por script, as 4 cópias
  `planoSemeado` e todos os blocos inline/cópias de `VIRGEM`/`TEMPLATE`
  precisam ser apagados ou trocar de chamada para `montarEstadoTravado` +
  `conferirEstadoTravado`. Nomes proibidos pelo check fora do módulo:
  `/^(semear|semente|seed|planoSemeado|planoCongelado|planoLimpo|escreverSemente|montarSemente)/i`
  e qualquer função terminando em `Semeado`/`Semeada`.
- **Lista explícita de nomes permitidos para o check da CI:**
  - No módulo `scripts/semente-estado-travado.mjs` (únicos nomes
    permitidos): `montarEstadoTravado`, `conferirEstadoTravado`,
    `hashEstadoDados`, `NOMES_ESTADO_TRAVADO`, mais os internos
    `diaLocalDe`, `montarSementeRevisao`, `sementeRevisao`,
    `sementeRevisaoFutura`, `escreverSementeRevisao`, `planoLimpo`,
    `escreverSementeMesaLimpa`, `diaCongelado`,
    `montarStoreStatsCongelado`, `textoStoreStatsCongelado`,
    `planoCongelado`, `semearLojas`, `semearFiel`, `semearPorte`.
  - Exceções fora do módulo (nome exato, justificadas): no harness,
    `retrato-dados-reais.mjs` → `semearSentinelasSinteticas` (guarda de
    CI, não estado de par) e `isolamento-captura.mjs` →
    `conferirSementeSintetica` (guarda de leitura/isolamento, não grava
    semente de par; se o regex a pegar, liberar explicitamente).
  - No porte/shim (`casca-real/*.mjs`), a lista final é **vazia**: o
    check deve falhar se ainda existir `semearRevisao`, `semearNotas`,
    `semearStats`, `semearPrevia`, `garantirLivroSemeado` ou
    `semearPlanoSeVazio`/`planoSemeado` — no HEAD atual ainda há as 5
    primeiras (as outras já saíram), então esse check só fica verde
    depois do merge da fatia `sem-semente-revisao` e das outras fatias
    do porte. `enriquecerB7` não é semente (lê o Caderno persistido) e
    não entra na lista proibida.

## 4. Plano de recaptura da parte 1 (ordem do mais barato ao mais caro)

Pré-requisito comum: (1) módulo da §3 implementado e os scripts do par
migrados; (2) build único do `.app` do porte (fase-1 + remoção das
sementes do porte quando disponível) pela trava `comum/pesado.sh`, copiado
para pasta da fatia; (3) apagar/regenerar os caches `casca-b7-prova/virgem`
e `casca-b11f8-prova/casca-lado-claro` para nenhum script copiá-los
(`provar-tauri-b11f4/f5/b11f3/tutormesa/tutorreal/b11/b8`, `capturar-153-b7/fullscreen/caderno-anotacoes`,
`provar-tauri-b11f10/f12`). Todos os pares rodam os dois temas
(`claro`/`escuro`), gravam o metadado do hash no PNG/JSON do par e só
geram RESULTADO com `hashFiel === hashPorte === hashDeclarado`.

| Ordem | Item / par | Scripts que rodam | Estado travado do módulo | Custo e observações |
|---|---|---|---|---|
| 1 | `[~]` Menu nativo do SO e atalhos (R5MENU) | `provar-tauri-b11r5menu.mjs` × `capturar-153-b11r5menu.mjs` (`capturas-prova-b11r5menu/*`) | `mesa-limpa` (+ PDF `PDF_AULA`, `pdf-notes` vazio; idioma virgem en) | Mais barato: 2 lados × 2 temas, sem fixture nova, só troca o estado que hoje o porte semeia via `semearRevisao` (TUTOR_FAKE). |
| 2 | `[~]` Seleção de texto e tinta | `provar-tauri-b11sel.mjs` × `capturar-153-b11sel.mjs` (`capturas-prova-b11sel/*`) | `mesa-limpa` (+ PDF outline, bounds 1191×763, `pdf-notes` vazio) | Baixo: 2 lados × 2 temas, gestos reais mas roteiro já fechado; hoje o porte ganha selo `Caderno 1` de `semearRevisao`. |
| 3 | `[~]` B7a "vencendo hoje" e `[x?]` B7#2 (mesmo par/scripts) | `capturar-153-b11f3.mjs caderno\|estante <tema>` × `provar-tauri-b11f3.mjs caderno\|importar <tema>` (`capturas/153-b11f3-*` × `casca-b11f3-*`) | `revisao-b7a` (4 itens `sementeRevisao` com `instanteMs` único) + `mesa-limpa` (em vez de `planoSemeado`) + fixture `livros/` com hash declarado | Baixo/médio: roda os dois modos no mesmo script; elimina `planoSemeado`, cópia de `VIRGEM/livros` e cópia de `pdf-notes`/`Notas` do porte (`capturar-153-b11f3:72-90`). B7a é só o recorte `caderno` (due=2) e ganha o mesmo lote. |
| 4 | `[~]` Plano de estudo — par antigo (`capturas/153-b7-plano-*` × `casca-b7-plano-*`) | `capturar-153-b7.mjs <tema>` × `provar-tauri-b7.mjs plano <tema>` | `plano-congelado` (3 tarefas, nota, prova 17/12/2026, review+stats congelados) + fixture `livros/` | Médio: mesmo par de scripts do item 5; tira a cópia de `planoSemeado` e da `PROVA_TAURI/virgem`. |
| 5 | `[~]` Aba Livros: estante/leitura/índice | `capturar-153-b7.mjs <tema>` × `provar-tauri-b7.mjs livros <tema>` (`capturas-aba-livros/*`, `capturas/par-livros-*`) | `plano-congelado` (ou `mesa-limpa` se a tela não exigir plano preenchido) + fixture `livros/` com hash declarado nos dois lados | Médio: compartilha o lote do item 4; a fiel deixa de copiar `planoSemeado` e o porte deixa de usar `virgem` semeado. |
| 6 | `[~]` Sidechat e passividade — b11f5 | `capturar-153-b11f5.mjs` × `provar-tauri-b11f5.mjs` (`capturas-prova-b11f5/*`) | `mesa-limpa` (+ `study {title:'Lista de teste — limites', xopp:''}`, bounds 1190×763, `passivityNotice`; tutor/sessões quando o cenário precisar) | Médio: 3 cenários × 2 temas × 2 lados; hoje o porte copia `VIRGEM` e ganha `Caderno 1` de `semearRevisao`. |
| 7 | `[~]` Sidechat e passividade — b11f8 (e template) | `capturar-153-b11f8.mjs` × `provar-tauri-b11f8.mjs` (`capturas-prova-b11f8/*`, template `casca-b11f8-prova/casca-lado-claro`) | `mesa-limpa` (+ `study`, 390/0.5, `sidechatAlwaysOnTop:true`, bounds 1600×1020) | Médio: rodar **antes** de f10/f12; é o runtime-modelo copiado por `provar-tauri-b11f10/f12`; hoje o TUTOR_FAKE grava review antigo no template. |
| 8 | `[~]` Sidechat e passividade — b11f10 | `capturar-153-b11f10.mjs` × `provar-tauri-b11f10.mjs` (`capturas-prova-b11f10/*`) | `mesa-limpa` (+ `study{xopp:'caderno-b11f10.xopp'}`, proved via template já limpo do item 7) | Médio: depende do item 7; cenários rodada/passividade; a foto do porte tinha `1 revisão vencida` de `semearRevisao`. |
| 9 | `[x]` Atividades e peças — b11f12 (listado no sem-semente-revisao §3; não é `[~]`, mas o template carrega review antigo) | `capturar-153-b11f12.mjs` × `provar-tauri-b11f12.mjs` (`capturas-prova-b11f12/*`) | `mesa-limpa` + peça sintética própria (publicada pela loja/rota de cada lado) + template limpo | Médio: regenerar o template b11f8 limpo (item 7) antes; a peça é A, só o template estava contaminado. |
| 10 | `[~]` B8#10 captura da prova (observação do plano-semente; `[~]` por outro motivo) | `capturar-153-b11f6.mjs` × `provar-tauri-b11f6.mjs` | estado `plano-com-prova-b11f6` nos dois lados (plano declarado com 1 tarefa e prova +3d; no HEAD `semearPlanoSeVazio` já não existe, então o porte precisa semear o mesmo plano pelo módulo) | Médio: muda o roteiro do porte (hoje registra semente do shim) e alinha o plano da fiel (hoje texto próprio `Revisar derivadas`/`Simulado B.11f6`). |
| 11 | `[~]` B9#8 fullscreen fotografado | `provar-tauri-b11f4.mjs fullscreen` × `capturar-153-fullscreen.mjs` (`capturas/par-fullscreen-*`, `capturas/casca-b11f4-fullscreen-*`) | `mesa-limpa` + fixture `livros/`/PDF (sem `planoSemeado`/`VIRGEM`) | Alto: depende de coordenadas do menu nativo (`COORD_VISUALIZAR`/`COORD_ITEM`), captura de tela cheia, dois temas; hoje copia `VIRGEM` e `planoSemeado`. |
| 12 | `[~]` Caderno e anotações de curso (observação do plano-semente §3) | `capturar-153-caderno-anotacoes.mjs` × `provar-tauri-caderno-anotacoes.mjs` (`capturas-caderno-anotacoes/*`) | `plano-congelado` ou `mesa-limpa` + fixture `xopp` sintético/notas/Ambitus falsa, com hash declarado (substitui `planoSemeado` e cópias `TEMPLATE`/Notas) | Alto: múltiplos estados (filtro `todos`), xopp + Notas + ponte Ambitus fake, 2 temas × 2 lados. |
| 13 | `[~]` Plano de estudo — pares finais `plano-checkbox` | `capturar-par-plano-checkbox.mjs <tema> <etapa>` (`capturas-plano-checkbox/*`) | `plano-congelado` + `plano-congelado-vazio` + lojas congeladas (migrar as funções duplicadas para o módulo; bytes atuais preservados + hash no metadado) | Médio/alto: 2 temas, comparação estrutural completa; o estado já é A, só falta unificar no módulo e gravar hash (não muda a semente visual). |
| 14 | `[~]` Plano de estudo — pares finais `plano-lacunas` (normal + vazio) | `capturar-par-plano-lacunas.mjs <tema> <etapa> [normal\|vazio] [ambos]` (`capturas-plano-lacunas/*`) | `plano-congelado` (normal) / `plano-congelado-vazio` (vazio) + lojas congeladas, via módulo | Alto: 13 cenas normais + cena vazia, 2 temas × 2 lados; `plano-inteiro` não tem script no worktree (só `capturas-plano-inteiro/` e `RESULTADO-PLANO-INTEIRO.md`): decidir se recaptura pelo checkbox/lacunas ou se aposenta o par antigo. |
| 15 | `[~]` Tutor real — pares `tutormesa`/`tutorreal` (listados no sem-semente-revisao §3) | `provar-tauri-tutormesa.mjs` × `capturar-153-tutormesa.mjs` (`capturas-tutor-mesa-correcao/*`); `provar-tauri-tutorreal.mjs` × `capturar-153-tutorreal.mjs` (`capturas-tutor-real-tela-inteira/*`) | `mesa-limpa` (+ `study` e `tutor-sessoes` com `started` fixo 15/12 12:00, bounds 1190×763; sem `VIRGEM`) | Mais caro: 3 cenários × 2 temas por par, tutor fake/real com turnos e streaming; copiam `VIRGEM` e herdam `review.json` antigo; precisam de gestos/fotos de janela inteira. |

**Fora da lista de recaptura imediata (já A ou sem dependência da
semente; migrar para o módulo quando o check for ligado, sem recaptura
visual obrigatória):** `provar-tauri-b11attach`/`capturar-153-b11attach`,
`provar-tauri-exportwhere`/`capturar-153-exportwhere`,
`provar-tauri-b11d23phone`/`capturar-153-b11d23phone`,
`provar-tauri-phone-sonda-fonte`/`capturar-153-phone-sonda-fonte`,
`provar-tauri-phonepar`/`capturar-153-phonepar`,
`provar-tauri-r3par`/`capturar-153-r3par`,
`provar-tauri-openimage`/`capturar-153-openimage` (todos usam
`escreverSementeMesaLimpa` no porte, mas a fiel precisa gravar o mesmo
estado pelo módulo para o hash bater); `provar-tauri-b11f19`/`capturar-153-b11f19`
(Livre, sem Plano/Caderno; `semearRevisao` já era barrada);
`capturar-par-estatisticas-relogio.mjs` (Estatísticas já é A com estado
congelado; só migrar e emitir hash).
