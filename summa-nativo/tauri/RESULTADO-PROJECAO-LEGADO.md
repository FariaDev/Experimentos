# RESULTADO — projeção do estado travado cobre os dados legados restantes (projecao-legado)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`, branch
`t3/projecao-legado`, base `t3/projecao-ampla` `bf27954d`. Sem subagentes, sem
stash, sem push, sem trailer, sem build, sem abrir app/fiel, sem rodar captura,
sem rede, sem dados reais; `ESTADO.md`, `PARIDADE.md` e `casca-real/src`
intocados; `node_modules` não foi copiado/instalado. Arquivos de produto
alterados ficaram abaixo de 500 linhas (`projecao.mjs` 481, `nucleo.mjs` 437);
o teste novo `tests/projecao-legado.test.mjs` tem 335 linhas. Produto:
+250/-31 linhas (líquido +219; no teto de ~250).

## 1. Dado → fiel → porte → projeção canônica

Forma canônica comum: JSON com chaves ordenadas pelo `hashEstadoDados`;
arrays ordenados por forma estável; `null` quando o dado não existe; caminho
absoluto não entra (binários por `{nome, sha256}`; caminhos de layout viram
basename/`arquivo` ou ficam na lista de voláteis). As projeções novas são
`free`, `activities`, `sidechats`, `conversations`, `mesaBackup` e `ggb`
(`scripts/estado-travado/projecao.mjs`, ligadas em `nucleo.mjs` nos dois
layouts).

| Dado | Fiel grava (arquivo:linha) | Porte grava (arquivo:linha) | Forma canônica |
|---|---|---|---|
| `free` workspace/sessões | `free/<id>/workspace.json` + `free/<id>/materials/*` (`desk/free-workspace-record.cjs:16-18,100-105,198-200`; `free-workspace-store.cjs:30-38,84-105,112-114`; `free-workspace-materials.cjs:51-58,64-70,112-122,132-141,160-177`); layout em `desk.json` `free` (`free-session-host.cjs:74-88,135-155`; `course-state-host.cjs:92,146`) | `estado.json` `free` `{activeId, sessions, workspaces}` (`casca-real/livre-metodos.mjs:32-38,52-73,299-350`; `shim-boot.mjs:2095-2099,282-287`; Rust `src-tauri/src/lib.rs:784-822`) e `free/<id>/materials/*` por `casca_free_material_gravar` (`src-tauri/src/livre.rs:46-71,74-119,122-132`) | `{activeId, workspaces:[{id,title,draft,materials:[{name,kind,bytes,sha256,arquivo:{nome,sha256}}],pdfDraft,promotion:{status,folderName,courseId,courseName,materials}|null,nativePath,rev,updatedAt,layout:{engine,draft,study,pdfs,pdfRotations (chaves basename),referenceVisible,chatWidth,calcHeight,pdfSplit,ggbBase64}}]}` (workspaces por id; `study`/`pdfs` normalizados como no núcleo) |
| `activities` | `activities/<sha>/index.json`, `docs/<id>-v<v>.json`, `state.json` (`desk/activity-store.cjs:6-11,384,400-401,496-501,561`) | `estudo/activities.json` `{items, states, generations}` (`casca-real/cartao-atividades-shim.mjs:249-251,259-292,306,347`; `casca_estudo_gravar` em `src-tauri/src/estudo.rs:161-163`; nome permitido `:28`) | `{items:[{id,version,hash,generation,toolCallId,pieceCallId?,spec}], states:{"<id>@<v>@<hash>":{values,attempt}}}` (itens ordenados; estado lê `state` aninhado do fiel e direto do porte) |
| `sidechats/` + `index.json` | `sidechats/index.json` e `sidechats/sc-*.json` (`desk/sidechat-store.cjs:81-88,113-114,197-199`; `sidechat-manager.cjs:492,611`) | `estudo/sidechats.json` `{mapping, descriptors, counter}` (`casca-real/sidechat-shim.mjs:25,264,278`; `src-tauri/src/estudo.rs:22-34,161-163`) | `{descritores:[{id,engine,courseId,draft,messages,delivery:{status}|null,context:{refs:[{page,arquivo:{nome,sha256}}],study,digest,key}|null,contextDeliveredKey}], indice:[ids ordenados] \| null}` (descritores ordenados; chaves de sessão do índice fora) |
| `conversations/` (descritores e `.turn`) | `conversations/<engine>-<uuid>.json` (`desk/src/agents/conversations.cjs:64,91-101,230-247,281-374`; escrita `writeDescriptorAtomic` em `:368`) e `.turn` (`conversation-turn.cjs:30,86,171`; `conversations.cjs:372-373`) | `estudo/tutor-sessoes.json` sessions (`casca-real/apoio-shim.mjs:421-439,485-509`; `shim-boot.mjs:5016-5047,5059-5082`; `src-tauri/src/estudo.rs:29,161-163`) | lista ordenada de `{engine,preview,model,effort,nativeEstablished,messages,importedTranscript,importedPrefixLength,origin,handoff:{kind,bytes}|null,delivery:{status}|null,nativeTurns:[{user}],turnMarks:[{turnKey,state,text}]}`; `.turn` é fundido como o `readNativeConversation` fiel (delivery/nativeEstablished/nativeTurns sobrescrevem; `pendingMessages` entram em `messages`; porte mapeia `mensagensLegadas`→`messages`, opcional `turn`/campos equivalentes) |
| `mesa-backup` | `<runtime>/mesa-backup.json` (`desk/study-backup-host.cjs:12`; `desk/src/study-data/backup-config.cjs:12,55,63-70`; `backup-services.cjs:135,195-197`; `main.cjs:270`) | `<casca>/mesa-backup.json` (`casca-real/backup-shim.mjs:75-98`; Rust `src-tauri/src/copia.rs:861-884`) | objeto JSON do arquivo (ausente → `null`); mesmos campos nos dois layouts |
| pack do GeoGebra (`ggb/<id>.b64`) | `<runtime>/ggb/<id>.b64` (`desk/ggb-cache.cjs:17-35`; `src/boot-host.mts:76,130-131`; `course-state-host.cjs:93,129-131,159-160`) | `estado.json` `ggbBase64` (curso ativo; `casca-real/shim-boot.mjs:1243-1252,282-287`; `src-tauri/src/lib.rs:784-822`) e `free.sessions[id].ggbBase64` (`livre-metodos.mjs:283,343`) | lista ordenada `[{id: <curso>, b64}]` (fiel: arquivos `ggb/*.b64`; porte: `{id: cursoId, b64: estado.ggbBase64}` se não for `mesa-free`; `ggbBase64` de sessão livre já entra no `free.layout`) |

