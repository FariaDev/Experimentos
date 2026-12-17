# RESULTADO — amostra de ALINHAMENTO em float (despejo-float, 17/12/2026)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/fix-paleta-2`,
branch `t3/despejo-float`, HEAD da base `eccd7003b37331723ecfa8caca766656025a3a25`.
Tema único da amostra: **claro**. Amostra de 4 telas das famílias com mais
candidatas nas tabelas de `RESULTADO-ALINHAMENTO-CLASSES.md`, recapturadas com
o despejo novo de 8 campos (`rectF` com 2 casas). `casca-real/src`,
`ESTADO.md`, `PARIDADE.md` e sementes intocados; nenhum dado real; apps só por
`scripts/isolamento-captura.mjs`; sem rede real; sem subagentes, `git stash`,
push ou trailer.

## Ambiente e build

- Antes das capturas: `NSScreen.screens.count = 1` (13:44, 13:52, 13:53 e
  14:03); `pmset -g assertions | grep UserIsActive` → `UserIsActive 0`;
  `uptime` 13:44 `load averages: 1.80 2.44 3.05` (entrada de build) e 13:52
  `4.11 3.47 3.22`.
- Build único pela trava: `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home
  CARGO_NET_OFFLINE=true ./scripts/build-macos-assinado.sh` (log local
  `/tmp/float-amostra-build.log`), 13:47–13:50: `Finished release profile
  ... in 2m 45s`, `Summa.app` 25.72 MiB + dmg 11.49 MiB, assinado com
  `Learning Canvas Code Signing` (notarização pulada: sem `APPLE_ID`,
  `APPLE_PASSWORD`, `APPLE_TEAM_ID`). Binário copiado imediatamente para
  `$HOME/Library/Caches/summa-nativo/float-amostra-prova/Summa.app`:
  MD5 `1abc47c8973dacd1ef48e024efc9696f`, SHA-256
  `43061265d5c40644b2418127e7474d8a48b096ce8757dfe57bc7d5127633dd2c`.
- `target-tauri/debug` não existia (nada a apagar); `target-tauri/release`
  ficou intocado. Disco livre ao início do build: 46.043.980 KiB; ao fim deste
  trabalho (após limpeza): ver seção Fecho.

## Mudanças de harness (fora do produto)

- `scripts/classificar-alinhamento.mjs`: completada a pendência registrada em
  `RESULTADO-DESPEJO-FLOAT.md:117`. `carregarDespejo` lê `rectF` (2 casas) e
  `coordenadasFracionarias` passa a olhar `rectF`; `interpretarFalha` marca o
  modo float pela presença de `; delta=`; `acharOcorrencia`/`valorDaBorda`
  usam `rectF` no modo float e `rect` no modo inteiro; delta arredondado a
  centésimos. Regressão nos 154 pares antigos: **154 pares / 1951 falhas /
  0 avisos / 632 candidatas**, idêntico ao commit anterior.
- `scripts/capturar-153-b6.mjs:142`: seed passa `releaseNotesSeen: '1.5.3'`
  (o mesmo que `capturar-153-g4` e o espelho do porte já usam). Sem isso a
  fiel desta worktree abria o diálogo de Novidades depois que o roteiro
  tentava fechá-lo (corrida), e o despejo do Recursos tinha 1553 linhas com o
  diálogo sobreposto; com o seed alinhado o par ficou com 1318 × 1318 linhas,
  igual ao porte e à recaptura anterior.
- Nada em `casca-real/`, `casca.html` ou `src-tauri/` foi alterado.

## Telas, roteiros e artefatos (`capturas-alinhamento-float/`)

Todos os 4 pares têm `body` `[0,0,1190,731]` nos dois lados, `locale` `pt-BR`,
JSON de 8 campos (`rectF` presente) e PNG 2380×1526 (DPR 2; barra de título
32 CSS px no topo do PNG).

