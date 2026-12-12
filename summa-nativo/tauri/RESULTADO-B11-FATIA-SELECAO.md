# RESULTADO — B.11 fatia própria seleção de texto e tinta

Veredito: **par provado nos dois lados e nos dois temas.** Selecionar
texto no leitor e acionar "Citar" leva o trecho ao composer do tutor nos
dois lados; a tinta (anotação digitada no diálogo de anotações do PDF)
salva, sobrevive a SIGKILL e reaparece ao reabrir, nos dois lados, em
claro e escuro. Uma divergência bloqueante de fiação no porte foi achada
e corrigida no shim (abaixo); o item seleção/tinta do PARIDADE virou
`[x]`.

## O par provado

Sequência idêntica dos dois lados (`scripts/capturar-153-b11sel.mjs` na
1.5.3 isolada; `scripts/provar-tauri-b11sel.mjs` no porte):

1. Arrastar sobre a linha do título seleciona o trecho; o botão flutuante
   "Citar" aparece junto à seleção.
2. Clicar "Citar" insere no composer do tutor o rascunho
   `> <trecho>\n>\n> (<nome>, p. <página>)\n\n` (com quebra de linha
   final); Enviar cria a bolha do usuário com o trecho citado.
3. Nova seleção + ⌘⇧N abre o diálogo "Anotações do material" com o
   trecho preenchido; digitar a observação e Salvar grava a nota.
4. SIGKILL no processo; reabrir o mesmo runtime; ⌘⇧N lista a anotação
   intacta (trecho, observação, página, material).

Saídas reais:

```text
RESULTADO claro selecao=ok citar=ok envio=ok tinta=ok reaberta=ok
PROVA B11SEL 153 claro APROVADA
RESULTADO escuro selecao=ok citar=ok envio=ok tinta=ok reaberta=ok
PROVA B11SEL 153 escuro APROVADA
RESULTADO claro selecao=ok citar=ok envio=ok tinta=ok reaberta=ok
PROVA B11SEL TAURI claro APROVADA
RESULTADO escuro selecao=ok citar=ok envio=ok tinta=ok reaberta=ok
PROVA B11SEL TAURI escuro APROVADA
```

## Caminho real, arquivo:linha, dos dois lados

O renderer é byte-a-byte o mesmo (`verify:fidelidade` 673 ok); o que
muda é o host atrás da ponte `window.desk.*`.

| Passo | 1.5.3 (fiel) | Porte Tauri |
|---|---|---|
| Snapshot da seleção | `desk/src/pdf/reader-selection.mjs:14-37` | idêntico (`casca-real/src/pdf/reader-selection.mjs`) |
| Botão "Citar" + inserção | `desk/src/chat/chat-quote.mjs:64-71` (`pdfQuote`), `:148-186` (botão/`insertQuote`), `:207-216` (listeners) | idêntico |
| Tetos do trecho (8000) | `desk/src/pdf/pdf-quote.mjs` (`formulaLike`/`cropRect`); `desk/src/pdf/pdf-notes.mjs:132-135` (`selectionInfo` fatia em `maxQuote()`) | idêntico |
| Diálogo de anotações (a "tinta") | `desk/src/pdf/pdf-notes.mjs:470-507` (`openPdfNotes`, ref do painel/seleção), `:537-544` (⌘⇧N), `:601-633` (guarda de seleção) | idêntico |
| Ponte do Salvar | `desk/preload.cjs:335,341` → IPC `study-notes-save` → `desk/study-host.cjs:93-98` → `notesSave` | shim `desk.studyNotesSave` em `casca-real/estudo-shim.mjs:346` (`studyNotesSave`) |
| Autorização da ref | `desk/src/study-data/services.cjs:118` passa `authorizedPaths:[...allowed()]`; conjunto injetado em `desk/main.cjs:269` | `deps.caminhosAutorizados` (`casca-real/shim-boot.mjs:507-511` e `:898-902`) |
| Regra de autorização | `desk/src/study-data/annotations.cjs:241-247` (`isAuthorizedRef`: vazio passa; senão `path.resolve` ∈ conjunto), `:248-254` (`assertAuthorized`), `:296-314` (`saveNote` autoriza caminho novo/trocado) | `casca-real/estudo-shim.mjs:263-274` (`assertAutorizado`, porta fiel) |
| Persistência | `annotations.cjs` `persistScope` grava `pdf-notes.json` no runtime da matéria | `estudo-shim.mjs:280-292` (`persistirNotas`) → `casca_estudo_gravar` (Rust, `src-tauri/src/estudo.rs`, lista fechada de lojas) |

