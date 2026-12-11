# Revisão B.11 — fatia 11 PARCIAL (nº 6, 8 e 9 da fatia 2)

Revisão somente leitura do diff ainda não commitado da fatia 11 contra
`73d7512`, lida na worktree do agente da fatia 11 sem executar nada dela.
HEAD conferido na leitura e na rechecagem final:
`73d75123bc6d7fcf9b173d03a15ec524aca640ea` (a fatia 11 não tinha commitado;
nenhuma captura do lado porte existia no diff). Nada foi construído nem
testado nesta revisão; o único comando sobre os arquivos novos foi
`node --check`, que passou em `figura-publicar.mjs`, `figura-shim.mjs`,
`impressao-shim.mjs`, `revisao-shim.mjs`, `previsao-shim.mjs`,
`shim-boot.mjs` e no teste novo. As quatro capturas 1.5.3 foram abertas e
conferidas pixel a pixel (figura 560×324 claro/escuro; revisão 1800×1336
claro/escuro).

**Veredito: os três caminhos executam, mas nenhum dos três confere
integralmente com o fiel.** O núcleo de cada caminho (validação e corpo da
figura, contrato do executor, campos/salvamento/timeout da revisão) é
cópia fiel; as divergências moram na borda de cada um: o PNG da figura não
é o print da página (B1–B4), a prévia mede numa largura e imprime noutra
com console mutilado (B5–B9) e o host de revisão perde o cancelamento, a
atualização da lista e as travas de escopo fiéis (B10–B17). Achados:
17 de comportamento (B1–B17), 5 cosméticos (C1–C5) e 7 observações
(O1–O7). O renderer fiel está intocado (Q2 ✓) e o `casca.html` regenerado
confere por símbolos e por hash CSP (Q3 ✓).

## Nº 8 — figura do plot/svg no executor (`ver_figura`)

O que bate: `validarPedidoFigura` (`casca-real/figura-shim.mjs:43`) espelha
`cleanRequest` (`desk/figure-preview.cjs:119`): kind `plot`/`svg`, source
de 1 a 8000 caracteres, largura com clamp 240–1600 e padrão 560, tema
`escuro`/`dark` → `escuro`. `montarCorpoFigura` (`figura-shim.mjs:87`) é o
miolo de `render` (`desk/src/figures/figure-page.mjs:35`): mesmo
`figureMarkdown` + `markup` do chat, publicado por `figura-publicar.mjs:8`
a partir do `src/markdown.mjs` copiado. `montarAvisosFigura`
(`figura-shim.mjs:139`) repete a ordem e os textos do fiel (avisos do
plot, SVG em branco, SVG empilhado, sobreposições) e `nomesDeHtml`
(`figura-shim.mjs:100`) repete `namesOf` (`figure-page.mjs:13`) no caminho
DOM, que é o de produção no WebKit. Até aqui, paridade real.

- **B1 (comportamento) — o PNG é só o primeiro `<svg>`, sem avisos, e o
  plot com erro vira exceção.** `serializarParaImagem`
  (`impressao-shim.mjs:95`) procura um único svg (`:100`), clona só ele e
  rasteriza com a largura/altura da janela (`:105`); o fiel captura a
  janela inteira (`figure-preview.cjs:162`, via `captureWithRetry:64`).
  Um plot com erro de sintaxe não tem svg nenhum — só o
  `<div class="plot-warning">` (`desk/src/figures/plot-figure.mjs:25`) —
  então `imprimir` lança "a figura não tem um `<svg>`" (`impressao-shim.mjs:101`)
  e o executor (`shim-boot.mjs:1163`) lança antes de montar o resultado:
  o tutor recebe `{error}` e perde `warnings`/`removed` que o fiel devolve
  junto do print do aviso. Visível ao tutor. Nem o teste novo cobre o
  ramo (a impressora falsa nunca lança para figura).
- **B2 (comportamento) — cores por `currentColor`/`var(--plot-*)` se
  perdem no clone isolado.** O ramo figura não embute estilos computados:
  serializa o `<svg>` sozinho (`impressao-shim.mjs:100`). O plot pinta a
  série com `style="stroke:var(--plot-N,fallback)"` (`plot-render.mjs:22,130`)
  e eixos/textos com `currentColor` (`plot-render.mjs:102`). No documento
  isolado o fallback salva a série, mas eixos e textos nascem pretos
  também no tema escuro (na foto 1.5.3 escura da própria fatia eles são
  claros) e a caixa da legenda `var(--plot-bg,#fff)` fica branca; um SVG
  do tutor com `var(--plot-1)` sem fallback ou cor por classe do documento
  sai preto/sem tinta. A prévia não tem o problema porque embute o estilo
  computado de cada elemento (`impressao-shim.mjs:110`). Visível no PNG
  que o tutor recebe — a prova do porte, quando rodar, deve mostrar.
