# Foto do celular — estados seen/received/error no par phonepar (phone-estados-sonda)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/phone-estados-sonda`, branch `t3/phone-estados-sonda`, base `549851c1`. Sha final e run no retorno da entrega. Bloco (B) do Duet: `seen`, `received` e `error` no par `phonepar` existente, dois temas, dados sintéticos/isolados, sem app/Rust/allowlist/guarda/critérios/`casca-real/src`; `casca.html` regenerado 2× (`shim inalterado`, CSP `sha256-n5NvOif0F+hNwpGi0CHFVRZ427PY3qQgpMNSpT8SSu4=`); `expired` (C) não feito; PARIDADE sem flip (`[~]` continua).

## 1. O que mudou (só harness/sonda; produto intocado)

- `casca-real/shim-boot.mjs` (probe `phonepare`, só com `SUMMA_NATIVO_LADO_PROVA=phonepare`): ramo sem QR do `error` (detecta `#phone-restart` visível sem alternar o botão, espera assentar e despeja em `sonda-phonepar`); segundo despejo `sonda-phonepar-2` disparado pelo kept `sonda-phonepar-2-pedido` (canal `casca_ggb_guardados_ler`): espera `casca_phone_status` (`seen` → `waiting/seen`; `received` → `received/count>=1`) e o texto exato de `#phone-state`, assenta e grava `gravado2 b64=...`/`fim2`. Espera do `waiting` intacta (`sonda-phonepar`, `gravado b64=`, `fim`).
- `scripts/capturar-153-phonepar.mjs` (fiel): fases `seen`/`received`/`error` nos dois temas com `DESK_TEST=1` + `LEARNING_DESK_PHONE_HOST=127.0.0.1` (seen/received) ou `192.0.2.1` (TEST-NET-1, error); `--inspect=` + `mostrarJanelaFiel` (`BrowserWindow.getAllWindows()[0].show()`/`isVisible()`, falha = erro nomeado recebido/esperado); GET loopback antes do POST com o JPEG sintético de 24 bytes (`jpeg_sintetico` de `phone.rs:990-1001`); espera status+texto, segundo despejo por CDP, `validarDespejoPhone`, grava `fiel-{tema}-{seen,received,error}.{json,png}`. Fases `popover` (waiting) e `pagina` intactas.
- `scripts/provar-tauri-phonepar.mjs` (porte): mesmas fases com `SUMMA_NATIVO_PHONE_HOST` existente (`hostDaFasePorte`: popover=LAN, pagina/seen/received=`127.0.0.1`, error=`192.0.2.1`); GET/POST loopback; pedido `b64PedidoSegundoDespejo(fase)` em `ggb-kept/sonda-phonepar-2-pedido.kept.json`; lê `sonda-phonepar-2.kept.json`, valida e grava `porte-{tema}-{seen,received,error}.{json,png}`; `error` lê `sonda-phonepar`.
- `scripts/comparar-phonepar.mjs`: `ESTADOS_PHONEPAR` = `popover/pagina/seen/received/error` (10 pares; máscara `<URL-QR>` em texto/attrs e remoção dos descendentes do svg do QR mantidas; recorte `#phone-pop` nos 4 do popover; página inteira). Funções exportadas (`prepararEscopoPhonepar`, `compararParPhonepar`, `recortar`, `apagarUrlQr`) + guarda `ehPrincipal`.
- `scripts/par-telas/phone-apoio.mjs`: `seen`/`received`/`error` com alcance ok nos dois lados (só `expired` bloqueado no porte); helpers `ESTADOS_SONDA_PHONE`, `hostDoSondaPhone`, `resolverTemasPhonepar`, `jpegSintetico`, `exigirUrlLoopback`, `urlDoPost`, `b64PedidoSegundoDespejo`, `validarDespejoPhone`; hashes do contrato: `seen ac2018dbfd8bea93405f3632d72a00c34280bab02b73d8fb00a160b689e06538`, `received 4d54ecf38692714a69460f7c38bb2e59a411f3b0feeb4a89c5d87cc487076637`, `error 3da1e5b0db3582507f47d3dc0f80762d5b4a5c668a15ab3f37e947eb5cfbca37`.
- Testes: `tests/casca-b11-phone.test.mjs` (+1 sonda sem QR/2º despejo/casca.html) e `tests/phone-estados-par.test.mjs` (+4 helpers/validador/comparador/harness/hashes).
- `fase-1/PARIDADE.md`: nota da fatia no item Foto por celular; caixa `[~]` mantida.

## 2. Vermelho → verde (saídas reais)

Vermelho antes (`node --test tests/casca-b11-phone.test.mjs tests/phone-estados-par.test.mjs`):
```
✖ sonda phonepare: ramo sem QR do error e segundo despejo por pedido do harness
  AssertionError [ERR_ASSERTION]: o ramo sem QR registra o estado de erro
SyntaxError: The requested module '../scripts/par-telas/phone-apoio.mjs' does not provide an export named 'CHAVE_PEDIDO_SEGUNDO_DESPEJO'
✖ tests/phone-estados-par.test.mjs
ℹ tests 10  ℹ pass 8  ℹ fail 2
```
Verde depois (mesmos dois arquivos): `ℹ tests 18  ℹ pass 18  ℹ fail 0`. Relacionados
(shim/par-telas/sonda-fonte): `ℹ tests 33  ℹ pass 33  ℹ fail 0`.

## 3. Prova isolada/sintética (sem dados reais, base temporária, sem HID)

