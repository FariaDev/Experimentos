# Resultado — recuperacao-promocao-fiel (boot recupera promoções como a 1.5.3)

**Topo final:** run CI `50326997031` — https://github.com/FariaDev/Experimentos/actions/runs/50326997031 — `conclusion: success` em `68153306aac77c56f5e077098f3390a8fce9fdd0` (branch `t3/recuperacao-promocao-fiel`, workflow `summa-nativo-tauri-builds`).

Worktree `/Volumes/Hd 1tb/summa-slices/tutor-blocos`, branch
`t3/recuperacao-promocao-fiel`, base `9bccc82bbefba9ea29677adf6232b2e4ccbb55f7`
(`logs-153-lacunas-4`). Antes do código foi mesclado `8dc6cda4`
(matérias ocultas) no merge `c51929138d5b051c4df93e64e55fb6b3f6d0e943`;
`livre-materiais.mjs` ficou com os dois lados e `casca.html` foi gerado pelo
gerador oficial 2×. Sem rebase/force depois do merge; sem subagentes; sem
`npm install`; sem abrir app nem captura; sem dados reais; sem tocar
`casca-real/src`, allowlist, `MODULO.txt`, guarda, updater, CSP, critérios,
tolerâncias, prazos ou workflow; sem skip de teste; nenhuma gravação em
`estudo/tutor-sessoes.json` ou `activities.json`; `PARIDADE`/`ESTADO` não
alterados. A única linha de log nova em relação ao porte anterior é a da
1.5.3 (`diário <token> inválido; preservado`, agora logada no JS para manter
ordem e continuar a varredura); nenhuma linha fora da 1.5.3.

## Commits

- `c51929138d5b051c4df93e64e55fb6b3f6d0e943` — merge de `8dc6cda4`
  (matérias ocultas) em `t3/recuperacao-promocao-fiel`; `livre-materiais.mjs`
  com os dois lados; `casca.html` pelo gerador.
- `a5295498f5411b23ce177410fd92f88b9a0d7839` — recuperação fiel: diário
  inválido/erro seguem, recusa do store desfaz, plano já promovido não
  comita, rollback do store fiel, staging órfão e committing sem diário,
  reparo de nativePath, guardas do Rust (`desfazer`/`commit`/`restaurar`),
  testes JS/Rust e script de par `scripts/provar-recuperacao-promocao-153.mjs`.
- `68153306aac77c56f5e077098f3390a8fce9fdd0` — `casca.html` regenerado pelo
  gerador oficial 2× (`sha256-+S6+EETKlttSBAMQd5252zV0Str4Z0aarVeAN1J2Oe8=` →
  `sha256-MDVNUyucIoYXJFsPqmz1l775wqp/m4qsG+SWHhwh+QY=`; 2ª
  `gerar-shim-casca: shim inalterado`).
- Relatório: este arquivo (commit seguinte, com `[skip ci]`; não altera
  app/testes/casca).

## Tabela — 1.5.3 arquivo:linha | antes | agora

| 1.5.3 arquivo:linha | antes (porte) | agora |
|---|---|---|
| `desk/free-promotion.cjs:305-313` — diário inválido/ilegível: `:306-308` (`diário ${token} ilegível: ${causeText(error)}`), `:310-312` (`diário ${token} inválido; preservado`) e `continue` para o próximo | `casca_livre_diarios_listar` (`promocao_diario.rs:238-277`) logava a linha de inválido no Rust (`:267-271`) e devolvia `Err` no primeiro token inválido; `recuperarPromocoes` (`livre-materiais.mjs:711-790`) não pegava por token, então nenhum diário válido era recuperado | `ler_journal` valida `versao:1`, `token` do diretório, `fase` conhecida e `arquivos` não vazio; `casca_livre_diarios_listar` devolve `{token, journal}` ou `{token, invalido:true}` sem lançar, na ordem de token; `recuperarPromocoes` loga `diário <token> inválido; preservado` via `registrarLogFiel('free','info', ...)` e continua, preservando o diretório. `:307` segue inalcançável como na 1.5.3 real (`json-file.cjs:19-25` engole leitura/parse em `null` → `:311`). Testes: Rust `diario_invalido_fica_preservado_e_e_listado_como_invalido`, `listar_devolve_tokens_em_ordem_com_invalidos_marcados`; JS `recuperação: diário inválido é logado e preservado, e o próximo válido é recuperado na ordem`. |
| `desk/free-promotion.cjs:314-350` — `try` por diário e catch `:347-350` (`recuperação do diário ${token} falhou: ${causeText(error)}`, action `failed`, segue o laço) | `recuperarPromocoes` logava `:348` e fazia `throw erro` (`livre-materiais.mjs:774-780`), abortando os diários seguintes e subindo ao boot, que ainda gravava `recuperação de promoções falhou` | catch por diário loga `:348`, empurra `{token, sessionId, action:'failed', error: causeText(error)}` e continua; a exceção não sai mais de `recuperarPromocoes` (o catch externo do boot fica só para falha externa, ex.: `listarDiarios`). Ações não `completed` são logadas em JSON **depois** da varredura, na ordem dos tokens, como `free-promotion.cjs` + `free-boot-recovery.cjs:23`. Teste JS `recuperação: falha em um diário grava :348 e segue para o próximo, com ações na ordem da 1.5.3` e `logs 1.5.3 boot: falha na recuperação do diário ...`. |
| `desk/free-promotion.cjs:321-323` — plano do store já `promoted` e pasta presente não chama `commitPromotion` (`:323-324`) | `recuperarPromocoes` preferia `executado.plano` (status `prepared`) ao plano do registro e sempre chamava `commitPromocao`; também aplicava config/desk antes do store | lê o plano do store (`registro.promotion`), confere `plano.status === 'promoted' && existeCaminho(folderPath)` e pula o store; segue para `ensureConfigCourse`/`ensureDeskState` e remoção do diário, ação `completed`. `promover` passou a gravar o recibo no formato 1.5.3 (`stagingPath: ''`, `courseId/courseName`, `at`, sem `receipt` extra) e `activeCourseId/activeSession` do diário como a 1.5.3 (`free-promotion-host.cjs:133`). Teste JS `recuperação: plano já promoted com a pasta presente não comita de novo e conclui o diário`. |
| `desk/free-promotion.cjs:325-341` — `commitPromotion` no `try`; recusa loga `:334` e NÃO lança; `:337-340` chama `rollbackJournal`; `rollbackJournal:226-245` restaura backups, desfaz o store (`free-workspace-promotion.cjs:233-250`), loga `:239` (`rollback do diário ${token} incompleto (store): ${storeError.message}`) e mantém o diário, ou remove o diário e loga `:243` (`promoção ${token} desfeita (${freeSessionId})`) | recusa logava `:334` e lançava, deixando o diário aberto e config/desk aplicados; rollback do desfazer engolia erro do store (`desfazerPromocaoDisco(...).catch(() => {})`) e ainda limpava o registro/concluía o diário | `commitPromocaoStore` imita `commitPromotion` (prepared→committing com courseId/nome, colisão/estado, rename+conferência no Rust, recibo promoted). Recusa do store loga `:334` via `causaTexto` e cai no `rollbackJournal` fiel: restaura os arquivos do diário, chama `desfazerPromocaoStore` (pasta conferida/palco guardado, plano `null`), remove o diário e loga `promoção ... desfeita (...)`; ação `rolled-back`. Falha do store no rollback loga `:239`, mantém diário/plano e gera ação `rollback-failed`; falha na restauração aborta o rollback e vira `:348`/`failed`. `desfazerPromocao` do fluxo normal também igualou o `rollbackJournal`: restauração que falha aborta e sobe ao `rollback da promoção falhou`; falha do store é engolida sem log e mantém diário; conclusão que falha sobe. Testes JS `logs 1.5.3 boot: conclusão recusada pelo store ...`, `logs 1.5.3 promoção: rollbackJournal engole falha do store ...`, `... restauração que falha aborta ...`, `recuperação: rollback do store que falha loga incomplete ...`. |
| `desk/free-boot-recovery.cjs:20-43` (`:23` JSON de actions não `completed`, `:24` `sessions`, `:25-40` varredura de workspaces: `:26` caminho nativo ausente, `:29-31` staging órfão, `:33-40` promoção `committing` sem diário, `:42` falha externa) | `recuperarPromocoes` só percorria `listarDiarios`; não reparava `nativePath`, não removia staging órfão `prepared` sem diário e não tratava registro `committing` sem diário; `livreSessoes.garantirCaminho` não é chamado no boot e recusa promovida | depois dos diários: `configInicial` lido antes (como o `config` do boot), `pending` = sessões com diário válido restante em disco; varre `sessoes.listar()` (mesma ordem `updatedAt` desc/id): `:26` repara `nativePath` via `sessoes.atribuirCaminhoNativo` (aloca com engine `opencode`, grava e persiste) ou loga `caminho nativo da sessão Livre não gravado: <error.message>` e segue; `:29-31` `prepared` sem pending chama `desfazerPromocaoStore` (só palco guardado, nunca pasta) e loga `staging órfão removido:` / `preservado: <error.message>`; `:33-40` `committing` sem pending chama `recuperarPromocaoSemDiario` (reanima staging→pasta+confere, ou conflict preserva/loga `promoção em conflito preservada:`, ou cancelled/`courseId` fora de `config.courses` desfaz e loga `promoção sem diário desfeita:`, catch tenta desfazer ignorando e loga `recuperação <id>: <error.message>`). Sessão com diário aberto (`pending`) não tem o plano tocado; `nativePath` é reparado antes do `continue`, como na 1.5.3. Testes JS: `boot: sessão sem nativePath...`, `boot: staging órfão...`, `boot: promoção committing sem diário...`, `boot: sessão com diário aberto pendente...`, `boot: erro na recuperação de committing sem diário...`. |
| `desk/free-workspace-promotion.cjs:39-53,216-250` — `removeStagingGuarded` (só staging guardado), `verifyPromotedFolder` (pasta só `materials/` com nomes/sha256 exatos; nada é apagado na divergência), `rollbackPromotion` (`prepared` só remove staging; `promoted`/`committing` verifica e remove a pasta antes do staging) | Rust `casca_livre_promover_desfazer` (`promocao.rs:402-423`) apagava a pasta de destino também em `prepared` (se o conteúdo coincidisse), exigia staging não vazio mesmo em `promoted`, e validava conteúdo do staging com mensagens prefixadas; `casca_livre_promover_commit` (`:367-398`) validava o staging antes do rename e mensagens próprias | `desfazer` agora distingue `prepared` (só `removeStagingGuarded`) de `promoted`/`committing` (`verifyPromotedFolder` fiel com as mensagens exatas + remoção da pasta + staging guardado, aceitando `stagingPath` vazio em promoted); `commit` renomeia antes de verificar o conteúdo da pasta (ordem 1.5.3, preservando conteúdo estranho no destino sem apagar) e devolve as mensagens fiéis de colisão/ausência/verificação. `casca_livre_diario_restaurar` cria a pasta pai como o `restoreFile` fiel, devolve a mensagem `backup ausente de <arquivo>: esperado arquivo em <backup>` e remove arquivo/link criado. `promover` abre o diário na ordem fiel dos arquivos (`desk`, `config`, descritor). Testes Rust novos em `promocao.rs` (5) e `promocao_diario.rs` (2 novos + 2 atualizados). |

