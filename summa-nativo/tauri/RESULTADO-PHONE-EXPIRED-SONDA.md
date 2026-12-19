# Foto do celular — estado `expired` no par phonepar (phone-expired-sonda)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/phone-expired-sonda`, branch `t3/phone-expired-sonda`, base `7d55a25d`. Commit de código+testes `78c50b1bbaf5bf1519b578709fb12e54244f754c`; head/CI no retorno. Bloco (C) do Duet 08:2x: `expired` no mesmo par `phonepar` (dois temas, dados sintéticos/isolados), sem app/Rust/allowlist/guarda/critérios/`casca-real/src`/workflow/PARIDADE (`[~]` continua; `expired` só vira coberto após captura/Duet). `casca.html` regenerado 2× (CSP `sha256-0b/szogMjKbkG8DrKPXMFnSYrxedDCiFXbFUgIwze4k=`).

## 1. O que mudou (só harness/sonda; produto intocado)
- `scripts/par-telas/phone-apoio.mjs`: `ESTADOS_SONDA_PHONE` = `['seen','received','error','expired']`; `LIMITE_OCIOSIDADE_MS=700000`; `hostDoSondaPhone('expired')='127.0.0.1'` (loopback); `b64PedidoSegundoDespejo('expired')` = `{estado:'expired', texto:'Desligou depois de 10 minutos sem uso.'}`; `expired` com `alcance {fiel:'ok', porte:'ok'}` e sem `bloqueioPorte`; hash novo do contrato `71d2a61778aded1b3bcb9784118537f6aa0c0db07e09df7cdd868eebcb48f6e6` (hashes de seen/received/error inalterados). O validador não-vivo já aceitava `expired` (sem QR/endereço/Parar; exige `#phone-restart` "Ligar de novo").
- `scripts/capturar-153-phonepar.mjs` (fiel): fase `expired` com `DESK_TEST=1` + `LEARNING_DESK_PHONE_HOST=127.0.0.1`; **sem GET/POST** (pedido válido reinicia o idle por `touch()`); espera `phoneStatus().state==='expired'` e `#phone-state` = texto do catálogo, timeout `LIMITE_OCIOSIDADE_MS`, e despeja/valida/fotografa `fiel-{tema}-expired.{json,png}`; `esperar()` parametrizado por tempo.
- `scripts/provar-tauri-phonepar.mjs` (porte): `hostDaFasePorte('expired')=127.0.0.1` (`SUMMA_NATIVO_PHONE_HOST`); grava o pedido do segundo despejo logo após `gravado b64=` sem GET/POST; espera `gravado2 b64=` com teto `LIMITE_OCIOSIDADE_MS`; valida e grava `porte-{tema}-expired.{json,png}`.
- `scripts/comparar-phonepar.mjs`: `ESTADOS_PHONEPAR` = 6 estados (`popover,pagina,seen,received,error,expired`) × 2 temas = 12 pares; mesma máscara de URL/QR e recorte `#phone-pop`.
- `casca-real/shim-boot.mjs` (só ramo `phonepare` dentro de `sondarProvaPhonePop`): no segundo despejo, `estadoPedido==='expired'` espera o texto de `#phone-state` até 700 s (`LIMITE_OCIOSIDADE_MS`) e confere `casca_phone_status` com `state==='expired'`; `seen`/`received` seguem o caminho anterior (status 30 s + texto 15 s). Diff no §6.
- Testes: `tests/phone-estados-par.test.mjs` (alcance/hash/sonda/validador/comparador/harness para `expired`) e `tests/casca-b11-phone.test.mjs` (+1: ramo `expired` no shim e `casca.html` regenerado).

## 2. Vermelho → verde (saídas reais)
Vermelho antes (`node --test tests/casca-b11-phone.test.mjs tests/phone-estados-par.test.mjs`): `ℹ tests 19 ℹ pass 13 ℹ fail 6`:
```
✖ sonda phonepare: ociosidade do host pinta expired e o segundo despejo espera o estado
✖ alcance: os seis estados têm par nos dois lados no harness; PARIDADE segue [~] até captura/Duet
✖ hash: sha256 estável por estado e distinto entre os seis estados
  actual: 'ec27720a5f7983468459296f916d385f5f6912db82974440c03926dbb0e26ca2' expected: '71d2a617...f6e6'
✖ sonda phonepar: hosts por estado, JPEG sintético, URLs só em loopback e pedido do segundo despejo
✖ comparador phonepar: seis estados×dois temas, máscara URL/QR e recorte #phone-pop
✖ harness phonepar: ...
  Error: sonda phone: recebido estado "expired"; esperado um de seen, received, error
```
Verde depois (mesmos dois arquivos): `ℹ tests 19 ℹ pass 19 ℹ fail 0`. `npm test` completo: `ℹ tests 2034 ℹ pass 2031 ℹ fail 0 ℹ skipped 3`.

