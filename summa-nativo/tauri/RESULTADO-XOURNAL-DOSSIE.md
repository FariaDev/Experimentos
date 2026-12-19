# Dossiê — Conferir/Xournal++ (item 14 do plano-14 / PARIDADE L684)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/xournal-dossie`,
branch `t3/xournal-dossie`, base `4931efde`. Somente leitura: nenhum
app/shim/Rust/`casca-real/src`/PARIDADE/scripts editado; sem abrir app, captura,
build, subagentes ou dados reais. Único artefato: este relatório (docs-only,
commit `[skip ci]`; sem run de CI e sem diff de app).

## 1. O que já está provado (arquivo:linha)

- **Captura macOS**: `src-tauri/src/conferir/mundo.rs:149` lista (`CGWindowListCopyWindowInfo`) e `:274` captura; `:379` usa `SCScreenshotManager`; `conferir.rs:260` valida PNG e `:308` devolve dataURL. B.5 (`RESULTADO-B5.md`): dois temas/apps, botão fixo, popover, ⌘⇧C de janela e global, escolha em Configurações, miniatura na bandeja e toast.
- **Captura Windows**: `conferir.rs:361-498` (`EnumWindows` + `PrintWindow(PW_RENDERFULLCONTENT)` + `GetDIBits`); prova de campo no desktop Windows do Devin em `RESULTADO-B11-CAPTURAR-WINDOWS.md:79-103`; o teste nativo é `#[ignore]` no CI (`conferir.rs:652`).
- **Disponibilidade**: `conferir.rs:115-146`; `shim-boot.mjs:708-709` e `:5431-5432`; renderer `state.mjs:276,291,310,316`; testes `tests/casca-b11-conferir-disponibilidade.test.mjs:19,26`.
- **Hosts/ponte conferir-\***: `conferir-shim.mjs:282` (listar), `:305-306` (capturar), `:326-354` (`captureReady`, log `real: listar e capturar`), `:402-422` (atalho global) e `:135` (decisão do Bend); comandos Rust em `conferir.rs:535,557`; menu/atalho em `shim-boot.mjs:1903`; anexação em `chat-conferir.mjs:52`. Testes: `casca-conferir.test.mjs` (11), `casca-b11-menus-conferir.test.mjs` (9), `casca-r12-followup-xournal.test.mjs:22`.
- **Transporte com imagem**: `tests/casca-xournal-id-fio.test.mjs:39-46` fixa `files:[{type:'file',mime,uri}]` (o `url` dava HTTP 400 no serve real) e o id `msg_…`; `tests/casca-xournal-e2e-sonda.test.mjs:91-98` fixa `captureAvailable` real nos três payloads.
- **Ponta a ponta real (16/12, manhã)**: `RESULTADO-XOURNAL-E2E.md` — Xournal++ 1.3.4 real, `.xopp` sintético, modelo grátis custo-zero com imagem, fiel e porte, claro/escuro; chip e resposta ecoando `QUATERNIAO 7429` (4/4).
- **Catálogo real (16/12, noite)**: `RESULTADO-XOURNAL-CAPTURA-REAL.md` (branch `t3/xournal-captura-real`, `12b3a944`, não mesclada): fiel e porte escolheram o mesmo `opencode-go/subq-savant-1.4-free`, chip e prompt; no envio o serve recusou `AI.Error: Invalid credential` do `opencode-go` nos dois lados (a fiel liquidou com `opencode.event.providerAuth`), sem texto de assistente. Não é divergência fiel×porte.
- **Ambitus**: broker/rotas/auth/achatamento/transporte provados com produtor sintético nomeado e TCP cru (`RESULTADO-B11-AMBITUS.md`; `ambitus.rs:259`; `casca-b11-ambitus.test.mjs` 10 e `fake-ambitus-cliente.test.mjs` 5); composição no app lançado e app Ambitus real no poll/Conferir provados na GUI (`RESULTADO-B11-AMBITUS-GUI.md`). A leitura de produção (`shim-boot.mjs:1703`) contra OpenCode real e o envio/leitura de tinta pelo Ambitus real seguem sem prova.
- **Lado fiel**: regra `boot-host.mts:236,239`; pixel em `main.cjs:395` (`screencapture -l`); o helper só lista janelas (`visual-check/windows.swift`) e existe nesta máquina (94072 B, sha256 `76bd21d3…4ce1`); `preparar-fiel-cdp.mjs:106-158` copia o helper para o pai do ref153. O e2e fiel ainda usa fixture (`provar-fiel-xournal-e2e.mjs:94-105`), mas o `screencapture -l` do próprio roteiro funciona (`xournal-sintetico.mjs:127-135`).
- **CI**: `.github/workflows/summa-nativo-tauri-builds.yml:100-125` roda `npm test` nos 3 SOs e `:412-431` roda `cargo test --release`; a captura nativa macOS/Windows não roda no CI (só compila/decisão pura; Windows `#[ignore]`).

## 2. O que bloqueia o quê

**(a) Credencial real do OpenCode Go/Ambitus (Lucas).** Bloqueia o envio ponta a ponta a provedor real (o item em si) e a leitura de tinta de produção contra OpenCode real. Evidência: `RESULTADO-XOURNAL-CAPTURA-REAL.md`; o `auth.json` real ficou intacto (2316 B / `mtime_ns` 1789229617905086667) e não se testou se o login real do Lucas também é recusado hoje. O `opencode-go` recusou a credencial no turno; `opencode` (nemotron) tinha funcionado de manhã no porte. Não há prova de defeito da biblioteca do porte: os dois lados falharam igual. **Não contornar** sem decisão.

