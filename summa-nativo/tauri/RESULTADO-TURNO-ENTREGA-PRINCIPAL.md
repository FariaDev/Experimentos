# RESULTADO — unidade 5 da loja da conversa: entrega da conversa principal no sidecar `.turn` + Rust compilado (turno-entrega-principal)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turno-entrega-principal` (base `t3/turno-sidecar-fiel` `8475231a`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-entrega-principal.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel nem fotografar janela;
sem rede real; sem build do app; sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`,
`PARIDADE.md`, `casca-real/src`, `casca-real/estado-shim.mjs`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/` e o índice `tutor-sessoes.json` não foram
tocados; `casca.html` só pelo gerador (2 passagens).

## 1. Rust pela trava (primeiro)

- `../comum/pesado.sh cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib conversas`
  a partir de `summa-nativo/tauri`, com `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`
  e `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` (log em
  `capturas-turno-entrega-principal/cargo.txt`).
- Compilou sem correção de produto (`Finished release profile [optimized] target(s) in 8m 25s`,
  11 avisos preexistentes do crate, nenhum de `conversas.rs`). Saída dos testes:
  `running 6 tests` / `test result: ok. 6 passed; 0 failed; 0 ignored; 0 measured; 371 filtered out; finished in 0.03s`,
  exit 0:
  - `conversas::testes::grava_e_le_no_lugar_e_formato_da_fiel`
  - `conversas::testes::recusa_nome_fora_do_padrao_e_json_invalido`
  - `conversas::testes::recusa_link_simbolico_para_fora`
  - `conversas::testes::aceita_sidecar_turn_no_lugar_e_formato_da_fiel` (novo: aceita `.json.turn`
    em `conversations/`, JSON sem newline, ida e volta por `ler_conversa`/`gravar_conversa`, recusa
    `.json.turn.turn` com o esperado incluindo `.json.turn`)
  - `conversas::testes::recusa_turno_acima_de_3_mib_com_o_tamanho_recebido` (novo: leitura de
    `3145729` bytes recusa `com 3145729 bytes; esperado no máximo 3145728 bytes`; gravação recusa
    `recebido 3145729 bytes em ...` com o mesmo teto)
  - `conversas::testes::remove_turno_so_dentro_da_pasta` (novo: remove `<descritor>.json.turn` só
    dentro de `conversations/`, preserva o descritor e um `<descritor>.json.turn` fora da pasta;
    ausente → `false`; recusa `.json.turn`, `../fora`, vazio e nome fora do padrão)
- O código de produto de `conversas.rs`/`lib.rs` já estava correto; a mudança nesta fatia é só o
  bloco de testes novo (52 linhas em `#[cfg(test)] mod testes`).

## 2. Mapa da fiel (`~/Developer/summa/desk`, arquivo:linha)

- `src/agents/conversation-turn.cjs:108-116` `turnMetadataPatch` (overlay de
  `delivery`/`nativeEstablished`/`nativeTurns`, sem `pendingMessages`);
  `:171-196` `writeTurnMetadata`; `:207-218` `appendPendingMessage`; `:284-296`
  `pendingMessagesForRecovery` (identidade de entrega em `:289-295`).
- `src/agents/native-persistence.cjs:52-54` `persistDelivery` →
  `writeTurnMetadata(descriptor, {delivery, nativeEstablished:true no accepted})`;
  `:57-59` `onMessages` → `updateNativeConversation(descriptor, {messages, ...})`;
  `:78-86` `onTurn` → `writeTurnMetadata(descriptor, {nativeTurns})`.
- `src/agents/service.cjs:233-250` `_acceptUser`/`_rememberPendingUser` (`appendPendingMessage`);
  `:446-465` `_deliverPrompt` (`uuid` local, `onTurn` no aceite); `:112` `turn_end` → `flush`
  (`:262-276`) → `onMessages`.
- `src/agents/opencode-adapter.cjs:315-319` `delivery(status,id)` → `persistDelivery`;
  `:331-333` `settleTurn` → `delivery('settled')`; `:355` queda do SSE → `delivery('uncertain')`.
- `src/agents/opencode-delivery.cjs:82-84` aceite → `delivery('accepted')`; `:104` falha de
  transporte → `uncertain`; `:112` recusa (`isRefusal`, `opencode-http.cjs:21,142`: 400/401/404/409)
  → `refused`; `:115` não confirmado → `uncertain`.
