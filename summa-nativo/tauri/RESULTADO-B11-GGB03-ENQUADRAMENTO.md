# B.11 GGB-03 — Enquadramento do export do GeoGebra sem permissão e fora do macOS

Achado da revisão de área GeoGebra/mídia (`REVISAO-B11-AREA-GEOGEBRA-MIDIA.md`,
registrado em `fase-1/ESTADO.md:1182`): a fiel sempre fotografa a vista
inteira do applet (painel Álgebra incluído, sem permissão); o porte exigia
permissão ScreenCaptureKit + macOS + janela casada e, fora disso, caía no
canvas (só o gráfico). Recheque feito na mainline atual antes de corrigir.

## Fiel (1.5.3)

- O host fotografa a própria página do applet com `capturePage`, sem
  permissão de sistema: handler `ggb-shot` em
  `/tmp/summa-nativo-ref/desk/geogebra-host.cjs:481` e o `screenshot` do
  serviço na mesma `:389`. O retângulo é o da vista inteira do `webContents`
  — painel Álgebra, fileiras e linha Entrada incluídos.

## Porte antes

- `casca_ggb_capturar_vista` (comando Rust) só tinha caminho no macOS e
  exigia permissão ScreenCaptureKit já concedida (portão em
  `src-tauri/src/conferir/mundo.rs:435` na numeração anterior) e a janela
  casada por título/conteúdo; fora disso devolvia erro nomeado.
- O shim `casca-real/ggb-quadro.mjs` (`ggbShot`) caía então no maior canvas
  do applet (`public/ggb.html`, função `captura()`): só o gráfico, sem
  painel Álgebra — enquadramento diferente do da fiel.
- Fora do macOS o comando Rust devolvia erro direto; o caminho sem
  permissão e o caminho Windows/Linux degradavam o enquadramento.

## Porte depois

1. **Captura primária sem permissão, nas três plataformas**
   (`src-tauri/src/vista.rs:336`, `capturar_snapshot_vista`):
   - macOS: `takeSnapshotWithConfiguration` + `setRect` sobre a WKWebView
     principal (`vista.rs:392`);
   - Windows: WebView2 `CapturePreview` da vista inteira + recorte puro em
     Rust (`vista.rs:346`);
   - Linux: snapshot do WebKitGTK da vista inteira + recorte puro em Rust
     (`vista.rs:529`).
   Nenhum dos três caminhos chama preflight/pedido de permissão: não há
   prompt e não há casamento de janela.
2. **Ordem nova no comando** (`src-tauri/src/janela.rs:305`,
   `casca_ggb_capturar_vista`): snapshot primeiro; ScreenCaptureKit só como
   reserva quando a permissão já foi concedida
   (`capturar_via_sck_se_autorizado`, `janela.rs:392`, com o preflight puro
   `permissao_ja_concedida` em `mundo.rs:81`, que nunca solicita); se tudo
   falhar, erro nomeado e o shim cai no canvas como último recurso
   (comportamento e testes anteriores preservados).
3. **Geometria do recorte**: `fator_zoom` (`vista.rs:28`) e
   `retangulo_em_pixels` (`vista.rs:46`) convertem o retângulo CSS do
   iframe em pixels pela razão conteúdo lógico × viewport. O shim passa
   `viewportWidth: window.innerWidth` junto (`casca-real/ggb-quadro.mjs:425`)
   porque a faixa superior transparente da janela do porte faz a altura
   lógica ser 32 pt maior que a altura CSS do viewport; a largura não tem
   esse desvio.