- **B3 (comportamento) — CSS da figura é subconjunto divergente.**
  `CSS_FIGURA` (`figura-shim.mjs:69`) tem meia dúzia de regras; a página
  fiel carrega `style.css` + `tutor-chat.css` inteiros
  (`desk/src/figures/figure.html:12`). Divergências literais: o fiel capa
  o svg do plot em `min(100%,720px)` e dá margem `var(--space-3) 0` ao
  `.plot-figure` (`tutor-chat.css:300`); o porte usa `max-width:100%` e
  `margin:0`. As regras do SVG solto (largura 100% com teto de 480px e
  altura máxima `min(78vh,600px)`, `tutor-chat.css:302`) não existem no
  porte, que só tem `:where(#mesa-activity-root)>svg{max-width:100%}` —
  e o svg solto que o `marked` embrulha num `<p>` nem cai nessa regra.
  Visível: tamanho e proporção do desenho no print, sobretudo acima de
  720px e no kind `svg`.
- **B4 (comportamento) — montar a figura como cartão impõe limites que o
  fiel não tem, e o erro da medição é ignorado.** O documento sai de
  `montarDocumentoAtividade`, que lança quando o html sanitizado some
  (ex.: source só com `<script>`) ou passa de 51200/65536 bytes
  (`cartao-atividades-shim.mjs:77,110`); o fiel renderiza o vazio e
  devolve `removed` e `contentHeight` 24. E o executor nunca lê
  `medidoFigura.errors`: medição estourada no prazo entra no resultado
  com `plots` 0 mesmo quando o print mostra o desenho. Visível ao tutor
  (erro errado, ou relatório que contradiz o PNG).

## Nº 6 — PNG da prévia no executor (`previsualizar_atividade`)

O que bate: o contrato de retorno (`previewed`, `width`, `theme`,
`contentHeight`, `screenshot{data,mimeType}`, publicação sem erro no
console) é o de `preview` (`desk/activity-preview.cjs:241`, retorno em
`:265`) e da ponte fiel (`activity-bridge.cjs:300`). Falha de impressão
lança e vira `{error}` no ouvinte da mesa (`shim-boot.mjs:1264`), sem
cair para captura da janela — como o rascunho afirma. O cliente MCP fiel
só consome `screenshot.data`/`mimeType` (`tools.mjs:103`) e normaliza
tema para `escuro`/`claro` antes da ponte (`mesa-activity/client.mjs:65`),
então parte das divergências abaixo é pré-existente no medidor da B.8 e
esta fatia apenas o liga à impressora — mas são divergências do caminho
tal como fica.

- **B5 (comportamento) — mede a 760px, imprime na largura pedida.** O
  quadro do medidor tem largura fixa de 760px (`previsao-shim.mjs:38`);
  o executor mede nele (`shim-boot.mjs:1070`), recalcula altura a partir
  dessa medição e imprime o documento remontado na largura do pedido
  (`:1074`, `:1076`), com os bytes idênticos mas outra viewport. O fiel
  abre, assenta e captura sempre no mesmo `width`
  (`activity-preview.cjs:254`). Atividade responsiva sai com
  `contentHeight` da largura errada e print cortado ou com sobra. O
  padrão sem largura também diverge: 760 no porte, a largura da coluna
  do chat no fiel (`cleanWidth`, `activity-preview.cjs:55`). Visível ao
  tutor (texto "Prévia em Npx" e o próprio print).
- **B6 (comportamento) — assentamento fixo de 350ms.** O medidor espera
  350ms depois do `ready` (`previsao-shim.mjs:74,112`); o fiel espera a
  altura assentar (quiet de 300ms até 3000ms, `activity-preview.cjs:137`).
  Redimensionamento assíncrono tardio (gráfico, fonte) entra com a
  altura velha: print cortado e `contentHeight` defasado. Visível de
  forma intermitente.
