# RESULTADO — resíduos de descritor/loja/turno das conversas como a 1.5.3 (conversa-turno-final)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/conversa-turno-final` (base `96bdba84`, `t3/conversa-descritor-leitura`).
Pedido integral em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-conversa-turno-final.md`.
Fiel só leitura em `~/Developer/summa/desk`; sem dados reais, sem abrir app/fiel,
sem rede real, sem build, sem Rust/cargo, sem subagentes, sem stash, sem push,
sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` e
`node_modules/package*.json` não foram tocados; `node_modules` continua o symlink
da fase-1 (nenhum `npm install`/`npm ci`); `casca.html` só pelo gerador (2×).

## Passo 0 — merge de `f0162bb7` (conversa-remover-fiel / descritor-lateral-fiel)

- `git merge --no-edit f0162bb7` conflitou só em `casca-real/apoio-shim.mjs`
  (dois resolvedores de anexo) e `casca.html`; o restante entrou automático.
- **Um resolvedor só:** removidos `resolverAnexosDaExibicao`,
  `ANEXO_DA_CONVERSA_RE` e `pastaDeAnexosDaConversa` do `apoio-shim.mjs`; ficou
  `resolverMensagensDaConversa` de `casca-real/anexos-conversa.mjs:146-187`
  (`resolveMessages` fiel, `conversation-attachments.cjs:155-187,223-242`),
  usado no histórico de `abrirHistoricoDaSessao` (`apoio-shim.mjs:744`), no
  `exportChat` (`apoio-shim.mjs:1190-1191`; `chat-export-host.cjs:56-65`) e no
  lateral (`sidechat-shim.mjs:948`). `historicoParaTela` voltou a só markerizar
  as mensagens já resolvidas (`apoio-shim.mjs:766-770`).
- `casca.html`: `git checkout --theirs` e gerador 2× (logs do merge em
  `capturas-conversa-turno-final/merge-*.txt`).
- Teste do merge: `tests/casca-turno-reabrir-fiel.test.mjs` ganhou no fake
  `casca_conversa_anexo_gravar` (grava em `conversations/attachments/<id>/`) e a
  leitura do `casca_legado_ler_base64` também do disco; nenhuma asserção mudou
  (a externalização fiel do descritor exige o comando,
  `conversation-attachments.cjs:155-187`, `native-persistence.cjs:55-57`).
- Gates do merge: `npm test` 1078/1075/0/3 (`merge-npm-test.txt`), `check` 418,
  `verify:fidelidade` 673, gerador 2× inalterado (`merge-gerador-*.txt`).
- Commit do merge: `b3476274`.

## 1. Tabela fiel (arquivo:linha) × porte (arquivo:linha) dos resíduos de A12

