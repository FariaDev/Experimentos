# RESULTADO — entrega incerta sem escrita em `tutor-sessoes.json` (`tutor-conversa-meta`)

Data: 2026-12-17 (BRT). Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`,
branch local `t3/resync-tutor-principal`, base `cae2cc7cf6f571c5deb8bd4016b2995346db702a`
(topo antes desta correção). Fiel consultada só em leitura em `~/Developer/summa`,
tag `v1.5.3`.

Linhas datadas de progresso (2026-12-17):
- Fiel 1.5.3 lida: incerteza persiste no descritor `runtime/conversations/opencode-<uuid>.json`
  (campo `delivery.status`), via `native-persistence.cjs:49-50` -> `conversations.writeTurnMetadata`;
  lido de volta na abertura/leitura por `opencode-tutor-host.cjs:159` e `tutor-engine-host.cjs:209`.
- Testes ajustado/novo escritos antes da produção: vermelho 13 testes, 10 passam, 3 falham
  nas três asserções de que a entrega incerta não grava `tutor-sessoes.json`.
- Produção corrigida: `marcarConversaIncertaTutor` só marca o `Set` em memória; verde 13/13;
  `casca.html` regenerado (CSP `sha256-kGyqsi8Y9pkgmtQLtMp9PclFh4xMJ/K8iR+lRU+aF4Y=` ->
  `sha256-RzAus5z3+1ECjz8cYnQsKSc06xG/RIR/YEx7NUAvPs8=`, 3 ocorrências).
- Gates: gerador 2ª execução "shim inalterado"; `npm run check` ok (446 arquivos;
  `guarda-sementes` ok, 62 entradas/148 declarações); `npm test` 1237/1234/0/3 (48,99 s);
  `npm run verify:fidelidade` ok (673 arquivos, 0 byte divergente).

## 1. Fiel 1.5.3: onde e como a marca de entrega incerta é persistida

Descritor: um JSON por conversa em `runtime/conversations/opencode-<uuid>.json`
(`desk/src/agents/conversations.cjs:6-25`, caminho em `:99-101`), com o campo
`delivery?: {id, status: 'transmitting'|'accepted'|'settled'|'uncertain'|'refused'}`
(`:23`; statuses em `desk/src/agents/conversation-turn.cjs:21`, validação `:48-53`).

Escrita:
1. `desk/src/agents/opencode-adapter.cjs:315-317`: `async delivery(status, id)` emite o evento
   e chama `await this.options.persistDelivery?.({id, status})`.
2. `desk/opencode-tutor-host.cjs:139,149`: `nativePersistence({descriptor: live.session, ...})`
   e `persistDelivery: persistence.persistDelivery` passados ao `OpenCodeAdapter` da conversa
   principal (lateral em `:180,196`).
3. `desk/src/agents/native-persistence.cjs:49-51`: `persistDelivery(delivery)` chama
   `conversations.writeTurnMetadata(descriptor, {delivery, ...})` (e `nativeEstablished: true`
   quando `accepted`).
4. `desk/src/agents/conversation-turn.cjs:166-190`: `writeTurnMetadata` grava o sidecar
   `${descriptor}.turn` (`turnMetadataPath`, `:80-82`) atomicamente (`writeJsonAtomic`, `:189`),
   com `next.delivery = {id, status}` (`:169-172`). Na gravação completa do descritor,
   `conversations.updateNativeConversation` copia `delivery` (`conversations.cjs:321-325`),
   grava `runtime/conversations/opencode-<uuid>.json` (`:368`) e apaga/realoca o sidecar
   (`:369-373`); `native-persistence.cjs:52-54` chama `updateNativeConversation` em `onMessages`.
   A leitura comum mescla o sidecar pendente (`conversations.cjs:103-110,201-202`).
5. Quando vira `uncertain`: falha de transporte/HTTP não classificada em
   `desk/src/agents/opencode-delivery.cjs:99-105,115-116` (`port.delivery('uncertain', id)`,
   via `opencode-adapter.cjs:315-317`), e queda do SSE depois do aceite em
   `opencode-adapter.cjs:352-356` (`this.delivery('uncertain', id)`). Na reabertura,
   `conversations.recoverNativeConversation` (`conversations.cjs:452-476`) transforma
   `transmitting`/`accepted` em `uncertain` gravando no descritor (`:463-472`); é chamada no
   `connect` em `opencode-tutor-host.cjs:137`.

Quem lê de volta e quando:
- `desk/tutor-engine-host.cjs:192-210` (`conversationData`, usado por `connect`, `health`,
  `getConfig`, `settings`, etc.): lê `descriptorCache.get(live.session, {messages})` (`:197`),
  sem ponte viva recupera `accepted`/`transmitting` (`:198-201`) e devolve
  `conversationStatus: {uncertain: record?.delivery?.status === 'uncertain' || !!live.bridge?.uncertain,
  invalid: !record}` (`:209`). O cache projeta `delivery` em `descriptor-cache.cjs:6-22` (`:17`).
- `desk/opencode-tutor-host.cjs:159` (e `:201` no lateral) no `connect`:
  `new NativeService({..., uncertain: record.delivery?.status === 'uncertain', ...})`.
  `desk/src/agents/service.cjs:64-65` guarda `this.uncertain`; `:92` também marca em
  `delivery uncertain`/`turn_end uncertain`; recusa `retryLastTurn` (`:386`), troca de controles
  (`:330`) e envio/steer (`:433-434`).
- `desk/src/connect-flight.mjs:160`: ao concluir o connect com
  `result.conversationStatus?.uncertain`, mostra o toast `tutor.uncertainDelivery`.
- `desk/session-handoff-host.cjs:180,217-225`: bloqueia handoff de conversa incerta.

## 2. Correção aplicada

`summa-nativo/tauri/casca-real/shim-boot.mjs:1346-1360` (`marcarConversaIncertaTutor`,
chamada em `:777` e exportada em `:4868`): removida a leitura/escrita da loja
`tutor-sessoes.json` (o `invoke('casca_estudo_gravar', {nome: 'tutor-sessoes.json', ...})`
que ficava em `:1358` do topo anterior). A função ficou síncrona e só faz
`conversasComEntregaIncertaTutor.add(caminho)`. `estadoConversacaoTutor`
(`:1364-1386`) continua lendo a marca em memória e, só para lojas antigas, o
`entrada.delivery?.status === 'uncertain'` (leitura, sem escrita).

Não foi criada persistência em descritor porque esta branch ainda não tem gravador de
descritor da conversa principal: `casca_conversa_gravar`, `loja-conversa.mjs` e
`turno-sidecar.mjs` só existem em `origin/t3/conversa-loja-fiel` (cadeia B); aqui há só o
leitor legado (`casca-real/leitor-legado.mjs`, `leitor-host.mjs`) e as gravações allowlistadas
de `tutor-sessoes.json` pré-existentes (`apoio-shim.mjs:483`, `shim-boot.mjs:1259,5301`).
Nada foi adicionado à allowlist/referência; `casca-real/src`, `ESTADO.md`, `PARIDADE.md` e
sementes ficaram intocados. `casca.html` foi regenerado pelo gerador pelo CSP novo.

**Lacuna registrada:** a marca de incerteza agora vive só em memória
(`conversasComEntregaIncertaTutor`); se o app fechar e reabrir a conversa, ela se perde até
a cadeia B entrar com o descritor `conversations/opencode-<uuid>.json`. A B não traz
`marcarConversaIncertaTutor` (base anterior à fatia 10), então a reconciliação deve ligar
essa marca à gravação de `delivery.status='uncertain'` no descritor (equivalente a
`native-persistence.cjs:49-50` / `conversation-turn.cjs:166-190`).

## 3. Testes (vermelho -> verde, citando a linha fiel)

Teste novo em `tests/casca-tutor-conversa-meta.test.mjs:206`
(`conversationStatus: incerteza não grava tutor-sessoes.json (fiel persiste no descritor
conversations/) e recusa reenvio na mesma abertura`): prepara a sessão já instruída
(`instruida: true`, tirando a escrita legítima de `apoio-shim.mjs:755` do caminho), força
503 no prompt, e exige `tutor-sessoes.json` idêntico (`:230`), zero novos
`casca_estudo_gravar` de `tutor-sessoes.json` (`:231-235`), `conversationStatus.uncertain`
na mesma abertura e recusa do próximo envio. Cita a fiel em `:222-229`
(`desk/src/agents/native-persistence.cjs:49-50`,
`desk/src/agents/conversation-turn.cjs:166-190`,
`desk/opencode-tutor-host.cjs:159`, `desk/tutor-engine-host.cjs:209`).

Testes existentes que exigiam a escrita na loja, antes -> depois:
- `tests/casca-tutor-dialogo-transporte-fiel.test.mjs`: antes `:134` dizia
  "persiste delivery como a fiel" e `:153-155` fazia
  `const loja = JSON.parse(String(cena.estudo.get('tutor-sessoes.json'))); ... assert.equal(atual?.delivery?.status, 'uncertain', 'fase uncertain persistida na entrada existente da loja')`.
  Depois `:134` titula "não grava tutor-sessoes.json", `:139-142` prepara a sessão
  instruída e `:159-165` cita a fiel (`native-persistence.cjs:49-50` etc.) e exige
  `cena.estudo.get('tutor-sessoes.json') === lojaAntes`.
- `tests/casca-tutor-ocupado-recusa.test.mjs`: antes `:198-200` fazia o mesmo
  `assert.equal(atual?.delivery?.status, 'uncertain', 'fase uncertain persiste no descritor da loja')`;
  depois `:190` captura `lojaAntes` antes do 503 e `:199-205` cita a fiel e exige
  `cena.estudo.get('tutor-sessoes.json') === lojaAntes`.
- `tests/casca-tutor-conversa-meta.test.mjs`: o caso anterior (`:243` agora,
  "incerteza de transporte marca uncertain, reabre incerta e não vaza para a nova") seguia
  passando só pela marca em memória na mesma abertura; foi mantido para a reabertura
  same-process/`newSession`/`openSession`.

Vermelho (antes de editar `shim-boot.mjs`; `node --test` nos 3 arquivos):

```
ℹ tests 13
ℹ pass 10
ℹ fail 3
ℹ duration_ms 342.340083
```

As três falhas foram as asserções de loja, com o delta contendo exatamente
`"delivery":{"id":"","status":"uncertain"}` (ex.: `casca-tutor-dialogo-transporte-fiel.test.mjs:165`,
`casca-tutor-ocupado-recusa.test.mjs:205`, `casca-tutor-conversa-meta.test.mjs:230`).

Verde (depois da correção):

```
ℹ tests 13
ℹ pass 13
ℹ fail 0
ℹ duration_ms 3540.163208
```

## 4. Gates (bash em `summa-nativo/tauri`)

- Gerador 2×:
  - 1ª: `gerar-shim-casca: CSP sha256-kGyqsi8Y9pkgmtQLtMp9PclFh4xMJ/K8iR+lRU+aF4Y= -> sha256-RzAus5z3+1ECjz8cYnQsKSc06xG/RIR/YEx7NUAvPs8= (3 ocorrências)`
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-RzAus5z3+1ECjz8cYnQsKSc06xG/RIR/YEx7NUAvPs8=)`
- `npm run check` (exit 0):
  ```
  check: sintaxe ok em 446 arquivos.
  guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
  ```
  (A guarda que reprovava em `tests/guarda-sementes.test.mjs:242` no topo anterior passa agora.)
- `npm test` (exit 0):
  ```
  ℹ tests 1237
  ℹ suites 9
  ℹ pass 1234
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 3
  ℹ duration_ms 48994.106584
  ```
- `npm run verify:fidelidade` (exit 0):
  ```
  verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
  ```

## 5. Não verificado / limites

- Sem abrir app, sem build, sem `npm install`, sem push; só leitura em `~/Developer/summa` (v1.5.3).
- A persistência entre reaberturas do app fica pendente da cadeia B (`conversa-loja-fiel`),
  conforme lacuna acima; não há escrita nova em `tutor-sessoes.json` nem entrada nova em allowlist.
- `casca-real/src` e `node_modules` (symlink) intocados.
