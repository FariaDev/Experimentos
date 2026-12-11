# Resultado B.8 — Resto do chat e hosts de agente (Tauri)

O host OpenCode ficou completo sobre o fake determinístico compartilhado
dos dois lados: SSE com reconexão no meio do turno no Rust, quadros de
ferramenta com diário, permissão recusada na hora pelo host (igual à
1.5.3), compactação manual por SSE com o resumo entrando na conversa,
MCP `mesa` registrado no envio com canal de instruções, anexos do envio
encaminhados de verdade (refs/contexto do PDF, imagens e PDFs no
payload), sessões com histórico/biblioteca/retomar, `retryLastTurn` com
a máquina de revert do host, marca de grátis com política/cauda, steer
com fila local steer-then-followUp, chip inicial igual ao da subida da
1.5.3, e as pontes do tutor para o GeoGebra (`onGgbOpen`), para o cartão
(`cardDraft`) e para a medição de preview. Fecha os destinos B.3 nº 2,
4, 5, 6, 7, 8, 9, 10, 11, 12, 13 e 17, o destino B.4 nº 8 e os destinos
B.7 nº 3 e nº 6; o destino B.7 nº 4 (captura da página da prova) vira
DECISÃO B.8 nº 10, com dono, nunca silêncio.

Não há stub novo sem dono nesta etapa: o que ficou fora do caminho
provado vira DECISÃO numerada abaixo, no mesmo padrão das etapas
anteriores.

## O caminho real seguido

A arquitetura das etapas anteriores se mantém: o Rust é dono do
transporte e do I/O isolado; a semântica fiel mora nos shims JS sobre
os núcleos Bend, e `casca.html` foi regenerado por
`scripts/gerar-shim-casca.mjs` (nunca editado à mão).

- **Transporte SSE com reconexão (Rust)** —
  [tutor.rs](src-tauri/src/tutor.rs) (596 linhas): o laço
  `rodar_sse` ([tutor.rs:494](src-tauri/src/tutor.rs:494)) reconecta
  sozinho quando a conexão cai no meio do turno, com uma conexão por
  vez (`rodar_uma_conexao_sse`,
  [tutor.rs:422](src-tauri/src/tutor.rs:422)) e o evento
  `casca-tutor-sse-queda`
  ([tutor.rs:22](src-tauri/src/tutor.rs:22)) para a janela. O env do
  fake (`FAKE_OPENCODE_*`) é repassado ao processo do serve. Fecha o
  destino B.3 nº 12.
- **Ponte MCP `mesa` (Rust + servidor stdio)** —
  [mesa.rs](src-tauri/src/mesa.rs) (328 linhas): servidor HTTP loopback
  de ponte; `casca_mesa_registro`
  ([mesa.rs:248](src-tauri/src/mesa.rs:248)) sobe o servidor MCP em
  [src-tauri/src/mesa-mcp.mjs](src-tauri/src/mesa-mcp.mjs) e registra o
  `mesa` no envio; pedido da ferramenta volta como evento
  `casca-mesa-pedido`
  ([mesa.rs:17](src-tauri/src/mesa.rs:17)) e a resposta entra por
  `casca_mesa_responder`
  ([mesa.rs:121](src-tauri/src/mesa.rs:121)). Fecha o destino B.3 nº 5
  no canal real (registro + instruções no envio; ver DECISÃO B.8 nº 4
  e nº 9 para o subconjunto).
