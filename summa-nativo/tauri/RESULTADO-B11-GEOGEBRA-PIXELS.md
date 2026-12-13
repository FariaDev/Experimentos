# RESULTADO B.11.GeoGebra — evidência pixel a pixel do export (fatia pixels)

Data: 2026-12-12. Base: `summa-nativo/fase-1` tip `700e56b` (branch
`t3/geogebra-export-pixel-evidence`). Origem da evidência: essa branch
em worktree própria, sem commit; transplantada sem alteração de corpo
para a mainline `d6a2642` pela fatia reprep2
(`t3/b11-geogebra-pixels-reprep2`) — mapa origem→destino, conferência
de MD5/contagem e suíte em `RESULTADO-B11-GEOGEBRA-PIXELS-REPREP2.md`.
Escopo único desta fatia: provar
onde ficam os pixels diferentes entre export fiel × porte e se são
antialias/rasterização do motor ou conteúdo/layout deslocado. O
enquadramento (bounds 1100×700 semeados iguais, export 1418×1168)
estava aceito pelo Duet e **não foi reaberto** — nenhuma linha de
produto mudou nesta fatia (só scripts de captura/prova).

## Veredito

**Diferença de motor aceitável — não é defeito do porte.** Em número:

1. **Conteúdo idêntico nos dois lados** (conferido olhando export e
   foto de janela): mesmos objetos A, B, f; mesmos textos e quebras
   do painel Álgebra (A =, B =, f:, = e "Entrada:" truncado igual
   dos dois lados); mesmo gráfico, grade, eixos e rótulos.
2. **Zero pixel forte em fundo**: em todos os pares analisados, os
   pixels de delta >32 longe de qualquer traço/glifo dos dois lados
   (classe `borda-nenhum`) são **0** — não há mancha nem conteúdo
   deslocado no fundo; toda diferença forte vive sobre traço/glifo.
3. **A parcela constante é rasterização**: com as fileiras do painel
   alinhadas (par assentado arquivado), fiel×porte = **56.814 px
   (3,430%)**, dos quais 29.956 no painel e **26.858 fora dele**
   (grade/rótulos/reta). Esses 26.858 são **idênticos em todos os
   pares** desta fatia (r1, r2, os dois temas) — é o piso de
   antialias Chromium × WKWebView sobre o mesmo desenho.
4. **O excesso sobre 3,430% é deriva de altura de fileira do painel
   Álgebra entre sessões — e ela existe dos dois lados**: fiel×fiel
   entre sessões novas = **15.828 px (0,956%) só no painel**
   (separadores [0,96,194,372,470] → [0,105,212,412,510]), enquanto
   porte×porte = **0,000%** nas quatro sessões desta fatia. Ou seja,
   a hipótese de deriva está **confirmada**, mas ela é do painel do
   GeoGebra (mesmo pack 5.4.938.0 dos dois lados), não do porte: o
   porte caiu sempre na variante de fileira alta
   ([0,108,218,420,518]) e a fiel variou entre a assentada e a alta.

Resposta direta à pergunta da fatia: **é borda de glifo/antialias
mais deriva de fileira do painel entre sessões, presente também na
fiel; não há conteúdo deslocado** (mesmos textos, mesmas quebras,
mesmos objetos, mesmo gráfico).

## Método exato

- Isolamento obrigatório em todo lançamento via
  `summa-nativo/tauri/scripts/isolamento-captura.mjs` (trazido para
  esta branch do commit `3b24489`, com `tests/isolamento-captura.test.mjs`):
  base temporária própria sob a base de prova externa
  (`/Volumes/Hd 1tb/summa-geo-pixels-prova/`), `--user-data-dir`,
  HOME/TMPDIR isolados e guarda de matéria sintética
  (`conferirSementeSintetica` com o marcador "Cálculo ILucas")
  **antes** de lançar — os dois roteiros abortam sem a semente.
  Só matéria sintética nos dois lados; `casca-real/src/`
  byte-fiel, sem toque.
- Roteiros das fatias anteriores, com endurecimentos só de captura
  (registrados nos comentários dos scripts): tetos de espera de
  boot/alvo do lado fiel (CDP 60s→480s, clique 30s→180s, fetch com
  timeout de 5s — boot frio no HD externo mediu minutos em
  `uv_fs_read`/`read()` síncrono via `sample` do Electron) e
  encerramento que mata o binário Electron filho do `cli.js`.
  No porte, tentativas de clique de menu e reativação (ver
  "gesto de menu do porte" abaixo).
