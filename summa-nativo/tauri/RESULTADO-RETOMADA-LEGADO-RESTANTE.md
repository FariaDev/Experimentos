# Retomada legada restante — pi / claude / opencode não estabelecido (retomada-legado-restante)

## Progresso datado

- 2026-12-15 (início ~15:13) — Leitura da fiel 1.5.3 (só leitura em `f1-ref153-base/ref153`): conversa principal (`tutor-bridge-host.cjs`, `tutor-engine-host.cjs`, `opencode-tutor-host.cjs`, `src/agents/opencode-adapter.cjs`, `src/agents/conversations.cjs`, `src/agents/native-identity.cjs`, `src/agents/native-persistence.cjs`, renderer `src/main.mjs`/`src/course-conversations.mjs`/`src/visible-engines-ui.mjs`) e laterais (`sidechat-manager.cjs`, `sidechat-store.cjs`, `sidechat-engine.cjs`, `sidechat-host.cjs`). Veredito abaixo: pi/claude só leitura nas duas pontas; opencode (estabelecido ou não) retoma nas duas pontas.
- 2026-12-15 — Baseline do porte verde (11/11 nas duas suítes da fatia, `node_modules` emprestado por symlink de outra fatia e removido antes do commit). Vermelho: testes atualizados para o comportamento fiel falham nos 4 casos novos (predicados + principal/lateral não estabelecidos), 9/13 passam.
- 2026-12-15 — Implementação JS (sem Rust): predicado em `leitor-legado.mjs`, adoção com id cunhado na loja própria e dedupe por raiz em `shim-boot.mjs`, guardas por presença do campo em `sidechat-shim.mjs`; `casca.html` regenerado pelo gerador. Verde da fatia 14/14.
- 2026-12-15 — Prova na fiel em execução: `node --test --test-name-pattern` de `tests/opencode-adapter.test.mjs` na própria árvore 1.5.3 (só leitura; zero arquivos escritos fora de `node_modules`, conferido por marcador temporal) — "connect deixa o servidor cunhar o ses_" e "reabrir sessão existente reaplica o modelo salvo" passam. Sonda HTTP isolada (`opencode serve` v2.5.1 real, HOME/XDG/senha temporários, porta efêmera, script em `/tmp/sonda-retomada.mjs`): `POST /api/session {}` → 200 com `ses_` cunhado pelo servidor; `GET` da cunhada → 200; `GET /api/session/ses_naoestabelecido_sonda` → 404, `POST {id}` → 200, `GET` → 200, `GET /message` → 200 `[]`. Filho encerrado (SIGTERM) e base temporária apagada; serves pré-existentes de outras sessões identificados por dono/início e não tocados.
- 2026-12-15 (fechamento ~15:24) — Adjacentes, `check` e fidelidade verdes (abaixo). Nenhum `.rs` tocado — `pesado.sh` não usado; nenhum lançamento de app; `casca-real/src`, `ESTADO.md` e `PARIDADE.md` intocados.

## Veredito por engine/caso (fiel 1.5.3)

Conversa principal:

| Caso | Fiel retoma? | Fonte fiel |
|---|---|---|
| pi (`pi-*.jsonl`) | Não — somente leitura | Ponte só liga opencode: `tutor-bridge-host.cjs:60-62` lança `tutor.error.legacyReadOnly` fora dele (comentário na linha 10). Renderer: `src/main.mjs:281` e `src/course-conversations.mjs:106` marcam legado quando o motor está fora da vista e escondem o composer sem `connect`. Histórico vem do JSONL sem reescrever: `tutor-engine-host.cjs:167` (`legacyHistory`) e `:203`. Teste da fiel: `tests/legacy-session-ui.mjs:37-42,67` (composer escondido, aviso, histórico legível). |
| claude (`claude-<uuid>.json`) | Não — somente leitura | Mesmas linhas da ponte/renderer acima (motor `claude` fora da vista). Mensagens do descritor na tela: `tutor-engine-host.cjs:208`. Teste da fiel: `tests/legacy-session-ui.mjs:134-135`. |
| opencode estabelecido + `ses_` (já portado) | Sim | `opencode-tutor-host.cjs:147` (`resume: record.nativeEstablished`), `src/agents/opencode-adapter.cjs:193-201` (GET; achou → reaproveita). |
| opencode **não estabelecido**, `ses_` válido | **Sim** | Sem `resume`, o GET é pulado e o `POST /api/session` leva `{id: <ses_ do descritor>}` (`opencode-adapter.cjs:202-211`); aceite liga `nativeEstablished` (`src/agents/native-persistence.cjs:49-51`). Renderer não marca legado: motor visível (`src/main.mjs:281`). |
| opencode **não estabelecido**, `nativeSessionId: null` | **Sim** | Mesmo POST sem `id` → o servidor cunha e o adaptador adota/grava uma vez (`opencode-adapter.cjs:204-210`; `onSessionId` em `opencode-tutor-host.cjs:150-152`). É o estado de nascimento de toda conversa opencode nova (`src/agents/conversations.cjs:246-247`). Antes da primeira retomada, `prepareNative` carimba `importedTranscript`/`importedPrefixLength` uma vez quando há mensagens (`tutor-engine-host.cjs:232-235`) — ver lacuna do transcript abaixo. |
| opencode com descritor inválido (`ses_` fora do formato) | Não | `validNativeId` fiel aceita só `null`/`ses_*` para opencode (`src/agents/native-identity.cjs:28-31`); fora disso o descritor não valida (`conversations.cjs:159`) e o preparo lança `recordMissing` (`tutor-engine-host.cjs:227-228`). |

Chat lateral:

| Caso | Fiel retoma? | Fonte fiel |
|---|---|---|
| pi | Não — somente leitura | `createEngine` fiel só conhece opencode e lança para os demais (`sidechat-host.cjs:95-98`); descritor pi antigo "abre só para leitura" (`sidechat-store.cjs:142`). Exibição do cache: `sidechat-manager.cjs:313-315`. |
| claude | Não — somente leitura | Mesmo `createEngine` (`sidechat-host.cjs:97`); o envio falha na criação do canal antes de escrever qualquer coisa (`sidechat-manager.cjs:566-574`). Mensagens do registro nativo na tela: `sidechat-manager.cjs:322-323`. |
| opencode estabelecido + `ses_` (já portado) | Sim | `connectSide` com `sessionId`/`resume` do registro (`opencode-tutor-host.cjs:193-194`). |
| opencode **não estabelecido** (`ses_` válido ou `null`) | **Sim** | `ensureChannel` lê o registro nativo sem checar estabelecido (`sidechat-manager.cjs:278-282`; sem registro válido, `recordMissing` em `sidechat-engine.cjs:89-92`) e o `connectSide` passa `resume: record.nativeEstablished` (`opencode-tutor-host.cjs:194`) — mesmo `admitSession` da principal. |

## O que divergia no porte e o que mudou

O porte retomava só opencode com `nativeEstablished: true` + `ses_` (decisões das fatias `retomada-legada`/`retomada-sidechat-legado`). Para opencode não estabelecido ele recusava envio — divergência das duas linhas marcadas em negrito acima. Pi/claude (principal e lateral) já batiam com a fiel e não mudaram de comportamento.

| Peça | Mudança |
|---|---|
| `casca-real/leitor-legado.mjs` | `ehRetomavelLegada`: opencode válido (não inválido) com `ses_` válido **ou** `null`/`''` (projeção do `null` no leitor) retoma, estabelecido ou não; `ehRetomavelLateralLegado` delega, como antes, com a doc corrigida |
| `casca-real/shim-boot.mjs` | `adotarConversaLegadaOpencode` encontra a entrada pelo `ses_` ou, sem ele, pela `legadoRaiz`, e cunha `ses_local_<counter>` no padrão das sessões próprias quando o descritor não tinha id; `abrirLegado` usa o id da entrada adotada (escopo, garantia no servidor, mescla); dedupe da biblioteca e do seletor também suprime a linha legada pela raiz adotada |
| `casca-real/sidechat-shim.mjs` | Retomável = campo `retomadaLegada` presente (o leitor só o anexa com registro nativo opencode válido); sem `ses_`, o `garantirCanal` já cunhava `ses_side_<counter>` na cópia — a guarda era o único bloqueio |
| `casca.html` | Regenerado por `scripts/gerar-shim-casca.mjs` (CSP nova, 3 ocorrências) |