### Campos de boot (`CAMPOS_DE_BOOT`)

`studyStats.meta.frozen` continua (`desk/src/study-data/statistics.cjs:359`).
Auditoria desta fatia (com arquivo:linha no comentário do núcleo):

- `conversations[].delivery`, `conversations[].messages`,
  `conversations[].nativeEstablished`, `conversations[].nativeTurns`:
  `recoverNativeConversation` (`desk/src/agents/conversations.cjs:457-475`)
  reescreve `delivery.status` para `uncertain` e funde `.turn` (delivery,
  nativeEstablished, nativeTurns, pendingMessages→messages) no descritor
  quando a sessão é aberta no boot (`desk/course-state-host.cjs:236` →
  `tutor-engine-host.cjs:199-202`). Esses campos saem da comparação declarado ×
  disco e são comparados fiel × porte em `metadadoDoPar`; alterar `.turn` num
  lado invalida o par nomeando `conversations[].messages` (não muda o hash).
  `messages` é cache de exibição do descritor (não persistido no
  `tutor-sessoes.json` do porte).
- `free.workspaces[].nativePath`, `free.workspaces[].rev`,
  `free.workspaces[].updatedAt`: `recoverFreePromotions` do boot
  (`desk/src/boot-host.mts:102` → `desk/free-boot-recovery.cjs:16,26-27` →
  `free-workspace-store.cjs:112-114`) grava `nativePath` e incrementa
  `rev`/`updatedAt` quando o workspace não tinha caminho nativo.

`CAMPOS_VOLATEIS_POR_PROCESSO` (exportado por `nucleo.mjs` →
`semente-estado-travado.mjs`) lista explicitamente, por dado, os ids/tempos/paths
voláteis removidos da forma canônica (free: `createdAt`, `materials[].id/addedAt/path`,
`promotion.token/at/paths`, `layout.nativePath`; activities: `createdAt`,
`conversationId`, `scopeRef`, `courseId`, `states.*.updatedAt`, índice;
sidechats: `createdAt/updatedAt`, `delivery.id/at`, `context.at/mainSession`,
`mainSession`, `nativePath/claude`, `session`, chaves do índice; conversations:
`id`/uuid do arquivo, `nativeSessionId`, `started`, `delivery.id`,
`nativeTurns[].messageId`, `turnMarks[].at`, `handoff.createdAt`,
`origin.session` e ids/label/path da sessão do porte; `ggb`/`mesaBackup`: vazios).

## 2. Hashes declarados — antes → depois

Presets do módulo (`montarEstadoTravado`, `INSTANTE_CONGELADO_MS`, fiel = porte):

