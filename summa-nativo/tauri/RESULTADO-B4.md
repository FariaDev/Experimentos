# Resultado B.4 — GeoGebra real sobre a casca (Tauri)

A aba GeoGebra da casca real abre a Suíte no porte Tauri, com os mesmos
comandos e o mesmo ciclo da 1.5.3 no recorte viável: abrir a aba cria o
quadro, carrega o applet e executa comandos de construção pela API real do
applet (`A=(1, 2)`, `B=(4, 1)`, `Line(A, B)` — os três `ok=true` no log,
`objetos=3` no resumo, snapshot zip `.ggb` com A, B e f no `geogebra.xml`),
e o relançamento sem comando de prova restaura o desenho guardado. O ciclo
vale nos dois modos — web (página `ggb.html` do bundle) e offline (pack
servido pelo protocolo `mesa-ggb://` do cache isolado) — e nos dois temas.
O que ficou fora do recorte viável está nomeado como stub/log ou DECISÃO
numerada, nunca corte silencioso.

## O caminho real seguido

Provado nos logs de prova (`casca-web-claro2.err`, `casca-web-escuro.err`,
`casca-offline-claro.err`, `boot-final.err`; todos com 0 `SUMMA_CASCA_ERRO`),
nesta ordem de abertura da aba:

1. **A aba chama `ggbShow` com o retângulo do renderer.** O `sendGgbRect`
   fiel manda `{visible, covered, rect:{x,y,width,height}}`
   ([ggb.mjs:114](casca-real/src/ggb.mjs:114)); o shim normaliza os dois
   formatos em `retanguloNormalizado`
   ([ggb-quadro.mjs:35](casca-real/ggb-quadro.mjs:35)) e o iframe ganha o
   tamanho certo. Log: `REAL desk.ggbShow "visible=true covered=false
   rect=0,84,841,684"`.
2. **O iframe é criado no modo certo.** `urlDoQuadro` devolve
   `./ggb.html` no web e `mesa-ggb://app/ggb.html` no offline
   ([ggb-quadro.mjs:86](casca-real/ggb-quadro.mjs:86)); o protocolo é
   registrado no sobe do app, servindo a página embutida e os assets do
   pack do cache isolado conferido ([lib.rs:450](src-tauri/src/lib.rs:450),
   [ggb.rs:25](src-tauri/src/ggb.rs:25)). Log:
   `REAL desk.ggbQuadro "iframe criado: mesa-ggb://app/ggb.html"`.
3. **O applet avisa pronto pela ponte.** A página posta
   `summa-ggb-pronto` ao pai ([ggb.html:83](public/ggb.html:83)); o shim
   responde `onGgbReady` e loga `REAL desk.ggbPronto "applet pronto
   (época 2, modo offline mesa-ggb://)"`. Prazo de carga de 25 s
   ([ggb-quadro.mjs:19](casca-real/ggb-quadro.mjs:19)); sem pronto, loga o
   timeout nomeado ([ggb-quadro.mjs:226](casca-real/ggb-quadro.mjs:226)).
4. **Os comandos de construção vão pela API do applet.** O quadro chama
   `evalCommand` na ponte; o comando de prova
   (`SUMMA_NATIVO_GGB_COMANDO='A=(1, 2);B=(4, 1);Line(A, B)'`) loga cada
   passo `ok=true` e o resumo final ([ggb-quadro.mjs:191](casca-real/ggb-quadro.mjs:191)):
   `objetos=3 após os comandos`. O resumo separa os nomes da Suíte atual
   por `/[\s,]+/` ([ggb.html:94](public/ggb.html:94)) — ver DECISÃO nº 3.
