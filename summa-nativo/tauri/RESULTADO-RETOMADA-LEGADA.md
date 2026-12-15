# Retomada de conversa legada da 1.5.3 (retomada-legada) — progresso e entrega

## Progresso datado

- 2026-12-15 04:51 — Inventário da fiel 1.5.3 (só leitura em `f1-ref153-base/ref153`): `tutor-engine-host.cjs:149-153` — só motor visível+nativo retoma; Pi/Claude antigos abrem em leitura (`tutor-bridge-host.cjs:60-62` lança `tutor.error.legacyReadOnly` ao ligar motor). `opencode-tutor-host.cjs:146-152` — `OpenCodeAdapter` nasce com `sessionId: record.nativeSessionId`, `resume: record.nativeEstablished`; o `ses_` cunhado pelo servidor é gravado uma vez no descritor (`native-identity.cjs`: imutável depois). `opencode-adapter.cjs:191-212` (`admitSession`) — com `resume`, `GET /api/session/<ses>`: achou → reaproveita e reaplica o modelo; não achou → aviso `OPENCODE_SESSION_MISSING` + `POST /api/session {id: <mesmo ses_>}` (recriar num servidor novo é seguro; repetir o id devolve a mesma sessão). Sem `resume`/sem id → `POST` sem `id`, o servidor cunha. `service.cjs:294-295` — o histórico do servidor só substitui o do descritor quando está completo (`list.length >= messages.length`); servidor recriado vazio NÃO apaga as mensagens do descritor, e os turnos novos (SSE) são persistidos de volta ao descritor por `native-persistence.cjs` (`onMessages`/`persistDelivery` com `nativeEstablished: true` no aceite). Lateral OpenCode segue o mesmo desenho (`connectSide` com `resume: record.nativeEstablished`). Desenho do porte: adotar o `ses_` legado na loja própria (`tutor-sessoes.json`) com o histórico do descritor como retrato inicial, garantir a sessão no servidor do porte (GET → POST com o mesmo id, como a fiel), mesclar servidor×retrato pela regra fiel e persistir a mescla de volta na loja própria; descritor legado nunca é escrito.
- 2026-12-15 04:51 — Baseline: `node --test tests/casca-leitor-conversas.test.mjs` 13/13 (node_modules emprestado por symlink, removido antes do commit).
- 2026-12-15 04:53 — Vermelho: `node --test tests/casca-retomada-legada.test.mjs` falha (exports `ehRetomavelLegada`/`mesclarHistoricoRetomada` ausentes; sem a retomada o prompt legado é recusado como somente leitura).
- 2026-12-15 04:54 — Implementação JS (sem Rust): predicado+mescla em `leitor-legado.mjs`, campos nativos em `leitor-host.mjs`, adoção/garantia/mescla no bloco legado do `shim-boot.mjs` (dedupe na biblioteca e no seletor), `casca.html` regenerado pelo gerador. Verde da fatia 6/6; adjacentes leitor+tutor+biblioteca 49/49 e estudo+tutor-B8 44/44; `npm run check` 325 arquivos; `verify:fidelidade` 673 ok. Nenhum build Rust (nada em `src-tauri/` mudou), logo `pesado.sh` não foi usado.
- 2026-12-15 04:55 — Sonda real (`opencode` v2.5.1, `serve` em porta efêmera com HOME/XDG/opencode-config temporários e senha própria): `GET /api/session/ses_legado_sonda1` → 404; `POST /api/session {id}` → 200 com o mesmo id; `GET` → 200; `POST` repetido → 200 mesmo id; `GET /message` → 200 com 0 mensagens (recriada vazia, como a fiel prevê); `POST /prompt` → 200 item `user` aceito. Filho encerrado (SIGTERM) e base temporária apagada; serves de outras sessões na máquina não foram tocados.

## Entrega (2026-12-15)

Fecha o `[~]` "retomar conversa legada da 1.5.3" no caminho ponta a ponta: descritor `opencode-<uuid>.json` copiado (arquivo nunca escrito) → adoção do `ses_` na loja própria → sessão garantida no `opencode serve` do porte → turno real pelo tutor (fake nos testes, real em produção) → histórico antigo+novo persistido na loja própria sem duplicar.