| Resíduo de A12 depois do passo 0 | Fiel (`~/Developer/summa/desk`) | Porte depois desta fatia | Situação |
|---|---|---|---|
| Conversa principal na loja fiel (não em `estudo/tutor-sessoes.json`) | `course-state-host.cjs:63-80` (`courseSessions` lê `courseStates[courseId].sessions`), `:82-93` (`persist`/`rememberSession` gravam `sessions`/`session` no `desk.json`), `tutor-engine-host.cjs:211-218` (`sessionInfo` lê o descritor), `:226-246` (`prepareNative`); `session-library-host.cjs:87,116` | `casca-real/loja-tutor.mjs:11,95-112` (`estudo/tutor-sessoes.json`), `casca-real/apoio-shim.mjs:516-541` (`lerLojaSessoes`/`gravarLojaSessoes`), `casca-real/shim-boot.mjs:1140-1185` (boot/seleção) | **NÃO FEITO — bloqueado pela regra de migração** (ver §5): o porte tem loja própria com campos que a fiel não guarda (`label`, `instruida`, `digest`, `legadoRaiz`, `mensagensLegadas`, `selecao`, `resumos`, `counter`, `path: tutor/<uuid>`) e a fiel não tem caminho de migração de `tutor-sessoes.json` (arquivo que nunca existiu na 1.5.3). |
| `messages`/`delivery` no descritor em todo turno | `native-persistence.cjs:52-54` (`persistDelivery` no `.turn`), `:55-57` (`onMessages` com 3 campos), `:78-86` (`onTurn` no `.turn`); `conversations.cjs:200-202` (overlay), `:368-373` (descritor + limpeza do `.turn`); `service.cjs:265-273` (`flush`) | Principal: `turno-principal.mjs:184-191` (flush agora grava `messages`+`importedPrefixLength`+`preview`), `:201-260` (aceite/entrega/conclusão), `apoio-shim.mjs:1068-1069,1130-1131,1190-1191`. Lateral: `sidechat-shim.mjs:250-281,643-647,1024-1158` (`.turn` do nativo: aceite grava `pendingMessages`/`delivery accepted`/`nativeEstablished`/`nativeTurns`; conclusão dobra no descritor e limpa o `.turn`; recusa/incerteza gravam a fase no `.turn`) | **Fechado** no principal e no lateral. |
| `.turn` lateral com `delivery`/`nativeTurns`/`pendingMessages` | `native-persistence.cjs:52-54,78-86`; `conversation-turn.cjs:207-218` (`appendPendingMessage`), `:171-196` (`writeTurnMetadata`); `sidechat-manager.cjs:342-358` (`hydrateNativeUncertainty`), `:396-405` (`payloadFor`) | `sidechat-shim.mjs:250-281` (um `criarTurnoPrincipal` por descritor nativo lateral), `:1098-1158` (prompt/recusa/incerteza/aceite), `:643-647` (eventos do tradutor → turno), `:1439-1442` (suspender faz flush); remoção do `sincronizarNativo` antigo (`:470-487` agora só grava o descritor lateral) | **Fechado**; retomada do turno lateral coberta em teste. |
| `preview`/`importedPrefixLength` no `onMessages` | `native-persistence.cjs:23-28` (`previewOf`), `:55-57` (`onMessages` grava `messages`+`importedPrefixLength`+`preview`); `conversations.cjs:331-342` | `turno-principal.mjs:160-170` (`patchDeMensagens` com os 3 campos), `:184-191` (`flush`), `apoio-shim.mjs:738-742` (`abrirHistoricoDaSessao`), `sidechat-shim.mjs:1131-1158` (lateral usa o mesmo `turnoPrincipal` no `agent_settled`) | **Fechado** (principal e lateral). |
| `historyComplete` fiado | `service.cjs:294-295` (`adapter.historyComplete !== false`); `opencode-adapter.cjs:429-433` (adaptador OpenCode nunca marca `false`) | `apoio-shim.mjs:720-724` (`historicoDaSessaoCompleto`, default completo; override opcional de teste), `:728-746` (`get_messages` com a regra maior/igual) | **Não vale mais como resíduo de produto**: não há adaptador no porte e o OpenCode fiel nunca marca `false`; o override continua disponível para teste (`historico-ordem-fiel` já havia removido o sinal inventado de paginação). |
| Reordenação cronológica de `normalizeHistory` | `opencode-history.cjs:58-68` (`positiveStamp`/`createdStamp`), `:91-109` (`chronological`), `:118-141` (`normalizeHistory`) | `tutor-fake.mjs:863-872` (`carimboPositivo`/`carimboDaCriacao`), `:881-891` (`ordenarCronologicamente`), `:902-910` (`converterHistoricoTutor`) | **Fechado** por `historico-ordem-fiel` (commit `ce267dec`). |
| Reset do serviço nos demais caminhos (`service.cjs`) | `service.cjs:77` (`_markedMessages` nasce no serviço); `boot-ipc-host.mts:93` (`switch-course` → `stopBridge`), `:153` (`save-config` → `stopBridge`); `main.cjs:271,335,434` (backup, idioma, relink); `session-library-host.cjs:79,87,112,116`; `free-promotion-host.cjs:166`; `quadro-open-host.cjs:169` | `turno-principal.mjs:193-196` (`reiniciarServico`); `apoio-shim.mjs:1068-1069,1130-1131` (`newSession`/`openSession`); `shim-boot.mjs:835-849` (relink), `:2319-2323` (promoção), `:2414-2418` (hidratação Livre/quadro), `:2486-2490` (troca de matéria/Livre), `:2557-2560` (salvar config), `:5606-5610` (restaurar backup) | **Fechado** nos caminhos existentes do shim (testes de `switchCourse` e `languageRelink`). |
| Anexos por bytes no export | `chat-export-host.cjs:56-65` (`resolveMessages` antes do Markdown); `conversation-attachments.cjs:191-201,223-242` | `apoio-shim.mjs:1158-1199` (`exportChat` lê descritor, faz flush, chama `resolverMensagensDaConversa`); `anexos-conversa.mjs:146-187` | **Fechado** pelo resolvedor único do passo 0; teste comportamental novo de export com anexo marcado/comum/ausente. |