## Vermelho / verde

### Vermelho antes (código sem a correção, com os testes novos/atualizados)

1. JS `node --test tests/casca-b11-d2d3.test.mjs`:
   `ℹ tests 32 / ℹ pass 20 / ℹ fail 12` — falharam:
   - ✖ logs 1.5.3 promoção: rollbackJournal engole falha do store sem logar e preserva o diário (free-promotion.cjs:236-244) (0.589166ms)
   - ✖ logs 1.5.3 promoção: restauração que falha aborta o rollback sem apagar disco nem diário (free-promotion-host.cjs:149-152) (0.268ms)
   - ✖ logs 1.5.3 boot: conclusão recusada pelo store loga :334, desfaz o diário e loga rolled-back (free-promotion.cjs:333-341) (0.266333ms)
   - ✖ logs 1.5.3 boot: falha na recuperação do diário grava :348, segue e loga a ação failed (free-promotion.cjs:347-350) (0.151208ms)
   - ✖ recuperação: diário inválido é logado e preservado, e o próximo válido é recuperado na ordem (free-promotion.cjs:305-313) (0.153458ms)
   - ✖ recuperação: falha em um diário grava :348 e segue para o próximo, com ações na ordem da 1.5.3 (free-promotion.cjs:347-350) (0.417125ms)
   - ✖ recuperação: plano já promoted com a pasta presente não comita de novo e conclui o diário (free-promotion.cjs:321-323) (0.181333ms)
   - ✖ recuperação: rollback do store que falha loga incomplete, mantém o diário e a ação rollback-failed (free-promotion.cjs:239-244) (0.149875ms)
   - ✖ boot: sessão sem nativePath ganha caminho nativo; falha grava free/info e segue (free-boot-recovery.cjs:26) (0.134791ms)
   - ✖ boot: staging órfão em prepared é removido; falha preserva e loga (free-boot-recovery.cjs:29-31) (0.096667ms)
   - ✖ boot: promoção committing sem diário é recuperada; sem matéria conhecida desfaz; conflito preserva (free-boot-recovery.cjs:33-39) (0.114333ms)
   - ✖ boot: sessão com diário aberto pendente não é tocada pela varredura de workspaces (free-boot-recovery.cjs:28) (0.092458ms)
   (saída completa em `/tmp/red-js-rec-promo.txt`; além das 12, o teste de
   `recuperação s1: registro travado` foi acrescentado depois do vermelho e
   passa no verde de 33 testes.)
2. Rust `cargo test --lib --offline promocao::testes` (via
   `../../comum/pesado.sh` com `CARGO_TARGET_DIR="/Volumes/Hd 1tb/summa-slices/orq5/target-agentes"`):
```text
test promocao::testes::commit_recusa_palco_e_pasta_coexistentes_com_mensagem_fiel ... FAILED
test promocao::testes::commit_move_palco_com_conteudo_estranho_e_recusa_pela_pasta ... FAILED
test promocao::testes::desfazer_promovida_com_staging_vazio_remove_pasta_valida ... FAILED
test promocao::testes::desfazer_committing_preserva_pasta_com_conteudo_estranho ... FAILED
test promocao::testes::desfazer_preparada_remove_so_o_palco_e_preserva_a_pasta ... FAILED
test promocao::testes::prepara_recusa_hash_divergente_e_limpa_o_palco ... ok
test promocao::testes::prepara_confere_commit_e_desfaz ... ok
test promocao::testes::pasta_nova_usa_o_proximo_candidato_e_copia_numera ... ok
test promocao::testes::copia_material_tenta_ate_o_teto_fiel_de_500 ... ok
failures:
failures:
    promocao::testes::commit_move_palco_com_conteudo_estranho_e_recusa_pela_pasta
    promocao::testes::commit_recusa_palco_e_pasta_coexistentes_com_mensagem_fiel
    promocao::testes::desfazer_committing_preserva_pasta_com_conteudo_estranho
    promocao::testes::desfazer_preparada_remove_so_o_palco_e_preserva_a_pasta
    promocao::testes::desfazer_promovida_com_staging_vazio_remove_pasta_valida
test result: FAILED. 4 passed; 5 failed; 0 ignored; 0 measured; 452 filtered out; finished in 0.08s
```
3. Rust `cargo test --lib --offline promocao_diario::testes`:
```text
test promocao_diario::testes::diario_recusa_token_invalido_e_fase_desconhecida ... ok
test promocao_diario::testes::diario_invalido_fica_preservado_e_e_listado_como_invalido ... FAILED
test promocao_diario::testes::listar_devolve_tokens_em_ordem_com_invalidos_marcados ... FAILED
test promocao_diario::testes::listar_diario_valido_nao_marca_invalido_e_nao_loga ... ok
test promocao_diario::testes::falha_no_rename_do_journal_preserva_destino_e_limpa_temporario ... ok
test promocao_diario::testes::diario_abre_marca_restaura_e_conclui ... ok
failures:
failures:
    promocao_diario::testes::diario_invalido_fica_preservado_e_e_listado_como_invalido
    promocao_diario::testes::listar_devolve_tokens_em_ordem_com_invalidos_marcados
test result: FAILED. 4 passed; 2 failed; 0 ignored; 0 measured; 455 filtered out; finished in 0.03s
```
   (exemplos das asserções vermelhas: `desfazer_preparada_remove_so_o_palco_e_preserva_a_pasta`
   quebrou em `rollback de prepared não apaga a pasta de destino`;
   `commit_recusa_palco_e_pasta_coexistentes_com_mensagem_fiel` recebeu a
   mensagem antiga prefixada em vez de `staging e pasta de destino existem ao
   mesmo tempo; resolva antes de confirmar`;
   `diario_invalido_fica_preservado_e_e_listado_como_invalido` recebeu
   `Err("... é inválido ...")` em vez de `Ok([{token, invalido:true}])`.)

### Verde depois

- `node --test tests/casca-b11-d2d3.test.mjs`: `ℹ tests 33 / ℹ pass 33 / ℹ fail 0`.
- `npm test`: `ℹ tests 1821 / ℹ pass 1818 / ℹ fail 0 / ℹ skipped 3 / ℹ todo 0`
  (`duration_ms 97887.730584`).
- `cargo test --lib --offline`: `test result: ok. 460 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.72s`.

## Par com a 1.5.3 real

`scripts/provar-recuperacao-promocao-153.mjs` extrai a referência só-leitura
(`git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C <tmp>`), roda o
`recoverFreePromotions` real da 1.5.3 e a orquestração do porte
(`criarSessoesLivres` + `criarMateriaisLivres` + `recuperarPromocoes`) sobre
pastas temporárias sintéticas, com deps de fs que emulam os comandos Rust
(journal do porte, `restaurar`, `desfazer`, `commit`, `stat`, config/desk).
Comparei árvore visível (destino/palco + conteúdo), config/desk (JSON e
bytes), registros (promoção), diários restantes e linhas de log. Resultado:
**9 cenários, 0 diferença semântica, 1 observação de formato** (o
`gravarConfigJson` do porte grava o mesmo JSON sem o `\n` final que o
`ensureConfigCourse` da 1.5.3 escreve; o `desk` normalizado ficou byte a byte
igual depois de normalizar o prefixo temporário). Saída completa:

```text

=== inválido + válido ===
árvore destino 1.5.3: (vazia)
árvore destino porte: (vazia)
diários restantes 1.5.3: [{"token":"00000000000000000000000000000000","fase":"invalido"}]
diários restantes porte: [{"token":"00000000000000000000000000000000","fase":"invalido"}]
logs 1.5.3:
  diário 00000000000000000000000000000000 inválido; preservado
  promoção bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb desfeita (s1)
  {"token":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","sessionId":"s1","action":"rolled-back"}
logs porte:
  diário 00000000000000000000000000000000 inválido; preservado
  promoção bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb desfeita (s1)
  {"token":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","sessionId":"s1","action":"rolled-back"}
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== falha no meio ===
árvore destino 1.5.3: .mesa-free-staging-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/materials/Aula.pdf (40B bde5451f9aa4)
árvore destino porte: .mesa-free-staging-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/materials/Aula.pdf (40B bde5451f9aa4)
diários restantes 1.5.3: [{"token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","fase":"applying"}]
diários restantes porte: [{"token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","fase":"applying"}]
logs 1.5.3:
  recuperação do diário aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa falhou: backup ausente de config.json: esperado arquivo em config
  promoção bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb desfeita (s2)
  {"token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sessionId":"s1","action":"failed","error":"backup ausente de config.json: esperado arquivo em config"}
  {"token":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","sessionId":"s2","action":"rolled-back"}
logs porte:
  recuperação do diário aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa falhou: backup ausente de config.json: esperado arquivo em config
  promoção bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb desfeita (s2)
  {"token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sessionId":"s1","action":"failed","error":"backup ausente de config.json: esperado arquivo em config"}
  {"token":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","sessionId":"s2","action":"rolled-back"}
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== recusa do store ===
árvore destino 1.5.3: (vazia)
árvore destino porte: (vazia)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
  conclusão do diário ffffffffffffffffffffffffffffffff recusada pelo store: store recusou
  promoção ffffffffffffffffffffffffffffffff desfeita (s1)
  {"token":"ffffffffffffffffffffffffffffffff","sessionId":"s1","action":"rolled-back"}
logs porte:
  conclusão do diário ffffffffffffffffffffffffffffffff recusada pelo store: store recusou
  promoção ffffffffffffffffffffffffffffffff desfeita (s1)
  {"token":"ffffffffffffffffffffffffffffffff","sessionId":"s1","action":"rolled-back"}
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== já promovido ===
árvore destino 1.5.3: Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
árvore destino porte: Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
logs porte:
observações de formato: config: mesmos dados JSON, bytes diferem (formatação de escrita do porte)
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== órfão (staging prepared) ===
árvore destino 1.5.3: (vazia)
árvore destino porte: (vazia)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
  staging órfão removido: s1
logs porte:
  staging órfão removido: s1
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== órfão preservado (staging estranho) ===
árvore destino 1.5.3: .mesa-free-staging-dddddddddddddddddddddddddddddddd (36B f7ae36ab8ef4)
árvore destino porte: .mesa-free-staging-dddddddddddddddddddddddddddddddd (36B f7ae36ab8ef4)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
  staging órfão preservado: staging não é pasta; nada foi apagado
logs porte:
  staging órfão preservado: staging não é pasta; nada foi apagado
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== committing sem diário (recupera) ===
árvore destino 1.5.3: Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
árvore destino porte: Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
logs porte:
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== committing sem diário (matéria desconhecida desfaz) ===
árvore destino 1.5.3: (vazia)
árvore destino porte: (vazia)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
  promoção sem diário desfeita: s1
logs porte:
  promoção sem diário desfeita: s1
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

=== committing sem diário (conflito preserva) ===
árvore destino 1.5.3: .mesa-free-staging-eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/materials/Aula.pdf (40B bde5451f9aa4) | Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
árvore destino porte: .mesa-free-staging-eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/materials/Aula.pdf (40B bde5451f9aa4) | Fisica-Nova/materials/Aula.pdf (40B bde5451f9aa4)
diários restantes 1.5.3: []
diários restantes porte: []
logs 1.5.3:
  promoção em conflito preservada: s1
logs porte:
  promoção em conflito preservada: s1
IGUAL (árvore, conteúdo JSON, registros, diários e logs)

Resumo do par: 9 cenário(s), 0 diferença(s) semântica(s), 1 observação(ões) de formato.
```