| tela | fiel (roteiro) | porte (roteiro) | arquivos | linhas fiel/porte | falhas ALINHAMENTO |
|---|---|---|---|---:|---:|
| Configurações › Recursos | `scripts/capturar-153-b6.mjs claro pt ... Recursos` (CDP) | `scripts/provar-tauri-g4.mjs config claro recursos` (`SUMMA_NATIVO_LADO_PROVA=estrutura`) | `fiel-config-recursos-claro.{json,png}` × `porte-config-recursos-claro.{json,png}` | 1318/1318 | 5 |
| Paleta ⌘K | `scripts/capturar-153-g4.mjs claro paleta ...` (CDP) | `scripts/provar-tauri-g4.mjs paleta claro` (`SUMMA_NATIVO_LADO_PROVA=estrutura`) | `fiel-paleta-claro.{json,png}` × `porte-paleta-claro.{json,png}` | 1476/1476 | 3 |
| Mesa do tutor (pós-turno, hover) | `scripts/capturar-153-tutormesa.mjs claro` (`TUTORMESA_TRAVADO=1`, fake OpenCode determinístico) | `scripts/provar-tauri-tutormesa.mjs claro` (`SUMMA_TUTORMESA_APP=...`, `TUTORMESA_DUMP`) | `fiel-tutor-mesa-claro.{json,png}` × `porte-tutor-mesa-claro.{json,png}` + `probe-*` + `medicao-*` | 317/320 | 23 |
| Tela inteira do tutor — lateral | `scripts/capturar-153-tutorreal.mjs lado claro` (fake) | `scripts/provar-tauri-tutorreal.mjs lado claro` (`SUMMA_TUTORREAL_APP=...`; dump do `ggb-kept` decodificado por `estrutural-do-log.mjs`) | `fiel-tutor-real-lado-claro.{json,png}` × `porte-tutor-real-lado-claro.{json,png}` | 199/205 | 3 |

- Os dois lados do porte G4 foram decodificados de
  `ggb-kept/sonda-estrutura.kept.json` por `scripts/estrutural-do-log.mjs`
  (recusa locale ≠ pt-BR); os dois lados da fiel saíram por CDP.
- Tutormesa/tutorreal rodaram com `HOME` temporário próprio (cópia isolada de
  `casca-b7-prova/virgem` e symlink `casca-b11f5-prova/ref153` só-leitura),
  `SUMMA_TUTORMESA_FONTE`/`SUMMA_TUTORREAL_APP` apontando para a fonte 1.5.3
  e para o `.app` copiado; nenhum `/Applications`.
- **Popover de modelos do OpenCode não foi recapturado**: é a maior família
  antiga (170 candidatas em `capturas-opencode-popover-rolagem*`), mas os
  roteiros existentes (`scripts/capturar-153-opencode-popover-rolagem.mjs` e
  `scripts/provar-tauri-opencode-popover-rolagem.mjs`) declaram `Fora do CI
  (rede + login copiado)` e exigem `opencode serve` real, cópia do login e
  prova viva de custo zero no `/api/model`; isso colide com `Sem rede real`.
  A 4ª tela escolhida foi `capturas-tutor-real-tela-inteira` (86 candidatas
  antigas), cenário `lado`.

## Hashes de estado

Hashes SHA-256 lidos dos arquivos de estado dos runtimes isolados (fiel:
`desk.json`/`config.json`; porte: `estado.json`/`config.json`). Para os dois
pares G4, `hashEstadoDados` da projeção usada pelo teste do espelho
(`{courseId, session, courseStates, uiLanguage, releaseNotesSeen, pdfs}`) é
igual nos dois lados; `desk.json`/`config.json` da fiel e do porte também são
byte a byte iguais (o porte copia a semente da fiel via
`montarEspelhoPorteG4`).

