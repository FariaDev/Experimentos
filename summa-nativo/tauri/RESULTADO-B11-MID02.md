# RESULTADO B.11 — MID-02: retry da figura no executor de impressão

Fecha o **MID-02** do recheck GeoGebra/mídia
(`RESULTADO-B11-RECHECK-GGB-MIDIA.md`, linha MID-02 e item 6 da fila):
a captura da figura `ver_figura` no porte ia uma vez só à impressão
escondida, sem o retry que a fiel tem.

## O comportamento fiel

- `desk/figure-preview.cjs:55-76` (cópia somente-leitura 1.5.3 em
  `/tmp/summa-nativo-ref`): a janela escondida acabou de mudar de
  tamanho e o compositor pode não ter superfície pronta para copiar;
  `capturePage` devolve `UnknownVizError` em vez do PNG. Como a captura
  é idempotente, `captureWithRetry` tenta **5 vezes**
  (`CAPTURE_ATTEMPTS = 5`), só no erro transitório
  (`/UnknownVizError|CopyFromSurface|viz_main/i`), dormindo
  **100, 200, 300, 400 ms** entre tentativas — nada depois da última.
  Erro que não é transitório sai na hora, sem dormir, e o erro final
  sai **verbatim** (o último objeto lançado, sem embrulho).
- O teste fiel do contrato é `desk/tests/figure-preview.test.mjs`
  (3 casos: esgota em 5 com as 4 pausas; transitório no meio devolve a
  captura; não transitório sai sem dormir).
- A prévia fiel **não** repete: `desk/activity-preview.cjs:205,254`
  chama `capturePage` uma vez só. O retry é só da figura.
- Quem consome no fiel: `createFigurePreview` em
  `desk/src/boot-host.mts:313`, ligado à ponte em `:374`
  (`figure: raw => figurePreview.preview(raw)`).

## A divergência no porte (reproduzida antes da correção)

No porte, `casca-real/impressao-shim.mjs` montava o documento, serializava
e chamava o comando nativo `casca_mesa_imprimir` **uma vez**
(`capturarPngNativo`): uma falha transitória da captura escondida
(matava a figura do tutor com `printError` na primeira tentativa), sem
as 5 tentativas da fiel. A prévia e a figura dividem a mesma impressora.

Reprodução: `tests/casca-mid02-retry-figura.test.mjs` novo, commitado
vermelho primeiro (`861a336`). Saída real da corrida antes da correção
(`node --test tests/casca-mid02-retry-figura.test.mjs`, exit=1):

- ✖ transitória→sucesso: `Error: UnknownVizError: CopyFromSurface
  (chamada 1)` — a impressão rejeitava na primeira tentativa;
- ✖ permanente: o erro parava em `(chamada 1)`, esperado o último
  erro verbatim em `(chamada 5)` após 5 tentativas;
- ✔ não transitório na hora e ✔ prévia com uma captura (as duas
  fronteiras fiéis já valiam e seguem valendo).

## A correção (só o shim; `casca-real/src/` intocado)

- `casca-real/impressao-shim.mjs`: novo `capturarComRetry` exportado,
  porta direta do `captureWithRetry` fiel — mesmo teto (5), mesmas
  pausas (100 + tentativa × 100 ms, nenhuma após a última), erro não
  transitório imediato e erro final relançado verbatim (objeto ou
  texto do `invoke`, sem embrulho). A costura `dormir` entra por
  parâmetro (`deps.dormir`, real por padrão) para o teste contar as
  pausas sem esperar, no espírito do `setTimeout` contado do teste fiel.
- `capturarPngNativo` só repete com `repetirTransitorio`, ligado por
  `imprimir` exatamente quando `alvo.figura === true`. A prévia segue
  com uma captura, como a `activity-preview` fiel. O retry embrulha só
  a chamada nativa idempotente — serialização, decodificação e escala
  Retina ficam fora, como a captura fiel embrulha só o `capturePage`.
