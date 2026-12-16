# Par estrutural travado do Phone (popover com QR + página do telefone)

Data: 16/12/2026 (fechamento 07:13). Branch `t3/phone-par-estrutural`, base
`69de99a`. Escopo: estados `popover` (QR no ar, `waiting`) e `pagina`
("Foto para a Summa" servida pelo host) × temas `claro` e `escuro`.
Nada em `casca-real/src` foi tocado (`verify:fidelidade` 673 arquivos).

## 1. Método

- **Fiel 1.5.3** (`scripts/capturar-153-phonepar.mjs`): boot real isolado de
  `f1-ref153-base/ref153` (só leitura) com semente sintética `Estudo (B.1)`
  (locale pt-BR, `waiting`), clique real em `#phone-photo`, espera do popover
  assentado (`opacity 1`, sem transform), despejo por CDP e foto da janela
  (`screencapture -l`, 2382×1526). A página servida ao celular (`127.0.0.1`)
  é aberta no viewer Electron isolado 1191×763, aguarda `document.fonts`
  carregado/verificado e o `<h1>`, despeja por CDP e fotografa.
- **Porte Tauri** (`scripts/provar-tauri-phonepar.mjs`): bundle assinado
  copiado para a base isolada, `SUMMA_NATIVO_LADO_PROVA=phonepare` (sonda
  `shim-boot.mjs:7084,7128,7228` clica `#phone-photo`, assenta o popover e
  grava o despejo em `ggb-kept/sonda-phonepar.kept.json`), mesma semente
  mesa-limpa, LAN/loopback idênticos (`127.0.0.1` na página), mesmo viewer
  isolado para a página. Toda abertura passa por `isolamento-captura.mjs`
  (`criarBaseIsolada`/`ambienteIsolado`/`lancarAppIsolado`); nenhum dado real.
- **Comparador** (`scripts/comparar-phonepar.mjs`): recorta `#phone-pop` (11
  linhas no popover) e a página inteira (31 linhas), normaliza base/URL
  efêmera e `font-family`, tira só os descendentes do `<svg>` do QR (módulos
  da URL de cada boot) e compara texto/attrs/estilos/caixas com tolerância
  de 1 px; grava `*-estrutural.txt` e `resumo.json`.
- **Saídas**: `capturas-phone-par-estrutural/` com 8 JSONs, 8 PNGs 2382×1526,
  4 relatórios `*-estrutural.txt`, `resumo.json` e `residual-popover-prova.txt`.
  A cópia temporária `/tmp/phonepar-ref153` (bytes da fiel) e o bundle
  privado `/tmp/phonepar-bundle-privado` foram apagados ao fim.

Viewport/bounds casados: janela 1191×763 CSS (conteúdo 1191×731 + faixa de
título 32); PNG 2382×1526 nos dois lados. No fiel o seed `bounds` passou a
`x:20,y:40` (`capturar-153-phonepar.mjs:210`) porque com `x:0,y:0` o
`placeWindow` da fiel descartava os bounds (Dock à esquerda) e abria 1190×763.

## 2. Antes × depois por estado × tema

| estado × tema | antes (estado 04:46) | depois (final) |
|---|---|---|
| popover × claro | 11 escopo, 1 falha, 1 CAIXA>1px | 11/11, 1 falha, 1 CAIXA>1px (residual de motor provado) |
| popover × escuro | 11 escopo, 1 falha, 1 CAIXA>1px | 11/11, 1 falha, 1 CAIXA>1px (residual de motor provado) |
| pagina × claro | 35 falhas, 1 CAIXA (dump raso de 1 linha no porte) | **31/31, 0 falhas, 0 CAIXA**; PNG difere em **0 pixels** |
| pagina × escuro | 0 falhas, 0 CAIXA (mas PNG com fonte fallback) | **31/31, 0 falhas, 0 CAIXA**; PNG difere em **0 pixels** |

- `resumo` final: 4 pares, 2 falhas (ambas o mesmo span inline do popover),
  2 CAIXA>1px, 0 avisos de métrica. Locale pt-BR nos popovers; en-US nos
  despejos da página (é o `navigator.language` do viewer, texto da página em pt-BR).
- Dumps completos da janela: popover fiel 164 × porte 156 linhas (estado de
  composer/calculadora fora de `#phone-pop`); o escopo recortado é 11 × 11.
- PNG da página (mesmo viewer Electron dos dois lados) via `comparar-capturas`:
  antes 22.890 px diferentes (0,6297%) no claro e 22.864 (0,6290%) no escuro;
  depois **0 diferentes** nos dois temas.

## 3. Causa e correção do defeito de página (CSP)

