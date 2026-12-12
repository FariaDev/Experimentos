# Resultado B.11 GGB-04-REPREP2 — repreparo do consentimento do pack GeoGebra sobre `d6a2642`

Repreparo (sem merge, sem push) da fatia GGB-04-consentimento sobre
a base atual `d6a2642` (merge de capturas-followup na mainline
`summa-nativo/fase-1`: pares R1/R11/R8, correção preguiçosa do
cartão, allowlist `fimpar`/`histpar`/`notaguard`/`notapar`), na
branch de trabalho `t3/b11-ggb04-reprep2` desta worktree. Só
`summa-nativo/` foi tocado; `casca-real/src/` intacto
(`git diff d6a2642 HEAD -- summa-nativo/tauri/casca-real/`
summa-nativo/tauri/casca.html` vazio) e `verify:fidelidade` 673
abaixo. `summa-nativo/fase-1/ESTADO.md` não foi editado. Nenhum
lançamento de app nesta repreparo: testes unitários/de integração
com diretórios temporários e fixture sintética; a guarda de
isolamento (`scripts/isolamento-captura.mjs`) não foi invocada
porque nada foi lançado — como na prep.

O desenho da fatia, as DECISÕEs, os textos fiéis e os limites de
produto são os da prep, lidos antes do transplante em
`RESULTADO-B11-GGB04.md` (obtenção do pack, GGB-04 original) e
`RESULTADO-B11-GGB04-CONSENTIMENTO.md` na ponta da prep
(`dfa8854`, com o addendum de rebase-prep sobre `caa6f4f`). Este
arquivo registra só o transplante e as provas sobre a base nova.

## Commits transplantados

Cherry-pick sequencial dos 3 commits da prep
(`t3/b11-ggb04-rebase-prep` @ `dfa8854`, sobre `caa6f4f`) sobre
`d6a2642`, nesta ordem, preservando mensagens e autoria:

| Prep (`caa6f4f..dfa8854`) | Reprep (`d6a2642..HEAD`) | Conteúdo |
| --- | --- | --- |
| `fefe8af` | `c19a3a0` | código+testes: `ggb_consentimento.rs`, `ggb_consentimento_testes.rs`, miolo `instalar_pack_producao` em `ggb_pack.rs`, gancho em `lib.rs`, dica em `public/ggb.html` |
| `c24e4a8` | `8d45464` | `RESULTADO-B11-GGB04-CONSENTIMENTO.md` + nota no `PARIDADE.md` (sem caixa) |
| `dfa8854` | `860cb25` | addendum de rebase-prep no mesmo RESULTADO |

Nenhum commit extra de correção foi necessário: o transplante é
código byte-idêntico ao da prep nos arquivos novos/alterados
(`git diff d6a2642 HEAD` = os mesmos 8 arquivos, +869/−22).

## Conflitos e resolução

**Zero conflitos.** Os três cherry-picks aplicaram limpos
(auto-merge nos dois arquivos sobrepostos). A sobreposição entre
a prep (`caa6f4f..dfa8854`) e o avanço da base
(`caa6f4f..d6a2642`) é só `summa-nativo/fase-1/PARIDADE.md` e
`summa-nativo/tauri/src-tauri/src/lib.rs`; `ggb_pack.rs`,
`ggb_pack_testes.rs` e `public/ggb.html` não foram tocados pela
base nova. União conferida depois do transplante,
preservando as duas pontas:

- `lib.rs`: hunks disjuntos. Da fatia — `mod ggb_consentimento`
  (linha 23) e gancho `--geogebra-offline` em `run()` (linhas
  1162–1171). Da base — registro `desklog::casca_abrir_caminho`
  (linha 1427) e allowlist `fimpar`/`histpar`/`notaguard`/
  `notapar` (linhas 1678–1681), intactos. `git diff d6a2642 HEAD
  -- lib.rs` mostra só o acréscimo da fatia (+9 linhas).
- `PARIDADE.md`: auto-merge limpo; `git diff d6a2642 HEAD`
  mostra só a nota da fatia (+22 linhas, sem caixa nova), nada
  da base removido. Esta repreparo acrescenta o adendo com os
  números reais sobre `d6a2642` ao fim da mesma nota (sem caixa;
  a marca `[x]` é da orquestradora no merge).
- `casca.html`/`casca-real/`: a fatia não toca shim nenhum
  (sem regen), e os pares do followup da base (shim-boot,
  cartão preguiçoso, casca.html) seguem intactos — diff vazio
  contra `d6a2642` nos dois caminhos.

## Applet nos dois modos (online/offline do pack consentido)

A decisão online/offline não foi tocada nem pela fatia nem pela
base nova, e o transplante a preserva:

- Decisão: `casca-real/ggb-quadro.mjs:95` — `offline ?
  'mesa-ggb://app/ggb.html' : './ggb.html'` — sem diff em
  `caa6f4f..HEAD`.
- Página: `public/ggb.html` só troca o texto da dica do erro
  offline (linha 126, `npm run geogebra:offline` →
  `summa-nativo-tauri --geogebra-offline`). O carregamento é o
  mesmo nos dois modos: codebase `mesa-ggb://app/pack/HTML5/…`
  e loader local quando offline (linhas 148/154), loader da web
  `https://www.geogebra.org/apps/deployggb.js` quando online —
  linhas sem diff.
- Provas dos dois modos nesta árvore: suíte npm com
  `GGB-05 online: geogebra.org passa…` e `GGB-05 offline
  forçado: nem o geogebra.org sai; mesa-ggb: e data: passam`
  (dentro dos 592/592 abaixo). A prova Rust do modo offline
  (`ggb04` com pack presente servindo entrada+web3d 200 pelo
  protocolo) ficou para a suíte do merge — ver saídas.

**Divergência: nenhuma encontrada.** Nenhuma correção além do
escopo foi feita. Limite honesto: esta repreparo não fez
captura em GUI do applet carregando nos dois modos (a prep
tampouco lançou o app); a afirmação se sustenta no caminho de
decisão byte-intocado + testes nomeados dos dois modos, não em
screenshot. Quem quiser a prova visual roda a captura com a
guarda de isolamento no merge.

## Saídas reais das suítes

Nesta worktree (`node_modules` ausente → `npm ci` rodado, 0
vulnerabilidades; `fsevents` com install-script bloqueado pelo
allowlist de scripts, ambiental). Disco interno no início da
tentativa de cargo: 27.213.576 KiB livres em `/` (piso de
26.214.400 KiB respeitado; a corrida foi morta na trava antes
de concluir, sem escrita nova relevante).

- `npm test` completo (`summa-nativo/tauri`): **592 pass, 0
  fail** (592 testes; log em arquivo). Na prep sobre `caa6f4f`
  eram 569 — a base nova trouxe o followup R12/capturas.
- `npm run verify:fidelidade`: **ok — 673 arquivos** conferem
  com `desk/src` v1.5.3 (nenhum byte divergiu).
- `npm run check`: ok — **251 arquivos** (prep: 237).
- `cargo test ggbconsent` via `comum/pesado.sh` (trava única,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_NET_OFFLINE=true`, saída em arquivo de log): **não
  concluído nesta repreparo**. A corrida travou na trava
  (stall de incremental no HD externo — mesmo sintoma que
  travou a suíte do merge do followup; `rustc` em estado UN
  com ~0,2 s de CPU) e a orquestradora matou a árvore para
  liberar a trava. **A prova de cargo desta fatia é a suíte
  completa do merge da orquestradora** — é lá que os 12 testes
  `ggbconsent_*` (e os 9 `ggb04_*`, complemento do modo offline
  servindo do pack) têm de passar sobre esta árvore. Na prep
  sobre `caa6f4f` eram 12/12 (`ggbconsent`) e 9/9 (`ggb04`)
  verdes; nenhum byte de código mudou no transplante, mas
  verde novo sobre `d6a2642` só o merge afirma.

## Limites

Os limites de produto são os da prep, inalterados por esta
repreparo (detalhe em `RESULTADO-B11-GGB04-CONSENTIMENTO.md`):

1. **Remoção do pack não portada** (lacuna 3 do GGB-04, fora de
   escopo): `--geogebra-offline --remove` só avisa o limite
   (código 2), sem tocar em nada. Dono: fatia de remoção.
2. **Oferta só no terminal**: nenhuma oferta em GUI — como na
   fiel. Quem abre o app sem o pack segue no applet da web sem
   ser perguntado.
3. **Tamanho em disco omitido** do texto de consentimento
   (descompactado do pin 5.4.938.0 não medido); número não
   inventado.
4. **Pin 5.4.938.0** do porte (a URL 5-4-932-1 da fiel responde
   404 hoje).
5. O caminho de produção (pergunta real no TTY + download real)
   **não foi executado** nesta repreparo: a prova é a oferta com
   fakes nomeados + instalação real sobre fixture sintética.
6. Da repreparo: sem captura GUI do applet (ver seção acima);
   os números citados na nota original do PARIDADE (cargo
   178/0/1, npm 551) são os da base `caa6f4f` — valem os desta
   seção sobre `d6a2642`.

## Commits

Três commits transplantados (`c19a3a0`, `8d45464`, `860cb25`)
mais este resultado e o adendo no PARIDADE, locais na branch
`t3/b11-ggb04-reprep2`, sem `Co-Authored-By: Claude`, sem push.