- **B7 (comportamento) — console da prévia mutilado e reclassificado.**
  Só entram erro/aviso anteriores ao `ready`, todos reetiquetados como
  `level:'error'`, no máximo 12, com 400 caracteres (`previsao-shim.mjs:57,65`);
  o executor publica `medido.errors` como `consoleMessages`
  (`shim-boot.mjs:1071`). O fiel devolve tudo que a página logar, com o
  nível certo, até 200 mensagens de 2000 caracteres
  (`activity-preview.cjs:159`). Efeito duplo: some o `console.log` de
  depuração que o tutor usa, e aviso/timeout contam como erro na frase
  final ("Corrija os N erro(s)", `mesa-activity/guide.mjs:130`). Visível
  ao tutor.
- **B8 (comportamento) — `foreignObject` não resolve recurso `blob:`.**
  O ramo prévia serializa o clone num SVG-imagem (`impressao-shim.mjs:110`);
  canvas é convertido para `data:` antes (`:64`), mas um
  `<img src="blob:…">` gerado pela atividade aponta para o documento do
  iframe e não resolve no documento-imagem — no fiel, o `capturePage`
  resolve tudo o que a página resolveu. Pré-via com imagem `blob:`
  (canvas→`toBlob`→`<img>`, upload) sai com imagem quebrada no print.
  Visível ao tutor. (Scripts também não rodam no documento-imagem, mas o
  DOM já foi congelado antes da serialização; o efeito prático é o dos
  recursos.)
- **B9 (comportamento) — prazo da ponte de 15s menor que o do cliente.**
  `prazo_do_pedido` dá 15s para prévia e figura (`mesa.rs:30`, aplicado
  em `:264`); os clientes fiéis esperam 30s (`mesa-activity/client.mjs:72`,
  `mesa-figure/client.mjs` com `setTimeout(abort, 30000)`) e a janela da
  figura fiel aceita até 30s de carga (`figure-preview.cjs`, `loadMs`).
  No porte, medir (até 6s) + imprimir (até 10s) já estoura os 15s no
  pior caso: o tutor recebe o 504 "a casca não respondeu" onde o fiel
  entrega o print. Visível de forma intermitente. O teste Rust só
  asserta as constantes (`mesa.rs:357`) — tautológico, não mede corrida
  nenhuma (ver Q4).

## Nº 9 — diálogo de `propor_revisao` no host

O que bate: o miolo é cópia fiel. `camposDaProposta` (`revisao-shim.mjs:155`)
usa o mesmo núcleo Bend da fronteira (NFC, trim, tetos, `proposalNote`,
`fitQuestion/Attempt/Difficulty`), o `itemPublico` (`revisao-shim.mjs:149`)
é o `publicItem` do fiel (`review-proposal-host.cjs:107`), o
`normalizarItemReview` do estudo (`estudo-shim.mjs:1831`, definição em
`:431`) é o `normalizeOne` de `desk/review.cjs` (inclusive o
`ehObjetoB7` idêntico ao `isPlainObject` fiel), e o salvamento passa pelo
`appendReviewItem` já portado na B.7. As mensagens de erro em pt-BR são
as do catálogo fiel (`locales/pt-BR.json:704`). O desenho
registrar → timeout desanexa sem apagar → responder tarde salva uma vez
é o do fiel (`review-proposal-host.cjs:176`, detach em `:238`).

- **B10 (comportamento) — não existe o caminho `cancelled`.** O host fiel
  recebe um `AbortSignal` da ponte: se o cliente fecha a chamada HTTP, a
  ponte aborta e o tutor recebe `pending/cancelled` na hora, com o
  diálogo ficando aberto (`activity-bridge.cjs:282`,
  `review-proposal-host.cjs:176`). O porte não tem signal em dependência
  nenhuma (`revisao-shim.mjs:19`), o executor não o passa
  (`shim-boot.mjs:976`) e a ponte Rust não observa a queda do cliente —
  só o `recv_timeout` (`mesa.rs:264`). O tutor que cancela a tool call
  continua preso até o timeout de 120s do host. Visível ao tutor.
- **B11 (comportamento) — responder não devolve `items`; a lista não
  atualiza.** Ao salvar, o fiel devolve `{...agent, items}` ao renderer
  (`review-proposal-host.cjs:193`) e o `finishProposal` só refresca a
  lista quando `result.items` vem (`desk/src/review-proposal.mjs:85`).
  O porte devolve só `{ok, agente}` (`revisao-shim.mjs:297`) porque
  `salvarItemReview` retorna void. Na ponte com o tutor o fiel remove
  `items` antes de responder (`activity-bridge.cjs:287`) e o porte
  também não o expõe — a perda é só no renderer: cartão salvo pelo
  diálogo com a lista velha até o próximo refresh. Visível ao aluno.