- **Causa raiz**: a página servida pelo Rust negava fontes e rede por CSP.
  No HEAD, `src-tauri/src/phone.rs:578,612` mandavam
  `default-src 'none'; script-src 'nonce-…'; style-src 'nonce-…'`.
  A fiel (`f1-ref153/ref153/phone-host.cjs:108`, `deCsp`) manda também
  `font-src data:; connect-src 'self'; img-src 'self' blob:; base-uri 'none';
  form-action 'none'; frame-ancestors 'none'`.
- **Efeito medido**: no build pré-correção (`007fa5906a647d441a45d13453c80573`)
  a sonda de carregamento esperou `document.fonts` por 120 s e estourou
  (`/tmp/phonepar-porte-claro6.log`: "página do telefone não completou o
  carregamento no viewer em 120s"); o PNG antigo do porte usava a fonte de
  fallback (largura de tinta do `<h1>` 500 px dev vs 515 px na fiel). Sem
  `connect-src 'self'` o `fetch POST ./photo` e sem `img-src blob:` as
  miniaturas seriam bloqueados no WebKit real.
- **Correção**: `phone.rs:449` `csp_da_pagina(nonce)` devolve a política da
  fiel; usada nas duas páginas (`:588` vencida/404 e `:620` página/200).
  Teste de comportamento em `phone.rs` (`:957,970`, no teste HTTP
  `pagina_rotas_e_portao_do_token`) exige os campos de fonte/upload/miniatura
  nas respostas 200 e 404.
- **Vermelho → verde**: base sem `font-src data:` em `phone.rs`
  (`git show HEAD:… | grep -c` = 0); captura real no build antigo estourou em
  120 s com log acima. Depois do build final `2fa425b1454b5f534b545e10d1e74ec0`
  a captura passou (31/31 linhas, `fonts.status=loaded`) e o PNG da página
  ficou pixel-idêntico à fiel nos dois temas. `cargo test --lib phone`:
  **14 passed; 0 failed** (334 filtrados; 11 warnings só do projeto, 0 novos
  em `phone.rs`).

## 4. Residual CAIXA>1px do popover — diagnóstico e prova

- **Medida nos dois temas**: `span` "Ou digite no navegador do celular:"
  fiel `[831,440,168,15]` × porte `[831,442,168,14]` (dy=2, dh=1);
  texto/largura/estilos normalizados iguais. O pai `.phone-address` é
  `[831,440,302,52]` × `[831,441,302,52]` (mesma largura/altura; desloca 1 px
  junto com o popover). O popover `#phone-pop` é `[822,208,320,406]` ×
  `[822,209,320,405]` (mesma base, −1 px de altura no porte; dentro de 1 px,
  como o botão `Parar` 30×29): a altura do botão arredonda 1 px diferente
  entre engines e o popover é ancorado embaixo.
- **Causa**: métrica de caixa inline de fonte (conteúdo de `<span>` inline:
  ascent/descent arredondados de forma diferente por Chromium/Electron e
  WKWebView/WebKit), não CSS de produto: `composer.css` (`:296-310`),
  `style.css`, `fonts.css` e os woff2 são byte-iguais à fiel
  (`diff` vazio; hashes dos woff2 iguais); o CSS aplica `line-height:1.45` em
  `11px = 15,95px` nos dois, `font-size`/peso/família computados iguais; o
  override `line-height:15px` testado antes não moveu o retângulo no
  WKWebView. A tinta (glifos) do span ocupa exatamente o mesmo retângulo
  relativo ao pai nos dois motores e temas: x `[1,333]` e y `[7,28]` em px de
  dispositivo, 1 linha em ambos.
- **Prova pelo critério** (`node scripts/provar-residual-phonepar.mjs` →
  exit 0; `capturas-phone-par-estrutural/residual-popover-prova.txt`):
  - todas as caixas do escopo ficam em ≤1 px, exceto o retângulo inline do
    span; os estilos/textos normalizados são iguais nos 11 elementos;
  - quebras de linha iguais nos dois temas: lead 2/2, span 1/1, estado 1/1,
    dica 3/3, botão `Parar` 1/1;
  - pixels fortes (delta >32) fora da máscara de glifos dilatada: **0** em
    todos os blocos estáticos dos dois temas (inclusive no span residual);
    os pixels fortes restantes ficam dentro dos glifos (AA dos traços).
    QR e URL (`code#phone-address`) ficam fora como no comparador, pois cada
    boot codifica tokens/portas diferentes.
- **DECISÃO (residual)**: 1 CAIXA>1px por tema no popover é assumido como
  **diferença de motor provada**, não máscara: o número permanece no
  `resumo.json` e nos relatórios; a página tem 0/0. Não se altera CSS de
  produto para forçar um retângulo que não move pixel visível.

## 5. Arquivos e mudanças

- Produto/ Rust: `src-tauri/src/phone.rs` (CSP da fiel + testes),
  `src-tauri/src/janela.rs:47` (`phonepare` na allowlist),
  `src-tauri/src/lib.rs` (teste da allowlist), `casca-real/shim-boot.mjs`
  (`id` no despejo `:5625`; sonda `phonepare` `:7084,7128-7136,7228`),
  `casca.html` regenerado pelo gerador (`shim inalterado`,
  sha256 `b3b61b6a14539e901a2e3f74c35eb8698e68f99b1eaa2ecda291e1b525f97945`
  3×), `tests/casca-b11-phone.test.mjs:162` (teste da sonda `phonepare`).
- Harnesses/scripts: `capturar-153-phonepar.mjs` (viewer pelo lançamento
  isolado, espera de fontes, seed de bounds 20/40, log de janela),
  `provar-tauri-phonepar.mjs` (viewer isolado, espera de fontes, timeouts
  180/120 s, erro com stderr), `comparar-phonepar.mjs` (escopo por
  `#phone-pop`), `provar-residual-phonepar.mjs` (prova do residual),
  `phonepar-pagina-viewer.cjs`.
- Artefatos novos em `capturas-phone-par-estrutural/` (22 arquivos).
- Intocados: `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `DEVIN.md`.

## 6. Gates reais

- `node --test tests/casca-b11-phone.test.mjs` → **8 pass, 0 fail**.
- `node --test tests/isolamento-captura.test.mjs tests/casca-estrutural.test.mjs
  tests/casca-shim.test.mjs tests/casca-shim-bloco.test.mjs` → **35 pass, 0 fail**.
- `cargo test --lib phone` via `comum/pesado.sh` (env CARGO_HOME/CARGO_TARGET_DIR,
  `CARGO_NET_OFFLINE=true`, log `/tmp/phonepar-cargo-phone2.log`) →
  **14 passed; 0 failed; 334 filtered**; 11 warnings do projeto, nenhum novo.
- `npm run check` → `check: sintaxe ok em 352 arquivos.`
- `npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- `node scripts/comparar-phonepar.mjs` → popover 1 CAIXA/tema (prova acima),
  página 0/0 nos dois temas; `resumo.json` gravado.
- `node scripts/provar-residual-phonepar.mjs` → exit 0, 0 pixel forte fora de
  glifo nos 10 blocos (5/tema).
- Build final pelo script/trava (`build-macos-assinado.sh`, log
  `/tmp/phonepar-build6.log`): `Finished release in 4m 17s`, 2 bundles,
  binário md5 `2fa425b1454b5f534b545e10d1e74ec0`; capturas usaram cópia
  privada desse `.app`. (Build anterior `007fa5906a647d441a45d13453c80573`
  só serviu de vermelho para a CSP.)
- Isolamento: todas as aberturas (fiel, porte e viewers) por bases
  temporárias `iso-*phonepar-*`, semente sintética, `opencode` fake, sem
  dados reais; bases e cópias apagadas (sem `iso-*phonepar` no cache; sem
  processos da fatia em `ps`). `df -k /` final: **36.388.620 KiB livres**
  (≥ 28.311.896; carga 1,72).

## 7. Lacunas / limites

- O residual de 1 CAIXA>1px por tema no popover **não é 0 literal**; fica
  assumido como motor com a prova acima (DECISÃO). Se o critério exigir 0
  absoluto, a única saída seria mexer em CSS de produto para emular a métrica
  do Chromium num retângulo inline invisível — não feito.
- A faixa de título nativa não entra no despejo nem no recorte `#phone-pop`:
  nesta sessão o macOS está em aparência Light e a janela Electron da fiel
  desenha a faixa branca; o porte trava 45,45,45 por decisão registrada da
  fatia de cromo (`barra_titulo.rs`, G4). Os PNGs do popover diferem nessa
  faixa (fora do escopo do par); as da página (mesmo viewer) são idênticos.
- Os despejos da página têm `locale en-US` (navigator do viewer) e os do
  popover `pt-BR`; o par compara lados iguais e o conteúdo da página foi
  validado no DOM (`Foto para a Summa`).
- Dumps completos da janela divergem fora de `#phone-pop` (164×156 linhas,
  estado do composer/calculadora na semente): o recorte do comparador é
  explícito em `#phone-pop` (11×11) e a página é inteira (31×31).
- `opencode serve` de outros agentes, worktrees alheias e config do T3 não
  foram tocados; sem subagentes, stash, push ou trailer de co-autoria.
- Commit local nesta branch; o hash vai no relatório de entrega (não cabe
  dentro do próprio commit).
