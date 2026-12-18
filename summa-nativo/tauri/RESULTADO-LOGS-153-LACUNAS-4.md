# Resultado — logs-153-lacunas-4 (últimas linhas do desk.log da 1.5.3)

**Topo final:** run CI `50312365038` — https://github.com/FariaDev/Experimentos/actions/runs/50312365038 — `conclusion: success` em `914ff4fe61b27cb9bab08b22a82f2ea3850b7cc0` (branch `t3/logs-153-lacunas-4`).

Worktree `/Volumes/Hd 1tb/summa-slices/tutor-blocos`, branch
`t3/logs-153-lacunas-4`, base `c305cf1706b7fc6f59e9b07d6bbe933a826f43e3`
(sem rebase/merge; sem subagentes; sem `npm install`; sem abrir o app nem
captura; sem dados reais; sem tocar em `casca-real/src`, allowlist,
`MODULO.txt`, guarda, updater, CSP manualmente, critérios, tolerâncias,
prazos ou workflow; sem skip de teste; sem gravação em `estudo/tutor-sessoes.json` ou
`activities.json`; nada de `PARIDADE`/`ESTADO` alterado).

## Commits

- `63779d55e160926d8115eec2baa986b73a0dc491` — linhas fiéis de cofre
  (`opencode-host.cjs:186,295` ramo ilegível, com fakes em Rust),
  `diário <token> inválido; preservado` (`free-promotion.cjs:311` em
  `promocao_diario.rs`), `conclusão do diário ... recusada pelo store`
  (`:334`) e `recuperação do diário ... falhou` (`:348`) em
  `livre-materiais.mjs`, mais os 8 testes novos (2 JS em
  `tests/casca-b11-d2d3.test.mjs`, 4 Rust em `cofre.rs`, 2 Rust em
  `promocao_diario.rs`).
- `914ff4fe61b27cb9bab08b22a82f2ea3850b7cc0` — `casca.html` regenerado
  pelo gerador oficial 2× (`sha256-B5q2atx1s7un4yD71TR57smUEyH1qPvhklHbqFJ0awg=`
  → `sha256-5x+8w/zgjw5dj4W7G5nYGs60/c9OvdKGarErhQLiILk=`; 2ª
  `gerar-shim-casca: shim inalterado`).
- Relatório: este arquivo (commit seguinte, com `[skip ci]`; não altera
  app/testes/casca).

## Tabela — 1.5.3 arquivo:linha | feito / lacuna | motivo

Todas as linhas abaixo são `appendLog(...)` da 1.5.3 (ou callback `log` que o
main liga a `appendLog(area, line)`): área e nível `info` por padrão
(`desk/src/log-entry.mjs:76-81`), sem campos extras, salvo onde dito. No
porte as linhas gravadas usam `registrarLogFiel(area, level, mensagem)` ou
`desklog::anexar_entrada*`.