5. **O snapshot é guardado no estado isolado.** `ggbSnapshot` pede o
   base64 à página, aplica o teto de 400.000 caracteres do `ggb-cache.cjs`
   ([ggb-shim.mjs:14](casca-real/ggb-shim.mjs:14)) e persiste em
   `estadoEmMemoria.ggbBase64`, com guarda no merge do `save` para um
   valor vazio nunca apagar o guardado
   ([shim-boot.mjs:469](casca-real/shim-boot.mjs:469)). Log:
   `REAL desk.ggbSnapshot "salvo (5860 caracteres)"` no binário final
   (5864 no anterior); o zip decodificado tem `geogebra.xml` com
   `label="A"`, `label="B"` e `label="f"`.
6. **Relançar restaura sem comando de prova.** Na prova
   `casca-web-claro2-restaura.err`, o boot seguinte (mesmo diretório de
   estado, sem `SUMMA_NATIVO_GGB_COMANDO`) loga
   `REAL desk.ggbRestoreSnapshot "desenho restaurado (5864 caracteres)"`
   e a captura mostra A, B e a reta de volta na tela.
7. **O ciclo do quadro (`ggbBoard`/`ggbRestore`/`ggbRetry`) segue o Bend.**
   As regras de `core/ggbboard.bend` moram no shim
   ([ggb-shim.mjs:110](casca-real/ggb-shim.mjs:110)): o histórico guarda
   até 3 construções (`GGB_LIMITE_GUARDADAS`), a troca no voltar guarda a
   atual e restaura a anterior com nota do catálogo, e as guardadas vivem
   no disco pelos comandos Rust `casca_ggb_guardados_ler/gravar`
   ([ggb.rs:227](src-tauri/src/ggb.rs:227),
   [lib.rs:467](src-tauri/src/lib.rs:467)). `ggbFreeze` devolve
   `{dataUrl: ''}` nomeado — no embed DOM o retângulo segue o arrasto
   ([ggb-quadro.mjs:356](casca-real/ggb-quadro.mjs:356)).

## Chamadas `desk.*` do GeoGebra: reais × stub

Reais (métodos do quadro em [ggb-quadro.mjs:61](casca-real/ggb-quadro.mjs:61),
ligados em [shim-boot.mjs:501](casca-real/shim-boot.mjs:501)):

- `ggbShow` — mostra/esconde o iframe no retângulo do renderer.
- `ggbSnapshot` — base64 do desenho, com teto e persistência nomeados.
- `ggbBoard` — estado do quadro guardado (`kept`/`canGoBack`).
- `ggbRestore` — volta uma construção do histórico.
- `ggbRetry` — recarrega o iframe no mesmo modo.
- `ggbFreeze` — real no recorte do embed DOM: `{dataUrl: ''}` logado.
- `ggbShot` — pede a captura do maior canvas à ponte; sem canvas ou sem
  pronto, lança o erro do catálogo (`ggb.err.shotEmpty`/`openFirst`).
- Ouvintes reais `onGgbReady`, `onGgbLoading`, `onGgbBoard` disparados do
  iframe ([shim-boot.mjs:528](casca-real/shim-boot.mjs:528)).

Stub nomeado (registrado, sem produtor):

- `onGgbOpen` — abrir o GeoGebra de fora é caminho do tutor (etapa chat);
  fica registrado e logado, nunca dispara (DECISÃO nº 8).
- O atalho de menu `CmdOrCtrl+Shift+G` (`ggb-check` no `setKeymap` segue
  STUB) e o ouvinte `onMenuGeogebra` do B.1 seguem sem produtor: abrir a
  aba pelo clique está provado; pelo atalho, não (ver paridade).

## DECISÃOs numeradas

1. **Pin do pack acompanha o upstream.** A URL fixada da 1.5.3
   (`geogebra-math-apps-bundle-5-4-932-1.zip`, sha256 `c139f3ed…278e96e`)
   responde 404 hoje nos três hosts provados. O pacote oficial corrente
   (`download.geogebra.org/package/geogebra-math-apps-bundle` →
   5.4.938.0, 33.443.047 bytes) tem a mesma estrutura
   (`GeoGebra/deployggb.js` + `HTML5/5.0/web3d/`); o pin do porte é
   `5.4.938.0` / sha256 `b4bd7317…6979`, calculado no download
   ([ggb.rs:17](src-tauri/src/ggb.rs:17)).
