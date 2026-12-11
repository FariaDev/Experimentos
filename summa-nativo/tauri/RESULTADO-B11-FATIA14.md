# RESULTADO B.11 fatia 14 — GeoGebra: produtor do atalho/menu e `ggbShot` offline provados em WKWebView real

Fecha os dois itens `[~]` da seção GeoGebra da `PARIDADE.md`:

1. `CmdOrCtrl+Shift+G` e `onMenuGeogebra` sem produtor no porte.
2. Figuras via `ggbShot` no modo offline `mesa-ggb://` fiadas pela ponte
   de canvas (B.4), não provadas em WKWebView real.

**Achado central da fatia, contra a premissa do recorte**: o produtor já
existia no porte desde a B.9 (item de menu com acelerador → evento
`casca-menu-geogebra` → shim → `conferirGeogebra()` do renderer fiel).
O que faltava era **prova em WKWebView real**, dos dois lados, nos dois
temas — e é isso que esta fatia entrega. Nenhuma fiação de produto nova
foi necessária; o único código novo é instrumentação de prova (modo
`ggb` da sonda de lado, no padrão das fatias 8/11/12/13) e o teste
`tests/casca-b11-fatia14.test.mjs`.

A correção à formulação do recorte: o gesto fiel **não** é "abrir a aba
GeoGebra". É `conferirGeogebra()`: captura a figura (`ggbShot`), anexa a
imagem como bolha do usuário e pede a conferência ao tutor (com guardas
de aba aberta/conectada e toasts de orientação). Abrir a aba é outro
canal (`onGgbOpen`, provado na B.8). A prova abaixo exercita o gesto
fiel inteiro, dos dois lados.

## O que a 1.5.3 faz (produtor fiel)

- Menu: item "Conferir GeoGebra" com acelerador `CmdOrCtrl+Shift+G`,
  cujo clique envia `menu-geogebra` ao renderer
  (`desk-menu.cjs`, `MenuItem`/`win.webContents.send('menu-geogebra')`).
- Preload: `onMenuGeogebra` assina o canal (`preload.cjs:158`).
- Renderer: `onMenuGeogebra(() => conferirGeogebra())`
  (`main.mjs:149`) e o keydown de teclado com o mesmo atalho
  (`main.mjs:246`, `mod && shift && key === 'g'`).
- `conferirGeogebra()` (`chat.mjs:369`): guarda aba aberta e conexão,
  chama `ggbShot`, anexa a imagem como bolha do usuário, grava a
  bolha do tutor e dispara o prompt de conferência.
- O host captura a vista inteira do applet (`capturePage(snapRect)`
  em `geogebra-host.cjs`, retângulo da vista incluindo o painel
  Álgebra), diferente do canvas do porte — ver DECISÃO B.4 nº 2.

## O que o porte faz

- Menu nativo: item `menu:ggb-check` "Conferir GeoGebra" com acelerador
  `CmdOrCtrl+Shift+G` (`menu.rs:354`); o mapeamento id→evento devolve
  `casca-menu-geogebra`.
- `lib.rs`: `.on_menu_event` despacha para `tratar_clique`, que emite o
  evento Tauri `casca-menu-geogebra`.
- Shim da mesa (`ggb-shim.mjs`, via `casca.html` regenerada pelo script
  `gerar-shim-casca.mjs`): assina `['casca-menu-geogebra',
  'onMenuGeogebra']` e o laço genérico de eventos de menu
  (`escutarEventoTauri(eventoTauri, () => dispararOuvintes(canalDesk,
  undefined))`) repassa ao ouvinte do renderer fiel — o mesmo
  `conferirGeogebra()` intocado.
- `ggbShot` no quadro (`ggb-quadro.mjs`): chama a ponte do applet
  offline `mesa-ggb://app/ggb.html`, que captura o maior canvas
  (`captura` em `public/ggb.html`): canvas vazio ou que lança vira
  `null` (o renderer mostra o toast fiel), nunca imagem falsa.
- O atalho de teclado chega ao renderer pelo mesmo keydown fiel
  (`main.mjs:246`): no WKWebView o macOS entrega ⌘⇧G ao conteúdo
  porque o acelerador do menu nativo não consome a tecla — o gesto
  real foi enviado à janela e produziu a captura (ver prova).

Instrumentação adicionada (só prova, aditiva):

- `janela.rs`: `lado_prova_de` aceita o modo `ggb` (mesmo padrão dos
  modos anteriores da sonda de lado).