| 1.5.3 arquivo:linha | feito / lacuna | motivo |
|---|---|---|
| `desk/opencode-host.cjs:186` — `chave guardada ilegível: o cofre recusou a leitura` (`opencode/info`, sem campos) | **feito** (linha; ramo ilegível) | **Quando sai na 1.5.3:** em `test(rawKey)` com `rawKey` vazio (`!key`), depois de `keyStore.read()` retornar `stored.saved && !stored.readable && stored.vaultAvailable` (`opencode-host.cjs:179-188`); retorna `{ok:false, outcome:'unreadable', message: message('err.opencode.keyUnreadable')}` e não passa pelo `teste da chave: ...` (`:193`). **No porte:** o mesmo trabalho é `cofre.rs::testar_chave` (comando `casca_cofre_testar` sem chave, chamado por `provedores-shim.mjs:190-208`). Foi extraído `testar_chave_guardada_com` (`src-tauri/src/cofre.rs:424-442`), que consulta o status (fake/real), e quando `saved` e a leitura falha grava a linha por `desklog::anexar_entrada(dir, "opencode", "info", ...)` antes de propagar o mesmo erro; `testar_chave` chama o helper em `cofre.rs:450`. Testes com fakes (`cofre.rs:891-907`): sai com `saved=true` + leitura `Err`; **não sai** sem item salvo (`saved=false`), com leitura boa, ou com `Ok(None)`. **Ressalva de comportamento (não implementada):** no porte o teste ainda rejeita o invoke em vez de devolver `outcome:'unreadable'`/`err.opencode.keyUnreadable`; ver o ramo `cofre indisponível` abaixo. |
| `desk/opencode-host.cjs:295` — `chave guardada ilegível: o cofre recusou a leitura` (`opencode/info`, sem campos) | **feito** (linha; ramo ilegível) | **Quando sai na 1.5.3:** em `keyEnv()` ao preparar o ambiente do `opencode serve`, com `stored.saved && !stored.readable && stored.vaultAvailable` (`opencode-host.cjs:292-299`), e em seguida lança `Error(message('err.opencode.keyUnreadable'))` (`:296`). **No porte:** `cofre.rs::chave_para_serve` (`:312-314`) é chamado por `opencode_config.rs:194-196` para pôr `OPENCODE_API_KEY` no processo do serve (`opencode_processo.rs:298`), o equivalente do `keyEnv`. Foi extraído `chave_para_serve_com` (`cofre.rs:289-310`): com status `saved` e leitura `Err`, grava a linha por `desklog::anexar_entrada` antes de devolver o mesmo erro de antes (`"Não foi possível ler a chave OpenCode salva no cofre."`, comportamento preservado). Testes com fakes (`cofre.rs:848-886`): sai com `saved=true` + leitura `Err`; **não sai** sem chave salva (nem consulta o cofre fake) nem com leitura boa. **Ressalva:** a mensagem do erro lançado continua a do porte, não o texto catalogado `err.opencode.keyUnreadable`; ver o ramo `cofre indisponível` abaixo. |
| `desk/opencode-host.cjs:186,295` — `chave guardada não lida: cofre indisponível` (`opencode/info`, sem campos) | **lacuna** | Na 1.5.3 `stored.saved` é `has()` do arquivo cifrado `opencode-key.bin` (`opencode-key-store.cjs:84-85,151-179`), então com `cipher.available() === false` ainda sabe que havia chave salva, grava `chave guardada não lida: cofre indisponível` (`opencode-host.cjs:186,295`) e o teste devolve `unreadable` / `keyEnv` lança `err.opencode.keyUnreadable`. **O que falta no porte:** a chave mora só no item do cofre do SO, sem arquivo/marcador em disco; `status_do_cofre` (`cofre.rs:272-289`) devolve `saved:false` quando `existe`/`estado_do_item` falha (`status_de_existe(Err)` em `cofre.rs:296-306`). Assim, com o cofre indisponível, `chave_para_serve` devolve `Ok(None)` (tutor sobe sem chave, sem aviso) e `testar_chave` propaga erro de leitura sem saber se havia chave salva; o porte não distingue `vaultAvailable` (`cofre.rs` não tem esse conceito). **Efeito para o aluno:** com o cofre fora, a chave salva some silenciosamente em vez de o teste dizer que não foi lida e de o tutor recusar com `err.opencode.keyUnreadable`; a tela não mostra a mensagem catalogada. **Onde entraria:** marcador persistente próprio de "existe chave salva" (como o arquivo `opencode-key.bin` fiel) e `vaultAvailable` em `CofreStatus`/leitura em `cofre.rs`, mais o mapeamento `outcome:'unreadable'`/`err.opencode.keyUnreadable` em `provedores-shim.mjs:190-208`; as linhas entrariam em `testar_chave_guardada_com` e `chave_para_serve_com`. |
| `desk/main.cjs:182` com `desk/window-display-host.cjs:54,57` — `janela fora da tela; voltou para a primária (${placed.width}×${placed.height})` / `ao conferir a tela da janela: ${error?.message\|\|error}` (`janela/info`, sem campos) | **lacuna** | **Quando saem na 1.5.3:** `main.cjs:182` liga `keepWindowOnDisplays({screenLike:screen, window:win, log:line=>appendLog('janela', line), skip:()=>miniMode?.isOn()===true})`; o host escuta `display-removed` e `display-metrics-changed` (`window-display-host.cjs:45-66`) e, no `reconcile`, quando a janela não está no mini, não foi destruída, tem bounds e `rescueBounds` devolve posição, aplica `setBounds` e grava a linha `:54`; exceção dentro do `reconcile` grava `:57`. **O que falta no porte:** não há ouvinte de mudança de tela nem `reconcile` em runtime. `colocar_janela` (`src-tauri/src/lib.rs:1402-1499`, chamado só no `setup` em `lib.rs:2061`) é o `placeWindow` do boot (não loga); `geometria::resgatar_normais` só é usado ao sair do mini (`src-tauri/src/janela.rs:755`, `sair_do_mini`) e não loga. **Efeito para o aluno:** com o app aberto, desconectar monitor externo ou a área útil encolher deixa a janela fora de todas as telas (barra de título inacessível) até reiniciar ou mexer no modo mini; não fica registro. **Onde entraria:** em `janela.rs`/`lib.rs`, assinatura dos eventos de tela do SO/Tauri chamando o equivalente de `rescueBounds` (`geometria::resgatar_normais`) e `set_position`/`set_size`, com `desklog::anexar_entrada(&dir_casca, "janela", "info", ...)` nas linhas `:54`/`:57`. |
| `desk/free-boot-recovery.cjs:26` — `caminho nativo da sessão Livre não gravado: ${error.message}` (`free/info`, sem campos) | **lacuna** | **Quando sai na 1.5.3:** no boot, `recoverFreePromotions` varre `free.listWorkspaces(runtime)` e, para cada registro sem `nativePath`, tenta `free.setNativePath(runtime, record.id, conversations.createNativeConversation({runtime, courseId: free.freeCourseId(), engine:'opencode'}))`; o `catch` grava a linha com `error.message` (`free-boot-recovery.cjs:25-26`). **O que falta no porte:** não há varredura de todos os workspaces no boot; `livreSessoes.garantirAtivo` (`casca-real/livre-metodos.mjs:292-300`) só chama `garantirCaminho` (`:254-261`) para o registro ativo, e `garantirCaminho` não tem try/catch nem log (falha propaga). `indice()` (`:437-439`) pula registro sem `nativePath`. **Efeito para o aluno:** sessão Livre antiga/sem caminho nativo (não ativa) nunca recebe conversa e some da lista; se a ativa falhar ao alocar, o boot/troca quebra em vez de logar e seguir. **Onde entraria:** no boot do `shim-boot.mjs` depois de `livreSessoes.restaurar(estadoEmMemoria.free \|\| {})` (`shim-boot.mjs:5212`), varredura de `livreSessoes.listar()` com catch por registro gravando `registrarLogFiel('free','info', ...)`; ou no mínimo catch com esse texto em `garantirCaminho`, mas o comportamento de boot (todos os registros) precisa entrar junto. |
| `desk/free-boot-recovery.cjs:30` — `staging órfão removido: ${record.id}` / `staging órfão preservado: ${error.message}` (`free/info`, sem campos) | **lacuna** | **Quando sai na 1.5.3:** na mesma varredura do boot, para registro com `record.promotion.status === 'prepared'` e que não está em `pending` (sem diário aberto), tenta `free.rollbackPromotion(runtime, record.id)`; sucesso grava `staging órfão removido: <id>`, falha grava `staging órfão preservado: <error.message>` (`free-boot-recovery.cjs:27-31`). **O que falta no porte:** `recuperarPromocoes` (`casca-real/livre-materiais.mjs:703-783`) só percorre diários devolvidos por `casca_livre_diarios_listar`; não há varredura de `livreSessoes.listar()` por `promotion.status === 'prepared'` sem diário, nem chamada de `casca_livre_promover_desfazer`/limpeza de plano nesse caso. **Efeito para o aluno:** staging `.mesa-free-staging-<token>` órfão fica no disco e o registro com `promotion prepared` trava nova promoção (`livre-materiais.mjs:550-552` lança `PROMOTION_PREPARED`), sem nome no log. **Onde entraria:** varredura pós-diários no boot (em `recuperarPromocoes`/`shim-boot`) sobre `sessoes.listar()` filtrando `prepared` e `!pending`, chamando `deps.desfazerPromocaoDisco(plano)` e limpando `promotion`, gravando `registrarLogFiel('free','info', ...)` no sucesso e no catch. |
| `desk/free-boot-recovery.cjs:37-39` — `promoção em conflito preservada: ${record.id}` / `promoção sem diário desfeita: ${record.id}` / `recuperação ${record.id}: ${error.message}` (`free/info`, sem campos) | **lacuna** | **Quando saem na 1.5.3:** na varredura do boot para registro com `promotion.status === 'committing'` e sem diário pendente: `free.recoverPromotion(runtime, record.id)` (`:35`); se `result.state === 'conflict'` grava `promoção em conflito preservada: <id>` (`:37`); se `result.state !== 'committed'` ou o `courseId` não está em `config.courses` faz `rollbackPromotion` e grava `promoção sem diário desfeita: <id>` (`:38`); exceção no `try` tenta `rollbackPromotion` ignorando erro e grava `recuperação <id>: <error.message>` (`:39`). **O que falta no porte:** não existe `recoverPromotion`/estado de conflito nem varredura de registros `committing` sem diário; `recuperarPromocoes` só trata diários; `casca_livre_promover_commit` (`src-tauri/src/promocao.rs:367-401`) recusa conflito de palco/pasta, mas nada o chama nessa varredura. **Efeito para o aluno:** promoção interrompida sem diário fica com `promotion.status === 'committing'`, recusando mutações com `PENDING` (`livre-metodos.mjs:115-123`) e travando a sessão Livre; conflito de pasta/palco não é preservado nomeado nem desfeito, sem linha no log. **Onde entraria:** na varredura de boot sobre `sessoes.listar()` (junto com `:26`/`:30`), chamando equivalente a `recoverPromotion` (checagem de palco/pasta/recibo com `promocao.rs`), avaliando `config.courses`, fazendo `desfazerPromocaoDisco` nos casos devidos e gravando as três linhas por `registrarLogFiel('free','info', ...)`. |
| `desk/free-promotion.cjs:307` — `diário ${token} ilegível: ${causeText(error)}` (`free/info`, sem campos) | **lacuna** | **Quando sai na 1.5.3:** no `recover`, `try { journal = readJournal(runtime, token); } catch (error) { log(...); continue; }` (`free-promotion.cjs:302-309`). Na 1.5.3 `readJson` (`json-file.cjs:19-25`) engole qualquer erro de leitura/parse e devolve `null`, então o caminho real de arquivo ilegível/JSON quebrado cai em `!journal` → linha `:311`; `:307` só sairia se `readJournal` lançasse fora de `readJson` (praticamente inalcançável com o código atual). **O que falta no porte:** o JS não lê `journal.json`; a leitura está em `casca_livre_diarios_listar` (`promocao_diario.rs:238-277`) e retorna `Err` para qualquer falha, sem o `catch` por token com `causeText`; o boot cai no catch externo que loga `recuperação de promoções falhou` (`shim-boot.mjs:5219-5223`, linha 42 do `free-boot-recovery.cjs`). **Efeito para o aluno:** o mesmo que `:311` (a varredura inteira aborta em vez de pular o diário); especificamente `:307` nunca aparece (assim como na 1.5.3 real para JSON quebrado). **Onde entraria:** leitura de diários por token no lado JS/`free-promotion` (ou comando Rust devolvendo erro por token) com `causeText`; só faria sentido se o porte passasse a ter um `readJournal` que possa lançar fora do parse. |
| `desk/free-promotion.cjs:311` — `diário ${token} inválido; preservado` (`free/info`, sem campos) | **feito** (linha; ressalva de comportamento) | **Quando sai na 1.5.3:** no `recover`, `journal = readJournal(runtime, token)` devolve `null` (JSON ausente/ilegível/ inválido, `validJournal` falso em `free-promotion.cjs:71-86`), grava a linha e faz `continue` (`:310-312`). **No porte:** `casca_livre_diarios_listar` (`src-tauri/src/promocao_diario.rs:238-277`) percorre os tokens válidos; quando `ler_journal` falha (leitura, JSON ou formato sem `arquivos`), grava em `desk.log` com `crate::desklog::anexar_entrada(&dir_casca, "free", "info", &format!("diário {token} inválido; preservado"))` (`:267-271`) e devolve o mesmo `Err` de antes (diário não é apagado). Testes Rust em `promocao_diario.rs:356-396`: diário inválido sai com `free/info` e texto exato, arquivo preservado; diário válido **não** grava a linha. **Ressalva (comportamento não implementado):** na 1.5.3 o `continue` segue para os outros diários e recupera os válidos; no porte o `Err` aborta a varredura e o boot ainda grava `recuperação de promoções falhou: ...` (`shim-boot.mjs:5223`), sem recuperar os demais. |
| `desk/free-promotion.cjs:334` — `conclusão do diário ${token} recusada pelo store: ${causeText(error)}` (`free/info`, sem campos) | **feito** (linha; ressalva de comportamento) | **Quando sai na 1.5.3:** no `recover`, para diário em `committing`/`committed` cujo plano de store permite commit, o `try { store.commitPromotion(...); committed = true; } catch (error) { log(...); }` grava a linha (`free-promotion.cjs:325-335`); depois, como `committed` fica falso, faz `rollbackJournal` (`:337-340`). **No porte:** `recuperarPromocoes` (`casca-real/livre-materiais.mjs:703-783`) chama `deps.commitPromocao(plano)` (`:749`, equivalente ao `casca_livre_promover_commit` de `promocao.rs:367-401`); o `catch` novo grava `registrarLogFiel('free','info', \`conclusão do diário ${token} recusada pelo store: ${causaTexto(erro)}\`)` (`:751-752`, `causaTexto` de `erro-detalhe.mjs`) e propaga o mesmo erro de antes (comportamento preservado; `erroConclusaoRegistrada` evita a linha `:348` duplicada para o mesmo erro). Teste novo em `tests/casca-b11-d2d3.test.mjs:591-616`: commit recusado → rejeita e grava só a linha `:334`; commit aceito **não** grava linha (teste existente `:571-589`, `logs=[]`). **Ressalva (comportamento não implementado):** o porte não faz o `rollbackJournal`/continuação após a recusa (o erro segue ao catch externo, que grava `recuperação de promoções falhou`); a ordem do porte também aplica config/desk antes do commit (`livre-materiais.mjs:743-749`). |
| `desk/free-promotion.cjs:348` — `recuperação do diário ${token} falhou: ${causeText(error)}` (`free/info`, sem campos) | **feito** (linha; ressalva de comportamento) | **Quando sai na 1.5.3:** `try` por diário em `recover` (`free-promotion.cjs:314-350`); qualquer exceção na recuperação daquele diário (rollback, `ensureConfigCourse`, `ensureDescriptor`, `ensureDeskState`, remoção do diário etc.) cai no `catch` que grava a linha, registra `action:'failed'` e segue o laço (`:347-350`). **No porte:** `recuperarPromocoes` agora envolve o corpo de cada diário em `try/catch` (`livre-materiais.mjs:712-780`); exceção não já registrada como `:334` grava `registrarLogFiel('free','info', \`recuperação do diário ${token} falhou: ${causaTexto(erro)}\`)` (`:775-777`) e propaga o mesmo erro de antes. Teste novo em `tests/casca-b11-d2d3.test.mjs:618-642`: falha ao ler o desk na recuperação de diário em `committing` → rejeita e grava só a linha `:348`; recuperação bem-sucedida **não** grava linha (teste existente `:571-589`, `logs=[]`). **Ressalva (comportamento não implementado):** na 1.5.3 o `catch` empurra `action:'failed'` (`free-boot-recovery.cjs:23` loga o JSON) e **continua** para os próximos diários; no porte o erro é repropagado, aborta a varredura e o boot ainda grava `recuperação de promoções falhou` (`shim-boot.mjs:5219-5223`). |
| `desk/sidechat-host.cjs:96` — o `log:(src,line)=>appendLog(src,line)` passado a `createOpenCodeSideEngine`; a única linha que o motor escreve é `sidechat-engine.cjs:60`: `${id}: falha ao encerrar o opencode (${error?.message \|\| error})` (`sidechat/info`, sem campos) | **lacuna** | **Quando sai na 1.5.3:** `sidechat-host.cjs:95-97` cria o motor lateral OpenCode passando `log`; em `sidechat-engine.cjs:26-62`, `nativeSideChannel.close()` faz `closed = true; try { service.stop(); } catch (error) { log?.('sidechat', \`${id}: falha ao encerrar o ${engine} (${error?.message \|\| error})\`); }` (`:55-62`). É a única chamada de `log` do motor (`createOpenCodeSideEngine` `:87-106` não loga em outro ponto; `recordMissing` lança antes). **O que falta no porte:** `criarLateral` (`casca-real/sidechat-shim.mjs:198`) não cria `NativeService`/`nativeSideChannel` por lateral; o canal fala por `tutorHttp` no mesmo `serve` compartilhado e não existe `close()`/`service.stop()` por lateral. `suspender()` (`sidechat-shim.mjs:1668-1697`) só solta `entradas`, marca entrega incerta e emite `agent_settled`; `fecharSse` (`:1718`) fecha o SSE; o servidor só para globalmente por `casca_tutor_parar` (`shim-boot.mjs:1066-1070`). Não há ponto equivalente que tente parar o motor lateral e falhe. **Efeito para o aluno:** não há registro de falha ao encerrar um motor lateral porque o porte não tem serviço por lateral para encerrar; quem fecha a conversa não vê diagnóstico de parada do lateral; o comportamento de ciclo de vida do lateral difere (serve compartilhado). **Onde entraria:** se o lateral ganhar serviço/canal próprio (`connectSide`/`service`), no `close()` do canal em `sidechat-shim.mjs` com `try { service.stop(); } catch (erro) { registrarLogFiel('sidechat','info', \`${id}: falha ao encerrar o opencode (${erro?.message \|\| erro})\`); }`. |
| `desk/course-state-host.cjs:87` — `persist da sessão Livre falhou: ${error.message}` (`free/info`, sem campos) | **lacuna** | **Quando sai na 1.5.3:** em `persist(force=false)` (`course-state-host.cjs:82-96`), no ramo `live.courseId === FREE_ID`, `try { persistFreeSession(); } catch (error) { appendLog('free', \`persist da sessão Livre falhou: ${error.message}\`); }` (`:84-87`); depois segue para `persistDeskPayload()` (`:95`), que tem o próprio catch/log `desk.json não gravado` (`:108-114`). `persistFreeSession` (`free-session-host.cjs:135-156`) atualiza o workspace externo (`free.updateWorkspace`, só tolera `STALE`) e o layout. **O que falta no porte:** a loja Livre vive dentro do `estado.json`/desk (não há `free/<id>/workspace.json` separado); `persistirSessaoLivre` (`casca-real/shim-boot.mjs:2969-2975`) faz `atualizarSessaoLivre()` (em memória, `sessao.atualizarSessao`; falhas raríssimas como `BAD_PATH`) e `livreSessoes.persistir()` → `gravarEstadoDaMesa` (`:402-413`), que é a escrita única do desk. `persistirMesa` (`:3047-3053`) no ramo Livre devolve `persistirSessaoLivre()` sem try/catch; `save` (`:5558-5575`) chama `atualizarSessaoLivre()` e depois `gravarEstadoComAviso('save')` (que captura e loga `desk.json não gravado`), e `encerrarMutacaoLivre` (`:3057-3069`) captura o persist adiado logando `persist adiado falhou`. O porte não distingue a falha do "store Livre" da falha do desk (é a mesma escrita `casca_gravar_estado`), e a falha propaga em vários chamadores em vez de ser logada e seguir. **Efeito para o aluno:** quando salvar o estado Livre falha, o aluno pode ver o save rejeitar/erro de invoke ou só a linha `desk.json não gravado`/`persist adiado falhou`; não há a linha que identifica a persistência da sessão Livre, e o restante do desk não é garantido como na 1.5.3. **Onde entraria:** no ramo Livre de `persistirMesa`/`save`/`encerrarMutacaoLivre` (ou separando a persistência do store Livre do payload do desk) com `try/catch` gravando `registrarLogFiel('free','info', \`persist da sessão Livre falhou: ${erro.message}\`)` e seguindo para gravar o desk; exige desenhar o comportamento (por isso é outra fatia). |

