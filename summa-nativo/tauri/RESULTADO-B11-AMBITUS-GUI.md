# B.11 Ambitus GUI — composição no app lançado e tinta (fatia GUI)

Base: `89ad6d1` (`t3/fase1-b11-ambitus-ponte`), branch desta fatia
`t3/b11-ambitus-gui`. Todos os lançamentos (porte, 1.5.3 isolada e
Ambitus real) só pela guarda `scripts/isolamento-captura.mjs`, com
matéria sintética conferida; nenhum dado real do Lucas foi tocado
(HOME/XDG temporários também no cliente real).

## Veredito

A composição fecha no app lançado nos dois temas: o ouvinte Rust
escreve o `ambitus-bridge.json` 0600, o cliente sintético nomeado fala
o protocolo fiel (token errado recusado, tinta lida, página mandada,
ciclo do Conferir) e a webview real do porte renderiza cartão,
miniatura e toast como a 1.5.3. O app Ambitus real existe nesta
máquina e foi exercitado contra o porte (poll liga o link; Conferir
respondido pelo cliente real). A prova de campo achou **três bugs do
shim** que as provas anteriores não pegavam; todos corrigidos com
teste de regressão. Caixa do PARIDADE segue `[~]` — flip é do
orquestrador no merge.

## O que foi provado (porte, app lançado)

- **Descoberta 0600**: `src-tauri/src/ambitus.rs:165` (abertura `wx`
  com `mode(0o600)`) e `:185` (0600 garantido pós-rename); a prova
  confere `modo=600` no arquivo reais gravado pela sessão isolada.
  Lado fiel: `ambitus-bridge-host.cjs:69,74` (`openSync(tmp,'wx',0o600)`).
- **Transporte**: evento `casca-ambitus-request` →
  `tratarPedidoAmbitusTransporte` (`casca-real/shim-boot.mjs:954`),
  escuta registrada em `:982`; cada pedido vira `ponte.manipular` e a
  resposta volta ao comando Rust. O log `ambitusTransporte` da sessão
  mostra `POST /ler-tinta -> 403`, `-> 200`, `POST /mandar-pagina ->
  200`, `GET /pedido-pagina -> 200`, `POST /pagina-atual -> 200`.
- **Protocolo pelo cliente sintético nomeado**
  (`testes-fakes/fake-ambitus-cliente.mjs`), fiel ao host 1.5.3
  (`ambitus-bridge-host.cjs:224` token `x-summa-token` em tempo
  constante; rotas em `:236-249`; broker long-poll em
  `ambitus-page-broker.cjs:5,95`):
  token errado → `403 forbidden`; `/ler-tinta` → `200` com o texto
  `texto da tinta sintética B11` voltando pela sessão de leitura do
  porte (`lerTintaAmbitus` no shim-boot); `/mandar-pagina` → `ok:true`
  com cartão + miniatura na bandeja; clique real em **Conferir** →
  poll do cliente recebe o pedido, responde `/pagina-atual`, e a
  webview anexa a página com o toast fiel
  `Página do Ambitus anexada — escreva e envie.`
  Resumo da prova clara (saída real):
  `{"ok":true,"tema":"claro","geometria":"70025 69,49,1191,763","modoPonte":"600","leituraOk":true,"envioOk":true,"transporteOk":true,"pedidoOk":true,"paginaOk":true}`
  — idêntico no escuro (`ok:true` nos cinco marcos).

## Cliente real exercitado (sem chamar fake de real)

`/Applications/Ambitus.app/Contents/MacOS/Ambitus` existe no disco
(`CFBundleVersion` `f2a80f25c`), lançado sob a guarda com HOME/XDG
isolados e `LEARNING_DESK_RUNTIME` apontando ao runtime semeado do
porte (`scripts/provar-ambitus-real-b11.mjs`):

- o poller real liga o link (`ambitus: conectado` no log do porte);
- o clique em **Conferir** é respondido pelo cliente real:
  `GET /pedido-pagina -> 200`, `ambitus: pagina-atual sem-pagina`,
  `POST /pagina-atual -> 200`, e a webview mostra o toast fiel
  `O Ambitus não tem uma página aberta para conferir.`
  (foto `porte-real-claro-apos-conferir.png`).

**Limite honesto do cliente real**: sob HOME isolado ele abre no
assistente de primeiro uso ("Welcome to Ambitus.",
foto `ambitus-real-claro-janela.png`), sem caderno aberto. Por isso
**não** foram exercitados pelo cliente real o envio de página
(`/mandar-pagina` a partir do botão dele) nem a leitura de tinta
(`/ler-tinta` com traço desenhado à mão) — o protocolo completo
dessas rotas está provado pelo cliente sintético nomeado, e o
caminho do botão real fica calibrável por env
(`SUMMA_AMBITUS_REAL_SEND_X/Y`) no roteiro.

