# RESULTADO B.11 — fatia 5: sidechat e passividade

Fatia 5 do fechamento de paridade 1:1 com a Summa 1.5.3 (âncora
fiel em `/tmp/summa-nativo-ref`, só leitura). Fecha o último
`[ ]` do `PARIDADE.md` — "Sidechat e passividade": o renderer do
chat lateral já estava transplantado byte-fiel
(`casca-real/src/sidechat/`, `chat/passivity*`, núcleos gerados);
faltavam os hosts. Esta fatia porta os hosts fiéis
(`desk/sidechat-*.cjs`, `desk/passivity-host.cjs`,
`desk/src/passivity-calibration.mjs`, núcleos `core/sidechat.bend`
e `core/passivity.bend`) para os shims embutidos do porte, com o
detach numa segunda janela Tauri dedicada e o aviso de
passividade no dock de contexto. Padrão do
`RESULTADO-B11-FATIA4.md`; a numeração das DECISÃOs continua a
da B.11 (a fatia 4 parou na nº 20).

## 1. O que a 1.5.3 faz

### Janela lateral do sidechat (hosts)

- O renderer (`desk/src/sidechat/*.mjs`: `sidechat.mjs`,
  `sidechat-detach.mjs`, `sidechat-cards.mjs`,
  `sidechat-context.mjs`, `sidechat-draft.mjs`,
  `sidechat-free-limit.mjs` etc.) fala com o host por IPC
  (`desk/preload.cjs:517`, `sidechatContext` →
  `sidechat-context`). O host é a cadeia
  `sidechat-host.cjs:126` (`createMesaSidechat`,
  `registerSidechatIpc`) → `sidechat-manager.cjs:776`
  (sessões, turno, escopo, cartões) → `sidechat-engine.cjs:108`
  (`createOpenCodeSideEngine`, a conversa própria no tutor).
- O contexto anexado vai entre os marcadores do envelope:
  `CONTEXT_START = '[Contexto do chat lateral]'`
  (`desk/sidechat-store.cjs:40`), colado uma vez na abertura e
  refeito só quando o escopo muda — mesma conversa principal e
  mesma matéria (`core/sidechat.bend:39`, `scoped`; a linha de
  escopo do renderer está em `sidechat.bend:98-109`).
- Rascunhos têm teto do núcleo: `MAX_DRAFT` vem de
  `core/laws/state.bend:43` (`S.maxDraftChars() == 100000`),
  lido em `desk/state-adapter.cjs:15`; o store valida ainda
  refs (máx. 2, `sidechat-store.cjs:20`), caminho (4096, `:21`)
  e página (100000, `:21`).
- Soltar (detach) é `window.open` da Mesa com nome fixo
  (`desk/sidechat-window-host.cjs:3`): o host tranca a filha
  (`:144`), move o nó do painel para ela (`adoptNode`) e a
  principal mostra a aba vertical "Chat lateral em outra
  janela". A flag fiel `sidechatAlwaysOnTop` decide o
  `alwaysOnTop` da filha (`:128`, `:189`) e é refeita ao vivo
  com `setAlwaysOnTop` (`:199`), persistida em `:242`.

### Passividade (host + calibração)

- Os fatos nascem sem tocar o prompt do tutor:
  `createPassivityFacts` (`desk/passivity-host.cjs:18-24`)
  devolve `null` fora do curso (sem id, workspace livre,
  `passivityNotice === false`, `studyContext === false` ou sem
  título da matéria) e senão `{mtime, limit}`, com `mtime` do
  `.xopp` permitido em disco (`:9-13`) e `limit` da calibração.
- A calibração é o núcleo `core/passivity.bend` sobre as
  dispensações recentes: `threshold` (`passivity.bend:53-58`)
  lê a janela de 30 dias (`:51`) e `shouldWarn` (`:60`) exige
  sequência maior que o limite, sem aviso anterior na sessão
  nem silenciamento. O invólucro JS é
  `desk/src/passivity-calibration.mjs:19` (`passivityLimit`) e
  `:25` (`addPassivityDismissal`); sem dispensações o limite é
  **4** (medido no núcleo fiel nesta fatia).
