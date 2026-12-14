# Varredura estrutural G3 — tutor/chat lateral (14/12)

Grupo tutor da varredura de paridade: recaptura com estado travado do
par `tutor-claro`/`tutor-escuro` (chat lateral aberto, mesma conversa
liquidada dos dois lados) e despejo estrutural dos dois lados. Só
capturar, comparar e propor — nenhuma correção de produto entra nesta
fatia; as correções propostas ficam listadas ao fim.

## Inventário (código da fiel 1.5.3, `f1-ref153-base/ref153/src`)

Area do tutor e do chat lateral no renderer fiel:

- `tutor/tutor-header.mjs` (454 linhas) — cabeçalho da coluna do tutor:
  título da sessão (abre a lista), botão do chat lateral
  (`#sidechat-toggle`, via `sidechatOpen`/`toggleSidechat` de
  `support.mjs`), sessão nova, menu de opções, indicador de modelo e
  esforço no composer.
- `tutor/session-switcher.mjs` (127) — busca/teclado da lista de
  sessões (`#conv-search`/`#conv-list`); as linhas são de
  `course-conversations.mjs`.
- `tutor/tutor-state.mjs` (137) — estados da coluna principal:
  desligado (com ou sem "onde parei"), ligando e sem resposta; DOM
  vivo em `#tutor-state`, decidido pelo núcleo `tutorstate.core.js`
  sobre `S.link`.
- `tutor/tutor-health.mjs` (46) — sondagem de saúde do motor a cada
  15 s; duas falhas seguidas destravam a UI ocupada.
- `tutor/tutor-notebooks.mjs` (228), `tutor/tutor-reason-text.mjs`
  (31) — cadernos referenciados nas respostas e o texto do motivo.
- `tutor/tutor-chat.css` (499), `tutor/tutor-work.css` (13) — estilos
  do chat do tutor e da área de trabalho.
- `sidechat/sidechat.mjs` (782) — o painel: conversa independente da
  principal, escopada à sessão principal; cabeçalho com
  `#sidechat-title`, selo `#sidechat-engine` (rótulo do motor,
  `OpenCode` para opencode, linha 645), `#sidechat-pin`, botões
  novo/menu/fechar/soltar, `#sidechat-messages`, caixa
  `#sidechat-prompt` e envio `#sidechat-send`. Estado e DOM isolados:
  nada usa `#messages`/`#prompt` da conversa principal.
- `sidechat/sidechat-loader.mjs` (72) — o painel inteiro só importa
  na primeira abertura da área de apoio (lazy); fachada
  `createSidechatLoader` com `mount`/`openSaved`/`element`.
- `sidechat/sidechat-context.mjs` (80) — popover de contexto
  ("Vai com a mensagem": sessão principal, PDFs abertos com página,
  exercício ativo) e o refresco do digest.
- `sidechat/sidechat-message-view.mjs` (229) — bolhas e cartões das
  mensagens do lateral, cópia para a principal.
- `sidechat/sidechat-requests.mjs` (82) — pedidos ao backend
  (`window.desk.sidechat*`) e a fila do painel.
- `sidechat/sidechat-draft.mjs` (148) — rascunho e entrega do turno
  lateral, inclusive a entrega do contexto copiado na abertura.
- `sidechat/sidechat-attach.mjs` (327) — anexos do lateral.
- `sidechat/sidechat-cards.mjs` (70), `sidechat/sidechat-scroll.mjs`
  (100), `sidechat/sidechat-turn-mark.mjs` (46),
  `sidechat/sidechat-free-limit.mjs` (162) — cartões, rolagem,
  marcas de virada e o limite do lateral na Livre.
- `sidechat/sidechat-detach.mjs` (238) — soltar o painel numa janela
  filha e recolhê-lo.
- `support.mjs` (495) — área de apoio: o segundo leitor (Formulário)
  e o chat lateral ocupam o mesmo lugar; `sidechatOpen()`/
  `toggleSidechat()` (linhas 439/448) ligam o cabeçalho do tutor ao
  painel; o estado por matéria mora em `localStorage`
  (`mesa.support`), fora do `desk.json`.
- Fora do renderer: `agents/conversations.cjs` (descritores nativos
  de sessão das conversas) e a loja do lateral no host
  (`estudo/sidechats.json` dos dois lados: descritores com mensagens,
  contexto copiado e entrega).

## Método

- Bases isoladas sob `varredura-g3-tutor-base/` em
  `/Volumes/Hd 1tb/summa-slices/` (HOME redirecionado dos dois lados),
  sempre por `criarBaseIsolada` dos scripts; matéria sintética
  `Cálculo ILucas` conferida antes de cada captura
  (`exigirMateriaSintetica`/`conferirSementeSintetica`).