- **B12 (comportamento) — diálogo fantasma depois do timeout.** No fiel,
  os campos nascem síncronos do store em memória, o timer começa no
  registro e a entrega é imediata (`review-proposal-host.cjs:192`): o
  timeout de 120s só corre com o diálogo aberto. No porte o timer começa
  no registro (`revisao-shim.mjs:206`), antes da busca assíncrona de
  turnos (`:213`); se ela passar de 120s, o tutor já recebeu
  `pending/timeout`, mas quando os turnos voltam o código ainda entrega
  o diálogo (`:228`) — abre uma janela que ninguém está esperando, e
  aprovar nela salva em silêncio. Visível ao aluno e ao tutor.
- **B13 (comportamento) — entrega sem ouvinte não falha.** Se nenhum
  ouvinte de proposta estiver registrado (renderer ainda não montou o
  boot da revisão), `aoPropor` não chama ninguém, cada erro de ouvinte é
  engolido (`revisao-shim.mjs:236`) e o host ainda registra "diálogo
  aberto". O fiel, sem janela ou com entrega recusada, desanexa na hora
  com `pending/window` (`review-proposal-host.cjs:203`), e janela
  fechada cancela por cima (`:232`). No porte o tutor espera os 120s.
  Visível ao tutor.
- **B14 (comportamento) — escopo preso a curso e geração fixos.** O
  executor monta o escopo com `cursoAtual: () => 'curso-b1'`
  (`shim-boot.mjs:981`) e geração constante; o `cancelarTudo` só dispara
  nas voltas de nova sessão/abrir sessão (`shim-boot.mjs:1816`). O fiel
  compara conversa+curso+geração+aba Livre capturados na proposta
  (`boot-host.mts:283`, `sessionScope`). Troca de curso ou de sessão por
  caminho que não passe pelos dois invólucros não invalida o escopo nem
  cancela: responder tarde salva com `cursoId` `'curso-b1'` na
  sessão/curso errado, em vez de `pending/session`. Visível ao aluno
  (cartão no lugar errado).
- **B15 (comportamento, da prova) — a sonda clica um seletor que não
  existe.** A sonda `revisao11` embutida no shim procura `#review-ok`
  (`shim-boot.mjs:2299`). Esse id não existe no fiel (nenhum
  `review-ok` em `desk/src` nem no `index.html`): o botão Salvar é o
  `button[value="ok"]` gerado pelo diálogo (visível na foto 1.5.3, sem
  id). O clique é um no-op silencioso e o marco `revisao-ok` só viria do
  detach de 120s — fora da janela de 60s que `provar-tauri-b11f11.mjs`
  espera. Como está escrita, a prova do porte do nº 9 não aprova nunca.
  Não é caminho de produção; é a prova que falta no diff.
- **B16 (comportamento) — turnos do aluno buscados por rede e com falha
  engolida.** O fiel lê a memória LRU dos últimos turnos aceitos da
  conversa (`student-turn.mts`, últimos 5, chave = `conversationId`, sem
  modo de falha). O porte busca as últimas 100 mensagens do serve com um
  helper que ignora o id do escopo e usa a sessão global do tutor
  (`shim-boot.mjs:986`), e qualquer falha vira `turnos = []`
  (`revisao-shim.mjs:215`): tentativa/dificuldade reais são descartadas
  em silêncio e o diálogo abre sem os campos, onde o fiel não tem como
  perder esses turnos. Visível ao aluno.
- **B17 (comportamento) — erros sempre em pt-BR.** Todas as frases do
  host novo são constantes em português (`revisao-shim.mjs:13`), contra
  o `message()` localizado do fiel (`review-proposal-host.cjs:176`;
  `en.json:704` difere). Em UI/tutor inglês, o erro que volta ao tutor e
  o toast do aluno (`review-proposal.mjs:88`) saem em português. Visível
  quando o idioma não é pt-BR.

## Cosméticos (C) e observações (O)

