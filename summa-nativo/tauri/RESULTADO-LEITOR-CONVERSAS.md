# Leitor de conversas legadas (leitor-conversas) — progresso e entrega

## Progresso datado

- 2026-12-15 03:xx — Inventário fechado. Legado em `Summa Nativo/`: `conversations/` (descritores `claude-<uuid>.json`/`opencode-<uuid>.json` schemaVersion 1 com `courseId/started/preview/messages/nativeSessionId/nativeEstablished`, sessões Pi `pi-<n>.jsonl`, anexos `attachments/<conv-id>/<sha256>.<ext>`), `sidechats/` (`index.json` mapping sessão→`sc-<uuid>`, descritores `sc-*.json` com campo em disco `claude`=nativePath), `activities/<sha24>/{index.json,docs/<id>-v<n>.json,state.json}` (identidade portátil `rel:conversations/...`). Porte hoje lê só `estudo/tutor-sessoes.json` (conversations/biblioteca), `estudo/sidechats.json`, `estudo/activities.json`. Desenho: comandos Rust somente-leitura `casca_legado_listar/ler/ler_base64` (contenção+tetos fiéis) + módulo JS puro `casca-real/leitor-legado.mjs` (validação/normalização espelho de `conversations.cjs`/`history.cjs`/`sidechat-store.cjs`/`activity-store.cjs` da fiel) + fusão nos shims (biblioteca/seletor, lateral, atividades) sem escrever nos arquivos legados. Associação Pi→matéria pelo registro migrado `estado.json` (`courseStates[].sessions[].path` por basename). Conversa legada abre em leitura (DECISÃO: porte não retoma sessão nativa do servidor fiel; pi/claude fiéis já são leitura).
- 2026-12-15 — Vermelho: `node --test tests/casca-leitor-conversas.test.mjs` falha com ERR_MODULE_NOT_FOUND (leitor-legado.mjs não existe), como esperado antes da implementação.
- 2026-12-15 — Verde JS: `node --test tests/casca-leitor-conversas.test.mjs` 13/13 (parsers puros, biblioteca/seletor/abrir/anexo/tool, prompt recusado, sidechat sem envelope, activities+estado, integridade, bloco embutido). Falta o Rust `casca_legado_*` real.
- 2026-12-15 — Verde Rust: `cargo test legado::` via pesado.sh (CARGO_HOME/CARGO_TARGET_DIR do pedido) 4/4: listar/ler dentro da raiz, recusas nomeadas fora do formato, UTF-8/teto preservando, link para fora pulado+recusado.

## Entrega (2026-12-15)

Fecha a lacuna `[~]` "histórico de conversas/sidechats/activities da 1.5.3 não exibido no porte" no caminho ponta a ponta: arquivo legado → host Rust somente-leitura → leitores JS fiéis → shims existentes → renderer transplantado (intocado). Nenhum arquivo legado é escrito; nenhuma loja própria é escrita pela leitura.

### Arquivo legado → host → tela

| Legado (`Summa Nativo/`) | Host/leitor | Tela |
|---|---|---|
| `conversations/claude-<uuid>.json`, `opencode-<uuid>.json` (válidos) | `casca_legado_listar/ler` → `analisarDescritorNativo` (schema/motor do nome/tetos fiéis) → linha da biblioteca (`autorizadasBiblioteca`, matéria do descritor) e do seletor (`conversations` fundido, escopo vivo) | Biblioteca de conversas (ordem favorito→data→título do fiel) e seletor de histórico (rótulo data+prévia do `formatSessionLabel`) |
| idem, ao abrir | `normalizarMensagensLegadas` (espelho `history.cjs`: texto/thinking/toolCall/toolResult na ordem, modelo por mensagem) + `resolverAnexos` (`attachments/<conv>/<sha>.<ext>` → `data:` base64; ausente → `[imagem indisponível]`) → carga `montarCargaLegada` | Chat em leitura: falas, imagem, chamada/resultado de ferramenta; markdown/KaTeX do renderer fiel intocado |
| `conversations/pi-<n>.jsonl` | `analisarConversaPi` (espelho `legacyHistory`: só texto user/assistant dos primeiros 200 mil caracteres, linha corrompida fora; prévia = 1ª fala do aluno) + matéria pelo registro migrado `estado.json` (`courseStates[].sessions[].path`) | Biblioteca/seletor como `engine: pi`; abre em leitura |
| descritor corrompido **com** registro no `estado.json` | linha com prévia `Sessão indisponível — arquivo preservado`, `started` do registro (espelho `sessionInfo`) | Lista sem quebrar; abrir devolve `messages: []` + `conversationStatus.invalid` |
| descritor corrompido **sem** registro; Pi sem matéria no registro | pulado com log nomeado (`leitorLegadoConv`) | Não aparece (a fiel também só lista o que o registro conhece) |
| `sidechats/index.json` + `sc-*.json` | `analisarDescritorLateral` (disco `claude`→`nativePath`, contexto/entrega validados); `mainSession` absoluta reescrita para o token `legado:conversations/<base>`; mapa lateral fundido **fora** de `sidechats.json` (nunca persistido) | `sidechatOpen`/`sidechatRead` da conversa legada aberta: payload com falas sem o envelope de contexto; envio/rascunho/modelo/contexto recusados como somente leitura |
| `activities/<dir>/{index.json,docs/<id>-v<n>.json,state.json}` | `montarAtividadesLegadas` (identidade portátil `rel:`→token; doc com hash divergente pulado) fundido em memória em `lerAtividades` (loja própria vence por id+versão e por chave de estado; spec revalidada pelo normalizador do porte) | `activityList`/`activityRead`/`activityStateGet` da conversa legada: título, documento e estado salvo renderizáveis pelo quadro fiel |