- `shim-boot.mjs`: bloco `sondaGgb14` no modo `ggb` — clica na aba real
  `.ggb-tab`, aguarda os objetos, fica em silêncio para o gesto externo
  (tecla real ou clique de menu real), mede as imagens das bolhas do
  usuário (tamanho natural, bytes e pixels não-brancos por canvas
  64×64) e loga marcos (`atalho-ok`, `menu-ok`, `fim`).

## Prova — lado porte (WKWebView real, offline `mesa-ggb://`)

Roteiro `scripts/provar-tauri-b11f14.mjs`: bundle isolado em HOME/tmp
próprios, pack offline servido pelo esquema `mesa-ggb://`, fake do
OpenCode só via `testes-fakes/fake-opencode.mjs`, comandos
`A=(1, 2);B=(4, 1);Line(A, B)` injetados pelo quadro. Gestos externos
reais sobre a janela: ⌘⇧G por CGEvent (`gestos.swift cmdshift 5`) e
clique no item de menu Estudar → Conferir GeoGebra por coordenadas
CGEvent medidas nesta máquina (o System Events não é autorizado para
processo node — `Not authorized to send Apple events`; a foto do menu
aberto entra como evidência do clique).

Saída real (claro; o escuro repetiu o mesmo roteiro):

```
[casca-menu] clique id=menu:ggb-check evento=casca-menu-geogebra
sondaGgb14 "atalho-ok titulo=Conferir GeoGebra natural=... naoBrancos=..."
sondaGgb14 "menu-ok ..."
sondaGgb14 "fim"
```

- O atalho real ⌘⇧G produziu a bolha "Conferir GeoGebra" com a imagem
  da figura offline (captura ~125 KB) na conversa, sem abrir menu.
- O clique real no item de menu produziu a segunda bolha idêntica,
  com a linha `[casca-menu] clique id=menu:ggb-check
  evento=casca-menu-geogebra` no log da casca.
- As duas imagens foram medidas dentro do WKWebView (tamanho natural e
  contagem de pixels não-brancos > 0): a figura A/B/reta está nelas.
- Capturas: `capturas-prova-b11f14/tauri-{claro,escuro}-janela.png`
  (janela inteira pós-gesto, aba GeoGebra offline com A, B e a reta, as
  duas bolhas com a figura) e `tauri-{claro,escuro}-menu.png` (menu
  Estudar aberto mostrando "Conferir GeoGebra ⇧⌘G").

## Prova — lado 1.5.3 isolada (cópia própria descartável)

Roteiro `scripts/capturar-153-b11f14.mjs`: cópia isolada de
`/tmp/summa-nativo-ref/desk` em HOME/runtime próprios, seed fiel de
sessão (`config.json` + `desk.json` no formato da fatia 8), pack
offline copiado para o runtime isolado, fake do repo, CDP para
conduzir, gestos externos reais (⌘⇧G por `Input.dispatchKeyEvent`,
clique no menu por CGEvent nas coordenadas medidas da 1.5.3).

Saída real (os dois temas):

```
objetos: A,B,f
atalho-ok png=.../153-claro-atalho.png auditoria={"naturalWidth":1606,"naturalHeight":1294,"srcLength":113994,"naoBrancos":844}
menu-ok png=.../153-claro-menu.png auditoria={"naturalWidth":1606,"naturalHeight":1294,"srcLength":113994,"naoBrancos":844}
```

- A imagem extraída da bolha (o PNG que o host gerou) tem 1606×1294 e
  844/4096 pixels não-brancos na amostra 64×64 — é a figura com o
  painel Álgebra, como a 1.5.3 captura.
- Capturas: `capturas-prova-b11f14/153-{claro,escuro}-janela.png`
  (janela inteira), `153-{claro,escuro}-atalho.png` e
  `153-{claro,escuro}-menu.png` (PNGs da bolha lado atalho/menu) e
  `153-{claro,escuro}-menu-so.png` (foto do menu do SO aberto).
- Pares lado a lado conferidos visualmente nos dois temas: mesmo gesto
  fiel (bolha com imagem + prompt ao tutor), mesma figura A/B/reta.

## Limites honestos e DECISÃOs herdadas

- **Enquadramento da captura (DECISÃO B.4 nº 2, herdada)**: a 1.5.3
  captura a vista inteira do applet (inclui o painel Álgebra, visível
  no PNG auditado); o porte captura só o maior canvas (o gráfico). A
  imagem esperada (a figura) foi provada dos dois lados; o
  enquadramento continua diferente por construção, como já decidido
  na B.4. Não é regressão desta fatia.