## 3. Gates (em `summa-nativo/tauri`; `pgrep -f '[s]uite-mac.sh|[c]apturar-par-pdf'` = nenhum; sem captura/Mac suite)
- `git diff --check`: ok (sem saída).
- `npm run check`: `check: sintaxe ok em 681 arquivos.` / `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na allowlist conferem; 196 declarações no módulo travado.`
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test`: `ℹ tests 2034 ℹ suites 9 ℹ pass 2031 ℹ fail 0 ℹ cancelled 0 ℹ skipped 3`.
- `npm run test:tear`: `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- Rust/app intocados (`git diff --stat -- src-tauri casca-real/src guarda-sementes.mjs PARIDADE.md` vazio) ⇒ sem `cargo test` nesta fatia.

## 4. Prova do gate (grep)
- Liga a sonda: `SUMMA_NATIVO_LADO_PROVA=phonepop|phonepare`. O dispatch do shim lê `invoke('casca_lado_prova')` (default `modo=''`) e só chama `sondarProvaPhonePop` em `modo==='phonepop'` (`shim-boot.mjs:10147`) ou `modo==='phonepare'` (`shim-boot.mjs:10148`); o ramo novo de `expired` está dentro de `sondarProvaPhonePop` (`shim-boot.mjs:9886-10062`), gated pelo modo prova (em produção, nada; fora de `phonepare`, o ramo sem QR/`despejarPar` não muda).
- Allowlist Rust (`janela.rs`, intocado): `casca_lado_prova` lê `SUMMA_NATIVO_LADO_PROVA` (`:37-39`); `MODOS_PROVA` já inclui `"phonepop"` (`:70`) e `"phonepare"` (`:71`); `lado_prova_de` (`:87-95`) devolve vazio para ausente/inválido. Nenhum modo/allowlist novos.
- `git grep -n 'SUMMA_NATIVO_LADO_PROVA'` em `.github/workflows/*`, `scripts/build-macos-assinado.sh`, `scripts/publicar-atualizador.mjs`, `updater-teste/*`, `src-tauri/tauri*.conf.json`, `scripts/*suite*` = **0 ocorrências**; `phonepop|phonepare` nos mesmos = **0 ocorrências**.
- Únicos setters no harness: `scripts/provar-tauri-b11d23phone.mjs:196` (`phonepop`) e `scripts/provar-tauri-phonepar.mjs:284` (`phonepare`).
- `casca-real/src`, `src-tauri`, allowlist, MODULO.txt, guarda, updater, CSP (exceto o hash gerado), critérios, workflow e `PARIDADE.md`: sem diff.

## 5. Citações 1.5.3 × porte
- 1.5.3 `desk/phone-host.cjs:129` (`setTimer=setTimeout`, `main.cjs:415-426` não injeta), `:155-158` (`touch()` e `idle=setTimer(()=>stop('idle'), core.idleMs())`), `:139-146` (snapshot), `:147` (`phone-event`), `:210` (`touch()` em todo pedido válido), `:227-253` (`start`, `:248` `touch()`, `:249` `EvStart`), `:255-261` (`stop('idle')` → `EvIdle`); `desk/src/generated/phonedrop.core.js:82-90` (`EvIdle`→`PhoneExpired(received)`), `:104-106` (`idleMs=600000`).
- Renderer byte-fiel `casca-real/src/phone/phone-photo.mjs:59-66` (`stateText`: `expired`→`phone.state.expired`), `:80-91` (`paint`: não-vivo esconde QR/endereço/Parar, mostra `#phone-restart`, esconde `#phone-hint`), `:181-189` (`onPhoneEvent` repinta no evento). Catálogo `src/locales/pt-BR.json:2158-2166`.
- Porte `src-tauri/src/phone.rs:34` (`IDLE_MS=600000`), `:88-98` (`Idle if running → Expired(received)`), `:115/:216/:314/:401` (`ultimo_pedido=Instant::now()`), `:382-396` (`vigilante` 200 ms: `elapsed>=idle_ms` → `stop(true)`), `:324-339` (`stop(por_idle)` → `EventoFluxo::Idle`), `:613` (`tocar_idle` em pedido válido), `:128-152` (snapshot; sem token `url=''`/`qr=null`), `:818-842` (`casca_phone_start/stop/status`).
- `SUMMA_NATIVO_RELOGIO_PROVA`/gate `prova-relogio` NÃO alcança o idle do host: só congela `Date`/`agora` do renderer (`janela.rs:97-130`, `relogio_prova.rs:23-35`); fiel usa `setTimeout` real e porte usa `Instant` do Rust. Assim `expired` usa a corrida longa (~600 s/lado/tema) já cotada na DECISÃO C, sem variável/flag/Rust novo.

