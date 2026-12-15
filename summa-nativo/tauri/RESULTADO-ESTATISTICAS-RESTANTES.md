# Estatísticas restantes — resultado da fatia

Base `e67eee7` (branch `t3/estatisticas-restantes`). Restavam, nos estruturais
do par congelado (`capturas-prova-estatisticas-relogio/`): 4 falhas no claro e
1 no escuro.

## Progresso

- 2026-12-15 (início): leitura do pedido, das regras comuns, do `REGRAS.md` e
  das skills `principle-fix-root-causes`/`principle-test-behavior-not-implementation`.
  Causas medidas nos despejos JSON e nos PNGs existentes:
  1. Tooltip do gráfico × `title="Fechar"` do × × caixa do × no escuro —
     **estado de captura (hover), não produto**. A div
     `body>dialog:nth-of-type(16)>div:nth-of-type(1)` é o tooltip nativo do
     motor para o elemento sob o ponteiro: no claro a fiel despeja com o
     ponteiro sobre a barra (`title` da barra some do despejo e o texto
     "sáb (12/12) · 20 min" aparece na div, `[582,308,117,24]`) e o porte com
     o ponteiro sobre o × (texto "Fechar", `[834,80,50,24]`); no escuro os
     dois estão sobre o ×. O elemento sob o ponteiro perde o `title` no
     despejo (a fiel do escuro também perde o `title="Fechar"` do ×, que o
     claro tinha só porque o ponteiro estava na barra). O código dos dois
     lados é o mesmo (`study-stats.mjs` idêntico entre a ref153 e o porte:
     o × nasce com `title: t('common.close')` e cada barra com o seu
     `title`). A caixa do tooltip do × no escuro (`[848,80,50,24]` fiel ×
     `[834,80,50,24]` porte, 14 px) só existe porque o tooltip está aberto
     nos dois lados com ponteiros em posições diferentes dentro do botão —
     posicionamento do tooltip nativo, não geometria do diálogo (o botão ×
     mede `[845,44,28,28]` igual dos dois lados nos dois temas).
  2. Marcador "Contando agora" — **produto**. Medido nos PNGs (2×, ponto de
     8×8 px em `[235,218,8,8]`): na fiel as fileiras têm largura total
     16 px por 8 linhas e afunilam ~2 px por canto (8,12,14,14,16,…,14,12,8 —
     raio efetivo de 2 px); no porte é um círculo (6,10,12,12,14,…,14,12,10,6 —
     raio de 4 px, metade da caixa). O módulo transplantado declara
     `border-radius:var(--r-round)` e o token vale `999px` nos dois
     `style.css` (arquivos idênticos), então a forma fiel medida é a do
     Chromium sobre esse valor; no WebKit do porte o mesmo valor vira
     círculo. Correção no shim, escopada em `.study-stats-dot`, com o valor
     medido da fiel (o mesmo padrão do override de altura de linha da fatia
     altura-linha, que deixou marcador e tooltip explicitamente fora).
- 2026-12-15: teste novo `tests/casca-estatisticas-restantes.test.mjs` escrito
  antes da correção (vermelho: sem a regra do marcador no estilo aplicado
  pelo shim e sem o estacionamento do ponteiro no harness). Correções:
  (1) shim-boot — `.study-stats-dot{border-radius:2px}` (valor medido na
  fiel) somada ao override de Estatísticas existente, escopo só da classe
  do marcador; `casca.html` regenerado por `scripts/gerar-shim-casca.mjs`.
  (2) harness `capturar-par-estatisticas-relogio.mjs` — os dois lados
  estacionam o ponteiro HID no mesmo ponto do viewport sobre o título do
  diálogo (300,58; sem `title`), com espera de 1,6 s, antes da foto e do
  despejo; o `moveabs` fixo (800,500) do porte saiu. A fiel ainda sonda
  (log) o `borderTopLeftRadius` e o `--r-round` calculados do marcador
  para conferir o valor medido. Nada em `casca-real/src`.
- 2026-12-15: verde nos testes da fatia (8/8 com `casca-altura-linha`),
  `npm run check` (sintaxe ok, 324 arquivos) e `verify:fidelidade` (673
  arquivos conferem). Build do porte pela trava
  (`build-macos-assinado.sh` → `comum/pesado.sh`, com
  `CARGO_HOME=.../cargo-home`, `CARGO_TARGET_DIR=~/Library/Caches/.../target-tauri`;
  carga 2,34 e disco 47.053.796 KiB conferidos antes) e `.app` copiado
  para `~/Library/Caches/summa-nativo/casca-relogio-prova/`.
- 2026-12-15: primeira recaptura (claro) com o par de regras acima:
  estrutural 4→1 falha (restou a caixa do tooltip do ×). Sonda da
  fiel via CDP: foco em `study-stats-close icon-btn` ao abrir
  (primeiro focável do `showModal`) e `borderTopLeftRadius=999px` /
  `--r-round=999px` computados na fiel — o tooltip "Fechar" persiste
  sem hover sobre o ×, acompanhando o foco, e o engine consome o
  `title` do elemento dele. Correção do harness: além de estacionar
  o ponteiro, tirar o foco do × dos dois lados (fiel: blur via CDP +
  mouseMoved; porte: clique HID no h3 do diálogo logo após o Enter —
  ponto na borda fechava pelo backdrop e clique imediato caía na
  paleta; a sonda do porte despeja no DOM quieto, então o clique vai
  na mesma sequência de gestos, 1,5 s após o Enter). Marcador: a
  regra de um nível (`.study-stats-dot`) perdia a cascata para a
  folha do módulo, anexada depois; especificidade de dois níveis
  (`.study-stats-dialog .study-stats-dot`), novo build e recaptura.

