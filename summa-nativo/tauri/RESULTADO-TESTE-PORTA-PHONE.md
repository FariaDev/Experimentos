# Resultado: teste-porta-phone — polling com teto no teste do stop da porta

Branch `t3/teste-porta-phone`, base `44f898d536671a4fe54e9c3ad74ff34f64fbfa59`, worktree `/Volumes/Hd 1tb/summa-slices/teste-porta-phone`. Só teste (`phone.rs`, dentro de `#[cfg(test)]`): nenhum código de produção do app, tela, allowlist, `MODULO.txt`, guarda, updater, CSP, critérios, tolerâncias, workflow, `casca-real/src`, `casca.html`, shim ou PARIDADE tocados (PARIDADE sem flip). Sem captura, sem abrir app, sem dados reais, sem `Co-Authored-By`; nenhum `pkill`/`killall`/kill por nome.
**SHA de código/CI:** `de019961f536cba1ac83f1d63c721b08cdb0eb15` — run [`50460037144`](https://github.com/FariaDev/Experimentos/actions/runs/50460037144) (`summa-nativo-tauri-builds`), `headSha` = `de019961f536cba1ac83f1d63c721b08cdb0eb15`, `conclusion: success`; 9/9 jobs verdes (confirmar SHA, dois monitores Linux, notificação Linux, checagem rápida linux/macos/windows, testes linux/macos/windows com `cargo test` release incluído). Este relatório vai em commit próprio `[skip ci]` (correção de tamanho em commit `[skip ci]` seguinte).

## Problema
O teste `phone::test_integracao_http::duplo_start_troca_o_token_e_stop_desliga` falhou 1× no CI macOS (run 50447751895 attempt 1, branch `phone-estados-recaptura`) em `assert!(TcpStream::connect(("127.0.0.1", porta2)).is_err(), "depois do stop a porta não aceita mais")` após `sleep(150 ms)`. `stop()` (`phone.rs:324-339`) chama `fechar_servidor` (`phone.rs:155-160`), que só marca `rodando=false`; a thread aceitadora (`phone.rs:359-381`) aceita non-blocking (`phone.rs:305`), dorme 20 ms e só no ciclo seguinte vê `rodando=false`, sai do laço e solta o listener. Sob carga o sleep fixo de 150 ms pode não bastar: corrida de tempo do teste, não do app (a fiel 1.5.3 fecha o servidor de forma síncrona em `desk/phone-host.cjs:160-169`, `close()`).

## Mudança (diff exato — único arquivo)
```diff
diff --git a/summa-nativo/tauri/src-tauri/src/phone.rs b/summa-nativo/tauri/src-tauri/src/phone.rs
index 824b03c8..705d62aa 100644
--- a/summa-nativo/tauri/src-tauri/src/phone.rs
+++ b/summa-nativo/tauri/src-tauri/src/phone.rs
@@ -848,7 +848,7 @@ mod test_integracao_http {
     use std::io::{Read, Write};
     use std::net::TcpStream;
     use std::sync::{Arc, Mutex};
-    use std::time::Duration;
+    use std::time::{Duration, Instant};
 
     const TOKEN_TESTE: &str = "token-de-teste-123456";
 
@@ -1203,11 +1203,30 @@ mod test_integracao_http {
         let de_novo = estado.stop(false);
         assert_eq!(de_novo["state"], "stopped");
         assert_eq!(estado.status()["state"], "stopped");
-        // A porta fecha (a thread aceitadora percebe em até ~20 ms).
-        std::thread::sleep(Duration::from_millis(150));
+        // A porta fecha quando a thread aceitadora percebe o stop (ciclo de
+        // ~20 ms); sob carga o sleep fixo de 150 ms podia não bastar. Espera
+        // com polling até um teto, continuando a exigir que a porta feche.
+        let inicio = Instant::now();
+        let teto = Duration::from_secs(2);
+        let mut fechou = false;
+        loop {
+            match TcpStream::connect(("127.0.0.1", porta2)) {
+                Err(_) => {
+                    fechou = true;
+                    break;
+                }
+                Ok(_) => {}
+            }
+            if inicio.elapsed() >= teto {
+                break;
+            }
+            std::thread::sleep(Duration::from_millis(20));
+        }
         assert!(
-            TcpStream::connect(("127.0.0.1", porta2)).is_err(),
-            "depois do stop a porta não aceita mais"
+            fechou,
+            "depois do stop a porta não aceita mais: após {:?} (teto {:?}) o connect ainda devolveu Ok (conexão aceita)",
+            inicio.elapsed(),
+            teto
         );
     }
```
O teste continua exigindo que, após o stop, a porta pare de aceitar conexões (agora com polling de 20 ms até o teto de 2 s). Se o teto expirar com `connect` devolvendo `Ok`, falha nomeando tempo decorrido, teto e recebido; nada afrouxado. Demais asserções (estado `stopped`, URL/QR vazios, stop idempotente, token velho 404) intactas; nenhum outro teste alterado.

## Prova vermelho/verde
### Simulação isolada da corrida (harness em scratchpad, fora do repo, sem tocar no app)
Loop aceitador reproduzido (non-blocking + sleep 20 ms, detecção do stop atrasável):
```
antigo, atraso normal (20 ms): VERDE
antigo, atraso simulado 400 ms: VERMELHO -> depois do stop a porta não aceita mais
novo, atraso normal (20 ms): VERDE
novo, atraso simulado 400 ms: VERDE
novo, porta nunca fecha (atraso 3 s > teto 2 s): VERMELHO -> depois do stop a porta não aceita mais: após 2.008079792s (teto 2s) o connect ainda devolveu Ok (conexão aceita)
```
A lógica antiga reproduz o CI (vermelha com detecção atrasada em 400 ms); a nova espera e passa, e continua vermelha (com tempo/teto/recebido na mensagem) se a porta ficar aberta além de 2 s.
### Verde real (local)
- `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml --lib --offline phone` (após a `suite-mac.sh` alheia liberar): `test result: ok. 16 passed; 0 failed; 0 ignored; 0 measured; 531 filtered out; finished in 0.92s` (`phone::test_integracao_http::duplo_start_troca_o_token_e_stop_desliga ... ok`).
- Binário de teste compilado, teste alvo repetido 20×: `duplo_start_troca: 20/20 verdes`.
- `cargo test --lib --offline` completo (mesmo target, via `pesado.sh`): `test result: ok. 546 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 5.01s`.
- Vermelho real no binário do CI não reproduzido (a falha é intermitente e depende de carga); a prova de vermelho é a simulação acima.

## Gates (saída exata, em `summa-nativo/tauri`)
- `git diff --check`: ok (sem saída).
- `npm run check`: `check: sintaxe ok em 656 arquivos.` / `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na allowlist conferem; 163 declarações no módulo travado.`
- `npm test`: `ℹ tests 1976` `ℹ suites 9` `ℹ pass 1973` `ℹ fail 0` `ℹ cancelled 0` `ℹ skipped 3` `ℹ todo 0`.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.

## Citações 1.5.3 × porte
- 1.5.3 `desk/phone-host.cjs:160-169`: `close()` zera `idle`/`token`, anula `server` e chama `old.close()`/`old.closeAllConnections()`; `:255-261`: `stop()` chama `close()`, emite `EvIdle`/`EvStop` e devolve snapshot; `:43`: nomes dos estados (`stopped`).
- Porte `summa-nativo/tauri/src-tauri/src/phone.rs:155-160` (`fechar_servidor`), `:324-339` (`stop`), `:305` (`set_nonblocking(true)`), `:359-381` (loop aceitador com sleep de 20 ms e saída ao ver `rodando=false`), `:1182-1231` (teste alvo; polling em `:1206-1230`).

## Lacunas / riscos
- O vermelho no CI macOS original (run 50447751895) não foi reproduzido localmente; coberto pela simulação com atraso de detecção.
- O teto de 2 s dá folga ampla para o ciclo de ~20 ms; se a thread aceitadora atrasar > 2 s sob carga extrema o teste falha — intencional, pois porta ainda aceitando é falha do requisito.
- Captura/Mac suite não rodadas (por pedido; orquestradora roda). PARIDADE sem flip.