## Citações da 1.5.3 (comportamento de cada linha)

- `desk/opencode-host.cjs:179-195` (`test`): leitura da chave guardada em `:184`,
  condição `stored.saved && !stored.readable` em `:185`, linha `:186`
  (ternário `vaultAvailable`), retorno `unreadable` em `:187`, e o log
  `teste da chave: <outcome>` em `:193` (que **não** sai quando `:186` sai).
  `keyEnv` em `desk/opencode-host.cjs:292-299`: mesma condição em `:294`,
  linha `:295`, `throw` em `:296`, `OPENCODE_API_KEY` em `:298`.
  `saved`/`readable`/`vaultAvailable` vêm de
  `desk/opencode-key-store.cjs:84-85,151-179` (`has()` do arquivo cifrado,
  `read()` com `cipher.available()`).
- `desk/main.cjs:182` chama `keepWindowOnDisplays` com
  `log:line=>appendLog('janela',line)`; `desk/window-display-host.cjs:45-66`
  registra `display-removed`/`display-metrics-changed` e grava `:54`
  (`janela fora da tela; voltou para a primária (${placed.width}×${placed.height})`)
  após `setBounds`, ou `:57` (`ao conferir a tela da janela: ${error?.message||error}`)
  no catch; `skip` é `miniMode?.isOn()===true`.
