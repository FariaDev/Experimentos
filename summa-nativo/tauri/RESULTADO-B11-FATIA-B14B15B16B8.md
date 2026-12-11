# B.11 pós-fatia 11 — os 4 parciais nomeados (B16, B14, B15, B8)

Branch `t3/summa-b11-fechar-parciais-fatia11`, base `summa-nativo/fase-1`
(`acaa628`). Só `summa-nativo/` tocado; `casca-real/src/` intacto
(byte-fiel). Commits: `4ecf28d` (B16+B14), `698a99f` (sondas B15/B8),
`051c662` (conserto do ramo blob + capturas) e este documento. Sem push.
Bundle/`test:janela`/`test:atualizador` ficam para o orquestrador no
merge; o bundle foi refeito pela trava só para as sondas GUI desta
fatia. O julgamento dos 4 parciais é do Duet na revisão do merge — o
PARIDADE ganhou nota, não marca `[x]`.

## B16 — loja em memória de turnos do aluno (fechada)

**O fiel.** `desk/src/student-turn.mts:8-9` fixa 5 turnos por sessão e 5
sessões LRU; `rememberStudentTurn` em `:38` guarda a fala (vazia e
`reviewable:false` ficam fora) e `studentTurns` em `:62` lê tocando o
LRU. Quem guarda é o prompt principal fiel:
`desk/tutor-prompt-host.cjs:124-125` captura sessão/curso na entrega e o
`onAccepted` chama
`rememberStudentTurn(studentSession, payload.text, {reviewable: studentCourse !== FREE_ID})`
com a fala crua. Quem lê é o host de revisão sem rede:
`desk/review-proposal-host.cjs:128` tem `turnsOf` padrão
`(scope) => studentTurns(scope.conversationId)`, síncrono — não existe
modo de falha de rede nesse caminho.

**O porte.** `criarLojaTurnosAluno` em `casca-real/revisao-shim.mjs` é o
espelho da loja (mesmos tetos, LRU com leitura tocando, mesmos descartes).
O host (`criarHostRevisao`, dep nova `lojaTurnos`) lê da loja de forma
síncrona e nem chama o `turnosDoAluno` injetado quando a loja existe.
Quem alimenta é o aceite do prompt principal do porte:
`casca-real/apoio-shim.mjs` captura conversa (`descricao.path`) e
revisável na entrega — como o fiel captura sessão/curso — e guarda
`payload.text` cru ao aceitar (steer incluso; resultado de cartão não
passa por este prompt, como no fiel). A fiação mora no `shim-boot.mjs`:
`turnoRevisavel: () => !ehSessaoLivre()` (a aba Livre do porte no lugar
do `FREE_ID`) e a loja única passada ao host. A busca ao serve que
existia (`GET …/message` com log nomeado) saiu do caminho real; o
`turnosDoAluno` segue como reserva dos testes antigos, que continuam
provando o log nomeado sem loja.

**Prova.** Três testes novos em `tests/casca-impressao-b11.test.mjs`:
a loja (5×5, vazio e Livre fora, LRU tocado pela leitura); o host com
loja sob “serve fora” — a busca que lança nunca é chamada e
attempt/difficulty sobrevivem; e o **mesmo fluxo dos dois lados** — a
mesma sequência de falas na loja fiel (`student-turn.mts` da cópia
/`tmp`) e na do porte dá a mesma lista, e a mesma proposta nos dois
hosts dá os mesmos `question/attempt/difficulty`. Esse terceiro teste
pula quando a cópia 1.5.3 não está na máquina
(`SUMMA_153_DESK` ou `/tmp/summa-nativo-ref/desk`); aqui rodou dos dois
lados.

## B14 — curso do escopo: a 1.5.3 é multi-curso (fechada portando o real)

**A prova no fiel.** O escopo de revisão sai do curso vivo:
`desk/src/boot-host.mts:260` —
`captureActivityScope(){return {courseId:live.courseId,…}}` — e o host
de revisão grava com `scope.courseId` (`boot-host.mts:272`). O vivo
troca ao abrir matéria: `desk/course-state-host.cjs:148-151`,
`applyCourse(id)` faz `live.courseId = selected ? id : ''` sobre a lista
de cursos (`live.courses`). Logo a 1.5.3 **não** é curso único: a
constante `curso-b1` do porte era divergência, não desenho fiel.

**O porte.** `cursoAtualB7()` (`shim-boot.mjs`, fonte única do `cursoId`
do escopo e do `cursoAtual` do estudo) agora lê `courseId`/`courseName`
do estado em memória que o renderer salva, com `curso-b1` só de reserva
quando o estado ainda não nomeou curso. Teste: com o estado em
`curso-b14-teste`, aprovar pelo executor grava o item no balde desse
curso no `review.json` e nada no balde antigo.