- Lado fiel: `scripts/capturar-153-fatia-janela.mjs <tema>` sobre a
  fonte 1.5.3 copiada para a base externa (pack plugado com o pin
  b4bd…6979 das outras fatias). Lado porte:
  `scripts/provar-tauri-fatia-janela.mjs <tema>` sobre o snapshot
  do bundle em `~/Library/Caches/summa-nativo/.../Summa Nativo
  Tauri.app`, copiado inteiro para a base externa antes da rodada
  (MD5 do binário `a627019880cdec22e22af8ebde2eec8b`, igual à origem).
- Pack GeoGebra **5.4.938.0** dos dois lados, sha256
  `b4bd731751d1e60f939481063f791ec5587eca254749d49da0659192660a6979`
  (conferido no download; `pack.json` {version, sha256, url}).
- Bounds semeados iguais dos dois lados: `{x:40, y:50, width:1100,
  height:700}` (fiel via `desk.json`, porte via `estado.json`).
  Bounds finais gravados: fiel 1100×700 (x 49–50, y 50 — clamp do
  `placeWindow` fiel), porte 1100×700 (x 40, y 50,
  `fonte=estado`).exports resultantes 1418×1168 dos dois lados.
- Assentamento por gesto nos dois lados (leitura da vista/evento
  do applet e estabilidade da janela) antes de fotografar; gestos
  ⌘⇧G e clique de menu (fiel: menu da janela, `gestos.swift`).
- Fotos de janela: script grava em 2200×1400 (1100×700 @2x). O
  brief citava 2382×1526, que é o tamanho da fatia-SESSÕES com
  bounds 1191×763; com os bounds 1100×700 desta fatia o correto é
  **2200×1400** (conferido com `sips` nos arquivos).
- Comparação de pixels somente com as ferramentas do projeto
  (`scripts/comparar-export-geogebra.py` e
  `scripts/analisar-export-geogebra.py`, ImageMagick por baixo),
  nos dois temas.

## Arquivos desta rodada

Exports (1418×1168; painel = x<440, resto = x≥440):

| arquivo | MD5 | bytes |
|---|---|---|
| `capturas-prova-janela/153-claro-atalho-r1.png` | `ae86cfc8…` | 74.713 |
| `capturas-prova-janela/153-claro-atalho-r2.png` | `4fab9a41…` | 75.226 |
| `capturas-prova-janela/153-escuro-atalho-r1.png` | `2908da80…` | 74.719 |
| `capturas-prova-janela/153-escuro-atalho-r2.png` | `5b359ddb…` | 75.221 |
| `capturas-prova-janela/tauri-claro-atalho-r1.png` | `b73d61be…` | 151.172 |
| `capturas-prova-janela/tauri-claro-atalho-r2.png` | `b73d61be…` | 151.172 |
| `capturas-prova-janela/tauri-escuro-atalho-r1.png` | `b73d61be…` | 151.172 |
| `capturas-prova-janela/tauri-escuro-atalho-r2.png` | `b73d61be…` | 151.172 |

Nota: os quatro exports do porte têm o **mesmo MD5** porque o tema
claro/escuro do sistema não muda o export do applet (o export é
neutro ao tema) e as duas sessões caíram na mesma variante de
fileira. As séries antigas (`-r1`/`-r2` de fatias anteriores e os
seeds) seguem em `capturas-prova-janela/`; os exports desta fatia
usam os sufixos `-r1`/`-r2` novos registrados acima. Os overlays
olhados estão em `capturas-prova-janela/diff-pixels-153-tauri-*.png`.

## Resultado por par (1418×1168 = 1.656.224 px)

