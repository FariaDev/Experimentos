# RESULTADO — unidade 1 da loja da conversa principal + checagem do legado lateral (loja-principal-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/loja-principal-fiel` (base `t3/loja-conversas-fiel` `062e7f9e`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-loja-principal-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel nem fotografar janela; sem
rede real; sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `casca-real/estado-shim.mjs`, `scripts/semente-estado-travado.mjs`,
`scripts/guarda-sementes*` e `scripts/estado-travado/` não foram tocados; `casca.html` só pelo
gerador (2 passagens).

## 1. Checagem 0 — lateral legado da 1.5.3 no mesmo arquivo da loja viva

**A fiel não reescreve o descritor ao abrir/retomar/ler.** Evidência (só leitura):
- `sidechat-manager.cjs:465-496` `open()`: lê `readIndex`/`readDescriptorRaw`; se o descritor
  existente casa com escopo/motor, só chama `recover` e `hydrateNativeUncertainty` e retorna
  `payloadFor(entry)` — não há `saveDescriptor` no caminho normal.
- `sidechat-manager.cjs:128-140` `recover()`: só grava (`saveDescriptor`) quando o núcleo muda o
  estado de entrega (`recoversTo`, ex.: `transmitting` → `uncertain`).
- `sidechat-manager.cjs:346-367` `hydrateNativeUncertainty()`: só grava se o descritor nativo
  tinha entrega em voo e ela vira `uncertain`.
- `sidechat-manager.cjs:499-503` `read()` → `resolve()` (`:142-172`): mesmo `recover`/
  `hydrateNativeUncertainty`; sem escrita fora dessas mudanças reais.
- Escritas reais da fiel: `newDescriptor` (`:434-456`) cria um `sc-<uuid>` NOVO (nunca sobrescreve
  o antigo) e `writeIndex` (`:492`); `prompt` (`:611,642,654`), `routeEvent`
  (`:255,262`), `save` rascunho (`:694`), `context` (`:704`) e `markInterrupted` (`:205-214`) só
  então chamam `saveDescriptor`.

**Decisão/correção no porte:** como a fiel não reescreve ao abrir/adotar, o porte agora também não
reescreve. No disco real migrado o lateral legado está no mesmo `sidechats/sc-<uuid>.json` da loja
viva; antes, `adotarLateralLegado` gravava esse mesmo arquivo (trocando `mainSession` absoluto pelo
token do porte) e o índice já na abertura. Agora:
- `loja-lateral.mjs:102-112` `existeDescritorLateral`: consulta `casca_lateral_ler` para o
  `sc-<uuid>.json` vivo.
- `sidechat-shim.mjs:459-481` `salvarDescritor`: quando o adotado estava adiado, a primeira
  gravação real (rascunho, prompt, contexto, recuperação de entrega em voo) persiste o descritor
  e, em seguida, o índice.
- `sidechat-shim.mjs:492-566` `adotarLateralLegado`: se o arquivo legado é o mesmo caminho da loja
  viva (`mesmoArquivo`), registra o adotado em memória (`lateraisAdiados`) e **não** chama
  `gravarDescritorLateral` nem `gravarIndiceLateral`; se o legado está em FS separado (testes com
  legado virtual), mantém o comportamento de adoção própria (arquivo + índice), coberto pelos
  testes existentes.
- Comportamento testado: `tests/casca-loja-conversas-fiel.test.mjs` novo teste
  `lateral legado no mesmo arquivo da loja viva: abrir lê sem regravar até mudança real` — abrir o
  legado não altera um byte de `sidechats/sc-<uuid>.json`, `sidechats/index.json` nem
  `conversations/opencode-<uuid>.json`; `sidechatSave` grava o descritor adotado e o índice; a
  reabertura seguinte usa o adotado com o rascunho salvo.

## 2. Unidade 1 — descritor da conversa principal em `conversations/opencode-<uuid>.json`