## Causas (fechamento)

1. Tooltip do gráfico × `title="Fechar"` × caixa do × (3 falhas no claro,
   1 no escuro): **estado de captura**, nos dois mecanismos — hover e
   foco. A div `body>dialog>div:nth-of-type(1)` é o tooltip nativo do
   motor para o elemento com `title` sob o ponteiro ou com foco: o
   elemento dono do tooltip perde o `title` no despejo até ele fechar.
   No claro original o ponteiro físico do Mac estava sobre a barra na
   fiel (tooltip "sáb (12/12) · 20 min" dela, `[582,308,117,24]`) e
   sobre o × no porte; no escuro, sobre o × nos dois. Estacionar o
   ponteiro sobre o título não bastou: o `showModal` deixa o foco no
   primeiro focável (o ×, sondado via CDP como
   `study-stats-close icon-btn`) e o tooltip acompanha o foco quando
   não há hover com título — a caixa `[848,80,50,24]` × `[834,80,50,24]`
   era o posicionamento do tooltip nativo dos dois motores sobre o
   mesmo botão (`[845,44,28,28]` igual dos dois lados). Correção só no
   harness: os dois lados terminam com ponteiro sobre elemento sem
   `title` e foco fora do × (fiel: blur + mouseMoved via CDP após o
   gesto HID; porte: clique HID no h3 na mesma sequência do Enter,
   antes dos 2,5 s de quietude da sonda). Com isso o `title="Fechar"`
   volta a aparecer dos dois lados e a div de tooltip some dos dois
   despejos (261 linhas cada, contra 262 fiel com a div).
2. Marcador "Contando agora": **produto**, corrigido no shim
   (`.study-stats-dialog .study-stats-dot{border-radius:2px}`, duas
   especificidades para vencer a folha do módulo anexada depois). A
   fiel computa `999px` (`--r-round`, sondado via CDP) mas renderiza
   raio efetivo de 2 px; o WebKit renderiza o círculo. O override
   reproduz a forma fiel medida nos PNGs dos dois temas (porte depois:
   8,12,14,14,14,16×6,14,14,14,12,8 por fileira, como a fiel).

## Antes × depois (estruturais, escopo no diálogo)

- Claro: `falhas: 4` (ATTR title do ×, ATTR title da barra, TEXTO e
  CAIXA da div de tooltip) → `falhas: 0`, avisos 0.
- Escuro: `falhas: 1` (CAIXA da div de tooltip do ×) → `falhas: 0`,
  avisos 0. Nenhuma diferença restante de motor/serialização no escopo.
- Textos de tempo iguais nos dois temas (par válido, relógio congelado
  do harness-relogio intacto); pós-conferência dos dois lados:
  `timer.seconds=120, hoje=1800`.

## PNGs lidos

Os quatro PNGs novos (claro/escuro × fiel/porte, 2200×1400) foram
abertos: diálogo idêntico nos dois temas — mesmos textos, barras
40/15/60/20/45/30, tabela e rodapé — sem caixa de tooltip em nenhum, e
o marcador quadrado com cantos nos dois lados (conferido também em
recorte ampliado 1600% e por fileiras de pixels, acima). Antes, a fiel
clara mostrava a caixa preta do tooltip sobre a barra, ausente no porte.

## Comandos

```
node --test tests/casca-estatisticas-restantes.test.mjs   # vermelho antes, verde depois (3/3; 8/8 com casca-altura-linha)
npm run check          # sintaxe ok em 324 arquivos
npm run verify:fidelidade   # ok — 673 arquivos conferem com desk/src v1.5.3
node scripts/gerar-shim-casca.mjs   # casca.html regenerado (só pelo gerador)
CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" sh scripts/build-macos-assinado.sh   # via comum/pesado.sh; .app copiado para ~/Library/Caches/summa-nativo/casca-relogio-prova/
node scripts/capturar-par-estatisticas-relogio.mjs claro   # falhas=0, exit 0
node scripts/capturar-par-estatisticas-relogio.mjs escuro  # falhas=0, exit 0
```

Vermelho: o teste novo falhou antes das correções (sem a regra do
marcador no estilo aplicado pelo shim e sem o estado de
ponteiro/foco no harness) e o estrutural claro tinha 4 falhas.
Verde: teste 3/3 (8/8 com o da altura-linha), check e fidelidade ok,
estruturais 0 nos dois temas. Suíte completa não rodada no Mac (fica
para o CI, como nas demais fatias).

## Lacunas honestas

- Com o ponteiro de verdade sobre um elemento com `title` (barra, ×),
  o tooltip nativo continua o de cada motor (texto igual, caixa em
  posição própria do Chromium/WebKit) — comportamento de engine, não
  de produto; o par prova os dois lados no mesmo estado, sem tooltip
  aberto. Não foi medido um par com hover proposital sobre a barra.
- O raio computado na fiel é 999px e o render dela mede 2px; o
  override usa o valor renderizado medido. Se um dia o Chromium da
  fiel passar a renderizar o círculo, o override volta a divergir —
  o teste trava o valor medido hoje.
- Nada em `casca-real/src`, `ESTADO.md` ou `PARIDADE.md`; sem push.
