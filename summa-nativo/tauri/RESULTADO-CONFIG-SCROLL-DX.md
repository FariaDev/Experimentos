# Configurações — dx 1–2 px nas seções com scroll (config-scroll-dx)

Branch `t3/config-scroll-dx`, base `9358a8a` (fase-1 com
`paleta-caixa`, `comparador-caixa` e `recaptura-config-final`
mesclados). Escopo: causa do dx residual nas seções roláveis de
Configurações e correção só no shim (`casca-real/*.mjs` fora de
`src`; `casca.html` pelo gerador). `casca-real/src`, `ESTADO.md` e
`PARIDADE.md` intocados. Recaptura isolada com
`lancarAppIsolado` (semente sintética pt-BR "Estudo (B.1)", estado
travado, bundles fora de `/Applications`).

## Progresso

- 2026-12-15 — leitura do pedido, `regras-comuns.md`, `REGRAS.md`,
  `RESULTADO-CONFIG-G4-LAYOUT.md` e `RESULTADO-RECAPTURA-CONFIG-FINAL.md`;
  geometria corpo/seção extraída dos despejos travados das duas
  recapturas (antes de qualquer edição).
- 2026-12-15 — sonda CDP na fiel (medições + variantes injetadas em
  tempo de execução); A/B no porte com dois bundles pela trava
  `pesado.sh` (`::-webkit-scrollbar` escopado, `scrollbar-gutter:stable`).
- 2026-12-15 — teste novo vermelho → correção condicional no shim →
  verde; bundle final (md5 `bb1050b6…`) e recaptura: 10 pares casados
  + 2 cruzados Δviewport=±1, todos com 0 falhas; gates verdes;
  limpeza das bases próprias.

## Causa medida

O contêiner rolável é um só: `#settings-dialog .settings-body`
(`overflow:auto; padding:…48px`, `casca-real/src/settings/settings.css:55`,
que vence o `.settings-body` de `header.css:128` pela especificidade).
A seção (`.set-sec`, 720px) é centrada por `margin:0 auto` dentro da
caixa de conteúdo, então `x_seção = x_corpo + 48 + (clientWidth −
96 − 720)/2` e cada pixel de respiro de barra a mais desloca o centro
**0,5 px**; os controles ancorados à direita herdam o deslocamento.

O respiro (`offsetWidth − clientWidth`) depende do regime de barras
do macOS, não do diálogo:

- **Clássico** (capturas `capturas-config-g4-layout`, 15/12): fiel
  **11 px** × porte **13 px** (medido na fatia `config-g4-layout` e
  conferido aqui nos gaps: seções roláveis fiel x=374 × porte x=373
  num corpo de 902 px; Abas sem rolagem 379=379 nos dois lados).
  Delta de centro = (Δviewport − Δrespiro)/2: com viewport casado,
  −1 px (dentro da tolerância de 1 px do comparador); com a fiel
  1 px mais larga (1191×1190), os dois deltas se somam e a Aparência
  clara fechou **dx=2** (23 CAIXA, registrado em
  `RESULTADO-CONFIG-G4-LAYOUT.md`).
- **Overlay** (capturas `capturas-recaptura-config-final` e sonda
  desta fatia): respiro **0 nos dois motores** em todas as seções,
  rolando ou não — dx=0 com viewport casado, sem nenhuma regra.

Sonda CDP na fiel 1.5.3 (claro, 6 seções; JSON no resumo da
recaptura): `offsetWidth == clientWidth` (904) em todas, inclusive
as roláveis (scrollHeight 909/880/1063/872 > clientHeight 667);
computed `overflow-y:auto`, `scrollbar-width:thin` (regra global em
`casca-real/src/summa-qol.css:46`), `scrollbar-gutter:auto`,
`padding-right:48px`. A lateral (`.settings-nav`) só difere pela
borda de 1 px; `.settings-tabs` não rola (250=250) e não entra no dx.

## Experimentos A/B (resultados reais)

| experimento | onde | resultado |
|---|---|---|
| `scrollbar-gutter:stable` no corpo | fiel (CDP) | computed `stable`, respiro continua **0** (overlay reserva 0 mesmo com gutter) |
| `::-webkit-scrollbar{width:11px}` no corpo | fiel (CDP) | **inerte**, respiro 0 |
| `scrollbar-width:thin` no corpo | fiel (CDP) | já era `thin`; respiro 0 |
| `::-webkit-scrollbar{width:11px}` escopado ao corpo | porte (bundle V1, md5 `1ac8b852…`) | **inerte na WKWebView**: Aparência/Abas com respiroGap=0 e geometria idêntica ao baseline (gapL=gapR=92, vp 1192) |
| `scrollbar-gutter:stable` no corpo | porte (bundle V2, md5 `8854c27a…`) | **inerte**: respiroGap=0 nas duas seções |