| Preset | Antes | Depois |
|---|---|---|
| `mesa-limpa` | `419adb235f6564c4dd96cc0496b288f01bef89b6f696e3c09f49d4260a5bac62` | `9e907f2d237ce637e1e54d9b98a2ec93d6fb77e0733234629ca54c19b3d28d2a` |
| `plano-congelado` | `15185ba1aa36322d5cdcd0c94b7f6c4ea449ff86ed24b3cf67405d4e87f85684` | `3a572223cc109c05b7670cc312d4a66bfb5c6cbc9e95e54f798ff2ff18f7dfa9` |
| `plano-congelado-vazio` | `dec8dbd489e0dbab28351eb4104ba72c972008e67741be29db0d4c61ee9509b7` | `b3f592678acf448d5a778294498af0f182ea7308915b3eac253893c4adc96ccb` |
| `revisao-b7a` | `1800a7129ea2760dc50047cac62c23754efa1a5722a5b8c116d8a4ce903f4422` | `209e21f7e8712809b04c041a0ebb563d994cb645908be1382db702ee4b81138f` |
| `plano-com-prova-b11f6` | `15aea5c817c2ab28e4ea6601f0d04e3b832791b39824f7f37b93e241f4637319` | `3ec640e6940f6a871d3e09e36c522d43b6a693538e998a1634d93420f4e154b4` |

Pares dos roteiros (`--seco`, tema claro; fiel × porte iguais em cada linha):

| Par | Antes | Depois |
|---|---|---|
| R5MENU | `246ea1232ce423d9b427ad017c4b567f8c34f9b018f28a90854f8216232128da` | `c5cc1ed0edbb9ab8f8f4ff4e797bdba8ed0c61771a18885bf9382688fca80e36` |
| b11sel | `1f82d76fd6122230e35006b3d311473b8cb099dcf8c27a540060936a6ef28bdb` | `b28ff0fe68ff7cffb0c8662b029e573622750053ba97afadd9a62571598514fe` |
| b11f5 (lado) | `0581c6272cc12dceb55d5bc64d0b034567a7a54bb766cd6ecc0e3856351dcccd` | `5d6fdb219eea4b78a231bd44d9e54a229288d33ea24a3d6c31560f812b8faf30` |
| b11f8 (lado) | `0581c6272cc12dceb55d5bc64d0b034567a7a54bb766cd6ecc0e3856351dcccd` | `5d6fdb219eea4b78a231bd44d9e54a229288d33ea24a3d6c31560f812b8faf30` |
| b11f10 (passividade2) | `58328f90783fbce9e43468738aa2ea3c40da3879734a97c598a3b98c81ebb446` | `881bbd17dca4b01c0946f6b09f4b0baa0ea5ec172b35492675a58e422f609572` |
| B7 (Livros) | `bd32d9ed876443a1029b13a999c54a7c5710cea9809cb3c4ac083e18e6d89fe9` | `dc4c2e9f0263e322c1da950c143cea5a94e98bac84c9ad20801a439a9725ffcd` |
| B7#2 / B7a | `8b66895478c0432f6135c84e00c4bfc3c21f6e59df9038fe7e8a99cf30b11cf5` | `de6c2215e7a84da983781f1e5165994d7e0ff8cd39a11ad42797df90063385a3` |
| caderno-anotacoes | `19e77ff2893bd504d5bd4ba4ec252920b35db81d74d06306a23f8c1c2966c395` | `fcb73b52f942d9ada26a877a4507de4af8aec7485f90d22f1749b89f22061813` |
| fullscreen | `9c57582591130cca73a328acd64ecb1b20b8efdb4c5937e9633a4e738bfebb8f` | `c853f6b6e5779d30788bb6ceaebd6e5f90aaeed43ae6f5f84348941d375e9cd7` |

## 3. Testes novos (`tests/projecao-legado.test.mjs`, 6 testes)

Para `free`, `activities`, `sidechats`, `conversations` + `.turn`,
`mesa-backup` e `ggb/<id>.b64`: o mesmo dado lógico nos dois layouts dá o mesmo
hash; alterar só um dado num lado (título de free, estado de activities,
mensagem de sidechat, preview de conversations, backup ou ggb) muda o hash, o
metadado sai inválido e o comparador sai 1 com `ERRO_ESTADO_TRAVADO` nomeando
os dois hashes sem gerar RESULTADO; ordem de chaves (objetos e `.turn`) não
muda o hash; voláteis listados não mudam o hash; campos de boot
(`conversations[].delivery/messages/nativeEstablished/nativeTurns` e
`free.workspaces[].nativePath/rev/updatedAt`) gravados iguais nos dois lados
não mudam o declarado e divergência num lado (inclusive `.turn` pendente)
invalida o par nomeando o campo. `tests/semente-estado-travado.test.mjs` foi
ajustado à lista explícita de `CAMPOS_DE_BOOT` (vermelho real antes do ajuste:
`25 pass / 1 fail`, a asserção antiga `['studyStats.meta.frozen']` contra os
campos novos).

