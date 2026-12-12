# RESULTADO B.11 capturas-followup — pares visuais R1/R11/R8

Pares GUI 1.5.3 isolada × porte Tauri dos três comportamentos já
mesclados cuja pendência era só o par visual: diálogo "Fim do dia"
(R1), cartão de nota "Guardar" (R11) e imagem real do histórico do
tutor (R8). Dezesseis fotos (4 estados × 2 temas × 2 lados), todas
2382×1526, captura só da janela do app (`screencapture -l<windowId>`),
todas abertas e conferidas olhando. Lançamentos sempre isolados pela
guarda de `scripts/isolamento-captura.mjs`, com cópia isolada da 1.5.3
(HOME/TMPDIR/`--user-data-dir` temporários próprios) e matéria
sintética: a guarda exigiu "Estudo (B.1)" visível antes de qualquer
foto; nenhuma foto tem dado real, título de janela alheia ou desktop.

## Fotos (`capturas-prova-b11follow/`, com `*.png.log` ao lado)

| Caso | Tema | 1.5.3 isolada | Porte |
|---|---|---|---|
| R1 fim do dia | claro | `153-claro-fimdia.png` | `tauri-claro-fimdia.png` |
| R1 fim do dia | escuro | `153-escuro-fimdia.png` | `tauri-escuro-fimdia.png` |
| R11 nota pendente | claro | `153-claro-nota-pendente.png` | `tauri-claro-nota-pendente.png` |
| R11 nota pendente | escuro | `153-escuro-nota-pendente.png` | `tauri-escuro-nota-pendente.png` |
| R11 nota guardada | claro | `153-claro-nota-guardada.png` | `tauri-claro-nota-guardada.png` |
| R11 nota guardada | escuro | `153-escuro-nota-guardada.png` | `tauri-escuro-nota-guardada.png` |
| R8 histórico | claro | `153-claro-historico.png` | `tauri-claro-historico.png` |
| R8 histórico | escuro | `153-escuro-historico.png` | `tauri-escuro-historico.png` |

Conferência visual: nos dois lados e temas o diálogo "Encerrar por
hoje" traz os mesmos textos sintéticos; o cartão mostra "Nota
sugerida" com Guardar/Descartar e, após o clique real em Guardar,
"Guardada em Notas/Nota sintética da captura.md." + "Abrir no
Caderno"; o histórico pinta a página sintética marcada.

## Fluxos reais dos dois lados

### R1 — fim do dia

- Fiel: `desk/src/main.mjs:86` (menu More → `OpenEndDay`),
  `:95-97` (`openEndDay` → `$('#end-day-dialog').showModal()`),
  `:138` (submit grava via `window.desk.endDaySave`) →
  `desk/resume.cjs:27` (`FILENAME = 'resume.json'`, `<runtime>/resume.json`).
- Porte: `casca-real/shim-boot.mjs:3006` (`endDaySave` →
  `casca_retomada_gravar`) → `src-tauri/src/retomada.rs:37`
  (`resume.json` na pasta isolada). Sonda `sondarProvaFimPar`
  (`shim-boot.mjs:4613`) clica o item real do menu Mais opções e
  espera `#end-day-dialog` aberto.

### R11 — cartão Guardar

- Fiel: `desk/src/note-card-view.mjs:76` (botão `.note-save`
  "Guardar" → `window.desk.noteCardSave({id})`) →
  `desk/card-store.cjs:29,33` (`DIR = 'cards'`, chave
  `sha256(sessão)[:40]`; arquivo `<runtime>/cards/<chave>.json`).
- Porte: `casca-real/cartao-atividades-shim.mjs:217`
  (`criarMetodosCartaoAtividades`), `:833` (`cardSaveNote`) →
  `gravarNotaCurso` (`shim-boot.mjs:2448`) → comando
  `casca_curso_notas_criar` (`Notas/<título>.md`). Sonda
  `sondarProvaNotaPar` (`shim-boot.mjs:4647`) espera o cartão real
  `.note-card .note-save`; no modo `notaguard` clica Guardar de
  verdade e espera o estado guardado.

### R8 — imagem real do histórico

- Fiel: `desk/preload.cjs:433-437` (`historyMediaRead`),
  `desk/history-media-host.cjs:200-221` (`read` sobre o registro),
  `desk/src/history/history-media.mjs:307` (marcador
  `[data-history-media-id]` substituído pela `img.shot` pintada).
- Porte: `casca-real/midia-shim.mjs:242` (`historyMediaRead` →
  `casca_midia_historico_ler`); a imagem marcada entra pelo fake em
  `casca-real/tutor-fake.mjs:481` (injeta `images` no `tool_end` do
  `mesa_ler_pdf`). Sonda `sondarProvaHistPar` (`shim-boot.mjs:4674`)
  só declara ok com a imagem pintada (`naturalWidth > 0`).