- **C1 (cosmético)** — os erros de validação da figura são reescritos:
  `descreverRecebido` (`figura-shim.mjs:20`) resume string sem trecho e
  array sem contagem, contra `describeReceived` completo
  (`desk/src/error-detail.mjs:89`); o prefixo é `figura:` onde o fiel usa
  `invalidValue('kind', …)` (`figure-preview.cjs:121`). O tutor lê outro
  texto para o mesmo erro.
- **C2 (cosmético)** — idem no host de revisão: o payload inválido sai
  como "proposta de revisão inválida: recebido object…"
  (`revisao-shim.mjs:162`) em vez do `err.bridge.badPayload` do catálogo
  (`pt-BR.json:710`).
- **C3 (cosmético)** — `screenshot` sem `width`/`height`
  (`shim-boot.mjs:1083,1170`), onde o fiel devolve os três
  (`activity-preview.cjs:265`, `figure-preview.cjs:162`). Invisível hoje:
  os consumidores usam só `data`/`mimeType` (`tools.mjs:103,153`). Só o
  JSON cru da ponte difere.
- **C4 (cosmético)** — logs novos com texto próprio (`registrarReal`
  `impressao-*`/`revisao-*`) onde o fiel loga as linhas `#536` do host.
  Só observável em log.
- **C5 (cosmético)** — o rascunho diz que marcou a 1.5.3 "nas versões do
  `package.json` fiel", mas o script instala faixas `^` de
  marked/DOMPurify (`capturar-153-b11f11.mjs:62`), que podem resolver
  minor mais novo que o lock do fiel. As fotos conferem; a frase é que
  promete mais do que o script garante.

- **O1 (observação, segurança — Q6)** — o medidor monta os iframes de
  medição sem o atributo `sandbox` (`previsao-shim.mjs:38,87`), então o
  documento `srcdoc` roda na mesma origem do app e o JS da atividade
  alcança `window.parent` (o `desk` e os invokes do Tauri). O fiel roda
  a prévia num iframe `sandbox="allow-scripts"`
  (`desk/activity-preview.cjs:49`) e a figura numa janela `sandbox` com sessão
  travada por allowlist de arquivo (`figure-preview.cjs`, `prepare`).
  É desenho pré-existente do medidor (B.7/B.8) que esta fatia estende
  com `medirDocumento` — para a figura sem superfície nova, porque o
  documento dela não leva JS do modelo — e a impressora nova usa
  `sandbox="allow-scripts"` sem `allow-same-origin`
  (`impressao-shim.mjs:180`), que é o lado certo. Na mesma linha: o
  `reviewProposalRespond` do porte não tem o equivalente ao
  `allowSender`/`trustedMainSender` do fiel
  (`review-proposal-host.cjs:215`, `boot-host.mts`): qualquer script do
  renderer pode responder, mitigado só pelo id opaco da proposta. Num
  app de uma webview só é outra fronteira que a do Electron; fica
  registrado porque o Q6 pergunta pelas travas.
- **O2 (observação, segurança — Q6, lado bom)** — nenhum caminho novo
  aceita entrada sem a trava do fiel: `validarPedidoFigura` réplica
  `cleanRequest` item a item; a ponte continua exigindo o token
  (`mesa.rs`, `analisar_pedido_http`); o clone da prévia remove
  `<script>` antes de serializar e o SVG da figura roda como imagem
  (script embutido não executa nesse contexto). O único afrouxamento é
  de forma: corpo não-objeto é descartado pelo Rust e vira pedido vazio
  (erro de validação do executor), onde o fiel fecha 400
  `BAD_INPUT` na ponte — comportamento difere, acesso não abre.
- **O3 (observação)** — o fiel serializa prévia e figura em cadeias
  próprias; o porte executa os pedidos concorrentes sem fila. Cada
  pedido tem iframe e mapa próprios, então a corrida observável é
  improvável; fica como diferença de desenho, não de resultado.
- **O4 (observação)** — `theme:'dark'` na prévia cai em tema do sistema
  (`shim-boot.mjs:1068`, que só conhece `escuro`/`claro`) onde o fiel
  aceita `dark`. Inalcançável pelo cliente MCP fiel, que normaliza para
  `escuro`/`claro` antes da ponte; só um chamador direto da ponte vê.
- **O5 (observação)** — a heurística de sessão livre (`shim-boot.mjs:1012`)
  substitui o `courseId !== freeId` do fiel; os campos `freeChat`/
  `guestProfile`/`::free` que ela lê nunca são produzidos no porte, então
  na prática só `studyContext === false` bloqueia. O rascunho admite o
  limite na seção de limites — aqui só se confirma que a segunda perna
  é morta.