- `src/agents/conversations.cjs:200-202` leitura com overlay do `.turn`; `:368-373`
  `writeDescriptorAtomic` + `clearTurnMetadata` + preservação de `pendingMessages` sem `messages`;
  `:457-477` `recoverNativeConversation`.

## 3. O que mudou no porte

Produto (fora testes/capturas/`casca.html`): **176 linhas de diff** (98 do módulo novo + 68 em
`apoio-shim.mjs` + 7 em `shim-boot.mjs` + 3 em `gerar-shim-casca.mjs`), 152 inseridas e 24
removidas; abaixo de ~200.

- **Novo `casca-real/turno-principal.mjs` (98 linhas):** `criarTurnoPrincipal({invoke})` com fila
  serializada (`aguardar`), `entregaPorStatusHttp` (400/401/404/409 → `refused`, resto →
  `uncertain`), `aceitar` (grava `pendingMessages`, depois `delivery:{id,status:'accepted'}` +
  `nativeEstablished:true`, depois `nativeTurns` no sidecar, na ordem dos pontos da fiel),
  `registrarEntrega` (fase `refused`/`uncertain` antes de abrir turno) e `aoEvento` (`message_end`
  do assistente acumula respostas; `agent_settled` grava `delivery` terminal `settled`/`uncertain`
  e chama `atualizarConversaNativa({messages})`, que dobra `delivery`/`nativeEstablished`/
  `nativeTurns` no descritor e limpa o sidecar, como `updateNativeConversation` + `clearTurnMetadata`).
- **`casca-real/apoio-shim.mjs`:** `prompt` e `retryLastTurn` geram o `uuid` local antes do POST
  (mesma identidade de entrega e da fala), gravam o aceite pelo `turnoPrincipal.aceitar`; recusa
  HTTP (409 etc.) grava `refused`, 5xx grava `uncertain`, falha do transporte grava `uncertain` e
  relança; `retry` trunca a base de mensagens antes da última pergunta (como
  `service.cjs:393-405`) e troca a última entrada de `nativeTurns`; `connect`, `openSession`,
  `prompt` e `retryLastTurn` aguardam a fila de gravação antes de reler a loja. `criarMetodosTutor`
  aceita `deps.turnoPrincipal` (ou cria o seu com o `invoke` local para os testes antigos).
- **`casca-real/shim-boot.mjs`:** cria o `turnoPrincipal` e passa cada evento do tradutor
  (`message_end`/`agent_settled`) ao `aoEvento`, logando falha em `turnoPrincipal`; injeta o
  `turnoPrincipal` em `criarMetodosTutor`.
- **`scripts/gerar-shim-casca.mjs`:** embute `turno-principal.mjs` depois de `loja-conversa.mjs`
  (antes de `apoio-shim.mjs`) e remove o import correspondente do shim.
- **Teste existente ajustado:** `tests/casca-turno-sidecar-fiel.test.mjs:391` passa a esperar as
  chaves do sidecar no aceite `['pendingMessages','delivery','nativeEstablished','nativeTurns']`
  (ordem dos pontos da fiel) e confere `delivery.id === pendingMessages[0].uuid`,
  `delivery.status === 'accepted'` e `nativeEstablished === true`.

## 4. Vermelho → verde

- **Vermelho (base `8475231a`, produto intacto em cópia temporária via `git archive HEAD`):**
  `node --test tests/casca-turno-entrega-principal.test.mjs` → `ℹ tests 3`, `ℹ pass 0`, `ℹ fail 3`,
  exit 1 (`capturas-turno-entrega-principal/vermelho.txt`):
  - aceite/conclusão: sem `delivery` no sidecar (`delivery id é o uuid local do turno`);
  - retry com o mesmo texto: a recuperação por conteúdo considera a fala do retry já gravada e
    a descarta — `AssertionError: a fala do retry com o mesmo texto não colide com a anterior
    1 !== 2`;
  - recusa HTTP: sidecar `.turn` nem é criado (`ENOENT` ao ler).
- **Verde (produto implementado):**
  `node --test tests/casca-turno-entrega-principal.test.mjs` → `ℹ tests 3`, `ℹ pass 3`, `ℹ fail 0`,
  exit 0 (`capturas-turno-entrega-principal/verde.txt`): aceite grava `delivery accepted` +
  `nativeEstablished` + `pendingMessages` + `nativeTurns`; conclusão por
  `session.text.delta`/`session.step.ended`/`session.execution.succeeded` grava `settled` e
  `messages` (fala do aluno com `uuid`/`serverId` + resposta do assistente) no descritor e limpa o
  sidecar; retry com o mesmo texto gera nova identidade de entrega, vira `uncertain` na abertura
  com o id novo e preserva as duas falas iguais no descritor; recusa 409 → `refused` e 500 →
  `uncertain`, sem `pendingMessages`.