## Gates

- `node scripts/gerar-shim-casca.mjs` 2×: 1ª
  `CSP sha256-+S6+EETKlttSBAMQd5252zV0Str4Z0aarVeAN1J2Oe8=` →
  `sha256-MDVNUyucIoYXJFsPqmz1l775wqp/m4qsG+SWHhwh+QY=` (3 ocorrências); 2ª
  `gerar-shim-casca: shim inalterado (sha256-MDVNUyucIoYXJFsPqmz1l775wqp/m4qsG+SWHhwh+QY=)`.
- `npm run check`: `check: sintaxe ok em 585 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm test`: exit 0 — `tests 1821 / pass 1818 / fail 0 / skipped 3`.
- `npm run verify:fidelidade`: exit 0 — `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: exit 0 — `PASS test lateral-entrega ... 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0 (sem saída).
- `cargo test --lib --offline`: exit 0 — `460 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.72s` (via `../../comum/pesado.sh`, `CARGO_TARGET_DIR="/Volumes/Hd 1tb/summa-slices/orq5/target-agentes"`, após o `until` das regras comuns).
- Sem `npm install`; `casca-real/src` intocado; sem mudança em allowlist,
  `MODULO.txt`, guarda, CSP, updater, critérios, tolerâncias, prazos ou
  workflow; sem skip; sem gravação em `estudo/tutor-sessoes.json` ou
  `activities.json`; `PARIDADE`/`ESTADO` intocados.

## CI

Push normal em `t3/recuperacao-promocao-fiel`; run `50326997031`
(https://github.com/FariaDev/Experimentos/actions/runs/50326997031), workflow
`summa-nativo-tauri-builds`, commit
`68153306aac77c56f5e077098f3390a8fce9fdd0`, `conclusion: success`; observado
com `gh run watch 50326997031 --exit-status --interval 60` (uma espera, sem
laço de sonda; todos os jobs aplicáveis verdes, inclusive `Testes npm (suíte
Node nos três sistemas)`, `Testes tear de modelo`, `cargo test completo (Rust,
perfil release)` e `instaladores (macos)`). O relatório entra no commit
seguinte com `[skip ci]` (não altera app/testes/casca).

## Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/livre-materiais.mjs b/summa-nativo/tauri/casca-real/livre-materiais.mjs
index 9a896f01..b5823241 100644
--- a/summa-nativo/tauri/casca-real/livre-materiais.mjs
+++ b/summa-nativo/tauri/casca-real/livre-materiais.mjs
@@ -507,39 +507,209 @@ function criarMateriaisLivres(sessoes, deps) {
     };
   }
 
+  /** O caminho existe no disco (o `lstatSync(..., {throwIfNoEntry:false})` do fiel). */
+  async function existeCaminho(caminho) {
+    if (typeof caminho !== 'string' || !caminho || typeof deps.existeCaminho !== 'function') return false;
+    try { return Boolean(await deps.existeCaminho(caminho)); } catch { return false; }
+  }
+
+  /** Sessão do diário: `freeSessionId` fiel; no diário do porte mora em `registro.sessaoId`. */
+  function sessaoDoDiario(journal, executado) {
+    if (executado && typeof executado.sessaoId === 'string' && executado.sessaoId) return executado.sessaoId;
+    if (journal && journal.registro && typeof journal.registro === 'object') {
+      const id = journal.registro.sessaoId;
+      if (typeof id === 'string' && id) return id;
+    }
+    if (journal && typeof journal.freeSessionId === 'string' && journal.freeSessionId) return journal.freeSessionId;
+    if (journal && typeof journal.sessaoId === 'string' && journal.sessaoId) return journal.sessaoId;
+    return '';
+  }
+
+  /** Campo textual do diário: topo (formato 1.5.3) ou `registro` (formato do porte). */
+  function campoDiario(journal, executado, campo) {
+    if (journal && typeof journal === 'object' && typeof journal[campo] === 'string' && journal[campo]) return journal[campo];
+    if (executado && typeof executado === 'object' && typeof executado[campo] === 'string' && executado[campo]) return executado[campo];
+    return '';
+  }
+
+  /** `caminho da pasta de destino` do diário (topo ou `registro.plano.folderPath`). */
+  function pastaDoDiario(journal, executado, plano) {
+    const direto = campoDiario(journal, executado, 'folderPath');
+    if (direto) return direto;
+    if (executado && executado.plano && typeof executado.plano.folderPath === 'string' && executado.plano.folderPath) return executado.plano.folderPath;
+    if (plano && typeof plano.folderPath === 'string' && plano.folderPath) return plano.folderPath;
+    return '';
+  }
+
+  /** O `mustLoad` do store: sem sessão válida a operação do diário falha como na 1.5.3. */
+  function exigirRegistro(sessaoId) {
+    if (typeof sessaoId !== 'string' || !sessaoId) throw new ErroLivre('BAD_ID', 'id de sessão livre inválido');
+    const registro = sessoes.buscar(sessaoId);
+    if (!registro) throw new ErroLivre('NOT_FOUND', 'workspace livre não encontrado');
+    return registro;
+  }
+
   /**
-   * O rollback fiel da promoção: restaura os backups do diário, desfaz a
-   * pasta/palco conferidos, limpa o plano do registro e só então conclui
-   * o diário; falha em qualquer passo fica para a recuperação no boot.
-   * @param {{token: string, plano: any, sessaoId: string, registrarFalhaRollback?: (erro: unknown) => void}} alvo
-   * @returns {Promise<void>}
+   * O `rollbackPromotion` do store fiel (`free-workspace-promotion.cjs:233-250`)
+   * sobre o plano atual do registro: o disco é desfeito com as guardas do Rust
+   * e só então o registro perde a promoção. Sem plano, nada a desfazer.
+   * @param {string} sessaoId @returns {Promise<{rolledBack: boolean, reason?: string}>}
    */