**(b) App 1.5.3 instalado/helper do lado fiel — premissa vencida.** O helper existe em `~/Developer/summa/visual-check/windows` e o script que o copia está no HEAD (mergeado). O que falta não é acesso do Lucas: é rodar a montagem do ref153, tirar a fixture e recapturar o Conferir nativo fiel (listar + `screencapture -l`). Custo de 1 fatia de prova; nenhum build do porte. Só a permissão de tela do app isolado pode pedir TCC (limite da B.5).

**(c) Decisão de cortes de Xournal (Lucas).** O ESTADO 18/12 registra manter 1:1 o #2 Conferir Xournal++ e "NÃO mexer em código de Xournal até o Lucas decidir" (`ESTADO.md:5961,5969`). Bloqueia qualquer corte/ensaio; não bloqueia a prova do item. Sem decisão, não se toca em Xournal.

**Subconjuntos prováveis sem credencial/máquina física:**
1. Captura nativa fiel com helper + `screencapture -l` (sem credencial, sem build): fecha a lacuna real "captura nativa no lado fiel"; útil.
2. `lerTintaAmbitus` de produção contra o serve fake (sem credencial): fecha a fiação da tinta, mas não a exigência "contra OpenCode real"; utilidade média.
3. Sonda de credencial na cópia isolada (`/api/model` + turno mínimo com `opencode` grátis/imagem): decide barato se o login copiado ainda serve para o `opencode`, sem build; útil antes de pedir refresh ao Lucas.
4. Fluxo mock/captura genérica: já provado (B.3/B.5/testes); não agrega.

## 3. DECISÃO PARA O DUET

- **(A) Manter `[~]` + roteiro de prova real (docs-only).** Registrar no Roteiro/ESTADO: (1) login válido na cópia isolada (Lucas); (2) rodar `provar-tauri-xournal-e2e` e `provar-fiel-xournal-e2e` nos dois temas com o helper (sem fixture); (3) provar `lerTintaAmbitus` contra OpenCode real e o envio/leitura pelo Ambitus real; (4) anexar evidência e pedir aceite. Custo: 0 fatias de app, 1 docs. Depende de (a).
- **(B) Fatia curta harness-only, sem credencial (recomendada primeiro).** B1: montar o ref153 com `preparar-fiel-cdp.mjs`, usar o helper e remover a fixture do `provar-fiel-xournal-e2e.mjs` (só nesta prova); esperado: #check habilitado e chip da janela do Xournal++ isolado, um ou dois temas. Custo: 1 fatia curta/média, sem build de Rust, sem credencial. B2 opcional: provar `lerTintaAmbitus` de produção contra o serve fake; 1 fatia curta, utilidade média.
- **(B') Sonda de credencial + e2e real com `--modelo` explícito.** Na cópia isolada, ler `/api/model` e fazer um turno mínimo com um grátis+imagem do provedor `opencode` (custo zero, sem dado real); se aceitar, repetir o e2e completo com `--modelo opencode/...` explícito nos dois lados. Não é contornar recusa de modelo: o `opencode-go` recusou **credencial**; a escolha determinística só caiu nele. Custo: sonda curta + 1 fatia média (cópia + build do porte + 2 corridas). Precisa de OK do Duet para mudar a escolha determinística e do mesmo isolamento da fatia anterior; se a sonda falhar, parar e pedir login novo ao Lucas.
- **(C) Implementar/ensaiar corte de Xournal.** **Não recomendado e bloqueado** pelo ESTADO 18/12 (manter #2 e não tocar Xournal até o Lucas decidir). Se autorizado um dia, é 1 fatia média/alta e remove a função; não fecha o item.
- **(D) Aceite formal dividido (docs-only).** Aceitar a metade captura/anexação/protocolo Ambitus e mover "envio real + tinta real" para a lacuna já nomeada **Provedor real** (`PARIDADE.md:1534`, dono chat/produção), fechando ou estreitando o item 14. Custo 0 código; muda o critério do item — só com OK explícito do Duet, não recomendado como atalho.

**Recomendação (mais barata honesta):** B1 → B' (sonda; se verde, e2e real com `--modelo` explícito) → se a sonda falhar, (A) e aguardar o Lucas. Não fazer (C) e não dividir o critério (D) sem pedido do Duet.

## 4. Lacunas desta análise

- Sem execução de app, captura, build, Xournal++, Ambitus, OpenCode ou testes (read-only). Sem run de CI: commit docs-only `[skip ci]` e diff de app nenhum.
- A conclusão sobre (b) corrige a premissa do pedido: o helper está no disco e o script está no HEAD; o que falta é a prova, não o acesso do Lucas.
- Não se mediu se o login real do Lucas é recusado hoje pelo `opencode-go` (proibido ler/copiar `auth.json` aqui); só se sabe que a cópia isolada foi recusada em 16/12 22:xx.
- O item 14 continua `[~]`; nada em PARIDADE/ESTADO foi alterado. O aceite e qualquer mudança de critério são do Duet.
