# Resultado: chave crua err.opencode.* no desk.log na recusa do cofre

**Topo final (código/CI):** run CI `50403523513` —
https://github.com/FariaDev/Experimentos/actions/runs/50403523513 —
`conclusion: success`, `headSha: f403bcd87c97df9023d8bdf4f58f35b412279aad`
(branch `t3/desklog-chave-opencode`, workflow `summa-nativo-tauri-builds`; jobs
`checagem rápida` e `instaladores` verdes em macos/windows/linux, mais dois
monitores Linux e notificação Linux).

Worktree: `/Volumes/Hd 1tb/summa-slices/desklog-chave-opencode`, branch
`t3/desklog-chave-opencode`, base `23d7a20c`. Sem subagentes, sem abrir app,
sem captura, sem dados reais, sem `casca-real/src`, allowlist, MODULO.txt,
guarda, updater, CSP, critérios, tolerâncias ou workflow. `casca.html` pelo
gerador oficial 2× (2ª: `shim inalterado`,
`sha256-KjGi2+o/TXP4uyMAOspNChXvS70jCwbSFbH312IKN5Q=`).

## Commits

- `7aaac8fe601b13ff579038d24c733a343269d904` — shim, Rust e testes.
- `f403bcd87c97df9023d8bdf4f58f35b412279aad` — `casca.html` regenerado (2×).
- Relatório: este arquivo (`[skip ci]`).

## Como a 1.5.3 grava a chave crua (e o porte antes)

- `desk/opencode-key-store.cjs:105-113` (`save`): `:107` chave inválida/vazia
  → `message('err.opencode.badKey')`; `:108` cofre indisponível →
  `message('err.opencode.vaultUnavailable')`; `:110` blob inválido/contendo a
  chave em claro → `message('err.opencode.notEncrypted')`; `:106` garante que a
  chave nunca entra na mensagem.
- `desk/src/i18n.mjs:103-132` (`message()`) = U+E000 + chave.
- `desk/opencode-host.cjs:197-205` (`accept`): `:200` testa; `:202` chama
  `keyStore.save(key)`; no `catch`, `:203` grava
  `appendLog('opencode', \`chave não guardada: ${error.message}\`)` e `:204`
  devolve `{ok:false, outcome:'vault', message: message('freeModels.save.noVault'), masked: result.masked}`.
- `desk/desk-log.cjs:20-37`: `:29` passa a linha inteira por `logText(raw)`;
  `desk/language-host.cjs:75` é `logI18n.text(String(value))`; `desk/src/i18n.mjs:258-260`
  só traduz via `translatedMessage` (`:188-193`), e `parseMessage` (`:78-85`)
  exige começar em U+E000 (`:79`). Como a linha começa em `chave não guardada: `,
  o U+E000 fica no meio e a chave sai crua no `msg` do `desk.log`
  (`logEntryLine`, `desk/src/log-entry.mjs:76-81`, não remove U+E000).
- Mesmo sítio para `acceptCandidate` (`desk/opencode-host.cjs:227-232`) e
  `useAuthFile` (`:235-247`, `:246` chama `accept(key, 'auth.json do OpenCode')`).
- Porte antes: `casca-real/provedores-shim.mjs:235-239` logava `erro.message`
  de `casca_cofre_gravar` (texto do keyring/Rust, ex.: `SecItemAdd devolveu ...`),
  não a chave fiel; e `opencodeAuthFileUse` com `outcome:'vault'` logava só
  `teste da chave: ok`.

## O que mudou

- `casca-real/provedores-shim.mjs`:
  - `MENSAGENS_ERRO_GUARDAR_CHAVE` mapeia o desfecho estável do host
    (`badKey`/`vaultUnavailable`/`notEncrypted`) para `\uE000err.opencode.*`;
    `registrarChaveNaoGuardada(desfecho)` grava
    `chave não guardada: <mensagem-cabo>` via `registrarLogFiel('opencode','info',...)`.
  - `aceitarChave` lê o `CofreGravacao` estruturado de `casca_cofre_gravar`;
    `outcome !== 'ok'` ou falha do `invoke` → linha fiel e retorno igual ao de
    hoje `{ok:false, outcome:'vault', message:'freeModels.save.noVault', masked:teste.masked, relinked:false}`
    (`MENSAGENS_DESFECHO.vault` intocado). Sucesso usa `gravacao.masked`.
  - `opencodeAuthFileUse` com `outcome === 'vault'` agora loga também
    `chave não guardada: \uE000err.opencode.vaultUnavailable`, como a 1.5.3;
    retorno inalterado.
  - O texto do keyring e a chave nunca entram na linha; `notEncrypted` está no
    mapa, mas não há caminho que o produza no porte (ver lacunas).