- **Novo `casca-real/loja-conversa.mjs` (460 linhas):** espelho puro de
  `readNativeConversation`/`createNativeConversation`/`updateNativeConversation` da fiel
  (`desk/src/agents/conversations.cjs:154-209,230-375`) para a conversa principal:
  - `criarConversaNativa`: campos e ordem de `createNativeConversation`
    (`schemaVersion`, `engine`, `id`, `nativeSessionId: null`, `nativeEstablished: false`,
    `courseId`, `started`, `preview`, opcionais `model`/`effort`/`importedTranscript`/`origin`/
    `handoff` no fim), `JSON.stringify` sem newline na gravação;
  - `validarConversaNativa`/`analisarConversaNativa`: nome gerenciado
    `(opencode|claude)-<uuid>.json`, teto 13 MiB, schema/identidade, `nativeSessionId`
    (`null` ou `ses...`/UUID), `nativeEstablished`, `courseId` (400), `started`, `preview` (4000),
    `model` (400), `effort` (24), `delivery`, `nativeTurns`, `messages` (partes/tetos fiéis),
    `importedTranscript`/`importedPrefixLength`, `origin`, `handoff`;
  - `aplicarPatchConversa`/`atualizarConversaNativa`: só campos permitidos, `null` remove
    opcionais, `nativeSessionId` imutável depois do primeiro `ses_`, `model`/`effort`/`origin`/
    `handoff`/`importedTranscript` validados, patch inválido lança com recebido/esperado e não
    regrava; corrompido não vira conversa;
  - I/O pelos comandos já existentes `casca_conversa_ler`/`casca_conversa_gravar` (Rust
    `conversas.rs`, sem mudança de Rust).
- **`casca-real/apoio-shim.mjs`:**
  - `novaDescricao` (`:591-624`): cria `conversations/opencode-<uuid>.json` antes do POST
    (`courseId` da matéria corrente via `cursoDoPrompt`, `started` da criação, `preview: ''`) e,
    depois do `ses_` do servidor (ou `ses_local_N` no fake), grava `nativeSessionId` no
    descritor via `atualizarConversaNativa` (como o `onSessionId` fiel).
  - `garantirDescritorSessao`/`sincronizarDescritorSessao` (`:528-589`): lê o descritor da sessão;
    sessão antiga do porte sem arquivo ganha o descritor fiel na primeira leitura (não sobrescreve
    descritor existente/corrompido; legado sem arquivo vivo fica no leitor legado); grava
    `nativeSessionId` quando o descritor ainda está com `null`; adota prévia/início/modelo do
    descritor como fonte viva e grava no descritor a prévia do registro quando o descritor ainda
    está vazio (como `onMessages` fiel).
  - `sessaoCorrenteCompleta` (`:626-668`), `openSession` (`:985-1014`) e `exportChat`
    (`:1016-1066`) usam a sincronização; `exportChat` usa as `messages` do descritor quando ele as
    tem (fallback ao histórico do servidor enquanto os turnos não são espelhados, unidades 2–5).
  - O índice `sessions`/`current` continua em `estudo/tutor-sessoes.json`; nenhuma das unidades
    2–5 entrou (sem migrar a loja antiga para o `estado.json`, sem `nativeTurns`/`turnMarks`/`.turn`).
- **`scripts/gerar-shim-casca.mjs`:** embute `loja-conversa.mjs` e remove o novo import de
  `apoio-shim.mjs`; `casca.html` regenerado.

## 3. Vermelho → verde

- **Vermelho (base `062e7f9e` + testes novos, produto intacto):**
  `node --test tests/casca-loja-principal-fiel.test.mjs tests/casca-loja-conversas-fiel.test.mjs`
  → `ℹ tests 10, pass 4, fail 6`, exit 1 (`capturas-loja-principal-fiel/vermelho.txt`).
  Falhas: lateral legado no mesmo arquivo era reescrito ao abrir; conversa principal não criava
  `conversations/opencode-<uuid>.json`; `newSession`/`openSession`/`exportChat` não liam/gravavam o
  descritor; `loja-conversa.mjs` ainda não existia.
- **Verde (produto implementado):** `ℹ tests 10, pass 10, fail 0`, exit 0
  (`capturas-loja-principal-fiel/verde.txt`): descritor fiel criado por `connect`/`newSession`
  (campos/ordem, sem newline, `nativeSessionId` = `ses_` do servidor), descritor da primeira
  conversa intacto ao criar a segunda, `openSession` lê prévia/modelo e grava o `ses_` que faltava,
  `exportChat` lê `messages` do descritor, e o espelho `loja-conversa` valida/atualiza/recusa
  patches inválidos sem regravar.

## 4. Gates

- Testes da fatia: `ℹ tests 10, pass 10, fail 0`, exit 0
  (`capturas-loja-principal-fiel/verde.txt`).
