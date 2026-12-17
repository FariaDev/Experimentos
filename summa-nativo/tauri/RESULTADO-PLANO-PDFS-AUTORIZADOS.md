# Resultado — plano-pdfs-autorizados (16/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/plano-pdfs-autorizados`, branch
`t3/plano-pdfs-autorizados`, base fase-1 `5787f815`.

## Origem do `allowed` na fiel

- `~/Developer/summa/desk/src/boot-host.mts:132-133`: `loadBootState` cria
  `const allowed=new Set<string>()` e `const pdfGrants=createPdfGrants({allowed})`;
  o mesmo `allowed` sai no `BootStart` (`:142`) e é entregue ao
  `createCourseStateHost` (`:231`) e ao `createDeskStateHost`
  (`main.cjs:233`).
- Quem popula `allowed` é o `pdfGrants` (`desk/pdf-grants.cjs:57-107`):
  - `desk-state-host.cjs:233` (`initialData`): `pdfGrants.reset(libraryPaths,
    readerPaths)`; `library` é `freeWorkspace.materials` na Livre ou
    `withPdfFolders(live.course, courseLibrary(live.course))` na matéria
    (`course-state-host.cjs:230`), e `readerPaths` são os `live.state.pdfs`
    com `p?.path && fs.existsSync(p.path)` (`course-state-host.cjs:233`).
  - `pdfGrants.addLibrary`: `pdf-host.cjs:39` (`course-library`),
    `free-host.cjs:92` (`course-save-material`), `main.cjs:258` (`grant` do
    PDF gerado da rodada sem dicas).
  - `pdfGrants.addSingle`: `pdf-host.cjs:22` (`open-pdf`) e `pdf-host.cjs:49`
    (`open-dropped-pdf` fora da Livre).
- `desk/desk-state-host.cjs:42`: no `save`, `studyPlan` é
  `value?.studyPlan===undefined ? live.state.studyPlan :
  sanitizeStudyPlan(value.studyPlan,{allowed})`. Ou seja, `allowed` é o
  conjunto exato do leitor (biblioteca da matéria/Livre + painéis
  restaurados + avulsos/concedidos), não o `value.pdfs` que chega no save.
- `desk/src/study/study-plan.mjs:267` (`sanitizeStudyPlan(value,{allowed}={})`)
  e `:298-307` (`sanitizeTask`): `pdf` é cortado no teto; `linked = pdf !== ''
  && (!allowed || allowed.has(pdf))`; quando o PDF não está em `allowed`, o
  link some (`pdf: ''`) e `page` vira `0`, mas a tarefa permanece.
- Outros pontos que a fiel chama o saneador sem `allowed` (mantidos assim):
  `desk/desk-state-sanitize.cjs:86` (leitura de `sanitizeCourseState`/
  `sanitizeState`) e `desk/no-hints-host.cjs:34` (`eligible`, procura da prova
  para abrir a rodada sem dicas).

## O que mudou no porte

- `casca-real/shim-boot.mjs`:
  - `pdfsAutorizadosLeitor()` (`:2728-2740`) monta um `Set` exato com
    `concessoesLeitor.autorizados()` (espelho do `pdfGrants`: biblioteca +
    avulsos), os caminhos de `estadoEmMemoria.pdfs` (painéis da matéria) e
    `configCasca.pdf` (PDF de partida/biblioteca), sem normalizar caminho.
  - `save` (`:4421-4449`) captura `const allowed = pdfsAutorizadosLeitor()`
    antes do merge de `estado` (`value.pdfs` do save não autoriza nada) e usa
    `sanitizeStudyPlan(estado.studyPlan, {allowed})` quando `studyPlan` está
    presente; ausente mantém `antesDoSave.studyPlan` (sem re-sanesar, como a
    fiel).
  - As chamadas de leitura do disco permanecem sem `{allowed}`
    (`sanitizarLeitorRestaurado` `:551`, `dadosIniciais` `:566`, recarga de
    backup `:5547`), espelhando `desk-state-sanitize.cjs:86`.
- `casca-real/estudo-shim.mjs`:
  - importa `sanitizeStudyPlan` de `./src/study/study-plan.mjs` (`:14`);
  - `abrirRodada` (`:1945`, o `eligible + start` fiel) sanea
    `sanitizeStudyPlan(deps.planoAtual?.() || {exams: []})` sem `{allowed}`,
    espelhando `desk/no-hints-host.cjs:34`.
- `casca.html`: escrito apenas pelo gerador `node scripts/gerar-shim-casca.mjs`.
- `tests/casca-plano-pdfs-autorizados.test.mjs` (novo): 4 testes
  comportamentais.

## Vermelho → verde

- **Vermelho (teste novo antes do produto)**:
  `node --test tests/casca-plano-pdfs-autorizados.test.mjs` →
  `ℹ tests 4`, `ℹ pass 1`, `ℹ fail 3`:
  1. `save` mantinha `pdf: '/cofre/NuncaAberto.pdf', page: 5` na tarefa não
     autorizada (esperado `pdf: '', page: 0`);
  2. `save` com PDF novo só em `value.pdfs` mantinha o link não autorizado no
     plano;
  3. `abrirRodada` sem dicas aceitava prova com data inválida (`2026-02-30`)
     em vez de recusar como o `sanitizeStudyPlan` sem `allowed` da fiel.
