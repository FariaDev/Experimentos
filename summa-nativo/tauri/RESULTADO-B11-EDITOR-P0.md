# Resultado B.11 — editor P0: PDF aberto por diálogo/drop anota e o tutor lê

Veredito: **quebra real, corrigida.** No porte, um PDF aberto pelo
diálogo ou solto no leitor só ganhava autorização indiretamente,
quando o save do renderer (debounce de 400 ms do `load()`) colocava
o caminho em `estado.pdfs` — as anotações consultavam só essa lista
e o tutor montava `exact` só das concessões de chat da R4. A fiel
concede no ato da abertura, no host, antes de devolver o caminho ao
renderer. A correção espelha esse conjunto no shim (módulo puro
novo) e o alimenta nos mesmos três consultores, sem tocar Rust,
sem afrouxar lista fechada e sem fundir os dois registros que a
fiel mantém separados.

Âncora: esta worktree nasce do merge da R4 (`f2b3cfa`) + ESTADO
`26fea96`, que já trazia a fatia de seleção/tinta (`99bd6af`). A
referência é a 1.5.3 em `/tmp/summa-nativo-ref/` (só leitura). O
achado é o P0 de `REVISAO-B11-AREA-EDITOR-TINTA.md` (revisão só de
leitura da área do editor, branch `revisao-editor-tinta`).

## 1. Cotejo fiel × porte (arquivo:linha dos dois lados)

### 1.1 Fiel — como aberto por diálogo/drop ganha anotação e tutor

- O conjunto é `createPdfGrants({allowed})`
  (`desk/pdf-grants.cjs:52-106`), criado no boot com
  `allowed = Set(library ∪ singles)`
  (`desk/src/boot-host.mts:131-133`). Dois subconjuntos sobre a
  mesma união: `addLibrary` (pasta irmã liberada no tutor),
  `addSingle` (só o arquivo), `reset(library, readerPaths)` (o
  restaurado fora da biblioteca volta como avulso) e
  `resolveArgs(chatGrants)` → `exact = [...singles, ...chat]`
  (`pdf-grants.cjs:62-106`).
- Quem concede é o handler, antes do retorno ao renderer:
  `open-pdf` → `pdfGrants.addSingle(p)` (`desk/pdf-host.cjs:16-22`);
  `open-dropped-pdf` fora do Livre → `addSingle(chosen.path)`
  (`pdf-host.cjs:42-49`); `course-library` → `addLibrary(...)`
  (`pdf-host.cjs:36-39`). O reset roda no `applyCourse`
  (`desk/course-state-host.cjs:233`), caminho do boot e de cada
  troca de matéria.
- Anotação consulta a união: `authorizedPaths: [...allowed()]`
  (`desk/src/study-data/services.cjs:118-120`) →
  `isAuthorizedRef` (`annotations.cjs:241-249`). O renderer nunca
  empurra o recém-aberto para a lista: `load()` só troca o painel
  (`src/pdf/pdf.mjs:583-603`); quem autoriza é o host.
- Tutor consulta o mesmo conjunto mais o chat:
  `resolveTutorPdfArg = resolveTutorPdf(raw, grants.library,
  {exact: grants.exact})` com `grants = pdfGrants.resolveArgs(
  chatPdfGrants.list())` (`boot-host.mts:357`), usado pelo
  `ler_pdf` e pelo fundo do notebook (`boot-host.mts:359-362`).
  O registro do chat é outro objeto, persistido por sessão
  (`boot-host.mts:356`; `chat-pdf-grants.cjs`), e é ele — não o do
  leitor — que o `authorize` do envio consulta.
- A leitura de bytes também é gated (`read-pdf` →
  `validPdf(p)`, `pdf-host.cjs:81-82`) — no porte segue sem gate
  (achado 2/P1 da revisão; fora deste P0, ver limites).

### 1.2 Porte — o que existia antes da correção

- (a) Chat (R4): `src-tauri/src/chatpdf.rs` concede por sessão de
  conversa (`casca_chat_pdf_conceder`, `chatpdf.rs:382`), persiste
  em `chat-pdf-grants.json` e responde `casca_chat_pdf_concedidos`.
  No shim, `concedidosChatPdf12()` montava os `exact` do tutor só
  disso — correto para anexo, mudo para PDF aberto no leitor.
- (b) Anotações/estudo: as duas fábricas consultavam
  `estado.pdfs` + livros + PDF de configuração
  (`casca-real/shim-boot.mjs`, dep do lateral e dep do estudo;
  consumo em `estudo-shim.mjs:263` `assertAutorizado` nos
  save/remove/undo e no filtro da busca). Nenhum conjunto vivo de
  aberturas da sessão.