| par | fiel desk.json | fiel config.json | porte estado.json | porte config.json | hashEstadoDados (projeção) |
|---|---|---|---|---|---|
| config-recursos | `97df5da2b2da7cff4f28f05c5232991c4fce1f8a02af28dfc4c31ca33dfea637` | `2e28b7274efac102c34349bb844f1c884cda9eed106dd01f56d20813d9dcbad5` | `6bb5d0c871153f3095101026ebebcca7cf303153a897ad822c0af4a5db2b0cad` | `2e28b7274efac102c34349bb844f1c884cda9eed106dd01f56d20813d9dcbad5` | fiel = porte = `9af28947f34934fc93d4595011be3eb17b5e4c313867484adb2e08294ac8cf43` |
| paleta | `9dab3786c161821ac27cfe2a45f83e5a25b55501a2faa79052530f255f4518e7` | `d6ecdb8d005574c12e001aba105a41aa4cc0dbf56e2a1bba8615dd3743ef9764` | `ac5b0cd849b2de7e44588047a4125b88abfbc72ed81060d32fce658fdafe57b5` | `d6ecdb8d005574c12e001aba105a41aa4cc0dbf56e2a1bba8615dd3743ef9764` | fiel = porte = `3659a5e54cbc7928a71f1b7854d556cd259fd165851d97fae98b6127178f5c7f` |
| tutor-mesa | `a1d57cf43f3a0b0e2a01bc3890fa2b9f09eb1b0ad2c3d1c9587b618991ff0f9f` | `34b2e6b44a7db28ee325db6479824572417ab5f3b6676b4c463f804262585601` | `c19b9b7e8afb80657550e13c9a9deb5ebdfe1402eb0e5fc9e2bb298e954b9791` | `b289e0162ebd243c8a04dc9d2a81a610cef484f852b0e70563172daebcbeec8c` | roteiros legados sem metadado |
| tutor-real-lado | `1d8e90a05bbe0839da432bf63b2f221d0edd73f2674ce2faf27b1aaf2426388b` | `2b4639590185f8c84b140c669ada2ba824fa9ce3a5375fd6859bf34ec906c216` | `97f321a4d7f3bc327bef357e5242aefcce759ec7a909c616d96b38d6e42cf6d0` | `26848ff1f17211392e2d565edd19d35516f0833c24aef158fd736fff576cbe0f` | roteiros legados sem metadado |

**O que não bateu nos pares do tutor (registrado, não escondido):** os
roteiros `capturar-153-tutormesa`/`provar-tauri-tutormesa` e
`capturar-153-tutorreal`/`provar-tauri-tutorreal` são legados: não chamam
`montarEstadoTravado`/`gravarEstadoLado` e não emitem o metadado
`estado-par-captura`; os arquivos de estado dos dois lados diferem em
representação e em sobras do `virgem` B.7 (ex.: `studyPlan` vazio na fiel ×
herdado do `virgem` no porte; `livros/` e `estudo/{review,activities}.json`
no porte e ausentes na fiel). No `tutor-real-lado` também há divergência de
`study.title` (vazio na fiel porque o cenário `lado` não preenche
`#exercise-title`; `"Lista de teste — limites"` no porte). Os PNGs/despejos
usados nesta amostra são os desses runtimes; as 34 falhas de ALINHAMENTO
foram medidas nos dois lados. Pela regra “Prova sem semente” esses dois pares
**não sustentam `[x]`**; ficam como amostra de medição e a lacuna é dos
roteiros legados de tutor.

## Classificador e método de classe / tinta

- `node scripts/classificar-alinhamento.mjs --json` (e sem `--json`) sobre a
  árvore com os pares novos: **158 pares** (154 antigos + 4 novos), **1985
  falhas ALINHAMENTO** (1951 antigas + 34 novas), **0 avisos
  `CAMINHO-AMBIGUO`**, **`coordenadasFracionarias: true`**, **643 candidatas**
  (632 antigas + 11 novas pelo critério antigo delta≥2 ou contêiner de
  layout). Os 154 pares antigos permanecem com 1951 falhas/632 candidatas.
- **Tinta do glifo:** recorte do nó em `rectF` nos PNGs dos dois lados,
  coordenada de dispositivo `(x*2, (y+32)*2)` (DPR 2 + barra de título 32
  CSS), expandido 1 CSS px, recortado à viewport e ao contêiner de rolagem
  `#messages` quando na árvore; fundo = cor modal do recorte; tinta = pixel
  com diferença máxima de canal > 40 do fundo. “Mesmo lugar” = bbox e
  centroide de tinta dentro de **1 px de dispositivo (0,5 CSS)**; os deltas
  exatos em px de dispositivo estão na tabela e no
  `analise-alinhamento-float.json`. Nós em MathML oculto (KaTeX
  `.katex-mathml` com clip de 1 px), fora do clip de `#messages`, atrás de
  diálogo ou fora da viewport são registrados como **sem tinta visível**.