## 2. O que mudou no porte (fora testes/capturas/`casca.html`/este resultado)

- **`casca-real/turno-principal.mjs` (2 linhas alteradas):** `flush()` passa a
  gravar o patch de `onMessages` com os três campos (`messages`,
  `importedPrefixLength`, `preview`) via `patchDeMensagens`, como
  `service.cjs:265-273` + `native-persistence.cjs:55-57`.
- **`casca-real/sidechat-shim.mjs` (produto: ~100 linhas líquidas):**
  - `turnosNativos` + `turnoNativoDe`/`registrarEventoNativo`/`registrarEntregaNativa`
    (`:243-281`): um `criarTurnoPrincipal` por descritor nativo lateral, para o
    sidecar `.turn` do nativo;
  - removido `sincronizarNativo` (que escrevia `messages`/`preview`/`delivery`/
    `nativeTurns` direto no descritor nativo a cada `salvarDescritor`, fora do
    contrato fiel); `salvarDescritor` agora só grava o descritor lateral
    (`:470-487`), como `sidechat-manager.cjs:694`;
  - `enviarInterno`: aceite chama `turno.aceitar` com a fala local
    (`uuid`/`serverId`), `base`/`importedPrefixLength`/`preview` lidos do
    descritor nativo e `nativeTurns` acumulados (`:1131-1157`); transporte
    incerto/recusa gravam `delivery` no `.turn` (`:1098-1118`); conclusão antes
    do aceite grava a fase terminal (`:1156`);
  - `rotaEvento` alimenta o turno nativo com os eventos Pi (`:643-647`);
    `suspender` faz `flush` do turno nativo antes de interromper (`:1439-1442`).
- **`casca-real/shim-boot.mjs` (+16/-1):** reset do serviço em relink da ponte
  (`:835-849`), promoção (`:2319-2323`), hidratação Livre/quadro
  (`:2414-2418`), troca de matéria/Livre (`:2486-2490`), salvamento de config
  (`:2557-2560`) e restauração de backup (`:5606-5610`).
- **`casca-real/apoio-shim.mjs` (+2):** reset do serviço em `newSession`
  (`:1068-1069`), além do já existente em `openSession` (`:1130-1131`).
- **`casca.html`:** regenerado pelo gerador (2 passagens); sha256
  `e05bdadc6c4d6c5968238a96380ddc9b1b1e71573102e2592c2f814ab74687da`.

## 3. Vermelho → verde

### Novos (`tests/casca-conversa-turno-final.test.mjs`, 6 testes comportamentais)

1. `exportChat lê anexos externalizados por bytes e marca o ausente`: descritor
   com imagem marcada, comum e ausente externalizadas; o Markdown leva
   `![Página 2 de Aula 1.pdf com marcas do tutor](data:image/png;base64,QUJD)`,
   `[imagem anexada]` e `[imagem indisponível]` (`chat-export-host.cjs:62`,
   `conversation-attachments.cjs:223-242`). Já verde no passo 0 (regressão do
   resolvedor único; o vermelho histórico de anexo no export está em
   `capturas-turno-reabrir-fiel/vermelho.txt`, `exportChat grava o Markdown fiel`).
2. `flush do turno em voo grava messages, preview e importedPrefixLength no
   descritor`: prompt + delta + `session.step.ended`, sem `agent_settled`;
   `exportChat` chama o flush e o descritor precisa ter `messages`,
   `preview` e `importedPrefixLength` (`native-persistence.cjs:55-57`,
   `service.cjs:265-273`).
3. `lateral grava delivery/nativeTurns/pendingMessages no .turn e conclui no
   descritor nativo`: após `sidechatPrompt` o `.turn` tem `delivery accepted`,
   `nativeEstablished`, `pendingMessages` com a fala e `nativeTurns`; o
   descritor nativo ainda não tem `messages`/`delivery`; após os eventos SSE de
   resposta + `session.execution.succeeded`, o `.turn` some e o descritor
   nativo tem `delivery settled`, `nativeEstablished`, `nativeTurns`,
   `importedPrefixLength`, `preview` e as duas mensagens
   (`native-persistence.cjs:52-59,78-86`, `conversations.cjs:368-373`).