- (c) Abertura: `casca_abrir_pdf` devolve só `{name, path}`
  (`src-tauri/src/lib.rs:260`) e o shim `openPDF` o repassava sem
  registrar; `openDroppedPDF` validava no Rust
  (`janela.rs:602`, `casca_pdf_soltado_validar`) e devolvia o
  caminho sem registrar. `courseLibrary` devolvia o PDF
  configurado (recorte B.2) sem conceder biblioteca.
- O resolver do tutor é o mesmo desenho da fiel no Rust
  (`casca_pdf_resolver`, `estudo.rs:877`: exato ou pasta da
  biblioteca, resto recusa) — faltavam os `exact` do leitor.

### 1.3 Onde a cadeia quebrava (provado, não inferido)

Sonda no boot real do shim (fakes nomeados, estado inicial só com
`/iso/prova.pdf`), **pré-correção**, sem save do renderer no meio:

```
openDroppedPDF: {"name":"Solto.pdf","path":"/fora/Solto.pdf"}
anotar solto-imediato: RECUSOU O material desta anotação não está na biblioteca autorizada desta matéria.
openPDF: {"name":"Escolhido.pdf","path":"/fora2/Escolhido.pdf"}
anotar dialogo-imediato: RECUSOU O material desta anotação não está na biblioteca autorizada desta matéria.
tutor resolver args: [{"caminho":"/fora/Solto.pdf","biblioteca":["/iso/prova.pdf","/iso/prova.pdf"],"exatos":[]}]
tutor resposta: [{"id":"probe-1","resultado":{"error":"PDF recusado: recebi \"/fora/Solto.pdf\". Para autorizar outro arquivo, abra-o na Mesa."}}]
save renderer: feito
anotar solto-apos-save: SALVOU items=1 ref=/fora/Solto.pdf
```

Leitura: a única cobertura que existia era o save do painel
(`load()` fiel chama `save()` com debounce de 400 ms,
`src/layout-save.mjs:15-19`; o snapshot carrega `pdfs`), que
entrava em `estado.pdfs` e liberava a anotação por inteiro — e,
no tutor, colocava o arquivo na *biblioteca* (regra da pasta,
mais larga que o `exact` da fiel para avulso). Antes desse save,
anotar e ler pelo tutor recusavam. A fatia de seleção/tinta
mesclada não cobria a abertura: a prova dela semeava o PDF já no
estado (`RESULTADO-B11-SELECAO.md`).

## 2. Correção (mínima, no padrão fiel)

- Novo módulo puro `casca-real/pdf-grants-shim.mjs`: espelho do
  `createPdfGrants` (biblioteca/avulsos/`reiniciar`), sem I/O —
  quem concede já validou o caminho (diálogo do Rust,
  `casca_pdf_soltado_validar`, estado restaurado), como no handler
  fiel. Consulta síncrona no conjunto, como o `validPdf` do main.
- `shim-boot.mjs` ganha o conjunto vivo (perto do precedente
  `conjuntoXopp`) e os pontos de concessão espelham os handlers:
  `openPDF` concede avulso do caminho devolvido; `openDroppedPDF`
  concede avulso do validado; `courseLibrary` concede biblioteca
  do PDF configurado; `reiniciarConcessoesLeitor()` (o `reset`
  fiel sobre o estado corrente: biblioteca = PDF configurado +
  materiais do Livre, restaurados fora dela viram avulsos) roda
  no fim do boot e em cada ramo da troca de matéria.
- Consultores alimentados, sem tocar o `estudo-shim.mjs`:
  as duas listas `caminhosAutorizados` (lateral e estudo) somam
  `concessoesLeitor.autorizados()` ao fim da lista existente;
  `concedidosChatPdf12()` soma os avulsos do leitor aos `exact`
  da R4 (os dois chamadores — `pdf-page` e fundo de notebook —
  herdam). Monte da biblioteca do tutor inalterado.
- `scripts/gerar-shim-casca.mjs` embute o módulo novo (lista +
  regex de strip) e `casca.html` foi regenerado
  (CSP `sha256-EvxK…` → `sha256-xBPA…`, 3 ocorrências).
  `casca-real/src/` intocado (byte-fiel); nenhum Rust tocado.

DECISÃO nº 1 — registro do leitor separado do `chatpdf.rs`, não
reuso: visível **não** (interno, sem texto novo ao usuário). A fiel
tem dois registros com escopos distintos (leitor: memória, por
matéria, refeito no reset; chat: persistido, por sessão de
conversa, chave do `authorize` do envio). Jogar a abertura do
leitor no store da R4 faria o PDF aberto passar como anexado no
chat (a fiel recusa) e sobreviveria ao reset. O reuso correto é
o do desenho: avulsos do leitor somam nos `exact` ao lado das
concessões do chat, como o `resolveArgs` fiel.

