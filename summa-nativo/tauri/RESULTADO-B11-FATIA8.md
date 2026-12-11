# B.11 fatia 8 — chip "OpenCode", pino na janela solta, costuras inertes e caminho de produção (nº 16)

> Ordem do Duet 14:25 UTC item 2 (chip/pino) e item 4 (costuras
> inertes sem a variável), DECISÃO nº 25 (pino visível na janela
> solta) e DECISÃO nº 16 (caminho de produção sem anfitrião visível).
> Base: branch `summa-nativo/fase-1`, HEAD `28ffe50` (fatia 7).
> Commits desta fatia: código+testes e capturas+este registro
> (SHAs no relatório ao orquestrador; sem push, sem trailer).
> Suíte completa sob o merge do orquestrador.

## Diagnóstico (confirmado no código, antes de qualquer mudança)

### Chip "OpenCode" ausente no porte da fatia 5 — geometria da semente

- O chip é o span `#sidechat-engine` (`casca-real/src/sidechat/sidechat.mjs:86`);
  o texto vem de `engineLabel()` (`sidechat.mjs:643`, `state.engine||S.engine||'pi'`
  → `opencode` = "OpenCode") aplicado por `renderEngine()` (linhas 647–652).
- No porte o estado já nasce certo: o descritor do shim
  (`casca-real/sidechat-shim.mjs:566`) publica `engine: 'opencode'` no
  `payloadPara`, e `S.engine` defaulta em `'opencode'`
  (`casca-real/src/state.mjs:26`). **O engine chegava; não era o shim.**
- Quem apaga é o CSS fiel: `@container sidechat-head (max-width: 300px)`
  em `casca-real/src/support-sidechat.css:46` põe `.sidechat-engine{display:none}`
  quando o cabeçalho tem ≤300 px.
- A semente da sonda do porte na fatia 5 era o estado virgem salvo,
  com `pdfSplit: 0.8` (o estado sintético do shim nasce com
  `pdfSplit: 50`, que o núcleo fixa em 0.8). Com a janela em 1192 px e a
  coluna do tutor em 390 px, o painel do PDF ficava com ~80% da grade
  e o slot do lateral com ~195 px — abaixo do corte. A fiel, sem
  `pdfSplit` na semente, usava o default 0.5 e a coluna passava de 300 px.
- Correção: **alinhar as sementes** (`pdfSplit: 0.5`, `chatWidth: 390`,
  janela 1600×1020 limitada pela tela dos dois lados). Nenhum CSS fiel
  tocado, nenhum chip forçado pelo porte: na mesma geometria, os dois
  lados mostram o chip (sondas abaixo).

### Pino ausente na janela solta do porte — boot da filha sem `detached`

- O indicador é `#sidechat-pin` (`sidechat.mjs:86`); a visibilidade vem de
  `pin.hidden = !(detached && alwaysOnTop)` em `paintDetachButton`
  (`sidechat-detach.mjs:105`), onde `detached = isDetachedSidechat()`
  (linha 103) lê a variável de módulo `detachedWin` — a janela
  `window.open` fiel.
- Na fiel, `attachPanels` chama `reopenDetachedSidechat` → `detachSidechat`
  abre a janela filha real, marca `detachedWin` e o pino aparece com a
  flag ligada. No porte, soltar é interceptado pelo shim
  (`soltarLateralPorte`, `shim-boot.mjs`): abre a janela Tauri dedicada
  `mesa-sidechat` e o renderer da janela principal **nunca** entra em
  `detached` (o clique nem chega a `detachSidechat`).
- Na janela filha do porte, `beginCourse` recebe do estado salvo
  `sidechatDetached: true` e `sidechatAlwaysOnTop: true` — mas isso só
  semeia `detachedPref`/`alwaysOnTop` (`support.mjs:136` →
  `setDetachedWindowState`); `detachedWin` continua nulo porque
  `window.open('about:blank', 'mesa-sidechat')` não cria janela no
  WKWebView. Resultado: `paintDetachButton` escondia o pino (e o item
  "sempre por cima" `top.hidden = !detached`, e o botão de voltar
  `paintReturnButton`: `hidden = !detached`, `sidechat-detach.mjs:81`)
  mesmo com a flag ligada.