O desenho segue o precedente: loja própria como fonte viva (`tutor-sessoes.json`/`sidechats.json`), `GET` → `POST {id}` no servidor do porte, mescla retrato×servidor idêntico, arquivos legados byte a byte intactos. A diferença de cunhagem fica registrada: a fiel deixa o servidor cunhar o `ses_` e grava no descritor; o porte cunha `ses_local_N`/`ses_side_N` (convenção das suas sessões próprias) e o `POST {id}` garante o mesmo id — provado no serve real pela sonda acima e pelo fake com estado dos testes.

## Testes (vermelho/verde reais)

- Vermelho (testes atualizados antes da implementação): 4 falhas / 9 verdes em 13 — predicado principal, principal não estabelecida sem `ses_`, predicado lateral e lateral não estabelecido; claude/pi já verdes em leitura.
- Verde da fatia: 14/14 — `casca-retomada-legada` (predicado 8 casos; abrir estabelecido recriando no servidor fake com GET→POST registrados; enviar e recarregar antigo+novo sem duplicar; persistência/adoção única/lojas intactas; **não estabelecida sem `ses_` adota com id cunhado, envia, recarrega 3 falas e não duplica em biblioteca/seletor**; claude recusado) e `casca-retomada-sidechat-legado` (predicado; abrir adotado com o modelo do nativo; aquecer/enviar com envelope; **não estabelecido adota no boot e aquece cunhando `ses_side_N`, e no harness direto envia, assenta via SSE e persiste antigo+novo**; pi/claude recusados nomeados sem criar sessão).
- Adjacentes: `casca-leitor-conversas` + `casca-tutor` + `casca-tutor-b8` + `casca-tutor-b11` + `casca-tutor-bolhas` + `guardas-ci` → 76/76; `casca-b11-fatia5` + `casca-biblioteca-boot` + `casca-b11-r2-biblioteca` + `casca-estudo` → 77/77. `npm run check` → 334 arquivos. `npm run verify:fidelidade` → 673 ok, nenhum byte divergiu.
- Prova da fiel executada: 2 testes nomeados de `tests/opencode-adapter.test.mjs` da 1.5.3 verdes sem escrever na árvore (marcador temporal conferido); sonda HTTP no serve real v2.5.1 acima. `tests/legacy-session-ui.mjs` (Electron) foi lido, não executado — exige lançamento da fiel.
- Isolamento: nenhum dado real em teste/sonda (FS virtual, servidor fake em memória, HOME temporário apagado); nenhum processo iniciado ficou vivo; symlink de `node_modules` emprestado removido antes dos commits.

## 2ª parte — transcript importado (DECISÃO do Duet 17:25: seguir a 1.5.3)

A fiel **injeta** `importedTranscript`: ao retomar opencode NÃO estabelecido com
mensagens, `prepareNative` (`tutor-engine-host.cjs:232-235`) carimba uma vez
`importedTranscript = importedTranscriptFromMessages(record.messages)` e
`importedPrefixLength = record.messages.length` no descritor; `prepareOpenCode`
(`:243`) passa `transcript: record.importedTranscript || ''` ao `openCodePrompt`,
que o acrescenta ao fim com a cerca `Transcrição importada para continuar este
estudo (sem estado nativo de ferramentas):` + `[Transcrição de terceiro...]` e
neutraliza o fechamento (`desk-prompts.cjs:161-169,182-185`). Estabelecida não
carimba (`!record.nativeEstablished`); o lateral não usa transcript (nenhuma
leitura em `sidechat-*.cjs` da fiel).