-  async function desfazerPromocao(alvo) {
-    const registrarFalhaRollback = typeof alvo.registrarFalhaRollback === 'function'
-      ? alvo.registrarFalhaRollback
-      : criarRegistradorFalhaRollback();
-    try { await deps.restaurarDiario(alvo.token); }
-    catch (erro) {
-      /* free-promotion-host.cjs:150: o rollback do diário que falha vai ao log fiel. */
-      registrarFalhaRollback(erro);
-    }
-    try { await deps.desfazerPromocaoDisco(alvo.plano); }
-    catch (erro) {
-      /* free-promotion-host.cjs:151: o rollback do store que falha vai ao log fiel. */
-      registrarFalhaRollback(erro);
-    }
-    let limpou = false;
-    try {
-      const atual = sessoes.buscar(alvo.sessaoId);
-      if (atual) {
+  async function desfazerPromocaoStore(sessaoId) {
+    const registro = exigirRegistro(sessaoId);
+    const plano = registro.promotion;
+    if (!plano) return {rolledBack: false, reason: 'nothing-to-undo'};
+    await deps.desfazerPromocaoDisco(plano);
+    const atual = sessoes.buscar(sessaoId) || registro;
+    sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
+    await sessoes.persistir();
+    return {rolledBack: true};
+  }
+
+  /**
+   * O `commitPromotion` do store fiel (`free-workspace-promotion.cjs:145-215`)
+   * sobre a loja de sessões do porte: transição prepared→committing com
+   * courseId/nome, rename+conferência no Rust e recibo promoted sem staging.
+   * @param {string} sessaoId
+   * @param {{token?: string, courseId?: string, courseName?: string}} dados
+   * @returns {Promise<Record<string, any>>}
+   */
+  async function commitPromocaoStore(sessaoId, dados = {}) {
+    const registro = exigirRegistro(sessaoId);
+    let plano = registro.promotion;
+    if (!plano || (plano.status !== 'prepared' && plano.status !== 'committing')) {
+      throw new ErroLivre('NOT_PREPARED', 'nenhuma promoção preparada para confirmar');
+    }
+    if (dados.token && dados.token !== plano.token) {
+      throw new ErroLivre('BAD_TOKEN', 'promoção preparada é de outra operação');
+    }
+    const cursoId = typeof dados.courseId === 'string' && dados.courseId ? dados.courseId : (typeof plano.courseId === 'string' ? plano.courseId : '');
+    const nomeCurso = typeof dados.courseName === 'string' && dados.courseName.trim()
+      ? dados.courseName.trim()
+      : (typeof plano.courseName === 'string' ? plano.courseName : '');
+    const pastaExiste = plano.folderPath ? await existeCaminho(plano.folderPath) : false;
+    if (plano.status === 'prepared') {
+      if (pastaExiste) {
+        try { await deps.desfazerPromocaoDisco({...plano, status: 'prepared'}); } catch { /* 1.5.3: removeStagingGuarded silencioso */ }
+        const atual = sessoes.buscar(sessaoId) || registro;
         sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
         await sessoes.persistir();
+        throw new ErroLivre('COLLISION', 'a pasta de destino apareceu durante a operação; nada foi sobrescrito');
+      }
+      const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
+      if (!palcoExiste) throw new ErroLivre('NOT_PREPARED', 'staging da promoção sumiu; desfaça e prepare de novo');
+      const aoCommitting = {
+        ...plano,
+        status: 'committing',
+        courseId: cursoId || plano.courseId || '',
+        courseName: nomeCurso || plano.courseName || '',
+        at: deps.agoraIso(),
+      };
+      sessoes.gravarRegistro(registro, {promotion: aoCommitting}, registro.rev);
+      await sessoes.persistir();
+      plano = aoCommitting;
+    } else {
+      const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
+      if (palcoExiste && pastaExiste) {
+        throw new ErroLivre('CONFLICT', 'staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar');
       }
-      limpou = true;
-    } catch { /* journal fica para a recuperação */ }
-    if (limpou) {
-      try { await deps.concluirDiario(alvo.token); } catch { /* idem */ }
+      if (!palcoExiste && !pastaExiste) {
+        sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
+        await sessoes.persistir();
+        throw new ErroLivre('NOT_PREPARED', 'transação de promoção sem staging nem destino; desfaça e prepare de novo');
+      }
+    }
+    const paraCommit = sessoes.buscar(sessaoId) || registro;
+    const planoCommit = paraCommit.promotion || plano;
+    await deps.commitPromocao(planoCommit);
+    const base = sessoes.buscar(sessaoId) || paraCommit;
+    const anterior = base.promotion || planoCommit;
+    const receipt = {
+      ...anterior,
+      status: 'promoted',
+      stagingPath: '',
+      courseId: cursoId || anterior.courseId || '',
+      courseName: nomeCurso || anterior.courseName || '',
+      at: deps.agoraIso(),
+    };
+    delete receipt.receipt;
+    sessoes.gravarRegistro(base, {promotion: receipt}, base.rev);
+    await sessoes.persistir();
+    return receipt;
+  }
+
+  /**
+   * O `recoverPromotion` do store fiel (`free-workspace-promotion.cjs:259-296`)
+   * para sessão sem diário: staging vira pasta e é conferido; conflito não
+   * apaga nada; sem staging nem pasta cancela limpando a promoção.
+   * @param {Record<string, any>} plano
+   * @returns {Promise<{state: string, promotion?: any, reason?: string}>}
+   */
+  async function recuperarPromocaoSemDiario(plano) {
+    const pastaExiste = plano.folderPath ? await existeCaminho(plano.folderPath) : false;
+    const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
+    if (plano.status === 'promoted') return {state: 'promoted', promotion: plano};
+    if (plano.status === 'prepared') {
+      if (pastaExiste) return {state: 'conflict', promotion: plano, reason: 'destino-existe-sem-journal'};
+      if (palcoExiste) return {state: 'prepared', promotion: plano};
+      return {state: 'cancelled', promotion: plano};
+    }
+    if (palcoExiste && pastaExiste) return {state: 'conflict', promotion: plano, reason: 'staging-e-destino'};
+    if (!palcoExiste && !pastaExiste) return {state: 'cancelled', promotion: plano};
+    try {
+      await deps.commitPromocao(plano);
+    } catch (erro) {
+      return {state: 'conflict', promotion: plano, reason: mensagemDeErro(erro)};
+    }
+    return {state: 'committed', completed: true, promotion: plano};
+  }
+
+  /**
+   * O `rollbackJournal` fiel (`free-promotion.cjs:226-245`): restaura os
+   * arquivos do diário, chama o rollback do store e só então remove o diário
+   * e loga `promoção ... desfeita`. Falha no store retorna `{ok:false}` sem
+   * remover o diário (a linha `incompleto (store)` é gravada aqui).
+   * @param {string} token @param {any} journal @param {any} executado
+   * @returns {Promise<{ok: boolean, error?: string}>}
+   */
+  async function rollbackJournalDiario(token, journal, executado) {
+    const sessaoId = sessaoDoDiario(journal, executado);
+    await deps.restaurarDiario(token);
+    let storeError = null;
+    try {
+      await desfazerPromocaoStore(sessaoId);
+    } catch (erro) {
+      storeError = erro;
+    }
+    if (storeError) {
+      const texto = mensagemDeErro(storeError);
+      registrarLogFiel('free', 'info', `rollback do diário ${token} incompleto (store): ${texto}`);
+      return {ok: false, error: texto};
     }
+    await deps.concluirDiario(token);
+    registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoId})`);
+    return {ok: true};
+  }
+
+  /**
+   * O rollback da promoção durante o fluxo normal (o `txn.rollback` do host
+   * fiel): restaurar que falha propaga para o log `rollback da promoção
+   * falhou`; erro do store é engolido como no `rollbackJournal` sem `log`
+   * (o diário fica para o boot) e a conclusão que falha também propaga.
+   * @param {{token: string, plano?: any, sessaoId: string, registrarFalhaRollback?: (erro: unknown) => void}} alvo
+   * @returns {Promise<{ok: boolean, error?: string}>}
+   */
+  async function desfazerPromocao(alvo) {
+    await deps.restaurarDiario(alvo.token);
+    let storeError = null;
+    try {
+      await desfazerPromocaoStore(alvo.sessaoId);
+    } catch (erro) {
+      storeError = erro;
+    }
+    if (storeError) return {ok: false, error: mensagemDeErro(storeError)};
+    await deps.concluirDiario(alvo.token);
+    return {ok: true};
   }
 
   /**
@@ -599,12 +769,13 @@ function criarMateriaisLivres(sessoes, deps) {
         sessaoId: registro.id, nativePath: registro.nativePath || '',
         configFile: caminhos.config, deskFile: caminhos.desk,
         descriptorFile: caminhos.descritor || '',
-        activeCourseId: desk0.activeCourseId || desk0.courseId || ID_LIVRE,
-        activeSession: desk0.activeSession || '',
+        activeCourseId: cursoId,
+        activeSession: registro.nativePath || '',
       };
+      /* Ordem fiel do host (`free-promotion-host.cjs:126-128`): desk, config, descritor. */
       const arquivos = [
-        {rotulo: 'config', caminho: caminhos.config},
         {rotulo: 'desk', caminho: caminhos.desk},
+        {rotulo: 'config', caminho: caminhos.config},
       ];
       if (caminhos.descritor) arquivos.push({rotulo: 'descritor', caminho: caminhos.descritor});
       await deps.abrirDiario({token, arquivos, registro: registroDiario});
@@ -619,13 +790,15 @@ function criarMateriaisLivres(sessoes, deps) {
         });
         await deps.marcarDiario(token, 'committing');
         const marcando = sessoes.buscar(registro.id) || fresco;
-        sessoes.gravarRegistro(marcando, {promotion: {...plano, status: 'committing'}}, marcando.rev);
+        const aoCommitting = {
+          ...plano, status: 'committing', courseId: cursoId, courseName: nome, at: deps.agoraIso(),
+        };
+        sessoes.gravarRegistro(marcando, {promotion: aoCommitting}, marcando.rev);
         await sessoes.persistir();
-        await deps.commitPromocao(plano);
-        const recibo = {courseId: cursoId, courseName: nome, createdAt: deps.agoraIso()};
+        await deps.commitPromocao(aoCommitting);
         const concluindo = sessoes.buscar(registro.id) || marcando;
         sessoes.gravarRegistro(concluindo, {
-          promotion: {...plano, status: 'promoted', courseId: cursoId, courseName: nome, receipt: recibo},
+          promotion: {...aoCommitting, status: 'promoted', stagingPath: '', at: deps.agoraIso()},
         }, concluindo.rev);
         await sessoes.persistir();
         comprometida = true;
@@ -703,88 +876,245 @@ function criarMateriaisLivres(sessoes, deps) {
   }
 
   /**
-   * A recuperação pós-crash dos diários abertos (o `recover` fiel):
-   * `prepared`/`applying` restauram os arquivos e desfazem a pasta;
-   * `committing`/`committed` concluem config, desk e pasta e adotam.
+   * Garante a matéria na config (o `ensureConfigCourse` fiel,
+   * `free-promotion.cjs:249-260`): só anexa o `courseEntry` quando o id ainda
+   * não está lá; qualquer outro campo do arquivo fica como está.
+   * @param {any} journal @param {any} executado @param {any} plano
+   * @returns {Promise<boolean>}
+   */
+  async function garantirConfigDoDiario(journal, executado, plano) {
+    const caminhos = typeof deps.caminhosDiario === 'function' ? deps.caminhosDiario() : null;
+    const configFile = campoDiario(journal, executado, 'configFile') || (caminhos && caminhos.config) || '';
+    if (!configFile) return false;
+    const cursoId = campoDiario(journal, executado, 'courseId') || (plano && plano.courseId) || '';
+    if (!cursoId) return false;
+    let entry = journal && journal.courseEntry && typeof journal.courseEntry === 'object' && !Array.isArray(journal.courseEntry)
+      ? journal.courseEntry
+      : null;
+    if (!entry && executado && executado.courseEntry && typeof executado.courseEntry === 'object' && !Array.isArray(executado.courseEntry)) {
+      entry = executado.courseEntry;
+    }
+    if (!entry) {
+      const nomeCurso = campoDiario(journal, executado, 'courseName')
+        || (plano && (plano.courseName || plano.folderName)) || 'Matéria';
+      const caminho = pastaDoDiario(journal, executado, plano);
+      entry = {id: cursoId, name: nomeCurso, path: caminho};
+    }
+    const raw = await deps.lerConfigJson();
+    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
+    const lista = Array.isArray(raw.courses) ? raw.courses : [];
+    if (lista.some((curso) => curso && typeof curso === 'object' && !Array.isArray(curso) && curso.id === cursoId)) return false;
+    await deps.gravarConfigJson({...raw, courses: [...lista, entry]});
+    return true;
+  }
+
+  /**
+   * Garante o estado da matéria no desk (o `ensureDeskState` fiel,
+   * `free-promotion.cjs:273-295`): `courseStates[courseId]` se ausente e a
+   * matéria/sessão promovidas como ativas; só grava se algo mudou.
+   * @param {any} journal @param {any} executado @param {any} plano
+   * @returns {Promise<boolean>}
+   */
+  async function garantirDeskDoDiario(journal, executado, plano) {
+    const caminhos = typeof deps.caminhosDiario === 'function' ? deps.caminhosDiario() : null;
+    const deskFile = campoDiario(journal, executado, 'deskFile') || (caminhos && caminhos.desk) || '';
+    if (!deskFile) return false;
+    const courseState = journal && journal.courseState && typeof journal.courseState === 'object' && !Array.isArray(journal.courseState)
+      ? journal.courseState
+      : (executado && executado.courseState && typeof executado.courseState === 'object' && !Array.isArray(executado.courseState) ? executado.courseState : null);
+    if (!courseState) return false;
+    const cursoId = campoDiario(journal, executado, 'courseId') || (plano && plano.courseId) || '';
+    if (!cursoId) return false;
+    const raw = await deps.lerDesk();
+    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
+    const estados = raw.courseStates && typeof raw.courseStates === 'object' && !Array.isArray(raw.courseStates) ? raw.courseStates : {};
+    let mudou = false;
+    const atualEstado = estados[cursoId];
+    if (!atualEstado || typeof atualEstado !== 'object' || Array.isArray(atualEstado)) {
+      raw.courseStates = {...estados, [cursoId]: courseState};
+      mudou = true;
+    }
+    const ativoCurso = campoDiario(journal, executado, 'activeCourseId') || cursoId;
+    if (ativoCurso && raw.courseId !== ativoCurso) {
+      raw.courseId = ativoCurso;
+      mudou = true;
+    }
+    if (ativoCurso && Object.prototype.hasOwnProperty.call(raw, 'activeCourseId') && raw.activeCourseId !== ativoCurso) {
+      raw.activeCourseId = ativoCurso;
+      mudou = true;
+    }
+    const ativaSessao = campoDiario(journal, executado, 'activeSession') || campoDiario(journal, executado, 'nativePath');
+    if (ativaSessao && raw.session !== ativaSessao) {
+      raw.session = ativaSessao;
+      mudou = true;
+    }
+    if (ativaSessao && Object.prototype.hasOwnProperty.call(raw, 'activeSession') && raw.activeSession !== ativaSessao) {
+      raw.activeSession = ativaSessao;
+      mudou = true;
+    }
+    if (mudou) await deps.gravarDesk(raw);
+    return mudou;
+  }
+
+  /**
+   * A varredura de boot fiel (`free-promotion.cjs:300-353` + a parte de
+   * diários de `free-boot-recovery.cjs:20-43`): cada diário é tratado isolado
+   * (inválido/erro loga e segue), as ações não `completed` são logadas em
+   * JSON depois da varredura, e então cada workspace sem diário pendente
+   * ganha caminho nativo, staging órfão removido ou promoção sem diário
+   * concluída/desfeita/conflito. Só falha externa sobe ao chamador.
    * @returns {Promise<number>}
    */
   async function recuperarPromocoes() {
+    let recuperados = 0;
+    const configInicial = await deps.lerConfigJson();
     const bruto = await deps.listarDiarios();
     const diarios = Array.isArray(bruto) ? bruto : [];
-    let recuperados = 0;
+    /** @type {Array<{token: string, sessionId: string, action: string, courseId?: string, error?: string}>} */
+    const acoes = [];
     for (const item of diarios) {
-      const token = String(item.token || '');
-      /** Erro cuja recusa de conclusão já foi gravada em `free-promotion.cjs:334`. */
-      /** @type {unknown} */
-      let erroConclusaoRegistrada = null;
+      const token = String(item?.token || '');
+      if (!item || item.invalido === true || !item.journal || typeof item.journal !== 'object' || Array.isArray(item.journal)) {
+        /* free-promotion.cjs:311: diário inválido fica preservado e vai ao log fiel. */
+        registrarLogFiel('free', 'info', `diário ${token} inválido; preservado`);
+        continue;
+      }
+      const journal = item.journal;
+      const executado = journal.registro && typeof journal.registro === 'object' && !Array.isArray(journal.registro)
+        ? journal.registro : {};
+      const sessaoId = sessaoDoDiario(journal, executado);
       try {
-        const journal = item.journal || {};
         const fase = String(journal.fase || 'prepared');
-        const executado = journal.registro || {};
-        const sessaoId = typeof executado.sessaoId === 'string' ? executado.sessaoId : '';
-        const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
-        const plano = executado.plano || (registro && registro.promotion) || null;
-        const sessaoIdDiario = typeof executado.sessaoId === 'string' && executado.sessaoId
-          ? executado.sessaoId : (registro && registro.id ? String(registro.id) : '');
-        /** O rollback do diário no boot: `free-promotion.cjs:243` e o action do `free-boot-recovery.cjs:23`. */
-        const logarDiarioDesfeito = () => {
-          registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoIdDiario})`);
-          registrarLogFiel('free', 'info', JSON.stringify({token, sessionId: sessaoIdDiario, action: 'rolled-back'}));
-        };
         if (fase === 'prepared' || fase === 'applying') {
-          await deps.restaurarDiario(token);
-          if (plano) await deps.desfazerPromocaoDisco(plano).catch(() => {});
-          if (registro) {
-            sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
-            await sessoes.persistir();
-          }
-          await deps.concluirDiario(token);
-          logarDiarioDesfeito();
-        } else {
-          if (!plano || !executado.courseId) {
-            await deps.restaurarDiario(token);
-            await deps.concluirDiario(token);
-            logarDiarioDesfeito();
-            recuperados += 1;
-            continue;
-          }
-          const configAtualizada = await aplicarConfigEDeskPromocao({
-            cursoId: executado.courseId, nome: executado.courseName || plano.folderName || 'Matéria',
-            path: plano.folderPath, courseState: executado.courseState || {},
-            sessaoToken: executado.nativePath || '',
-          });
+          const resultado = await rollbackJournalDiario(token, journal, executado);
+          acoes.push({token, sessionId: sessaoId, action: resultado.ok ? 'rolled-back' : 'rollback-failed'});
+          if (resultado.ok) recuperados += 1;
+          continue;
+        }
+        const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
+        if (!registro) throw new ErroLivre('NOT_FOUND', 'workspace livre não encontrado');
+        const planoStore = registro.promotion || null;
+        const pastaDiario = pastaDoDiario(journal, executado, planoStore);
+        const pastaExiste = pastaDiario ? await existeCaminho(pastaDiario) : false;
+        let cometido = false;
+        if (planoStore && planoStore.status === 'promoted' && pastaExiste) {
+          /* free-promotion.cjs:321-323: plano já promovido com pasta presente
+             não chama o store de novo. */
+          cometido = true;
+        } else if (planoStore && (planoStore.status === 'prepared' || planoStore.status === 'committing')) {
           try {
-            await deps.commitPromocao(plano);
+            await commitPromocaoStore(sessaoId, {
+              token: campoDiario(journal, executado, 'token'),
+              courseId: campoDiario(journal, executado, 'courseId'),
+              courseName: campoDiario(journal, executado, 'courseName'),
+            });
+            cometido = true;
           } catch (erro) {
-            /* free-promotion.cjs:334: a conclusão do diário recusada pelo store vai ao log fiel. */
+            /* free-promotion.cjs:333-335: recusa do store vai ao log fiel e
+               deixa o diário seguir para o rollback abaixo. */
             registrarLogFiel('free', 'info', `conclusão do diário ${token} recusada pelo store: ${causaTexto(erro)}`);
-            erroConclusaoRegistrada = erro;
-            throw erro;
           }
-          if (registro) {
-            sessoes.gravarRegistro(registro, {
-              promotion: {
-                ...plano, status: 'promoted',
-                courseId: executado.courseId, courseName: executado.courseName || plano.folderName,
-                receipt: {courseId: executado.courseId, courseName: executado.courseName || plano.folderName, createdAt: deps.agoraIso()},
-              },
-            }, registro.rev);
-            await sessoes.persistir();
-          }
-          await deps.marcarDiario(token, 'committed').catch(() => {});
-          await deps.concluirDiario(token);
-          await deps.adotarPromocao({
-            cursoId: executado.courseId, cursoNome: executado.courseName || plano.folderName,
-            courseState: executado.courseState || {}, sessaoToken: executado.nativePath || '', configAtualizada,
-          });
         }