- **Classes usadas** (cada falha recebe uma classe primária):
  - **(i)** texto/glifo (ou controle de formulário dentro de rótulo, anotado)
    com delta < 1 px;
  - **(ii)** texto/glifo com delta ≥ 1 px;
  - **(iii)** contêiner de layout (ou ícone) assimétrico;
  - **(iv)** nó cujo par de alturas bate a tabela medida de
    `line-height: normal` (`capturas-line-height-normal/fiel.json` ×
    `porte-webkit.json`, lidas via `origin/t3/line-height-normal-fiel`);
    cruzada com o alcance da regra daquela fatia (`#about-dialog`).

## Tabela por classe (34 falhas novas)

| classe | critério / observação | contagem | exemplos |
|---|---|---:|---|
| **(i)** | texto/glifo com delta < 1 px; 2 são `input` (controle) dentro de `label` em Configurações | **24** (22 texto/glifo + 2 controles) | config #4 `input#cfg-web-search` em `label`: delta 0.02, tinta mesmo lugar (Δcent `[-0.06,0.99]` dev); mesa-tutor #15 `span` "x → 2" em `span`: delta 0.01, tinta **não** mesmo lugar (bboxΔ `[-2,-1,-2,0]` dev); mesa-tutor #4 `mi` em `mrow` (MathML oculto): delta 0.01, sem tinta |
| **(ii)** | texto/glifo com delta ≥ 1 px | **3** | mesa-tutor #2 `mi×mi` em `mrow`: delta 3.90, MathML oculto, sem tinta; mesa-tutor #11 `math` em `span`: delta 80.73, MathML oculto, sem tinta |
| **(iii)** | contêiner de layout assimétrico (nenhum ícone) | **4** | config #1 e paleta #1 `div` em `div` (grade do PDF de fundo): delta 0.17, `[0,84,754,1067]` × `[0,84,752,1064]`; config #2 e paleta #2 mesmos `div` deslocados (`y=1157`, fora da viewport) |
| **(iv)** | altura normal 12px IBM Plex Sans = 16×15 na tabela; regra da fatia escopada em `#about-dialog` | **3** | paleta #3 / tutor-real-lado #3 / config #3 `p` "Pergunte aqui." em `#tutor-state`: delta 0.02, alturas 16×15, tinta mesmo lugar (bbox `[1914,646,2065,668]`, idêntico nos dois lados) |

Resumo de tinta nas 34: **16** com tinta comparada (**10 mesmo lugar**
— 2 `input`, 5 spans da mesa do tutor, "Só aqui" e os 2 `p` visíveis de
classe iv — e **6 não mesmo lugar**), **14** sem tinta visível em nós de
texto/controle (8 MathML oculto, 5 fora do clip `#messages` na mesa do tutor,
1 atrás do diálogo de Configurações) e **4** contêineres sem glifo próprio
(1 atrás do diálogo, 2 fora da viewport e 1 com o recorte visível comparado,
11,67% de diferença). Conferir a coluna
“tinta” na tabela completa.

- **Efeito de `line-height: normal` (iv):** a tabela medida confirma 12px
  IBM Plex Sans → **16 px na fiel × 15 px no WebKit**; o `p` "Pergunte aqui."
  mede exatamente 16×15. A regra da fatia `line-height-normal-fiel` é
  escopada em `#about-dialog`, então **não vale** em `#tutor-state` e os 3
  casos continuam como estão; se o mesmo valor medido (16 px) fosse estendido
  a esse `p`, a altura igualaria (15→16), mas o delta de ALINHAMENTO é
  horizontal (`SIMETRIA-H`, 0.02 px da centralização de 77.7 px em 390 px) e
  não há prova de que o delta sumiria (override não testado). Os outros nós
  de texto com falha não batem a tabela (KaTeX/MathML fora dela; "Só aqui"
  11px mede 15.4×15.39 e "OpenCode" 12px mono mede 16.8×16.8, line-height
  explícito e não `normal`).