### O que a fiel faz (resumo da etapa 1, com as fontes)

- Abrir/restaurar: `tutor-engine-host.cjs:149-153` — só motor visível+nativo retoma na partida; demais abrem em lista/leitura. `tutor-bridge-host.cjs:60-62` — ligar motor de Pi/Claude antigo lança `tutor.error.legacyReadOnly` (leitura confirmada nas duas pontas).
- Retomada opencode: `opencode-tutor-host.cjs:146-166` cria o adaptador com `sessionId`/`resume` do descritor e persiste de volta no descritor (`native-persistence.cjs`: entrega, mensagens, modelo, marcas, turnos). O `ses_` é do servidor, gravado uma vez e imutável (`native-identity.cjs`).
- Servidor não conhece a sessão: `opencode-adapter.cjs:191-212` — aviso `OPENCODE_SESSION_MISSING`, `POST /api/session` com o mesmo id recria vazio; o histórico da tela segue o do descritor (`service.cjs:294-295`: o servidor só substitui quando completo) e os turnos novos são persistidos por cima.
- Lateral: `connectSide` fiel retoma igual (mesmo `admitSession`).

### Desenho adotado no porte

| Peça | Desenho |
|---|---|
| Quem retoma | `ehRetomavelLegada` (`leitor-legado.mjs`): `engine==='opencode' && nativeEstablished===true && ses_` válido && !invalid. Todo o resto legado segue somente leitura, como hoje |
| Adoção | Entrada única em `tutor-sessoes.json` (`id` = `ses_` legado, `path` = `tutor/<ses>`, `current` nele) com `mensagensLegadas` (histórico resolvido do descritor) e `legadoRaiz` (token). Sem entrada duplicada; biblioteca/seletor suprimem a linha legada quando o `ses_` já está adotado |
| Servidor | `garantirSessaoLegadaNoServidor`: `GET /api/session/<ses>`; 2xx reaproveita, senão `POST /api/session {id, location}` — espelho do `admitSession`. Depois disso quem manda é a fiação normal (`sessaoCorrenteCompleta` já faz `POST {id}` idempotente) |
| Turno real | O `prompt` normal do apoio (instruções, MCP `mesa`, contexto, aceite `200+user`, SSE/tradutor) sobre a sessão corrente adotada — composer, streaming e Parar são os mesmos das sessões próprias |
| Persistência | `mesclarHistoricoRetomada` (prefixo papel+texto, filtro por id, servidor completo manda) + escrita de volta do mesclado em `mensagensLegadas` a cada carga — o `onMessages` fiel, na loja própria. Legado em disco byte a byte intacto (provado no teste) |
| Tutor desligado | Adoção local acontece na abertura; `connect` cai na carga em leitura do retrato e o `prompt` devolve o "ausente" do caminho normal (nunca cria sessão silenciosa) |

### Arquivos