- `desk/free-boot-recovery.cjs:20-43`: varredura de boot em `:22` chama
  `freePromotion.recover` (log `free`), em `:23` loga ações não `completed`
  como JSON, e em `:25-40` varre `free.listWorkspaces`:
  `:26` caminho nativo não gravado (catch de `free.setNativePath` +
  `conversations.createNativeConversation`), `:30` staging órfão
  removido/preservado (`prepared`, `free.rollbackPromotion`), `:37`
  `promoção em conflito preservada`, `:38` `promoção sem diário desfeita`,
  `:39` `recuperação <id>: <error.message>`; `:42` é o catch externo já
  coberto na fatia anterior.
- `desk/free-promotion.cjs:297-353`: `recover` percorre `listTokens` (`:302`);
  `readJournal` em `:305`, catch `:306-308` (`:307` ilegível); `!journal`
  em `:310-312` (`:311` inválido; preservado); `rollbackJournal` em
  `:236-244` (log `:239`/`:243`); `store.commitPromotion` em `:327-331`
  com catch `:333-335` (`:334` conclusão recusada); catch externo por
  diário `:347-350` (`:348` recuperação falhou; action `failed` em `:349`).
  `desk/free-promotion.cjs:300-313` só pega diário individual; `recover`
  nunca lança por diário.
- `desk/sidechat-host.cjs:95-97`: `createOpenCodeSideEngine({...,
  log:(src,line)=>appendLog(src,line)})`; `desk/sidechat-engine.cjs:55-62`
  (`nativeSideChannel.close`, `service.stop()` no try, log em `:60` com
  área `sidechat`; `:87-106` `createOpenCodeSideEngine` não tem outro log;
  `:89-91` lança `err.sidechat.recordMissing` sem logar).
- `desk/course-state-host.cjs:82-96`: `persist` em `:82`, ramo Livre
  `:84-87` com `try{persistFreeSession()}catch` e `:87`; `persistDeskPayload`
  em `:95` com catch/log `desk.json não gravado` em `:108-114`.
  `persistFreeSession` em `desk/free-session-host.cjs:135-156`;
  `save-state` chama `persist()` em `desk/desk-state-host.cjs:40-51`.
- `desk/src/log-entry.mjs:76-81`: `level` padrão `info`, campos extras depois
  de `msg`, texto cortado/mascarado; `desk/desk-log.cjs:20-38`: `appendLog`
  nunca lança; `desk/json-file.cjs:19-25`: `readJson` devolve `null` em
  qualquer erro (por isso o caminho real de diário ilegível/JSON quebrado
  na 1.5.3 é `free-promotion.cjs:311`, não `:307`).