## 6. Diff do shim (`casca-real/shim-boot.mjs`; `casca.html` gerado à parte)
```diff
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -9951,6 +9951,7 @@ async function sondarProvaPhonePop(despejarPar = false, medirFonte = false) {
       registrarReal('sondaPhonePar', `gravado b64=${b64.length} linhas=${despejo.linhas.length}`);
       registrarReal('sondaPhonePar', 'fim');
-      /* Segundo despejo (phone-estados-sonda): depois do GET/POST no host
-         em loopback (seen/received), o harness grava o pedido em
+      /* Segundo despejo (phone-estados-sonda/phone-expired-sonda): depois do
+         GET/POST no host em loopback (seen/received) ou da ociosidade real
+         de 600 s sem pedido válido (expired), o harness grava o pedido em
          sonda-phonepar-2-pedido; espera o status do host e o texto do
          renderer pintarem e despeja o estado atual em sonda-phonepar-2. */
@@ -9961,17 +9962,33 @@ async function sondarProvaPhonePop(despejarPar = false, medirFonte = false) {
         try { pedido = JSON.parse(decodeURIComponent(escape(atob(b64Pedido)))); } catch { pedido = {}; }
         const estadoPedido = String(pedido?.estado || '');
-        const esperarStatus = estadoPedido === 'received'
-          ? (/** @type {any} */ s) => s?.state === 'received' && Number(s?.count) >= 1
-          : (/** @type {any} */ s) => s?.state === 'waiting' && s?.seen === true;
+        const textoEsperado = String(pedido?.texto || '');
         let alcancou = false;
-        const limiteStatus = Date.now() + 30000;
-        while (Date.now() < limiteStatus && !alcancou) {
-          try { alcancou = !!esperarStatus(await invoke('casca_phone_status')); } catch { /* costura ainda subindo */ }
-          if (!alcancou) await new Promise((resolver) => setTimeout(resolver, 200));
+        let pintou = false;
+        if (estadoPedido === 'expired') {
+          /* Ociosidade real do host (1.5.3 `phone-host.cjs:157` com
+             `core.idleMs()` 600000; porte `phone.rs:34,390`): sem GET/POST o
+             host expira sozinho e o renderer pinta o texto de `#phone-state`
+             quando o `phone-event` chega (`phone-photo.mjs:59-65,181-189`);
+             a espera longa cobre os 600 s do host, sem flag nova. */
+          const LIMITE_OCIOSIDADE_MS = 700000;
+          pintou = textoEsperado
+            ? await esperarSonda(() => (document.querySelector('#phone-state')?.textContent || '').trim() === textoEsperado, LIMITE_OCIOSIDADE_MS)
+            : false;
+          let status = null;
+          try { status = await invoke('casca_phone_status'); } catch { status = null; }
+          alcancou = !!pintou && status?.state === 'expired';
+        } else {
+          const esperarStatus = estadoPedido === 'received'
+            ? (/** @type {any} */ s) => s?.state === 'received' && Number(s?.count) >= 1
+            : (/** @type {any} */ s) => s?.state === 'waiting' && s?.seen === true;
+          const limiteStatus = Date.now() + 30000;
+          while (Date.now() < limiteStatus && !alcancou) {
+            try { alcancou = !!esperarStatus(await invoke('casca_phone_status')); } catch { /* costura ainda subindo */ }
+            if (!alcancou) await new Promise((resolver) => setTimeout(resolver, 200));
+          }
+          pintou = textoEsperado
+            ? await esperarSonda(() => (document.querySelector('#phone-state')?.textContent || '').trim() === textoEsperado, 15000)
+            : false;
         }
-        const textoEsperado = String(pedido?.texto || '');
-        const pintou = textoEsperado
-          ? await esperarSonda(() => (document.querySelector('#phone-state')?.textContent || '').trim() === textoEsperado, 15000)
-          : false;
         registrarReal('sondaPhonePar', `estado-2=${estadoPedido || '?'} status=${alcancou ? 'sim' : 'NÃO'} texto=${pintou ? 'sim' : 'NÃO'}`);
         const assentou2 = await esperarPopoverPhoneParAssentar();
```
O diff completo (scripts/testes/casca.html) está em `git show 78c50b1bbaf5bf1519b578709fb12e54244f754c`.

## 7. Comandos da orquestradora (captura final; pendente)
- Build do porte com o `casca.html` novo e, em cada tema: `node scripts/capturar-153-phonepar.mjs ambos` (fiel; `expired` espera ~600 s/tema, teto 700 s), `node scripts/provar-tauri-phonepar.mjs ambos` (porte; ~600 s/tema) e `node scripts/comparar-phonepar.mjs` (12 pares; espera 0 falhas; residual vira DECISÃO). Tudo isolado/sintético ("Estudo (B.1)"; HOME/TMPDIR/user-data/base temporários; host loopback), sem dados reais.

## 8. Lacunas / riscos
- Captura final fiel×porte dos 12 pares não rodada aqui (regra: sem captura/Mac suite); até captura + OK do Duet, `expired` não é coberto e PARIDADE segue `[~]`.
- `expired` depende da ociosidade real (~600 s/lado/tema; 4 execuções ≈ 40 min); o ramo `expired` do shim no porte só será exercitado no build novo (o bundle em cache embute o `casca.html` anterior).
- O par `expired` pode repetir o residual de 1 CAIXA>1px/tema do popover (métrica de motor já aceita no waiting); o comparador não mascara — residual vira DECISÃO.
- Encurtar a espera exigiria costura Rust/app (DECISÃO; não há hoje) — o relógio de prova existente não toca o idle do host.