- `npm test` inteiro em bash: `ℹ tests 1036, suites 9, pass 1033, fail 0, cancelled 0, skipped 3`,
  exit 0 (`capturas-loja-principal-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 403 arquivos.`, exit 0
  (`capturas-loja-principal-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, exit 0 (`capturas-loja-principal-fiel/fidelidade.txt`).
- Gerador 2×: `gerador-1.txt` trocou o CSP
  `sha256-Uhisw1VFnds9pzxRcxdyoO3pm5pvDWnR6qBJT2+eoxc=` →
  `sha256-adI5VeupQI9TMJQM9hFLMAf6oiAFVWyG0GlBu3iyMWU=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-adI5VeupQI9TMJQM9hFLMAf6oiAFVWyG0GlBu3iyMWU=)`;
  `shasum -a 256 casca.html` = `452e4835197ceddbfab04dcfaedcfd0af73be06c19b35db77ce0a825ca0e8420`
  (`capturas-loja-principal-fiel/gerador-sha256.txt`).
- Rust: não mudou (reusa `casca_conversa_ler`/`casca_conversa_gravar` de `conversas.rs`); sem
  `cargo test` nesta fatia.
- Sem build `.app` e sem `npm run test:janela` (pedido: a orquestradora roda depois, sozinha).
- `git status` limpo ao fim; commit local sem push.

## 5. O que falta das unidades 2–5 (não entrou aqui)

1. **Unidade 2:** mover `sessions`/`session`/`courseStates` do índice para o estado (equivalente
   ao `desk.json`/`estado.json`), `selecao`/`resumos`/`modelLast`/`modelDefault` no lugar da fiel
   (`model` no descritor), migrar `tutor-sessoes.json` uma vez e apagar a loja antiga e seus
   leitores em `shim-boot.mjs`/`apoio-shim.mjs`/`biblioteca-shim.mjs`/`livre-shim.mjs`/scripts.
   Hoje o índice ainda é `estudo/tutor-sessoes.json`; o descritor já existe ao lado.
2. **Unidade 3:** `nativeTurns`/`turnMarks` no descritor (principal e lateral) e
   `recoverNativeConversation` lendo `delivery`/`nativeTurns`; `appendTurnMark`/`upsertTurnMark`/
   `pruneTurnMarks`.
3. **Unidade 4:** sidecar `<descritor>.turn` (`writeTurnMetadata`/`turnMetadataPatch`/`clear`/
   `pendingMessagesForRecovery`) e limpeza no `updateNativeConversation` (teto 3 MiB); sem espelhar
   `messages`/`delivery` da conversa principal nos turnos ainda.
4. **Unidade 5:** provas/capturas e scripts restantes que leem `tutor-sessoes.json`; suíte Mac.

## 6. Lacunas e observações

- A conversa principal continua com o índice `sessions`/`current` em `estudo/tutor-sessoes.json`
  (unidade 2 fora, como pedido); o descritor em `conversations/opencode-<uuid>.json` já é criado,
  lido e atualizado por `novaDescricao`/`sessaoCorrenteCompleta`/`newSession`/`openSession`/
  `exportChat`.
- `messages`/`delivery` da conversa principal ainda não são espelhados no descritor a cada turno
  (unidades 3–4); por isso `exportChat` usa as `messages` do descritor quando existem (ex.: legado
  ou descritor com histórico) e cai no histórico do servidor quando o descritor ainda não as tem.
  Anexos por referência (`attachment`) no export do descritor não são resolvidos para bytes
  (unidade 4/leitores de mídia).
- Sessões antigas do porte sem descritor ganham o arquivo fiel na primeira leitura (sem
  sobrescrever arquivo existente/corrompido); entradas legadas adotadas pelo leitor legado não
  criam descritor próprio quando ele não existe no FS vivo.
- `loja-conversa.mjs` valida `messages`/`nativeTurns`/`turnMarks` no recorte da unidade 1
  (`turnMarks` não é sanitizado até a unidade 3; `messages` em patch valida o formato já
  normalizado e corta pelos tetos, sem extrair anexos inline até a unidade 4).
- O descritor lateral legado no mesmo arquivo só é regravado na primeira mudança real que a fiel
  também gravaria; o descritor nativo legado só é tocado pela adoção quando faltava/corrompia
  (criação própria) ou por mudança real de canal/entrega.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem capturar janela e sem rede real nesta
  fatia.

Linha datada (17/12/2026): checagem 0 corrigida (fiel não reescreve; porte lê sem regravar até
mudança real) e unidade 1 implementada com descritor em `conversations/opencode-<uuid>.json`;
vermelho 4/6 → verde 10/10, `npm test` 1036/1033/0/3, `check` 403, `fidelidade` 673, gerador 2×
inalterado; commit local sem push.