Modos de prova novos na allowlist fechada do Rust
(`src-tauri/src/janela.rs:42`, antes do `openimagepar`, com a lista
de teste em `src-tauri/src/lib.rs:1663`): `fimpar`, `histpar`,
`notaguard`, `notapar`; despacho em `shim-boot.mjs:4714-4717`. A
semente do porte inclui `uiLanguage:'pt-BR'` (sem ela o locale do
sistema renderizava "End for today" e o par não era comparável).
Lado fiel dirigido por CDP (`scripts/capturar-153-b11follow.mjs`);
lado porte por `scripts/provar-tauri-b11follow.mjs` (semeia
sessões/cartões sob a guarda e espera o marcador no log da sonda).

## Achado que bloqueou o R11 do porte (corrigido no shim)

A fábrica do cartão capturava `deps.nucleos` no nascimento — a
semente do boot chama `obterCartaoB7()` antes de o ESM do renderer
publicar `__summaB7`, então o fallback vazio (`nucleos={}`) ficava
guardado para a sessão toda: `cardList` estourava
`undefined is not an object (evaluating 'nucleos.tutornotes.maxTitle')`
e o cartão pendente nunca pintava no porte (diagnóstico repetido em
todas as tentativas `notapar` antes do build 8). Correção mínima no
shim do host (nada em `casca-real/src/`): núcleos, `quizcard` e
`notesuggestion` resolvem preguiçosamente por Proxy em
`cartao-atividades-shim.mjs:223` — o mesmo padrão que a fatia 12 já
usava para os ajudantes — e `gravarNotaCurso` resolve `nucleosB7()`
na chamada (`shim-boot.mjs:2448`). É o comportamento pretendido
(usar os núcleos publicados), não mudança de produto; sem isto o par
R11 do porte não existe. Regressão em
`tests/casca-b11-followpar.test.mjs` ("fábrica nascida com nucleos
vazio resolve os núcleos publicados depois").

Reparos de sintaxe pré-existentes no HEAD mesclado (união de merge
em `8d75360`), sem os quais nada builda — só fecham a sintaxe, sem
tocar comportamento: `}` faltante após o `Ok(...)` de
`casca_exportar_chat` (`janela.rs:1026`) e vírgula faltante após
`casca_midia_historico_gravar` (`lib.rs:1427`).

## Comandos executados e saídas reais

Disco livre durante build/capturas: ~32,3M KiB
(`df -k` → 32.334.512 KiB), acima do piso de 26.214.400 KiB; nada de
`tmutil`.

- Build (direto, nunca embrulhado em `pesado.sh` externo; saída
  completa em arquivo, sem pipe):

  ```
  cd summa-nativo/tauri && scripts/build-macos-assinado.sh > /tmp/b11follow-build8.out 2>&1
  build=0
  ```

  Artefatos: `Summa Nativo Tauri.app` e
  `Summa Nativo Tauri_0.1.0_aarch64.dmg` (10,80 MiB) em
  `~/Library/Caches/summa-nativo/target-tauri/release/bundle/`.
  `casca.html` regenerada pelo build e commitada junto.

- Fiel isolada (8 capturas, logs `*.png.log`):

  ```
  node scripts/capturar-153-b11follow.mjs <fimdia|nota|historico> <claro|escuro> <foto1> [foto2]
  ```

- Porte (8 capturas, todas `exit=0` e marcador `sim` no `.png.log`):

  ```
  node scripts/provar-tauri-b11follow.mjs <fimpar|notapar|notaguard|histpar> <claro|escuro> <foto>
  ```

- Dimensões conferidas foto a foto (`sips`): 2382×1526 nas 16.

- Testes: `node --test tests/casca-b11-followpar.test.mjs` → 5/5;
  `node --test tests/casca-b11-r11-notecard.test.mjs
  tests/casca-b11-fatia15.test.mjs tests/casca-b11-openimage.test.mjs`
  junto ao followpar → 25/25 (a âncora regex da fatia 15 foi
  estendida com os quatro modos novos entre `exportpend` e
  `openimagepar`). `node --check` limpo nos dois scripts de captura,
  no shim, na fábrica do cartão e no teste novo.

## Limites honestos

- O título da conversa difere entre os lados (fiel: "Página marcada
  do guia" na nota, mensagem truncada no histórico; porte:
  "Conversa sintética da captura"): as sementes não são
  byte-idênticas. O elemento comparado — diálogo, cartão e imagem,
  com os mesmos textos — é o mesmo nos dois lados e temas.
- R8 fiel: a foto prova a imagem pintada no histórico, mas não isola
  qual semente a alimentou (descritor semeado × servidor fake; os
  dois foram semeados no roteiro fiel).
- Em `153-escuro-nota-pendente.png` a barra de título do sistema
  aparece clara sobre o conteúdo escuro; o conteúdo é o tema escuro
  nos dois lados.
- PARIDADE: nenhuma caixa virada nesta fatia — só a nota de proposta
  com os caminhos, ao fim das Notas R1/R11; a marca `[x]` segue do
  orquestrador no merge.