- O tracker do renderer (`desk/src/chat/passivity.mjs:29-80`)
  conta viradas **liquidadas** sem tentativa
  (`passivityAttempt`, `:20`; "e agora?" não é tentativa —
  medido) e só emite com contexto de questão ativa: sem
  questão, o contexto zera a sequência (`passivity.mjs:45-47`).
  A questão é o título do campo `#exercise-title`
  (`desk/src/chat/passivity-notice.mjs:35` via
  `studySnapshot()` em `desk/src/state.mjs:223`), e o gate
  exige `workspace.kind === 'course'` (`passivity-notice.mjs:12`).
- O aviso aparece no dock de contexto como uma das `notices`
  (`desk/src/context-dock.mjs:60`), com prioridade única:
  prova antes de passividade antes de save da mesa. O texto é
  `As {count} últimas respostas vieram sem tentativa sua.`
  (`context.passivity`), com ações Conferir/Dispensar;
  dispensar persiste a data no host
  (`passivity-host.cjs:31-38`, escopo por curso+sessão).

## 2. O que o porte faz

- Novo `casca-real/sidechat-shim.mjs` (o manager embutido):
  `sidechatOpen/Read/Prompt/Warm/Abort/Save/SetModel/Context/
  CardDraft/CardAnswer/CardDismiss/CardConclude/Respond`,
  espelhando o `sidechat-manager.cjs` — conversa própria no
  tutor (sessão `ses_side_N` no fake/servidor), contexto
  anexado uma vez via `sidechat-context`, escopo conferido a
  cada envio (espelho de `scoped`), rascunho cortado no teto
  do núcleo (100000) e turnos liquidados pelo MESMO caminho do
  tutor principal, sem tocar a sessão principal.
- O núcleo Bend do sidechat vira espelho em JS puro dentro do
  módulo (`escopoConfere`, `podeEnviarLateral`, `contextoMudou`,
  `statusRecuperadoLateral`, `textoVisivelLateral`,
  `refsLimpasLateral`), testado contra os casos do núcleo.
- Novo `casca-real/passividade-shim.mjs`: os fatos
  (`mtime: null` — o porte não tem comando de stat, e o
  `.xopp` segue não permitido) e o limite/dispensações
  espelhados de `passivity.bend` + calibração, com o dia civil
  local injetado (relógio encurtado nos testes, nunca espera
  real). O `apoio-shim` anexa os fatos ao resultado aceito E
  ao recusado do prompt, como o host fiel.
- Soltar é a camada nova (DECISÃO nº 24): o clique fiel em
  `#sidechat-detach` é interceptado no shim-boot e um comando
  Rust (`casca_sidechat_soltar`, `src-tauri/src/janela.rs`)
  cria/mostra a janela Tauri dedicada `mesa-sidechat` sobre o
  `casca.html`; o shim lê o rótulo, esconde tudo exceto
  `#sidechat` e move o nó para a raiz. Os limites da janela
  voltam por eventos Rust (`casca-sidechat-limites`) e são
  persistidos no estado (`sidechatDetachedBounds`); fechar a
  janela (botão do SO ou ✕) emite `casca-sidechat-fechou` e a
  principal limpa a flag e reabre o painel se escondido. A
  flag `sidechatAlwaysOnTop` é real no porte: persistida e
  aplicada por comando Rust + varredura de 1 s no shim.
- Cartões (`sidechat-cards`) reusam a fábrica da B.7 com
  escopo forçado na sessão lateral: cartão nascido durante um
  turno lateral vivo é roteado para o lateral e o resultado
  volta pela sessão lateral (`conversaAtual` com sessão
  forçada em `cartao-atividades-shim.mjs`).

