# RESULTADO B.11 — biblioteca restante (revisão de área)

> **Adendo de repreparo 2 (2026-12-12, sobre `d6a2642`):** esta fatia
> foi transplantada da vencedora `t3/b11-biblioteca-rebase-prep`
> @ `c40aa35` para a branch `t3/b11-biblioteca-reprep2` — mapa,
> conflitos e números reais do repreparo em
> `RESULTADO-B11-BIBLIOTECA-REPREP2.md`. O corpo abaixo segue o da
> prep (base `547464a`/`26d418e`), como registro histórico; as
> DECISÃOs BIB-1..4 seguem pendentes de julgamento da orquestradora,
> sem reabertura aqui.

Base: `summa-nativo/fase-1` @ `547464a` (HEAD da worktree
`26d418e`). Revisão reconferida:
`tauri/REVISAO-B11-AREA-BIBLIOTECA.md` (branch
`t3/b11-revisao-biblioteca`, `f80f70f`, lida via `git show` — o
arquivo não está nesta base). Fiel de referência:
`/tmp/summa-nativo-ref/desk` (1.5.3, só leitura). Cada achado foi
rechecado na base atual antes de qualquer correção (precedente
GGB-01): conforme = registrado com arquivo:linha dos dois lados,
sem mudança de código; coberto por branch enfileirada = marcado
sem duplicar; divergência real = correção mínima espelhando a
fiel, com teste nomeado novo.

Nenhuma caixa do `fase-1/PARIDADE.md` mudou. Notas por item
corrigido foram acrescentadas aos itens "Biblioteca de conversas"
(P1-7/P2-8/P2-9/P2-10/P2-11) e "Modo livre" (P1-3), citando os
testes. Esta fatia não produziu captura nova: nenhum `[x]` novo
se sustenta sem o par mesmo-tamanho nos dois temas (regra do
PARIDADE), e os itens tocados já têm dono de par visual no merge.

## Tabela achado a achado