- Fiel: `scripts/capturar-153-b11f5.mjs lado <tema>` sobre o Electron
  do `ref153` (link na base isolada), runtime próprio, mesmo fake
  OpenCode de `tauri/testes-fakes/fake-opencode.mjs` via
  `LEARNING_DESK_OPENCODE`. Locale travado no spawn
  (`LANG`/`LC_ALL=pt_BR.UTF-8` + `--lang=pt-BR`, como no b6) — sob
  `LANG=C` o navigator saía `en-US` e o despejo é recusado.
- Porte: `scripts/provar-tauri-b11f5.mjs lado <tema>` sobre o bundle
  copiado para a base isolada, `SUMMA_NATIVO_TUTOR_FAKE=1` com o
  mesmo fake, a sonda `lado` clicando os botões reais.
- Estado travado nos dois lados: mesma matéria (`curso-b1`/
  `Cálculo ILucas`), mesmo modo do tutor (opencode sobre o fake),
  mesmo título do exercício (`Lista de teste — limites`), mesmo
  layout (`chatWidth` 390, `pdfSplit` 0.5) e mesma janela
  (1190×763: `bounds` na semente da fiel, `janela-limites.json` +
  `estado.bounds` na do porte). A mesma pergunta
  (`o que é limite?`) liquidada nos dois lados, com a mesma resposta
  do fake; a foto só sai depois da liquidação confirmada nos dois
  scripts.
- Estrutural: a mesma fonte `despejarEstrutura()` (marcadores no
  shim) roda na fiel via CDP (`ESTRUTURA_SAIDA`, análogo ao b6,
  depois do turno liquidado e antes da foto; locale ≠ `pt-*` recusa
  com erro) e no porte pela sonda `SUMMA_NATIVO_LADO_PROVA=estrutura`
  relançada sobre o runtime já liquidado. Comparação por
  `scripts/estrutural-comparar.mjs` com recorte de escopo à subárvore
  do painel lateral
  (`body>main…>section:nth-of-type(2)`, o painel `[401,44,399,687]`
  da fiel): o fundo (leitor à esquerda e conversa principal à
  direita) diverge por mecânica de semente entre os harnesses — o
  porte abre o livro do virgem B.7 e a fiel nasce sem material — e
  fica fora do escopo declarado, como no par de configurações; as
  diferenças visíveis do fundo entram na lista lida das fotos.
- Galeria: fotos brutas de janela reduzidas a 1400 px (`sips -Z
  1400`) nos dois lados, `diff` por mapa de calor do
  `comparar-capturas.mjs` sobre o par reduzido. Nenhum veredito sai
  de percentual de pixel: o veredito é a lista de diferenças
  visíveis lida das fotos mais o relatório estrutural do painel.
- Pares extras declarados: conversa principal e aviso de passividade
  pelo cenário `passividade` dos mesmos scripts; tutor desligado
  quando alcançável por semente/env sem tocar produto.

## Despejos e diffs estruturais

Despejos crus em `varredura-g3-tutor-base/saida/` (fora do repo):
fiel 199 linhas nos dois temas, porte 223 (o fundo com PDF tem mais
elementos), locale `pt-BR` dos dois lados. Relatório do comparador
com recorte ao painel publicado na galeria
(`tutor-claro-estrutural.txt`, `tutor-escuro-estrutural.txt`):
**55 falhas e 0 avisos nos dois temas, nas mesmas categorias**:

- **Sem `TEXTO`** no painel: todos os textos iguais, inclusive a
  pergunta, a resposta do fake e o selo `OpenCode`. Atributos iguais,
  exceto o `value` do textarea do composer (artefato do relaunch,
  abaixo).
- **Raiz do painel igual**: `[401, 44, 399, 687]` dos dois lados —
  posição e largura travadas (no par antigo o painel nascia em
  34%×47% da largura porque janela e layout divergiam).
- **`CAIXA` (42 das 55)**: selo `OpenCode` 66×17 na fiel × 68×17 no
  porte (+2 px de largura); bolha do usuário 8 px mais alta na fiel
  (72×64 de altura do `<article>`, texto 4 px abaixo — a linha de
  ações acompanha); resposta 8–14 px acima no porte por deriva
  acumulada; composer 4–6 px acima no porte; textarea 76 px na fiel
  × 86 px no porte (o porte despeja com o rascunho restaurado, ver
  limites — a foto da fase 1 tem os dois vazios).
