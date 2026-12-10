# GPUI — integração: chat + regra do Bend + GeoGebra

**Veredito do GeoGebra no GPUI: funciona no rev fixado (`38686fcf`), com
`gpui-pre` (sem trocar de backend) — a Suíte carrega inteira no webview
nativo, sinalizada pelo `appletOnLoad`, por +568.848 B no binário e
~262 MiB de RSS mediano sobre a build sem webview; o tempo até carregar é
de rede/cache do WebKit (mediana ~0,9 s do spawn com o cache quente,
observações frias de 1,8–4,6 s), não de computação local.**

Protótipo da fase 0 (`summa-nativo/REGRAS.md`): uma janela GPUI+gpui-component
com três painéis — o chat com fórmula LaTeX já entregue, a regra do Bend
`core/find.bend` rodando na busca, e o GeoGebra embutido no webview nativo.
O leitor de PDF **não** entra (outro agente ainda depura o salto para a
página impressa 700); nada fora de `summa-nativo/gpui/` foi tocado.

```
┌──────────────────────────────┬────────────────────────────┐
│ chat (lib reusada, fórmula   │ Buscar: quaterniao — 1 de 3 │
│ RaTeX inline/bloco em        │ [Anterior][Próximo]        │
│ streaming)                   ├────────────────────────────┤
│                              │ GeoGebra (webview WKWebView)│
│                              │ Suíte: grade, Entrada, abas │
└──────────────────────────────┴────────────────────────────┘
```

## O que reusou, sem mudar

- Branch `t3/gpui-chat-formula-latex` mesclada (`4debf5e`); esta crate
  depende de `summa-gpui-chat` por caminho (`../chat`) e monta a vista
  `ChatView` como filha do painel esquerdo. Nenhuma linha de `chat/`
  mudou: o streaming, os plugins de fórmula sobre a casca `formula.rs` e
  o RaTeX são os do protótipo anterior (veredito dele: viável com
  ressalvas — raster, `$$` aberto some até fechar).
- O `ggb.html` do Tauri (`summa-nativo/tauri/public/ggb.html`, modo
  online) virou a constante `HTML_GGB` em `src/geogebra_html.rs`: mesmo
  `deployggb.js`, mesmos parâmetros da Suíte (`appName:'suite'`,
  `language:'pt'`, teclado virtual desligado). A única adição é o aviso
  por IPC no `appletOnLoad` (o iframe do Tauri não tinha sinal).

## O GeoGebra no webview do gpui-component

O rev `38686fcf` traz a crate `crates/webview` (`gpui-webview`, sobre o
wry 0.57/WKWebView no macOS). A API usada é a do exemplo oficial
`examples/webview`: `WebView::build(builder, window, cx)` cria a view
nativa como filha da janela GPUI; a entidade `WebView` renderiza como
elemento e o `prepaint` sincroniza os limites nativos com o retângulo do
layout. Aqui a página sobe com `with_html(HTML_GGB)` em vez de `load_url`
— no Tauri o `ggb.html` é servido como arquivo e embutido em iframe; no
GPUI o próprio webview já é a página, então o HTML vai embutido e só o
applet vem da rede, como no modo online do Tauri.

**Backend: `gpui-pre`, o mesmo do chat** (features padrão do rev). O
exemplo oficial usa `gpui-fast` para desenhar overlays GPUI por cima da
página, mas o README da crate é explícito sobre o `gpui-pre`: a view
nativa cobre o conteúdo GPUI nos seus limites e não é clipada. O desenho
desta janela respeita isso por construção — o webview fica num painel
lateral próprio, sem scroll, sem popover/dialog por cima; chat e painel
do Bend ficam fora dos seus limites. Com `gpui-fast` o grafo trocaria o
`gpui` inteiro (e o chat teria de recompilar sobre outro backend); não
foi preciso para a fatia, e o custo de `gpui-pre` aqui é zero além da
restrição de layout acima.

O pacote offline (`mesa-ggb://`, snapshot do applet, sessão própria com
guardas) **não** foi portado — igual ao Tauri da fatia: sem rede na
primeira abertura, a página mostra "Carregando o GeoGebra…" e o erro de
20 s do próprio `ggb.html`, não o applet. Interação interna do applet
(digitar na Entrada, arrastar) não foi exercitada por automação: a prova
é o sinal `appletOnLoad` via IPC + a Suíte pintada nas capturas.

### Custo medido (com/sem webview, mesmo código)

Método: `scripts/medir-integracao.sh` — 5 partidas por binário,
**alternadas** (com, sem, com, …) para carga e rede pesarem igual nos
dois lados, release, tema claro, carga de 1 min ~2,9 na partida
(começo da sessão ela passou de 11 por outra thread; a alternância é a
defesa). Tempo: epoch do spawn (roteiro) aos eventos no stdout. Memória:
RSS (KiB do `ps`) do processo do app + descendentes + processos
`com.apple.WebKit.*` novos (pid ausente no retrato tirado antes da
partida; os pré-existentes são de outros apps) — mesmo método da medição
preliminar do Tauri. Limite do método: helper XPC reusado entre partidas
fica fora da conta; o limitador da memória é o próprio WebKit
(WebContent/Networking/GPU), não o código GPUI.