- Electron mínimo (fora do app, HOME/TMPDIR/`--user-data-dir` temporários), janela oculta em
  `setActivationPolicy('accessory')` + `app.dock.hide()`, `--inspect=`: `mostrarJanelaFiel`
  devolveu `{"ok":true,"janelas":1,"visiveis":1}` e `gestos.swift <pid> janela` achou
  `1191 763` no `CGWindowList` (valida o `win.show()` pelo inspector sob `DESK_TEST`).
- Fiel 1.5.3 isolada (`node scripts/capturar-153-phonepar.mjs claro`, semente sintética
  `Estudo (B.1)`, base `iso-capturar-153-phonepar-*`, sem gestos HID): popover, página,
  `seen`, `received` e `error` concluíram; `[fiel] janela mostrada pelo inspector:
  {"ok":true,"janelas":1,"visiveis":1}` nos três; PNGs 2382×1526; escopos `#phone-pop`
  expandidos: popover/seen/received 13 linhas (`Esperando o celular…`, `Celular conectado.
  Pode tirar a foto.`, `1 foto recebida`; ids phone-pop, phone-qr, phone-address-row,
  phone-address, phone-state, phone-stop) e error 6 linhas (`Nenhuma rede local encontrada.
  …`; ids phone-pop, phone-state, phone-restart, sem QR). Bases isoladas apagadas;
  artefatos versionados restaurados (`git checkout`) e os 6 arquivos novos removidos (a
  captura final é da orquestradora).
- Porte não rodado: o bundle em cache embute o `casca.html` anterior e não há build Rust
  nesta fatia; o novo shim entra no build da orquestradora.

## 4. Gates (em `summa-nativo/tauri`, suíte do Mac parada)

- `git diff --check`: ok (sem saída).
- `npm run check`: `check: sintaxe ok em 680 arquivos.` / `guarda-sementes: ok — nenhuma
  semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt;
  57 entrada(s) na allowlist conferem; 196 declarações no módulo travado.`
- `npm test`: `ℹ tests 2028  ℹ suites 9  ℹ pass 2025  ℹ fail 0  ℹ cancelled 0  ℹ skipped 3`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.

## 5. Diff do app (sem `casca.html`)

Produto: vazio (`casca-real/src`, `src-tauri`, allowlist, guarda, CSP e critérios intocados).
Fora de scripts/testes só o probe `phonepare` de prova em `casca-real/shim-boot.mjs` (só roda
com `SUMMA_NATIVO_LADO_PROVA=phonepare`; em produção, não executa): diff completo no commit
desta fatia (`git show -- casca-real/shim-boot.mjs`), resumido no item 1.

## 6. Citações 1.5.3 × porte

- 1.5.3 `desk/phone-host.cjs:139-146` (snapshot), `:155-157` (ociosidade), `:171-193` (POST
  `/<token>/photo`, `EvPhoto`, 201 `{ok,count}`), `:211-212` (GET página marca seen/emite),
  `:228-253` (start/bind/EvFail).
- 1.5.3 `desk/main.cjs:90` (`TEST_MODE=DESK_TEST==='1'`), `:173` (accessory/dock hide),
  `:181` (`show:!TEST_MODE`), `:423` (`LEARNING_DESK_PHONE_HOST` só em TEST_MODE).
- Renderer byte-fiel `casca-real/src/phone/phone-photo.mjs:59-66` (`stateText`), `:80-91`
  (`paint`; vivo = waiting|received), `:90-96` (dica de 30 s; seen limpa), `:181-189`
  (`onPhoneEvent`). Catálogo `src/locales/pt-BR.json:2158-2166`.
- Porte `src-tauri/src/phone.rs:128-152` (snapshot), `:242-320` (start/EvFail no bind),
  `:341-357` (`SUMMA_NATIVO_PHONE_HOST`), `:616-628` (GET marca seen/emite), `:702-814`
  (POST/201/eventos), `:990-1001` (`jpeg_sintetico`).
- Sonda existente: `shim-boot.mjs` `sonda-rolagem` (canal kept/ack), `despejarEstrutura`;
  `scripts/par-estrutural.mjs` (`portaLivre`, `congelarMainFiel`), `captura-cdp.mjs`.

## 7. Lacunas / riscos

- Captura final fiel×porte (2 temas) e `comparar-phonepar.mjs` não rodados; a orquestradora
  precisa do build do porte com o `casca.html` novo e roda `capturar-153-phonepar.mjs ambos`,
  `provar-tauri-phonepar.mjs ambos`, `comparar-phonepar.mjs`.
- O par novo pode repetir o residual de 1 CAIXA>1px/tema do popover (métrica de motor já
  aceita no waiting); o comparador não mascara — residual vira DECISÃO.
- Após GET+POST o snapshot é `{state:'received',count:1,seen:true}` (o GET marca seen em
  `phone-host.cjs:211-212`/`phone.rs:616-628`); o contrato visual
  `{state:'received',count:1,seen:false}` de `phone-apoio.mjs` segue válido porque `stateText`
  de received não lê seen (`phone-photo.mjs:61`); o harness espera `count>=1`.
- O JPEG sintético não decodifica em `createImageBitmap`: o renderer mostra o toast de foto
  ilegível fora de `#phone-pop` (mesmo nos dois lados; escopo do comparador é `#phone-pop`).
- `error` no porte só será validado no build novo (ramo sem QR do probe `phonepare`).
- Sem `expired` (C); `seen`/`received`/`error` só viram par fechado após captura/comparador
  da orquestradora e OK do Duet; PARIDADE segue `[~]`.
