# Foto do celular — estados travados extras (phone-estados-recaptura)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/phone-estados-recaptura`,
branch `t3/phone-estados-recaptura`, base `cce99d9e`. Sem abrir o app, sem
captura, sem subagentes e sem dados reais; `casca-real/src`, shim, Rust,
`casca.html`, allowlist, guarda, CSP e critérios intocados. Sha final e run no
retorno da entrega. Diff de app: vazio (só scripts/tests/PARIDADE).

## 1. O que foi criado

- `scripts/par-telas/phone-apoio.mjs` — os seis estados do renderer byte-fiel
  (`stateText` de `phone-photo.mjs`), texto pt-BR de `#phone-state`, fluxo
  `{state,count,seen}`, alcance por lado, validador do escopo `#phone-pop` e
  `hashEstadoPhone` (sha256 do contrato de estado).
- `scripts/par-telas/phone-stopped.mjs` — tela do par `stopped` no runner
  existente `capturar-par-tela.mjs`: `plano-congelado` com bounds
  20/40/1191×763 (o viewport medido do phonepar); fiel por CDP (Anexar →
  Foto do celular → Parar); porte por gestos HID (Anexar, seta, Enter,
  Parar); escopo `#phone-pop`; validador delegado.
- `scripts/par-telas/index.mjs` — registro `phone-stopped`;
  `tests/par-telas.test.mjs` — `ESPERADAS` com a tela nova.
- `tests/phone-estados-par.test.mjs` — 5 testes: catálogo/`stateText`,
  alcance/bloqueios, validador (aceita os seis e recusa texto/elementos),
  hashes e a definição da tela.
- `fase-1/PARIDADE.md` — nota da fatia no item Foto por celular; caixa segue
  `[~]` (nada flipado).
## 2. Alcance por estado (1.5.3 alcança os seis)

| estado | fiel | porte | por quê |
|---|---|---|---|
| `waiting` | ok | ok | par existente (`capturar-153-phonepar`/`provar-tauri-phonepar`) |
| `seen` | ok (GET) | **bloqueado** | URL/token só no log da `phonepare`, que despeja o `waiting` antes do GET; a `estrutura` não expõe a URL e não há segundo despejo |
| `received` | ok (POST) | **bloqueado** | receber exige POST na URL/token; mesma ausência de URL/despejo posterior |
| `stopped` | ok | ok | **tela nova**; Parar por CDP (fiel) e clique HID (porte) |
| `expired` | ok (600 s) | **bloqueado** | ociosidade 600 s > teto de 240 s da quiescência da `estrutura`; a `phonepare` despeja antes |
| `error` | **bloqueado** | ok (endereço inválido + gestos) | na fiel `LEARNING_DESK_PHONE_HOST` só vale em `DESK_TEST=1`, onde a janela nasce oculta (`show:!TEST_MODE`) |

Estados bloqueados não viraram tela; ficam declarados em `phone-apoio.mjs` com
motivo nomeado e validador pronto. `error` (fiel) e `seen`/`received`/`expired`
(porte) seguem como lacuna para uma fatia de sonda/app.
## 3. Comandos da orquestradora (captura)

```
cd summa-nativo/tauri
node scripts/capturar-par-tela.mjs phone-stopped claro
node scripts/capturar-par-tela.mjs phone-stopped escuro
```

O runner usa o binário de `SUMMA_PORTE_BIN` (ou a cópia de prova do cache do
`prova-relogio`), a sonda `estrutura` (despejo após 10 s + 2,5 s de quiescência)
e a semente `plano-congelado` nos dois lados. Saída em
`capturas-prova-altura-linha/phone-stopped-<tema>-{fiel,porte,porte-renorm}.json`,
PNGs, `*-estrutural.txt` e `*-estado.json` (hash da semente conferido nos dois
lados). Gestos do porte calculados do layout medido: Anexar (838/634 CSS, +32
da faixa de título), Parar (1107,5/590); a primeira corrida confirma — clique
errado é recusado pelo validador com recebido/esperado.
## 4. Vermelho → verde (saídas reais)

