# B.11 — editor/tinta P1: resultado do cotejo (achados 2–7)

Continuação de `REVISAO-B11-AREA-EDITOR-TINTA.md` (branch
`t3/revisao-b11-editor-tinta`, `b0a75e6`, não mesclada a esta base —
lida via `git show`): o P0 (fatia editor-P0, concessões do leitor) já
estava mesclado; esta fatia fecha os **P1** da revisão — achados
**2, 3, 4, 5, 6, 7** — ou os nomeia com dono quando não entraram.

**Repreparo 2 (2026-12-12, sobre `d6a2642`):** este cotejo nasceu na
prep `t3/b11-editor-rebase-prep` sobre a base antiga `caa6f4f` (cotejo
original sobre `edce230`, commit `e5c18c3`) e foi transplantado sem
mudança de comportamento para a base nova; o mapa antigo→novo, os
conflitos e os números revalidados estão em
`RESULTADO-B11-EDITOR-P1-REPREP2.md`. A sonda abaixo é a da prep
(base `edce230`); as reproduções "todos os seis reproduziram antes da
correção" valem para aquela base. Nenhum P1 ficou sem dono.

**O que foi lido:** `REVISAO-B11-AREA-EDITOR-TINTA.md` integral (o
documento declara seu escopo: leitura integral de
`casca-real/src/pdf/pdf.mjs`+`pdf-find.mjs`, `pdf-notes.mjs`,
`settings-ink.mjs`, `pdf-host.cjs`, `annotations.cjs` via `pdf-notes`
do porte, `book-chat/pdf-context.cjs`, `services.cjs` e os testes
P0/tinta nomeados; **não coberto** por ela: núcleo IPC pdf-host
(dir/preferências/seletores), módulos de desenho do editor além de
`pdf-notes.mjs`, GUI, e os testes listados na §4 que ela não abre).
Nesta fatia, cotejados de novo na fiel de leitura
(`/tmp/summa-nativo-ref`): `pdf-host.cjs` (`validPdf`), `courses.cjs`
(`courseLibrary`/`withPdfFolders`/`scanFiles` via `file-scan.cjs`),
`annotations.cjs` (`readStore`/`backupCorrupt`/`persistScope`),
`ambitus-bridge-wiring.cjs` + `settings-ink.mjs` (motivos) e os
equivalentes do porte nos arquivos abaixo. Só dados sintéticos e a
cópia fiel de leitura foram tocados; `casca-real/src/` intacto
(`verify:fidelidade` verde).

## Antes em uma sonda (boot real, fakes nomeados, runtime comum)

Sonda sintética `/tmp/probe-editor-p1.mjs` (config `pdf: /iso/prova.pdf`,
tutor fake e medir desligados), saída real **antes** da correção:

```text
ach2 readPDF nunca-aberto: LEU 9 bytes (invoke ler_pdf=true)
ach3a virgin read items=1 ids=nota-semeada-b7
ach4 ref-vazia salvo path="/iso/prova.pdf" name="prova.pdf"
ach3b courseNotesList virgem n=2 rels=Notas/Aula 1.md|Notas/Aula 2.md
ach5 courseLibrary library=[{"name":"prova.pdf","path":"/iso/prova.pdf","folder":""}] preferred=["/iso/prova.pdf",null]
ach6 apos-corrompido salvo items=1 quarentenaCalls=0 chaves=pdf-notes.json
ach7 status={"enabled":false} set={"enabled":false}
```

Depois da correção, a mesma sonda:

```text
ach2 readPDF nunca-aberto: RECUSOU Choose a PDF from the library or the file picker.
ach3a virgin read items=0 ids=
ach4 ref-vazia salvo path="" name=""
ach3b courseNotesList virgem n=0 rels=
ach5 courseLibrary library=[{"name":"outra.pdf","path":"/iso/outra.pdf","folder":""},{"name":"prova.pdf","path":"/iso/prova.pdf","folder":""}] preferred=["/iso/prova.pdf",null]
ach6 apos-corrompido salvo items=1 quarentenaCalls=1 chaves=pdf-notes.corrupt-FAKE.json,pdf-notes.json
ach6 backup pdf-notes.corrupt-FAKE.json = {isso não é json
ach7 status={"enabled":false,"reason":"no-model"} set={"ok":false,"reason":"no-model"}
```

## Por achado

### Achado 2 (P1) — `ler_pdf`/`readPDF` sem lista de permitidos

