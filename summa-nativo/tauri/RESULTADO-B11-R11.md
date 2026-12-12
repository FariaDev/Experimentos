# Resultado B.11 R11 — Salvar cartão de nota grava em `Notas/` (revisão geral, P1)

Fatia R11 da revisão geral B.11 (`tauri/REVISAO-GERAL-B11.md:192-202`):
"Guardar" da nota sugerida girava e não salvava. Premissa **conferida e
correta** nos dois lados; o método fiel existe com o nome `noteCardSave`
(exatamente o do achado), só faltava no porte com esse nome.

## Fiel (1.5.3, `/tmp/summa-nativo-ref/desk/`)

Caminho completo do clique, do renderer ao disco:

- **Renderer** (byte-fiel também em `casca-real/src/`): `src/chat/chat.mjs:63`
  (`noteSave: id => window.desk.noteCardSave({id})`) monta o cartão de
  `src/note-card-view.mjs`; o botão Guardar (`:76`) roda `run()` (`:54-67`),
  que faz `apply(await action())` com `catch` mostrando o erro no cartão.
  Com retorno não-objeto, `apply` (`:47-52`) ignora e o cartão volta ao
  pendente sem erro.
- **Preload**: `preload.cjs:497` — `noteCardSave: p =>
  invoke('note-card-save', {id: main(asPlain(p, uiMsg('err.preload.note')))})`
  (`asPlain`/`asString` em `:16` e seguintes; texto `err.preload.note`).
- **Host**: `card-host.cjs:73` registra `note-card-save` →
  `cards.saveNote(payload)` de `card-session.cjs:121-145`: payload objeto,
  `own(id)` (`:83-88`, regex `card-<uuid>` + existe nesta conversa), espécie
  `note` obrigatória (`:126`), `beginNoteSave` (`card-store.cjs:346-354`:
  já guardada devolve o cartão, descartada recusa), guarda de duplo clique
  (`savingNotes`, `:132`), funil presente (`:133`), sessão conferida antes e
  depois da escrita (`:136,138`), confirmação e emissão
  `{type:'update', saved:true}` (`:139-141`).
- **Funil de escrita**: o main liga `writeNote` em
  `studyServices.noteSave(null, payload)` (`main.cjs:263`);
  `src/study-data/services.cjs:106-114` resolve a raiz (workspace da Livre ou
  pasta da matéria; sem raiz → `err.note.badRoot`) e chama
  `course-notes.cjs:238-272` (`saveNote`): conteúdo não vazio até o teto
  (`:241`), título aparado recusado se vazio/núcleo recusar (`:242`), nome
  saneado por `noteStem` (`:42-55`), raiz com `realpath` e `Notas/` sem link
  (`:246-248`), tentativas 0..499 com `-2`, `-3`, … (`:250-254`, sequência de
  `candidateName` em `core/freeworkspaces.bend:105-110`), temporário `O_EXCL`
  publicado por link exclusivo, **nunca sobrescreve** (`:258-265`), esgotadas
  as tentativas → `err.note.noName` (`:271`). Devolve
  `{saved, title: stem, name, rel, path, bytes}`.
