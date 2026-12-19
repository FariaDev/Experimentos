# Dossiê — `err.opencode.notEncrypted` (item 4 do plano-14 / PARIDADE L281)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/notencrypted-dossie`,
branch `t3/notencrypted-dossie`, base `4931efde`. Análise somente leitura:
nenhum app/shim/Rust/`casca-real/src`/PARIDADE editado; sem abrir app, captura,
build, subagentes ou dados reais. Único artefato: este relatório (docs-only,
commit `[skip ci]`; sem run de CI, sem diff de app, sem vermelho/verde novo).

## 1. Na 1.5.3: quando `save` lança `notEncrypted`

`desk/opencode-key-store.cjs:105-114` (`save(key)`):
- `:107` chave não-string/vazia → `message('err.opencode.badKey')`;
- `:108` `!(await cipher.available())` → `message('err.opencode.vaultUnavailable')`;
- `:109` `const blob = await cipher.encrypt(key);`
- `:110` `if (!Buffer.isBuffer(blob) || blob.includes(Buffer.from(key, 'utf8'))) throw new Error(message('err.opencode.notEncrypted'));`
- `:111` só depois grava `BLOB_MAGIC + blob` em `opencode-key.bin` (`:29-30,98-103`, tmp 0600 + rename).

Logo, `notEncrypted` dispara em duas condições, depois de `encrypt` resolver:
(a) o retorno **não é `Buffer`** (ex.: string, Uint8Array, null); ou (b) o
Buffer retornado **contém os bytes UTF-8 da chave em claro**. A cifra de
produção é `electronCipher(safeStorage)` (`:47-63`): `encrypt` é
`safeStorage.encryptStringAsync` (`:55`, devolve Buffer cifrado) e
`available()` recusa o backend `basic_text` do Linux (`:50-53`, que cai em
`vaultUnavailable` antes de `:109`). Em produção o guarda é defensivo; só uma
cifra injetada em teste (`desk/main.cjs:348`, `TEST_MODE` +
`LEARNING_DESK_SECRET_CIPHER`, passada em `:352`) poderia acioná-lo — e a
1.5.3 não tem teste para `notEncrypted` (`git grep` em `desk`: só o store e os
dois catálogos).

Destino do erro: `desk/opencode-host.cjs:198-209` (`accept`): `:202` chama
`keyStore.save`, `:203` grava `appendLog('opencode', \`chave não guardada:
${error.message}\`)` e `:204` devolve `{ok:false, outcome:'vault',
message: message('freeModels.save.noVault'), masked}`. A mensagem marcada
(U+E000 + chave, `desk/src/i18n.mjs:103-132`) entra no `desk.log` crua porque
`desk-log.cjs:29` → `language-host.cjs:75` → `i18n.mjs:258-260` só traduzem
texto que começa em U+E000 (`:78-79`), e `log-entry.mjs:76-81` mantém o `msg`;
a UI (`free-models.mjs:228-234`) mostra `freeModels.save.noVault`, nunca
`err.opencode.notEncrypted`. Mesmo `accept` em `acceptCandidate`
(`:227-232`) e `useAuthFile` (`:235-247`, `:246`).

## 2. No porte: cofre do SO, sem blob cifrado em disco

- Grava: `cofre.rs:493-500` (`casca_cofre_gravar`) → `gravar_chave_com_cofre`
  (`:365-377`) → `gravar_chave_no_cofre` (`:344-361`). Chave vazia/>400 bytes
  → `badKey` (`:351-353`); senão `guardar_chave_com` (`:318-326`) grava direto
  no cofre do SO (`cofre_gravar` `:245-248` → `chaveiro::gravar`: macOS FFI
  `SecItemAdd` `:153-179`, Linux `cofre/linux.rs:36`, Windows
  `cofre/windows.rs:9`) e cria o marcador **vazio** `opencode-key.salva`
  (`:276,284-288`). Falha do keyring/tarefa → `vaultUnavailable`
  (`:356-359,371-376`). Retorno `CofreGravacao{outcome,masked}` (`:334-338`):
  só `ok`, `badKey` ou `vaultUnavailable`.
- Lê: `chave_para_serve` (`:455-457`) → `chave_para_serve_com` (`:417-453`):
  existência só por `status_do_cofre`/`existe` (`:394-404`), depois
  `cofre_ler` (`:254-257`) → `chaveiro::ler` (`:182-205`); vazio/ilegível →
  log `chave guardada ilegível...` e `\u{E000}err.opencode.keyUnreadable`
  (`:408,443-451`). `status` devolve `••••` genérico (`:467-477`). Não há
  `encrypt`/`decrypt`, `BLOB_MAGIC` nem blob no disco; `opencode-key.bin` só
  aparece na negativa de backup (`copia.rs:225-231`) e nunca é lido pelo porte.