- `casca-real/leitor-legado.mjs` (+71): `ehRetomavelLegada`, `mesclarHistoricoRetomada` e ajudantes.
- `casca-real/leitor-host.mjs` (+27/-): `nativeSessionId` na linha; `abrirConversa` devolve `nativeSessionId/nativeEstablished/model/started/preview/mensagensBase`.
- `casca-real/shim-boot.mjs` (+219/-): loja da retomada (`ler/gravarLojaTutorRetomada` com teto de 8 MiB do `casca_estudo_gravar`), `adotarConversaLegadaOpencode`, `garantirSessaoLegadaNoServidor`, `mesclarCargaRetomada`; `abrirLegado` retomável adota e carrega pelo connect normal; `connect`/`prompt` do escopo retomável passam; dedupe na biblioteca (`autorizadasBiblioteca`) e no seletor.
- `tests/casca-retomada-legada.test.mjs` (novo, 6 testes): unidade do predicado/mescla + fiação real sobre invoke fake com servidor `ses_` com estado.
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs` (CSP nova). `casca-real/src` intocado; nenhum `.rs` tocado.

### Como o turno real é enviado; sessão ausente no servidor

Abrir o legado retomável adota (loja + `current` + sessão corrente do shim) e garante a sessão; o `prompt` seguinte é o do apoio: `POST /api/session/<ses>/prompt` com o texto montado (instruções da Mesa no canal ou prefixo), aceite `200` + item `user` abre o turno no tradutor e o SSE chega pelo transporte de sempre. Se o servidor do porte não conhece o `ses_` (caso esperado: o banco do `serve` da 1.5.3 não migrou), o GET 404 vira `POST {id}` — sessão recriada vazia com o mesmo id (provado no serve real v2.5.1) — e o histórico antigo vem do retrato; se conhece, o histórico do servidor completo manda. Recusa do POST (ex.: id recusado pelo provedor) é logada nomeada e a abertura cai para a carga em leitura do retrato.

### Testes (vermelho/verde reais)

- Vermelho: `node --test tests/casca-retomada-legada.test.mjs` sem os exports → `SyntaxError` (módulo não provê `ehRetomavelLegada`); comportamentalmente, antes da fiação o prompt legado era recusado.
- Verde da fatia: 6/6 — predicado, mescla (3 casos + bordas), abrir adotando e recriando no servidor fake (GET 404 → POST mesmo id registrados), enviar → aceite no mesmo `ses_` com `agent_start`, recarregar → antigo+novo (4 falas, sem duplicar na segunda recarga), persistência (adoção única, `current`, retrato mesclado com 4, sessão própria `ses_local_1` intacta, arquivo legado intacto, listas sem duplicar), não-retomável/claude seguem recusados.
- Adjacentes: `casca-leitor-conversas` + `casca-tutor` + `casca-biblioteca-boot` + `casca-b11-r2-biblioteca` → 49/49; `casca-estudo` + `casca-tutor-b8` → 44/44. `npm run check` → 325 arquivos; `verify:fidelidade` → 673 ok.
- Sonda real isolada (serve v2.5.1): 404 → POST mesmo id 200 → GET 200 → POST repetido 200 → mensagens 0 → prompt 200 `user`. A sonda é HTTP pura da semântica do servidor; o turno ponta a ponta no app Tauri compilado não foi rodado nesta fatia (exigiria build assinado + gestos; o caminho JS é o mesmo do tutor real já provado na fatia #27 e o fake dos testes cobre a fiação).
- Isolamento/limpeza: nenhum lançamento com dados reais; testes sobre FS virtual e servidor fake em memória; sonda com HOME/XDG/config temporários apagados ao fim e filho encerrado; `node_modules` emprestado por symlink removido antes do commit. Suíte completa fica para o CI, por regra.

### Lacunas e DECISÃO PARA O DUET

- **DECISÃO PARA O DUET — sidechat legado retomável:** na fiel o lateral opencode retoma (`connectSide` com `resume`); no porte o lateral legado (inclusive opencode, inclusive com a principal retomada) segue **somente leitura** — mínimo coerente desta fatia: o escopo legado continua apontando o token para o `resolverEntrada`/histórico do lateral, que abre com as falas antigas, e os envios seguem recusados nomeados (`sidechat-shim.mjs`). Retomar exigiria adotar também o `ses_` lateral (hoje o porte só tem o caminho do descritor nativo lateral em `nativePath`), gravar as falas na loja `sidechats.json` própria e afrouxar as guardas de escrita de legado — desenho novo com blast maior; fica para fatia própria se o Duet quiser paridade total.
- Retrato maior que o teto de 8 MiB de `tutor-sessoes.json`: a adoção segue sem retrato persistido (log nomeado); a carga relê o descritor como base e mescla os turnos do servidor, então exibir/continuar funciona, mas o retrato mesclado não é regravado — limite só de histórias muito grandes (o descritor fiel aceita até 13 MiB).
- Biblioteca: a fileira adotada nasce da loja do tutor com `courseId: 'curso-b1'` (o comportamento atual de toda sessão do porte na biblioteca); conversa legado Livre retomada abre na matéria certa, mas sua fileira adotada segue a regra do porte.
- `delivery: uncertain`/marcas de turno do descritor legado não são projetadas na retomada (só `conversationStatus` da carga em leitura, como no leitor).

### Fechamento

- Commit local na branch `t3/retomada-legada`, sem push, sem trailer (hash no relatório final da sessão).
- Disco no fim: ver relatório da sessão (`df -k /`).
