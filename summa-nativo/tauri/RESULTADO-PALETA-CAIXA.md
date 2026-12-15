# Paleta ⌘K — zerar CAIXA (paleta-caixa)

Branch `t3/paleta-caixa`, base `ceb6e1e` (com `recaptura-isolada`
mesclada). Escopo: o residual CAIXA da paleta medido pela
recaptura isolada — 109 por tema, largura 533×535 e dy −1/−2
acumulado — zerado nos dois temas, corrigindo só o shim
(`casca-real/shim-boot.mjs`; `casca.html` pelo gerador).
`casca-real/src`, `ESTADO.md` e `PARIDADE.md` intocados.
Recaptura isolada com `lancarAppIsolado` (semente sintética
pt-BR "Estudo (B.1)", estado travado, bundle fora de
`/Applications`).

## Progresso

- 2026-12-15 — diagnóstico nos despejos travados de
  `capturas-recaptura-isolada` (fiel × porte, claro e escuro)
  antes de qualquer edição; causas medidas abaixo.
- 2026-12-15 — teste novo vermelho → verde; adjacentes,
  `check` e `verify:fidelidade` verdes.
- 2026-12-15 — bundle novo pela trava (`build-macos-assinado.sh`
  → `comum/pesado.sh`, 14:12), cópia própria em
  `casca-paleta-caixa-prova/SummaTauriB6.app`; recaptura
  `capturar-153-g4 paleta` + `provar-tauri-g4 paleta` nos dois
  temas e comparação com o mesmo `comparar-recaptura.mjs`:
  recorte 0 falhas nos dois temas.

## Causas (medidas nos despejos da recaptura)

Viewport igual dos dois lados (`body` 1191×731 nos dois despejos,
diálogo 560px, lista 558px) — não é geometria de janela nem
semente: são duas famílias de CSS do produto.

1. **dy −1/−2 — `line-height: normal` entre motores.** Sem
   `line-height` declarado, o normal de 11px mede 15px no
   Chromium e 14px no WebKit: seção da lista 27px
   (8+15+4) × 26px, `.palette-when` 15×14, `kbd` 17×16
   (borda 1px + linha) e hint 34×33 (8+1+15+10). O de 14px
   mede 19×18: input 39×38 (9+9+2+19). Três seções 1px mais
   baixas no porte empilham dy −1 e depois −2 nas linhas (o
   rótulo de 13px mede 17px dos dois lados e não entra).
2. **largura 535×533 — respiro da barra de rolagem.** A
   `.palette-list` (`overflow:auto; scrollbar-width:thin`,
   `summa-qol.css`) reserva 9px no Chromium e 11px na
   WKWebView; as linhas preenchem a caixa de conteúdo
   (558 − borda 2 − padding 12 − respiro). Sem transbordo
   (lista filtrada curta) nenhum dos dois reserva respiro —
   por isso a compensação vale só com overflow, via
   `scrollHeight > clientHeight`, e não como padding fixo.

## Mudança (só shim)

- `casca-real/shim-boot.mjs`:
  - `aplicarEstiloPaletaLineHeight` (id
    `shim-paleta-line-height`): `.palette-section`,
    `.palette-item kbd`, `.palette-when` e `.palette-hint`
    com `line-height:15px`; `.palette-input` com
    `line-height:19px` — os valores medidos na fiel, só nas
    classes `.palette-*`.
  - `ajustarLarguraListaPaleta` + `aplicarAjusteLarguraPaleta`:
    observadores na `.palette-list` (conteúdo e tamanho) que
    aplicam `paddingRight:4px` (6px→4px, repõe os 2px do
    respiro) só enquanto a lista transborda; sem transbordo,
    volta ao padding do produto. Guarda de valor igual evita
    laço com os próprios observadores.
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs`.
- Nada em `casca-real/src` (o CSS vendorizado segue sem
  `line-height` nas regras da paleta — guardado por teste).

## Números estruturais (recorte da lista, comparador da recaptura)

Prefixo dos dois lados:
`body>div:nth-of-type(4)>div:nth-of-type(1)>div:nth-of-type(1)`
(removido antes de comparar). Antes = `capturas-recaptura-isolada`.

| tema | antes CAIXA | depois CAIXA | TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL | avisos |
|---|---|---|---|---|
| claro | 109 | **0** | 0 | 0 |
| escuro | 109 | **0** | 0 | 0 |

## Artefatos

`summa-nativo/tauri/capturas-paleta-caixa/`: despejos
`fiel-paleta-*`/`porte-paleta-*` (JSON, locale pt-BR conferido),
PNGs `*-paleta-*.png` dos dois lados e temas (lidos), relatórios
`paleta-claro-estrutural.txt`/`paleta-escuro-estrutural.txt`
(RECORTADO falhas=0 nos dois) e `resumo.json`. Bundle: binário
md5 `1db63de5feca20c08bcc506af2922bc8`, construído 14:12 pela
trava e copiado para base própria (nunca `/Applications`).

## Testes reais

- Novo `tests/casca-paleta-caixa.test.mjs`: 5/5 (vermelho antes
  da correção) — guarda do override escopado no shim e no
  `casca.html` regenerado, vendorizado intocado, e comportamento
  do ajuste de largura avaliado sobre o código do shim (com
  overflow → `4px`; sem → `''`; sem reescrita do mesmo valor;
  sem lista → retorno silencioso).
- Adjacentes verdes: `casca-altura-linha`, `casca-config`,
  `casca-shim` (7/7), `casca-shim-bloco`, `guardas-ci`.
- `npm run check`: ok (334 arquivos).
  `npm run verify:fidelidade`: ok (673 arquivos).

## Lacunas

- O estado filtrado curto (sem transbordo) não foi recapturado:
  a compensação de largura é condicional por construção
  (`scrollHeight > clientHeight`) e a decisão está coberta pelo
  teste comportamental; os dois lados voltam ao padding do
  produto sem respiro reservado.
- O comparador cheio (página inteira) segue com diffs
  pré-existentes fora do recorte da paleta — fora do escopo
  desta fatia, como na recaptura isolada.
- Input e hint ficam fora do recorte, mas os mesmos overrides
  medidos os alinham (39px e 34px nos despejos).

## Entrega

Commit local da fatia na branch (sem push, sem trailer):
`6c136dc` (código, testes, artefatos e este RESULTADO).
Limpeza: nenhum
processo meu vivo (apps das capturas encerrados pelos
harnesses); bases temporárias próprias removidas.