### Arquivos

Novos: `casca-real/leitor-mensagens.mjs` (normalização `history.cjs`, 286 l.), `casca-real/leitor-legado.mjs` (validação Pi/lateral/atividades/rótulo, 372 l.), `casca-real/leitor-host.mjs` (`casca_legado_*` + anexos, 282 l.), `src-tauri/src/legado.rs` (contenção/tetos/testes), `tests/casca-leitor-conversas.test.mjs` (13 testes). Alterados: `casca-real/shim-boot.mjs` (fiação biblioteca/seletor/abrir/connect/prompt + escopo legado no lateral/cartões), `casca-real/sidechat-shim.mjs` (legados em memória, guardas de escrita, `engine` do payload), `casca-real/cartao-atividades-shim.mjs` (fusão na leitura), `scripts/gerar-shim-casca.mjs` (três módulos embutidos), `src-tauri/src/lib.rs` (módulo + 3 comandos), `casca.html` (regenerado pelo gerador). `casca-real/src` intocado (`verify:fidelidade` ok, 673 arquivos).

### Decisões / lacunas

- **DECISÃO PARA O DUET — continuação:** conversa legada abre **somente leitura** em todos os motores, inclusive `opencode` com `nativeEstablished` (a fiel retomaria a sessão do servidor OpenCode/Claude; o porte só tem o tutor fake, que não fala com `ses_`/`claude` legados). Pi/Claude fiéis já são leitura (visual legado do renderer); no porte o `opencode` legado mantém composer visível e o envio é recusado com erro nomeado (`Conversa legada somente leitura…`) — efeito colateral documentado, sem troca silenciosa de sessão. `connect` em escopo legado devolve a própria carga em leitura para não religar a sessão do porte por cima.
- **Lacuna declarada — recaptura visual fiel×porte:** não feita. O caminho de captura do porte no Mac exige build release assinado novo + cliques calibrados por gestos (WebDriver do Tauri não roda em macOS, como registra `capturar-tauri-webdriver.mjs`), mais o lado fiel em Electron com a mesma semente; o custo ficou fora desta fatia e o pedido prevê esta saída. Em compensação, o teste executa o bloco embutido real do `casca.html` em VM e o `window.desk` real do shim-boot sobre invoke fake com o layout real da fiel, e o Rust está testado nos comandos/classes reais. PNGs: nenhum nesta fatia.
- Pi **Livre** legado sem registro no `estado.json` (sessões livres viviam nos workspaces `free/`, fora do registro de matérias) é pulado com log; Pi nativo Livre (`courseId: mesa-free` no descritor) lista e abre normal. `sidechats/*.jsonl` avulsos sem descritor não são lidos (a fiel exibe pelo descritor, cujas `messages` espelham o JSONL).
- Turn marks (`turnMarks`/`delivery.transmitting`) de descritor em voo não são projetados nas mensagens (só `conversationStatus.uncertain`); importar transcrição (`importedTranscript`) não se aplica à leitura.

### Comandos (vermelho/verde reais)

- Vermelho inicial: `node --test tests/casca-leitor-conversas.test.mjs` → `ERR_MODULE_NOT_FOUND` (sem leitor); após os parsers, 8 falhas de integração comportamentais.
- Verde da fatia: `node --test tests/casca-leitor-conversas.test.mjs` → 13/13. Adjacentes: `casca-b11-r2-biblioteca` + `casca-b11-r9-quadro` + `casca-r12-followup` + `casca-biblioteca-boot` → 43/43; `casca-b11-fatia5` + `casca-b11-fatia10` + `casca-estudo` + `casca-tutor` → 70/70.
- `npm run check` → sintaxe ok em 324 arquivos. `npm run verify:fidelidade` → ok (673 arquivos, nenhum byte divergiu).
- Rust: `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml legado::` → 4/4; `cargo check` sem warnings do módulo. Antes do build: `uptime` load 1,93 (<8) e `df -k /` 47.530.960 KiB livres (≥ 28.311.896).
- Testes JS locais rodaram com `node_modules` emprestado por symlink da worktree irmã `altura-linha` (removido antes do commit; árvore limpa sem ele). Suíte completa não rodada no Mac, por regra da fatia (fica para o CI).

### Fechamento

- Commit local na branch `t3/leitor-conversas`, sem push, sem trailer: (hash no relatório final da sessão — o arquivo não contém o próprio hash).
- Disco no fim: `df -k /` = 47.508.972 KiB livres.

## Revisão da orquestradora (15/12/2026)

- `legado.rs`: trocado `std::fs::canonicalize` por `crate::caminho::canonico`
  (guarda `guardas-ci` "caminho canônico só por caminho.rs" reprovava os 3
  SOs no CI `49478529139`, único teste vermelho da suíte npm); resto dos
  13 testes da fatia, 43 adjacentes, `check` (324) e `verify:fidelidade`
  (673) verdes localmente. Correção aplicada pela orquestradora neste
  mesmo commit (que também corrige o RESULTADO-PDF-ESCALA.md).