2. **Transporte único por `postMessage` com `'*'`.** No web a origem é a
   mesma; no offline o iframe `mesa-ggb://` tem origem distinta da página
   `tauri://localhost`, então pai e ponte falam com `'*'` e validam por
   tipo de mensagem (`summa-ggb-*`) e id de chamada, não por origem
   ([ggb.html:83](public/ggb.html:83), [ggb-shim.mjs:83](casca-real/ggb-shim.mjs:83)).
   Risco registrado: qualquer iframe na página poderia postar nesse
   formato; a página do porte só embute o próprio quadro.
3. **Separador de nomes por vírgula na ponte.** A Suíte atual devolve
   `getAllObjectNames() === 'A,B,f'` (observado via CDP na 1.5.3 isolada);
   o host fiel divide por `'\n'` e contaria 1 objeto — defeito herdado que
   o porte corrige no resumo e no limpar, separando por `/[\s,]+/`
   ([ggb.html:94](public/ggb.html:94)). Provado no runtime: `objetos=3`.
4. **`retanguloNormalizado` aceita objeto e lista.** O `sendGgbRect` fiel
   manda objeto `{x,y,width,height}`; a primeira leitura do porte lia só
   lista e o rect saía nulo (iframe sem tamanho, applet invisível).
   Normalizar os dois formatos é a correção mínima no shim
   ([ggb-quadro.mjs:35](casca-real/ggb-quadro.mjs:35)), com teste.
5. **Pack fora do bundle, em cache isolado conferido.** O pack vive em
   `~/Library/Caches/summa-nativo/ggb-pack-b4`, conferido por
   versão+sha256+entrada antes de servir ([ggb.rs:51](src-tauri/src/ggb.rs:51));
   a página vai embutida (`include_str!`) e o roteamento do protocolo
   ignora o host (`mesa-ggb://localhost/...` no Tauri). Nada fora do
   isolado sob o cache foi escrito.
6. **Snapshot no `estadoEmMemoria.ggbBase64` com guarda no merge.** Um
   `save` com base64 vazio não apaga o snapshot guardado
   ([shim-boot.mjs:469](casca-real/shim-boot.mjs:469)); acima do teto de
   400.000 caracteres o snapshot fica só em memória e o log diz o tamanho
   ([ggb-quadro.mjs:153](casca-real/ggb-quadro.mjs:153)).
7. **Comando de prova nomeado por variável de ambiente.**
   `SUMMA_NATIVO_GGB_COMANDO` executa na abertura da aba e loga cada
   passo como `REAL desk.ggbComandoProva` — a mesma linha dos envs de
   prova da fatia, da B.2 (PDF) e da B.3 (tutor fake).
8. **`onGgbOpen` registrado sem produtor.** Abrir o GeoGebra de fora é
   caminho do tutor (etapa chat); a ponte HTTP do tutor segue fora da
   B.4 (DECISÃO B.3 nº 5). O ouvinte fica logado e nunca dispara.
9. **A loja de guardadas não lança ao gravar.** Erro do transporte ao
   persistir é engolido e logado como `REAL desk.ggbGuardadas`
   ([ggb-quadro.mjs:129](casca-real/ggb-quadro.mjs:129)) — o mesmo regime
   do main fiel, que não derruba o quadro por falha de disco.

## Paridade item a item (itens GeoGebra do `PARIDADE.md`)

- **Fatia: Suíte web no WKWebView (iframe) nos dois temas** — já marcado;
  a B.4 reusa a mesma `ggb.html` e prova claro e escuro na casca real.