- **O6 (observação, da prova)** — `fotografarJanela` do script de prova
  passa o pid do processo ao `screencapture -l`, que espera o id da
  janela (os scripts das fatias anteriores passam o `wid` obtido do
  helper de janela). Quando a prova do porte rodar, a foto pode sair
  errada ou vazia por esse motivo, além do B15.
- **O7 (observação)** — os testes novos são o elo fraco desta fatia
  (detalhe na Q4 abaixo): eles provam a fiação dos três caminhos com
  fakes, mas a impressora real, o medidor real e o clique no diálogo
  real não são exercitados por nenhum teste. Nada do que B1, B2, B5 ou
  B15 descrevem seria pego pela suíte como escrita.

## Q2 — renderer fiel intocado: confirmado

`git diff 73d7512 -- summa-nativo/tauri/casca-real/src/` é vazio e não
há arquivo novo ou modificado sob `casca-real/src/` no `git status` da
worktree da fatia 11. A afirmação do rascunho (§3) está provada pelo
próprio diff.

## Q3 — `casca.html` regenerado: confere

O bloco clássico embutido tem exatamente uma definição de cada símbolo
novo (`criarImpressora`, `criarHostRevisao`, `validarPedidoFigura`,
`montarCorpoFigura`, `montarAvisosFigura`, `nomesDeHtml`,
`async function medirDocumento`), e o hash SHA-256 recalculado do bloco
fechado bate com o CSP do `<head>` (`r3RtO2mZ…`, 3 ocorrências; na base
era `ia9m4Wb…`, também 3) — ou seja, o gerador rodou sobre os shims
novos e atualizou o hash. `figura-publicar.mjs` e os núcleos não estão
no bloco clássico por desenho: entram pelo módulo `renderer.mjs`
carregado no fim do `casca.html`, como os demais núcleos. `node --check`
passa nos arquivos novos e nos modificados lidos.

## Q4 — os testes assertam comportamento real ou são fracos?

Misto: o caminho da revisão tem asserts reais; os caminhos de
impressão são, em grande parte, o fake conferindo o próprio carimbo.
Por arquivo (`tests/casca-impressao-b11.test.mjs`):

Fortes:
- `:209` kind inválido — frase exata do fiel e zero chamadas ao medidor.
- `:245` aprovado grava de verdade — o `review.json` é lido de volta do
  invoke falso e a pergunta achada nele prova o caminho
  host → responder → `salvarItemReview` → append.
- `:323` timeout desanexa — `pendentesCount` continua 1 e não há cancel,
  que é a semântica central do Nº 9.

Fracos ou tautológicos:
- `:153` prévia aprovada — `PNGFALSO-760x321` é o carimbo que os dois
  fakes trocam entre si (`MedidorFalso:70`, `ImpressoraFalsa:96`); a
  altura 321 nasce do fake, não de layout. `/tema:dark/` casa o eco do
  parâmetro no montar falso (`:91`). Prova fiação, não rasterização.
- `:179` figura plot — `plots=1` vem de varredura de string do fake
  (`:74`), `warnings`/`overlaps` são sempre `[]` no fake e
  `contentHeight` 210 é constante dele. Um plot com aviso (B1) é
  literalmente irrepresentável nesse fake.
- `:195` figura svg — `removed` sai pelo caminho regex de `nomesDeHtml`
  (Node sem DOM); o ramo DOM de produção (`figura-shim.mjs:102`) não tem
  teste. O assert `:205` confere a forma do regex, não a do navegador.
- `:265` ref sem `path` — tautológico: `itemPublico` nunca emite `path`
  por construção (`revisao-shim.mjs:149`). O teste não asserta que
  `ref.name`/`page` sobreviveram, que é o que interessa.
- `:272` descartado — `antes` depende de o teste anterior ter gravado
  (ordem do arquivo); isolado, o assert compara `undefined` com
  `undefined` e passa sem provar nada.
- `:335` sessão — exercita o `cancelarTudo` manual, não o ramo de
  escopo velho no responder (`revisao-shim.mjs:273`), que é o caminho
  de produção da troca de sessão sem invólucro (B14).