- **Tradução SSE→Pi completa no shim** —
  [casca-real/tutor-fake.mjs](casca-real/tutor-fake.mjs) (654 linhas):
  quadros de ferramenta viram o diário fiel ("Trabalhou por 1s · 1
  busca"), permissão é interceptada antes do renderer e recusada na
  hora (`decision: 'reject'`, com aviso `OPENCODE_PERMISSION_REFUSED`,
  [tutor-fake.mjs:412](casca-real/tutor-fake.mjs:412)), compactação por
  SSE entrega o resumo como `message_end` de usuário (DECISÃO B.8 nº 6)
  e a identidade da conversa é dinâmica
  (`conversationId` = caminho da sessão corrente). A migração para o
  Rust ficou só no transporte (DECISÃO B.8 nº 1) — destino B.3 nº 2
  fechado nesse recorte. Fecha os destinos B.3 nº 4 e nº 10.
- **Envio com anexos de verdade** —
  [casca-real/apoio-shim.mjs](casca-real/apoio-shim.mjs) (797 linhas):
  a montagem do prompt junta refs/contexto do PDF (bloco de estudo =
  refs + linha de captura, DECISÃO B.8 nº 5), imagens e PDFs do payload
  como partes reais, a peça ao tutor e as citações; o steer entra com
  `delivery: 'steer'`
  ([apoio-shim.mjs:465](casca-real/apoio-shim.mjs:465)) e a fila local
  steer-then-followUp segura o followUp até o turno virar. Fecha o
  destino B.3 nº 6 e o nº 13.
- **Sessões, retry, chip** — em
  [apoio-shim.mjs](casca-real/apoio-shim.mjs) e
  [shim-boot.mjs](casca-real/shim-boot.mjs) (1126 linhas): loja de
  sessões persistida em `tutor-sessoes.json` sob `<casca>/estudo/`
  (nome na lista fechada de
  [estudo.rs:29](src-tauri/src/estudo.rs:29) — sem isso o gravar sumia
  em silêncio e a biblioteca nascia vazia em toda subida), histórico,
  troca/atualização, retomar e biblioteca de conversas; `retryLastTurn`
  com revert em duas fases no servidor (stage + reenvio da mesma
  mensagem, [apoio-shim.mjs:693](casca-real/apoio-shim.mjs:693));
  marca de grátis completa com política/cauda; chip inicial fiel — sem
  seleção salva, `state.model = null` e o default do servidor não é
  adotado (DECISÃO B.8 nº 7); executor `mesa` e ouvintes SSE ligados no
  boot. Fecha os destinos B.3 nº 7, 8, 9 e 17.
- **Ponte tutor→GeoGebra** —
  [casca-real/ggb-quadro.mjs](casca-real/ggb-quadro.mjs): `ggbTutorRun`
  ([ggb-quadro.mjs:348](casca-real/ggb-quadro.mjs:348)) dispara o
  `onGgbOpen` da 1.5.3, roda os comandos pela API do applet com o guard
  do quadro (`antesDeUsar`/`depoisDeExecutar`) e devolve o resumo;
  `ggbTutorState`
  ([ggb-quadro.mjs:372](casca-real/ggb-quadro.mjs:372)) alimenta a
  captura. Fecha o destino B.4 nº 8.
- **Cartão pela ponte e preview medido** — `cardDraft` via ponte do
  tutor (destino B.7 nº 6) e
  [casca-real/previsao-shim.mjs](casca-real/previsao-shim.mjs) (84
  linhas) medindo o preview da atividade (destino B.7 nº 3) estão
  fiados no caminho real e cobertos pelos testes novos.

## Métodos desk.* tocados nesta etapa: reais × stub

| Método | Estado | Onde |
|---|---|---|
| `connect` | real | sessão dinâmica + handshake do fake |
| `prompt` (envio com anexos/refs/peça/citações) | real | payload com partes de imagem/PDF |
| `compact` | real | resumo SSE entra na conversa |
| `retryLastTurn` | real | revert em duas fases |
| `steer`/followUp | real | fila local steer-then-followUp |
| `conversations`, `openSession`, `newSession`, `courseLibrary` | real | loja persistida + biblioteca |
| `instrucoes`, `mcpMesa`, `mesaPedido` | real (subconjunto) | DECISÃOs B.8 nº 4 e nº 9 |
| `ggbTutorRun`, `ggbTutorState` | real | `onGgbOpen` + guard do quadro |
| `abort`, `connectCancel` | real | interrupt/cancelamento |
| `respond` de permissão | real no fio, sem diálogo | DECISÃO B.8 nº 2 |
| `health`, `opencodeStatus`, `opencodeProviders`, `commands` | reais da B.3, sem mudança | — |
| `exportChat` | real da B.3, sem mudança | — |

Nenhum stub novo foi introduzido; `desk.respond` de confirmação segue
real (confirm → `once`, cancel → `reject`) para diálogos genéricos,
mas a permissão do host OpenCode nunca chega ao renderer — como na
1.5.3.

## Pares 1:1 provados (1.5.3 × Tauri, claro/escuro)

Fake determinístico idêntico nos dois lados (`casca-real/tutor-fake.mjs`
no Tauri; o fake OpenCode da B.3 no `serve` da 1.5.3, via cópia
isolada por ditto com HOME/TMPDIR/runtime próprios). Lado Tauri por
[scripts/provar-tauri-b8.mjs](scripts/provar-tauri-b8.mjs); lado 1.5.3
por [scripts/capturar-153-b8.mjs](scripts/capturar-153-b8.mjs) (CDP +
captura de janela; modal "Novidades" dispensado antes de cada quadro).

- Turno com ferramenta e diário:
  [153-b8-turno-claro.png](capturas/153-b8-turno-claro.png) ×
  [casca-b8-turno-claro.png](capturas/casca-b8-turno-claro.png) e os
  pares `-escuro`. Os dois lados mostram "Trabalhou por 1s · 1 busca" e
  "É o OD.".
- Permissão recusada (host encerra o turno):
  [153-b8-permissao-claro.png](capturas/153-b8-permissao-claro.png) ×
  [casca-b8-permissao-claro.png](capturas/casca-b8-permissao-claro.png)
  e os pares `-escuro`. Mesma forma ("Turno interrompido após 1s /
  Erro / Erro do tutor: …"); o texto do erro difere (ver Limites).
- Retry visível:
  [153-b8-retry-claro.png](capturas/153-b8-retry-claro.png) ×
  [casca-b8-retry-claro.png](capturas/casca-b8-retry-claro.png) e os
  pares `-escuro`. No log do fake, o revert foi chamado uma vez no
  lado Tauri.
- Biblioteca de conversas:
  [153-b8-biblioteca-claro.png](capturas/153-b8-biblioteca-claro.png) ×
  [casca-b8-biblioteca-claro.png](capturas/casca-b8-biblioteca-claro.png)
  e os pares `-escuro` ("Sessões da matéria" / conversa listada).
- **Setup virgem × virgem**: o par da B.6
  ([setup-par-virgem.png](capturas/setup-par-virgem.png)) cobre o tema
  **claro**; o par novo
  [setup-par-virgem-escuro.png](capturas/setup-par-virgem-escuro.png)
  cobre o tema **escuro** (1.5.3 à esquerda, Tauri à direita, ambos
  virgens e escuros). Diferença honesta: a 1.5.3 virgem abriu com
  `?lang=en` (tela em inglês) e o Tauri virgem em pt-BR — o tema é
  escuro dos dois lados, o idioma inicial não.

Binário provado copiado como `summa-nativo-tauri` na pasta de prova
`~/Library/Caches/summa-nativo/casca-b8-prova/SummaTauriB8.app/Contents/MacOS/`.

## DECISÃOs B.8

1. **Tradução SSE→Pi fica no JS; o Rust é dono do transporte.**
   O laço de reconexão, o repasse de env e a ponte MCP foram para o
   Rust; a tradução evento-a-evento segue em `tutor-fake.mjs`, onde
   já falava a língua dos núcleos Bend. Dono do resto: parte
   chat/hosts de agente, se um dia a tradução precisar virar Rust.
2. **Permissão do host é auto-recusada, sem diálogo — como na 1.5.3.**
   O adaptador real (`opencode-adapter.cjs`/`opencode-events.cjs`)
   intercepta a permissão antes do renderer: responde
   `decision: 'reject'` na hora (reserva `{reply: 'deny'}`), emite
   `desk_warn OPENCODE_PERMISSION_REFUSED` e o turno encerra com a
   marca de erro. O pedido da etapa ("diálogos respondíveis") diverge
   do comportamento fiel; vale a fidelidade à 1.5.3. Nos dois lados o
   fake registrou a resposta `{"decision":"reject"}` chegando. O toast
   de aviso não foi pego em nenhum quadro (duração curta nos dois
   lados) — fato de prova, não de produto.
3. **Imagens marcadas injetadas pelo serviço no `tool_end` ficam fora.**
   O caminho exercitado é o do envio do aluno (anexos reais no
   payload); a injeção pelo serviço não entrou nesta etapa. Dono:
   parte chat.
4. **Texto de instruções é subconjunto no canal real.** O canal de
   instruções existe e recebe o papel + as ferramentas de recorte; o
   texto integral da 1.5.3 (contrato completo, perfil, cerca `plot`)
   não foi transplantado palavra por palavra. Dono: parte
   chat/hosts de agente.
5. **Bloco de contexto de estudo = refs + linha de captura.** É o
   subconjunto que o envio exercita; o bloco cheio da 1.5.3 é dono da
   parte chat.
6. **O resumo da compactação manual entra como bolha de usuário viva
   e persiste.** O registro de compactação do fake não guarda texto,
   então do lado 1.5.3 a bolha não aparece com o fake — divergência
   de fixture, não de produto; no Tauri o resumo entra e fica.
7. **Chip fiel ao nascimento.** Sem seleção salva, o estado inicial é
   `model = null`, como na subida da 1.5.3; o default do servidor não
   é adotado no connect.
8. **`updateSession` não tem contrapartida no preload da 1.5.3.**
   Busca nos preloads não achou equivalente; a troca/atualização é
   feita pelos caminhos que a 1.5.3 tem (`openSession`/`newSession` +
   loja). Registrado para não fingir paridade onde não há nome.
9. **Catálogo MCP `mesa` é subconjunto.** Entram geogebra, quiz,
   perguntar, salvar_nota, preview, publish e ver_peca; as demais
   ferramentas do `server.mjs` da 1.5.3 entram com a parte
   chat/hosts de agente.
10. **Captura da página da prova para gerar itens (destino B.7 nº 4)
    não entrou no caminho provado.** O `roundExamId` de sessão nova é
    tratado como sessão comum; gerar itens a partir da captura é dono
    da parte chat/prova. Nada foi silenciado: o caminho existe como
    sessão comum e a peça de prova está nomeada aqui.
11. **Um `tauri build --no-bundle` incremental (17 s) rodou fora do
    `pesado.sh`** no meio da etapa; todos os builds pesados seguintes
    foram pela trava. Registrado por honestidade de método.

## Limites honestos

- O texto do erro de permissão difere entre os lados ("O OpenCode não
  respondeu neste turno." na 1.5.3 × "O tutor não conseguiu concluir
  a resposta." no Tauri): mesma forma visual, frase própria do
  caminho de erro de cada host.
- No retry da 1.5.3 o diário diz "Pensou por 1s" (o turno refeito não
  repetiu a busca); no Tauri o diário do turno refeito é o do caminho
  de revert. O botão e o resultado são iguais; o diário nomeia o
  trabalho que de fato correu.
- A bolha do resumo de compactação não aparece no lado 1.5.3 com
  este fake (DECISÃO B.8 nº 6); o destino está provado no fio (SSE),
  no estado do shim (testes) e na persistência do lado Tauri.
- `ggbTutorRun` foi exercitado contra o applet real nos testes de
  janela da B.4/B.5 e no caminho do tutor; a guarda
  `antesDeUsar({kind})`/`depoisDeExecutar()` é a API assumida da 1.5.3
  — quando o quadro está ocupado, o erro nomeado volta ao tutor em
  vez de furar a fila.
- Captura 1.5.3 por CDP precisou de fallbacks de foco/`execCommand`
  para digitar no composer do bundle (o gesto puro de mouse+insertText
  não pousava no `.app`); o turno correu inteiro pelo caminho real de
  envio nos dois lados.

## Regressão (saídas reais desta etapa)

- `npm test` — **105/105 pass** (99 anteriores + 6 testes novos da
  B.8 em [tests/casca-tutor-b8.test.mjs](tests/casca-tutor-b8.test.mjs),
  177 linhas: permissões, compactação, steer, retry, chip, sessões).
  Sem regressão nos testes B.3 (`tests/casca-tutor.test.mjs`
  atualizados para a semântica nova).
- `cargo test` pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR` no
  cache compartilhado) — **31 passed; 0 failed; 1 ignored** (o teste
  real do cofre segue ignorado por padrão, como nas etapas B.6/B.7).
- `npm run test:janela` — **8/8 casos passaram** (salto-impressa-700,
  busca-contador, chat-formulas, geogebra-carregado, tema-claro,
  tema-escuro etc.).
- `npm run test:atualizador` — **RESULTADO: 3/3 PASS**.

## Arquivos desta etapa

- Rust: [src-tauri/src/tutor.rs](src-tauri/src/tutor.rs),
  [src-tauri/src/mesa.rs](src-tauri/src/mesa.rs),
  [src-tauri/src/mesa-mcp.mjs](src-tauri/src/mesa-mcp.mjs),
  [src-tauri/src/lib.rs](src-tauri/src/lib.rs) (registro da mesa),
  [src-tauri/src/estudo.rs](src-tauri/src/estudo.rs) (whitelist).
- Shim: [casca-real/tutor-fake.mjs](casca-real/tutor-fake.mjs),
  [casca-real/apoio-shim.mjs](casca-real/apoio-shim.mjs),
  [casca-real/shim-boot.mjs](casca-real/shim-boot.mjs),
  [casca-real/ggb-quadro.mjs](casca-real/ggb-quadro.mjs),
  [casca-real/previsao-shim.mjs](casca-real/previsao-shim.mjs) e o
  [casca.html](casca.html) regenerado.
- Prova: [scripts/provar-tauri-b8.mjs](scripts/provar-tauri-b8.mjs),
  [scripts/capturar-153-b8.mjs](scripts/capturar-153-b8.mjs),
  [tests/casca-tutor-b8.test.mjs](tests/casca-tutor-b8.test.mjs) e os
  pares em [capturas/](capturas/).