4. `retomada de turno lateral em voo: recovery do .turn vira uncertain e
   preserva a fala pendente`: prompt aceito em voo; nova instância de
   `criarLateral` sobre o mesmo disco relê o lateral e o recovery do `.turn`
   deixa `delivery uncertain` no nativo e no lateral, dobra a fala pendente em
   `messages` e limpa o `.turn` (`conversations.cjs:457-477`,
   `sidechat-manager.cjs:342-358`).
5. `trocar de matéria reinicia o serviço e zera o dedupe de imagens marcadas`:
   dois turnos na mesma conversa com a mesma chamada/fonte de imagem marcada,
   com `desk.switchCourse('curso-b1')` no meio; o segundo precisa gravar a
   segunda imagem (`boot-ipc-host.mts:93`, `service.cjs:77`).
6. `religar o tutor reinicia o serviço e zera o dedupe de imagens marcadas`:
   mesmo cenário com `desk.languageRelink()` no meio (`main.cjs:335,434`,
   `service.cjs:77`).

### Vermelho (produto de `b3476274` restaurado temporariamente, sem stash)

- `capturas-conversa-turno-final/vermelho-flush.txt`: `tests 1, pass 0, fail 1`
  — `onMessages grava preview`: `''` × `'primeira fala do turno em voo'`.
- `capturas-conversa-turno-final/vermelho-lateral.txt`: `tests 2, pass 0,
  fail 2` — `ENOENT .../opencode-<id>.json.turn` (lateral não criava o sidecar)
  e a segunda falha em cadeia pelo canal ocupado do primeiro teste.
- `capturas-conversa-turno-final/vermelho-reset.txt`: `tests 2, pass 0, fail 2`
  — `1 !== 2` em `switchCourse` e em `relink` (dedupe não zerado).

### Verde

- `node --test tests/casca-conversa-turno-final.test.mjs` → `tests 6, pass 6,
  fail 0` (`capturas-conversa-turno-final/verde-turno-final.txt`).
- Regressão relacionada (21 arquivos, `regressao-relacionados.txt`):
  `tests 102, pass 102, fail 0`, exit 0.

### Testes existentes alterados (cada asserção mudada cita a fiel)

- **`tests/casca-descritor-lateral-fiel.test.mjs`:** após `sidechatPrompt`, as
  asserções passam a ler o `.turn` (`pendingMessages` com `uuid`/`serverId`,
  `delivery accepted`, `nativeEstablished`, `nativeTurns`) e a conferir que o
  descritor nativo ainda não tem `messages`/`delivery` — `native-persistence.cjs:52-57,78-86`,
  `conversation-turn.cjs:207-218`, `conversations.cjs:200-202,368-373`; fake
  ganhou `.turn` no `casca_conversa_gravar`, `casca_conversa_anexo_gravar` e
  `casca_conversa_turno_remover`.
- **`tests/casca-loja-conversas-fiel.test.mjs`:** após o prompt, a verificação
  da fala vai para `pendingMessages` do `.turn` — `conversation-turn.cjs:207-218`,
  `native-persistence.cjs:52-57`; fake ganhou os mesmos comandos.
- **`tests/casca-turno-sidecar-fiel.test.mjs`:** a fala do aluno e os
  `nativeTurns` do prompt lateral passam a ser lidos no `.turn`, não no
  descritor nativo — `conversation-turn.cjs:207-218`, `native-persistence.cjs:78-86`,
  `conversations.cjs:368-373`.
- **`tests/casca-turnos-conversa-fiel.test.mjs`:** `nativeTurns` do prompt
  lateral agora no `.turn` (e ausente no descritor até a gravação completa) —
  `native-persistence.cjs:78-86`, `conversations.cjs:368-373`; o teste de
  `turnMarks` passa a provar que salvar rascunho não reescreve o nativo
  (`sidechat-manager.cjs:694`) e que a atualização com `messages` poda a marca
  sem pergunta (`conversations.cjs:344-349`); fake ganhou `.turn` e comandos.
- **`tests/casca-retomada-sidechat-legado.test.mjs`:** só fake ganhou
  `casca_conversa_turno_remover`/`casca_conversa_anexo_gravar`; nenhuma
  asserção mudou.
- **`tests/casca-turno-reabrir-fiel.test.mjs` (passo 0):** só fake
  (`casca_conversa_anexo_gravar` e leitura do anexo pelo disco); nenhuma
  asserção mudou — `conversation-attachments.cjs:155-187`,
  `native-persistence.cjs:55-57`.