- `desk/src/error-detail.mjs:68-71`: `causeText` (usado em `:307`, `:334`,
  `:348`) esconde caminhos absolutos; o porte usa o mesmo `causaTexto` de
  `casca-real/erro-detalhe.mjs:12-16`.

## Testes — vermelho em `c305cf17` e verde depois

Nenhuma linha nova é gravada em debug (`SUMMA_NATIVO_DEBUG=1`) nem em
diagnóstico do porte: as linhas novas são só as da 1.5.3 acima, sem gate de
debug, com `registrarLogFiel`/`desklog::anexar_entrada`; os testes usam fakes
nomeados (cofre sem tocar Keychain real, sem ler chave real nem
`~/.local/share/opencode`; diários em pasta temporária).

### Testes novos

- JS (`tests/casca-b11-d2d3.test.mjs`):
  - `logs 1.5.3 boot: conclusão de diário recusada pelo store grava free/info (free-promotion.cjs:334)` (`:591`)
  - `logs 1.5.3 boot: falha na recuperação do diário grava free/info (free-promotion.cjs:348)` (`:618`)
- Rust (`src-tauri/src/cofre.rs`, `mod testes_cofre`):
  - `chave_para_serve_grava_ilegivel_quando_cofre_recusa_leitura` (`:848`)
  - `chave_para_serve_nao_grava_sem_chave_ou_com_leitura_boa` (`:866`)
  - `teste_de_chave_guardada_grava_ilegivel_quando_cofre_recusa_leitura` (`:891`)
  - `teste_de_chave_guardada_nao_grava_sem_item_ou_quando_le` (`:909`)
- Rust (`src-tauri/src/promocao_diario.rs`, `mod testes`):
  - `diario_invalido_preservado_grava_linha_fiel_e_recusa_lista` (`:356`)
  - `listar_diario_valido_nao_grava_linha_de_invalido` (`:378`)

### Vermelho (código sem a correção)

1. JS, `git checkout HEAD -- casca-real/livre-materiais.mjs` (código de
   `c305cf17`), `node --test tests/casca-b11-d2d3.test.mjs`:
   `tests 23 / pass 21 / fail 2`; os dois testes novos falham com
   `actual: []` contra a linha esperada:
   ```
   ✖ logs 1.5.3 boot: conclusão de diário recusada pelo store grava free/info (free-promotion.cjs:334)
     AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
     + actual - expected
     + []
     - [ { area: 'free', level: 'info', msg: 'conclusão do diário ffffffffffffffffffffffffffffffff recusada pelo store: store recusou' } ]
   ✖ logs 1.5.3 boot: falha na recuperação do diário grava free/info (free-promotion.cjs:348)
     AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
     + actual - expected
     + []
     - [ { area: 'free', level: 'info', msg: 'recuperação do diário 11111111111111111111111111111111 falhou: desk travado' } ]
   ```
2. Rust `promocao_diario.rs` sem o `desklog::anexar_entrada` (código de
   `c305cf17`), `cargo test --lib --offline diario_invalido_preservado_grava_linha_fiel_e_recusa_lista`:
   ```
   test promocao_diario::testes::diario_invalido_preservado_grava_linha_fiel_e_recusa_lista ... FAILED
   panicked at src/promocao_diario.rs:359:67:
   desk.log do diário inválido: Os { code: 2, kind: NotFound, message: "No such file or directory" }
   test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 449 filtered out
   ```
3. Rust `cofre.rs` sem os dois `desklog::anexar_entrada` (código de
   `c305cf17`), `cargo test --lib --offline testes_cofre`:
   ```
   test cofre::testes_cofre::teste_de_chave_guardada_grava_ilegivel_quando_cofre_recusa_leitura ... FAILED
   panicked at src/cofre.rs:890:9: assertion `left == right` failed: []  left: 0  right: 1
   test cofre::testes_cofre::chave_para_serve_grava_ilegivel_quando_cofre_recusa_leitura ... FAILED
   panicked at src/cofre.rs:847:9: assertion `left == right` failed: []  left: 0  right: 1
   test result: FAILED. 10 passed; 2 failed; 1 ignored; 0 measured; 437 filtered out
   ```

### Verde (depois da correção)

- `node --test tests/casca-b11-d2d3.test.mjs`: `tests 23 / pass 23 / fail 0`
  (os 2 novos passam; os casos de não-sair já cobertos no arquivo também
  passam).
- `npm test`: `tests 1798 / pass 1795 / fail 0 / skipped 3` — inclui os 2
  testes JS novos em `tests/casca-b11-d2d3.test.mjs`; os 6 testes Rust
  novos rodam em `cargo test --lib`.
- `cargo test --lib --offline` (via `../../comum/pesado.sh` com
  `CARGO_TARGET_DIR="/Volumes/Hd 1tb/summa-slices/orq5/target-agentes"`):
  `exit 0` — `test result: ok. 449 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.66s`.

## Gates

- `node scripts/gerar-shim-casca.mjs` 2×: 1ª
  `sha256-B5q2atx1s7un4yD71TR57smUEyH1qPvhklHbqFJ0awg=` →
  `sha256-5x+8w/zgjw5dj4W7G5nYGs60/c9OvdKGarErhQLiILk=` (3 ocorrências); 2ª
  `gerar-shim-casca: shim inalterado (sha256-5x+8w/zgjw5dj4W7G5nYGs60/c9OvdKGarErhQLiILk=)`;
  repetido no gate final: `shim inalterado` 2×.
- `npm run check`: exit 0 — `check: sintaxe ok em 582 arquivos.`;
  `guarda-sementes: ok ... 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm test`: exit 0 — `tests 1798 / pass 1795 / fail 0 / skipped 3`
  (`duration_ms 239931.420917`).
- `npm run verify:fidelidade`: exit 0 — `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: exit 0 — `PASS test lateral-entrega ... 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0 (sem saída).
- `cargo test --lib --offline`: `exit 0` — `test result: ok. 449 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.66s`.
- Sem `npm install`; `casca-real/src` intocado; nenhuma mudança em
  `PARIDADE`/`ESTADO`; nenhuma gravação em `estudo/tutor-sessoes.json` ou
  `activities.json`.

## CI

Push normal em `t3/logs-153-lacunas-4`; run `50312365038`
(`https://github.com/FariaDev/Experimentos/actions/runs/50312365038`),
workflow `summa-nativo-tauri-builds`, commit
`914ff4fe61b27cb9bab08b22a82f2ea3850b7cc0`, `conclusion: success`;
observado com `gh run watch 50312365038 --exit-status --interval 60`
(uma espera, sem laço de sonda). Nenhum `hdiutil: Resource busy` ocorreu.
O relatório entra no commit seguinte com `[skip ci]` (não altera
app/testes/casca).

## Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/livre-materiais.mjs b/summa-nativo/tauri/casca-real/livre-materiais.mjs
index 27907670..27b0df2d 100644
--- a/summa-nativo/tauri/casca-real/livre-materiais.mjs
+++ b/summa-nativo/tauri/casca-real/livre-materiais.mjs
@@ -16,6 +16,7 @@ import {
   tetoTituloLivre,
 } from './livre-shim.mjs';
 import {normalizarLayoutCarregado, sanitizarEstadoCurso} from './estado-shim.mjs';