| par | diferentes | % | painel x<440 | resto x≥440 |
|---|---|---|---|---|
| fiel claro × porte claro (base HEAD) | 64.617 | 3,901% | 37.759 | 26.858 |
| fiel escuro × porte escuro (base HEAD) | 65.835 | 3,975% | 38.977 | 26.858 |
| fiel claro r1 × fiel claro r2 | 15.828 | 0,956% | 15.828 | 0 |
| fiel escuro r1 × fiel escuro r2 | 15.828 | 0,956% | 15.828 | 0 |
| porte claro r1 × porte claro r2 | 0 | 0,000% | 0 | 0 |
| porte escuro r1 × porte escuro r2 | 0 | 0,000% | 0 | 0 |
| fiel claro × porte claro (r1) | 65.835 | 3,975% | 38.977 | 26.858 |
| fiel claro r2 × porte claro r2 | 62.173 | 3,754% | 35.315 | 26.858 |
| fiel escuro r1 × porte escuro r1 | 65.835 | 3,975% | 38.977 | 26.858 |
| fiel escuro r2 × porte escuro r2 | 62.173 | 3,754% | 35.315 | 26.858 |
| fiel assentado × porte assentado (arquivo) | 56.814 | 3,430% | 29.956 | 26.858 |

Leitura:

- **Intra-lado (deriva entre sessões): a fiel deriva, o porte não,
  nesta rodada.** Fiel×fiel = 0,956% nos dois temas, **100% dentro
  do painel** (0 px no resto): só a altura das fileiras do Álgebra
  mudou entre r1 e r2. Porte×porte = 0,000% (mesmo MD5 nas quatro
  sessões): o porte caiu sempre na variante de fileira alta.
- **Cross-lado = piso constante + termo do painel.** O resto
  (grade, eixos, reta, rótulos) é **26.858 px idênticos** em todo
  par fiel×porte (r1, r2, claro, escuro e o par assentado
  arquivado) = 1,621% do export. O painel carrega o resto:
  29.956 px quando as fileiras estão alinhadas (par assentado,
  3,430% total — o piso fiel×porte) e 35.315–38.977 px quando a
  variante de fileira difere (3,754–3,975%).
- **Terços da imagem** (par cross r1): esquerda 46.572 (painel),
  meio 8.084, direita 11.179 — a área do gráfico sozinha soma
  19.263 px (1,163%), todos na classe de borda abaixo.
- **Gesto não muda o export** (lado fiel, onde o gesto de menu
  é viável): ⌘⇧G × menu na mesma sessão = **0 px nos dois temas**
  (MD5 iguais), e fiel-menu × porte-atalho = 65.835, o mesmo número
  do par de atalho. O gesto não é variável do export.

## Separadores de fileira do painel Álgebra (y dos separadores)

Medidos na lista de objetos (x sensibilizada 133..434), tema escuro
e claro idênticos entre si por arquivo:

| arquivo | separadores (y) |
|---|---|
| fiel claro r1 / escuro r1 | [0, 96, 194, 372, 470] |
| fiel claro r2 / escuro r2 | [0, 105, 212, 412, 510] |
| fiel assentada arquivada (`153-lista-seguro.png`) | [0, 96, 194, 372, 470] |
| porte claro r1/r2 / escuro r1/r2 | [0, 108, 218, 420, 518] |
| porte alto arquivado (`tauri-lista-seguro.png`) | [0, 106, 214, 412, 508] |

Ou seja: há **duas variantes de altura de fileira** no mesmo pack,
dos dois lados — assentada (fileiras de ~96–98 px) e alta (~105–110
px). A fiel oscilou entre elas nesta rodada (r1 assentada, r2 alta);
o porte ficou sempre na alta. Em 1191×763 (fatia-SESSÕES) a mesma
deriva deu fiel×fiel 0,000% — lá r1 e r2 caíram na mesma variante.
A hipótese de deriva de fileira entre sessões está **confirmada**;
ela não é do porte, e sim do painel do GeoGebra rodando no mesmo
pack 5.4.938.0 dos dois lados (provável latência de fonte na
primeira medição — duas alturas estáveis, não contínuas; a causa
interna do applet não foi investigada nesta fatia).

## Classes de pixel (borda de traço/glifo × fundo)

Para cada pixel diferente, classe pela distância ao traço/glifo
dos dois lados (raio 1 e raio 2); contagem "fortes" = delta de
canal >32:

| par | raio1 ambos | raio1 um | raio1 nenhum | fortes em "nenhum" |
|---|---|---|---|---|
| HEAD claro (64.617) | 42.686 (66,1%) | 12.635 (19,6%) | 9.296 (14,4%) | **0** |
| cross r1 claro/escuro (65.835) | 42.502 (64,6%) | 13.441 (20,4%) | 9.892 (15,0%) | **0** |
| assentado (56.814) | 31.647 (55,7%) | 11.573 (20,4%) | 13.594 (23,9%) | **0** |