- Correção **no shim do porte** (renderer fiel intocado), no boot da
  janela filha (`ehLateralSoltado` em `shim-boot.mjs`, dentro de
  `pintarSozinho`): quem sabe que a janela está solta é o shim, então
  o selo segue a flag persistida `sidechatAlwaysOnTop` do
  `estadoEmMemoria` — a mesma que o item do menu alterna via
  `desk.sidechatAlwaysOnTop` (que persiste a flag e chama o Rust
  `casca_sidechat_sempre_topo`). O item volta a ficar visível no menu
  e o botão de voltar fecha a janela Tauri pelo comando Rust
  `casca_sidechat_fechar` (o clique do renderer, `attachSidechat` sem
  `detachedWin`, continua sem efeito e é interceptado em captura).
  O executor roda junto do `MutationObserver` existente (agora também
  de atributos, com escritas idempotentes) e do ciclo de 1 s que já
  mantinha a janela pintada só com o painel.

## Sondas dos dois lados (saídas reais)

### Chip — lateral anexado, semente alinhada (cabeçalho 400 px nos dois)

Porte (`desk.sondaLado`, `provar-tauri-b11f8.mjs lado claro/escuro`):

```
chip texto=OpenCode hidden=false display=block cabecaLargura=400
```

Fiel (`capturar-153-b11f8.mjs lado claro/escuro`, CDP):

```json
{"chipTexto":"OpenCode","chipHidden":false,"chipDisplay":"block","pinoHidden":true,"pinoTitulo":"Sempre por cima ligado","itemChecked":"true","itemHidden":true,"cabecaLargura":400}
```

No anexado o pino nasce escondido dos dois lados (correto: não está
solto) e o chip aparece nos dois, com a **mesma** largura de cabeçalho.

### Pino — janela solta, clique real no item "sempre por cima"

Fiel (CDP na janela filha, `capturar-153-b11f8.mjs detach claro`):

```json
{"chipTexto":"OpenCode","chipHidden":false,"chipDisplay":"block","pinoHidden":false,"itemChecked":"true","itemHidden":false,"cabecaLargura":400}
{"chipTexto":"OpenCode","chipHidden":false,"chipDisplay":"block","pinoHidden":true,"itemChecked":"false","itemHidden":false,"cabecaLargura":400}
{"chipTexto":"OpenCode","chipHidden":false,"chipDisplay":"block","pinoHidden":false,"itemChecked":"true","itemHidden":false,"cabecaLargura":400}
```

Porte (shim da janela filha, cliques reais no mesmo item sob a costura
`SUMMA_NATIVO_LADO_PROVA=detach`, `provar-tauri-b11f8.mjs detach claro`):

```
sonda solta: pinoHidden=false sempreTopo=true itemChecked=true itemHidden=false chipTexto=OpenCode chipHidden=false chipDisplay=block cabecaLargura=420
clique sempre-no-topo (desligar) feito
sonda solta: pinoHidden=true sempreTopo=false itemChecked=false itemHidden=false chipTexto=OpenCode chipHidden=false chipDisplay=block cabecaLargura=420
clique sempre-no-topo (religar) feito
sonda solta: pinoHidden=false sempreTopo=true itemChecked=true itemHidden=false chipTexto=OpenCode chipHidden=false chipDisplay=block cabecaLargura=420
```

O item alterna a flag nos dois lados e o pino segue a flag nos dois
lados. A largura do cabeçalho da solta difere por construção das duas
janelas (fiel 400×803, porte 420×640 — menores herdadas da fatia 5,
DECISÃOs nº 26/29), mas as duas passam de 300 px e chip/pino aparecem
nas duas.