- **Núcleo**: `core/tutornotes.bend:30-34` tetos/título 120 e conteúdo
  100000; `:43-59` `unsafeTitle` (vazio, >120, `..`, `/`, `\`, `\n`, `\r` →
  `Refused`); `core/notesuggestion.bend` `startSave`
  (Pending→Write, Saved→Already, Dismissed→Refused).
- **Persistência**: cartões em `<runtime>/cards/<sha256(session)[:40]>.json`
  (`card-store.cjs:32-34`) com `{schemaVersion:1, session, cards}` em escrita
  atômica tmp+rename (`:36-46,151-158`), **sem `.bak`**; arquivo some quando
  a lista esvazia. Cartão de nota criado: `{schemaVersion:1, id:'card-<uuid>',
  kind:'note', session, createdAt, state:{$:'NoteStatus.Pending'}, title,
  content}` (`:220-234`); confirmado: `state` Saved +
  `saved:{title, rel, path}` (`:362-374`). Leitura estrita: cartão fora da
  forma é ignorado (`validNoteCard`, `:76-82`). Nota em disco:
  `<matéria>/Notas/<stem>.md` com o conteúdo verbatim.
- **Retorno ao renderer**: `publicCard` (`src/cards/result.mjs:30-46`) —
  `{id, kind:'note', createdAt, status, title, content, saved|null,
  saveError:''}`.
- **Erros do catálogo** (`src/locales/pt-BR.json:874-885`, espelho em
  `en.json` nas mesmas linhas): `err.note.badContent`, `badRoot`,
  `dismissed`, `badTitle`, `missing`, `noName`, `saving`, `sessionChanged`,
  `write` — os textos de domínio que o `catch` do cartão mostra verbatim.

## Porte antes

`noteCardSave` **ausente** em `casca-real/*.mjs` e no `casca.html`
(`grep -c` = 0 nos dois) → o Proxy (`shim-boot.mjs:2794`, `stubNomeado`
`:212`) resolvia `undefined`: `apply(undefined)` ignorava, o botão parava de
girar e o cartão voltava ao pendente **sem erro e sem gravar** — o efeito do
R11. O miolo existia com outro nome, `cardSaveNote`
(`cartao-atividades-shim.mjs:721`, exposto em `NOMES_CARTAO_B7`), mas o
renderer nunca o chamava. E o funil ligado a ele (`gravarNotaCurso` no
`shim-boot`) divergia da fiel em três pontos: montava o `rel` com o título
**cru** (sem `noteStem`), avançava sufixo com espaço (`' 2'`, `' 3'`, só 3
tentativas) repetindo também erros que não são colisão, e o Rust
(`criar_nota`) devolvia `path: None`, persistindo `saved.path: ''` — forma
que a leitura estrita da fiel nem aceita.

## O que mudou

- **Nome do renderer no shim** — alias `noteCardSave: cardSaveNote`
  (`cartao-atividades-shim.mjs:813`, mantido `cardSaveNote` para os usos
  internos/testes) e `'noteCardSave'` em `NOMES_CARTAO_B7`
  (`shim-boot.mjs:2017`), de onde o `deskReal` o expõe como os demais
  delegados B.7. O clique "Guardar" agora chega ao save real.
- **Funil fiel no `gravarNotaCurso`** (`shim-boot.mjs:1944`): conteúdo e
  título revalidados com os textos do catálogo (`badContent`/`badTitle`),
  `stemNotaTitulo` (`:1909`, porta de `noteStem` — NFC, controles→espaço,
  `/\:*?"<>|`→`-`, colapso de espaços, bordas, reservado do Windows, teto
  120), colisão só em `NOTA_EXISTE` avançando `-2`, `-3`, … até 500
  tentativas (`err.note.noName` ao esgotar), `NOTA_CONTEUDO` → `badContent`
  e o resto após as recusas → `badRoot`. Nenhum outro erro avança tentativa.
- **Forma estrita da leitura** — ramo `note` de `cartaoValido` alinhado a
  `validNoteCard` (`cartao-atividades-shim.mjs:516-528`): teto de título,
  estado cru conhecido, `saved` com title/rel/path não vazios. Cartão torto
  é ignorado na leitura e o save responde o mesmo "não existe nesta
  conversa" do host fiel.
- **Rust** — `criar_nota` (`src-tauri/src/estudo.rs:721-731`) devolve
  `path: Some(<absoluto>)` como o `saveNote` fiel, para o `saved.path`
  persistido ser o real; asserção nova no teste `nota_cria_le_e_regrava`.
- `casca.html` regenerado pelo gerador (`gerar-shim-casca.mjs`, hash CSP
  atualizado). Nada de `casca-real/src/` foi tocado (renderer byte-fiel).

## DECISÃOs

1. **Alias em vez de renomear** — `noteCardSave` e `cardSaveNote` apontam
   para a mesma função. Visível: **não** (mesmo DOM byte-fiel; o que muda é
   o cartão sair do pendente para `saved` e a nota nascer em `Notas/`).
2. **Funil no ponto de fiação** — sanificação/validação ficam no
   `gravarNotaCurso` do `shim-boot` (espelho de `services.noteSave` +
   `saveNote`), com o Rust só de I/O exclusivo como já era. Visível: **não**.
3. **`path` no Rust** — retorno da criação, não da tela. Visível: **não**
   (persistido sim, e é a forma que a leitura estrita exige).
4. **Forma estrita alinhada** — cartão com `saved.path` vazio (legado do
   porte) some da lista ao reler, como um cartão torto some na fiel.
   Visível: **não** para cartões novos; dado isolado de experimento.
5. **Erros de domínio em pt-BR fixos** — os textos `err.note.*` do porte
   (como já faziam `cardSaveNote` e os demais métodos de cartão) em vez de
   localizar por `message()`. Visível: **sim** só na UI em inglês, onde o
   erro do cartão sai em pt-BR (a fiel sai em inglês) — padrão pré-existente
   da casa, registrado como limite abaixo.

## Provas (saídas reais)

- JS novo `tests/casca-b11-r11-notecard.test.mjs` (**7 testes**): fábrica —
  salva pelo nome do renderer uma vez só, persiste e relê igual em fábrica
  nova sobre o mesmo mundo; id malformado/inexistente e cartão quiz recusam
  sem chegar ao funil; descartada recusa com o texto fiel; falha de escrita
  mantém `pending` sem emitir update; sem funil de escrita recusa com
  `err.note.write`; desk do shim-boot — `noteCardSave` grava
  `Derivadas: regra do tombo` como `Notas/Derivadas- regra do tombo.md`
  (conteúdo relido igual, `saved.path` absoluto), colisão vai para `-2.md`
  sem tocar a existente, título `a/b` recusa `badTitle`, sem curso recusa
  `badRoot` e descartada/id inválido com os textos fiéis, sempre sem marcar
  salvo.
- Rodada focada `casca-b11-r11-notecard` + `casca-estudo` +
  `casca-b11-r1-resume` → **33 pass; 0 fail**.
- `npm test` completo → **368 pass; 0 fail** (11,6 s).
  `verify:fidelidade` → `ok — 673 arquivos`.
  `check` → sintaxe ok em 188 arquivos.
- Rust: `cargo test` completo pela trava (`pesado.sh`, alvo isolado) →
  **108 passed; 0 failed; 1 ignored** no binário da lib (exit 0).

## Capturas do cartão de nota — bloqueio honesto

Não produzidas nesta fatia, pelas mesmas razões da nota R1 no PARIDADE:
não existe modo de sonda GUI para o gesto "tutor sugere nota → Guardar"
(criá-lo é código novo além da correção), fotografar o porte exigiria
bundle — **proibido nesta fatia** ("NÃO rode bundle") — e o bundle em cache
é anterior à correção. Dono: fatia de capturas/sonda GUI da B.11. A
diferença visível esperada é só o destino do clique (pendente→salvo e o
arquivo em `Notas/`); a prova do comportamento é a ida e volta em teste
acima. Nenhuma caixa do PARIDADE foi virada por esta fatia — só a Nota R11.

## Limites honestos

- **Criação da sugestão** (`mostrarCartaoNota`, B.7) recusa título com `/`
  ou `..` ao nascer; a fiel só exige trim/teto (`NOTE_FIELDS`) e recusa no
  **save**. Pré-existente e fora do R11 — o save revalida tudo, então título
  ruim semeado em disco recusa fiel no clique, como provam os testes.
- **Idioma dos erros**: textos de domínio fixos em pt-BR (DECISÃO nº 5);
  payload/id malformado segue o formato `invalido()` da casa
  ("Atividade: id recebeu …; esperado card-<uuid>."), não o
  `id inválido: recebido …` do `error-detail` fiel nem o "Nota inválida."
  do preload (o porte não tem camada de preload).
- **"Sem curso" no porte**: a pasta isolada existe sempre; o `badRoot`
  fiel dispara quando o comando falha depois das recusas (caminho/IO) —
  exercitado com `NOTA_CAMINHO` simulado no teste de desk. Sem o funil
  (fábrica sem `gravarNotaCurso`) vale o `err.note.write` da fiel.
- **Corrida no Rust**: `exists` + `create_new` garante nunca sobrescrever,
  mas a colisão em corrida vira `NOTA_CAMINHO`→`badRoot` em vez de avançar
  o sufixo (a fiel usa link exclusivo sobre temporário `O_EXCL`). Janela
  mínima, sem sobrescrita nos dois lados.
- **Teto de sugestões por turno** (3, na criação) não é contado no porte —
  pré-existente; o clique "Guardar" não tem teto nos dois lados, como na
  fiel.
- Sessão trocada durante a escrita: a fiel pode deixar o arquivo gravado e
  lançar `sessionChanged` sem confirmar o cartão; o porte mantém a mesma
  ordem (checagens antes/depois do funil), então o mesmo desfecho vale.