Vermelho antes (`node --test tests/phone-estados-par.test.mjs`):

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../scripts/par-telas/phone-apoio.mjs'
✖ tests/phone-estados-par.test.mjs  ℹ pass 0  ℹ fail 1
```

Verde depois (`node --test tests/phone-estados-par.test.mjs tests/par-telas.test.mjs`):

```
✔ estados: os seis do renderer têm texto igual ao catálogo pt-BR e ao stateText
✔ alcance: só waiting e stopped têm par nos dois lados; os bloqueios nomeiam o que falta
✔ validador: aceita os seis estados e recusa texto/elementos trocados nomeando recebido e esperado
✔ hash: sha256 estável por estado e distinto entre os seis estados
✔ tela phone-stopped: estado travado plano-congelado com o viewport medido e validador do par
ℹ tests 12  ℹ pass 12  ℹ fail 0
```
## 5. Gates (nesta worktree)

- `git diff --check` — 0.
- `npm run check` — sintaxe ok em 638 arquivos; guarda-sementes ok (57 na
  allowlist, 154 declarações no módulo travado).
- `npm test` — **1923 testes, 1920 pass, 0 fail, 3 skipped**; log
  `/tmp/phone-estados-npm-test.log`.
- `npm run verify:fidelidade` — **673 arquivos conferem** com `desk/src`
  v1.5.3 (nenhum byte divergiu).
- `npm run test:tear` — 200/200 (2400 steps); `npm run test:parity` — 3 ok.
- Rust não tocado; sem `cargo test`. Sem captura/Mac suite/comando de app.

## 6. Citações (comportamento do estado)

- 1.5.3 `desk/phone-host.cjs:43` (`STATE_NAME`), `:133-146` (host em memória;
  snapshot), `:156-162` (timer de ociosidade), `:228-253` (start zera a
  sessão), `:259` (Parar/ociosidade usa `EvStop`/`EvIdle`).
- Núcleo Bend `desk/src/generated/phonedrop.core.js:107-129` (`step`: Photo
  → received, Stop → stopped, Idle → expired, Falha → error) e `:95-106`
  (teto/ociosidade de 10 min).
- Renderer byte-fiel `casca-real/src/phone/phone-photo.mjs:59-91`
  (`stateText`/`paint`; vivo = waiting|received; Parar/Ligar de novo),
  `:99-211` (start/stop/evento). Catálogo `src/locales/pt-BR.json:2158-2166`.
- Porte `src-tauri/src/phone.rs:41-96` (`Fluxo`/`step`), `:324-336` (stop
  idempotente), `:390-395` (vigilante de 200 ms). Runner reutilizado:
  `scripts/capturar-par-tela.mjs`, `scripts/par-estrutural.mjs`, e o par
  existente `scripts/capturar-153-phonepar.mjs`/`provar-tauri-phonepar.mjs`.

## 7. Lacunas / limites

- `received`/`seen` no porte: exigem a URL/token; sem sonda nova (ou leitura
  da URL pela `estrutura`) não há estado travado nem despejo posterior — parado.
- `expired` no porte: 600 s de ociosidade não cabem no teto de 240 s; exige
  sonda nova ou relógio no Rust — parado.
- `error` na fiel: `forcedAddress` só em `DESK_TEST=1` (`main.cjs:423`) e nesse
  modo `show:!TEST_MODE` (`main.cjs:181`, janela oculta); exige app/harness
  novo — parado. No porte o caminho existe, mas sem par fiel não entra.
- A tela `phone-stopped` é preparada, não capturada: os gestos do porte são
  derivados da medição do popover (1191×763); se o composer tiver outra altura
  no seed, o Anexar desloca e o validador recusa com recebido/esperado.
- Com 2+ interfaces LAN o popover mostra o seletor de rede e nomes/ordem podem
  diferir fiel×porte; nesta máquina o par do popover mediu uma en0.
- O residual de 1 CAIXA>1px por tema do popover (diferença de motor já aceita
  no `waiting`) pode reaparecer no `stopped`; o comparador usa 1 px e recusa
  acima disso — se ocorrer, é DECISÃO da orquestradora/Duet, sem máscara.