+        if (!cometido) {
+          const resultado = await rollbackJournalDiario(token, journal, executado);
+          acoes.push({token, sessionId: sessaoId, action: resultado.ok ? 'rolled-back' : 'rollback-failed'});
+          if (resultado.ok) recuperados += 1;
+          continue;
+        }
+        await garantirConfigDoDiario(journal, executado, planoStore);
+        await garantirDeskDoDiario(journal, executado, planoStore);
+        await deps.concluirDiario(token);
+        const courseId = campoDiario(journal, executado, 'courseId') || (planoStore && planoStore.courseId) || '';
+        const cursoNome = campoDiario(journal, executado, 'courseName')
+          || (planoStore && (planoStore.courseName || planoStore.folderName)) || 'Matéria';
+        const courseState = executado.courseState && typeof executado.courseState === 'object' && !Array.isArray(executado.courseState)
+          ? executado.courseState
+          : (journal.courseState && typeof journal.courseState === 'object' && !Array.isArray(journal.courseState) ? journal.courseState : {});
+        const configAtualizada = await deps.lerConfigJson();
+        await deps.adotarPromocao({
+          cursoId: courseId, cursoNome, courseState,
+          sessaoToken: campoDiario(journal, executado, 'nativePath'), configAtualizada,
+        });
+        acoes.push({token, sessionId: sessaoId, action: 'completed', courseId});
         recuperados += 1;
       } catch (erro) {
-        if (erro !== erroConclusaoRegistrada) {
-          /* free-promotion.cjs:348: a falha da recuperação do diário vai ao log fiel. */
-          registrarLogFiel('free', 'info', `recuperação do diário ${token} falhou: ${causaTexto(erro)}`);
+        /* free-promotion.cjs:347-350: a falha de um diário vai ao log e à
+           lista de ações, e a varredura segue para o próximo diário. */
+        const texto = causaTexto(erro);
+        registrarLogFiel('free', 'info', `recuperação do diário ${token} falhou: ${texto}`);
+        acoes.push({token, sessionId: sessaoId, action: 'failed', error: texto});
+      }
+    }
+    for (const acao of acoes) {
+      if (acao.action !== 'completed') registrarLogFiel('free', 'info', JSON.stringify(acao));
+    }
+    /* free-promotion.cjs:120-127: sessões com diário válido ainda em disco. */
+    let restantes = [];
+    try {
+      const lidos = await deps.listarDiarios();
+      restantes = Array.isArray(lidos) ? lidos : [];
+    } catch { restantes = []; }
+    const pendentes = new Set();
+    for (const item of restantes) {
+      if (!item || item.invalido === true || !item.journal || typeof item.journal !== 'object' || Array.isArray(item.journal)) continue;
+      const executado = item.journal.registro && typeof item.journal.registro === 'object' ? item.journal.registro : {};
+      const id = sessaoDoDiario(item.journal, executado);
+      if (id) pendentes.add(id);
+    }
+    /* free-boot-recovery.cjs:25-40: caminho nativo, staging órfão e promoção
+       committing sem diário; sessão pendente não é tocada nessa varredura. */
+    for (const registroLista of sessoes.listar()) {
+      if (!registroLista.nativePath) {
+        try {
+          const atual = sessoes.buscar(registroLista.id) || registroLista;
+          await sessoes.atribuirCaminhoNativo(atual);
+          await sessoes.persistir();
+        } catch (erro) {
+          registrarLogFiel('free', 'info', `caminho nativo da sessão Livre não gravado: ${mensagemDeErro(erro)}`);
+        }
+      }
+      const registro = sessoes.buscar(registroLista.id) || registroLista;
+      const plano = registro.promotion;
+      if (!plano || plano.status === 'promoted' || pendentes.has(registro.id)) continue;
+      if (plano.status === 'prepared') {
+        try {
+          await desfazerPromocaoStore(registro.id);
+          registrarLogFiel('free', 'info', `staging órfão removido: ${registro.id}`);
+        } catch (erro) {
+          registrarLogFiel('free', 'info', `staging órfão preservado: ${mensagemDeErro(erro)}`);
+        }
+        continue;
+      }
+      if (plano.status === 'committing') {
+        try {
+          const resultado = await recuperarPromocaoSemDiario(plano);
+          if (resultado.state === 'cancelled') {
+            const atual = sessoes.buscar(registro.id) || registro;
+            sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
+            await sessoes.persistir();
+          } else if (resultado.state === 'committed') {
+            const atual = sessoes.buscar(registro.id) || registro;
+            const receipt = {
+              ...(atual.promotion || plano),
+              status: 'promoted', stagingPath: '', at: deps.agoraIso(),
+            };
+            sessoes.gravarRegistro(atual, {promotion: receipt}, atual.rev);
+            await sessoes.persistir();
+          }
+          const promocaoResultado = resultado.promotion || null;
+          const cursosConfig = configInicial && Array.isArray(configInicial.courses) ? configInicial.courses : [];
+          const conhecido = !!(promocaoResultado && promocaoResultado.courseId
+            && cursosConfig.some((curso) => curso && typeof curso === 'object' && curso.id === promocaoResultado.courseId));
+          if (resultado.state === 'conflict') {
+            registrarLogFiel('free', 'info', `promoção em conflito preservada: ${registro.id}`);
+          } else if (resultado.state !== 'committed' || !conhecido) {
+            await desfazerPromocaoStore(registro.id);
+            registrarLogFiel('free', 'info', `promoção sem diário desfeita: ${registro.id}`);
+          }
+        } catch (erro) {
+          try { await desfazerPromocaoStore(registro.id); } catch { /* 1.5.3: o erro original é logado abaixo */ }
+          registrarLogFiel('free', 'info', `recuperação ${registro.id}: ${mensagemDeErro(erro)}`);
         }
-        throw erro;
       }
     }
     return recuperados;