Porte (mesma branch, commit `2b685f6`, sync `54c218b`):
- `leitor-host.mjs`: `abrirConversa` projeta `importedTranscript` e
  `importedPrefixLength` do descritor legado quando presentes.
- `shim-boot.mjs`: `adotarConversaLegadaOpencode` carimba na entrada da loja
  própria (nunca no descritor legado) o transcript existente do legado ou, se
  `!nativeEstablished` e há mensagens, `transcricaoImportada(mensagensBase)`
  (espelho de `importedTranscriptFromMessages` já existente em `backup-regras.mjs`)
  e `importedPrefixLength`; `instrucoesFatos(sessaoId)` devolve o
  `transcript` da entrada da loja da sessão.
- `apoio-shim.mjs`: `publicarInstrucoes` aguarda `instrucoesFatos(serverId)`;
  `instrucoes-tutor.mjs`: `montarInstrucoesTutor` passa `transcript` a
  `instrucoesCompletasTutor` (que já tinha os marcadores/cerca fiéis).
- `casca.html` regenerado pelo gerador (`sha256-QrV50wsFoGoxUhHD9CIy77G1Hucp24cVB2Bjf4QM8JA=`, 3×).
- Vermelho real (testes antes da correção): `casca-retomada-legada` falhou em
  `transcript importado carimbado na adoção da não estabelecida` (actual
  `undefined` × expected `'user: pergunta sem resposta'`) e `casca-tutor-b11`
  falhou em `montarInstrucoesTutor` não carregar `transcript`; 15 pass / 2 fail.
- Verde: `casca-retomada-legada` + `casca-retomada-sidechat-legado` +
  `casca-tutor-b11` + `casca-leitor-conversas` + `casca-paleta-caixa` +
  `casca-estrutural` + `guardas-ci` = **88/88**; `check` 336; `fidelidade` 673,
  nenhum byte divergiu. O teste de integração prova o corpo do `PUT
  .../instructions/entries/mesa` da não estabelecida com o transcript cercado
  (`user: pergunta sem resposta`) e que a estabelecida não recebe o bloco.

## Lacunas restantes

- Herdadas das fatias anteriores, sem mudança aqui: retrato acima do teto de
  8 MiB da loja própria não persiste (log nomeado; a carga relê o descritor);
  `delivery: uncertain`/marcas de turno do descritor legado não são projetadas
  na retomada; no lateral, a fiel grava nos dois descritores legados e o porte
  só na loja própria (migração unidirecional, arquivos legados nunca escritos).
- O turno ponta a ponta no app Tauri compilado não foi rodado (nenhum `.rs`
  mudou; o caminho JS é o mesmo do tutor/lateral próprios já provados, coberto
  pelo fake com estado e pela sonda HTTP real).
- `importedTranscript` de pacote/handoff em sessão própria (outro caminho da
  fiel) fica fora desta fatia; aqui só o legado retomado.

## Commits locais (sem push, sem trailer)

- Implementação original: `76fca73`; este resultado original: `07b976c`.
- 2ª parte (importedTranscript): `2b685f6` (código/testes/casca.html) +
  `54c218b` (sync com a fase-1 `bd87713`/`f12c71b`, conflito só em
  `casca.html` resolvido restaurando a da fase-1 e rodando o gerador) + commit
  documental seguinte. Disco: ~50 GB livres em `/`.

## Recomendação para a PARIDADE (item 2) — sem editar o arquivo

Sugestão de texto para o Duet decidir o `[x]`:

> [x] Retomar conversa legada da 1.5.3 — pi/claude somente leitura por paridade com a fiel (`tutor-bridge-host.cjs:60-62` lança `legacyReadOnly` fora do opencode; `createEngine` do lateral só conhece opencode em `sidechat-host.cjs:95-98`), e opencode retomado estabelecido ou não, principal e lateral (`resume: record.nativeEstablished` em `opencode-tutor-host.cjs:147,194` + `admitSession` em `opencode-adapter.cjs:193-211`), com id cunhado na loja própria quando o descritor não tinha `ses_`.