## 3. Real × stub do que entrou

| Superfície | Antes (stub) | Agora |
|---|---|---|
| `onSidechatEvent` | stub genérico `on*` (sobrescrevia o real) | REAL: eventos do turno lateral (`sidechat-shim`), com teste de regressão |
| `sidechatOpen/Read/Prompt/Warm` | ausente/genérico | REAL no manager do shim, conversa própria no tutor |
| `sidechatContext` | genérico | REAL: envelope uma vez, escopo conferido, refresh explícito |
| `sidechatSave` (rascunho) | genérico | REAL: teto 100000 do núcleo, store `sidechats.json` |
| `sidechatSetModel`/`Abort` | genérico | REAL: modelo por lateral; abort só na sessão lateral |
| `sidechatCard*` (cartões) | fábrica B.7 no tutor principal | REAL escopado: sessão lateral forçada |
| `sidechatRespond` (permissão) | genérico | REAL: responde ao pedido de permissão do turno |
| `sidechatAlwaysOnTop` (getter/setter) | `false` fixo | REAL: flag persistida + comando Rust + varredura 1 s |
| Soltar (detach) | `window.open` fiel (não cria janela no WKWebView) | REAL plano B: janela Tauri `mesa-sidechat` + limites persistidos |
| Fatos de passividade no prompt | ausente | REAL: `{mtime: null, limit}` aceito e recusado, espelho do núcleo |
| `passivityDismiss` | genérico | REAL: escopo curso+sessão, dispensação datada |
| `passivity.mjs` (renderer) | cópia fiel com despejo diagnóstico temporário | byte-fiel à 1.5.3 (diagnóstico removido; `diff` limpo) |

## 4. Provas (saídas reais desta fatia)

- Testes novos: `tests/casca-b11-fatia5.test.mjs` (11 testes:
  espelhos Bend do sidechat; calibração de passividade —
  limite 4 sem dispensações, 6 com exercício dispensado
  recente, janelas de 14/30 dias; fatos e dispensa escopados
  por curso+sessão; integração do manager contra um
  `tutorHttp` fake em memória — abrir copia o contexto uma
  vez, segundo prompt sem envelope, refresh explícito de
  contexto, escopo errado/espera de turno/recusa/incerto,
  teto de rascunho 100000, troca de modelo, abort só no
  lateral, incerteza do suspender, cartões escopados e
  notificados) e 1 teste de regressão em
  `tests/casca-shim.test.mjs` (`onSidechatEvent` REAL, não
  stub — o stub genérico o sobrescrevia e a resposta nunca
  pintava).
- Suítes na árvore final, agora: `npm test` **170 pass /
  0 fail** (158 anteriores + 12 desta fatia, ~10,8 s);
  `cargo test` pela trava **75 passed / 0 failed /
  1 ignored** (o ignored é o Keychain real; o Rust desta
  fatia não ganhou testes unitários porque os comandos novos
  são cascas de janela exercitadas no GUI). Build do `.app`
  (bundle) no `CARGO_TARGET_DIR` compartilhado.
- GUI no `.app` empacotado com o fake determinístico
  (`scripts/provar-tauri-b11f5.mjs`, sonda por ambiente
  `SUMMA_NATIVO_LADO_PROVA` clicando os botões reais):
  cenários `lado`, `detach` e `passividade` fotografados nos
  dois temas e **conferidos um a um** —
  `capturas/casca-b11f5-lado-{claro,escuro}.png` (painel
  lateral com a resposta do fake e a sessão principal
  intocada), `capturas/casca-b11f5-detach-tela-{claro,escuro}.png`
  (janela separada "Chat lateral" sobre a principal, foto de
  tela) e `capturas/casca-b11f5-passividade-{claro,escuro}.png`
  (aviso "As 4 últimas respostas vieram sem tentativa sua."
  com Conferir/Dispensar no dock de contexto aberto).