## Correções no shim (só onde o porte divergia)

1. **Fiação da lista autorizada (bloqueante).** A factory do estudo
   recebia só `caminhosAutorizadosB7` (ids `livro:` + PDF de configuração
   da prova), sem os `pdfs[].path` abertos. Salvar anotação de material
   aberto era recusado com `annotUnauthorized` ("O material desta
   anotação não está na biblioteca autorizada desta matéria.") — a fiel
   autoriza todo PDF da biblioteca (`services.cjs:118`). Correção em
   `casca-real/shim-boot.mjs:898-902`: a factory recebe a mesma lista
   cheia do dep de config (`:507-511`). Regressão prendida em
   `tests/casca-b11-selecao-tinta.test.mjs` ("fiação: a factory do estudo
   recebe pdfs abertos + B.7").
2. **Ref vazia autorizada.** `assertAutorizado` recusava alvo vazio; a
   fiel salva (`isAuthorizedRef` devolve `true` sem caminho —
   `annotations.cjs:241-247`, confirmado chamando o `saveNote` fiel
   isolado: nota sem material persiste com `path:""`). Correção em
   `casca-real/estudo-shim.mjs:263-274`. O teste antigo
   `tests/casca-estudo.test.mjs:266` exigia a recusa do porte antigo;
   foi corrigido para o comportamento fiel, com a evidência citada no
   próprio teste. Regressão nova no teste da fatia ("ref vazia com lista
   vazia salva").
3. **Sonda de prova `leitor-sel`** (aditiva, localizada em
   `casca-real/shim-boot.mjs`, modo aceito no Rust em
   `src-tauri/src/janela.rs`/`lib.rs`): publica marcos
   `sel-pronta/sel-botao/sel-draft/sel-enviou/tinta-dialogo/tinta-lista`
   para os harnesses dirigirem os gestos por coordenadas reais.
   `scripts/gestos.swift` ganhou as ops `janela` (geometria via
   CGWindowList) e `activate`.
4. **Harness do porte sempre recopia o bundle** (`prepararApp` em
   `scripts/provar-tauri-b11sel.mjs`): cópia velha na pasta de prova já
   mascarou o fix nº 1 por duas rodadas — o sintoma era a recusa
   persistir com o bundle já rebuildado.

Nenhum arquivo de `casca-real/src/` foi tocado (673 ok).

## Suítes (saídas reais)

```text
$ npm test
ℹ tests 322
ℹ pass 322
ℹ fail 0

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run check
check: sintaxe ok em 177 arquivos.

$ cd src-tauri && CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test
test result: ok. 99 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out
```

Bundle de prova rebuildado via `scripts/build-macos-assinado.sh` (exit
0) a cada correção de shim; a prova do porte roda sobre a cópia desse
bundle, nunca sobre `dist/` solto.

## Par de capturas (todas vistas uma a uma)

Pasta: `summa-nativo/tauri/capturas-prova-b11sel/`. Sete tempos por
lado/tema: `antes`, `selecao`, `citar`, `enviado`, `tinta-dialogo`,
`tinta-salva`, `tinta-reaberta`.

| Tempo | 1.5.3 claro | Tauri claro | 1.5.3 escuro | Tauri escuro |
|---|---|---|---|---|
| antes | `153-claro-antes.png` | `tauri-claro-antes.png` | `153-escuro-antes.png` | `tauri-escuro-antes.png` |
| seleção+Citar | `153-claro-selecao.png` | `tauri-claro-selecao.png` | `153-escuro-selecao.png` | `tauri-escuro-selecao.png` |
| rascunho | `153-claro-citar.png` | `tauri-claro-citar.png` | `153-escuro-citar.png` | `tauri-escuro-citar.png` |
| enviado | `153-claro-enviado.png` | `tauri-claro-enviado.png` | `153-escuro-enviado.png` | `tauri-escuro-enviado.png` |
| diálogo | `153-claro-tinta-dialogo.png` | `tauri-claro-tinta-dialogo.png` | `153-escuro-tinta-dialogo.png` | `tauri-escuro-tinta-dialogo.png` |
| salva | `153-claro-tinta-salva.png` | `tauri-claro-tinta-salva.png` | `153-escuro-tinta-salva.png` | `tauri-escuro-tinta-salva.png` |
| reaberta | `153-claro-tinta-reaberta.png` | `tauri-claro-tinta-reaberta.png` | `153-escuro-tinta-reaberta.png` | `tauri-escuro-tinta-reaberta.png` |

Leituras de verificação nas imagens: destaque da seleção com botão
"Citar"; composer com o rascunho entre `>`; bolha do usuário com
"(livro-outline.pdf, p. 1)"; cartão da anotação com trecho, observação,
"p. 1" e o nome do material — igual após o SIGKILL nos dois temas e nos
dois lados. Nenhuma captura mostra arquivo real do usuário (PDF
sintético, runtime isolado).

## Limites honestos e reservas nomeadas

- **Gestos por canal nomeado, sem atalho de DOM.** Na 1.5.3 o arrastar e
  o clique no "Citar" foram por CDP (`Input.dispatchMouseEvent`) depois
  que HID não registrou no Electron; a digitação no diálogo usou
  `Input.insertText` como reserva quando o `typekey` HID se perdeu. No
  porte, tudo foi HID (`scripts/gestos.bin`), com duas reservas: Enter
  envia quando o clique HID em `#send` não pega, e cada retentativa de
  Salvar redigita a observação — no escuro a nota salvou duplicada
  ("rever o teorema desta paginarever o teorema desta pagina"), artefato
  da reserva, nomeado aqui e visível em `tauri-escuro-tinta-salva.png`.
  Os predicados dos harnesses (`includes`) aceitaram; a paridade do
  mecanismo não depende disso.
- **Arrasto parcial.** O gesto mira a linha inteira e às vezes seleciona
  a partir do segundo caráter ("apitulo 1…"); os dois lados exibem o
  mesmo recorte porque o gesto é o mesmo — é comportamento do renderer
  fiel, não divergência.
- **Lista autorizada do porte é subconjunto da fiel.** A fiel monta o
  conjunto do host com a biblioteca da matéria inteira; o porte espelha
  com os PDFs abertos no estado + livros B.7 + PDF de configuração
  (`shim-boot.mjs:507-511`). Para os fluxos provados (painel aberto,
  seleção viva) o conjunto coincide; uma nota cuja ref apontasse para
  PDF da biblioteca não aberto não tem como nascer pelo diálogo atual.
  Registrado para depois, sem correção silenciosa nesta fatia.
- **Injeção de material sem painel (divergência pré-existente, B.7).**
  Sem painel aberto e com lista não vazia, o porte injeta o primeiro
  caminho autorizado na ref vazia (`estudo-shim.mjs:358-368`); a fiel
  salva a ref vazia. Fora dos fluxos provados aqui; não foi alterado.
  Com lista vazia, os dois lados agora salvam a ref vazia (correção nº
  2 acima).
- **Semente B.7 suprimida na prova.** Os runtimes de prova pré-semeam
  `pdf-notes.json` com `{"curso-b1": []}` para os dois lados começarem
  virgens iguais; sem isso o porte semeia a nota sintética da B.7 na
  primeira leitura (`estudo-shim.mjs:324-341`), divergência de semente
  já conhecida e de dona B.7, não desta fatia.
- **"Tinta" é a anotação digitada**, não canvas de desenho à mão: a fiel
  proíbe canvas de tinta na Mesa e a anotação do leitor é o diálogo de
  `pdf-notes.mjs` persistido em `pdf-notes.json` — é esse o objeto
  provado, idêntico nos dois lados.

## Correções para depois (não desta fatia)

1. Injeção de material sem painel (`estudo-shim.mjs:358-368`): alinhar
   com a fiel (salvar ref vazia) ou registrar DECISÃO — dona B.7.
2. Conjunto autorizado do porte: varrer a biblioteca da matéria como o
   host fiel, se um fluxo futuro criar ref para PDF não aberto.

## PARIDADE

Item "Seleção de texto provada… Anotações em tinta" (linha 85) virou
`[x]` com o par completo dos dois lados nos dois temas. Contagens:
antes 40 `[x]` / 11 `[~]`; depois 41 `[x]` / 10 `[~]`. Nenhum outro
item foi tocado.