## Tabela completa das 34 falhas (por par)

| # | par | classe | tipo | delta | nó (folha) | contêiner | tinta do glifo / recorte |
|---:|---|---|---|---:|---|---|---|
| 1 | config | (iii) | SIMETRIA-V | 0.17 | `div` "Capitulo 1 - pagina impressa" (contêiner de layout) | `div` (contêiner de layout) | sem tinta: encoberto por body>dialog:nth-of-type(8) |
| 2 | config | (iii) | SIMETRIA-V | 0.17 | `div` "Capitulo 1 - pagina impressa" (contêiner de layout) | `div` (contêiner de layout) | sem tinta: fora da viewport (y=1157) |
| 3 | config | (iv) | SIMETRIA-H | 0.02 | `p` "Pergunte aqui." (texto/glifo) | `div` (contêiner de layout) | sem tinta: encoberto por body>dialog:nth-of-type(8) |
| 4 | config | (i) | SIMETRIA-V | 0.02 | `input` #cfg-web-search (controle) | `label` (texto/glifo) | mesmo lugar (bbox [2105,1037,2188,1081]; Δcent [-0.06,0.99]) |
| 5 | config | (i) | SIMETRIA-V | 0.02 | `input` #cfg-composer-along (controle) | `label` (texto/glifo) | mesmo lugar (bbox [2107,1371,2186,1397]; Δcent [0.2,0.52]) |
| 1 | paleta | (iii) | SIMETRIA-V | 0.17 | `div` "Capitulo 1 - pagina impressa" (contêiner de layout) | `div` (contêiner de layout) | contêiner sem glifo; recorte PNG difere 227820/1951776 px (11.67%) |
| 2 | paleta | (iii) | SIMETRIA-V | 0.17 | `div` "Capitulo 1 - pagina impressa" (contêiner de layout) | `div` (contêiner de layout) | sem tinta: fora da viewport (y=1157) |
| 3 | paleta | (iv) | SIMETRIA-H | 0.02 | `p` "Pergunte aqui." (texto/glifo) | `div` (contêiner de layout) | mesmo lugar (bbox [1914,646,2065,668]; Δcent [0.45,0.06]) |
| 1 | mesa-tutor | (i) | BORDA-ESQUERDA | 0.01 | `span×span` "f(x) = x^2 f ( x ) = x 2 \| f" (texto/glifo) | `span` (texto/glifo) | sem tinta: fora do clip de #messages |
| 2 | mesa-tutor | (ii) | BORDA-BASE | 3.90 | `mi×mi` "f" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 3 | mesa-tutor | (ii) | BORDA-BASE | 3.91 | `mi×msup` "f" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 4 | mesa-tutor | (i) | BORDA-BASE | 0.01 | `mi×msup` "x" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 5 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "x 2" (texto/glifo) | `span` (texto/glifo) | sem tinta: fora do clip de #messages |
| 6 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "2" (texto/glifo) | `span` (texto/glifo) | sem tinta: fora do clip de #messages |
| 7 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "x" (texto/glifo) | `span` (texto/glifo) | sem tinta: fora do clip de #messages |
| 8 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "2" (texto/glifo) | `span` (texto/glifo) | sem tinta: fora do clip de #messages |
| 9 | mesa-tutor | (i) | BORDA-ESQUERDA | 0.01 | `span×span` "2 2 \| 2" (texto/glifo) | `span` (texto/glifo) | mesmo lugar (bbox [1790,232,1804,252]; Δcent [-0.51,-0.13]) — recorte parcial no clip |
| 10 | mesa-tutor | (i) | SIMETRIA-H | 0.02 | `span` "2" (texto/glifo) | `span` (texto/glifo) | mesmo lugar (bbox [1790,232,1804,252]; Δcent [-0.51,-0.13]) — recorte parcial no clip |
| 11 | mesa-tutor | (ii) | SIMETRIA-H | 80.73 | `math` "\lim_{x \to 2} x^2 = 4" (texto/glifo) | `span` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 12 | mesa-tutor | (i) | BORDA-BASE | 0.19 | `msup×mn` "x 2" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 13 | mesa-tutor | (i) | SIMETRIA-V | 0.13 | `mn` "2" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 14 | mesa-tutor | (i) | BORDA-BASE | 0.12 | `mi×mn` "x" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 15 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "x → 2" (texto/glifo) | `span` (texto/glifo) | NÃO mesmo lugar (bboxΔ [-2,-1,-2,0] dev; Δcent [-1.74,-0.17] dev) |
| 16 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "x → 2" (texto/glifo) | `span` (texto/glifo) | NÃO mesmo lugar (bboxΔ [-2,-1,-2,0] dev; Δcent [-1.74,-0.17] dev) |
| 17 | mesa-tutor | (i) | SIMETRIA-H | 0.02 | `span` "2" (texto/glifo) | `span` (texto/glifo) | NÃO mesmo lugar (bboxΔ [1,-1,-2,-4] dev; Δcent [-2.06,-1.45] dev) |
| 18 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "2" (texto/glifo) | `span` (texto/glifo) | NÃO mesmo lugar (bboxΔ [1,-1,-2,-4] dev; Δcent [-2.06,-1.45] dev) |
| 19 | mesa-tutor | (i) | SIMETRIA-H | 0.01 | `span` "4" (texto/glifo) | `span` (texto/glifo) | NÃO mesmo lugar (bboxΔ [-2,-1,-3,-1] dev; Δcent [-2.24,-1.46] dev) |
| 20 | mesa-tutor | (i) | BORDA-ESQUERDA | 0.02 | `span×span` "x = 2 x = 2 \| x = 2" (texto/glifo) | `span` (texto/glifo) | mesmo lugar (bbox [1801,490,1885,514]; Δcent [-0.44,0]) |
| 21 | mesa-tutor | (i) | SIMETRIA-V | 0.19 | `mn` "2" (texto/glifo) | `mrow` (texto/glifo) | sem tinta: MathML oculto (katex-mathml clip) |
| 22 | mesa-tutor | (i) | BORDA-ESQUERDA | 0.01 | `span×span` "2{,}01 2,01 \| 2 , 01" (texto/glifo) | `span` (texto/glifo) | mesmo lugar (bbox [2037,586,2102,616]; Δcent [-1,0.03]) |
| 23 | mesa-tutor | (i) | SIMETRIA-H | 0.02 | `span` "2 , 01" (texto/glifo) | `span` (texto/glifo) | mesmo lugar (bbox [2037,586,2102,616]; Δcent [-1,0.03]) |
| 1 | tutor-real-lado | (i) | SIMETRIA-V | 0.02 | `span` #sidechat-engine "OpenCode" (texto/glifo) | `h3` (texto/glifo) | NÃO mesmo lugar (bboxΔ [0,2,-4,0] dev; Δcent [-2.22,0.73] dev) |
| 2 | tutor-real-lado | (i) | SIMETRIA-V | 0.01 | `span` #sidechat-scope-note "Só aqui" (texto/glifo) | `div` (contêiner de layout) | mesmo lugar (bbox [1243,1399,1313,1420]; Δcent [-0.9,0]) |
| 3 | tutor-real-lado | (iv) | SIMETRIA-H | 0.02 | `p` "Pergunte aqui." (texto/glifo) | `div` (contêiner de layout) | mesmo lugar (bbox [1914,646,2065,668]; Δcent [-0.91,0.06]) |