- Por que `notEncrypted` é inalcançável: `notEncrypted` não existe em
  `src-tauri/src` (grep = 0); o cofre do SO recebe a chave em claro e cifra por
  conta própria — não há cifra cujo retorno possa ser não-Buffer ou conter a
  chave. `CofreGravacao.outcome` só sai de `:355` (ok), `:358`/`:374`
  (vaultUnavailable) ou `badKey` (`:352`); testes Rust
  `cofre.rs:1442-1470,1473-1498,1501-1513` só exercitam esses três.
- Shim e UI: `provedores-shim.mjs:70-74` mapeia `notEncrypted` para
  `\uE000err.opencode.notEncrypted`, e `registrarChaveNaoGuardada` (`:158-161`)
  gravaria `chave não guardada: <código>` se Rust devolvesse esse outcome;
  `aceitarChave` (`:248-274`) trata qualquer outcome ≠ `ok` (`:262-265`) e
  devolve `freeModels.save.noVault` (mapa `:61`). `opencodeAuthFileUse`
  (`:394-432`, `:415-419`) loga `vaultUnavailable`: `usar_auth` (`:768-781`)
  colapsa falha de gravação em `vault` (e `:754-756` já barra `badKey`).
- `casca-real/src/*` (intocável): contém a mensagem só nos catálogos
  `src/locales/pt-BR.json:896` e `en.json:896`; `src/study/free-models.mjs:231`
  mostra `text(result.message)` (que é `freeModels.save.noVault` nos dois
  lados: `opencode-host.cjs:204` × `provedores-shim.mjs:265`). Nenhum código
  do renderer produz ou trata o código; não há tela a capturar.

## 3. Custo em fatias, risco e dados reais

| opção | o que muda | custo | risco / dados reais |
|---|---|---|---|
| (A) manter `[~]` + prova de equivalência/aceite formal | só docs (PARIDADE após OK do Duet); mapa do shim fica | baixo (0 fatia de app) | nenhum; não toca cofre/chave |
| (B1) validação `notEncrypted` sem blob | Rust inventa condição sobre a chave; API do cofre não expõe ciphertext | baixo, mas falso (marcaria toda leitura boa) | enganoso; não cria o objeto da 1.5.3 |
| (B2) blob próprio cifrado no cofre | novo formato/cifra em Rust (`cofre.rs` + `cofre/*`), chave-envelope no keyring, escrita/leitura/clear/status, migração, outcome novo, testes shim/Rust 3 SOs | alto (3-5 fatias + revisão de segurança) | alto: troca o cofre real, risco de perda/travamento da chave e duplicidade; contraria B.6 (`PARIDADE.md:1355`) |
| (C) fechar por equivalência formal + mapa defensivo no shim (recomendada) | PARIDADE (após OK) registra o aceite; opcional 1 teste-só do shim fixando o mapa | baixo (0 app; teste opcional micro) | nenhum; sem sonda, sem app, sem chave real |

## 4. DECISÃO PARA O DUET

- **(A) Manter `[~]`** com dono (thread/verificação do porte) e prova de
  equivalência: `notEncrypted` não tem objeto no porte (cofre do SO sem blob;
  outcomes `ok`/`badKey`/`vaultUnavailable`). Custo baixo; exige aceite formal
  do dono/Duet para virar `[x]` ou permanecer `[~]` como ausência aceita.
- **(B) Implementar blob/validação**: B1 não vale (validação sem blob é
  semântica e falsamente disparável); B2 exige reimplementar cifra/cofre e
  migrar chaves reais — custo alto (3-5 fatias, 3 SOs) e risco alto, sem ganho
  visível (a UI mostra `freeModels.save.noVault` nos dois lados). Não
  recomendado.
- **(C) Recomendada**: aceitar a equivalência e fechar (ou manter `[~]` com
  dono) por decisão docs-only do Duet, **sem** tocar app/shim/Rust/PARIDADE
  aqui. O mapa `notEncrypted` em `provedores-shim.mjs:70-74` permanece como
  paridade defensiva de 0 custo; se o Duet quiser o mapa pinado, cabe uma
  fatia test-only mínima em `tests/casca-logs-provedores.test.mjs` (custo
  baixo, sem novo caminho Rust). Não há sonda nem captura de UI possíveis ou
  necessárias.

## 5. Lacunas

- Sem execução de app, Keychain/Secret Service/Credential Manager reais,
  testes ou build (análise read-only). Sem run de CI (commit docs-only
  `[skip ci]`; diff de app: nenhum; sem vermelho/verde novo).
- `err.opencode.notEncrypted` segue sem produtor/teste no porte; existe só no
  mapa do shim (`:73`) e nos catálogos vendorizados (`:896`).
- O aceite/flip de `PARIDADE.md:281` depende do OK do Duet; nada foi alterado.