- `:368` tentativa descartada — prova só o descarte, com `sleep(20)`
  fixo (`:379`) e leitura de `cargaAberta` que vira `TypeError` opaco se
  o propor lançar. O caso positivo (tentativa que é fala do aluno e
  fica) não é exercitado por nenhum teste da fatia.
- `:382` unidade — clamp só no teto; sem largura inválida → 560, sem
  mínimo 240, sem source >8000 pelo executor, sem o mapa de tema `dark`.
- Cobertura zero: `impressao-shim.mjs` inteiro (o teste nem o importa),
  `medirDocumento` real, a impressora lançando na figura, aprovar depois
  do detach de timeout (a outra metade da semântica do Nº 9), status
  `edited`/`busy` vindos do renderer, responder inválido, salvar que
  lança. E o teste Rust de prazo (`mesa.rs:357`) asserta as constantes
  contra elas mesmas.

## Q5 — o que o rascunho afirma sem prova no artefato

- **"Fecha três DECISÃOs… como a 1.5.3 desenha" (§0, linhas 3 e 11)**
  contra o próprio §6: `PENDENTE-PORTE` e `PENDENTE-LISTA`. No diff não
  há nenhuma foto nem log do porte; os testes usam impressora e medidor
  falsos para os dois caminhos de PNG. A paridade visual do Nº 6 e do
  Nº 8 está afirmada, não provada — e B1/B2 preveem que a prova, quando
  rodar, mostre divergência.
- **Contagens 199/84 (§4, linhas 193–205)** — as saídas coladas no
  markdown são a única evidência; nenhum log de execução acompanha o
  diff. Afirmado, não verificável pelo artefato (e esta revisão não roda
  build por desenho).
- **"wry 0.58.2/Tauri não expõe captura (conferido no código do
  registro)" (§2, linha 36)** — nenhum arquivo ou citação no repo
  sustenta a conferência.
- **"só funciona no vite — medido" (§3, linha 113)** — o código mostra os
  imports relativos de `markdown.mjs`, mas a falha "medida" não tem log
  nem erro citado no diff.
- **"diálogo montado com DOM/CSS fiéis" (§5, linha 160)** — a foto prova
  a abertura e o preenchimento da questão no harness; não prova Salvar,
  foco nem a linha da referência, que o próprio §5 admite omitir
  (`capturar-153-b11f11.mjs:123` monta o fill sem `openRef` e as
  respostas capturadas nunca são assertidas). A frase §5 "DOM e CSS
  fiéis de `index.html` + `style.css`" também extrapola: o harness liga
  só quatro folhas, não a árvore da janela.
- **"Falha lança erro nomeado, nunca cai para captura da janela" (§2)**
  — provado por teste só para a prévia com impressora falsa que lança;
  na figura, quem lança é o caminho feliz de um plot com erro (B1), sem
  teste nenhum.
- **"sem isso o 504 substituiria o pending" (§3, linha 144)** —
  plausível e coerente com as constantes, mas sem teste de integração
  HTTP; o teste Rust só compara constantes (Q4).
- O que está provado: o renderer intocado (§3, Q2 acima), as fotos
  1.5.3 da figura em claro/escuro contra o log citado (560×324, curva
  e título conferidos pixel a pixel) e a abertura do diálogo no harness
  (questão preenchida, "Descartar" no lugar de "Cancelar", Salvar).

## Q6 — gates de segurança: resumo

Nenhum caminho novo aceita entrada sem a trava que o fiel faz (O2):
origem/token na ponte, validação integral da figura, tetos da prévia na
normalização do cartão, sanitizador do chat na figura, scripts fora do
clone e impressora em iframe `sandbox="allow-scripts"`. As duas
diferenças de fronteira são as já registradas: o medidor sem `sandbox`
(O1, pré-existente, estendido à figura sem JS do modelo) e o responder
da revisão sem `allowSender` (O1, mitigado pelo id opaco). A trava que
o fiel tem e o porte não tem é de cancelamento (B10), não de entrada.

---

Contagem final: **17 B** (B1–B4 figura, B5–B9 prévia, B10–B17 revisão —
entre eles B15, que é da prova e não da produção), **5 C** (C1–C5) e
**7 O** (O1–O7). Q2 e Q3 conferem; Q1 não confere integralmente nos
três caminhos; Q4 está detalhado acima; Q5 lista sete afirmações sem
prova no artefato (a primeira é a do veredito §0); Q6 sem caminho novo
sem trava, com as duas ressalvas de fronteira em O1.


