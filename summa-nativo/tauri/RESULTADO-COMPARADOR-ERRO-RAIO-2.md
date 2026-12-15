# Comparador/ERROVISIVEL + cantos/alças no shim + despejo < 400 KB (15/12/2026)

Branch `t3/comparador-erro-raio-2`, base `9890768`. Fatia: trazer da fatia antiga
`2c73d42` (base `eccf05d`) o que segue válido, corrigir no shim cantos/alças com
valores medidos na fiel (o Duet rejeitou a conclusão "pintura nativa/motor" da
fatia antiga) e fazer o despejo real caber abaixo de `KEPT_MAX_B64` = 400.000
sem aumentar o teto.

## 15/12/2026 — inventário (etapa 1)

- Diff antigo `eccf05d..2c73d42` (7 arquivos): (a) 4 raios longhands em
  `despejarEstrutura` (`casca-real/shim-boot.mjs`); (b) classe `ERROVISIVEL` em
  `scripts/estrutural.mjs`; (c) 2 testes em `tests/casca-estrutural.test.mjs`;
  (d) polls 45 s → 180 s em `scripts/capturar-153-b6.mjs`; (e) adendo em
  `RESULTADO-CLASSIFICA-CAIXA.md` (já presente na base nova — conferido, não
  duplicar) e `RESULTADO-FIX-COMPARADOR.md` (só na branch antiga).
- Base nova conferida: `scripts/estrutural.mjs` idêntico entre `eccf05d` e
  `9890768` (port limpo); shim-boot mudou (altura-linha etc.) mas sem os raios;
  `capturar-153-b6.mjs` segue com polls de 45 s. `RESULTADO-FIX-COMPARADOR.md`
  da fatia antiga não está na base nova (só o adendo em CLASSIFICA-CAIXA).
- Tamanho do despejo medido no despejo real antigo completo (Config claro,
  1496 linhas, com raios, em `/Volumes/Hd 1tb/summa-slices/comparador-erro-raio-base/fiel-config-claro.json`):
  JSON compacto 1.086.965 bytes → base64 1.449.496 (3,6× o teto); sem os raios
  (formato atual): 889.273 bytes → base64 1.185.904 (3,0× o teto — o canal
  guardado já recusava o despejo cheio de Configurações antes dos raios, e o
  fallback em pedaços por linha no `desk.log` perdia a cabeça na rotação).
  Composição: `estilo` 703.816 bytes (99 estilos únicos), `caminho` 246.045.
  Simulação de formatos no mesmo despejo: tabelas de estilos posicionais +
  caminho por segmentos internados → base64 185.080; caminho por pai+tag+nth
  → base64 154.488. Ambos < 400.000 sem perder campo.
- Cantos/alças medidos nas fotos de campo (Devin, 14/12) e da galeria:
  - Checkbox do Plano (14×14 nos dois lados): arco pintado fiel com recuo 1px
    na 1ª linha (raio ≈2px) × porte recuo 6px (raio ≈6px, squircle do WebKit);
    preenchimento marcado rgb(48,48,48) claro / #E6E6E6 escuro
    (`--acc-graphite`); desmarcada fiel: interior branco/#3B3B3B, borda
    #767676 claro / #858585 escuro.
  - Spinner: fiel sem setas nos campos numéricos do Backup (24/30/10) e no
    campo "p."; porte WebKit pinta setas dentro dos três campos do Backup
    (foto da galeria) — o "p." já tem override no shim.
  - Alça de redimensionar (textarea da anotação): traços diagonais cinza
    rgb(141) nos dois lados, mas o porte começa ~5px mais longe do canto e
    é mais comprido (perfil medido por varredura de pixels).
  - Popover do Plano e diálogo da anotação: raios computados da fiel são os
    tokens `--r-sm` 4px / `--r-md` 8px; a diferença pintada nas fotos de
    campo é pequena (~2-3px) — veredito com a recaptura pareada (computado
    dos dois lados + ajuste de arco nas PNGs novas), sem override de raio que
    afaste o computado do da fiel.
  - Marcador "Contando agora" (Estatísticas): CSS fiel
    `.study-stats-dot{border-radius:var(--r-round)}` (999px = círculo
    intencional nos dois motores); fora da lista do pedido — registrado como
    lacuna com a prova do CSS, sem override.
- Disco/carga no início: `df -k /` 46.310.196 KiB livres (≥ 28.311.896),
  carga 3,96 (< 8).

## 15/12/2026 — implementação e testes (etapa 2)

Vermelho primeiro: 7 testes novos (ERROVISIVEL, raios no despejo,
expansão do compacto, decodificador kept+fallback, spinner do Backup,
checkbox do Plano, alça) falhando sobre a base; depois a correção.

- `scripts/estrutural.mjs`: classe `ERROVISIVEL` portada da fatia
  antiga (mesmos padrões e regra de texto igual nos dois lados) +
  `expandirDespejo` (legado ou compacto → registros completos;
  `::placeholder-color` vazio some, como no formato antigo) e
  `normalizarColecao` aceitando despejo inteiro ou array legado.
