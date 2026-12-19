# Resultado: notencrypted-pin — teste fixa o mapa notEncrypted do shim e a diferença aceita na PARIDADE

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/notencrypted-pin`,
branch `t3/notencrypted-pin`, base `549851c1`. Micro-fatia test-only (C)
aprovada pelo Duet 19/12: só `tests/casca-logs-provedores.test.mjs` e
`summa-nativo/fase-1/PARIDADE.md`. Nenhuma mudança em app/shim/Rust/cofre/
`casca-real/src`/`casca.html` (diff de app, sem `casca.html`: vazio); sem
abrir app, sem captura, sem subagentes, sem dados reais, sem `pkill`,
sem `Co-Authored-By`; a caixa da PARIDADE segue `[~]` (sem flip).

**SHA de código/CI:** `845f5bb0f9ee5c5223c39027df25a2382daca572` — run
[`50472354821`](https://github.com/FariaDev/Experimentos/actions/runs/50472354821)
(`summa-nativo-tauri-builds`), `headSha` = `845f5bb0f9ee5c5223c39027df25a2382daca572`,
`conclusion: success`, 9/9 jobs verdes (testes linux/macos/windows em
13m13s/15m19s/17m59s, checagem rápida nos 3 SOs, monitores e notificação
Linux, confirmar SHA). Este relatório vai em commit próprio `[skip ci]`.

## Mudança (commit 845f5bb0)

- `tests/casca-logs-provedores.test.mjs` (+82 linhas, 3 testes novos):
  1. `guarda defensiva notEncrypted ...`: `opencodeKeySave` com
     `gravarResultado.outcome = 'notEncrypted'` → retorno
     `{ok:false, outcome:'vault', message:'freeModels.save.noVault', masked:'sk-••••cdef', relinked:false}`
     e logs `teste da chave: ok` + `chave não guardada: \uE000err.opencode.notEncrypted`.
     Fixa o mapa `MENSAGENS_ERRO_GUARDAR_CHAVE.notEncrypted` (`provedores-shim.mjs:70-74`)
     e `registrarChaveNaoGuardada` (`:158-161`); a chave não entra no log.
  2. `qualquer outcome ≠ ok ...`: para `badKey`, `vaultUnavailable`,
     `notEncrypted` e um outcome desconhecido, `opencodeKeySave` devolve o
     mesmo `freeModels.save.noVault` e loga a linha crua mapeada (o
     desconhecido cai em `vaultUnavailable`); `opencodeClipboardAccept` (com
     `navigator.clipboard` sintético) com `notEncrypted` devolve o mesmo
     retorno e a mesma linha crua.
  3. `notEncrypted mantém a linha crua nos dois idiomas ...`: `i18n.text` na
     linha prefixada devolve a linha crua em pt-BR e en e `logEntryLine` a
     preserva; a chave-cabo marcada sozinha traduz nos dois idiomas; a UI
     `freeModels.save.noVault` resolve nos dois catálogos e difere de
     `err.opencode.notEncrypted`.
- `summa-nativo/fase-1/PARIDADE.md` (+14 linhas, item 4 / L281): nota datada
  19/12 registra **diferença aceita** (Duet 19/12): só a linha do `desk.log`
  `chave não guardada: \uE000err.opencode.notEncrypted` em guarda defensivo
  inalcançável pelo cofre do SO (sem blob/cifra em disco; outcomes
  `ok`/`badKey`/`vaultUnavailable`), e a UI mostra o mesmo
  `freeModels.save.noVault`; `[~]` mantido nesta fatia, `[x]` com linha no
  MARCO só após o merge (orquestradora).

## Vermelho → verde

- **Vermelho (mapa removido):** removi temporariamente
  `notEncrypted: '\uE000err.opencode.notEncrypted'` de
  `casca-real/provedores-shim.mjs:70-74` (restaurado em seguida;
  `git status` limpo no shim) e rodei
  `node --test tests/casca-logs-provedores.test.mjs` → `exit=1`,
  `tests 27 / pass 24 / fail 3`; os três testes novos falharam com
  `actual: 'chave não guardada: \uE000err.opencode.vaultUnavailable'` ×
  `expected: 'chave não guardada: \uE000err.opencode.notEncrypted'`.
- **Verde:** `node --test tests/casca-logs-provedores.test.mjs` →
  `tests 27 / pass 27 / fail 0`.

## Gates (em `summa-nativo/tauri`, saída exata)

- `git diff --check`: ok.
- `npm run check`: `sintaxe ok em 680 arquivos`; `guarda-sementes: ok — ...
  57 entrada(s) na allowlist ... 196 declarações no módulo travado`.
- `npm test`: `tests 2026` / `suites 9` / `pass 2023` / `fail 0` /
  `skipped 3`.
- `npm run verify:fidelidade`: `673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu)`.
- `npm run test:tear`: `200/200 passed, 0 failed (2400 steps)`.

## Citações 1.5.3 × porte

- 1.5.3 `desk/opencode-key-store.cjs:105-114`: `:107` badKey, `:108`
  vaultUnavailable, `:109-110` `cipher.encrypt` e guarda
  `!Buffer.isBuffer(blob) || blob.includes(Buffer.from(key, 'utf8'))` →
  `message('err.opencode.notEncrypted')`; `:111` só então grava o blob.
- 1.5.3 `desk/opencode-host.cjs:198-209` (`accept`): `:202` `keyStore.save`,
  `:203` `appendLog('opencode', \`chave não guardada: ${error.message}\`)`,
  `:204` devolve `{ok:false, outcome:'vault', message: message('freeModels.save.noVault'), masked}`;
  `:227-232` `acceptCandidate` (área de transferência) e `:235-247`
  `useAuthFile` passam pelo mesmo `accept`.
- 1.5.3 `desk/src/i18n.mjs:78-79,258-260` + `desk/desk-log.cjs:29` /
  `desk/language-host.cjs:75`: só traduz texto inteiro que começa em U+E000;
  a linha com prefixo mantém a chave crua. `desk/src/log-entry.mjs:76-81`
  preserva o `msg`.
- Catálogos vendorizados do porte batem com a 1.5.3: `casca-real/src/locales/pt-BR.json`
  e `en.json`, `:896` (`err.opencode.notEncrypted`) e `:1431`
  (`freeModels.save.noVault`).
- Porte: `casca-real/provedores-shim.mjs:53-74` (`MENSAGENS_DESFECHO.vault`
  e `MENSAGENS_ERRO_GUARDAR_CHAVE` com `notEncrypted`), `:158-161`
  (`registrarChaveNaoGuardada`), `:248-274` (`aceitarChave`: `:255-259`
  falha do invoke → linha `vaultUnavailable`; `:261-265` qualquer outcome ≠
  `ok` → `vault`/`noVault`; sucesso `:267-273`), `:394-432`
  (`opencodeAuthFileUse`: `:415-419` outcome `vault` loga teste + linha
  crua).
- `notEncrypted` não existe como produtor em `src-tauri/src`: o cofre do SO
  grava direto (`cofre.rs:318-361`; outcomes `ok`/`badKey`/`vaultUnavailable`).

## Lacunas / observações

- `notEncrypted` segue inalcançável pelo cofre do SO no porte; esta fatia só
  fixa mapa/linha/retorno por teste e registra a diferença aceita. `[~]`
  permanece; o `[x]` + linha no MARCO ficam com a orquestradora após o merge.
- Convenção pré-existente do porte mantida: `MENSAGENS_DESFECHO` devolve a
  chave `'freeModels.save.noVault'` sem a marca U+E000 (a 1.5.3 devolve
  `message()` marcado), registrada em `RESULTADO-DESKLOG-CHAVE-OPENCODE.md`;
  não alterada aqui (test-only). A UI resolve o texto pelo catálogo nos dois
  idiomas.
- Sem execução do app, captura, Keychain/Secret Service/Credential Manager
  reais ou Rust (nada de Rust mudou). Sem run de CI no commit deste relatório
  (`[skip ci]`): o topo verificado é `845f5bb0`.
- O vermelho foi provado contra a remoção temporária do mapa no shim
  (restaurado antes do commit); não há correção de app nesta fatia, por ser
  test-only.