- **Verde**:
  - `node --test tests/casca-plano-pdfs-autorizados.test.mjs` →
    `ℹ tests 4`, `ℹ pass 4`, `ℹ fail 0`; cobre: leitura do disco mantém o PDF
    do plano e save ausente mantém o atual; save com PDF da biblioteca e PDF
    concedido pelo diálogo mantém os dois e limpa o link do não autorizado
    (`pdf: '', page: 0`, tarefa fica); PDF que só chega em `value.pdfs` não
    vira autorizado; `abrirRodada` recusa prova inválida e abre prova válida.
  - Fatia + adjacentes (`casca-plano-pdfs-autorizados`, `casca-estudo`,
    `casca-prova-b11`, `casca-boot-catalogo`, `casca-b11-editor-p0-pdf-grants`,
    `casca-b11-editor-p1-recheck`, `casca-b11-editor-p2`, `casca-shim`,
    `casca-shim-bloco`): `ℹ tests 90`, `ℹ pass 90`, `ℹ fail 0`.
  - `bash -c 'npm test'` inteiro: `ℹ tests 1007`, `ℹ suites 9`,
    `ℹ pass 1004`, `ℹ fail 0`, `ℹ skipped 3` (duração 132,9 s).

## Gates

- `npm run check`: `check: sintaxe ok em 392 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador: primeira passagem após a edição trocou o CSP
  `sha256-iv7VqzhL2yXkqbduirv0AamUbTcppMdz1DyRlAuTQxo=` →
  `sha256-PDwqGmcR47LcJt72PXsPSltJ89FPk/Y8/IsBc6zZ4ss=` (3 ocorrências); as
  duas passagens seguintes: `gerar-shim-casca: shim inalterado
  (sha256-PDwqGmcR47LcJt72PXsPSltJ89FPk/Y8/IsBc6zZ4ss=)`.
  `shasum -a 256 casca.html` = `4cbd4557788991c9af088e0ef2a3aae4b38f75c9fd58cb2d2c8e1c1af44d7342`.
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config
  '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}'
  --bundles app`): o prebuild registrou `copiar-pdfjs: cmaps, standard_fonts e
  wasm em public/pdfjs-dist/...` e `gerar-shim-casca: shim inalterado
  (sha256-PDwqGmcR47LcJt72PXsPSltJ89FPk/Y8/IsBc6zZ4ss=)`; terminou sem erro
  com `Finished release profile [optimized] target(s) in 7m 41s`, assinatura
  com a identidade "Learning Canvas Code Signing" e `Finished 1 bundle at:
  .../Summa.app (25.73 MiB)`. Cópia própria em pasta temporária
  (`plano-pdfs-autorizados-app/Summa.app`, 26M; md5 do binário
  `7c9f68c0d7f37367e6ba111ebe14f995`), removida depois do `test:janela`.
- `npm run test:janela` com essa cópia (`SUMMA_TESTE_BIN` e
  `SUMMA_TESTE_SAIDA` em pasta temporária; `scripts/isolamento-captura.mjs`
  guarda cada abertura): `10/10 casos passaram em 47.2 s` —
  `boot-eventos`, `primeira-pagina`, `salto-impressa-700`,
  `busca-contador`, `chat-formulas`, `geogebra-carregado`, `tema-claro`,
  `casca-livre`, `casca-curso`, `tema-escuro`.

## Lacunas / observações

- O porte não replica o filtro `fs.existsSync` do `reset` fiel para painéis
  restaurados (`course-state-host.cjs:233`): na webview não há `existsSync`
  síncrono; `pdfsAutorizadosLeitor` considera os caminhos dos painéis em
  memória e `configCasca.pdf`, como o portão do leitor do porte já fazia.
  PDFs salvos na Livre (`freeSaveMaterial`) entram por `estadoEmMemoria.pdfs`
  (a fiel os repovoa no `initialData`), sem mudar a regra de origem.
- Fora do escopo desta fatia: o `save` do porte ainda não filtra `value.pdfs`
  contra `allowed` (a fiel filtra em `desk-state-host.cjs:40`) nem reproduz
  todos os outros saneamentos do host fiel; só o `studyPlan` foi pedido.
- Nenhuma captura nova da fiel nem `opencode serve` real foi usada; os testes
  são no shim real com invoke fake e o `test:janela` usa o serve fake isolado
  (`SUMMA_NATIVO_SEM_REDE=1` pelo `scripts/isolamento-captura.mjs`).

## Isolamento / limpeza

- `test:janela` abre o app pelo harness com `scripts/isolamento-captura.mjs`
  (base temporária, `HOME`/`TMPDIR`/pasta da casca isolados).
- `~/.local/share/opencode/auth.json` por `stat` depois: **2316 bytes, mtime_ns
  1789229617905086667** (idêntico ao valor já registrado; não foi tocado).
- Nenhum processo da fatia vivo (`summa-nativo-tauri`/janela/testes); cópia
  temporária do `.app` e saída do `test:janela` removidas; `git status` limpo
  após o commit local.
- Disco final `/` (16/12/2026 22:56 BRT): **45.476.188 KiB livres** (≥ 15 GB).
- Progresso 16/12/2026 22:56 BRT: implementação, vermelho/verde, testes,
  check, fidelidade, gerador, build `.app` e `test:janela` 10/10 concluídos.
