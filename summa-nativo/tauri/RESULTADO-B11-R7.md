# Resultado B.11 — R7 (link externo do GeoGebra com a confirmação da #81)

Fatia do achado **R7** (P1) da revisão geral (`REVISAO-GERAL-B11.md:126`):
no porte, `onLinkConfirm`/`linkConfirmRespond` estavam ausentes e nada
tratava o clique de link externo do applet. Renderer byte-fiel intocado
(`casca-real/src/` sem edição — o diálogo e o ouvinte já estavam na cópia);
código de produto em `casca-real/link-confirm-shim.mjs` (novo),
`casca-real/ggb-shim.mjs`, `casca-real/ggb-quadro.mjs`,
`casca-real/shim-boot.mjs`, `public/ggb.html` e
`scripts/gerar-shim-casca.mjs`; `casca.html` regenerado. **Nenhum Rust
novo**: a abertura reutiliza o comando existente `casca_abrir_externo`.

## Semântica fiel (o contrato, #81)

- A view do applet é presa pelo `guardPage` (`web-guards.cjs:59-73`):
  janela nova **sempre** negada (`{action: 'deny'}`); só `https:`
  (`isExternalLink`, `:30-36` — http, file, javascript e esquemas
  internos não abrem nada) passa pela confirmação e só abre no navegador
  do sistema depois do "Abrir" (`:61-65`); a navegação iniciada pela
  página só vai para o próprio documento, fragmento incluso (`:69-72`).
- Quem confirma é o host do main (`link-confirm-host.cjs:46-59`):
  não-`https:` resolve `false` sem chegar ao renderer; com janela,
  manda `{id, url}` no canal `link-confirm` e espera; sem resposta
  (janela fechada, renderer recarregado) resolve `false`
  (`cancelarTudo`, `:73-78`, chamado em `main.cjs:189,192,449`).
  A resposta (`respond`, `:61-71`) exige remetente confiável e id
  pendente; id velho é `{ok: false, stale: true}`.
- A fiação fiel: `geogebra-host.cjs:36-40,127` recebe
  `openExternal`/`confirmExternal` do main (`main.cjs:340-346` —
  `shell.openExternal` de verdade, log em teste) e os passa ao
  `guardPage`.
- O renderer (`src/main.mjs:641-647`) ouve `onLinkConfirm`, chama
  `confirmOpenLink(url)` (`src/link-confirm.mjs:76-95`: mostra o domínio
  no `#link-dialog`, um pedido por vez — segundo pedido recusado, Esc e
  sem diálogo recusam) e responde por `linkConfirmRespond({id, ok})`,
  com a validação do preload (`preload.cjs:577-582`).

## R7 — o que mudou (porte)

O applet no porte é um iframe, não uma `WebContentsView`: não há
`setWindowOpenHandler`. A guarda equivalente mora na própria página do
applet e o resto da cadeia é espelho direto, peça a peça:

| Peça fiel | Porte |
|---|---|
| `guardPage` + `isExternalLink` (`web-guards.cjs:30-73`) | Guarda em `public/ggb.html` (bloco da ponte): `window.open` trocado — `https:` pede confirmação ao pai, qualquer outro esquema devolve `null` sem pedir; clique em âncora em captura — mesmo documento (fragmento) passa, `https:` impede a navegação e pede, outro documento (`http:`, `file:`, `mailto:`…) impede sem pedir, `javascript:`/`data:`/`about:`/`blob:` seguem da página |
| `createLinkConfirmHost.confirm` (`link-confirm-host.cjs:46-59`) | `criarConfirmacaoDeLink`/`confirmar` em `casca-real/link-confirm-shim.mjs:47,65-83`: não-`https:` resolve `false` sem disparar; `https:` guarda o pendente e dispara `onLinkConfirm`; ninguém ouviu (o `send` que devolve `false`) resolve `false` na hora |
| `respond`/`cancelarTudo` (`link-confirm-host.cjs:61-78`) | `responder`/`cancelarTudo` no mesmo módulo (`:88-105`): só `payload.ok === true` resolve `true`; id desconhecido é `{ok: false, stale: true}`; o boot cancela tudo no evento de fechar (`shim-boot.mjs:2952`), como o `destroyed`/quit fiel |
| `openExternal` após confirmar (`web-guards.cjs:62-65` + `main.cjs:340`) | Tratador ligado no boot (`shim-boot.mjs:1107-1118`): `confirmar` → `true` chama o `openExternal` real de `config-metodos.mjs:512-519`, que invoca o Rust `casca_abrir_externo` (`src-tauri/src/janela.rs:435`, registrado em `lib.rs:1239`, `/usr/bin/open`) — nada novo em Rust |
| Ponte Electron (view ↔ main) | Ponte existente do iframe: a página posta `summa-ggb-link-externo` (`public/ggb.html:147-149`), a ponte roteia em `ggb-shim.mjs:91-94` (`aoLinkDoAplet`), o quadro repassa em `ggb-quadro.mjs:263` |
| `onLinkConfirm`/`linkConfirmRespond` do preload | Reais no boot (`shim-boot.mjs:2897-2902`): `registrarOuvinteReal` + delegado ao host; saiu da lista de stubs que nunca disparam (`shim-boot.mjs:2921`) |

O pedido nasce antes de `metodosConfig` existir (o quadro é montado
antes): o tratador nasce como log nomeado (`shim-boot.mjs:758-760`) e é
ligado quando o host e o `openExternal` real existem — clique nesse
intervalo loga e nunca abre nada em silêncio.

## Diferenças conscientes (mesma decisão, outro transporte)

