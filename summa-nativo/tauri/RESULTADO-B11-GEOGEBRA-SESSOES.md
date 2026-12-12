# RESULTADO B.11 — GeoGebra entre sessões novas (fiel×fiel, porte×porte, fiel×porte)

Medição sem flip no PARIDADE: fecha a pergunta deixada `[~]` no merge
`b05dff6` (fatia curta) — a regeneração entre sessões novas não tinha
sido provada. Base `a313cb4`, branch desta worktree. Nenhum código de
produto tocado; só método de captura (bounds do enunciado, link do
pack) e artefatos de medição.

## Método exato

- Pack offline 5.4.938.0 baixado de novo para `/tmp` próprio:
  `geogebra-math-apps-bundle-5-4-938-0.zip`, 33.443.047 B, sha256
  `b4bd731751d1e60f939481063f791ec5587eca254749d49da0659192660a6979`
  conferido byte a byte contra o pin; extraído com `pack.json` em
  `/tmp/summa-fatia-janela-prova/pack938`.
- Fiel isolada: cópia própria do desk 1.5.3 em
  `/tmp/summa-fatia-janela-prova/ref153` (`npm ci --omit=dev
  --ignore-scripts` + `electron/install.js`; pin 5.4.938.0 ajustado só
  na cópia pelo script, como nas fatias anteriores).
- Scripts reusados: `scripts/capturar-153-fatia-janela.mjs` (fiel) e
  `scripts/provar-tauri-fatia-janela.mjs` (porte), com duas correções
  de método: bounds semeados `{x:69,y:49,width:1191,height:763}` nos
  dois estados (`desk.json`/`estado.json`) em vez de 1100×700, e link
  simbólico do pack no runtime da fiel em vez de cópia de 116 MB (piso
  de disco, ver Limites). O porte reutilizou o bundle já construído no
  target compartilhado (build 22:59, posterior ao merge `b05dff6`);
  nenhum build pesado nesta fatia, `pesado.sh` não acionado.
- Sessão nova = corrida nova do script: processo lançado, fechado ao
  fim (`derrubar`), relançado com runtime/HOME isolados apagados e
  re-semeados. 2 sessões × 2 temas por lado, gesto ⌘⇧G (atalho) nos
  dois lados (CDP Input na fiel; CGEvent real no porte, com
  `ativar-app.swift` antes da foto). Atalho×atalho entre sessões
  isola a variável sessão; o gesto de menu que o script também faz
  falhou em 2 das 4 corridas da fiel (`bolhas=1`) e não entra no par.
- Figura: `A=(1, 2)`, `B=(4, 1)`, `Line(A, B)` pela API do applet
  (`mesa-ggb://`, offline), como nas evidências. Foto de janela por
  `screencapture -l` e PNG exportado da bolha (`ggbShot`) por gesto.
- Diff: `scripts/comparar-export-geogebra.py` (novo, método das
  evidências: RGB achatado sobre branco via ImageMagick, delta = maior
  diferença entre canais). Validado nos arquivos antigos em disco:
  reproduz exatos 64.617 (3,901%) no claro e 65.835 (3,975%) no escuro,
  com bandas e painel idênticos aos publicados. Análise de bordas e
  fileiras: `scripts/analisar-export-geogebra.py` (novo).

## Os três números entre sessões (exports 1600×1294)

| par (atalho×atalho, sessão 1 × sessão 2) | claro | escuro |
|---|---|---|
| fiel×fiel entre sessões | **0 (0,000%)** | **0 (0,000%)** |
| porte×porte entre sessões | **0 (0,000%)** | **0 (0,000%)** |
| fiel×porte entre sessões | **61.523 (2,972%)** | **61.523 (2,972%)** |

Fiel e porte regeneram byte-idênticos entre sessões novas nos dois
temas; os exports são byte-idênticos entre temas dentro de cada lado
(o canvas do applet tem fundo próprio), por isso fiel×porte repete o
número. Publicado na mesma sessão a 1100×700 (exports 1418×1168):
3,901% claro / 3,975% escuro — mesma ordem de grandeza (o tamanho
mudou com os bounds 1191×763). Regiões do fiel×porte novo (terços por
coluna): esquerdo 39.568 (5,726% da região) · meio 9.798 (1,421%) ·
direito 12.157 (1,763%). Bandas do delta: 1–8: 45.863 · 9–32: 5.955 ·
33–128: 9.052 · 129–255: 653 (fortes >32: 9.705; fracos ≤32: 51.818).

MD5 e tamanhos dos exports (iguais nas 2 sessões e nos 2 temas):

- fiel: `56ddb98e44341726da8c1a57b15f36ea`, 84.516 B, 1600×1294 —
  `capturas-prova-janela/153-{claro,escuro}-atalho-s{1,2}.png`
- porte: `500183298e81a26ed2a43403107cee1f`, 165.173 B, 1600×1294 —
  `capturas-prova-janela/tauri-{claro,escuro}-atalho-s{1,2}.png`