As linhas 2 de config/paleta são os contêineres abaixo da viewport
(`y=1157 > 731`). As linhas 1 de config/paleta são os contêineres grandes da
grade do PDF atrás do modal/paleta; a de config está parcialmente coberta
pelo diálogo e a de paleta tem só o recorte visível comparado (11,67%).

## Lista completa das (ii)

- **mesa-tutor #2** — `BORDA-BASE` delta **3.90 px** — `mi×mi` (texto/glifo)
  em `mrow` (texto/glifo); tinta: sem tinta (MathML oculto, clip de
  `.katex-mathml`).
  - folhas: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)>mi:nth-of-type(1)` × `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)>mi:nth-of-type(2)`
  - contêiner: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)`
  - rectF fiel: `[[888.3,33.03,10.48,12.38],[904.82,37.27,10.15,8.14]]`; porte:
    `[[888.28,32.3,10.47,16.98],[905.23,36.5,10.14,8.88]]`; contêiner fiel
    `[888.3,28.59,73.05,20.05]`; porte `[888.28,30.48,73.88,18.8]`.
- **mesa-tutor #3** — `BORDA-BASE` delta **3.91 px** — `mi×msup`
  (texto/glifo) em `mrow` (texto/glifo); tinta: sem tinta (MathML oculto).
  - folhas: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)>mi:nth-of-type(1)` × `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)>msup:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)>mrow:nth-of-type(1)`
  - rectF fiel: `[[888.3,33.03,10.48,12.38],[941.26,28.59,20.09,16.82]]`; porte:
    `[[888.28,32.3,10.47,16.98],[945,30.48,17.16,14.89]]`; contêiner fiel
    `[888.3,28.59,73.05,20.05]`; porte `[888.28,30.48,73.88,18.8]`.
- **mesa-tutor #11** — `SIMETRIA-H` delta **80.73 px** — `math`
  `"\lim_{x \to 2} x^2 = 4"` (texto/glifo) em `span` (texto/glifo); tinta:
  sem tinta (MathML oculto).
  - folha: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(2)>span:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)>math:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(3)>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(2)>span:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)`
  - rectF fiel: `[[989.5,119.87,1,29.07]]`; porte: `[[988.5,119.59,81.73,27.39]]`;
    contêiner fiel `[989.5,119.87,1,1]`; porte `[988.5,119.59,1,1]`.