## 4. Gates

- `npm test` inteiro em bash (`capturas-conversa-turno-final/npm-test.txt`):
  `ℹ tests 1084`, `ℹ suites 9`, `ℹ pass 1081`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 3`, exit 0.
- `npm run check` (`check.txt`): `check: sintaxe ok em 419 arquivos.`, exit 0.
- `npm run verify:fidelidade` (`fidelidade.txt`): `verify:fidelidade: ok — 673
  arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`): `gerador-1.txt`: `CSP
  sha256-qh5fZCnrBfZWMXMAhNBDWu/YgtWeYVk3PQRbrtwQHEE= ->
  sha256-IvCEf9PDMgV3G9liFf3X4SSzYMZY9u5EaE5KASmwB8s= (3 ocorrências)`, exit 0;
  `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-IvCEf9PDMgV3G9liFf3X4SSzYMZY9u5EaE5KASmwB8s=)`, exit 0;
  `gerador-sha256.txt`: `e05bdadc6c4d6c5968238a96380ddc9b1b1e71573102e2592c2f814ab74687da  casca.html`.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado, sem
  cargo. Disco livre em `/` ao fim: 45 GiB (`df -h /`: 228Gi total, 13Gi usados, 45Gi disponíveis, 23%).

## 5. Lacunas e observações

- **Conversa principal na loja fiel — parada e relatada (regra do pedido):**
  `estudo/tutor-sessoes.json` é loja só do porte, com campos/identidade que a
  fiel não tem (`label`, `instruida`, `digest`, `legadoRaiz`, `mensagensLegadas`,
  `selecao`, `resumos`, `counter`, `path: tutor/<uuid>`); a fiel guarda apenas
  `{path,started,preview}` em `courseStates[courseId].sessions` + `session` no
  `desk.json` (`course-state-host.cjs:63-80,82-93`) e metadados no descritor
  (`tutor-engine-host.cjs:211-218,226-246`). Migrar o dado já gravado pelo porte
  exigiria inventar um caminho que a fiel não tem (ela nunca teve
  `tutor-sessoes.json`) e trocar o token `tutor/<uuid>` pelo caminho do
  descritor em renderer/scripts/testes; pelo pedido (“Migração de dado já
  gravado pelo porte: só se a fiel tem o mesmo caminho; se não, pare e relate”),
  parei nesta unidade e a deixo como lacuna aberta.
- **Flush diferido de 8 s e parciais de `message_update`:** o `service.cjs:181-184,210-231`
  arma um flush de 8 s para mensagens parciais; o porte não tem esse timer nem
  acumula `message_update` parciais no `turnoPrincipal` (grava no `agent_settled`
  e no `flush()` chamado por lateral/export). O conteúdo final e o flush sob
  demanda estão cobertos; o caso de queda dura antes do `agent_settled` sem
  leitura de lateral/export ainda não tem timer próprio.
- **Lateral e `turnMarks`:** a poda de marcas sem pergunta deixou de ocorrer no
  `sidechatSave` (como na fiel, `sidechat-manager.cjs:694`, que só grava o
  descritor lateral); ocorre quando o descritor nativo é atualizado com
  `messages` (`conversations.cjs:344-349`).
- **Sem prova real de servidor/app:** como o pedido proíbe rede/build/app, os
  fluxos foram provados contra fakes em memória e FS temporário; nenhum OpenCode
  real foi consultado e `test:janela` não foi rodado. Diretórios temporários
  dos testes foram apagados pelos `test.after`.

Linha datada (17/12/2026): passo 0 mergeado (`b3476274`) com um resolvedor só
(`resolveMessages`); resíduos fechados: `.turn` lateral com
`delivery`/`nativeTurns`/`pendingMessages` e retomada de turno lateral,
`flush` com `preview`/`importedPrefixLength`, reset do serviço em
`newSession`/troca de matéria/Livre/promoção/config/relink/backup e teste de
export com anexos por bytes; conversa principal na loja fiel parada e relatada
pela regra de migração; vermelho 0/1 flush, 0/2 lateral, 0/2 reset → verde 6/6,
relacionados 102/102, `npm test` 1084/1081/0/3, `check` 419, `fidelidade` 673,
gerador 2× com 2ª passagem inalterada (`sha256-IvCEf9PD…`), `casca.html` sha256
`e05bdadc…`; commit local sem push.