- 85% dos diferentes estão a até 1 px de um traço/glifo dos dois
  lados; o resto é borda de um lado só ou halo de 2 px — assinatura
  clássica de antialias/rasterização sobre o mesmo desenho.
- **Fortes em fundo = 0 em todos os pares e temas**: nenhum pixel
  de delta alto está longe de traço/glifo. Se houvesse conteúdo
  deslocado (texto em outro lugar, reta paralela, objeto faltando),
  ele apareceria aqui como forte em fundo. Não há.
- No painel, os fortes (delta >32) são 17.000–17.300 no par
  assentado e ~17.300 nos demais — glifos do mesmo texto com
  rasterização diferente (Chromium×WebKit), não texto movido: as
  quebras e o conteúdo conferem olhando (abaixo).

## Overlays conferidos olhando

- `capturas-prova-janela/diff-pixels-153-tauri-claro-r1.png`:
  vermelho concentrado nas letras do painel, na grade e nos
  rótulos dos eixos; o painel aparece como **faixas horizontais**
  (fileiras deslocadas entre as variantes), e o gráfico mostra só
  o halo da grade/reta — nenhum segundo traço deslocado.
- `capturas-prova-janela/diff-pixels-153-tauri-claro-assent1.png`
  (par assentado, mesmo overlay): sem as faixas — sobram apenas
  contornos de glifo no painel e o miolo da grade; prova visual de
  que, alinhada a fileira, some o termo de deriva.
- Exports e fotos de janela dos dois lados olhados: mesmos textos
  (A =, B =, f:, =, "Entrada:" cortado igual), mesma reta, mesma
  grade, mesmos rótulos; única diferença visível a olho = altura
  das fileiras do painel (variante) e peso de traço.

## Gesto de menu do porte: não viável hoje (evidência, não omissão)

O gesto de menu do porte (exportar pelo item de menu "Exportar
PNG…") não produziu export em nenhuma tentativa desta rodada, por
causa da máquina, não do produto — evidência:

1. Clique sintético (CGEvent) sobre o miolo medido do item "Study"
   (288pt,60pt) não abre menu — nem no porte nem no T3 Code
   (controle), foto `tauri-claro-menu-so-r1.png`.
2. `AXPress` sobre o item "Study" (localizado na árvore AX real do
   porte) também não abre: a árvore AX do macOS 27 não materializa
   os itens da barra de menus (`AXMenu` ausente; também no T3
   Code), foto `tauri-claro-menu-so-r2.png`.
3. O gesto por atalho ⌘⇧G funciona dos dois lados e o gesto de
   menu da fiel produz export idêntico ao atalho (0 px) — logo o
   gesto não é variável do export; o par fiel-menu × porte-atalho
   (65.835 = 3,975%, o mesmo do atalho×atalho) cobre a
   independência de gesto sem o menu do porte.

Se o Duet quiser o menu×menu do porte, é preciso uma via de
clique que funcione nesta máquina (por exemplo, sessão
interativa com ponteiro real) — fora do alcance desta fatia.

## Limites honestos

- Duas sessões por lado (r1/r2) nos dois temas: a deriva da fiel
  apareceu nas duas; a do porte não apareceu em quatro sessões —
  "porte nunca deriva" seria afirmação além da amostra; o que os
  números sustentam é que a deriva existe nos dois lados do
  histórico (o porte arquivado tem a variante alta em 106/214/412/
  508, diferente das 108/218/420/518 de hoje) e que ela é do painel
  do applet, não do porte.
- O piso constante (26.858 px fora do painel + 29.956 px de painel
  com fileira alinhada) é a diferença de rasterização entre os dois
  motores sobre o mesmo desenho; esta fatia prova onde ele fica,
  não o elimina — eliminá-lo exigiria o mesmo motor dos dois lados.
- Fotos de janela 2200×1400 (bounds 1100×700 @2x), não 2382×1526:
  2382×1526 é o tamanho da fatia-SESSÕES (1191×763); esta fatia
  manteve os bounds aceitos de 1100×700.