- `src-tauri/src/cofre.rs`:
  - `CofreGravacao { outcome, masked }` (`ok`/`badKey`/`vaultUnavailable`) é o
    novo retorno de `casca_cofre_gravar` (contrato interno usado só pelo shim).
  - `gravar_chave_no_cofre`: chave vazia/>400 bytes → `badKey` sem tocar o
    keyring; falha de `guardar_chave_com`/keyring → `vaultUnavailable`; erro do
    keyring só sai em `diag!` (`SUMMA_NATIVO_DEBUG=1`), nunca no retorno.
  - `gravar_chave_com_cofre` mapeia falha da tarefa/join para
    `vaultUnavailable`, sem texto de `Err`.
- `casca.html` regenerado 2× pelo gerador oficial.

## Vermelho / verde

- **Vermelho (antes da correção, `node --test tests/casca-logs-provedores.test.mjs`):**
  `ℹ tests 24 / ℹ pass 18 / ℹ fail 6` (exit 1). Falharam: recusa do cofre com
  chave crua (`actual: 'chave não guardada: SecItemAdd devolveu -25308 com
  sk-teste-sintetico-0123456789abcdef'` × `expected: 'chave não guardada:
  \uE000err.opencode.vaultUnavailable'`), falha do invoke, `badKey`, formato
  `logText`/`logEntryLine`, sucesso (`masked: '[object Object]'` ×
  `'sk-••••cdef'`) e auth.json com gravação recusada (só `teste da chave: ok`).
- **Verde focado JS:** `node --test tests/casca-logs-provedores.test.mjs` →
  `ℹ tests 24 / ℹ pass 24 / ℹ fail 0`.
- **Bancada Node com a 1.5.3 real** (`git archive v1.5.3 desk`, cofre falso,
  fetch falso, chave sintética; `bench-153-chave.mjs`):
  - `cipher.available=false` → resultado `{ok:false,outcome:'vault',message:'\uE000freeModels.save.noVault',masked:'sk-••••cdef'}`;
    log: `teste da chave: ok`, `chave não guardada: \uE000err.opencode.vaultUnavailable`.
  - `save` lança `badKey` → `chave não guardada: \uE000err.opencode.badKey`.
  - `save` lança `notEncrypted` → `chave não guardada: \uE000err.opencode.notEncrypted`.
  - `auth.json` com `vaultUnavailable` → `teste da chave: ok` + `chave não guardada: \uE000err.opencode.vaultUnavailable`.
  Todos com U+E000 presente e a chave ausente dos logs.
- **Gates locais:** `npm run check` — `sintaxe ok em 624 arquivos`,
  `guarda-sementes: ok` (57 entradas, 149 declarações); `npm test` —
  `tests 1892 / pass 1889 / fail 0 / skipped 3`; `npm run verify:fidelidade` —
  `673 arquivos conferem`; `npm run test:tear` — `200/200 passed, 0 failed
  (2400 steps)`; `git diff --check` limpo.
- **Rust focado:** `cofre::testes_cofre` → `33 passed; 0 failed; 1 ignored;
  502 filtered out` (novos: `gravar_chave_no_cofre_devolve_outcome_estavel_e_nao_vaza_chave_nem_erro`,
  `gravar_chave_no_cofre_vazia_ou_longa_vira_bad_key_sem_chamar_o_keyring`,
  `gravar_chave_com_cofre_falha_da_tarefa_vira_vault_unavailable`).
- **Rust completo:** `cargo test --lib --offline` via `../comum/pesado.sh`
  (`CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`) →
  `535 passed; 0 failed; 1 ignored`.

## Captura

- Nenhuma `[x]` nova; sem abrir app nem captura (conforme regras). A prova é
  nos testes de módulo/shim, nos testes Rust e na bancada Node com a 1.5.3 real,
  com cofre falso injetado e dados sintéticos.

## Lacunas

- `err.opencode.notEncrypted` não é produzido pelo porte: não há blob cifrado no
  disco (o cofre do SO guarda a chave direto em `cofre.rs`/`cofre/{linux,windows}.rs`;
  o marcador `opencode-key.salva` é vazio). O mapa do shim já tem a chave.
- O retorno visível continua com `message: 'freeModels.save.noVault'` sem a
  marca U+E000 (convenção dos `MENSAGENS_DESFECHO` do porte; a 1.5.3 devolve
  `message()` marcado) — mantido por pedido ("retorno e mensagem visível iguais
  aos de hoje").
- Só cofre falso injetado; Keychain/Secret Service/Credential Manager reais e
  testes `#[ignore]` não rodaram.