- Testes anteriores: `casca-turno-sidecar-fiel` 6/6 e `casca-turnos-conversa-fiel` 10/10 verdes
  (ajustada só a expectativa de chaves do sidecar no aceite, registrada acima).

## 5. Gates

- Testes da fatia: `ℹ tests 3, pass 3, fail 0`, exit 0
  (`capturas-turno-entrega-principal/verde.txt`).
- `npm test` inteiro em bash (depois do gerador): `ℹ tests 1055, suites 9, pass 1052, fail 0,
  cancelled 0, skipped 3`, exit 0 (`capturas-turno-entrega-principal/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 409 arquivos.`, exit 0
  (`capturas-turno-entrega-principal/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, exit 0 (`capturas-turno-entrega-principal/fidelidade.txt`).
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`): `gerador-1.txt` trocou o CSP
  `sha256-ePtTgtDrsds7UO1ibLGS7413MAsS/XIbtbcQUKmoPxw=` →
  `sha256-VDIsO4T0lBnuEnpSRLiB7oVJ4HDboPpsoEG4/uXfy5o=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-VDIsO4T0lBnuEnpSRLiB7oVJ4HDboPpsoEG4/uXfy5o=)`;
  `shasum -a 256 casca.html` = `2210c6527dd29588d77a23bd980dc6e5ad3fbb5afc0414f1b6b1a83741459836`
  (`capturas-turno-entrega-principal/gerador-sha256.txt`).
- Rust pela trava: `cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib
  conversas` → `6 passed; 0 failed; ... 371 filtered out`, exit 0
  (`capturas-turno-entrega-principal/cargo.txt`).
- Sem build `.app`, sem `npm run test:janela`, sem abrir app/fiel. Disco livre em `/` ao fim:
  25 GiB (`df -h /`: 228Gi total, 13Gi usados, 25Gi disponíveis).

## 6. Lacunas e observações

- **`messages` do assistente em múltiplos passos com o mesmo id:** o acumulador do
  `turno-principal.mjs` anexa cada `message_end` do assistente como mensagem nova; a fiel
  `_rememberMessage` (`service.cjs:126-140`) funde partes pelo `uuid` quando o mesmo id chega em
  mais de um `message_end`. O caminho exercitado (um `message_end` por passo) está coberto; fusão
  por uuid e imagens marcadas de página (`_attachPendingMarkedImages`) continuam fora desta fatia.
- **Base de mensagens no retry:** o retry usa `registro.messages` do descritor e corta antes da
  última pergunta (como `service.cjs:393-405`); quando o descritor ainda não tem `messages` e só o
  histórico do servidor tem, a base fica vazia e a conclusão grava só o turno novo (o fallback de
  histórico do servidor para `messages` não foi portado).
- **Recusa/incerteza em `abort()`:** o `abort` do shim continua só chamando `/interrupt`; a fase
  terminal vem do evento `agent_settled`/`execution.interrupted` (tratado como `settled`, como
  `opencode-turn-guard.cjs:52-60` + `settleTurn`). Não foi exercitado um cancelamento real de
  ponta a ponta neste teste.
- **Entrega `transmitting`:** a fiel do principal não grava `transmitting` (só o lateral); o shim
  grava `accepted` no aceite, `refused`/`uncertain` antes do aceite e `settled`/`uncertain` na
  conclusão, como `native-persistence.cjs:52-54` e `opencode-delivery.cjs`.
- **Lateral:** continua com o caminho próprio (`sidechat-shim.mjs`); não passou a usar o
  `turnoPrincipal` desta fatia (o pedido é a conversa principal).
- Sem dados reais, sem abrir app/fiel, sem rede, sem build, sem `test:janela`, sem subagentes,
  sem stash, sem push; nenhum arquivo proibido tocado.

Linha datada (17/12/2026): unidade 5 (entrega da conversa principal no `.turn`/descritor e Rust
compilado pela trava) implementada em `turno-principal.mjs` + `apoio-shim.mjs`/`shim-boot.mjs`;
Rust `conversas` 6/6 (3 testes novos de sidecar); vermelho 0/3 (colisão do retry 1 !== 2) → verde
3/3, `npm test` 1055/1052/0/3, `check` 409, `fidelidade` 673, gerador 2× com 2ª passagem
inalterada; commit local sem push.