| Medida (release) | Sem webview (`--no-default-features`) | Com webview (padrão) |
|---|---|---|
| Tamanho do binário | 26.806.368 B | 27.375.216 B (**+568.848 B**) |
| Spawn → `primeira_pintura` | mediana 158 ms (153–599) | mediana 244 ms (242–406) |
| Spawn → `geogebra_pronto` | — | mediana 919 ms (909–1.233) |
| RSS total medido | mediana 97.728 KiB (~95 MiB), faixa 97.392–97.904 | mediana 365.888 KiB (~357 MiB), faixa 362.160–377.200 |

n=5 por lado, nas duas colunas. Leitura:

- **Binário:** o wry e as amarras objc2 custam ~0,54 MiB porque o motor
  (WKWebView) é framework do sistema — o `chat-demo` sozinho tem
  26.601.392 B, então integrar chat+Bend+webview saiu por ~0,77 MiB sobre
  ele. Não é o binário que pesa; é o RSS em runtime.
- **`primeira_pintura`:** a mediana com webview fica ~86 ms acima da sem,
  mas as faixas se sobrepõem (a partida `sem-1` estourou a 599 ms) — o
  custo de *criar* o WKWebView é de dezenas de ms, dentro do ruído de
  partida. Quem domina a partida é o processo/dyld/janela, igual nos dois.
- **`geogebra_pronto`:** 919 ms do spawn com o cache do WebKit quente.
  No começo da sessão, cache frio/carga alta: 1.752 ms (smoke em debug,
  criação→sinal) e 4.585 ms (primeira captura release, carga 12) /
  761 ms (segunda, cache quente). A dispersão é rede + cache, não CPU
  local — o limitador é baixar `deployggb.js` e o applet (~MBs de JS) na
  primeira vez; depois o WebKit serve do cache em disco.
- **Memória:** +~262 MiB medianos com o applet carregado e parado. É o
  preço conhecido do embed web (no Tauri/Electron o mesmo applet mora em
  processos WebKit separados); sem webview a janela com chat+Bend fica
  em ~95 MiB.

O que quebrou no caminho: nada fatal. O webview do rev compilou de
primeira sobre o `gpui-pre` do chat (wry 0.57.3 baixado do crates.io;
`cargo check`/build/test limpos nas duas configurações de feature). Os
defeitos foram de layout e foram corrigidos antes das capturas finais:
o texto do painel do Bend estourava a largura (quebra em duas linhas) e
o chat (largura fixa de 680 px no protótipo dele) clipava à direita com
o painel lateral em 560 px (painel em 500 px resolveu).

## Como o Bend chega ao app: reimplementação em Rust (caminho c)

Escolhido o caminho **(c)** de `BEND.md`: reimplementação em Rust da
semântica de `core/find.bend`, com as leis viradas em testes e conferidas
contra o `find.core.js` nos mesmos casos.

- `src/bend_find.rs` porta as funções que a fatia usa — `totalHits`,
  `firstHit`, `nextHit`, `findCount`, `occAt`, `activeCount`,
  `findTarget` (+ `stepNext`/`stepPrev`) — com os mesmos nomes da regra
  no enum `ContadorBusca` (`Hidden`/`All`/`Shown`, o `FindCount`).
  `Nat` é `u64` (o artefato JS limita `Nat` a 2^53; contagens reais
  ficam ordens de magnitude abaixo), somas com saturação.
- Testes de comportamento derivados de `core/laws/find.bend`:
  `hidden_empty`, `count_miss_concrete`, `count_first/second_hit` e seus
  limites (1 ≤ índice ≤ total), `next_true_head/second`/`next_fallback`,
  `occ_on_page`, `three_on_one_page(+count)` (o caso TASK-179 literal:
  1→2→3→1, Shift+Enter 1→3, contador `{2,3}`), `enter_scrolled_page`,
  `new_forward/new_backward`, e o caso da fatia (impressas 3/350/700 →
  "1 de 3" e o ciclo).
- Conferência diferencial: `scripts/gerar-casos-bend.mjs` roda o
  `find.core.js` gerado (cópia de consulta em `/tmp/summa-nativo-ref`,
  só leitura) com bun e grava `testes/casos-bend.txt` — **1.424 casos**
  (7 listas × páginas atuais × ativa × ciclo/direção, cobrindo
  `findCount`, `nextHit`, `occAt`, `activeCount`, `findTarget`). O teste
  `conferencia_contra_o_find_core_js` verifica todos contra esta
  reimplementação e nomeia a linha divergente. Regenerar é um comando só
  (ver o cabeçalho do script).