- **Pin do pack (DECISÃO B.4 nº 1, herdada)**: a URL fiel do pack
  5.4.932.1 retorna 404 hoje (medido). O porte usa o bundle corrente
  5.4.938.0, cujo sha256 confere com o pin do porte
  (`b4bd7317…6979`, 33.443.047 bytes). Na cópia isolada da 1.5.3 o pin
  foi ajustado só dentro da cópia descartável; o produto instalado
  1.5.3 não foi tocado.
- **Defeito herdado do separador de nomes**: `getAllObjectNames()`
  do applet devolve `A,B,f` como um nome só nos dois lados (o host
  fiel tem o mesmo defeito, `geogebra-host.cjs:277,292`). A sonda
  tokeniza por vírgula/espaço; o gesto (captura, bolha, prompt) não
  lê nomes de objetos, então o comportamento visível é idêntico.
- **Cliques de menu por coordenadas**: o System Events não aceita
  Apple events deste processo; os cliques usam CGEvent nas
  coordenadas medidas do menu nativo de cada app (porte: Estudar
  292,12 → item 365,74; 1.5.3: 212,12 → 270,74), com a foto do menu
  aberto como evidência. Em outra máquina/escala as coordenadas
  mudam; o código de produto não depende delas.
- **Preparação de cenário da 1.5.3 isolada** (só roteiro de prova, não
  comportamento de produto): remover `ELECTRON_RUN_AS_NODE` herdado do
  harness, `--lang=pt-BR` para os rótulos de menu em pt, seed no
  formato fiel (`desk.json`), fechar modais de boas-vindas antes dos
  gestos e fallback de clique DOM na aba quando o banner cobre o
  alvo. Tudo dentro da cópia descartável, apagada ao fim.
- **Ruído cosmético nas fotos do porte**: um tooltip "Abrir o Caderno
  de revisão" perto do topo (mouse parado durante a foto). Não afeta
  o gesto nem a imagem capturada.
- **Bundles em paralelo**: as fatias 11/12/13 compilam para o mesmo
  `CARGO_TARGET_DIR` compartilhado; a prova copia o bundle no boot,
  então build+prova precisam ser atômicos (lição registrada no
  roteiro). Nenhum código de produto depende disso.

## Testes

Novo: `tests/casca-b11-fatia14.test.mjs` (4 testes) — executa o bloco
real da ponte `captura` de `public/ggb.html` numa VM (maior canvas
vence; canvas que lança e canvas vazio viram `null`) e os contratos de
fonte do produtor (menu.rs mapeia `menu:ggb-check` →
`casca-menu-geogebra` com acelerador `CmdOrCtrl+Shift+G`; `lib.rs`
`.on_menu_event`/`tratar_clique`; shim assina o par
`['casca-menu-geogebra', 'onMenuGeogebra']` e o laço genérico repassa;
`janela.rs` aceita o modo `ggb`; marcos da sonda no shim-boot). Os
testes de comportamento falham sem a ponte (canvas) e sem o modo de
sonda; os de contrato travam a fiação existente contra regressão.

Suítes completas rodadas nesta fatia (saída real):

```
npm test
ℹ tests 189
ℹ pass 189
ℹ fail 0
ℹ skipped 0

cargo test  (via ../comum/pesado.sh, CARGO_TARGET_DIR compartilhado)
test result: ok. 83 passed; 0 failed; 1 ignored
```

Builds do app de prova sempre via
`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`
através de `../comum/pesado.sh`, um por vez.

## Arquivos desta fatia

- `casca-real/shim-boot.mjs` — sonda `sondaGgb14` no modo `ggb`
  (aditiva, só prova).
- `src-tauri/src/janela.rs` — modo `ggb` em `lado_prova_de` (aditivo,
  só prova).
- `casca.html` — regenerada por `scripts/gerar-shim-casca.mjs`
  (inclui a sonda).
- `scripts/provar-tauri-b11f14.mjs`, `scripts/capturar-153-b11f14.mjs`
  — roteiros de prova dos dois lados.
- `tests/casca-b11-fatia14.test.mjs` — 4 testes.
- `capturas-prova-b11f14/` — 12 capturas (janelas dos dois lados nos
  dois temas, menus do SO, PNGs das bolhas da 1.5.3).
- `RESULTADO-B11-FATIA14.md` — este arquivo.
- `../fase-1/PARIDADE.md` — só os dois itens GeoGebra marcados `[x]`.

Nenhum shims proibido tocado (`estudo-shim.mjs`, `sidechat-shim.mjs`,
`passividade-shim.mjs`, `mesa.rs`, `renderer.mjs` intactos), renderer
fiel em `casca-real/src/` intocado byte a byte, nenhum arquivo de
produto precisou mudar: a fiação da B.9 estava certa, faltava prová-la.