- `casca-real/shim-boot.mjs`: `despejarEstrutura` emite o compacto
  (16+1 propriedades com os 4 raios longhands, tabelas `estilos`/`tags`
  internadas, linhas `[pai, tag, nth, texto, attrs, rect, estilo]`);
  fallback da sonda em fluxo único (índice 0); CSS: spinner também nos
  `input[type=number]` do Backup (`.mesa-bkp`), checkbox do Plano e
  alça de textarea conforme as medidas da etapa 1. `casca.html`
  regenerado pelo gerador (2ª passagem: `shim inalterado`).
- `scripts/estrutural-do-log.mjs`: canal guardado preserva o formato;
  fallback decodifica o fluxo único e segue aceitando logs antigos
  por linha. `scripts/estrutural-comparar.mjs` normaliza o despejo
  inteiro. Consumidores de texto (`capturar-153-b6/b7/virgem`,
  `provar-tauri-b7`, `capturar-par-estatisticas-relogio`) expandem
  antes de ler. Polls do `capturar-153-b6.mjs`: 45 s → 180 s (fatia
  antiga, boot da fiel sob contenção de disco).
- Verde: `node --test tests/casca-estrutural.test.mjs` 18/18;
  `npm run check` ok em 323 arquivos; `verify:fidelidade` ok (673).
- Equivalência no despejo real antigo (par Config claro de 14/12,
  fora do repo): compactar fiel+porte → expandir pelo código novo →
  mesmas 3.474 falhas do caminho legado (listas idênticas); base64
  compacto fiel 122.076 / porte 120.656 (≤ 400.000; antes 1.449.496
  com raios). Recaptura nova confirma o `gravado b64=` em log.

## 15/12/2026 — recaptura isolada e medição dos cantos/alças (etapa 3)

Artefatos fora do repo em
`/Volumes/Hd 1tb/summa-slices/comparador-erro-raio-2-base/` (padrão da
fatia antiga): PNGs e despejos dos dois lados, logs e relatórios
estruturais. Build do porte via `comum/pesado.sh` (bundle assinado,
copiado para as bases b6/b7); lançamentos só por
`lancarAppIsolado`/`executarAppIsoladoSincrono` dos scripts b6/b7 com
semente sintética pt-BR; nenhum processo iniciado ficou vivo (os
`opencode serve` da máquina são anteriores à sessão e não foram
tocados).

### Despejo: antes/depois em bytes (mesmos despejos de hoje)

| par | legado (objetos) | compacto | teto |
|---|---|---|---|
| fiel claro | 914.974 raw / 1.220.068 b64 | 74.671 / 99.664 | 400.000 |
| porte claro | 911.026 / 1.214.804 | 72.976 / 97.404 | 400.000 |
| fiel escuro | 915.750 / 1.221.104 | 75.132 / 100.280 | 400.000 |
| porte escuro | 917.823 / 1.223.868 | 74.833 / 99.880 | 400.000 |

O log do porte gravou `gravado b64=97404` (claro) e `99880` (escuro) —
o canal guardado aceitou o despejo cheio nos dois temas sem aumentar
`KEPT_MAX_B64` (o teto em `src-tauri/src/ggb.rs` não foi tocado).

### Configurações (par dos dois temas, fiel×porte)

Recaptura pareada completa (`capturar-153-b6` + `provar-tauri-b6
config` com `B6_SEED_ORIGEM` da fiel, locale pt-BR conferido nos dois
lados): no diálogo de Configurações escopado, **0 falhas e 0 avisos
nos dois temas** — raios longhands e `appearance` computados iguais
(0 divergências de raio/`appearance`; histograma fiel: 0px×4888,
4px×152, 999px×4 nos 4 cantos). Fora do diálogo (fundo) restam 2.835
falhas pré-existentes de estado da mesa atrás do modal — fora do
escopo desta fatia e idênticas nos dois temas. PNGs dos dois temas
lidos: cantos de campos/botões/diálogo conforme a fiel a olho; o
ajuste fino de pixels está na lacuna dos controles `appearance:auto`
abaixo.

### Checkbox do Plano (correção CSS, causa e valores)