- **Sem `allowSender`**: na fiel ele nega resposta de remetente
  estranho (`link-confirm-host.cjs:62-64`). No porte só a janela da Mesa
  fala com o shim (não há um segundo renderer/IPC para falsificar a
  resposta); o que o host aceita é só id pendente conhecido — o resto é
  `stale`. Registrado aqui e no comentário do boot (`shim-boot.mjs:2893`).
- **`linkConfirmRespond` não lança**: o preload fiel valida com
  `asPlain`/`asString` e lança no payload torto; o renderer captura e
  responde `false` (`main.mjs:646`). No porte a resposta torta devolve
  `{ok: false, stale: true}` sem rejeitar — mesmo desfecho (não abre),
  sem rejeição não tratada no caminho do clique.
- **`disparar` devolve quem ouviu**: o `send` fiel devolve `false` sem
  janela; o equivalente no shim é a contagem de ouvintes registrados
  (`shim-boot.mjs:1098-1102`), para o pedido sem renderer fechar como
  não na hora em vez de pendurar.
- **Navegação programática não interceptada**: a guarda cobre
  `window.open` e clique em âncora (os caminhos de link do applet). Um
  `location.href =`https:…`` escrito pela página navegaria o iframe —
  na fiel o `will-navigate` também pegaria esse caminho. Fica como
  limite abaixo; o applet não navega assim nos caminhos provados.

## Testes (saídas reais)

Novo `tests/casca-b11-r7-linkconfirm.test.mjs` (**13 testes, 13 pass,
0 fail**), com fakes nomeados (`FakeDialogLink`, `FakeDisparadorDeLink`,
`FakeAbridorDeLink`, `FakeDocumentoDoAplet`, `FakeQuadroIframe`,
`FakeDocumentoCasca`) e as peças reais em cadeia:

- Módulo: `ehLinkExternoHttps` só `https:`; não-`https:` nunca chega ao
  renderer nem fica pendente; sem ouvinte fecha como não.
- Cadeia ponte → host → diálogo copiado → abridor: `https:` abre o
  `#link-dialog` mostrando o domínio (`#link-host`) e o endereço inteiro
  no hover (`#link-path.title`), nada abre antes da resposta; só o
  "Abrir" chama o abridor com o mesmo endereço; Cancelar não abre e
  responder de novo é `stale`; `cancelarTudo` fecha pendente como não;
  a ponte ignora outra origem e url não-texto.
- Página do applet em VM (bloco real do `ggb.html`): `window.open`
  `https:` devolve `null` e posta o pedido (relativo resolve contra a
  página); não-`https:` devolve `null` sem postar; clique `https:` em
  captura impede a navegação e pede; fragmento do próprio documento e
  `javascript:` passam sem pedir; `http:` é impedido sem pedir.
- Boot real importado (`shim-boot.mjs` com invoke fake, padrão R10):
  `desk.onLinkConfirm` registrado como REAL (não stub),
  `desk.linkConfirmRespond` responde; a mensagem do applet pelo ouvinte
  `message` real do `ggb-quadro.mjs` abre o diálogo copiado e só o
  "Abrir" chega ao invoke `casca_abrir_externo`; Cancelar não chama o
  Rust; `http:` nem chega ao ouvinte.

Suíte completa (`npm test`): **401 pass, 0 fail** (388 sem os 13 novos).
`npm run verify:fidelidade`: **ok — 673 arquivos conferem com desk/src
v1.5.3** (`casca-real/src/` intocada). `node scripts/gerar-shim-casca.mjs`
regenerou o `casca.html` (CSP `sha256-EvxKYz…` →
`sha256-73JkF2…`, 3 ocorrências). `node scripts/verificar-sintaxe.mjs`:
**sintaxe ok em 194 arquivos**.

Rust: **pendente pela trava** (declarado, nos termos da fatia). Às 02:11
(carga de 1 min em 1,99, disco com 41.319.260 KiB livres, acima do piso
de 26.214.400 KiB) rodei `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test` em `src-tauri/`:
a trava estava com outro dono (a fatia paralela R6, `cargo test`
completo desde as 02:11) e às 02:17 passou para outro `cargo test
--lib` de uma terceira fatia, com um build Tauri também na fila.
Esperei ~9 minutos em ciclos de 45 s sem a trava liberar e encerrei
só o meu waiter, sem tocar nos processos alheios. Esta fatia não toca
nenhum `.rs` (`git diff` vazio nesse caminho) e reutiliza o comando
existente `casca_abrir_externo` — o cargo pendente não exercitaria
código novo; fica para a próxima janela da trava, com o mesmo comando.

## Limites honestos

- **Sem par de captura do diálogo**: o par fiel×porte do `#link-dialog`
  aberto (nos dois temas) não foi produzido nesta fatia. Dono: a fatia
  de capturas/sonda GUI (registrado no PARIDADE.md). O comportamento está
  provado por teste nos dois sentidos (abre no Abrir, não abre no
  Cancelar) com o diálogo copiado real.
- **Sem exercício em WKWebView real**: a guarda JS impede o padrão do
  `window.open`/clique antes de o motor decidir, mas o destino exato de
  um link que escapasse da guarda (janela nova do Tauri × navegação do
  iframe) não foi exercitado em GUI — o mesmo aviso da revisão. A prova
  de GUI fica com a fatia de capturas/sonda.
- **Navegação programática e submit de formulário** não passam pela
  guarda (só `window.open` e clique em âncora), como registrado acima.

## PARIDADE

Nota no item GeoGebra de `summa-nativo/fase-1/PARIDADE.md`, sem caixa
nova e sem mudar `[x]`/`[~]`: o link externo da #81 ganhou o caminho
completo com prova por teste; o par de captura do diálogo fica pendente
com a fatia de capturas/sonda GUI.
