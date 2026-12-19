# RESULTADO — livros-recaptura (semente travada e telas da aba Livros sem B.7)

Branch `t3/livros-recaptura`, worktree `/Volumes/Hd 1tb/summa-slices/livros-recaptura`, base `be13ae52`.
Nada foi capturado nem aberto (captura fica com a orquestradora); `casca-real/src`, `casca-real/shim-*`,
`casca.html`, Rust, allowlist, `MODULO.txt`, guarda, critérios/tolerâncias, workflow e PARIDADE (`[~]`
continua) intocados. Sem `Co-Authored-By`; sem subagentes; nenhum dado real.

## SHA / CI

- **Código/CI:** `ac26c0d1901aabaf0591167769f1e5be0e5cd326` — run
  [`50458325467`](https://github.com/FariaDev/Experimentos/actions/runs/50458325467) (`summa-nativo-tauri-builds`),
  `headSha` conferido `ac26c0d1901aabaf0591167769f1e5be0e5cd326`, `conclusion: success`, 9/9 jobs `success`
  (confirmar SHA t3/*, checagem rápida linux/macos/windows, testes linux/macos/windows, dois monitores
  Linux, notificação Linux); sem instaladores/Mac suite. Este relatório vai em commit próprio `[skip ci]`.
- **Diff do app:** vazio — 0 arquivos em `casca-real/`, `casca.html` ou `src-tauri/`; `verify:fidelidade` 673.
  Os 12 arquivos deste commit são só harness/testes: `estado-travado/nucleo.mjs` (+204), `par-telas/livros-apoio.mjs`
  (novo conteúdo, +343), `par-telas/livros-estante.mjs`, `livros-leitura.mjs`, `livros-indice.mjs`, `livros-arxiv.mjs`
  (novos), `par-telas/index.mjs` (+8), `marcas.mjs`/`marcas-form.mjs` (migradas), `semente-estado-travado.mjs` (+4),
  `tests/par-telas.test.mjs` (ESPERADAS) e `tests/livros-recaptura.test.mjs` (novo, 9 testes).

## O que as cenas B.7 usavam (lido)

- `par-telas` só tinha `marcas`/`marcas-form` de Livros, sobre `plano-congelado` (plano com pendência →
  `Plano · agora`, `Simulado sintético B.7`, `semente-b7-*`, review com selo `Caderno 1`) e a fixture
  `fixtures-capturas/altura-linha/livros/a506f3df…` (PDF com cabeçalho "Livro sintetico B.7 - pagina N" e
  caixas do índice desalinhadas do PDF/ordem invertida). `livros-apoio.mjs` só cobria abrir o leitor e o popover Marcas.
- `capturar-153-b7.mjs`/`provar-tauri-b7.mjs` seguem em `plano-congelado` + fixture antiga;
  `capturar-153-b11f3.mjs`/`provar-tauri-b11f3.mjs` (B7#2/B7a) seguem em `revisao-b7a` (`planoLimpo` +
  `sementeRevisao` com as perguntas B.7) + `casca-claro/livros/a506f3df…` (id conferido em `:60`). Não tocados
  (lacuna registrada: B7#2 ainda tem semente B.7; reconferir antes da recaptura daquele item).

## O que foi criado

- `scripts/estado-travado/nucleo.mjs` — estado novo `livros-recaptura` em `NOMES_ESTADO_TRAVADO`: plano vazio
  (`{tasks:[],notes:'',exams:[],examDismissedOn:''}` → gatilho só "Plano", sem `· agora`/`Simulado ... B.7`),
  sem `review.json`/`review-schedule.json` (sem `Caderno 1`), `study-stats.json` congelado (timer `running:true`,
  120 s; `montarStoreStatsCongelado`/`textoStoreStatsCongelado` ganham 2º parâmetro default `semente-b7`,
  preservando os bytes antigos; aqui prefixo `semente-livros-*`) e o **livro sintético coerente** escrito
  nos dois lados por `escreverLivroRecaptura`: PDF de 12 páginas (gerador JS determinístico; título
  "Cálculo sintético — funções e limites - página N" em WinAnsi, sem "B.7"), `indice.json` v7 (7 seções, 3
  capítulos, 12 figuras, exercícios 1.2/2.1 em 3:3/7:3, respostas em 12, caixas top-down alinhadas às bases
  80/96/112/128/242 e ao `re S` da figura), `leitura.json` (pág. 1, `leuAte 1/1`, ativa), `marcas.json`
  (pág. 1 + trecho com o texto do passo 1 e nota), `tutor.json` fixo, `capa.png` 240×320 em gradiente; id =
  sha256 do PDF. Nada disso existe no app: `desk/livros-host.cjs:40-45,157` e
  `desk/src/livros/leitura-host.cjs:122-135` só leem `livros/`; `statistics.cjs:97-115,483-499` e
  `services.cjs:51-57` explicam o freshStore/show/batimento (timer congelado mantém o hash pós-boot).
- `scripts/par-telas/` — telas novas `livros-estante` (escopo `#livros-shelf`; cartão único, "Cap. 1 ·
  Capítulo 1 — Funções", 4%, Páginas 12/Capítulos 3, Continuar, "0 no Caderno", Adicionar livro, Paper do
  arXiv), `livros-leitura` (escopo `section.livros-leitor`; 1 · Capítulo 1 — Funções, p. 1 / 12, zoom 100%,
  Leitura ativa, canvas, 1 / 2, Revelar, Guardar trecho, Perguntar aqui), `livros-indice` (escopo popover
  `role=region` "Sumário"; 7 entradas com marcadores ●/2/3, páginas 1/2/3/5/6/9/12 e "Leu até a página 1, passo 1")
  e `livros-arxiv` (escopo `form.livros-arxiv`: rótulo, `#livros-arxiv-link` vazio e placeholder inteiro
  "Link ou número, como 1706.03762", Baixar, sem erro). `livros-apoio.mjs` ganhou os escopos, fluxos CDP da
  fiel e validadores por texto/aria/role que também recusam (em `contexto.todas`) `· agora`, `B.7`, `Plano
  sintético`, tarefas antigas, `Simulado sintético`, `semente-b7`, selo/rótulo `Caderno 1`; `marcas` e
  `marcas-form` passaram para `livros-recaptura` (mesmos validadores + recusa B.7).

## Vermelho → verde

- **Vermelho antes** (`node --test --test-reporter=spec tests/livros-recaptura.test.mjs`): `ℹ tests 9 ℹ pass 0
  ℹ fail 9` — telas `livros-estante`/`livros-leitura`/`livros-indice`/`livros-arxiv` ausentes, `livros-recaptura`
  inexistente (`NOMES_ESTADO_TRAVADO`/exportes), validadores/escopos ausentes.
- **Verde depois** (`tests/livros-recaptura.test.mjs tests/par-telas.test.mjs`): `ℹ tests 16 ℹ pass 16 ℹ fail 0`
  — hash fiel×porte igual nos dois temas em todas as telas, livro = sha256 do PDF, PDF real no pdf.js (12
  páginas, linhas dentro das caixas do índice, sem B.7), show+batimento reais (`statistics.cjs`) mantêm o
  hash, validadores aceitam a semente e recusam ausências/placeholder cortado/B.7/Caderno 1/Plano · agora.
- **Gates (árvore final `ac26c0d1`)**: `git diff --check` exit 0; `npm run check`: `check: sintaxe ok em 653
  arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 183 declarações no módulo
  travado.`; `npm test`: `tests 1973 / suites 9 / pass 1970 / fail 0 / skipped 3` (exit 0);
  `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3`; `npm run test:tear`:
  `200/200 passed, 0 failed (2400 steps)`. Sem Rust/`casca.html`/captura/Mac suite; relógio de prova intocado.

## Comandos da orquestradora (em `summa-nativo/tauri`)

```
export SUMMA153_REF_DESK=<ref153>   # padrão: /Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio>   # build de prova local; gate não alterado
node scripts/capturar-par-tela.mjs livros-estante claro; node scripts/capturar-par-tela.mjs livros-estante escuro
node scripts/capturar-par-tela.mjs livros-leitura claro; node scripts/capturar-par-tela.mjs livros-leitura escuro
node scripts/capturar-par-tela.mjs livros-indice claro; node scripts/capturar-par-tela.mjs livros-indice escuro
node scripts/capturar-par-tela.mjs livros-arxiv claro; node scripts/capturar-par-tela.mjs livros-arxiv escuro
# opcional (mesma semente, sem B.7): marcas e marcas-form nos dois temas
```
Cada comando monta `livros-recaptura` nos dois lados com `INSTANTE_CONGELADO_MS`, congela o relógio do
renderer e grava em `capturas-prova-altura-linha/` `<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs,
`<tela>-<tema>-estrutural.txt` e `<tela>-<tema>-estado.json`. `livros-estante` escopa `#livros-shelf`;
`livros-leitura` a `section.livros-leitor` (a coluna do tutor aparece na foto, fora do escopo estrutural);
`livros-indice` o popover "Sumário"; `livros-arxiv` o form.

## Citações 1.5.3 (arquivo:linha)

- Dados: `desk/src/livros/leitura-host.cjs:122-135` (`abertos`/`abrir` só lê `livros/<sha>/`),
  `desk/src/livros/marcas-host.mts:29-90` (`sanearMarcas`/texto do passo lido/`guardarTrecho`),
  `desk/livros-host.cjs:40-45,157` (`listarLivros`, sem semear), `desk/src/study-data/statistics.cjs:97-115`
  (`freshStore`), `:345` (`recordActivity`), `:483-499` (`recordLifecycle`), `desk/main.cjs:184,195`
  (hide/show), `desk/src/study-data/services.cjs:51-57` (`followCourse` inicia timer se parado).
- Estante/cartão: `desk/src/livros-estante.mjs:81-102` (`cartao`: h2, meta, progresso, achados, Continuar,
  "N no Caderno"), `:135-153` (`pintar`, Adicionar livro), `:157-172` (`formularioArxiv`, `:161`
  `placeholder=t('livros.arxiv.exemplo')`), `:99` (`livros.caderno`), `:215` (`atualizarEstante`).
- Leitor: `desk/src/livros/leitor.mjs:58-105` (controles/cab/barra/popovers), `:115-135` (`abrirLeitor` →
  `livrosAbrir`), `:230` (`p. n / total`), `:324-338` (`pintarSumario`: ●/capítulo/página), `:202-224`
  (contagem da seção, Guardar/Perguntar), `:375-378` (tema); `desk/src/livros/tutor-view.mjs:91,98` (aside
  "Tutor do livro").
- Placeholder/localização: `desk/src/locales/pt-BR.json:2846` (`livros.arxiv.exemplo`), `:2850-2852`
  (Páginas/Capítulos/semTexto), `:2886` (`livros.sumario`), `:2939` (`livros.caderno`);
  `livros-estante.css:53-57` (sem padding/letter-spacing no input arXiv).
- Sem Plano · agora/Caderno 1: `desk/src/study/study-plan.mjs:69-70`, `study-plan-view.mjs:81`;
  `desk/src/header-tabs.mjs:68-74`, `desk/src/generated/tabsview.core.js:411-413`.

## Lacunas / riscos

- Captura não rodada: coordenadas do porte vêm do par congelado de altura-linha (aba Livros `0.459,0.075`;
  botão do livro `0.300,0.903`; o botão agora é "Continuar" ~80 px, o clique cai dentro de [295..375]) e, em
  `livros-indice`, o clique no título `0.125,0.14` foi calculado do CSS (icon-btn 28 + gap 4 + padding 14/24
  + texto ~150 px → centro ~137/1100, y 98/700); se o WebKit medir outro, ajustar só `porte.ops`.
- Escopo estrutural de `livros-leitura` exclui a coluna do tutor (`.livros-tutor`); a foto da janela a mostra.
- Fixture antiga `a506f3df…`, `capturar-153-b7`/`provar-tauri-b7` e B7#2/B7a (`revisao-b7a`, perguntas B.7) não foram migrados (fora desta fatia; reconferir pendência textual antes da recaptura de B7#2).
- Sem telas novas para exercício/quiz/prova, "Ver os blocos" nem diálogo de importação (gestos/coordenadas novos); o índice fica coberto pelo Sumário e pelos dados/PDF coerentes. `livros-leitura`/`livros-indice` dependem de a fiel abrir o livro em ≤30 s e da sonda despejar com o DOM quieto (tutor fake nos dois lados).
- Item 8 segue `[~]`; captura/revisão/flip ficam com a orquestradora e o Duet.
