# RESULTADO — tutor-transporte-fiel: erro estruturado no HTTP do tutor, compactação automática ocupando e delta acumulando

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-transporte-fiel` (base `48cdfc96`), sem push.

Linha datada de progresso (2026-12-17): testes escritos antes da produção;
vermelho npm 4/4 e Rust 18 erros de compilação no HEAD `48cdfc96`; verde npm
4/4 e Rust 13/13 depois da produção.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-http.cjs:60-69` | `unreachable(cause)`: falha de transporte vira `Error(message('err.opencode.unreachable'))` com `uncertain: true`, `notSent: false`, `code` (`'timeout'` quando a causa é `TimeoutError`, senão o `cause.code` ou `''`) e `timeout` booleano; sem casar texto da mensagem. |
| `src/agents/opencode-http.cjs:82-93` | `request`: o `catch` do `fetch` entrega a causa a `unreachable`. |
| `src/agents/opencode-compaction.cjs:131` | `if (port.compactions.current) throw failure('opencode.compact.busy', {}, {notSent: true})` antes do POST `/compact`. |
| `src/agents/opencode-compaction.cjs:66-79` | `CompactionTracker.receive`: sem espera manual chama `onAuto` no fim/falha; a compactação automática emite `compaction_start`/`compaction_delta`/`compaction_end`/`compaction_failed`. |
| `src/agents/opencode-events.cjs:90-92,230-260` | eventos SSE `session.compaction.started/delta/ended/failed` traduzidos para o tracker. |
| `src/agents/opencode-compaction.cjs:74` | `if (type === 'compaction_delta' && typeof payload.text === 'string') waiter.summary += payload.text` — acumula, não sobrescreve. |
| `src/agents/opencode-compaction.cjs:75` | `compaction_end` usa `payload.text` se não vazio; senão o resumo acumulado. |
| `tests/opencode-parsers.test.mjs:79-88` | caso fiel `compaction_delta acumula até o end`: dois deltas viram `'resumo cresce'` no `compaction_end` sem texto. |

## 2. O que mudou no porte (70 linhas adicionadas de produto; 97 linhas no diff de produto, sem testes/`casca.html`/RESULTADO)

- `src-tauri/src/tutor.rs:201-243,248-295,379-392`:
  - `ErroTutorHttp` (`Serialize`) com `code`, `timeout`, `status`
    (`Option<u16>`, `null` nas falhas de transporte) e `message` com o valor
    recebido e o formato esperado, preservando as mensagens anteriores.
  - `ErroTutorHttp::transporte` classifica `TimedOut`/`WouldBlock` como
    `timeout: true` e `code: 'timeout'`; `ConnectionRefused` →
    `ECONNREFUSED`, `ConnectionReset` → `ECONNRESET`,
    `ConnectionAborted` → `ECONNABORTED`, `BrokenPipe` → `EPIPE`; demais
    tipos ficam com `code: ''`, `timeout: false`.
  - `pedido_http` e `casca_tutor_http` passam a devolver
    `Result<_, ErroTutorHttp>` em vez de `String` (rota/base/método inválidos,
    servidor não iniciado, cabeçalho/status ausentes e chunked inválido também
    viram o objeto estruturado).
- `casca-real/tutor-falhas.mjs:85-96`:
  - `erroDeTransporteTutor` lê `timeout`, `code` e `status` do objeto da
    rejeição, sem regex sobre a mensagem; `code` vira `'timeout'` quando
    `timeout === true` ou `code === 'timeout'`, senão o `code` recebido;
    `uncertain: true`, `notSent: false`; `status` só é copiado se numérico.
    A mensagem continua sendo a frase do catálogo (`err.opencode.unreachable`).
- `casca-real/tutor-fake.mjs:521,804-806,873-878`:
  - `compactacaoEmCurso()` = `compactandoAtivo || esperaCompactacao !== null`;
    `compactacaoEmEspera()` e `aguardarCompactacao()` usam o mesmo teste, então
    compactação automática em curso (`compactandoAtivo` ligado por
    `session.compaction.started`) também recusa com `opencode.compact.busy` e
    `{notSent: true}` antes do POST; `ended`/`failed` desligam `compactandoAtivo`.
  - `session.compaction.delta` acumula `esperaCompactacao.texto += dados.text`.
- `casca.html` regenerado pelo gerador (CSP novo; bloco do shim atualizado).
- Testes novos:
  - `tests/casca-tutor-transporte-fiel.test.mjs` (4 casos, 196 linhas):
    1. timeout estruturado (`code: 'timeout'`, `timeout: true`) vira
       `err.opencode.unreachable` com `timeout: true`, `code: 'timeout'`;
    2. campos decidem a classe (`code: 'ECONNREFUSED'`, `timeout: false` com
       a palavra "timeout" no texto) → `timeout: false`, `code: 'ECONNREFUSED'`;
    3. compactação automática em curso recusa `opencode.compact.busy`
       `{notSent: true}` sem POST, e `ended`/`failed` liberam o compact;
    4. dois `session.compaction.delta` + `ended` sem texto devolvem
       `summary: 'Resumo em partes.'`.
  - `src-tauri/src/tutor.rs:751-793`: 3 testes Rust de comportamento
    (`pedido_http` em porta fechada devolve `ECONNREFUSED`/`timeout: false`/
    `status: null` com a mensagem recebida; classificação `TimedOut`/`WouldBlock`
    e serialização `code`/`timeout`/`status`/`message`; rota inválida devolve
    objeto estruturado com o recebido).