- **fiel:** `validPdf` (`pdf-host.cjs:17`) corta todo `read-pdf` fora
  do conjunto concedido (biblioteca+avulsos, `pdf-grants.cjs`), erro
  `err.pdf.pick`; o executor do tutor autoriza no `resolver`
  (`casca_pdf_resolver` equivalente), sem passar pela lista da UI.
- **porte antes:** `readPDF` (`shim-boot.mjs`) invocava `ler_pdf`
  direto, sem conferir conjunto algum.
- **porte depois:** portão no próprio `readPDF`, antes do comando —
  conjunto = painéis do estado + `caminhosAutorizadosB7` +
  concessões vivas do leitor, comparado segmento a segmento
  (`shim-boot.mjs:2541`); erro é o `err.pdf.pick` fiel no idioma da UI
  (pt-BR/en dos locales fiéis). O caminho do tutor **não** passa por
  aqui: os três `invoke('ler_pdf')` do executor seguem atrás do
  resolvedor Rust, como na fiel.
- **prova:** `tests/casca-b11-editor-p1.test.mjs:118` (nunca-aberto
  recusa **e** nenhum `ler_pdf` com aquele caminho é emitido; o
  configurado segue lendo) e `:132` (solto concedido no drop lê na
  hora) — sonda acima, linhas `ach2`.

### Achado 3 (P1) — sementes sintéticas no runtime de produto

- **fiel:** runtime nunca fabrica anotação nem nota de Caderno;
  lista vazia é o estado inicial legítimo.
- **porte antes:** `semearNotas` gravava `nota-semeada-b7` na leitura
  virgem e `semearNotasCurso` criava `Notas/Aula 1.md`/`Aula 2.md`
  de verdade na listagem — nos dois caminhos de produto.
- **porte depois:** as duas sementes só saem sob a costura de prova
  (`sementeDeProva`: tutor fake ou medir ligados na config do Rust —
  as variáveis que ligam o harness), `estudo-shim.mjs:351` (portão em
  `semearNotas:354` e `semearNotasCurso:1741`), fiação em
  `shim-boot.mjs:1343`. Fora da costura, leitura virgem é `[]` e
  nenhum `casca_curso_notas_criar` sai.
- **prova:** `tests/casca-b11-editor-p1.test.mjs:101` e `:111`
  (virgem vazio, loja/pasta intactas) e `:180` (costura ligada →
  semente volta, para o harness de capturas não perder o material).

### Achado 4 (P1) — salvar sem painel injetava o primeiro material

- **fiel:** `isAuthorizedRef` (annotations.cjs) devolve `true` para
  alvo vazio e o `saveNote` grava a ref como veio: anotação sem
  material nasce sem material.
- **porte antes:** `studyNotesSave` trocava `ref.path` vazio pelo
  primeiro autorizado da lista (material que a pessoa não escolheu).
- **porte depois:** bloco de injeção removido; a ref salva como veio
  (`estudo-shim.mjs:386`), com o portão dos P0 intacto para caminho
  não vazio fora do conjunto.