- **`ESTILO` do placeholder (1 das 55, nos dois temas)**: a regra
  fiel `textarea::placeholder{color:var(--faint)}`
  (`composer/composer.css:179`) mede rgb(100,100,100) no claro e
  rgb(168,168,168) no escuro; no porte o override do shim
  (`shim-placeholder-padrao`, rgb(117,117,117) nos dois temas) vence
  a regra fiel de mesma especificidade. É a única diferença de estilo
  que também está na foto.
- **`ESTILO` do botão enviar (10 das 55)**: no despejo relançado o
  botão do porte está no estado aceso (texto/draft restaurado) e o da
  fiel apagado (vazio); nas fotos das duas fases os dois estão
  apagados sobre a caixa vazia. Artefato do relaunch, não do produto
  — declarado aqui para ninguém ler como veredito.
- **`SOBRA-NO-PORTE` (1 das 55)**: o rodapé do painel do porte mostra
  `leitura-teste.pdf p. 1` (referência aberta na mesa); na fiel, sem
  material aberto, o rodapé não tem esse pedaço. Diferença de fundo
  por semente que vaza para dentro do escopo.

## Diferenças visíveis (leitura das fotos)

Painel lateral (o escopo do par), nos dois temas:

- Posição e largura iguais (painel começa em x=401, 399 px, nos dois
  lados); o chip `OpenCode` está presente nos dois lados, ao lado de
  `Chat lateral` — no par antigo ele não aparecia no porte.
- Bolhas: mesma pergunta à direita e mesma resposta em duas linhas;
  no porte a bolha do usuário é visivelmente um pouco mais baixa e a
  linha de ações dela sobe alguns pixels; a resposta começa alguns
  pixels acima. Sem diferença de texto.
- Composer: placeholder `Pergunte no lateral...` mais claro no porte
  no tema claro e mais escuro no escuro (é o `ESTILO` acima); a
  moldura de foco do composer é forte na fiel (caixa focada no clique
  de envio do harness) e fina no porte — estado de foco do harness,
  não do tema.
- Rodapé do painel: `leitura-teste.pdf p. 1` à esquerda no porte,
  ausente na fiel; `Só aqui`/`Atualizar contexto` à direita nos dois.

Fundo (fora do escopo estrutural, a mesma lista nos dois temas):

- Esquerda: fiel em `Enunciado`/`Nenhum material` com a caixa
  tracejada `Solte um PDF aqui` e os botões `Abrir`/`Pasta`/`Pedir ao
  tutor`; porte com `leitura-teste.pdf` aberto (1/3) e a barra de
  título `Summa — Cálculo ILucas — p. 1` contra `Summa — Cálculo
  ILucas`.
- Cabeçalho: porte com selo `2` no Caderno e `Plano · agora: Fazer o
  exercício 1.2 (f(3))`; fiel sem selo e `Plano` simples.
- Conversa principal: título `Sessão de 14/12, 04:27` na fiel ×
  `Conversa 1` no porte; o composer principal do porte ganha a linha
  `Vai junto leitura-teste.pdf p. 1 · List… Editar` e perde o ícone
  de caderno que a fiel mostra ao lado de `Conferir`.
- Cromo nativo: barra de título escura na fiel-claro (item já aberto
  no índice, `[~]` dono thread).

## Vereditos propostos

- **tutor (lateral) claro — estrutural travado (painel)**: painel na
  mesma posição/largura, textos iguais, chip presente; restam as
  caixas verticais das bolhas, o placeholder do shim e a referência
  do rodapé → `[~]` dono thread. Fundo fora do escopo (lista acima).
  Relatórios: `tutor-claro-estrutural.txt`.
- **tutor (lateral) escuro — estrutural travado (painel)**: idem, com
  o placeholder medido em rgb(168)×rgb(117). Relatório:
  `tutor-escuro-estrutural.txt`.

## Pares extras

- **Aviso de passividade**: alcançado na fiel (12 envios curtos;
  `aviso de passividade: apareceu`, despejo de 319 linhas em
  `pt-BR`) e **não alcançado no porte** com a sonda atual (cinco
  envios; `aviso de passividade NÃO apareceu` após 180 s — a troca
  de sessão do connect reparte a sequência e o aviso nunca sai; a
  foto do porte mostra o popover de contexto aberto, com a questão
  ativa, mas sem o aviso). Sem par publicado; fica o limite medido.
- **Tutor desligado** (`O tutor está desligado.`/`Chamar o tutor`):
  não incluído — os scripts atuais forçam o fake dos dois lados e
  não há cenário `desligado` sem escrever um caminho novo de
  harness; declarar aqui em vez de inventar produto.