Causa: sem regra de raio/aparência no autor
(`.study-plan-row>input[type=checkbox]` só dá 14×14 e `accent-color`),
o WebKit pinta a checkbox nativa squircle (arco medido: recuo 6px na
1ª linha em caixa de 14px) e o Chromium pinta quadrada (recuo 1px).
Correção no shim (`aplicarEstiloCheckboxPlano`, escopada à linha do
Plano, idempotente): `appearance:none`, raio 2px, interior
`--raised`, borda `light-dark(#767676,#858585)`, marcada
`--accent-fill` com a marca redesenhada — todos medidos na fiel (não
tokens novos). Depois, computado do porte confere os valores medidos
nos dois temas (claro: marcada `rgb(48,48,48)`, desmarcada borda
`rgb(118,118,118)`; escuro: `rgb(230,230,230)` / `rgb(57,57,57)` /
`rgb(133,133,133)`, caixa 14×14, raio 2px) e as PNGs recapturadas
(`porte-b7-plano-claro/escuro.png`, lidas) mostram a caixa quadrada
da fiel nos dois estados. Custo computado registrado: `appearance`
`none` × `auto` da fiel nos 3 checkboxes (desligar a pintura nativa
é o mecanismo; o comparador vai acusar ESTILO de appearance nessas
linhas em pares do Plano).

### Spinner do Backup + campo "p." (correção CSS)

O override existente do "p." ganhou os
`.mesa-bkp input[type=number]` com a declaração da própria fiel
(`-webkit-appearance:none;margin:0`, de `pdf-reader-qol.css`): na
foto da galeria a fiel não pinta seta nos campos 24/30/10 e o porte
pintava o stepper do WebKit dentro deles. Depois: a PNG do
`editorpar` recapturada mostra o campo "p." sem setas como na fiel
(mesmo mecanismo/declaração). Lacuna: a foto depois do diálogo de
Backup não foi recapturada (o par r3par roda o fluxo inteiro de
backup nos dois temas); a prova é a regra + teste + mecanismo
demonstrado no "p.".

### Alça de redimensionar (correção CSS)

Causa: o WebKit pinta os traços da alça ~5px mais longe do canto e
mais compridos que o Chromium (perfis de pixels medidos). Correção
(`aplicarEstiloAlcaTextarea`): `textarea::-webkit-resizer` redesenhado
com `repeating-linear-gradient(135deg, var(--border-strong) 0 1px,
transparent 1px 5px)` em caixa de 9×9 no canto (cor = token medido
rgb(141) no claro). Depois (PNG do Plano e do editorpar lidas):
traços entre 2,5px e 10px do canto (envelope medido), contra 1–9px
da fiel e 7–14px do porte antes. Ajuste fino residual de ~1px fica
registrado; `resize:none` não renderiza o pseudo, sem efeito onde a
fiel também não pinta.

### Controles `appearance:auto` de diálogo — medido, sem override (lacuna com número)

Na recaptura pareada, campo Nome e botão Salvar têm raio computado
4px dos dois lados, mas o arco pintado do porte chega à reta ~3px de
dispositivo (1,5px CSS em 2×) depois da fiel. Teste A/B executado e
**revertido**: `appearance:none` escopado aos diálogos custou 14
ESTILO `appearance fiel=auto porte=none` no diálogo e **mudou zero
na pintura** (perfis de arco idênticos antes/depois, nos dois
detectores) — a diferença é do rasterizador de raio do WebKit, não
da pintura nativa. Corrigir o pintado exigiria raio computado
menor no porte, o que o pedido proíbe (afastaria do computado da
fiel). Fica registrado com número/prova, sem override.

### Popover do Plano, seletor de curso, diálogo da anotação

Computados iguais por construção (mesmo CSS/token `--r-md` 8px;
porte medido: popover 8px, diálogo da anotação 8px, textarea 4px) e
PNGs depois lidas conforme a fiel a olho; a varredura fina do arco
do diálogo contaminou com o texto ao redor — lacuna menor sem
override (mover o computado seria pior). O seletor de curso é
botão de raio 0 com menu no mesmo token; sem divergência computada
medida. Marcador "Contando agora": a regra fiel é
`border-radius:var(--r-round)` (999px, círculo intencional nos dois
motores) — sem override, fora da lista do pedido.

## 15/12/2026 — entrega

- Vermelho→verde: testes novos falhando sobre a base e 18/18 verdes
  depois (`node --test tests/casca-estrutural.test.mjs`);
  `npm run check` ok em 323 arquivos; `verify:fidelidade` ok (673).
  Suíte completa não rodada no Mac (fica para o CI, por instrução).
- Inventário da fatia antiga: ERROVISIVEL, raios longhands e polls
  de 180 s trazidos/adaptados; o adendo em
  `RESULTADO-CLASSIFICA-CAIXA.md` já estava na base (não duplicado);
  a conclusão "pintura nativa" foi substituída pelas correções CSS
  acima e pela lacuna medida dos controles `appearance:auto`.
- Lacunas: foto depois do Backup (spinner) não recapturada; fundo
  dos pares (mesa atrás de diálogos) segue divergindo como antes;
  barra de título nativa escura no porte × branca na fiel (cromo,
  fora do escopo de cantos/alças); raio pintado ~1,5px maior no
  WebKit em controles `appearance:auto` (registrado acima).
- Disco no fim: `df -k /` conferido na entrega (≥ 28.311.896 KiB).
  Commit local na branch, sem push e sem trailer; o hash vai na
  mensagem de entrega (não cabe dentro do próprio commit).
