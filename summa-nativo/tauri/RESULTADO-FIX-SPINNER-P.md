# Fix spinner do campo "p." — setas só no porte (WebKit)

Branch `t3/fix-spinner-p` (base `8946179`). Fatia da varredura G2
(14/12): no editor de anotação, o campo número "p." (`#study-note-page`)
mostra as setas do spinner no porte (WebKit) e nenhuma na fiel 1.5.3
(Chromium). Correção só no shim do porte; nenhum arquivo da fiel tocado.

## Causa (confirmada no código da fiel)

- O campo é `input[type=number]` criado em `src/pdf/pdf-notes.mjs:394`
  da fiel (cópia conferida em `casca-real/src/pdf/pdf-notes.mjs:394`),
  com largura 64px pela regra do diálogo (`:107`). Nenhuma regra da fiel
  suprime o spinner **deste** campo.
- A única supressão de spinner da fiel é para **outro** número, o da
  página impressa: `.pdf-panel .pdf-printed input[type=number]` com
  `appearance:textfield` e `::-webkit-*-spin-button{-webkit-appearance:none;margin:0}`
  (`src/pdf/pdf-reader-qol.css:30-32`). O diálogo de anotações é apendado
  ao `body` (`pdf-notes.mjs:448`), fora de `.pdf-printed` — a regra não
  alcança o campo "p.".
- Logo, a fiel não suprime por regra: o Chromium (Electron) simplesmente
  não pinta o spin-button neste estado; o WebKit pinta as setas dentro
  do campo. É diferença de pintura de UA, como registrou o G2.
- Despejo estrutural do G2 (`varredura-g2-base/fiel|porte-editor-{claro,escuro}.json`),
  linha do campo (aria-label "Página"): caixa `[343,309,64,30]` e
  `appearance: auto` **idênticos dos dois lados nos dois temas**. Por
  isso o comparador nunca reprovou o elemento: recomparei os pares com
  `scripts/estrutural-comparar.mjs` e saíram as mesmas 18 falhas de cada
  tema, nenhuma sobre o campo.
- Fotos do G2 (`galeria-paridade/editor-{claro,escuro}-{fiel,porte}.png`),
  recorte do campo: porte com o glifo ↥↧ dentro do campo nos dois temas;
  fiel com o campo vazio.

## Mudança

Seguindo a via da própria fiel para números (a declaração de
`pdf-reader-qol.css:32`), escopada ao seletor exato do campo e **só nos
pseudo-elementos** — o `appearance` do elemento segue `auto`, como no
despejo dos dois lados, e a caixa não muda:

```css
#study-note-page::-webkit-inner-spin-button,#study-note-page::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
```

- `casca-real/shim-boot.mjs:1344`: nova função `aplicarEstiloSpinnerPagina()`
  logo depois de `aplicarEstiloPlaceholderPadrao()` (mesmo padrão dos
  overrides de placeholder: `<style id="shim-spinner-pagina">` no
  `<head>`, idempotente, log `REAL spinnerPagina`); chamada no boot em
  `shim-boot.mjs:3400`, ao lado das outras duas
  (`aplicarEstiloPlaceholderArxiv/Padrao`).
- `casca.html` regenerado pelo build (`gerar-shim-casca.mjs` no
  `prebuild`), como nas fatias anteriores de override no shim.
- Teste novo em `tests/casca-estrutural.test.mjs`
  (`spinner do campo "p.": override só nos pseudo-elementos do #study-note-page`):
  trava a regra exata, a chamada no boot, a **ausência** de regra no
  elemento (`#study-note-page{`), o tipo `number` na fonte fiel e a
  mesma declaração fiel em `pdf-reader-qol.css`. Sem a correção o teste
  falha (medido: 8 passam, 1 falha; com ela: 9/9 no arquivo).

## Prova

- Antes (G2, recortes em `/tmp/campo-p-antes-*.png`): setas ↥↧ no porte,
  claro e escuro; fiel sem setas.
- Antes/depois no mesmo harness do porte (`provar-tauri-b11editor`,
  foto `tauri-<tema>-tinta-dialogo.png` 2382×1526, recorte do campo em
  (720,590) 440×190 ampliado 3×): o antes é a foto do HEAD (base
  `8946179`) extraída com `git show`; o depois é o binário desta fatia
  (build assinado pela trava pesada, `CARGO_HOME` de `summa-slices`,
  disco 34.801.172 KiB ≥ piso no lançamento).
  - Claro: antes com o glifo ↥↧ dentro do campo
    (`/tmp/campo-p-antes-harness-claro.png`); depois **sem setas**
    (`/tmp/campo-p-depois-porte-claro.png`), igual à fiel.
  - Escuro: antes com o glifo (`/tmp/campo-p-antes-harness-escuro.png`);
    depois **sem setas** (`/tmp/campo-p-depois-porte-escuro.png`), igual
    à fiel. Harness aprovado nos dois temas
    (`PROVA B11EDITOR TAURI <tema> APROVADA`, base isolada em `/tmp`,
    `HOME` e `SUMMA_NATIVO_CASCA_DIR` da prova, PDF sintético).
- Estrutural: o despejo não mede pintura de pseudo-elemento; a linha do
  campo é idêntica antes/depois por construção (regra só nos
  pseudo-elementos) — a trava é o teste acima + a recompacão dos pares
  do G2 (18 falhas em cada tema, nenhuma no campo).

## Números (medidos nesta fatia)

- `npm test`: 716/716 (715 da base + 1 novo).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu).
- `npm run check`: sintaxe ok em 296 arquivos.
- Suíte completa de merge (cargo/bundle/janela/atualizador): não rodada
  aqui, fica para a orquestradora, como combinado na fatia.

## Limites e pendências

- A prova visual do depois é do harness do editor (janela 1191×763),
  não da varredura G1/G2 (1100×700, semente B.7): campo e estado são os
  mesmos (diálogo "Nova anotação" aberto, `p. 1`), coordenadas do
  recorte medidas nesta foto. As fotos do harness foram revertidas
  depois da inspeção — recapture na galeria é da orquestradora.
- Outros `input[type=number]` da casca (ex.: intervalo do backup,
  `src/backup-panel.mjs:189-191` da fiel) não foram medidos nesta fatia:
  se o WebKit também pintar setas neles, o mesmo override escopado se
  aplica — dono: thread, fora deste escopo (o campo pedido é o "p.").
- `ESTADO.md`/`PARIDADE.md`/galeria não tocados (dono: orquestradora).