- **Conversa principal**: as fotos do par lateral já a mostram vazia
  e liquidada dos dois lados (coluna direita, `Pergunte aqui.`); sem
  par próprio nesta fatia.

## Correções propostas (não implementadas)

1. **Placeholder do shim sombreando a regra fiel** (`[~]` dono
   thread): `textarea::placeholder{color:var(--faint)}` da fiel mede
   100/168 por tema; o override `shim-placeholder-padrao` fixa 117
   nos dois. Escopar o override aos campos sem regra própria (foi
   medido para o campo de busca do leitor) ou retirá-lo onde a regra
   fiel existe.
2. **Métricas verticais das bolhas** (`[~]` dono thread): bolha do
   usuário 8 px mais alta na fiel e selo `OpenCode` 2 px mais largo
   — confirmar se é métrica de fonte WebKit×Chromium (caixa do pai
   igual) ou padding/linha de ação do CSS do painel, em fatia própria
   com crop.
3. **Sonda de passividade do porte**: repetir envios até a sequência
   liquidar na sessão final (como a sonda do lateral passou a fazer),
   senão o aviso não sai com a sessão trocada no meio.
4. **Fundo do par** (fora do escopo, para a recaptura completa):
   alinhar PDF aberto/nenhum-material, plano de estudos/selo do
   Caderno e título da sessão (`Sessão de …` × `Conversa 1`) nas
   sementes — hoje são mecânica de semente B.7 contra semente mínima
   da fiel, não veredito do tutor.

## Edições de harness nesta fatia

- `scripts/capturar-153-b11f5.mjs` (fiel): despejo `ESTRUTURA_SAIDA`
  por CDP análogo ao b6 (recusa locale ≠ pt), locale travado no spawn
  (`LANG`/`LC_ALL` + `--lang=pt-BR`), semente com `chatWidth`/
  `pdfSplit` do virgem, `bounds` 1190×763 e `releaseNotesSeen` (o
  diálogo de Novidades abria sobre a foto na primeira tentativa).
- `scripts/provar-tauri-b11f5.mjs` (porte): repasse de
  `SUMMA_NATIVO_LADO_PROVA` do chamador (análogo ao b6) com a fase de
  despejo relançando sobre o runtime liquidado
  (`SUMMA_B11F5_RUNTIME_ORIGEM`, reuso no lugar com log truncado),
  espera do fim do despejo no `desk.log`, `-AppleLanguages (pt-BR)`
  só na fase do despejo, semente com caminhos do virgem reescritos
  para o runtime isolado, janela travada em 1190×763
  (`janela-limites.json` + `estado.bounds`) e loja
  `tutor-sessoes.json` pré-semeada com a sessão final estável; a
  liquidação só vale com o turno liquidado logado pela sonda (a loja
  grava antes de o renderer pintar o fim do streaming).
- `casca-real/shim-boot.mjs` + `casca.html` regenerado (sonda do
  lateral, só roda sob `SUMMA_NATIVO_LADO_PROVA`): repetir o clique
  de envio até o turno **ocupar**, re-preenchendo a caixa esvaziada e
  relendo o nó corrente — sair quando a caixa esvaziava absolvia o
  turno perdido na troca de sessão do connect (mensagens=0 medido).
  Exigiu rebuild do bundle pela trava pesada (o shim é embutido).
- `tests/casca-sondas-honestas.test.mjs`: o teste da sonda passa a
  exigir a saída só por ocupação, com re-preenchimento.
- Bases: `varredura-g3-tutor-base/casa` (porte) e `casa-fiel`
  (fiel) sob `/Volumes/Hd 1tb/summa-slices/`, com o virgem sintético
  da B.7 copiado e o `ref153` linkado (leitura); `npm ci` só na
  worktree desta fatia.

## Limites

- O despejo do porte sai de um relançamento sobre o runtime
  liquidado: o painel é retomado com as mesmas mensagens (mesmos
  caminhos e caixas do cabeçalho às bolhas), mas a caixa do composer
  volta com o rascunho `o que é limite?` — daí o `ATTR value`, a
  altura do textarea e o estado aceso do botão enviar só no despejo.
  As fotos são da primeira fase, com a caixa vazia nos dois lados.
- O título da sessão principal (`Sessão de 14/12, 04:27` ×
  `Conversa 1`) é do relógio da semente e do fake do porte; fora do
  escopo do painel, listado nas diferenças visíveis.
- Nenhum dado real foi usado: matérias, PDF e plano são os sintéticos
  das sementes; o tutor é sempre o fake de `testes-fakes/`.