## O que mudou

- `casca-real/shim-boot.mjs` (porte; renderer fiel intocado):
  - `pintarSozinho` publica pino/item/voltar pela flag persistida na
    janela solta, com clique de captura em `#sidechat-return` →
    `casca_sidechat_fechar`; observer com atributos e escritas
    idempotentes.
  - Sonda de DOM do chip na sonda do lateral (antes da espera do
    turno: o chip nasce no `renderEngine` da abertura).
  - Sonda da janela solta com cliques reais no item "sempre por cima"
    (desliga/religa, estado final ligado) sob `SUMMA_NATIVO_LADO_PROVA=detach`.
- `src-tauri/src/lib.rs`: `pdf_da_casca`, `pdf_dos_argumentos` e
  `bases_arxiv` delegam para resolvedores puros
  (`resolver_pdf_casca`, `pdf_dos_argumentos_de`, `bases_arxiv_de`)
  que recebem o valor já lido; mesma ordem e mesmos defaults.
- `src-tauri/src/janela.rs`: `casca_lado_prova` delega para
  `lado_prova_de` (pura) com a mesma regra dos quatro modos.
  Zero mudança de comportamento em produção.
- Testes: `tests/casca-b11-fatia8.test.mjs` (novo, 4 testes) e o módulo
  Rust `test_costuras_inertes` (6 testes) em `lib.rs`.
- Scripts de captura novos: `scripts/provar-tauri-b11f8.mjs` e
  `scripts/capturar-153-b11f8.mjs` (sementes alinhadas, sondas,
  foto só da janela solta por `screencapture -l` nas duas pontes).

## Costuras inertes (ordem do Duet 14:25 item 4) — prova

Testes Rust puros, sem mutar o ambiente do processo
(`lib.rs::test_costuras_inertes`):

- `resolver_pdf_casca(None, None) == None` (sem env nem `--pdf`, a casca
  segue vazia como na B.1); env presente vale sobre o argumento; env
  vazia/branca cai para o argumento; `pdf_dos_argumentos_de` lê
  `--pdf <caminho>` e `--pdf=<caminho>`.
- `bases_arxiv_de(None/vazia) == ("https://arxiv.org", "https://export.arxiv.org")`
  (produção); com a env, os dois endpoints são a base dita sem a barra final.
- `lado_prova_de(None/vazia/desconhecida) == ""` (fora de prova); só
  `lado|detach|passividade|prova` passam, com trim.

## Caminho de produção da indexação (DECISÃO nº 16)

Na fiel a indexação roda numa `BrowserWindow` oculta
(`desk/livros-host.cjs`). No porte, `ajudantes.indexarLivro`
(`casca-real/nucleos-casca.mjs`) roda `montarIndice` no documento da
casca — e o único toque no DOM desse caminho é o canvas de raster
(`casca-real/src/livros/indice-canvas.mjs`), criado por
`document.createElement('canvas')`, **nunca anexado** e zerado
(`width`/`height` 0) ao fim de cada página. Não há janela, iframe nem
elemento de anfitrião em nenhum caminho, com ou sem variáveis de
prova; sob `SUMMA_NATIVO_LADO_PROVA=prova` também não nasce anfitrião
(o modo só muda a sonda da prova). O Duet aceitou o anfitrião visível
só na prova; aqui ele nem na prova aparece — a indexação em si é a
mesma (mesmo índice, mesma capa, mesmo progresso, provados na fatia 3).

Prova (`tests/casca-b11-fatia8.test.mjs`): a rasterização com página
falsa usa um único canvas destacado (`parentNode === null`, zero
anexos ao corpo falso, canvas zerado no fim) e gera imagem+capa;
`nucleos-casca.mjs`/`indice-canvas.mjs` não contêm `window.open`,
`iframe` nem `appendChild`, e o núcleo chama
`montarIndice(doc, {rasterizar: rasterizarPagina, progresso})`.

## Capturas (pares novos; olhei cada foto)