- Par do lado fiel (`scripts/capturar-153-b11f5.mjs`, cópia
  isolada da 1.5.3 por ditto com HOME/runtime próprios,
  fake via `LEARNING_DESK_OPENCODE`, cliques reais por CDP):
  `capturas/153-b11f5-lateral-{claro,escuro}.png`,
  `capturas/153-b11f5-detach-tela-{claro,escuro}.png` (a
  janela filha do Electron com a aba vertical "Chat lateral
  em outra janela" na principal) e
  `capturas/153-b11f5-passividade-{claro,escuro}.png`
  (mesmo aviso, mesmo limite 4) — todas abertas e conferidas.
  O aviso fiel exigiu preencher o campo real
  `#exercise-title` (a "questão ativa" do tracker) e abrir o
  dock de contexto pelo clique real — sem isso o núcleo
  zera a sequência e nada aparece, nos dois lados.
- Medições no núcleo fiel feitas nesta fatia (node, só
  leitura): `passivityLimit(undefined|{}|null, hoje, false)`
  → `4`; `passivityAttempt({text:'e agora?'})` → `false`.
- Provas que **não** existem nesta fatia, nomeadas: a
  dispensação do aviso pelo botão Dispensar no GUI (o clique
  do aviso de prova foi exercitado; o de passividade vale
  pelos testes de escopo do shim); alguma prova de
  Win/Linux (nenhum GUI fora do macOS; os comandos de janela
  são `cfg`-neutros, mas a compilação Win/Linux é a do CI no
  push do orquestrador); diálogos de UI de extensão no
  lateral (sem endpoint no fake — ver Limites).

## 5. DECISÕES desta fatia (continuando a numeração da B.11)

- **DECISÃO B.11 nº 21** — O lateral tem conversa própria no
  tutor (sessão `ses_side_N` no servidor) numa **segunda
  instância do tradutor** (`tradutorOcupado` dedicado), e o
  SSE é roteado por `sessionID`: como o SSE do Rust é
  `app.emit` para todas as janelas, a janela solta recebe os
  eventos do seu turno sem fiação nova. Dono: **testes**
  (integração do manager contra o fake em memória).
  Visível: sim (a resposta pinta no lateral, não no
  principal).
- **DECISÃO B.11 nº 22** — Os núcleos Bend (`sidechat.bend`,
  `passivity.bend` e o teto de `state.bend`) viram espelhos
  em JS puro dentro dos shims embutidos, com os mesmos casos
  dos testes do núcleo; o renderer copiado segue byte-fiel e
  o diagnóstico temporário de passividade foi removido
  (`diff` limpo contra a 1.5.3). Dono: **testes**.
  Visível: não.
- **DECISÃO B.11 nº 23** — O store do lateral mora no arquivo
  de estudo `sidechats.json` (nome novo em `NOMES_ESTUDO`),
  com o rascunho cortado no teto do núcleo (100000).
  Dono: **testes**. Visível: não.
- **DECISÃO B.11 nº 24** — Soltar é plano B: o `window.open`
  fiel + `adoptNode` foi medido e **não cria janela** sob
  Tauri/WKWebView (clique sem efeito). O porte intercepta o
  clique de soltar no shim-boot e o Rust cria a janela
  dedicada `mesa-sidechat` carregando o mesmo `casca.html`;
  o shim da filha esconde tudo exceto `#sidechat`. Limites
  persistem via eventos `casca-sidechat-limites`; fechar a
  filha reanexa pelo `casca-sidechat-fechou`. Fotografado
  nos dois temas, tela inteira. Dono: **testes** (`test:janela`
  no merge). Visível: sim.
- **DECISÃO B.11 nº 25** — `sidechatAlwaysOnTop` é real:
  flag persistida no estado, comando Rust para aplicar na
  janela filha e varredura de 1 s no shim (necessária porque
  a janela filha esconde o botão do pino; a flag continua
  valendo). O `setInterval` da varredura é `unref` para não
  segurar o loop nos testes Node (foi o que travou a suíte
  uma vez nesta fatia). Dono: **testes**. Visível: sim.
- **DECISÃO B.11 nº 26** — Cartões do lateral reusam a
  fábrica da B.7 com a sessão **forçada** para a do lateral;
  cartão nascido durante turno lateral vivo cai no lateral
  (heurística de ocupação do turno) e o resultado volta pela
  sessão lateral. Dono: **testes** (escopo e notificação do
  cartão). Visível: sim.
- **DECISÃO B.11 nº 27** — Fatos de passividade: `mtime`
  sempre `null` (o porte não tem comando de stat e o `.xopp`
  segue não permitido, `xoppPermitido: () => false`) — ou
  seja, a mudança de caderno nunca conta como tentativa,
  limite honesto nomeado. Limite e dispensações são espelhos
  do núcleo com o dia civil local injetado. O disparo é por
  sequência (5 sem tentativa com limite 4), medido com
  diagnóstico nos dois lados; o aviso mora no dock de
  contexto e perde para o de prova (prioridade fiel) —
  dispensar o de prova pelo botão real foi o caminho da
  prova GUI. Dono: **testes**. Visível: sim (fotografado).
- **DECISÃO B.11 nº 28** — A recusa de rodada de revisão
  (`recusaRodada` do fiel) **não** foi ligada: o porte não
  tem a superfície `roundsLocked` da revisão. Fica como
  limite nomeado, não como diferença escondida. Dono:
  **verificação final/leitura do Duet**. Visível: não.
- **DECISÃO B.11 nº 29** — As provas GUI usam a costura de
  sonda por ambiente (`SUMMA_NATIVO_LADO_PROVA` =
  `lado|detach|passividade`): ela só clica botões reais
  (alternador, enviar, soltar, linha do contexto, Dispensar)
  e lê o DOM pintado; nenhum atalho chama o host direto.
  Dono: **testes**. Visível: não.

## 6. Limites honestos

- **Duas instâncias do shim** (principal + solta) compartilham
  o `sidechats.json` em disco: o uso sequencial é o desenho;
  turnos liquidados nas duas ao mesmo tempo podem correr na
  escrita do store e o rascunho pode divergir entre as
  instâncias até a próxima gravação de quem enviou por
  último. Nomeado, não escondido.
- **Heurística de cartão**: se principal e lateral tiverem
  turnos vivos ao mesmo tempo, o cartão pode cair na sessão
  errada; com um turno vivo só, o roteamento é determinístico
  (testado).
- **Passividade sem `.xopp`**: `mtime: null` sempre — escrever
  no caderno nunca zera a sequência no porte (no fiel, zera
  quando o mtime muda). O resto do núcleo é idêntico.
- **Diálogos de UI de extensão** no lateral não têm endpoint
  no fake (`sidechatRespond` de permissão funciona;
  select/input lançam `err.dialog.notAccepted`, como no
  principal).
- **Lição do `<script>` literal**: um comentário no shim com
  a palavra literal de abertura de script embutido pôs o
  parse5 (vite) em estado de comentário escapado, o bundle
  nasceu sem o renderer (21,08 MiB contra 21,68 MiB) e o app
  abriu em casca vazia estática. Corrigido reescrevendo o
  comentário ("bloco script"); acompanhar o tamanho do
  bundle nas próximas fatias é o sinal barato.
- **Semeadura dos pares**: no par do painel lateral, o lado
  esquerdo difere (PDF aberto no porte, "Nenhum material" na
  1.5.3) — a superfície do sidechat (cabeçalho, conversa,
  rodapé "Só aqui / Atualizar contexto") é a mesma resposta
  do mesmo fake nos dois lados.
- `sidechat-shim.mjs` tem ~980 linhas, acima da meta de 500
  do projeto: é o manager coeso (cf. `apoio-shim.mjs`), e
  quebrar no meio partiria o estado do turno.