- **Quadro real da casca com os mesmos comandos e atalhos** — comandos
  provados: abrir a aba, construir pela API (`A`, `B`, `Line`), resumo de
  objetos, snapshot, restore no relançamento, `ggbBoard`/`ggbRestore`/
  `ggbRetry` fiados. Atalhos de menu (`CmdOrCtrl+Shift+G`,
  `onMenuGeogebra`) sem produtor — fica `[~]` com essa ressalva.
- **PB offline `mesa-ggb://` e snapshot/figuras (mesmo regime da 1.5.3)**
  — offline e snapshot provados nos dois modos (web e `mesa-ggb://`, com
  o mesmo trio de comandos e o mesmo ciclo). Figuras: `ggbShot` está
  fiado pela ponte de canvas, mas não foi provado visualmente em
  WKWebView real — fica `[~]` com essa ressalva.

## Capturas lado a lado (1.5.3 × Tauri)

Método do lado 1.5.3, isolado e sem a instalada 1.5.2: cópia do
`Summa.app` 1.5.3 (CFBundleShortVersionString 1.5.3) de
`/tmp/summa-nativo-base` para cache próprio, `HOME` e
`LEARNING_DESK_RUNTIME` isolados, runtime semeado como o da B.3 (config +
curso com o PDF sintético), lançamento com `env -u ELECTRON_RUN_AS_NODE`,
CDP para esperar o botão da aba habilitar (a casca sai do `busy`),
clicar, construir A, B e a reta pela API do applet no alvo `ggb.html`,
fechar o modal "Novidades" do primeiro boot e capturar a janela
([capturar-153-b4.mjs:2](scripts/capturar-153-b4.mjs:2)). Os pares
`par-b4-claro.png`/`par-b4-escuro.png` (esquerda 1.5.3 × direita Tauri)
foram abertos e conferidos imagem a imagem; não têm rótulo porque o
`montage` não achou fonte nesta máquina. A cópia isolada é temporária e
apagada na limpeza final.

## Regressão (saídas reais desta rodada)

- `npm test`: **48/48** (inclui `tests/casca-ggb.test.mjs` 16/16 — ponte
  real da página executada em `vm` contra applet fake, retângulo-objeto,
  quadro guardado).
- `cargo test` pela trava (`CARGO_TARGET_DIR` do cache): **11/11** (com o
  pin 5.4.938.0 `b4bd7317…6979`).
- `npm run test:janela`: **8/8** (inclui `geogebra-carregado`:
  `ggbPronto=true`).
- `npm run test:atualizador`: **3/3**.
- Boots com o binário final do bundle: B.1 44 linhas `SUMMA_CASCA`, 0
  `SUMMA_CASCA_ERRO`; B.2 47 linhas, 0 erros (PDF real lido); B.3 48
  linhas, 0 erros (tutor fake).
- Re-prova B.4 com o binário final (fix do separador): aba aberta por
  clique real, `objetos=3`, `ggbSnapshot "salvo (5860 caracteres)"`, e o
  `geogebra.xml` do snapshot decodificado com A, B e f.

## Limites honestos

- O modo web depende de `geogebra.org` responder; a carga observada foi
  de ~10–25 s, dentro do prazo de 25 s do shim, mas rede lenta ou fora
  cai no timeout nomeado (DECISÃO nº 2 do transporte não muda isso).
- O `postMessage` com `'*'` (DECISÃO nº 2) valida tipo e id, não origem.
- `ggbShot` pede o maior canvas do applet: se a Suíte não for Canvas2D no
  WKWebView, a captura sai vazia e cai no erro nomeado; não provado em
  runtime real nesta etapa.
- `onGgbOpen`, o atalho `CmdOrCtrl+Shift+G` e a ponte HTTP do tutor seguem
  sem produtor (DECISÃO nº 8) — abrir pelo clique está provado; de fora,
  não.
- O pack offline é o 5.4.938.0 corrente, não o 5.4.932-1 da 1.5.3
  (DECISÃO nº 1): estrutura e comandos provados iguais; detalhes internos
  não exercidos podem diferir.