4. **Recorte PNG puro** (`vista.rs:255`, `recortar_png`; `vista.rs:72`,
   `dimensoes_png`): codec PNG próprio sobre o `flate2` já dependente
   (decodifica cinza/RGB/paleta(cinza-alpha/RGBA 8 bits; codifica RGBA com
   CRC32 próprio), para a lógica de recorte Windows/Linux ser testável em
   unidade nesta máquina macOS.

## Prova

### Testes automatizados (saídas reais)

- `npm test`: **408 pass / 0 fail** (contrato em
  `tests/casca-fatia-janela.test.mjs` atualizado: chamada `capturarVista`
  com `viewportWidth: 1100`, ordem snapshot-antes-de-SCK,
  `permissao_ja_concedida` e a API de `vista.rs`).
- `npm run check`: ok (199 arquivos).
- `npm run verify:fidelidade`: ok (673 arquivos conferem com desk/src
  1.5.3).
- `cargo test` pela trava (`../comum/pesado.sh`, redirect para arquivo,
  exit sem máscara): **exit 0, 124 testes, 123 passed, 1 ignored** — duas
  vezes (antes e depois do ajuste de zoom pela largura). Testes novos em
  `vista.rs:575` (`test_vista`): zoom pela razão com trava (`:591`),
  retângulo CSS→pixels com bordas arredondadas (`:601`), retângulo
  vazio/fora retorna `None` e borda prende (`:608`), recorte preserva
  pixels e dimensões (`:619`), recorte fora recusa nomeando o recebido
  (`:630`), PNG inválido recusa nomeando o esperado (`:639`).

### Prova visual fiel × porte, sem permissão, nos dois temas

Mesmo tamanho lógico dos dois lados (1100×700), mesmo pack GeoGebra,
mesmos bounds. Lado fiel: exports arquivados da fatia janela
(`capturas-prova-janela/153-claro-atalho.png`,
`capturas-prova-janela/153-escuro-atalho.png`, harness e pack idênticos,
fiel inalterada). Lado porte: exports novos do caminho snapshot
(`capturas-prova-janela/tauri-claro-atalho.png`,
`capturas-prova-janela/tauri-escuro-atalho.png`), olhados foto a foto —
painel Álgebra à esquerda, fileiras A/B/f, linha Entrada cortada da mesma
forma, eixos e pontos A/B nas mesmas posições, sem faixa de chat.

- Claro: fiel 1418×1168 × porte 1418×1168 (mesmo tamanho = true);
  pixelmatch (tol 0.1): 11550 pixels diferentes (**0,70%** de 1656224).
- Escuro: fiel 1418×1168 × porte 1418×1168 (mesmo tamanho = true);
  12134 pixels diferentes (**0,73%**).

O percentual é o mesmo do par arquivado da fatia janela capturado via
ScreenCaptureKit (calibrado em 0,70%): o resíduo é só de motor (glifo/
traço), sem deslocamento de enquadramento — critério de motor do Duet,
com o 1 pt de Álgebra/Entrada já registrado no PARIDADE. Log do porte
registra `via=snapshot` e o comando não chama nenhum portão de permissão
no caminho primário.

### Saída real por caminho (o que não saiu)

- Gesto de menu nesta sessão: `item de menu gerou a captura: NÃO` e
  `png-sonda menu FALHOU: ENOENT ... sonda-b11f14b-menu.kept.json` nos
  dois temas (clique em coordenada absoluta errou o alvo). O gesto por
  atalho ⌘⇧G funcionou nos dois temas e exercita o mesmo caminho
  `comandoConferirGgb → ggbShot`; o gesto de menu foi provado na fatia
  janela com o mesmo script. Sem defeito de produto atribuível a esta
  fatia; registrado como limite de prova, não como falha do caminho.

## DECISÃOs

### DECISÃO nº 1 — Captura primária da vista é o snapshot nativo da própria webview, sem permissão

- **1.5.3:** `capturePage` da vista inteira, sem permissão
  (`geogebra-host.cjs:481`).
- **Porte:** snapshot primeiro (macOS `takeSnapshotWithConfiguration`,
  Windows `CapturePreview`, Linux snapshot WebKitGTK), ScreenCaptureKit só
  como reserva com permissão já concedida (preflight puro, nunca pede),
  canvas do applet só se a captura da vista falhar por inteiro.
- **Recomendação:** manter — é o caminho que iguala o enquadramento da
  fiel sem depender de permissão nem de casamento de janela, nas três
  plataformas.
- **Visível:** sim (enquadramento do export).

### DECISÃO nº 2 — Razão zoom/recorte derivada da largura

- **1.5.3:** `capturePage` devolve a vista já em pixels; sem razão a derivar.
- **Porte:** a faixa superior transparente faz a altura lógica ser 32 pt
  maior que a altura CSS do viewport, então a razão usa `innerWidth`
  contra a largura lógica do conteúdo (`vista.rs:28`, shim em
  `ggb-quadro.mjs:425`).
- **Recomendação:** manter; a primeira prova saiu 1484×1222 (1,0465×) pela
  altura e foi corrigida para 1418×1168 pela largura.
- **Visível:** sim (dimensões do export).

### DECISÃO nº 3 — Codec PNG de recorte próprio e puro em Rust

- **1.5.3:** o motor devolve a imagem recortada.
- **Porte:** decodificação/recorte/codificação PNG próprios sobre `flate2`
  (`vista.rs:255`), para Windows/Linux compartilharem a mesma lógica
  testável em unidade no macOS; a cola de plataforma espelha os idioms de
  wry/webview2-com das fontes em cache.
- **Recomendação:** manter.
- **Visível:** não (interno).

## Limites honestos

- **Sem permissão provado por caminho, não por negação de TCC:** a cadeia
  de desenvolvimento desta máquina tem a concessão de Gravação de
  Tela; a prova é o código do caminho primário sem nenhum
  preflight/pedido (log `via=snapshot`) somado à propriedade documentada
  dos snapshots (`takeSnapshot`/`CapturePreview` não geram conteúdo de
  outras janelas). Não houve corrida com a permissão negada no sistema.
- **Windows/Linux sem compilação local:** não há SDK WebView2 nem GTK
  nesta máquina; as assinaturas foram conferidas contra as fontes em
  cache de `windows-0.62.2`, `webview2-com-0.39.1`, `webkit2gtk-3.1.0` e
  `tauri-2.13`. A compilação dessas colas é terminal de CI no merge e pode
  exigir ajustes de assinatura.
- **Zoom de acessibilidade ≠ 100%:** a derivação pela largura foi provada
  a 100%; com zoom do sistema diferente, a razão conteúdo/viewport carrega
  o mesmo papel, mas não foi exercitada.
- **Vista oculta/minimizada:** snapshot de iframe oculto pode vir em
  branco; nesse caso o caminho de último recurso (canvas) segue como
  estava.
- **Lado fiel do par:** exports arquivados da fatia janela (mesmo harness,
  pack e bounds; fiel inalterada), não uma corrida Electron nova nesta
  sessão.
- **Gesto de menu:** ver "Saída real por caminho" acima.

## Adendo rebase-prep — 2026-12-12 (sobre e74e13e, sem merge)

Preparação para merge da fatia GGB-03, sem mesclar na mainline:
branch `t3/b11-ggb03-rebase-prep` criada de
`e74e13eeb5458ad8bfa158d7ee9259891f2de473` (tip de `summa-nativo/fase-1`,
merge do S1 followup R12) e transplante por cherry-pick dos 2 commits
sobre `edce230`, preservando ordem e mensagens:

- `4666850` → `0467d3bb43e22351fef81030df625921da653995` (código);
- `c663c54` → `b048fba10a042a7b81e62743e45539f9c49eb322` (nota no PARIDADE).

### Conflitos reais e resolução

1. **`casca.html` (gerado):** `git checkout --ours` + regeneração com
   `node scripts/gerar-shim-casca.mjs` a partir de `summa-nativo/tauri`,
   duas passagens — a 1ª trocou o hash CSP
   `sha256-CBWZqzn/LOJSyu6+fbVV5XQi9ie4MUBEBz53NfEAAlg=` →
   `sha256-Mc08MiarjCsV5vmZMqheEuAGa81lt2NaskLmtLiyIXc=` (3 ocorrências);
   a 2ª disse `shim inalterado`. Diff líquido contra `e74e13e`: só o
   hash CSP e o hunk do `ggb-quadro` (união da base nova com a fatia).
2. **`Cargo.lock`:** união na lista de dependências do
   `summa-nativo-tauri` — mantidos `"zip"` (base) e agregados
   `"webkit2gtk"`, `"webview2-com"`, `"windows"` (fatia); nenhum
   `[[package]]` novo (já no grafo via wry/tauri, como no commit
   original).
3. **`PARIDADE.md`:** apêndice contra apêndice no item GeoGebra
   (parágrafo Followup R12 da base × nota GGB-03 da fatia) — união em
   sequência (R12, depois GGB-03); nenhuma caixa mudou.

Sem conflito (mescla automática conferida por diff, nada da base
perdido): `Cargo.toml` (união limpa — features `WKPDFConfiguration`
da base + dependências windows/linux da fatia), `lib.rs` (só
`mod vista;`), `janela.rs`, `impressao.rs`, `conferir/mundo.rs`,
`casca-real/ggb-quadro.mjs` e `tests/casca-fatia-janela.test.mjs` —
diff líquido com a mesma contagem do `4666850` original
(19 arquivos, 975 inserções, 36 deleções).

`casca-real/shim-boot.mjs` e `scripts/gerar-shim-casca.mjs` não são
tocados pela fatia (diff vazio contra `e74e13e`): vale a versão da
base. Módulos citados conferidos por `ls`/`grep`: existem
`config-shim`, `pdf-grants-shim`, `link-confirm-shim`, `mini-shim`,
`quadro-abrir-shim`, `midia-shim`, `backup-textos`, `backup-regras`,
`backup-metodos-shim`, `backup-shim`; **não** existem como arquivos
nem referências em `shim-boot.mjs`/`gerar-shim-casca.mjs`:
`phone-shim.mjs` (host inline no shim-boot, DECISÃO D23),
`menu-alt-shim.mjs`, `atualizador-componentes-shim.mjs` — registrado
sem inventar módulo. Zero bytes em `casca-real/src/` contra
`e74e13e` (diff vazio; o `ggb-quadro.mjs` alterado é o shim da fatia).

### Provas na árvore preparada (saída para arquivo, sem cargo)

- `npm ci`: exit 0.
- `npm test`: **587 pass / 0 fail** (exit 0).
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` 1.5.3.
- `npm run check`: ok — sintaxe em **248 arquivos**.
- `npm run test:parity`: ok — **3 verificadores** (CORES 60000
  comparações em 20000 casos; FIND 20000 em 20000; worklog).

### O que NÃO foi provado (fica para o merge)

- **Cargo completo/bundle/janela/atualizador:** não rodados nesta
  preparação por regra (trava `pesado.sh` não tomada; nenhum teste
  npm falhou por causa que exigisse diagnóstico Rust). A compilação
  é terminal da suíte de merge do orquestrador.
- **Compilação Windows/Linux** das colas WebView2/GTK: segue o
  limite já registrado acima (terminal de CI no merge).
- **Applet carregando/exportando em janela real:** não lançado
  nesta preparação (provas são de teste); a confirmação de que o
  applet carrega exportando igual fica para a suíte de merge.
- **Prova visual nova fiel × porte:** sem recaptura; vale o par
  arquivado da fatia (1418×1168 nos dois temas).