| Achado | Fiel (1.5.3) | Base reconferida (26d418e) | Veredito | Correção | Prova |
|---|---|---|---|---|---|
| P0-1 `exportChat` | `chat-export-host.cjs:35` grava via diálogo | `apoio-shim.mjs:636` nome fixo + `casca_estudo_gravar` recusa `.md` | Divergência real, coberta | Nenhuma aqui | Branch `t3/fix-exportchat-tauri-parity` `9f24987` enfileirada (fila nº 2 do ESTADO); item Biblioteca `[~]` revertido até o merge |
| P1-2 `readPDF` sem portão | `pdf-host.cjs:81` `read-pdf` com `validPdf`+grants | `shim-boot.mjs:2520` lê sem consultar concessão/autorizado | Divergência real, coberta | Nenhuma aqui | Branch editor P1 `befd73a` (fila nº 5): teste `P1-2: readPDF de caminho nunca aberto recusa err.pdf.pick` em `casca-b11-editor-p1.test.mjs` |
| P1-3 soltar PDF na Livre | `pdf-host.cjs:42-60`: painel validado, Livre importa+foca+`initialData`, fora concede avulso | `shim-boot` concedia avulso sempre e ignorava o índice | Divergência real | Ramo Livre no `openDroppedPDF` (`shim-boot.mjs:2693`): valida painel, `importarPdfSoltado`, foco no painel, persist, devolve `{name,path,data}`; núcleo comum `importarComEscopo` em `livre-materiais.mjs` | `BIB-P1-3` fábrica + boot em `casca-b11-biblioteca-restante.test.mjs` |
| P1-4 promoção Livre→matéria | `free-host.cjs:106-127` + transação fiel | `livre-materiais.mjs:230,243` recusam `DECISAO_F19_D3` | Divergência decidida (D3) | Nenhuma aqui — DECISÃO BIB-1 | Fatia D2/D3 em curso: branch `t3/b11-d2d3-material` `5cfcef5`; ESTADO registra PDF em branco em investigação |
| P1-5 gerar PDF de material | `free-host.cjs` save → `materialPdf` (`printToPDF`) | `livre-materiais.mjs:197,210` recusam `DECISAO_F19_D2` | Divergência decidida (D2) | Nenhuma aqui — DECISÃO BIB-2 | Idem ao P1-4 |
| P1-6 backup/share ausentes | `backup-host.cjs`, `share-host.cjs` | Ausentes na base (grep zero nos shims) | Divergência real, coberta | Nenhuma aqui | Branch R3 `9a78d2f` enfileirada (fila nº 3 do ESTADO) |
| P1-7 `conversations()` sem escopo | `sidechat-host.cjs:124` `conversationList(courseSessions())`; `course-state-host.cjs:63` | `apoio-shim.mjs:551` devolvia a loja inteira; boot sem embrulho | Divergência real | Embrulho no boot (`shim-boot.mjs:3026`): Livre serve o índice livre mapeado ao formato fiel; matéria filtra os caminhos alocados pela Livre | `BIB-P1-7` (boot, dois testes) |
| P2-8 `openSession` escopo/existência/restore | `session-library-host.cjs:84-88` escopo + `existsSync` + `chatState.restore` (`chat-state.cjs:19`) | Existência de descritor já havia (`apoio-shim.mjs` lança "não encontrada"); escopo cruzado e restore, não | Parcial | Escopo: boot recusa token/caminho livre na matéria (`shim-boot.mjs:2983`); vice-versa já existia (`:2987`). Restore: DECISÃO BIB-3 | `BIB-P2-8` (boot) |
| P2-9 `newSession` motor inválido | `session-library-host.cjs:103` recusa fora de `visibleEngines()` nomeando o valor | `apoio-shim.mjs` ignorava e fixava `opencode` na matéria | Divergência real | Portão no `newSession` do apoio (`apoio-shim.mjs:563`, antes do stub de tutor desligado), mesma frase do embrulho Livre (`shim-boot.mjs:2963`) | `BIB-P2-9` (boot: `pi` recusa, `opencode` cria) |
| P2-10 identidade + symlink da biblioteca | `chat-library.cjs:13` identidade por rel. absoluto; `:22` `read()` recusa symlink | Identidade sobre `tutor/ses_local_N` (adaptação declarada em `biblioteca-shim.mjs:10` e R2 "Limites honestos"); Rust seguia symlink | Identidade conforme-por-adaptação; symlink divergência real | `ler_estudo` recusa `chat-library.json` simbólico com erro nomeado (`estudo.rs:90`); gravar por cima substitui o link (rename), sem tocar o alvo | Rust `chat_library_simbolica_recusa` (cargo, pela trava) |
| P2-11 prévia + `quadroOpen` livres | `tutor-engine-host.cjs:261` `previewFile`; `free-session-host.cjs` quadro por sessão | `indice()` com `preview: ''` fixo e `payloadAtivo().quadroOpen: ''` fixo (`livre-metodos.mjs`) | Divergência real | `persistirSessao` guarda `preview`/`quadroOpen` no layout (`livre-metodos.mjs:331`); `indice()` (`:366`) e `payloadAtivo()` (`:391`) leem do layout; snapshot do boot entrega prévia/quadro vivos e as listas vivas enriquecem a prévia da loja do tutor (`shim-boot.mjs` `conversations` e `autorizadasBiblioteca`) | `BIB-P2-11` fábrica + boot |
| P2-12 anotação sem painel injeta 1º PDF | `estudo-shim.mjs` fiel grava a ref como veio | `estudo-shim.mjs:361` injeta `autorizados[0]` | Divergência real, coberta | Nenhuma aqui | Branch editor P1 `befd73a`: teste `P1-4: salvar sem painel grava a ref vazia como veio` |
| P2-13 xopp sem forma canônica | `xopp-authorization.cjs` guarda cru + canônico | `xopp-shim.mjs:45` `adicionarAutorizado` grava os dois; `:113` no `autorizar` | Conforme na base atual (a revisão leu `f2b3cfa`, anterior à fatia 13 mesclada) | Nenhuma | Testes existentes `casca-b11-fatia13.test.mjs:58` e `:154` |
| P2-14 docs contradizem o código | — | (1) `truncarChatLibrary`: grep zero nos dois lados; `RESULTADO-B11-FATIA19.md:198` §5 não cita a função. (2) cabeçalho de `livros-shim.mjs:15` dizia "importar devolve erro em vez de inventar índice", mas `deps.indexar` é real (`livros-shim.mjs:1045`, boot `ajudantes.indexarLivro`). (3) `RESULTADO-B11-R2.md` "Limites honestos" já declara a adaptação de identidade | (1) Não localizado/conforme (2) Divergência real de doc (3) Conforme | (2) Cabeçalho reescrito (`livros-shim.mjs:15-19`); (1) e (3) sem mudança | `check` + suíte completa verdes; greps citados |

## DECISÃOs numeradas

1. **BIB-1 (P1-4, promoção Livre→matéria).** Fiel: transação
   completa (cópia no layout da matéria + descritor + `desk.json`,
   `free-promotion-host.cjs`). Porte: `freePromote`/
   `freeAddMaterial` recusam com `DECISAO_F19_D3`
   (`livre-materiais.mjs:230,243`). Recomendação: porte completo
   na fatia D2/D3 já em curso (branch `t3/b11-d2d3-material`
   `5cfcef5`; o ESTADO registra o PDF impresso em branco ainda em
   investigação pela thread dona) — duplicar aqui colidiria com
   esse trabalho e com a fila. Visível: **sim** (promover/copiar
   falha com recusa nomeada em vez de promover).