diff --git a/summa-nativo/tauri/casca-real/livre-metodos.mjs b/summa-nativo/tauri/casca-real/livre-metodos.mjs
index 3ec80050..8d2b8c70 100644
--- a/summa-nativo/tauri/casca-real/livre-metodos.mjs
+++ b/summa-nativo/tauri/casca-real/livre-metodos.mjs
@@ -259,6 +259,17 @@ function criarSessoesLivres(deps) {
     return gravarRegistro(registro, {nativePath: nativo});
   }
 
+  /**
+   * O reparo de boot do `free-boot-recovery.cjs:26`: uma sessão sem
+   * `nativePath` ganha o caminho nativo alocado (o `setNativePath` fiel),
+   * inclusive promovida — não passa pela recusa do `ensureFreeNativePath`.
+   * @param {Record<string, any>} registro @returns {Promise<Record<string, any>>}
+   */
+  async function atribuirCaminhoNativo(registro) {
+    const nativo = await deps.novoCaminhoNativo('opencode', registro.id);
+    return gravarRegistro(registro, {nativePath: nativo});
+  }
+
   /**
    * O `createFreeRecord` fiel (free-session-host.cjs:74): registro novo
    * com o título padrão, caminho alocado e layout vazio; vira a ativa.
@@ -530,7 +541,7 @@ function criarSessoesLivres(deps) {
     capturarEscopo, escopoAtual, assertEscopo, assertAberto, mutacaoAtiva, navegacaoAtiva,
     afirmarSemMutacao, afirmarSemNavegacao, esperarMutacao, comMutacao, comNavegacao, garantirCaminho, criarRegistro, garantirAtivo,
     registrarPorToken, hidratar, definirGgbDaSessao, atualizarSessao, persistirSessao, indice, payloadAtivo,
-    ligadasDe, vincularSessao, registroAtivoOuErro, renomear,
+    atribuirCaminhoNativo, ligadasDe, vincularSessao, registroAtivoOuErro, renomear,
   };
 }
 
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 95d29788..3e2bf5c9 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -2756,15 +2756,28 @@ const livreMateriais = criarMateriaisLivres(livreSessoes, {
   desfazerPromocaoDisco: (/** @type {any} */ plano) => invoke('casca_livre_promover_desfazer', {
     dirCasca: configCasca?.dir || '', sessaoId: livreSessoes.ativo()?.id || '', plano,
   }),
+  /* O `lstatSync(..., {throwIfNoEntry:false})` fiel da recuperação: confere
+     existência de pasta/palco pelo stat confinado do Rust. */
+  existeCaminho: async (/** @type {string} */ caminho) => (await statExecutor12(caminho)) !== null,
   abrirDiario: (/** @type {any} */ pedido) => invoke('casca_livre_diario_abrir', {
     dirCasca: configCasca?.dir || '', token: pedido.token, arquivos: pedido.arquivos, registro: pedido.registro,
   }),
   marcarDiario: (/** @type {string} */ token, /** @type {string} */ fase) => invoke('casca_livre_diario_marcar', {
     dirCasca: configCasca?.dir || '', token, fase,
   }),
-  restaurarDiario: (/** @type {string} */ token) => invoke('casca_livre_diario_restaurar', {
-    dirCasca: configCasca?.dir || '', token,
-  }),
+  restaurarDiario: async (/** @type {string} */ token) => {
+    await invoke('casca_livre_diario_restaurar', {
+      dirCasca: configCasca?.dir || '', token,
+    });
+    /* O diário restaurou config/estado no disco; o boot já tinha lido o
+       estado antes da varredura — relê para a tela nascer com o restaurado. */
+    try {
+      const lido = /** @type {any} */ (await invoke('casca_config'));
+      if (typeof lido?.estadoJson === 'string' && lido.estadoJson) {
+        estadoEmMemoria = JSON.parse(lido.estadoJson);
+      }
+    } catch { /* sem releitura: segue o estado em memória */ }
+  },
   concluirDiario: (/** @type {string} */ token) => invoke('casca_livre_diario_concluir', {
     dirCasca: configCasca?.dir || '', token,
   }),
diff --git a/summa-nativo/tauri/src-tauri/src/promocao.rs b/summa-nativo/tauri/src-tauri/src/promocao.rs
index 92a19178..0d795d35 100644
--- a/summa-nativo/tauri/src-tauri/src/promocao.rs
+++ b/summa-nativo/tauri/src-tauri/src/promocao.rs
@@ -228,55 +228,119 @@ fn copiar_para_palco(
     Ok(())
 }
 