## 4. Gates

- **Vermelho dirigido (antes do ajuste do teste antigo):** `node --test
  tests/semente-estado-travado.test.mjs tests/projecao-ampla.test.mjs
  tests/recaptura-roteiros.test.mjs tests/estado-par-captura.test.mjs` →
  `tests 26 / pass 25 / fail 1` (o teste que fixava `CAMPOS_DE_BOOT` só com
  `studyStats.meta.frozen`).
- **Verde dirigido:** `node --test tests/semente-estado-travado.test.mjs
  tests/projecao-ampla.test.mjs tests/projecao-legado.test.mjs
  tests/recaptura-roteiros.test.mjs tests/estado-par-captura.test.mjs` →
  `tests 43 / pass 43 / fail 0 / skipped 0`, `duration_ms 12895.56`
  (inclui `semente-lote-c` depois da correção de b11follow).
- **`npm run check`:** `check: sintaxe ok em 423 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  216 declarações no módulo travado.` (allowlist sem entrada nova; 62 → 62.)
- **`npm run verify:fidelidade`:** `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- **`npm test` inteiro em bash:** `tests 1133 / suites 9 / pass 1130
  / fail 0 / cancelled 0 / skipped 3 / todo 0`, `duration_ms 65398.244333`,
  `TEST_EXIT=0`.

## 5. Lacunas

- **Sem build/app/captura** (por pedido): os roteiros reais não foram
  exercitados contra Electron/Tauri; boot simulado só em teste de unidade.
- **`.turn`/delivery não persistem no `tutor-sessoes.json` do porte**: o porte
  só guarda `mensagensLegadas`/`importedTranscript` na adoção legada; a
  projeção lê `turn`/`delivery`/`nativeEstablished`/`nativeTurns` opcionais se
  presentes (teste semeia o equivalente), mas um par real com `.turn` em voo
  tende a invalidar por `conversations[].delivery` divergente — detecção
  explícita, não silêncio.
- **Boot `free-boot-recovery` cria descritor novo**: workspace sem `nativePath`
  faz o fiel criar `conversations/opencode-<uuid>.json` (`free-boot-recovery.cjs:26-27`);
  `id`/`started`/`nativeSessionId` são voláteis e `nativePath`/`rev`/`updatedAt`
  estão em `CAMPOS_DE_BOOT`, mas a **entrada nova** no array `conversations` não
  tem campo equivalente em `CAMPOS_DE_BOOT` (semente sem `nativePath` divergirá
  do pós-boot; nenhum preset atual semeia workspace livre sem `nativePath` em
  par travado).
- **Porte lê só as lojas próprias** (`estado.json`, `estudo/activities.json`,
  `estudo/sidechats.json`, `estudo/tutor-sessoes.json`, `mesa-backup.json`);
  diretórios legados copiados na raiz do porte (`activities/`, `sidechats/`,
  `conversations/` somente-leitura via `casca_legado_*`) não são fundidos na
  projeção do porte (o fiel lê os dele). Se um porte migrado só tiver o legado
  na raiz, a projeção do porte verá `null` nessas chaves.
- **`ggb`**: o porte persiste só o snapshot do curso ativo em
  `estado.json.ggbBase64` (além do `ggbBase64` por sessão livre no `free`);
  cache por matéria para cursos não ativos (que a fiel tem em `ggb/<id>.b64`)
  não existe no porte, e o histórico de construções guardadas
  (`ggb-kept/<chave>.kept.json`, `src-tauri/src/ggb.rs:337`) fica fora.
- **`conversations`**: `pi-*.jsonl`, `conversations/attachments/` e anexos não
  entram (pedido: descritores e `.turn`); campos derivados/UI ignorados por
  desenho (`label`, `title`, `bytes`, `heights`, `katex`, `view`).
- **`sidechats`**: chaves do `index.json`/`mapping` (caminho da sessão
  principal) saem; `delivery.id/at` e `context.at` ficam voláteis; `id` do
  lateral é mantido como identidade persistida.
- **`mesa-backup`**: só `<runtime>/mesa-backup.json` (candidato legado
  `desk/backup-config.json` de `backup-config.cjs:12` não é projetado).
- **`npm test` inteiro** rodou na rodada final depois do ajuste de
  `CAMPOS_DE_BOOT` de conversations (saída acima).