2. **BIB-2 (P1-5, gerar PDF de material).** Fiel: imprime o
   markdown com `printToPDF` de janela Electron oculta e registra
   como material. Porte: recusa com `DECISAO_F19_D2`
   (`livre-materiais.mjs:197,210`) — o WKWebView não expõe
   impressão para PDF ao JS. Recomendação: mesma fatia D2/D3
   (impressão paginada via WKWebView). Visível: **sim** (criar
   material novo a partir de texto falha com recusa nomeada).
3. **BIB-3 (P2-8, restore de layout por conversa na matéria).**
   Fiel: `chatState.restore` (`chat-state.cjs:19`) devolve
   draft/PDFs/rotações/study/layout da conversa aberta (ou
   rascunho vazio + study da sessão). Porte: a troca na matéria
   mantém o layout vivo único — o payload `estadoTutor` só traz
   modelo/pensamento, e o renderer conserva os painéis abertos.
   Recomendação: captura/restore por sessão no boot
   (`sessionLayouts` no estado, espelho do `capture` fiel) em
   fatia própria, com par visual do gesto de trocar de conversa.
   Visível: **sim** (PDFs e rascunho da conversa anterior ficam
   abertos na conversa nova em vez dos dela).
4. **BIB-4 (P2-10, identidade da biblioteca).** Fiel:
   `chat-<sha256([curso, rel-relativo-absoluto])>` interopera com
   uma loja `chat-library.json` compartilhada. Porte:
   `chat-<sha256([curso, tutor/ses_local_N])>` sobre o descritor
   do fake (`biblioteca-shim.mjs:10`, adaptação já declarada na
   R2). Recomendação: manter — o porte guarda a loja na casca
   isolada por instalação e o id é opaco ao renderer; trocar o
   `chat-library.json` entre fiel e porte não é fluxo suportado.
   Visível: **não** (só quebra intercâmbio manual do arquivo).

## Limites honestos

- Sem captura nova nesta fatia e sem mudança de caixa: os itens
  tocados dependem de par visual no merge (Biblioteca) ou já
  estavam `[x]`/`[~]` com dono (Modo livre, D2/D3). Lacuna de
  verificação não fecha item visível — por isso nada virou `[x]`.
- O escopo de `conversations()` na matéria exclui os caminhos
  nativos dos registros livres vivos no estado. Uma sessão
  alocada pela Livre cuja ficha livre tenha sido apagada voltaria
  a aparecer na lista da matéria (no porte não há curso dono no
  descritor do tutor fake para distinguir; no fiel há).
- A prévia do índice (`connect`/autorizadas) vem do layout
  persistido; as listas vivas (`conversations`, autorizadas da
  biblioteca) enriquecem da loja do tutor no ato. Sessão livre
  sem turno nem persistência lista prévia vazia — como o fiel
  lista vazia para arquivo sem fala de usuário.
- O teto de painéis do soltar no porte é
  `max(2, pdfs.length)`; o fiel usa `config().desk.panels.length`.
  O boot sintético monta sempre 2 painéis, então a diferença só
  apareceria com configuração de painéis distinta (inexistente
  no porte atual).
- `openSession` na matéria segue o payload da B.3 (estado só com
  modelo/pensamento): existência e escopo foram corrigidos; o
  restore por sessão é a DECISÃO BIB-3.
- Conflito mecânico esperado na mescla com editor P1 (`befd73a`:
  `readPDF` na vizinhança do `openDroppedPDF`) e editor P2
  (`6f444d6`: recusa de symlink de `pdf-notes.json` na mesma
  `ler_estudo` do Rust) — união dos dois lados e regeneração do
  `casca.html` já feita aqui com `MODULOS_EMBUTIDOS` intacto
  (inclui `config-shim` e `pdf-grants-shim`).

## O que a revisão declarou não coberto

Da seção 5 da revisão de biblioteca: capturas/GUI (a revisão foi
só código e testes), save/load do estado da matéria em disco,
editor de PDF além dos portões de leitura, estado da fila
serializada não mesclada (esta fatia a reconferiu por branch,
sem aplicar), bridges que só existem no Electron. Esta fatia
mantém os mesmos limites: nenhuma captura nova, `test:janela`
não rodado (sem driver de gestos exercitado aqui), e os achados
cobertos por branch só foram marcados, não reimplementados.

## Suítes (saídas reais desta fatia)

- `node --test tests/casca-b11-biblioteca-restante.test.mjs`:
  6 pass, 0 fail (BIB-P1-3, BIB-P1-7, BIB-P2-8, BIB-P2-9,
  BIB-P2-11 — fábrica e boot).
- `npm test`: 434 pass, 0 fail (428 da base + 6 novos).
- `npm run check`: ok, 206 arquivos.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem.
- `npm run test:parity`: ok (3 verificadores).
- `npm run test:proof`: ok — 77 módulos vendored, 75 artefatos.
- `npm run test:tear`: PASS 200/200 (2400 steps).
- `cargo test` pela trava (target compartilhado): 118 passed,
  1 ignored — inclui `estudo::testes::chat_library_simbolica_recusa`.