-/// Confere o conteúdo de uma pasta da promoção: só `materials/`, com
-/// exatamente os arquivos do plano e os mesmos hashes.
-fn verificar_conteudo(pasta: &Path, materiais: &[MaterialPlano], comando: &str) -> Result<(), String> {
-    let materiais_dir = pasta.join("materials");
+/// Compara o pai lexicalmente e, se preciso, pelos caminhos canônicos.
+fn mesmo_pai(pai_do_alvo: &Path, parent_dir: &Path) -> bool {
+    if pai_do_alvo == parent_dir {
+        return true;
+    }
+    if !pai_do_alvo.is_absolute() || !parent_dir.is_absolute() {
+        return false;
+    }
+    match (
+        crate::caminho::canonico(pai_do_alvo),
+        crate::caminho::canonico(parent_dir),
+    ) {
+        (Ok(a), Ok(b)) => a == b,
+        _ => false,
+    }
+}
+
+/// Confere a pasta de destino do plano (filha direta com o nome do plano).
+fn conferir_pasta_do_plano(plano: &PlanoPromocao) -> Result<PathBuf, String> {
+    let pasta = Path::new(&plano.folder_path);
+    let pai = Path::new(&plano.parent_dir);
+    let nome = pasta.file_name().and_then(|n| n.to_str()).unwrap_or("");
+    let pai_ok = pasta.parent().is_some_and(|p| mesmo_pai(p, pai));
+    let nome_ok = !plano.folder_name.is_empty() && nome == plano.folder_name;
+    if !pai_ok || !nome_ok {
+        return Err("pasta de destino fora da pasta autorizada; nada foi apagado".to_string());
+    }
+    Ok(pasta.to_path_buf())
+}
+
+/// O `verifyPromotedFolder` fiel (`free-workspace-promotion.cjs:216-232`):
+/// a pasta promovida só pode ter `materials/` com exatamente os arquivos do
+/// plano e os mesmos sha256; qualquer divergência recusa sem apagar nada.
+fn verificar_pasta_promovida(pasta: &Path, materiais: &[MaterialPlano]) -> Result<(), String> {
+    let meta = std::fs::symlink_metadata(pasta).ok();
+    if !meta
+        .as_ref()
+        .is_some_and(|m| m.is_dir() && !m.file_type().is_symlink())
+    {
+        return Err("pasta promovida não confere; nada foi apagado".to_string());
+    }
     let mut entradas: Vec<String> = Vec::new();
     for entrada in std::fs::read_dir(pasta)
-        .map_err(|e| format!("{comando}: listar {} falhou: {e}", pasta.display()))?
+        .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?
     {
-        let entrada = entrada.map_err(|e| format!("{comando}: listar {} falhou: {e}", pasta.display()))?;
+        let entrada = entrada
+            .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?;
         entradas.push(entrada.file_name().to_string_lossy().into_owned());
     }
-    if entradas != ["materials"] || !materiais_dir.is_dir() {
-        return Err(format!(
-            "{comando}: pasta {} tem conteúdo inesperado; esperado só materials/.",
-            pasta.display()
-        ));
+    entradas.sort();
+    if entradas.len() != 1 || entradas[0] != "materials" {
+        return Err("a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string());
     }
+    let materiais_dir = pasta.join("materials");
     let mut nomes: Vec<String> = Vec::new();
     for entrada in std::fs::read_dir(&materiais_dir)
-        .map_err(|e| format!("{comando}: listar {} falhou: {e}", materiais_dir.display()))?
+        .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?
     {
         let entrada = entrada
-            .map_err(|e| format!("{comando}: listar {} falhou: {e}", materiais_dir.display()))?;
+            .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?;
         nomes.push(entrada.file_name().to_string_lossy().into_owned());
     }
-    let esperados: Vec<String> = materiais.iter().map(|m| m.name.clone()).collect();
-    if nomes.len() != esperados.len() || !nomes.iter().all(|n| esperados.contains(n)) {
-        return Err(format!(
-            "{comando}: pasta {} tem materiais divergentes dos {} do plano.",
-            pasta.display(),
-            esperados.len()
-        ));
+    nomes.sort();
+    let mut esperados: Vec<String> = materiais.iter().map(|m| m.name.clone()).collect();
+    esperados.sort();
+    if nomes != esperados {
+        return Err("a pasta de destino tem arquivos inesperados; nada foi apagado".to_string());
     }
     for material in materiais {
-        let bytes = std::fs::read(materiais_dir.join(&material.name)).map_err(|e| {
-            format!("{comando}: ler {} falhou: {e}", material.name)
-        })?;
-        if bytes.len() as u64 != material.bytes
-            || crate::estudo::sha256_hex(&bytes)? != material.sha256.to_ascii_lowercase()
+        let arquivo = materiais_dir.join(&material.name);
+        let meta_arquivo = std::fs::symlink_metadata(&arquivo).ok();
+        if !meta_arquivo
+            .as_ref()
+            .is_some_and(|m| m.is_file() && !m.file_type().is_symlink())
         {
-            return Err(format!(
-                "{comando}: material {} na pasta diverge do plano.",
-                material.name
-            ));
+            return Err("arquivo promovido não confere; nada foi apagado".to_string());
+        }
+        let sha = crate::estudo::sha256_hex(&std::fs::read(&arquivo).map_err(|_| {
+            "arquivo promovido não confere; nada foi apagado".to_string()
+        })?)?;
+        if sha != material.sha256.to_ascii_lowercase() {
+            return Err("arquivo promovido mudou; nada foi apagado".to_string());
         }
     }
     Ok(())
 }
 
+/// O `removeStagingGuarded` fiel (`free-workspace-promotion.cjs:39-53`): só
+/// remove o palco quando ele está na pasta-pai do plano com o prefixo de
+/// staging; arquivo comum ou link quebrado seguem as mesmas regras.
+fn remover_palco_guardado(plano: &PlanoPromocao) -> Result<(), String> {
+    if plano.staging_path.is_empty() {
+        return Err("staging fora da pasta autorizada; nada foi apagado".to_string());
+    }
+    let palco = Path::new(&plano.staging_path);
+    let pai = Path::new(&plano.parent_dir);
+    let nome = palco.file_name().and_then(|n| n.to_str()).unwrap_or("");
+    let pai_ok = palco.parent().is_some_and(|p| mesmo_pai(p, pai));
+    let nome_ok = nome.starts_with(PREFIXO_PALCO) && nome.len() > PREFIXO_PALCO.len();
+    if !pai_ok || !nome_ok {
+        return Err("staging fora da pasta autorizada; nada foi apagado".to_string());
+    }
+    match std::fs::symlink_metadata(palco) {
+        Err(erro) if erro.kind() == std::io::ErrorKind::NotFound => Ok(()),
+        Err(erro) => Err(format!("conferir staging falhou: {erro}")),
+        Ok(meta) if meta.file_type().is_symlink() => std::fs::remove_file(palco)
+            .map_err(|erro| format!("apagar {} falhou: {erro}", palco.display())),
+        Ok(meta) if meta.is_dir() => std::fs::remove_dir_all(palco)
+            .map_err(|erro| format!("apagar {} falhou: {erro}", palco.display())),
+        Ok(_) => Err("staging não é pasta; nada foi apagado".to_string()),
+    }
+}
+
 /// Prepara a promoção: escolhe a pasta nova livre, monta o palco sob o pai
 /// e copia cada material conferido (o `preparePromotion` fiel).
 #[tauri::command]
@@ -362,7 +426,8 @@ pub fn casca_livre_promover_preparar(
 
 /// Renomeia o palco para a pasta nova e confere o resultado (o
 /// `commitPromotion` fiel). Idempotente na recuperação: pasta já
-/// renomeada sem palco volta conferida.
+/// renomeada sem palco volta conferida. O rename vem antes da conferência
+/// do conteúdo, como na 1.5.3 (`free-workspace-promotion.cjs:178-198`).
 #[tauri::command]
 pub fn casca_livre_promover_commit(
     _dir_casca: String,
@@ -374,51 +439,59 @@ pub fn casca_livre_promover_commit(
     let palco_existe = palco.symlink_metadata().is_ok();
     let pasta_existe = pasta.symlink_metadata().is_ok();
     if palco_existe && pasta_existe {
-        return Err(format!(
-            "{comando}: palco {} e pasta {} coexistem; esperado só um deles.",
-            palco.display(),
-            pasta.display()
-        ));
+        return Err(
+            "staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar"
+                .to_string(),
+        );
+    }
+    if !palco_existe && !pasta_existe {
+        return Err(if plano.status == "prepared" {
+            "staging da promoção sumiu; desfaça e prepare de novo".to_string()
+        } else {
+            "transação de promoção sem staging nem destino; desfaça e prepare de novo".to_string()
+        });
     }
     if palco_existe {
-        verificar_conteudo(&palco, &plano.materiais, comando)?;
-        crate::config::renomear_com_retry(&palco, &pasta).map_err(|e| {
-            format!("{comando}: renomear {} para {} falhou: {e}", palco.display(), pasta.display())
+        let meta = std::fs::symlink_metadata(&palco)
+            .map_err(|erro| format!("conferir palco falhou: {erro}"))?;
+        if !meta.is_dir() || meta.file_type().is_symlink() {
+            return Err("staging da promoção sumiu; desfaça e prepare de novo".to_string());
+        }
+        crate::config::renomear_com_retry(&palco, &pasta).map_err(|erro| {
+            format!("não foi possível publicar a pasta da matéria: {erro}")
         })?;
     }
-    if !pasta_existe && !palco_existe {
-        return Err(format!(
-            "{comando}: nem palco {} nem pasta {} existem; esperado o palco preparado.",
-            palco.display(),
-            pasta.display()
-        ));
-    }
-    verificar_conteudo(&pasta, &plano.materiais, comando)?;
+    verificar_pasta_promovida(&pasta, &plano.materiais)?;
     Ok(plano)
 }
 
-/// Remove palco e/ou pasta nova conferidos (o `rollbackPromotion` fiel):
-/// qualquer conteúdo divergente recusa e os arquivos ficam.
+/// Remove palco e/ou pasta nova conferidos (o `rollbackPromotion` fiel,
+/// `free-workspace-promotion.cjs:233-250`): em `prepared` só o staging é
+/// removido (a pasta de destino nunca é apagada); em `promoted`/`committing`
+/// a pasta verificada sai antes e o staging guardado depois.
 #[tauri::command]
 pub fn casca_livre_promover_desfazer(
     _dir_casca: String,
     _sessao_id: String,
     plano: PlanoPromocao,
 ) -> Result<bool, String> {
-    let comando = "casca_livre_promover_desfazer";
-    let (palco, pasta) = conferir_alvos(&plano, comando)?;
-    if pasta.symlink_metadata().is_ok() {
-        verificar_conteudo(&pasta, &plano.materiais, comando)?;
-        std::fs::remove_dir_all(&pasta).map_err(|e| {
-            format!("{comando}: apagar {} falhou: {e}", pasta.display())
-        })?;
-    }
-    if palco.symlink_metadata().is_ok() {
-        verificar_conteudo(&palco, &plano.materiais, comando)?;
-        std::fs::remove_dir_all(&palco).map_err(|e| {
-            format!("{comando}: apagar {} falhou: {e}", palco.display())
-        })?;
+    if plano.status == "promoted" || plano.status == "committing" {
+        if !plano.folder_path.is_empty() {
+            let pasta = Path::new(&plano.folder_path);
+            if pasta.symlink_metadata().is_ok() {
+                let conferida = conferir_pasta_do_plano(&plano)?;
+                verificar_pasta_promovida(&conferida, &plano.materiais)?;
+                std::fs::remove_dir_all(&conferida).map_err(|erro| {
+                    format!("apagar {} falhou: {erro}", conferida.display())
+                })?;
+            }
+        }
+        if !plano.staging_path.is_empty() {
+            remover_palco_guardado(&plano)?;
+        }
+        return Ok(true);
     }
+    remover_palco_guardado(&plano)?;
     Ok(true)
 }
 
@@ -560,11 +633,14 @@ mod testes {
             plano.clone(),
         )
         .unwrap();
-        // Desfazer remove a pasta conferida.
+        // Desfazer a promoção confirmada (recibo promoted, sem staging) remove a pasta conferida.
+        let mut promovido = plano;
+        promovido.status = "promoted".to_string();
+        promovido.staging_path = String::new();
         casca_livre_promover_desfazer(
             casca.to_string_lossy().into_owned(),
             "sessao-1".to_string(),
-            plano,
+            promovido,
         )
         .unwrap();
         assert!(!pai.join("Calculo").exists());
@@ -668,4 +744,137 @@ mod testes {
         assert!(erro.contains("após 500 tentativas"), "{erro}");
         std::fs::remove_dir_all(&casca).ok();
     }
+    #[test]
+    fn desfazer_preparada_remove_so_o_palco_e_preserva_a_pasta() {
+        let casca = dir_temporario("desfazer-prep");
+        let pai = casca.join("pai");
+        std::fs::create_dir_all(&pai).unwrap();
+        let plano = preparar(
+            &casca,
+            &pai,
+            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
+        );
+        let pasta = Path::new(&plano.folder_path).to_path_buf();
+        std::fs::create_dir_all(pasta.join("materials")).unwrap();
+        std::fs::write(pasta.join("materials").join("Aula.pdf"), b"%PDF-1.7 um").unwrap();
+        casca_livre_promover_desfazer(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            plano.clone(),
+        )
+        .unwrap();
+        assert!(!Path::new(&plano.staging_path).exists(), "staging preparado sai");
+        assert!(pasta.exists(), "rollback de prepared não apaga a pasta de destino");
+        assert!(pasta.join("materials").join("Aula.pdf").is_file());
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn desfazer_promovida_com_staging_vazio_remove_pasta_valida() {
+        let casca = dir_temporario("desfazer-promovida");
+        let pai = casca.join("pai");
+        std::fs::create_dir_all(&pai).unwrap();
+        let plano = preparar(
+            &casca,
+            &pai,
+            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
+        );
+        casca_livre_promover_commit(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            plano.clone(),
+        )
+        .unwrap();
+        let mut promovido = plano.clone();
+        promovido.status = "promoted".to_string();
+        promovido.staging_path = String::new();
+        casca_livre_promover_desfazer(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            promovido,
+        )
+        .unwrap();
+        assert!(!Path::new(&plano.folder_path).exists());
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn desfazer_committing_preserva_pasta_com_conteudo_estranho() {
+        let casca = dir_temporario("desfazer-estranho");
+        let pai = casca.join("pai");
+        std::fs::create_dir_all(&pai).unwrap();
+        let plano = preparar(
+            &casca,
+            &pai,
+            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
+        );
+        casca_livre_promover_commit(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            plano.clone(),
+        )
+        .unwrap();
+        let pasta = Path::new(&plano.folder_path).to_path_buf();
+        std::fs::write(pasta.join("nao-e-nosso.txt"), b"conteudo do aluno").unwrap();
+        let mut committing = plano.clone();
+        committing.status = "committing".to_string();
+        let erro = casca_livre_promover_desfazer(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            committing,
+        )
+        .unwrap_err();
+        assert_eq!(erro, "a pasta de destino tem conteúdo inesperado; nada foi apagado");
+        assert!(pasta.exists());
+        assert!(pasta.join("nao-e-nosso.txt").is_file());
+        assert!(pasta.join("materials").join("Aula.pdf").is_file());
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn commit_recusa_palco_e_pasta_coexistentes_com_mensagem_fiel() {
+        let casca = dir_temporario("commit-coexistem");
+        let pai = casca.join("pai");
+        std::fs::create_dir_all(&pai).unwrap();
+        let plano = preparar(
+            &casca,
+            &pai,
+            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
+        );
+        std::fs::create_dir_all(&plano.folder_path).unwrap();
+        let erro = casca_livre_promover_commit(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            plano.clone(),
+        )
+        .unwrap_err();
+        assert_eq!(erro, "staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar");
+        assert!(Path::new(&plano.staging_path).is_dir());
+        assert!(Path::new(&plano.folder_path).is_dir());
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn commit_move_palco_com_conteudo_estranho_e_recusa_pela_pasta() {
+        let casca = dir_temporario("commit-estranho");
+        let pai = casca.join("pai");
+        std::fs::create_dir_all(&pai).unwrap();
+        let plano = preparar(
+            &casca,
+            &pai,
+            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
+        );
+        std::fs::write(Path::new(&plano.staging_path).join("extra.txt"), b"estranho").unwrap();
+        let erro = casca_livre_promover_commit(
+            casca.to_string_lossy().into_owned(),
+            "sessao-1".to_string(),
+            plano.clone(),
+        )
+        .unwrap_err();
+        assert_eq!(erro, "a pasta de destino tem conteúdo inesperado; nada foi apagado");
+        assert!(!Path::new(&plano.staging_path).exists(), "o palco foi renomeado antes de conferir");
+        assert!(Path::new(&plano.folder_path).join("extra.txt").is_file(), "nada é apagado");
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
 }
diff --git a/summa-nativo/tauri/src-tauri/src/promocao_diario.rs b/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
index 5dddf343..9bdeb01d 100644
--- a/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
+++ b/summa-nativo/tauri/src-tauri/src/promocao_diario.rs
@@ -46,20 +46,31 @@ fn gravar_atomico(caminho: &Path, bytes: &[u8], comando: &str) -> Result<(), Str
         .map_err(|e| format!("{comando}: {e}"))
 }
 
-/// Lê e confere o `journal.json` de um token.
+/// Lê e confere o `journal.json` de um token (o `validJournal` fiel em
+/// `free-promotion.cjs:86-97`: versão, token do diretório, fase conhecida e
+/// arquivos presentes; falha de leitura ou parse também é inválido).
 fn ler_journal(dir: &Path, comando: &str) -> Result<Value, String> {
     let caminho = dir.join("journal.json");
+    let token = dir.file_name().and_then(|n| n.to_str()).unwrap_or("");
     let texto = crate::config::ler_texto_com_retry(&caminho).map_err(|e| {
         format!("{comando}: journal {} não lê: {e}", caminho.display())
     })?;
     let valor: Value = serde_json::from_str(&texto).map_err(|e| {
         format!("{comando}: journal {} é inválido ({e}).", caminho.display())
     })?;
-    if !valor.is_object()
-        || !valor.get("arquivos").and_then(Value::as_array).is_some_and(|a| !a.is_empty())
-    {
+    let versao_ok = valor.get("versao").and_then(Value::as_u64) == Some(1);
+    let token_ok = valor.get("token").and_then(Value::as_str) == Some(token);
+    let fase_ok = valor
+        .get("fase")
+        .and_then(Value::as_str)
+        .is_some_and(|fase| FASES.contains(&fase));
+    let arquivos_ok = valor
+        .get("arquivos")
+        .and_then(Value::as_array)
+        .is_some_and(|a| !a.is_empty());
+    if !valor.is_object() || !versao_ok || !token_ok || !fase_ok || !arquivos_ok {
         return Err(format!(
-            "{comando}: journal {} sem a lista de arquivos; esperado o formato do diário.",
+            "{comando}: journal {} é inválido; esperado versão 1, token do diretório, fase conhecida e arquivos.",
             caminho.display()
         ));
     }
@@ -198,22 +209,44 @@ pub fn casca_livre_diario_restaurar(dir_casca: String, token: String) -> Result<
         let pai = caminho.parent().ok_or_else(|| {
             format!("{comando}: caminho {caminho_txt:?} sem pasta pai.")
         })?;
-        if !pai.is_dir() {
-            return Err(format!(
-                "{comando}: pasta pai de {rotulo} ({}) não é uma pasta existente.",
-                pai.display()
-            ));
-        }
+        std::fs::create_dir_all(pai).map_err(|e| {
+            format!("{comando}: criar pasta pai de {rotulo} ({}) falhou: {e}", pai.display())
+        })?;
         if arquivo.get("existed").and_then(Value::as_bool) == Some(true) {
             let backup_rel = arquivo
                 .get("backup")
                 .and_then(Value::as_str)
                 .unwrap_or_default();
-            let bytes = std::fs::read(dir.join(backup_rel)).map_err(|e| {
-                format!("{comando}: backup de {rotulo} não lê: {e}")
-            })?;
-            gravar_atomico(caminho, &bytes, comando)?;
-        } else if caminho.symlink_metadata().is_ok_and(|m| m.is_file()) {
+            let backup = dir.join(backup_rel);
+            let meta_backup = std::fs::symlink_metadata(&backup).ok();
+            if !meta_backup.as_ref().is_some_and(|m| m.is_file()) {
+                let nome_arquivo = caminho
+                    .file_name()
+                    .map(|n| n.to_string_lossy().into_owned())
+                    .unwrap_or_default();
+                let nome_backup = if backup_rel.is_empty() {
+                    "—".to_string()
+                } else {
+                    Path::new(backup_rel)
+                        .file_name()
+                        .map(|n| n.to_string_lossy().into_owned())
+                        .unwrap_or_else(|| "—".to_string())
+                };
+                return Err(format!(
+                    "backup ausente de {nome_arquivo}: esperado arquivo em {nome_backup}"
+                ));
+            }
+            let bytes = std::fs::read(&backup)
+                .map_err(|_| format!("backup ausente de {rotulo}: não foi possível ler"))?;
+            crate::config::gravar_atomico(caminho, &bytes)
+                .map_err(|e| format!("{comando}: gravar {} falhou: {e}", caminho.display()))?;
+        } else if let Ok(meta) = caminho.symlink_metadata() {
+            if meta.is_dir() {
+                return Err(format!(
+                    "apagar {} (criado na transação) falhou: é uma pasta",
+                    caminho.display()
+                ));
+            }
             std::fs::remove_file(caminho).map_err(|e| {
                 format!("{comando}: apagar {} (criado na transação) falhou: {e}", caminho.display())
             })?;
@@ -262,15 +295,10 @@ pub fn casca_livre_diarios_listar(dir_casca: String) -> Result<Value, String> {
         let dir = raiz.join(&token);
         match ler_journal(&dir, comando) {
             Ok(journal) => diarios.push(serde_json::json!({"token": token, "journal": journal})),
-            Err(erro) => {
-                /* free-promotion.cjs:311: diário inválido fica preservado e vai ao log fiel. */
-                crate::desklog::anexar_entrada(
-                    &dir_casca,
-                    "free",
-                    "info",
-                    &format!("diário {token} inválido; preservado"),
-                );
-                return Err(erro);
+            Err(_erro) => {
+                /* free-promotion.cjs:302-312: diário inválido é preservado e o
+                   próximo token segue; o JS loga a linha :311 no lugar e ordem. */
+                diarios.push(serde_json::json!({"token": token, "invalido": true}));
             }
         }
     }
@@ -353,29 +381,26 @@ mod testes {
     }
 
     #[test]
-    fn diario_invalido_preservado_grava_linha_fiel_e_recusa_lista() {
+    fn diario_invalido_fica_preservado_e_e_listado_como_invalido() {
         let casca = dir_temporario("invalido-log");
-        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
-            *tamanho = u64::MAX;
-        }
         let token = "0123456789abcdef0123456789abcdef";
         let dir_diario = casca.join(PASTA_DIARIO).join(token);
         std::fs::create_dir_all(&dir_diario).unwrap();
         let journal = dir_diario.join("journal.json");
         std::fs::write(&journal, "{quebrado").unwrap();
-        let erro = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap_err();
-        assert!(erro.contains("inválido"), "{erro}");
-        let log = std::fs::read_to_string(casca.join("desk.log")).expect("desk.log do diário inválido");
-        let linha: Value = serde_json::from_str(log.lines().next().expect("linha do log")).unwrap();
-        assert_eq!(linha["area"], "free");
-        assert_eq!(linha["level"], "info");
-        assert_eq!(linha["msg"], format!("diário {token} inválido; preservado"));
+        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
+        let itens = lista.as_array().unwrap();
+        assert_eq!(itens.len(), 1);
+        assert_eq!(itens[0]["token"], token);
+        assert_eq!(itens[0]["invalido"], true);
+        assert!(itens[0].get("journal").is_none());
         assert!(journal.is_file(), "o diário inválido fica preservado");
+        assert!(!casca.join("desk.log").exists(), "a linha de inválido é do JS da recuperação");
         std::fs::remove_dir_all(&casca).ok();
     }
 
     #[test]
-    fn listar_diario_valido_nao_grava_linha_de_invalido() {
+    fn listar_diario_valido_nao_marca_invalido_e_nao_loga() {
         let casca = dir_temporario("valido-sem-log");
         if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
             *tamanho = u64::MAX;
@@ -385,12 +410,54 @@ mod testes {
         std::fs::create_dir_all(&dir_diario).unwrap();
         std::fs::write(
             dir_diario.join("journal.json"),
-            serde_json::json!({"arquivos": [{"rotulo": "config", "caminho": "/sintetico/config.json"}]}).to_string(),
+            serde_json::json!({
+                "versao": 1, "token": token, "fase": "prepared", "registro": {},
+                "arquivos": [{"rotulo": "config", "caminho": "/sintetico/config.json", "existed": false, "backup": null}],
+            }).to_string(),
         )
         .unwrap();
         let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
-        assert_eq!(lista.as_array().unwrap().len(), 1);
-        assert!(!casca.join("desk.log").exists(), "diário válido não grava a linha de inválido");
+        let itens = lista.as_array().unwrap();
+        assert_eq!(itens.len(), 1);
+        assert_eq!(itens[0]["token"], token);
+        assert!(itens[0]["invalido"].is_null());
+        assert_eq!(itens[0]["journal"]["fase"], "prepared");
+        assert!(!casca.join("desk.log").exists(), "diário válido não grava linha");
+        std::fs::remove_dir_all(&casca).ok();
+    }
+
+    #[test]
+    fn listar_devolve_tokens_em_ordem_com_invalidos_marcados() {
+        let casca = dir_temporario("ordem-mistos");
+        let token_a = "11111111111111111111111111111111";
+        let token_b = "22222222222222222222222222222222";
+        let token_c = "33333333333333333333333333333333";
+        let dir_a = casca.join(PASTA_DIARIO).join(token_a);
+        let dir_b = casca.join(PASTA_DIARIO).join(token_b);
+        let dir_c = casca.join(PASTA_DIARIO).join(token_c);
+        for dir in [&dir_a, &dir_b, &dir_c] {
+            std::fs::create_dir_all(dir).unwrap();
+        }
+        std::fs::write(dir_a.join("journal.json"), "{quebrado").unwrap();
+        std::fs::write(
+            dir_b.join("journal.json"),
+            serde_json::json!({
+                "versao": 1, "token": token_b, "fase": "applying", "registro": {"sessaoId": "s2"},
+                "arquivos": [{"rotulo": "desk", "caminho": "/sintetico/estado.json", "existed": false, "backup": null}],
+            }).to_string(),
+        )
+        .unwrap();
+        std::fs::write(dir_c.join("journal.json"), serde_json::json!({"versao": 1, "token": token_c}).to_string()).unwrap();
+        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
+        let itens = lista.as_array().unwrap();
+        assert_eq!(itens.len(), 3);
+        assert_eq!(itens[0]["token"], token_a);
+        assert_eq!(itens[0]["invalido"], true);
+        assert_eq!(itens[1]["token"], token_b);
+        assert_eq!(itens[1]["journal"]["fase"], "applying");
+        assert_eq!(itens[2]["token"], token_c);
+        assert_eq!(itens[2]["invalido"], true);
+        assert!(dir_a.join("journal.json").is_file() && dir_c.join("journal.json").is_file());
         std::fs::remove_dir_all(&casca).ok();
     }
 
```