Lateral anexado — chip "OpenCode" no cabeçalho dos dois lados, nos
dois temas (a coluna do tutor à direita é a do chat principal, igual
nos dois; o título da sessão principal difere como na fatia 5,
"Sessão de 11/12, 11:55" × "Conversa 1", fora do recorte desta fatia):

- `capturas/153-b11f8-lateral-claro.png` × `capturas/casca-b11f8-lado-claro.png`
- `capturas/153-b11f8-lateral-escuro.png` × `capturas/casca-b11f8-lado-escuro.png`

Janela solta — **só a janela** (`screencapture -l<windowid>` dos dois
lados, sem tela cheia nem desktop atrás), pino visível ao lado do chip
e botão de trazer de volta visível, nos dois temas:

- `capturas/153-b11f8-detach-claro.png` × `capturas/casca-b11f8-detach-claro.png`
- `capturas/153-b11f8-detach-escuro.png` × `capturas/casca-b11f8-detach-escuro.png`

O que cada foto mostra, conferido visualmente: cabeçalho "Chat lateral"
com o chip OpenCode e o ícone do pino logo após; à direita +, ···,
ícone de trazer de volta e ×; corpo com a pergunta "o que é limite?" e
a resposta do fake; caixa "Pergunte no lateral..." com Só aqui /
Atualizar contexto. Nenhuma foto mostra pasta ou dado real do usuário
(sementes sintéticas isoladas). Diferenças de tamanho da solta entre
os lados (400×803 fiel, 420×640 porte) já registradas nas DECISÃOs
nº 26/29 da fatia 5 — não são desta fatia.

## Saídas reais dos testes

`cargo test` (pela trava, `src-tauri`): **81 passed; 0 failed; 1 ignored**
(75 anteriores + 6 novos de costura).

`npm test` (`tauri/`): **180 tests, 180 pass, 0 fail** (176 anteriores +
4 novos da fatia 8).

Não rodei bundle/test:janela/test:atualizador nesta fatia (suíte
completa do orquestrador no merge, conforme a ordem).

## Limites honestos

- A sonda do chip no porte roda sob `SUMMA_NATIVO_LADO_PROVA=lado|detach`
  (a única porta de click automatizado no WKWebView); o chip em si não
  depende da costura — nasce do `engine` do descritor em qualquer boot.
- Os cliques do item "sempre por cima" na solta do porte são disparados
  pelo shim da própria janela sob a costura `detach` (não há CDP no
  Tauri); são cliques reais nos botões reais, com a flag e o `aria-checked`
  conferidos depois de cada um.
- A foto da solta fiel é 400×803 (bounds default da janela filha fiel
  nesta tela) e a do porte 420×640 (default Rust); o par prova
  chip/pino nas mesmas condições de estado, não o mesmo tamanho —
  tamanho é DECISÃO nº 26.
- A espera `esperarTurnoSonda` do shim pode estourar sem o log de
  "turno liquidado" em corridas rápidas; a sonda do chip foi movida
  para antes dela justamente para a medição não depender disso. A
  liquidação do turno segue provada pela loja (`sidechats.json`), como
  na fatia 5.

## DECISÃO nova

Nenhuma diferença visível nova inevitável nesta fatia: chip e pino
aparecem onde aparecem na 1.5.3, nas mesmas condições de estado e
geometria de cabeçalho. A DECISÃO nº 25 segue cumprida condicionalmente
como aceita (pino visível na solta); nº 27 e nº 28 continuam da fatia 10,
e o item sidechat em `fase-1/PARIDADE.md` segue `[~]` por elas.

## Registro em PARIDADE

Nota do item sidechat atualizada: chip e pino entram como provados
com os pares `*b11f8*`; o item SEGUE `[~]` (nº 27/nº 28 da fatia 10).
Nenhuma caixa foi tocada; a contagem declarada segue
**44 `[x]` / 16 `[~]` / 0 `[ ]`**.