DECISÃO nº 2 — biblioteca do tutor inalterada: visível **não**.
`bibliotecasPdf12()` segue montando a biblioteca de
`estado.pdfs` + config + livros (contrato da fatia 12); o P0 só
acrescenta os avulsos como `exact`. Consequência conhecida:
depois do save do painel, o aberto também aparece na biblioteca
(regra da pasta) — mais larga que a fiel, onde avulso nunca
libera a pasta. Apertar isso é o achado 5 (varredura real da
biblioteca), fora daqui.

DECISÃO nº 3 — `ler_pdf` (bytes do leitor) e `pdfPageLabels`
seguem sem gate: visível **não** (fora do P0). A fiel os gateia
com `validPdf` (`pdf-host.cjs:65-82`), mas o achado 2 é P1 próprio
e gatear agora mexeria no caminho de render de todo painel
restaurado. Fica como limite registrado, não como cobertura
alegada.

DECISÃO nº 4 — comparação por string no conjunto, canonicalização
só no resolver: visível **não**. As anotações comparam o caminho
do painel (a mesma string devolvida na abertura) e o tutor
canonicaliza no Rust; o `normalizeKey` (NFC/minúsculas) da fiel
não foi portado — no darwin do porte os dois lados partem da
mesma string concedida.

## 3. Prova (saídas reais)

Sonda pós-correção, mesmo cenário pré:

```
anotar solto-imediato: SALVOU items=1 ref=/fora/Solto.pdf
anotar dialogo-imediato: SALVOU items=2 ref=/fora2/Escolhido.pdf
tutor resolver args: [{"caminho":"/fora/Solto.pdf","biblioteca":["/iso/prova.pdf","/iso/prova.pdf"],"exatos":["/fora/Solto.pdf","/fora2/Escolhido.pdf"]}]
tutor resposta: [{"id":"probe-1","resultado":{"error":"document is not defined"}}]
```

O erro restante é o pdf.js pedindo DOM no Node — a autorização
passou (é provada nos argumentos do resolver).

Teste de regressão permanente
`tests/casca-b11-editor-p0-pdf-grants.test.mjs` (9 casos: semântica
do conjunto nos dois subconjuntos, reset, boot, solto→anota e
diálogo→anota imediatos, nunca-aberto recusado sem gravar,
tutor com os dois `exact` e irmão fora, nenhuma concessão de
chat nos fluxos, módulo embutido na casca gerada):

```
✔ P0: solto no leitor anota na hora, sem save do painel no meio (antes recusava annotUnauthorized)
✔ P0: aberto pelo diálogo anota na hora, sem save do painel no meio
✔ P0: caminho nunca aberto continua recusado e nada grava (a lista não afrouxa)
✔ P0: o tutor recebe solto e diálogo como exact (só eles, nunca a pasta) e sem PDF recusado
✔ P0: concessão do leitor não vira concessão de chat (nenhum casca_chat_pdf_conceder nos fluxos de abertura)
ℹ tests 9 · pass 9 · fail 0
```

Travas completas (trabalho de JS puro; nenhum arquivo Rust
tocado, logo sem cargo nesta fatia):

```
npm test               → ℹ tests 397 · pass 397 · fail 0
npm run check          → check: sintaxe ok em 195 arquivos.
npm run verify:fidelidade → ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

## 4. Limites

- Sem GUI Tauri nesta fatia: a prova é no boot real do shim em
  Node (o mesmo harness da R4), com o resolver/validação do Rust
  fakeados na semântica deles — os comandos Rust em si seguem
  cobertos pelos testes cargo existentes. Par de capturas
  mesmo-tamanho (fiel × porte, dois temas) para o fluxo
  abrir→anotar segue pendente: a nota no `PARIDADE.md` não leva
  caixa nova.
- Diálogo nativo segue o recorte B.2 (`casca_abrir_pdf` sintético
  quando há PDF configurado; sem diálogo real quando não há) —
  achado 8 da revisão, intocado. A concessão entra sobre o caminho
  que o comando devolve, qualquer que ele seja.
- `courseLibrary` concede só o PDF configurado (recorte atual);
  a biblioteca real por varredura de pasta é o achado 5.
- Drop no Livre continua sem a importação por cópia da fiel
  (`openDroppedPDF` do porte não tem o ramo Livre; a concessão de
  avulso vale nos dois modos) — divergência pré-existente.
- O reset do boot/troca não filtra existência dos restaurados
  (a fiel filtra com `fs.existsSync` no `reset`); no porte o
  restaurado já passou por abertura anterior, e caminho morto só
  autoriza, nunca lê (bytes e resolver tocam o disco).
- Fora do escopo, registrados na revisão: achado 2 (`ler_pdf` sem
  gate, P1), achado 4 (injeção de ref no save do estudo quando a
  ref vem vazia) — nenhum dos dois tocado aqui.