## Três bugs que só a prova de campo achou

1. **Tinta nascia `no-model` para sempre**: o refresh do catálogo só
   rodava na criação da ponte; rodando antes de o tutor subir/estado
   mesclar, o cache vazio nunca recarregava.
   Correção: `casca-real/ambitus-shim.mjs:367` — cache vazio
   recarrega na hora em `escolherModelo` (como o `inkStatus` já
   fazia em `:458`). Regressão:
   `tests/fake-ambitus-cliente.test.mjs` ("catálogo vazio na criação
   recarrega na leitura").
2. **Leitura HTTP 500**: `lerTintaAmbitus` chamava `.trim()` sobre a
   lista de `textosDoAssistente`, lançando TypeError virado em
   `A leitura falhou.`. Correção: `casca-real/shim-boot.mjs:883-884`
   (primeiro texto da lista, que é o mais novo com `order=desc`).
3. **Miniatura invisível no WebView (CRC errado)**: `blocoPngAmb`
   calculava o CRC sobre comprimento+tipo+data; o PNG cobre só
   tipo+data (fiel: `desk/png-flatten.cjs:43`). O Chromium tolerava;
   o ImageIO estrito do WKWebView rejeitava o PNG achatado — por
   isso o `sips` lia `pixelWidth: <nil>` na miniatura persistida e o
   chip mostrava imagem quebrada, enquanto o motor e o disco
   aceitavam. Correção: `casca-real/ambitus-png.mjs:65`
   (`crcAmb(corpo.subarray(4))`). Regressão em
   `tests/casca-b11-ambitus.test.mjs` conferindo o CRC de cada bloco
   da saída achatada (o helper do teste tinha o mesmo deslize
   espelhado e foi corrigido junto).

## Par fotográfico 1.5.3 × porte (2382×1526, conferido olhando)

Em `capturas-prova-b11-ambitus-gui/` (prova nomeada também por
`resumo-*.json` e `cliente-fake-*.jsonl` ao lado):

- claro: `153-ambitus-claro.png` × `porte-ambitus-claro-apos-conferir.png`;
- escuro: `153-ambitus-escuro.png` × `porte-ambitus-escuro-apos-conferir.png`.

Dos dois lados: curso sintético aberto, dois cartões vermelhos na
bandeja (mandar-pagina + Conferir), etiqueta `pág. 1` e o mesmo
toast. Diferenças visíveis e aceitas como escopo de bancada: a
moldura da janela (Electron × janela nativa Tauri com título) e o
rótulo do cabeçalho da conversa (`Sessão de 12/12, 16:34` na fiel ×
`Conversa 1` no porte), efeito da semente — não do fluxo Ambitus.

## Testes e portões (saídas reais)

- focados: `node --test tests/casca-b11-ambitus.test.mjs
  tests/fake-ambitus-cliente.test.mjs` → **15/15**, exit 0.
- suíte npm completa: **481/481**, exit 0 (`npm test`).
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu)`, exit 0.
  `casca-real/src/` byte-intocado; `casca.html` regenerado só via
  `node scripts/gerar-shim-casca.mjs` (CSP hash novo).
- Rust não foi tocado nesta fatia (só shim, roteiros de prova e
  testes); `cargo` não rodado.
- build assinado direto (`scripts/build-macos-assinado.sh`, sem
  embrulho externo) exit 0 após a correção do CRC; o disco caiu
  abaixo do piso durante a sessão e voltou acima só com limpeza de
  rebuildables próprios (cópia isolada da fiel de 571M e bases iso
  antigas apagadas) — nunca `tmutil`.

## Limites honestos

- O texto da tinta nesta prova é produzido pela sessão de leitura do
  próprio porte (tutor embutido); **OpenCode real não foi contatado**
  — sem rede e sem dado real, por desenho da guarda.
- O PNG sintético do cliente fake é um quadrado 4×4 RGBA; a prova
  cobre protocolo, achatamento e render, não fidelidade visual de
  página real de caderno.
- O envio de página e a leitura de tinta **pelo Ambitus real** seguem
  sem exercício (ver limite do cliente real acima); o
  `renderizarThumb` sem PNG continua sendo o caminho do executor
  quando a página chega sem imagem.
- A sessão isolada da fiel foi apagada na limpeza de disco; as fotos
  e resumos do par ficam em `capturas-prova-b11-ambitus-gui/`.