Por que não (a) motor JS embutido (rquickjs rodando o `find.core.js`)?
A regra é pura, sem I/O, ~130 linhas de semântica; embutir um motor JS
custaria MBs no binário e uma superfície de ponte (listas, `Nat`,
erros de runtime) para executar a mesma função que em Rust é chamada em
processo, sem runtime — e a conferência acima prova que a tradução não
perdeu nada nos 1.424 casos. Por que não (b) backend nativo do Bend
gerando C/Rust? Não foi exercitado nesta tarefa: a reimplementação
cobriu a fatia com prova diferencial, e ligar um backend novo do Bend
merece uma tarefa própria com a toolchain (`bend 2.0.39`).

Na janela, a demonstração usa a lista sintética das páginas **impressas**
3, 350 e 700 (1 ocorrência cada) e página atual impressa 3 com a
ocorrência 1 ativa: o contador mostra **"1 de 3"**. Os botões
Anterior/Próximo/Nova busca chamam `alvo_find` de verdade e a página
atual acompanha `occ_at`; clique sintético (CGEvent) na janela rodando
avançou 1 de 3 → 2 de 3 (impressa 350) → 3 de 3 (impressa 700), com o
"próximo" voltando à ocorrência 1 — conferido nas capturas desse teste.
A extração de texto continua fora (é do leitor de PDF).

## Contrato de medição: onde cada evento é emitido

- `primeira_pintura` — emitido pela **vista do chat reusada**
  (`ChatView::avisar_primeira_pintura`, no primeiro `render` dela), com
  `SUMMA_NATIVO_MEDIR=1`. É o primeiro quadro montado pelo GPUI (a um
  frame da apresentação); a integração não emite duplicado. Com o
  webview, o quadro já nasce com a view nativa criada (a entidade é
  construída antes da primeira pintura), então o evento inclui o custo
  de criar o WKWebView — ver a tabela.
- `geogebra_pronto` — **evento extra**, fora do contrato dos três: a
  página posta `ggb-pronto` pela IPC do wry no `appletOnLoad`; a vista
  vigia o sinal a cada 150 ms e imprime a linha com o `epoch_ms` do
  recebimento (+ log no stderr com os ms desde a criação do webview).
  É o "applet pronto de verdade", não o `load` do HTML — o HTML volta em
  ms; quem demora é o applet.
- `primeira_pagina_pdf` / `rolagem_fim` — não se aplicam (sem leitor
  nesta crate). O `--pdf <caminho>` do contrato é **aceito e ignorado**
  com aviso no stderr, para o harness comum não tropeçar; desvios como
  este ficam registrados aqui em vez de fingir um leitor.

Variáveis: `SUMMA_NATIVO_TEMA=claro|escuro` (força o tema; a UI do
applet é sempre clara, como no Tauri), `SUMMA_NATIVO_MEDIR=1`,
`SUMMA_NATIVO_STREAM_LIMITE`/`CONGELAR_NO_DOLAR_ABERTO` (do chat).

## Como rodar

Pré-requisito que mordeu o chat e vale aqui: rustc ≥ 1.100.1 (o gpui-pre
0.3.0 do rev usa `std::mem::DropGuard`).

```sh
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-gpui
export CARGO_PROFILE_DEV_DEBUG=line-tables-only
cd summa-nativo/gpui/integracao
../../comum/pesado.sh cargo build --release          # com GeoGebra
../../comum/pesado.sh cargo build --release --no-default-features  # sem
cargo test                                            # leis + diferencial JS

# capturas claro/escuro (espera o geogebra_pronto, captura só a janela):
sh scripts/capturar.sh "$CARGO_TARGET_DIR/release/integracao-demo" ../capturas
# medição com/sem webview (5 repetições alternadas):
sh scripts/medir-integracao.sh <binario-com> <binario-sem> 5
```

## Capturas e provas

- `summa-nativo/gpui/capturas/integracao-claro.png` /
  `integracao-escuro.png` — janela completa nos dois temas: chat com o
  streaming terminado (integral, soma e matriz em bloco; fórmulas inline
  na baseline), contador do Bend "1 de 3" com os botões, e a Suíte do
  GeoGebra carregada (grade/eixos, Entrada…, abas Álgebra/Ferramentas/
  Tabela/Planilha; UI do applet clara nos dois temas). Cada PNG foi
  aberto e conferido depois da captura.
- Testes: 10 em `cargo test` (leis do Bend + diferencial de 1.424 casos
  contra o `find.core.js`), verdes nas duas configurações de feature
  (`cargo check` sem warnings nas duas).
- Clique ao vivo em "Próximo" (CGEvent sintético sobre a janela release):
  "1 de 3" → "2 de 3" (página impressa 350) → "3 de 3" (700), próximo
  voltando à ocorrência 1 — conferido em captura desse teste.
- Bloqueios e tentativas: nenhum bloqueio de compilação no rev fixado
  (o webview ligou sobre o `gpui-pre` sem trocar de backend); o clique
  sintético errou o botão na primeira coordenada (ficou ~150 pt à
  esquerda) e acertou na segunda — registrado para não repetir o palpite.
  Não portados, como no Tauri da fatia: pacote offline `mesa-ggb://`,
  snapshot do applet e guardas de sessão/permissão da view nativa da
  Summa.