- **Adaptação de vocabulário (nomeada):** além do regex fiel, o
  transitório do porte reconhece as falhas rápidas do passo de
  snapshot do Rust (`impressao.rs`): `o snapshot falhou`, `o snapshot
  voltou sem imagem`, `o snapshot devolveu imagem nula ao reter`. É a
  mesma condição de superfície na WKWebView, dita no vocabulário do
  porte. Ficam fora de propósito: validação (`recebido …; esperado …`),
  carga da página, conversão TIFF/PNG (determinísticos) e `o snapshot
  não voltou em 15 s` (cada tentativa já esperou 15 s; repetir 5×
  prenderia o tutor por mais de um minuto). Nenhum desses textos foi
  medido em runtime: são as mensagens que o próprio `impressao.rs`
  emite hoje, lidas no código.
- `casca.html` regerado por `scripts/gerar-shim-casca.mjs` (hash CSP
  novo `sha256-z5x7T3VAgFewZMsNlXbhXYYlYillhb+aNPL5mXx+28w=`); o diff
  do gerado é só o bloco da impressão mais o hash.
- `figure.html`: a outra metade do retrato do recheck **não se repetiu**
  — `casca-real/src/figures/figure.html` existe na cópia fiel do porte
  (a listagem do recheck era sobre `582eb9a`, antes da cópia da
  fatia 11). O porte monta a figura pelo documento estático de
  atividade, por desenho da fatia 11; nenhum arquivo do renderer foi
  tocado nem precisou ser.

## Prova (saídas reais desta fatia)

- `node --test tests/casca-mid02-retry-figura.test.mjs` — **6/6 verde**:
  transitória→sucesso na figura (3 chamadas, pausas `[100, 200]`);
  permanente esgota 5 e o erro final é o da 5ª chamada verbatim
  (pausas `[100, 200, 300, 400]`); não transitório sai na 1ª sem
  dormir; snapshot do porte como transitório no helper; rejeição em
  texto (forma do `invoke`) verbatim ao esgotar; prévia com 1 chamada.
  Os falsos têm nome no arquivo (`CapturaNativaFalsaParaFigura`,
  documento/visão falsos da impressão).
- `npm test` (suíte completa, `summa-nativo/tauri`) — **535/535 verde**
  (exit=0; a primeira corrida sem `node_modules` nesta worktree deu
  356 pass/35 fail por `ERR_MODULE_NOT_FOUND @tauri-apps/api`,
  resolvida com `npm ci` e verificada na segunda corrida limpa).
- `npm run verify:fidelidade` — **ok, 673 arquivos** conferem com
  `desk/src` v1.5.3, nenhum byte divergiu (exit=0).
- `npm run check` — sintaxe ok em **231 arquivos** (exit=0).
- Rust não foi tocado nesta fatia (diff: `impressao-shim.mjs`,
  `casca.html`, teste novo, este documento e a nota no PARIDADE);
  `cargo test` não rodou, pela condição da fatia (via trava se Rust).

## Capturas

Sem par novo nos dois temas: o retry é de **cabeça escondida** — não
abre janela nem muda pixel; no caminho de sucesso o PNG impresso é o
mesmo de antes. A superfície visível da figura segue coberta pelo par
da fatia 11 (`capturas/casca-b11-blob-figura-{claro,escuro}.png`).
Também não lancei o app: o bundle pronto em cache embute o
`frontendDist` antigo — rodá-lo não provaria o código novo —, e
reconstruir o bundle assinado é a suíte do orquestrador no merge,
como nas fatias anteriores. Por isso nenhum roteiro de captura rodou
e a guarda `scripts/isolamento-captura.mjs` não foi acionada: nenhum
lançamento, nenhum contato com dado real (os testes são Node com
falsos nomeados). Limite declarado: a transitória real da WKWebView
não foi induzida em runtime — a prova é a do contrato, com os mesmos
números da fiel, nos dois vocabulários.

## Commits

- `861a336` — teste vermelho do retry da figura (reprodução acima);
- `cf39ba6` — correção no shim + `casca.html` regerado + casos do
  helper no teste;
- este documento + nota no `PARIDADE.md` (sem virar caixa: o item
  B8#9 segue `[~]` pelas condições já registradas lá).