+import {causaTexto} from './erro-detalhe.mjs';
 
 /**
  * Os métodos de material sobre a loja de sessões. Deps de I/O:
@@ -705,60 +706,78 @@ function criarMateriaisLivres(sessoes, deps) {
     let recuperados = 0;
     for (const item of diarios) {
       const token = String(item.token || '');
-      const journal = item.journal || {};
-      const fase = String(journal.fase || 'prepared');
-      const executado = journal.registro || {};
-      const sessaoId = typeof executado.sessaoId === 'string' ? executado.sessaoId : '';
-      const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
-      const plano = executado.plano || (registro && registro.promotion) || null;
-      const sessaoIdDiario = typeof executado.sessaoId === 'string' && executado.sessaoId
-        ? executado.sessaoId : (registro && registro.id ? String(registro.id) : '');
-      /** O rollback do diário no boot: `free-promotion.cjs:243` e o action do `free-boot-recovery.cjs:23`. */
-      const logarDiarioDesfeito = () => {
-        registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoIdDiario})`);
-        registrarLogFiel('free', 'info', JSON.stringify({token, sessionId: sessaoIdDiario, action: 'rolled-back'}));
-      };
-      if (fase === 'prepared' || fase === 'applying') {
-        await deps.restaurarDiario(token);
-        if (plano) await deps.desfazerPromocaoDisco(plano).catch(() => {});
-        if (registro) {
-          sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
-          await sessoes.persistir();
-        }
-        await deps.concluirDiario(token);
-        logarDiarioDesfeito();
-      } else {
-        if (!plano || !executado.courseId) {
+      /** Erro cuja recusa de conclusão já foi gravada em `free-promotion.cjs:334`. */
+      /** @type {unknown} */
+      let erroConclusaoRegistrada = null;
+      try {
+        const journal = item.journal || {};
+        const fase = String(journal.fase || 'prepared');
+        const executado = journal.registro || {};
+        const sessaoId = typeof executado.sessaoId === 'string' ? executado.sessaoId : '';
+        const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
+        const plano = executado.plano || (registro && registro.promotion) || null;
+        const sessaoIdDiario = typeof executado.sessaoId === 'string' && executado.sessaoId
+          ? executado.sessaoId : (registro && registro.id ? String(registro.id) : '');
+        /** O rollback do diário no boot: `free-promotion.cjs:243` e o action do `free-boot-recovery.cjs:23`. */
+        const logarDiarioDesfeito = () => {
+          registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoIdDiario})`);
+          registrarLogFiel('free', 'info', JSON.stringify({token, sessionId: sessaoIdDiario, action: 'rolled-back'}));
+        };
+        if (fase === 'prepared' || fase === 'applying') {
           await deps.restaurarDiario(token);
+          if (plano) await deps.desfazerPromocaoDisco(plano).catch(() => {});
+          if (registro) {
+            sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
+            await sessoes.persistir();
+          }
           await deps.concluirDiario(token);
           logarDiarioDesfeito();
-          recuperados += 1;
-          continue;
+        } else {
+          if (!plano || !executado.courseId) {
+            await deps.restaurarDiario(token);
+            await deps.concluirDiario(token);
+            logarDiarioDesfeito();
+            recuperados += 1;
+            continue;
+          }
+          const configAtualizada = await aplicarConfigEDeskPromocao({
+            cursoId: executado.courseId, nome: executado.courseName || plano.folderName || 'Matéria',
+            path: plano.folderPath, courseState: executado.courseState || {},
+            sessaoToken: executado.nativePath || '',
+          });
+          try {
+            await deps.commitPromocao(plano);
+          } catch (erro) {
+            /* free-promotion.cjs:334: a conclusão do diário recusada pelo store vai ao log fiel. */
+            registrarLogFiel('free', 'info', `conclusão do diário ${token} recusada pelo store: ${causaTexto(erro)}`);
+            erroConclusaoRegistrada = erro;
+            throw erro;
+          }
+          if (registro) {
+            sessoes.gravarRegistro(registro, {
+              promotion: {
+                ...plano, status: 'promoted',
+                courseId: executado.courseId, courseName: executado.courseName || plano.folderName,
+                receipt: {courseId: executado.courseId, courseName: executado.courseName || plano.folderName, createdAt: deps.agoraIso()},
+              },
+            }, registro.rev);
+            await sessoes.persistir();
+          }
+          await deps.marcarDiario(token, 'committed').catch(() => {});
+          await deps.concluirDiario(token);
+          await deps.adotarPromocao({
+            cursoId: executado.courseId, cursoNome: executado.courseName || plano.folderName,
+            courseState: executado.courseState || {}, sessaoToken: executado.nativePath || '', configAtualizada,
+          });
         }
-        const configAtualizada = await aplicarConfigEDeskPromocao({
-          cursoId: executado.courseId, nome: executado.courseName || plano.folderName || 'Matéria',
-          path: plano.folderPath, courseState: executado.courseState || {},
-          sessaoToken: executado.nativePath || '',
-        });
-        await deps.commitPromocao(plano);
-        if (registro) {
-          sessoes.gravarRegistro(registro, {
-            promotion: {
-              ...plano, status: 'promoted',
-              courseId: executado.courseId, courseName: executado.courseName || plano.folderName,
-              receipt: {courseId: executado.courseId, courseName: executado.courseName || plano.folderName, createdAt: deps.agoraIso()},
-            },
-          }, registro.rev);
-          await sessoes.persistir();
+        recuperados += 1;
+      } catch (erro) {
+        if (erro !== erroConclusaoRegistrada) {
+          /* free-promotion.cjs:348: a falha da recuperação do diário vai ao log fiel. */
+          registrarLogFiel('free', 'info', `recuperação do diário ${token} falhou: ${causaTexto(erro)}`);
         }
-        await deps.marcarDiario(token, 'committed').catch(() => {});
-        await deps.concluirDiario(token);
-        await deps.adotarPromocao({
-          cursoId: executado.courseId, cursoNome: executado.courseName || plano.folderName,
-          courseState: executado.courseState || {}, sessaoToken: executado.nativePath || '', configAtualizada,
-        });
+        throw erro;
       }
-      recuperados += 1;
     }
     return recuperados;
   }
diff --git a/summa-nativo/tauri/src-tauri/src/cofre.rs b/summa-nativo/tauri/src-tauri/src/cofre.rs
index 46d33925..6d50f99b 100644
--- a/summa-nativo/tauri/src-tauri/src/cofre.rs
+++ b/summa-nativo/tauri/src-tauri/src/cofre.rs
@@ -282,12 +282,35 @@ fn status_do_cofre(dir: &str) -> CofreStatus {
     status_de_existe(Err("cofre indisponível nesta plataforma".into()))
 }
 