- Nenhuma outra falha tem delta ≥ 1 px: as (ii) são exatamente essas 3, todas
  no MathML oculto do KaTeX da mesa do tutor (sem tinta no PNG).

## Lista completa das (iii)

- **config #1** — `SIMETRIA-V` delta **0.17 px** — `div` (contêiner de
  layout) em `div` (contêiner de layout); tinta: contêiner da grade do PDF
  atrás do diálogo de Configurações (recorte parcialmente coberto).
  - folha: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)`
  - rectF fiel: `[0,84,754,1067]`; porte: `[0,84,752,1064]`; contêiner fiel
    `[0,84,754,1067]`; porte `[0,84,752,1064.17]`.
- **config #2** — `SIMETRIA-V` delta **0.17 px** — `div` em `div`; tinta: sem
  tinta (fora da viewport; `y=1157`).
  - folha: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(2)`
  - rectF fiel: `[0,1157,754,1067]`; porte: `[0,1154.17,752,1064]`; contêiner
    fiel `[0,1157,754,1067]`; porte `[0,1154.17,752,1064.17]`.
- **paleta #1** — `SIMETRIA-V` delta **0.17 px** — `div` em `div`; tinta:
  contêiner sem glifo; recorte PNG difere 227820/1951776 px (11,67%) — grade
  do PDF atrás da paleta.
  - folha: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(1)`
  - rectF fiel: `[0,84,754,1067]`; porte: `[0,84,752,1064]`; contêiner fiel
    `[0,84,754,1067]`; porte `[0,84,752,1064.17]`.
- **paleta #2** — `SIMETRIA-V` delta **0.17 px** — `div` em `div`; tinta: sem
  tinta (fora da viewport; `y=1157`).
  - folha: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)`
  - contêiner: `body>main:nth-of-type(1)>section:nth-of-type(2)>div:nth-of-type(9)>section:nth-of-type(1)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>div:nth-of-type(2)`
  - rectF fiel: `[0,1157,754,1067]`; porte: `[0,1154.17,752,1064]`; contêiner
    fiel `[0,1157,754,1067]`; porte `[0,1154.17,752,1064.17]`.
- Nenhum ícone assimétrico apareceu nas 34 novas; as (iii) são essas 4
  (2 caminhos repetidos em Configurações e Paleta, que têm a mesma grade do
  PDF de fundo).

