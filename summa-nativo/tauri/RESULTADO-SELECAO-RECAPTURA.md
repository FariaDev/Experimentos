# RESULTADO — selecao-recaptura (frente de seleção: seed travado sem B.7, telas e validadores)

19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/selecao-recaptura`, branch `t3/selecao-recaptura`, base `cce99d9e`.
Sem subagentes, app aberto, captura ou dados reais; `casca-real/src`/`casca-real/*.mjs`, Rust, `casca.html`, `MODULO.txt`, allowlist, guarda, critérios, tolerâncias e workflow intocados; nenhuma sonda nova (reusa `leitor-sel`). PARIDADE segue `[~]` (não flipada). Commits sem `Co-Authored-By`.

## O que criou/mudou (só harness de captura + testes)

- **`scripts/par-telas/selecao-apoio.mjs`** (novo, 382 linhas): frente de seleção/Citar/⌘⇧N/Salvar/reabrir.
  - **Seed travado sem B.7**: `opcoesEstadoSelecao({lado, raiz, tema, instanteMs, opencodePath})` monta `mesa-limpa` (tarefa marcada sem texto → sem "Plano · agora"; revisão futura +30d/`due=0` → sem "Caderno 1"; `exams: []` → sem "Simulado"; `pdf-notes.json` `{"curso-b1": []}`; bounds 1191×763; PDF sintético com outline). `caminhoPdfSelecao` fixa o layout fiel raiz × porte `material/`.
  - **Tema/instante coerentes**: `validarEstadoSelecao` lê os arquivos gravados e exige `theme` claro/escuro conforme o tema, `uiLanguage=pt-BR`, bounds, curso "Curso B11 Sel", nenhuma tarefa pendente com texto, zero provas, zero revisões vencendo hoje (`diaCongelado`), `pdf-notes.json` vazio, PDF presente e linha sintética `Capitulo 1 Fundamentos - pagina fisica 1`, descritor da sessão (e `tutor-sessoes.json` do porte) com `started === instanteMs`, e ausência de `Plano · agora`/`Caderno 1`/`Simulado` na semente/PDF.
  - **Sete tempos/fotos** (`ESTADOS_SELECAO` = antes/selecao/citar/enviado/tinta-dialogo/tinta-salva/tinta-reaberta; `fotosSelecao`/`nomeFotoSelecao` → 7 × 2 lados × 2 temas = 28 nomes, conferidos contra `capturas-prova-b11sel/`).
  - **Validadores dos estados** (aceitam a forma fiel e a dos payloads da sonda; erro sempre nomeia `recebido`/`esperado`): `validarSelecaoAntes` (linha/zoom, sem seleção, sem "Plano · agora"/"Caderno 1"/"Simulado" no cabeçalho quando exposto), `validarSelecao` (trecho "Fundamentos" + botão Citar), `validarCitar` (rascunho com `> ` e `> (livro-outline.pdf, p. 1)`, sem bolha), `validarEnviado` (bolha com trecho e origem), `validarDialogoNotas` (diálogo aberto, quote "Fundamentos", campos/Salvar visíveis, lista ainda sem a observação), `validarTintaSalva`/`validarTintaReaberta` (cartão com observação, "Fundamentos", `p. 1`, `livro-outline.pdf`).
  - **Relógio**: `congelarRelogioEm`/`expressaoCongelarRelogio` (mesmo Proxy do `relogio-prova-renderer.mjs`; congela `Date.now`/`new Date()`/`Date()` no renderer da fiel), `estadoRelogioProvaNoLog`/`validarRelogioProvaCongelado` (exige `relogioProva "congelado=<instante>"`, recusa `inativo`/ausente nomeando `SUMMA_TAURI_FEATURES=prova-relogio`).
  - `EXPRESSAO_ESTADO_FIEL` (movida do roteiro; ganhou `planoAgora`, `cadernoTemItens`, `cadernoContagem`, `simuladoNoPlano`).
- **`scripts/par-estrutural.mjs`**: `congelarMainFiel(portaInspector, instanteMs = INSTANTE)` ganhou o instante opcional (compatível com os chamadores atuais) para congelar o main no mesmo instante do seed.
- **`scripts/capturar-153-b11sel.mjs`** (477 linhas): usa `opcoesEstadoSelecao`/`validarEstadoSelecao`; lança com `--inspect=<porta livre>` + `congelarMainFiel(porta, INSTANTE_MS)`, congela o renderer via CDP (`expressaoCongelarRelogio(INSTANTE_MS)`), valida os 7 estados antes de cada foto/gesto. Mesmas 7 fotos/5 vereditos e `estado-<tema>.json`.
- **`scripts/provar-tauri-b11sel.mjs`** (498 linhas): usa o mesmo seed/validadores; passa `SUMMA_NATIVO_RELOGIO_PROVA=String(INSTANTE_MS)` e confere no `desk.log` (`validarRelogioProvaCongelado`) em boot1 e boot2; reusa `SUMMA_NATIVO_LADO_PROVA: 'leitor-sel'`.
- **Testes**: `tests/selecao-recaptura.test.mjs` (novo, 8 testes: seed/hash nos dois temas, recusa de semente contaminada/tema/instante, 7 validadores formas fiel/porte + recusas, 28 fotos, log do relógio/proxy, fiação dos roteiros <500 linhas, `--seco` fiel×porte) e 1 teste novo em `tests/par-telas.test.mjs` (7 tempos/28 fotos/validadores).

## Citações 1.5.3:linha (casca-real/src byte-idêntica a desk/src, verify:fidelidade 673)

- Snapshot da seleção: `desk/src/pdf/reader-selection.mjs:14-37` (`.textLayer`/`.pdf-panel`, `range.toString()` normalizado, página/nome). Espelho `casca-real/src/pdf/reader-selection.mjs:14-37`.
- Citar: `desk/src/chat/chat-quote.mjs:64-71` (`pdfQuote`: origem `(${file}, p. ${pdf.page})`, teto 8000), `:148-186` (`insertQuote`: linhas `> ` no composer), `:207-216` (botão/`mousedown`/listeners). Espelho `casca-real/src/chat/chat-quote.mjs`.
- Diálogo/⌘⇧N/Salvar: `desk/src/pdf/pdf-notes.mjs:470-507` (`openPdfNotes` usa `selectionInfo()`), `:537-544` (⌘⇧N), `:601-633` (guarda de seleção); `:184-201` (`renderList`: cartão com tipo/página/material/trecho/observação). Espelho `casca-real/src/pdf/pdf-notes.mjs`.
- Persistência da anotação: `casca-real/src/study-data/annotations.cjs:121,324,330` (carimbos `Date.now()`) e shim `casca-real/estudo-shim.mjs:346,393-398,459-463` (lê/grava `pdf-notes.json`); relógio da prova congelado em `casca-real/relogio-prova-renderer.mjs:13-40` e `src-tauri/src/relogio_prova.rs:17-45` (feature `prova-relogio`).
- Seed sem B.7: `scripts/estado-travado/nucleo.mjs:270` (`mesa-limpa`), `:57` (`sementeRevisaoFutura` +30d), `:69` (`planoLimpo`), `:50` (`sementeRevisao`).

## Vermelho → verde (saídas reais)

Vermelho (base, antes do módulo), `node --test --test-reporter=spec tests/selecao-recaptura.test.mjs tests/par-telas.test.mjs`:

```text
✖ seleção: sete tempos, 28 fotos e validadores do par fiel/porte nos dois temas
✖ seed: mesa-limpa sem B.7 dá o mesmo hash nos dois lados, valida e muda com o instante
✖ seed: semente com Plano · agora/Caderno 1/Simulado B.7, tema ou instante errado é recusada
✖ validadores: os sete estados passam nas formas fiel e porte e recusam despejo vazio/errado
✖ fotos: sete tempos × dois lados × dois temas = 28 nomes presentes em capturas-prova-b11sel
✖ relógio: log congelado passa; inativo/ausente/instante errado falham citando prova-relogio
✖ roteiros b11sel: seed pelo módulo, relógio congelado e validadores; sonda leitor-sel reutilizada
  AssertionError [ERR_ASSERTION]: fiel: importa o apoio de seleção
✖ modo seco: b11sel monta o mesmo hash fiel×porte nos dois temas
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../scripts/par-telas/selecao-apoio.mjs'
ℹ tests 15 ℹ pass 7 ℹ fail 8
```

Verde (`node --test --test-reporter=spec tests/selecao-recaptura.test.mjs tests/par-telas.test.mjs tests/recaptura-roteiros.test.mjs tests/estado-par-captura.test.mjs tests/semente-estado-travado.test.mjs`): `ℹ tests 35 ℹ pass 35 ℹ fail 0` (inclui os 15 novos/ajustados). Modo seco real:
`SECO capturar-153-b11sel estado=mesa-limpa lado=fiel tema=claro hash=f69d959a6e01f16284be03db6cad49172c93d5398944a16dea075c844d77dcee divergente_recusado=true` e idem porte/escuro (sem PDF em disco no seco). Com o PDF real escrito no `semearRuntime`, o seed dos dois lados e dos dois temas dá `a4e5275b103eaa1f7b7f79d5e7c613509d768d34a23419f6d0a14fc8a190f879` (hash fora de tema).

## Gates (após a última edição)

- `git diff --check` → exit 0; `npm run check` → `check: sintaxe ok em 637 arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 154 declarações no módulo travado.`
- `npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (bash) → `ℹ tests 1926 ℹ suites 9 ℹ pass 1923 ℹ fail 0 ℹ skipped 3` (exit 0).
- `npm run test:tear` → `PASS test lateral-entrega ... 200/200 passed, 0 failed` (exit 0). Sem build/captura/Mac suite; Rust intocado (sem `cargo test`).

## Comandos da captura (orquestradora, um por vez)

Gate de relógio: build de prova local com a feature `prova-relogio` (não alterada). Ex.: `SUMMA_TAURI_FEATURES=prova-relogio scripts/build-macos-assinado.sh` (o `provar-tauri-b11sel` recopia o `.app` de `~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa.app`).

```sh
cd summa-nativo/tauri
node scripts/capturar-153-b11sel.mjs claro     # fiel 1.5.3 isolada (copia ref153 se ausente)
node scripts/provar-tauri-b11sel.mjs claro    # porte Tauri (bundle prova-relogio)
node scripts/capturar-153-b11sel.mjs escuro
node scripts/provar-tauri-b11sel.mjs escuro
# opcional: comparar pares PNG com o metadado do estado travado (o comparador exige o metadado)
# node scripts/comparar-capturas.mjs capturas-prova-b11sel/153-<tema>-<tempo>.png \
#   capturas-prova-b11sel/tauri-<tema>-<tempo>.png --estado capturas-prova-b11sel/estado-<tema>.json
```

Esperado por roteiro: `estado travado B11sel: hash=a4e5275b... (sem B.7; tema=...; instante=1797260400000)`, `relógio congelado da prova (porte): congelado=1797260400000` (ou `main da fiel congelado em 1797260400000`), `RESULTADO <tema> selecao=ok citar=ok envio=ok tinta=ok reaberta=ok` e `PROVA B11SEL ... APROVADA`; 28 PNGs em `capturas-prova-b11sel/` e `estado-<tema>.json` (gravado na foto `antes`) com `hashFiel=hashPorte=hashDeclarado=a4e5275b...` e `valido=true`. `SUMMA_INSTANTE_ESTADO_MS` sobrescreve o instante nos dois lados (seed, relógio fiel/porte e hash).

## Lacunas / bloqueios

- **Sem app/captura neste pedido**: o seed pós-boot real, as 28 fotos e o hash do metadado da orquestradora não foram exercitados aqui; a prova é unitária/modo seco + fiação. Se um estado real divergir do payload esperado, os validadores falham nomeando `recebido`/`esperado` (o que também é o objetivo).
- **Tinta/composição Ambitus real**: não implementada nem simulada; bloqueio externo (credencial válida do Lucas/OpenCode real, itens 12/14 do plano-14). A "tinta" desta frente é a anotação digitada em `pdf-notes.json`.
- **Fiel `new Date()` no main**: o main congela `Date.now` via inspector e o renderer congela `Date`/`Date.now`; `new Date()` no processo principal da fiel não é tocado (mesma limitação dos scripts `par-*`; não apareceu nos textos da seleção).
- **Hash do modo seco**: `--seco` não escreve o PDF, então o hash seco (`f69d...`) difere do hash real com PDF (`a4e5275b...`); os dois lados batem entre si em ambos.
- **PARIDADE**: `[~]` mantido; fechamento depende da captura/revisão do Duet e segue com a orquestradora.