Ou seja: nenhum CSS reserva ou fixa a largura da barra nativa nos
dois motores ao mesmo tempo — no overlay o respiro é 0 com e sem
regra, e no clássico a regra de largura já era inerte na WKWebView
(testado no root na fatia anterior, `RESULTADO-CONFIG-G4-LAYOUT.md`,
e agora escopado ao elemento). Forçar barra clássica de 11 px no
porte só igualaria o regime clássico e quebraria o overlay
(Δcentro ≈5,5 px contra a fiel).

## Correção (só shim)

Mesmo padrão já mesclado da paleta (`ajustarLarguraListaPaleta`):
compensação **condicional ao transbordo**, com o delta medido no
próprio elemento — sem depender do viewport:

- `ajustarLarguraCorpoConfig` (`casca-real/shim-boot.mjs:1706`):
  enquanto `scrollHeight > clientHeight` e o respiro medido
  (`offsetWidth − clientWidth`) é o clássico (>0), padding direito
  `48px − (respiro − 11px)` (11 px = respiro clássico da fiel
  medido na `config-g4-layout`); em overlay (respiro 0) ou sem
  transbordo, volta ao padding do produto. Escrita guardada por
  igualdade de valor (sem laço com os observadores).
- `aplicarAjusteLarguraCorpoConfig` (`shim-boot.mjs:1719`, chamada
  no boot em `:3928`): liga `MutationObserver`/`ResizeObserver`
  quando `.settings-body` surge (abrir o diálogo, trocar de seção
  e redimensionar mantêm o ajuste).
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs`.
- Com o delta de respiro zerado, Δcentro = Δviewport/2 ≤ 0,5 px
  mesmo com os lados desencontrados em 1 px — dx ≤1 (tolerância)
  nos dois cenários 1190/1191, e 0 com viewport casado. No regime
  overlay a correção é no-op por construção (respiro medido 0).

## Recaptura isolada (antes × depois)

Método da recaptura final: fiel `capturar-153-b6.mjs` (CDP,
`ESTRUTURA_SAIDA`) × porte `provar-tauri-g4.mjs config <tema>
<secao>` com `B6_SEED_ORIGEM` da fiel do tema e
`SUMMA_NATIVO_LADO_PROVA=estrutura`, decodificação
`estrutural-do-log.mjs`, comparação `estrutural-comparar.mjs` com
escopo na seção, semente pt-BR, densidade Padrão sem seed. Bundle
novo da árvore pela trava (`build-macos-assinado.sh` →
`../comum/pesado.sh`), cópia própria em
`/tmp/dx-prova-base/SummaTauriB6.app` (md5
`bb1050b6f600f92ba0b13b0158419275`, `codesign --verify --deep
--strict` ok; nunca `/Applications`). Janela travada
`janela-limites.json` 1191×763 na semente da fiel (mesmo mecanismo
F1); o viewport interno oscila 1190–1192×731 entre corridas.

**Depois** (esta fatia; TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL=0
e CAIXA >1 px = **0** em todos):

| seção | antes (clássico, g4) | depois casado (claro/escuro) | cruzado Δvp |
|---|---|---|---|
| Leitores | Δx −1 (gapR+1) | **0 / 0** (1191×731, 2 avisos METRICA) | — |
| Abas | 0 (não rola) | **0 / 0** (1191 e 1190×731) | escuro Δ+1: **0** |
| Recursos | Δx −1 | **0 / 0** (1191×731) | — |
| Aparência | Δx −1; dx=2 com Δvp (1191×1190) | **0 / 0** (1192 e 1191×731) | claro Δ−1: **0** |
| Pastas | Δx −1 | **0 / 0** (1191×731) | tentativa casou (Δ0) |

Geometria por par (corpo x=288; seção 720): casados com
gapL/gapR iguais nos dois lados em todos os pares (91/91 a 1190;
92/91 a 1191; 92/92 a 1192), respiroGap −1/0 por arredondamento da
centragem ímpar, idêntico fiel×porte. Os 2 avisos METRICA de
Leitores são os de sempre (serialização de `font-size`). Fotos do
porte lidas por imagem: Aparência claro (Padrão selecionado) e
Pastas escuro. Artefatos em
`summa-nativo/tauri/capturas-config-scroll-dx/` (dumps/PNGs fiel e
porte, relatórios `*-estrutural.txt`, `cruzados/` com os dois pares
Δ±1, `resumo.json` com geometria por par, experimentos e bundle).

## Testes e gates

Vermelho real: `tests/casca-config-scroll-dx.test.mjs` falhava sem
a função (asserção de ausência no shim e na casca). Verde final:

- Novo + adjacentes (12 arquivos: `casca-config-scroll-dx` 4,
  `casca-config-g4-layout`, `casca-config`, `casca-paleta-caixa`,
  `casca-shim`, `casca-shim-bloco`, `casca-altura-linha`,
  `casca-materias-2px`, `casca-estrutural`, `guardas-ci`,
  `isolamento-limpeza`, `isolamento-captura`) → **115 pass / 0 fail
  / 1 skip** (116 testes). O teste novo é comportamental com fakes
  (respiro 13→46px, 12→47px, 11→48px, overlay→'', sem transbordo→'',
  sem reescrita, null seguro), no mesmo molde do teste da paleta.
- `npm run check` → sintaxe ok em **336 arquivos**.
- `npm run verify:fidelidade` → ok, **673 arquivos** conferem com
  `desk/src` v1.5.3 (`casca-real/src` intocado).

Suíte completa não roda no Mac (fica para o CI, como nas demais
fatias).

## DECISÃO PARA O DUET (item `[~]` das seções roláveis)

A correção acima **não usa CSS para igualar a barra nativa** —
porque os A/B provam que não há CSS que o faça nos dois regimes.
Ela mede o respiro clássico no elemento e repõe a largura de
conteúdo da fiel (11 px), exatamente o padrão aceito na paleta.
Fica para o Duet ratificar uma das três leituras:

1. **Aceitar a compensação condicional** (implementada aqui):
   zera o dx no clássico por construção e é no-op no overlay.
   Custo: o alvo 11 px é a largura clássica do Chromium neste
   macOS; se ela mudar (outro SO/máquina), o resíduo é só
   (delta)/2 — 1 px de erro no alvo ainda fecha dentro da
   tolerância mesmo com jitter de viewport.
2. **Travar o viewport dos dois lados no harness** (emulação CDP
   na fiel / tamanho exato no porte) e aposentar a busca pelo dx:
   dispensa a compensação, mas o produto seguiria com dx de 1 px
   (2 px com jitter) no regime clássico para quem usa mouse.
3. **Não compensar**: manter só o método de par casado da
   recaptura final e aceitar dx=2 intermitente no clássico com
   mouse — leitura visualmente imperceptível, mas reprovável
   pelo comparador quando o jitter alinha.

Recomendação desta fatia: **(1)**, já implementada e provada no
overlay; a prova ponta-a-ponta no regime clássico fica pendente
do ambiente (ver Lacunas) e depende desta ratificação para virar
`[x]` na orquestradora — `PARIDADE.md`/`ESTADO.md` não tocados.

## Lacunas

- **Regime clássico não recapturável hoje**: as capturas desta
  fatia rodaram em overlay (configuração Automatic do macOS sem
  mouse no momento; o regime alterna com o dispositivo de entrada,
  como medido entre `config-g4-layout` e `recaptura-config-final`).
  A compensação clássica está provada pelo teste comportamental
  com fakes, pela aritmética dos gaps do `config-g4-layout` e pelo
  no-op em overlay — não por par fiel×porte em regime clássico.
  Alternar `AppleShowScrollBars` mudaria a máquina do usuário e
  não foi feito. Para fechar a prova: recapturar Aparência/Pastas
  com mouse conectado (ou Always) e conferir 0 com Δvp=±1.
- **Alvo 11 px**: vem da medição da fatia `config-g4-layout`
  (clientWidth na época); os gaps salvos só distinguem 10–11 px
  por arredondamento. Erro de 1 px no alvo residua 0,5 px de
  centro — dentro da tolerância nos dois cenários.
- **Fragilidade HID conhecida**: 1 clique de seção do porte se
  perdeu no A/B (Abas V2 abriu em Matérias; repetido com sucesso),
  mesmo padrão já registrado nas fatias anteriores. Fora do escopo.
- Commit de código+artefatos: ver o hash no fecho do `git log`
  desta branch (este RESULTADO vai junto, sem push).
- **Limpeza**: apps das capturas mortos pelos próprios harnesses;
  bases próprias apagadas (`/tmp/dx-prova-base`, `/tmp/dx-seed-*`,
  `/tmp/dx-probe-base`, `/tmp/dx-recap-base`, `/tmp/dx-v1`, `/tmp/dx-v2`
  e os `iso-provar-tauri-g4-*`/`iso-dx-probe-fiel-*` desta fatia no
  cache). Na limpeza também foram removidos os
  `iso-capturar-153-b6-*` do cache (só dados sintéticos das corridas
  da fiel, incluídas as de outras fatias em paralelo — as evidências
  numéricas delas estão commitadas nos RESULTADO de cada fatia).
  Restam stores WebKit por base em `~/Library/WebKit/…` (só dados
  sintéticos, não atribuíveis só a esta fatia).
- **Disco**: livre em `/` ao fim: 49.707.420 KiB (≥ 28.311.896
  exigidos); `uptime` 3,75 (1 min) na última checagem.