- **prova:** `tests/casca-b11-editor-p1.test.mjs:138` (path/name
  `''` persistidos com autorizados não vazios) e o teste renomeado em
  `tests/casca-estudo.test.mjs` ("salvar sem painel … salva com a ref
  vazia") + o espelho em `tests/casca-b11-selecao-tinta.test.mjs`
  (antes fixavam a injeção como contrato).

### Achado 5 (P1) — `courseLibrary` só com o PDF configurado

- **fiel:** `courseLibrary` varre as raízes da matéria com
  `scanFiles` (recursivo, dedupe canônico), anota `folder` relativo e
  concede a lista inteira como biblioteca (`addLibrary`).
- **porte antes:** `library` era sempre o PDF configurado sozinho; a
  bandeja de materiais e o "atualizar" não tinham irmãos para mostrar.
- **porte depois:** comando Rust `casca_curso_pdfs_listar`
  (`estudo.rs:193`, espelho do `scanFiles`: ≤6 níveis, ciclo de
  symlink cortado, dedupe canônico, teto `MAX_PDFS_BIBLIOTECA=2000`
  em `estudo.rs:186`) + `bibliotecaDoCurso` no shim
  (`shim-boot.mjs:634`) alimentando `courseLibrary` (`:2588`) **e** o
  `library`/`preferred` do `initialData` no boot (`:2495`, como o
  `initialData` fiel; fora da Livre, cuja biblioteca é vazia). A
  lista é concedida inteira — irmão varrido lê e anota sem abrir.
  Falha da varredura cai para o recorte antigo (só o configurado),
  registrada, nunca derruba o boot.
- **prova:** Rust `biblioteca_varre_pdfs_com_folder_e_recusas`
  (`estudo.rs:1535`: `.PDF` maiúsculo, subpasta com `folder`,
  `.txt` fora, recusas nomeadas); boot
  `tests/casca-b11-editor-p1.test.mjs:149` (irmão novo aparece ao
  reler, o `readPDF` dele libera, anotar sobre ele salva) e
  `dados.library` varrido já no `init` (`:101`).

### Achado 6 (P1) — `pdf-notes.json` corrompido sobrescrito sem cópia

- **fiel:** `readStore` marca `corrupt` em JSON ilegível (e em
  arquivo >4MiB/simlink) e o `persistScope` renomeia para
  `pdf-notes.corrupt-<carimbo>.json` **antes** de gravar — o conteúdo
  segue recuperável à mão.
- **porte antes:** `lerStore` engolia o erro de parse como loja vazia
  e a gravação seguinte apagava o arquivo sem deixar cópia (o sinal
  `corrupt` existia mas não tinha uso).
- **porte depois:** `lerNotasStore` lê o texto cru e marca `corrupt`
  no ilegível/não-objeto-recusado (`estudo-shim.mjs:280`); todo
  persistir (salvar `:378`/desfazer `:428`) quarentena via comando
  Rust `casca_estudo_quarentenar` (`estudo.rs:143`, carimbo no
  formato fiel gerado em `estudo-shim.mjs:302`, validado no Rust)
  **antes** de gravar, como o `backupCorrupt`. JSON válido não-objeto
  é loja vazia sem marca, igual à fiel.
- **prova:** Rust `quarentena_preserva_corrompido_com_carimbo_fiel`
  (`estudo.rs:1505`: nome exato, conteúdo inteiro, ausente→`None`,
  carimbo/caminho fora do formato recusam); boot
  `tests/casca-b11-editor-p1.test.mjs:160` (backup único com o texto
  original, loja nova válida, leitura não lança).

### Achado 7 (P1) — interruptor de tinta era stub sem motivo

- **fiel:** `ambitusInkSet`/`ambitusInkStatus` devolvem
  `{enabled, reason}`/`{ok, reason}` com vocabulário fechado
  (`no-model`, `no-vision`, …) e o markup traduz o motivo
  (`inkReasonKey` → `settings.ambitusInk.<motivo>`).
- **porte antes:** os dois métodos devolviam só `{enabled:false}` —
  o renderer lia `result.ok` indefinido e mostrava a recusa genérica
  "tente de novo", sem dizer que falta o modelo.
- **porte depois:** sem a ponte do Ambitus no porte
  (`ambitusLinked:false`, fato já declarado), a recusa honesta é
  `no-model` nos dois verbos (`shim-boot.mjs:2774` na prep).
  **Repreparo 2:** sobre `d6a2642` a base S1 já porta o contrato fiel
  (`ambitus-bridge-wiring.cjs:171`: desligado → `reason: null`; ligar
  sem modelo → `no-model`) e o transplante conserva esse contrato — o
  `no-model` do status da prep foi ajustado ao fiel; a recusa nomeada
  do `set({on:true})` e a tradução pelo renderer ficam iguais.
- **prova:** `tests/casca-b11-editor-p1.test.mjs:173` (status/set
  com `reason` e o `inkReasonKey('no-model')` do renderer fiel
  resolvendo a chave traduzível).

## DECISÃOs (o que não entrou espelhado, com dono)

1. **Raiz varrida da biblioteca.** 1.5.3: raízes de curso
   (`Sources/`, `source_roots`, pasta da matéria, Materiais da Mesa).
   Porte: `pastaCurso` do curso sintético quando houver, senão a
   pasta pai do PDF configurado. Recomendação: trocar a raiz quando o
   curso real ganhar pasta (fatia da bandeja/curso da B.11 —
   **dono: fatia curso real da B.11**). Visível: sim (a biblioteca
   mostra os irmãos da pasta do PDF de partida).
2. **`preferred` dos painéis.** 1.5.3: `pickPdfs` respeita a
   preferência nomeada de cada painel. Porte: `[PDF configurado se
   estiver na lista, senão o primeiro, null]` — os painéis do porte
   não guardam preferência nomeada. Recomendação: espelhar o
   `pickPdfs` quando os painéis ganharem `prefer` (**dono: fatia de
   painéis do leitor da B.11**). Visível: sim (qual PDF abre de início).
3. **Comparação do portão do `readPDF`.** 1.5.3: pertinência exata no
   `Set` de concedidos. Porte: exata após normalização léxica de
   segmentos (a mesma das anotações), sem `realpath`. Recomendação:
   convergir com a canonicalização do achado 15 (**dono: fatia P2
   achado 15**). Visível: não (caminhos normais dos dois lados são
   idênticos).
4. **Semente sob a costura.** 1.5.3: nunca. Porte: tutor fake **ou**
   medir ligados semeiam de novo, só para o harness de captura não
   perder o material que fotografa. Recomendação: aposentar a
   semente quando as capturas passarem a semear dados próprios
   (**dono: fatia de capturas da B.11**). Visível: não (a config que
   liga a costura só nasce sob variável de prova).
5. **Interruptor de tinta sem ponte.** 1.5.3: lê estado/modelo reais
   do Ambitus. Porte: `reason: 'no-model'` fixo e honesto, sem fingir
   leitura. Recomendação: trocar o corpo quando a ponte entrar
   (**dono: B.9 Ambitus/visão**). Visível: sim (o texto explicado em
   Configurações, em vez da recusa muda).
6. **Teto de leitura da loja.** 1.5.3: 4MiB no `readStore`. Porte:
   teto do comando Rust (8MiB); leitura recusada por tamanho conta
   como corrupção e é quarentenada (nada se perde), mas o número
   único é o achado 16/P2. (**dono: fatia P2 achado 16**). Visível: não.

**PARIDADE:** nota "Nota editor P1" em `fase-1/PARIDADE.md` junto à
do P0, **sem caixa nova** — o par visual abrir→anotar nos dois temas
segue pendente (dono: fatia de capturas/sonda GUI da B.11); a marca
é do orquestrador no merge (regra b).

## P2 da revisão (listados, dono nomeado, sem correção aqui)

Achados 8–17 da revisão, nenhum tocado por esta fatia:

- 8 (i18n por `idioma` no boot), 9 (Undo só remove), 10 (escopo
  capturado na leitura), 11 (evicção por uso), 12 (`sessions` pré-P0),
  13 (descartar do Livre), 14 (descoberta de `.chat`):
  **dono: fatia P2 das concessões/estado da B.11** (com o mapa de
  donos do `RESULTADO-B11-EDITOR-P0.md`).
- 15 (canonicalização dos caminhos), 16 (teto único de bytes da
  loja — ver DECISÃO 6), 17 (bytes do `readPDF` em memória):
  **dono: fatia P2 de caminhos/tetos da B.11**.
- Achado 18 (item-conceito "PDF configurado é porte, não fiel"):
  **dono: orquestrador**, na classificação do DERIVADO.

## Saídas reais

```text
$ node /tmp/probe-editor-p1.mjs        (antes/depois acima)
$ npm test                              → 417 pass, 0 fail
  (408 da base + 9 novos casca-b11-editor-p1; 2 testes atualizados
   p/ o contrato fiel: casca-estudo ref-vazia e Caderno virgem,
   casca-b11-selecao-tinta ref-vazia)
$ npm run check                         → sintaxe ok em 200 arquivos
$ npm run verify:fidelidade             → 673 arquivos conferem (src/ intacto)
$ cargo test (trava ../comum/pesado.sh, saída em /tmp/cargo-p1.log)
  → 119 passed, 0 failed, 1 ignored (lib); +2 novos no Rust
$ node scripts/gerar-shim-casca.mjs     → casca.html re-embutido
  (união de módulos incl. config-shim e pdf-grants-shim; CSP rotacionado)
```

Disco: 34.736.176 KiB livres em `/` no fim (acima do piso de
26.214.400 KiB). `node_modules` instalado para os testes foi limpo ao
fim; nenhum build pesado fora da trava além do `cargo test` acima.

## Limites honestos

- Sem GUI/`cargo` de release/visual: o par abrir→anotar nos dois
  temas e a varredura real sobre pasta de verdade na janela seguem
  da fatia de capturas/sonda GUI (dono acima). O boot real em Node
  com fakes nomeados cobre o caminho IPC inteiro; a função Rust de
  varredura/quarentena tem teste unitário próprio, mas o comando
  Tauri ponta a ponta só roda na janela.
- Os fakes do boot espelham a semântica declarada dos comandos Rust
  novos; divergência entre fake e Rust só apareceria na janela —
  é o limite conhecido das fatias anteriores, não novo aqui.
- Nada de `~/Developer/summa`, `FariaDev/summa`, vault ou config
  reais foi lido ou escrito; a sonda e os testes usam só caminhos
  sintéticos (`/iso/…`, `/cofre/…`).