Fotos de janela (todas **2382×1526**, conferidas com `sips`):
`153-claro-janela-atalho-s1.png` (`7dd785bb…`), `-s2` (`04093fae…`),
`153-escuro-janela-atalho-s1.png` (`a1fdbdeb…`), `-s2` (`4d0435ae…`),
`tauri-claro-janela-atalho-s1.png` (`febf6e57…`), `-s2` (`186a51e0…`),
`tauri-escuro-janela-atalho-s1.png` e `-s2` (`068ae00d…`, idênticas).
Exports, overlays e fotos olhados: tema certo por lado, curso
sintético "Cálculo ILucas", nenhuma pasta real.

## Critério de motor (adendo 23:10 BRT) sobre o fiel×porte

Heatmaps em `capturas-prova-janela/diff-sessoes-153-tauri-{claro,
escuro}.png` (fundo = fiel esmaecida; vermelho = delta>32; magenta =
1–32): os diferentes abraçam glifos e traços; a reta f é traço único,
sem cópia fantasma deslocada; pontos A/B só na borda do círculo.

Quantificação por vizinhança (pixel diferente com vizinho não-branco
nos dois lados = borda de glifo/traço; sem vizinho forte nos dois =
fundo/deslocamento):

| classe (raio 2) | pixels (% dos diferentes) | fortes >32 |
|---|---|---|
| borda nos dois lados | 51.923 (84,4%) | 9.226 |
| borda num lado só | 969 (1,6%) | 479 |
| fundo (sem vizinho) | 8.631 (14,0%) | **0** |

(raio 1: 78,1% / 6,5% / 15,4%, fortes 6.688 / 3.017 / 0.) Zero pixel
forte em área de fundo: nenhum conteúdo deslocado; os 14% de fundo são
fracos (≤32), a franja de antialias da grade. O resíduo forte de um
lado só (479 px = 0,023% da imagem a raio 2) é colocação subpixel de
traços finos de 1 px entre rasterizadores.

Caixas do painel Álgebra (lista de objetos, método dos separadores):
separadores fiel `[96, 194, 372, 470]` × porte `[96, 194, 370, 468]`
— fileiras coincidem a 2 px (1 pt); centros dos círculos: A Δ0,0 ·
B Δ0,0 · f Δ+0,5 · Entrada (+) Δ+2,0. Caixas de texto (faixas de
glifo): A (28,65), B (126,163), f linha 1 (230,261) idênticas nos dois
lados; f linha 2 (325,339 × 323,337) a 2 px de limiar de AA.

Quebras e rótulos: mesmos textos com os mesmos truncamentos nos dois
lados e temas — `A = (1…`, `B = (4…`, `f: Ret…`, `= x -`, `Entrada...`
(fileira f em 2 linhas nos dois), eixos −5..5 / −6..6, pontos
A(1,2)/B(4,1) e reta f nas mesmas posições (olhados nos exports e no
recorte ampliado do painel).

Contraste honesto com o par antigo (1100×700, 1418×1168): lá os
separadores derivavam até +42 px e os fortes de um lado só eram
11.056 (raio 1) — deslocamento de layout real entre aquelas duas
cargas. Em 8 cargas novas a 1191×763 (4 por lado) a deriva não se
reproduziu e a regeneração dentro de cada lado é byte-idêntica; a
causa provável daquela carga é assentamento de layout do applet
(timing), sem prova direta além da não-reprodução. Correção nomeada
como proposta (não aplicada; sem reprodução nesta fatia): esperar um
marco de assentamento estável antes do `ggbShot` nos scripts de
captura dos dois lados.

## Veredito por critério

- **Caixas iguais?** Sim neste par: fileiras a ≤2 px, círculos a
  ≤0,5–2 px, textos coincidentes. (O par antigo falharia aqui.)
- **Quebras iguais?** Sim: mesmos textos, mesmos truncamentos, mesma
  fileira f em duas linhas, mesmos eixos e rótulos, nos dois temas.
- **Diffs só em borda de glifo?** Substancialmente sim: 84,4% a raio 2
  com borda nos dois lados, 95,1% dos fortes idem, **0 fortes em
  fundo**; resíduo quantificado de AA subpixel (479 fortes).

A evidência sustenta registrar **"diferença de motor aceita"** para o
par a 1191×763 (Chromium × WKWebView só na rasterização; sem
deslocamento de layout, conteúdo, cor ou posição além de 1 pt de
limiar). A marca `[x]`/`[~]` dos itens GeoGebra é do orquestrador no
merge — o PARIDADE não foi tocado. Se o julgamento for pelo par
antigo, o item segue `[~]` com a correção de assentamento acima.

## Limites honestos

- Gesto de menu da fiel falhou em 2/4 corridas (`bolhas=1`); o par
  medido é atalho×atalho, como pedido para isolar a sessão.
- Exports idênticos entre temas por lado: o "escuro" do fiel×porte só
  se repete; o tema escuro vive na casca (fotos de janela), não no
  canvas do applet.
- Disco: mínimo observado ~18 MB acima do piso de 26.214.400 KiB
  durante as capturas; depois da última captura a deriva externa
  levou a 26.213.468 KiB (abaixo) e a limpeza das cópias próprias em
  `/tmp` devolveu a 26.770.632 KiB. Nenhum build; bundle do porte
  reutilizado do target compartilhado.
- Sem suíte completa (orquestrador no merge); nenhuma suíte tocada
  corrigida além dos dois scripts de captura e dos dois scripts de
  análise novos.