## Lista completa das (iv)

- **config #3** — `SIMETRIA-H` delta **0.02 px** — `p` "Pergunte aqui." em
  `div` (contêiner de layout); alturas 16 × 15 (tabela 12px sans: 16 × 15);
  tinta: sem tinta (encoberto pelo diálogo de Configurações).
- **paleta #3** — `SIMETRIA-H` delta **0.02 px** — mesmo `p`/`div`; alturas
  16 × 15; tinta: mesmo lugar (bbox `[1914,646,2065,668]`; Δcent
  `[0.45,0.06]` dev).
- **tutor-real-lado #3** — `SIMETRIA-H` delta **0.02 px** — mesmo `p`/`div`;
  alturas 16 × 15; tinta: mesmo lugar (bbox `[1914,646,2065,668]`; Δcent
  `[-0.91,0.06]` dev).
- Nenhum outro nó bate a tabela de `line-height: normal` nos tamanhos das
  tabelas medidas; a regra da fatia `line-height-normal-fiel` é escopada em
  `#about-dialog` e não altera `#tutor-state`.

## Artefatos e reprodução

- Pasta nova `capturas-alinhamento-float/`: 4 pares (`fiel-*`/`porte-*.json`
  e `.png`), `probe-*`/`medicao-*` do tutormesa, `resumo.json` (metadados,
  hashes, contagens) e `analise-alinhamento-float.json` (por falha: tipo, nó,
  contêiner, delta, rectF, classe, tinta, line-height).
- `node scripts/classificar-alinhamento.mjs --json` → JSON completo com 158
  pares; os novos podem ser filtrados por `capturas-alinhamento-float`.
- Gates rodados nesta worktree: `node --test
  tests/estrutural-alinhamento.test.mjs tests/casca-estrutural.test.mjs
  tests/estado-par-captura.test.mjs` → **41 pass / 0 fail**; `npm run check`
  → `sintaxe ok em 433 arquivos` e `guarda-sementes ok (62 entradas, 148
  declarações)`; `npm run verify:fidelidade` → 673 arquivos conferem.
- Não foi adicionado teste unitário novo ao `classificar-alinhamento.mjs`; a
  parte float foi exercitada pela regressão dos 154 pares antigos (números
  idênticos) e pelos 4 pares novos.

## Lacunas / bloqueios

- **Popover de modelos do OpenCode** (maior família antiga, 170 candidatas)
  não foi recapturado por exigir rede real + login copiado + prova viva
  `/api/model` (ver `FORA DO CI` nos roteiros); bloqueado por `Sem rede real`.
- **Hashes de estado dos pares de tutor**: roteiros legados não emitem
  `estado-par-captura` e os estados dos dois lados diferem em sobras do
  `virgem`/representação (detalhado acima); os pares G4 têm projeção
  `hashEstadoDados` igual. Registrado como bloqueio de paridade, não como
  falha de ALINHAMENTO.
- O `p` "Pergunte aqui." de classe (iv) não foi testado com override de
  `line-height` (regra da fatia não cobre `#tutor-state`); a conclusão de que
  o delta horizontal de 0.02 px não sumiria é expectativa, não medição.
- O classificador antigo continua usando o critério de candidata
  `delta>=2 ou contêiner de layout`; a amostra classifica todas as 34 falhas
  novas pelos critérios pedidos (inclusive as de delta 0.01–0.19 px).

## Fecho

- Commit local (sem push e sem trailer) com `capturas-alinhamento-float/`,
  `scripts/classificar-alinhamento.mjs`, `scripts/capturar-153-b6.mjs` e este
  RESULTADO; hash de entrega informado na resposta final (o hash não pode
  constar do próprio arquivo).
- Limpeza: bases temporárias próprias (`float-amostra-*`) e `iso-*` desta
  amostra removidos; nenhum app/processo meu vivo; `target-tauri/debug`
  ausente e `target-tauri/release` intocado. Disco livre em `/` ao fim:
  44.286.752 KiB (42 GiB livres).