## 3. Vermelho / verde (saídas reais, bash, worktree)

Vermelho npm no HEAD `48cdfc96` (teste escrito antes da produção):

```
✖ transporte: erro estruturado de timeout vira code timeout e timeout true sem casar texto
  actual: false, expected: true
✖ transporte: campos decidem a classe, não o texto da mensagem recebida
  actual: true, expected: false
✖ compact: compactação automática em curso recusa com opencode.compact.busy; fim e falha liberam
  actual: 2, expected: 1
✖ compact: session.compaction.delta acumula o resumo no tradutor como a fiel
  actual: { summary: 'em partes.', tokensBefore: 0 }
  expected: { summary: 'Resumo em partes.', tokensBefore: 0 }
ℹ tests 4 / pass 0 / fail 4 / cancelled 0 / skipped 0 / todo 0
```

Vermelho Rust no HEAD `48cdfc96` (`cargo test --manifest-path src-tauri/Cargo.toml --lib test_tutor` pela trava):

```
error[E0277]: `RespostaHttp` doesn't implement `Debug`
error[E0609]: no field `code` on type `std::string::String`
error[E0609]: no field `timeout` on type `std::string::String`
error[E0609]: no field `status` on type `std::string::String`
error[E0609]: no field `message` on type `std::string::String`
error[E0433]: cannot find type `ErroTutorHttp` in this scope
error: could not compile `summa-nativo-tauri` (lib test) due to 18 previous errors; 3 warnings emitted
```

Verde npm do arquivo novo (depois da produção JS):

```
✔ transporte: erro estruturado de timeout vira code timeout e timeout true sem casar texto
✔ transporte: campos decidem a classe, não o texto da mensagem recebida
✔ compact: compactação automática em curso recusa com opencode.compact.busy; fim e falha liberam
✔ compact: session.compaction.delta acumula o resumo no tradutor como a fiel
ℹ tests 4 / pass 4 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 258.115917
```

Verde Rust (depois da produção Rust):

```
running 13 tests
test tutor::test_tutor::http_recusa_porta_fechada_com_erro_estruturado ... ok
test tutor::test_tutor::http_timeout_classifica_code_timeout_e_serializa_os_campos ... ok
test tutor::test_tutor::http_rota_invalida_recusa_estruturado_com_o_recebido ... ok
test result: ok. 13 passed; 0 failed; 0 ignored; 0 measured; 347 filtered out; finished in 0.00s
```

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-R6EZBTz66qoVfhQ57+ZLrOgSozdrHeNIQv0y262WipU= -> sha256-O2sJEYkYPIPVy2116B01un/r8bRIwZaDh+9ghjqA5RA= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-O2sJEYkYPIPVy2116B01un/r8bRIwZaDh+9ghjqA5RA=)`
- `npm run check`: `check: sintaxe ok em 407 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1058 / ℹ suites 9 / ℹ pass 1055 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 69500.138709`
  (base `48cdfc96`: 1054/1051/0/3; +4 testes novos).
- Rust pela trava (`../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml --lib test_tutor`, `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`, `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`): `13 passed; 0 failed; 347 filtered out` (exit 0).
- Testes adjacentes do compact (`envio`, `erros`, `catalogo`): `9 tests / 9 pass / 0 fail`.
- `casca.html`: `+12 / -10` gerados; `node_modules` permaneceu symlink;
  `package.json`/lock e `casca-real/src` intocados.
- Sem build do app, sem app/fiel, sem rede real, sem dados reais, sem `test:janela`.

## 5. Lacunas honestas

- **`status` do erro estruturado:** nas falhas de transporte o Rust devolve
  `status: null` (não houve resposta HTTP); o shim só copia `status` quando é
  número. Os status HTTP de recusa/aceite continuam vindo no `Ok(RespostaTutorHttp)`.
- **Códigos de transporte mapeados:** o Rust cobre `ECONNREFUSED`,
  `ECONNRESET`, `ECONNABORTED`, `EPIPE` e `timeout`; outros `ErrorKind` ficam
  com `code: ''` (equivalente ao `fetch failed` sem código na fiel).
- **Teste de timeout Rust:** a classificação `TimedOut`/`WouldBlock` é provada
  no teste unitário de `ErroTutorHttp::transporte`; o teste de `pedido_http`
  usa porta loopback fechada (recusa real). Não esperei os 30 s de socket
  parado num teste de integração.
- **`opencode.compact.busy` com automática:** no fiel o teste é
  `compactions.current` (`opencode-compaction.cjs:131`), armado por
  `begin()` no pedido manual; a automática sem espera só dispara `onAuto`
  (`:66-79`). O porte segue o pedido desta fatia e mapeia `compactions.current`
  ↔ `compactandoAtivo`, então a automática em curso também ocupa o `/compact`.
- **Sem prova de app/fiel:** comportamento provado nos testes de nó do shim e
  nos testes Rust; build, execução real do app/fiel e `test:janela` não rodados
  por ordem do pedido.