## B15 — sonda GUI do clique volta ao diff (fechada)

A sonda que clicava o Aprovar real (`#review-dialog`/`#review-ok` da
fatia 11) tinha saído do diff na limpeza; restavam só capturas. Agora:
os ramos `revisao11` e `figura11` moram de novo em `sondarProvaLateral`
(`casca-real/shim-boot.mjs`), no padrão das outras sondas vivas — os
modos já estavam na whitelist do Rust (`janela.rs`, teste em `lib.rs`),
então nenhuma edição em `janela.rs`/`lib.rs` foi preciso. O ramo
`revisao11` propõe pelo host real, espera `#review-dialog` abrir e clica
`#review-form button[value="ok"]` (o botão Aprovar do renderer fiel)
segundos depois, emitindo os marcos `sondaF11 revisao-aberta/revisao-ok`.
O script `scripts/provar-tauri-b11f11.mjs` (já commitado) foi reforçado:
sem a linha `…-ok: true` no `desk.log` ele sai com código 1 — o clique
parar de funcionar reprova a prova, não só perde a foto. Base isolada e
prefixo de saída são trocáveis por env (`SUMMA_B11_PROVA_BASE`,
`SUMMA_B11_PROVA_ROTULO`).

**Corridas reais** (bundle refeito pela trava, base isolada em `/tmp`,
apagada ao fim):

- `revisao11 claro`: `revisao-aberta: true`, depois
  `revisao-ok: true status=approved saved=true`, exit 0.
- `revisao11 escuro`: idem, exit 0.
- Capturas: `capturas/casca-b11-parciais-revisao-{claro,escuro}.png`
  (diálogo aberto) e `…-revisao-aprovada-{tema}.png`.

## B8 — ramo `blob:` com prova visual dos dois lados (fechada, com conserto)

**O caso.** A sonda `figura11` monta de verdade um `<img src="blob:…">`:
canvas sintético xadrez magenta/limão → `toBlob` → `URL.createObjectURL`
na casca, embutido no `html` do spec (com `objective` e
`alternativeMarkdown`, que o `normalizeSpec` fiel
`desk/activity-store.cjs:116` exige), e imprime pela prévia real do
executor (medição + impressora + snapshot foreignObject), conferindo o
magenta no PNG impresso e anexando a prévia à tela para a foto.

**O defeito que a prova achou.** Na primeira corrida o PNG impresso saiu
com a caixa da imagem vazia: `blob não embutido (Load failed)` no log
nomeado `mesaImpressao`. Causa: o ramo lia o blob por `fetch`, e a CSP
da casca é `connect-src 'self'` — a mesma diretiva da 1.5.3 — que barra
o fetch de `blob:` no WKWebView. O `img-src` cobre `blob:`, então o
conserto em `casca-real/impressao-shim.mjs` lê o blob por
`<img>`+canvas na view externa primeiro (com o `data:` resultante no
clone) e mantém o fetch de reserva onde ele passa; falhando os dois,
segue o log nomeado. Não se afrouxou nenhuma diretiva de CSP.

**O par.** Lado 1.5.3 isolada: `scripts/capturar-153-b11-blob.mjs`
(Electron 45.6.1 em `/tmp`, janela viva com o mesmo documento sintético
e `capturePage` — o mecanismo da prévia fiel,
`desk/activity-preview.cjs:205`). Resultado dos dois lados, nos dois
temas: **imagem presente** — `pixelMagenta=true` na sonda do porte e no
harness fiel; capturas `capturas/casca-b11-blob-153-{tema}.png` (fiel) e
`capturas/casca-b11-blob-figura-{tema}.png` (porte, prévia impressa
anexada sobre a janela). Antes do conserto o porte falhava e o fiel
não; depois, os dois mostram o xadrez — paridade pelo resultado visível.

Limite honesto: o ramo resolve `blob:` presente no documento impresso.
Blobs que o `js` da atividade cria em tempo de execução nascem no
documento medido, e a impressão do porte usa a variante estática (sem
`js`, desenho anterior, não mexido aqui) — esse caminho não regressou
nesta fatia.

## Compilações desta entrega

- `npm test` — **278 pass, 0 fail** (saída real na sessão).
- `cargo test` pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR` do
  cache compartilhado) — **88 passed, 0 failed, 1 ignored**, exit 0
  (saída real na sessão; nenhuma edição em Rust nesta fatia).
- Bundle refeito pela trava 4 vezes durante a prova GUI (a sonda
  `figura11` achou duas validações de spec e o defeito do `blob:` pelo
  caminho); o bundle final é o da última sonda verde. `test:janela` e
  `test:atualizador` ficam para o orquestrador no merge, como pedido.
- Árvore limpa ao fim: `dist/`, `node_modules` e as bases isoladas em
  `/tmp` apagados; trava livre.