-pub(crate) fn chave_para_serve(dir: &str) -> Result<Option<String>, String> {
-    if !status_do_cofre(dir).saved {
+/// Resolve a chave guardada para o `serve` sobre as operações de cofre
+/// recebidas. O `keyEnv` fiel (`opencode-host.cjs:295`) grava
+/// `opencode/info` quando a chave salva existe e o cofre recusa a leitura;
+/// sem item salvo o cofre nem é lido.
+fn chave_para_serve_com(
+    dir: &str,
+    status: impl FnOnce(&str) -> CofreStatus,
+    ler: impl FnOnce(&str) -> Result<Option<String>, String>,
+) -> Result<Option<String>, String> {
+    if !status(dir).saved {
         return Ok(None);
     }
-    cofre_ler(dir).ok().flatten().map(Some)
-        .ok_or_else(|| "Não foi possível ler a chave OpenCode salva no cofre.".to_string())
+    match ler(dir) {
+        Ok(Some(chave)) => Ok(Some(chave)),
+        Ok(None) => Err("Não foi possível ler a chave OpenCode salva no cofre.".to_string()),
+        Err(_) => {
+            crate::desklog::anexar_entrada(
+                dir,
+                "opencode",
+                "info",
+                "chave guardada ilegível: o cofre recusou a leitura",
+            );
+            Err("Não foi possível ler a chave OpenCode salva no cofre.".to_string())
+        }
+    }
+}
+
+pub(crate) fn chave_para_serve(dir: &str) -> Result<Option<String>, String> {
+    chave_para_serve_com(dir, status_do_cofre, cofre_ler)
 }
 
 fn dir_da_casca(estado: &tauri::State<'_, crate::EstadoConfig>) -> String {
@@ -395,11 +418,36 @@ pub async fn casca_cofre_testar(
     testar_chave(dir, chave).await
 }
 
+/// A chave guardada para o teste sem chave digitada
+/// (`opencode-host.cjs:186`): quando há item salvo mas o cofre recusa a
+/// leitura, grava `opencode/info` antes de propagar o erro.
+fn testar_chave_guardada_com(
+    dir: &str,
+    status: impl FnOnce(&str) -> CofreStatus,
+    ler: impl FnOnce(&str) -> Result<Option<String>, String>,
+) -> Result<Option<String>, String> {
+    let estado = status(dir);
+    match ler(dir) {
+        Ok(chave) => Ok(chave),
+        Err(erro) => {
+            if estado.saved {
+                crate::desklog::anexar_entrada(
+                    dir,
+                    "opencode",
+                    "info",
+                    "chave guardada ilegível: o cofre recusou a leitura",
+                );
+            }
+            Err(erro)
+        }
+    }
+}
+
 async fn testar_chave(dir: String, chave: Option<String>) -> Result<CofreTeste, String> {
     let digitada = chave.map(|c| c.trim().to_string()).filter(|c| !c.is_empty());
     let resolvida = match digitada {
         Some(c) => c,
-        None => match no_cofre(move || cofre_ler(&dir)).await? {
+        None => match no_cofre(move || testar_chave_guardada_com(&dir, status_do_cofre, cofre_ler)).await? {
             Some(c) => c,
             None => return Ok(CofreTeste { outcome: "shape".into(), masked: mascara("") }),
         },
@@ -772,4 +820,114 @@ mod testes_cofre {
         assert!(chaveiro::apagar(&servico_teste).expect("apagar"));
         assert!(!chaveiro::existe(&servico_teste).expect("existe após apagar"));
     }
+
+    fn status_falso(saved: bool, readable: bool) -> CofreStatus {
+        CofreStatus {
+            saved,
+            readable,
+            masked: if saved { "••••".to_string() } else { String::new() },
+        }
+    }
+
+    fn completar_desk_log_do_teste() {
+        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
+            *tamanho = u64::MAX;
+        }
+    }
+
+    fn linhas_do_desk_log(dir: &Path) -> Vec<serde_json::Value> {
+        std::fs::read_to_string(dir.join("desk.log"))
+            .unwrap_or_default()
+            .lines()
+            .filter(|linha| !linha.trim().is_empty())
+            .map(|linha| serde_json::from_str(linha).expect("linha JSON do desk.log"))
+            .collect()
+    }
+
+    #[test]
+    fn chave_para_serve_grava_ilegivel_quando_cofre_recusa_leitura() {
+        let pasta = tempfile::tempdir().unwrap();
+        let dir = pasta.path().to_string_lossy().into_owned();
+        completar_desk_log_do_teste();
+        let resultado = chave_para_serve_com(
+            &dir,
+            |_| status_falso(true, true),
+            |_| Err("leitura recusada pelo fake".to_string()),
+        );
+        assert!(resultado.is_err(), "o serve não sobe com a chave salva ilegível");
+        let linhas = linhas_do_desk_log(pasta.path());
+        assert_eq!(linhas.len(), 1, "{linhas:?}");
+        assert_eq!(linhas[0]["area"], "opencode");
+        assert_eq!(linhas[0]["level"], "info");
+        assert_eq!(linhas[0]["msg"], "chave guardada ilegível: o cofre recusou a leitura");
+    }
+
+    #[test]
+    fn chave_para_serve_nao_grava_sem_chave_ou_com_leitura_boa() {
+        let pasta = tempfile::tempdir().unwrap();
+        let dir = pasta.path().to_string_lossy().into_owned();
+        completar_desk_log_do_teste();
+        let mut consultou = false;
+        let sem_chave = chave_para_serve_com(
+            &dir,
+            |_| status_falso(false, false),
+            |_| {
+                consultou = true;
+                Ok(None)
+            },
+        );
+        assert_eq!(sem_chave.unwrap(), None);
+        assert!(!consultou, "sem chave salva o cofre nem é lido");
+        let lida = chave_para_serve_com(
+            &dir,
+            |_| status_falso(true, true),
+            |_| Ok(Some("sk-sintetica-0123456789abcdef".to_string())),
+        );
+        assert_eq!(lida.unwrap().as_deref(), Some("sk-sintetica-0123456789abcdef"));
+        assert!(linhas_do_desk_log(pasta.path()).is_empty(), "leitura boa não gera linha");
+    }
+
+    #[test]
+    fn teste_de_chave_guardada_grava_ilegivel_quando_cofre_recusa_leitura() {
+        let pasta = tempfile::tempdir().unwrap();
+        let dir = pasta.path().to_string_lossy().into_owned();
+        completar_desk_log_do_teste();
+        let resultado = testar_chave_guardada_com(
+            &dir,
+            |_| status_falso(true, false),
+            |_| Err("leitura recusada pelo fake".to_string()),
+        );
+        assert_eq!(resultado.unwrap_err(), "leitura recusada pelo fake");
+        let linhas = linhas_do_desk_log(pasta.path());
+        assert_eq!(linhas.len(), 1, "{linhas:?}");
+        assert_eq!(linhas[0]["area"], "opencode");
+        assert_eq!(linhas[0]["level"], "info");
+        assert_eq!(linhas[0]["msg"], "chave guardada ilegível: o cofre recusou a leitura");
+    }
+
+    #[test]
+    fn teste_de_chave_guardada_nao_grava_sem_item_ou_quando_le() {
+        let pasta = tempfile::tempdir().unwrap();
+        let dir = pasta.path().to_string_lossy().into_owned();
+        completar_desk_log_do_teste();
+        let sem_item = testar_chave_guardada_com(
+            &dir,
+            |_| status_falso(false, false),
+            |_| Err("cofre indisponível no fake".to_string()),
+        );
+        assert_eq!(sem_item.unwrap_err(), "cofre indisponível no fake");
+        let vazio = testar_chave_guardada_com(
+            &dir,
+            |_| status_falso(true, false),
+            |_| Ok(None),
+        );
+        assert_eq!(vazio.unwrap(), None);
+        let lida = testar_chave_guardada_com(
+            &dir,
+            |_| status_falso(true, true),
+            |_| Ok(Some("sk-sintetica-0123456789abcdef".to_string())),
+        );
+        assert_eq!(lida.unwrap().as_deref(), Some("sk-sintetica-0123456789abcdef"));
+        assert!(linhas_do_desk_log(pasta.path()).is_empty(), "sem item salvo ou leitura boa não gera linha");
+    }
 }
diff --git a/summa-nativo/tauri/src-tauri/src/promocao_diario.rs b/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
index 2aace457..5dddf343 100644
--- a/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
+++ b/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
@@ -260,8 +260,19 @@ pub fn casca_livre_diarios_listar(dir_casca: String) -> Result<Value, String> {
     let mut diarios = Vec::new();
     for token in tokens {
         let dir = raiz.join(&token);
-        let journal = ler_journal(&dir, comando)?;
-        diarios.push(serde_json::json!({"token": token, "journal": journal}));
+        match ler_journal(&dir, comando) {
+            Ok(journal) => diarios.push(serde_json::json!({"token": token, "journal": journal})),
+            Err(erro) => {
+                /* free-promotion.cjs:311: diário inválido fica preservado e vai ao log fiel. */
+                crate::desklog::anexar_entrada(
+                    &dir_casca,
+                    "free",
+                    "info",
+                    &format!("diário {token} inválido; preservado"),
+                );
+                return Err(erro);
+            }
+        }
     }
     Ok(Value::Array(diarios))
 }
@@ -341,6 +352,48 @@ mod testes {
         std::fs::remove_dir_all(&casca).ok();
     }
 
+    #[test]
+    fn diario_invalido_preservado_grava_linha_fiel_e_recusa_lista() {
+        let casca = dir_temporario("invalido-log");
+        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
+            *tamanho = u64::MAX;
+        }
+        let token = "0123456789abcdef0123456789abcdef";
+        let dir_diario = casca.join(PASTA_DIARIO).join(token);
+        std::fs::create_dir_all(&dir_diario).unwrap();
+        let journal = dir_diario.join("journal.json");
+        std::fs::write(&journal, "{quebrado").unwrap();
+        let erro = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap_err();
+        assert!(erro.contains("inválido"), "{erro}");
+        let log = std::fs::read_to_string(casca.join("desk.log")).expect("desk.log do diário inválido");
+        let linha: Value = serde_json::from_str(log.lines().next().expect("linha do log")).unwrap();
+        assert_eq!(linha["area"], "free");
+        assert_eq!(linha["level"], "info");
+        assert_eq!(linha["msg"], format!("diário {token} inválido; preservado"));
+        assert!(journal.is_file(), "o diário inválido fica preservado");
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn listar_diario_valido_nao_grava_linha_de_invalido() {
+        let casca = dir_temporario("valido-sem-log");
+        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
+            *tamanho = u64::MAX;
+        }
+        let token = "abcdef0123456789abcdef0123456789";
+        let dir_diario = casca.join(PASTA_DIARIO).join(token);
+        std::fs::create_dir_all(&dir_diario).unwrap();
+        std::fs::write(
+            dir_diario.join("journal.json"),
+            serde_json::json!({"arquivos": [{"rotulo": "config", "caminho": "/sintetico/config.json"}]}).to_string(),
+        )
+        .unwrap();
+        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
+        assert_eq!(lista.as_array().unwrap().len(), 1);
+        assert!(!casca.join("desk.log").exists(), "diário válido não grava a linha de inválido");
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
     #[test]
     fn falha_no_rename_do_journal_preserva_destino_e_limpa_temporario() {
         let dir = dir_temporario("journal-falha");
diff --git a/summa-nativo/tauri/tests/casca-b11-d2d3.test.mjs b/summa-nativo/tauri/tests/casca-b11-d2d3.test.mjs
index 31d36bea..a146cd09 100644
--- a/summa-nativo/tauri/tests/casca-b11-d2d3.test.mjs
+++ b/summa-nativo/tauri/tests/casca-b11-d2d3.test.mjs
@@ -587,3 +587,57 @@ test('logs 1.5.3 boot: recuperação em committing concluída com sucesso não g
   assert.equal(await cena.materiais.recuperarPromocoes(), 1);
   assert.deepEqual(cena.disco.logs, []);
 });
+
+test('logs 1.5.3 boot: conclusão de diário recusada pelo store grava free/info (free-promotion.cjs:334)', async () => {
+  const token = 'f'.repeat(32);
+  const cena = montarD2D3({
+    sobrescreverDeps: {
+      commitPromocao: async () => { throw new Error('store recusou'); },
+    },
+  });
+  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
+  const plano = await cena.deps.prepararPromocao({
+    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token,
+    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
+  });
+  await cena.deps.abrirDiario({
+    token,
+    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
+    registro: {
+      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
+      plano, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
+    },
+  });
+  await cena.deps.marcarDiario(token, 'committing');
+  await assert.rejects(cena.materiais.recuperarPromocoes(), /store recusou/);
+  assert.deepEqual(cena.disco.logs, [
+    {area: 'free', level: 'info', msg: `conclusão do diário ${token} recusada pelo store: store recusou`},
+  ]);
+});
+
+test('logs 1.5.3 boot: falha na recuperação do diário grava free/info (free-promotion.cjs:348)', async () => {
+  const token = '1'.repeat(32);
+  const cena = montarD2D3({
+    sobrescreverDeps: {
+      lerDesk: () => { throw new Error('desk travado'); },
+    },
+  });
+  await cena.materiais.salvarMaterial({title: 'Aula', markdown: MD_AULA});
+  const plano = await cena.deps.prepararPromocao({
+    parentDir: '/pai-escolhido', nomePastaBase: 'Física Nova', token,
+    materiais: cena.sessoes.ativo().materials.map((m) => ({name: m.name, path: m.path, bytes: m.bytes, sha256: m.sha256})),
+  });
+  await cena.deps.abrirDiario({
+    token,
+    arquivos: [{rotulo: 'config', caminho: '/casca-d2d3/config.json'}, {rotulo: 'desk', caminho: '/casca-d2d3/estado.json'}],
+    registro: {
+      courseId: 'curso-novo-1', courseName: 'Física Nova', courseState: {},
+      plano, sessaoId: 's1', nativePath: 'tutor/ses_local_s1',
+    },
+  });
+  await cena.deps.marcarDiario(token, 'committing');
+  await assert.rejects(cena.materiais.recuperarPromocoes(), /desk travado/);
+  assert.deepEqual(cena.disco.logs, [
+    {area: 'free', level: 'info', msg: `recuperação do diário ${token} falhou: desk travado`},
+  ]);
+});
```
