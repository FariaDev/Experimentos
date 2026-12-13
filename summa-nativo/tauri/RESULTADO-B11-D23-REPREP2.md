# RESULTADO B11 — D23 reprep2: host do celular repreparado sobre a `d6a2642`

Repreparo da fatia D23 (host do celular: prep sobre a `932f5a9` +
capturas do par fiel×porte) sobre o tip `d6a2642` (merge do followup
de capturas R1/R11/R8), na worktree
`/Volumes/Hd 1tb/summa-slices/d23-reprep2`, branch
`t3/b11-d23-reprep2`. Sem push, sem recaptura, sem launch do app:
os PNGs vêm dos commits originais. Decisões e limites verbatim dos
RESULTADOS originais (`RESULTADO-B11-PHONE.md`, §7 da prep, e
`RESULTADO-B11-D23-CAPTURAS.md`) — nada reaberto aqui.

## Mapa antigo → novo

| Original (sobre `932f5a9`/`c361f3c`) | Novo (sobre `d6a2642`) |
|---|---|
| `b40c13c` host Rust (`phone.rs` + `phone/`) | `6ff4b5b` (aplicou limpo; `lib.rs` por auto-merge) |
| `2d72943` shim `desk.phone*` + stop de boot | `768138f` (conflito só no `casca.html` gerado) |
| `2094492` RESULTADO do host + nota no PARIDADE | `d89d5b9` (limpo; PARIDADE por auto-merge) |
| `c361f3c` prep (§7 + nota no PARIDADE) | `b97d3ce` (limpo; PARIDADE por auto-merge) |
| `6508a8e` capturas (sonda `phonepop` + par de fotos) | `6f81c3d` (uniões abaixo) |
| `f5cfa94` RESULTADO das capturas + nota datada | `326bada` (limpo) |
| — (novo desta reprep) | `f64da85` testes do followup aceitam `phonepop`/phone REAL |

A cadeia da prep entrou inteira (`932f5a9..c361f3c`): o host ainda
não estava na `d6a2642` (conferido: sem `phone.rs`, sem o teste), e
só o commit `c361f3c` traria o §7 sem a base do arquivo.

## PNGs do par que vieram (sem recapturar)

Os 8 do commit `6508a8e`, em `summa-nativo/tauri/capturas-prova-b11d23phone/`,
todos 2382×1526 conferidos por `sips` nesta worktree:

- `153-claro-phone-popover.png`, `153-claro-phone-pagina.png`
- `153-escuro-phone-popover.png`, `153-escuro-phone-pagina.png`
- `tauri-claro-phone-popover.png`, `tauri-claro-phone-pagina.png`
- `tauri-escuro-phone-popover.png`, `tauri-escuro-phone-pagina.png`

Nenhum launch foi feito nesta reprep (nada de 1.5.3, nada com dados
reais); `scripts/capturar-153-b11d23phone.mjs` e
`scripts/provar-tauri-b11d23phone.mjs` vieram no mesmo commit, com o
`scripts/isolamento-captura.mjs` obrigatório intacto.

## Conflitos e resolução (união em todos)

1. **`casca.html`** (2×: shim `2d72943` e capturas `6508a8e`):
   `--ours` (base do pick) + regeneração com
   `node scripts/gerar-shim-casca.mjs`; segunda passagem
   `shim inalterado` nos dois casos. Nunca editado à mão.
2. **`shim-boot.mjs`** (capturas): a base do followup ganhou as
   sondas `attachpar`/`fimpar`/`histpar`/`notapar` no mesmo ponto
   onde o pick inseria `sondarProvaPhonePop`. Resolução: arquivo da
   base + a função `phonepop` inserida verbatim entre
   `sondarProvaHistPar` e o despacho (conferida byte a byte contra o
   original do `6508a8e`) + ramo `modo === 'phonepop'` no despacho,
   sem perder nenhuma sonda do followup.
3. **`janela.rs`/`lib.rs`** (capturas): allowlist `lado_prova_de`
   por união — modos do followup (`fimpar`, `histpar`, `notaguard`,
   `notapar`, `attachpar`, `attachparimg`) preservados e `phonepop`
   somado ao fim, no padrão e na lista do teste de costura inerte.
4. **Regexes da allowlist nos testes** (`exportwhere`, `fatia15`,
   `openimage` no pick; `attachpar`, `followpar` no commit novo
   `f64da85`): `( \| "phonepop")?` opcional ao fim, mesmo padrão
   que a fatia original usou.
5. **`casca-r12-followup.test.mjs`** (`f64da85`): o phone virou REAL
   pela D23 — o fake do invoke devolve os snapshots fiéis
   `error`/`off`, os logs esperados viram `REAL desk.phone*` e
   `onPhoneEvent` sai da lista de ouvintes sem produtor, no mesmo
   padrão das saídas R7/R9 já registradas no arquivo. Sem isso, a
   suíte tinha 4 falhas (595/599) todas deste ponto.
6. **`PARIDADE.md`**: auto-merge limpo nos três picks que o tocam.
   A nota datada da prova visual segue proposta **sem virar caixa**
   (conferido no diff: nenhum `[x]` novo); a marca é da
   orquestradora no merge, com o par nos dois temas já entregue.

## Provas (números reais desta worktree)

Em `summa-nativo/tauri`: `npm ci` exit 0; `npm test` **599/599 ok,
0 falhas** (log `/tmp/d23-reprep2-npm-test.log`);
`npm run verify:fidelidade` **ok — 673 arquivos conferem** (nenhum
byte divergiu; `casca-real/src/` intocado);
`npm run check` **ok — 255 arquivos**.
`cargo test` via `../comum/pesado.sh`
(`CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`,
`CARGO_INCREMENTAL=0`, log `/tmp/d23-reprep2-cargo-test.log`):
**204 passed; 0 failed; 1 ignored** (205 na lib, exit 0), com os
**14 testes do `phone`** verdes (QR byte-igual ×2 vetores, limpeza
JPEG/PNG, filtro de rede, página/rotas/portão, upload limpo e
recusas, duplo-start, sessão cheia, idle). A trava estava ocupada
pela fila de outras fatias (build release + cargo da editorp2); o
wrapper desta fatia aguardou na fila e rodou quando ela andou —
nenhum processo alheio foi tocado.

## Limites herdados (verbatim dos originais)

1. **A fase página roda em loopback nos dois lados** (hairpin
   LAN→LAN inalcançável neste Mac; popover/QR com o en0 real).
2. **O rótulo da sessão difere entre os lados** (fiel: horário do
   boot real; porte: semente sintética).
3. **Sem celular físico nem câmera real**: página em navegador
   headless na mesma máquina; QR conferido visualmente, não
   escaneado; o fluxo de upload foi provado pelos testes HTTP da D23.
4. **O macOS pode mostrar o diálogo de firewall** no endereço LAN;
   a foto por janela (`screencapture -l`) não o inclui.

`ESTADO.md` não foi tocado. Sem push.
