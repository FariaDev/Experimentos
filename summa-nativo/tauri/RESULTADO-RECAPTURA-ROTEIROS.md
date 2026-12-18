# RESULTADO — roteiros de recaptura sem semente (recaptura-roteiros)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`, branch
`t3/recaptura-roteiros`. Sem build, sem abrir app/fiel, sem rodar captura, sem
rede, sem dados reais, sem subagentes, sem stash, sem push, sem trailer;
`ESTADO.md`, `PARIDADE.md` e `casca-real/src` intocados; nenhuma tolerância ou
critério de comparação mudou; `node_modules` não foi copiado/instalado.

## Base e commits

- A branch estava em `4560cd2b` (`origin/summa-nativo/fase-1`), que tinha o
  módulo monolítico mas **não** tinha `scripts/estado-travado/MODULO.txt`, a
  guarda `scripts/guarda-sementes.mjs` nem a allowlist reduzida. Para cumprir o
  pedido (guarda passando, allowlist só diminuindo, presets no diretório do
  módulo), mesclei `origin/t3/sementes-relogio` (`3a650a00`) em **`6c82a50c`**,
  mantendo o ponto de entrada reexportador e portando ao núcleo os campos de
  boot (`CAMPOS_DE_BOOT`, `separarCamposDeBoot`) e o `page: 0` do plano
  congelado que vinham de `4560cd2b`.
- Implementação: **`a059071b`** — módulo/opções, esqueleto comum, roteiros,
  comparadores, allowlist e testes. Este RESULTADO entra no commit seguinte
  (hash na entrega).

## 1. Item → roteiro → estado travado → comandos

Todos os comandos abaixo são para rodar em `summa-nativo/tauri`, **um por
vez**, repetindo `claro` e `escuro` onde couber. O instante é
`INSTANTE_CONGELADO_MS` (ou `SUMMA_INSTANTE_ESTADO_MS` se a orquestradora
sobrescrever). O metadado do par fica no caminho indicado; os comparadores
exigem esse metadado (`--estado`/6º argumento ou `ESTADO_PAR_METADADOS`).

| Item | Roteiro fiel | Roteiro porte | Estado travado do módulo (preset + opções) | Comandos da recaptura | Metadado do par |
|---|---|---|---|---|---|
| R5MENU (menu nativo/atalhos) | `scripts/capturar-153-b11r5menu.mjs` | `scripts/provar-tauri-b11r5menu.mjs` | `mesa-limpa` + `semUiLanguage`, bounds 1191×763, PDF outline em `extrasEstado.pdfs`, `chatWidth/pdfSplit/passivityNotice` | `node scripts/capturar-153-b11r5menu.mjs <tema>` e `node scripts/provar-tauri-b11r5menu.mjs <tema>` | `capturas-prova-b11r5menu/estado-<tema>.json` |
| b11sel (Seleção de texto e tinta) | `scripts/capturar-153-b11sel.mjs` | `scripts/provar-tauri-b11sel.mjs` | `mesa-limpa`, bounds 1191×763, PDF outline, `pdfNotes: {"curso-b1": []}` | `node scripts/capturar-153-b11sel.mjs <tema>` e `node scripts/provar-tauri-b11sel.mjs <tema>` | `capturas-prova-b11sel/estado-<tema>.json` (gravado na foto `antes`, antes de salvar a nota) |
| b11f5 (Sidechat/passividade) | `scripts/capturar-153-b11f5.mjs` | `scripts/provar-tauri-b11f5.mjs` | `mesa-limpa` + `kindCurso: course`, `extrasCurso.study`, `passivityNotice`, bounds 1190×763 | `node scripts/capturar-153-b11f5.mjs lado <tema>` e `node scripts/provar-tauri-b11f5.mjs lado <tema>` (cenários `passividade`/`detach` usam a mesma sintaxe) | `~/Library/Caches/summa-nativo/casca-b11f5-prova/estado-<cenario>-<tema>.json` |
| b11f8 (Sidechat) | `scripts/capturar-153-b11f8.mjs` | `scripts/provar-tauri-b11f8.mjs` | `mesa-limpa` + `kindCurso: course`, `extrasCurso.study`, `passivityNotice`, flags de sidechat, bounds 1600×1020 | `node scripts/capturar-153-b11f8.mjs lado <tema>` e `node scripts/provar-tauri-b11f8.mjs lado <tema>` (também `detach`) | `capturas/estado-b11f8-<cenario>-<tema>.json` |
| b11f10 (Sidechat/rodada) | `scripts/capturar-153-b11f10.mjs` | `scripts/provar-tauri-b11f10.mjs` | `mesa-limpa` + `kindCurso: course`, `study.xopp` sintético, `passivityNotice` | `node scripts/capturar-153-b11f10.mjs passividade2 <tema>` e `node scripts/provar-tauri-b11f10.mjs passividade2 <tema>` (também `rodada`) | `capturas-prova-b11f10/estado-<cenario>-<tema>.json` |
| Aba Livros B.7 (estante/leitura/índice) | `scripts/capturar-153-b7.mjs` | `scripts/provar-tauri-b7.mjs` | `plano-congelado`, bounds 1100×700, `fixture {livros, notas}`, `pdfNotes: {"curso-b1": []}` | `B7_BASE=<base> B7_FIXTURE_DIR=<fixture> node scripts/capturar-153-b7.mjs <tema>` e `B7_BASE=<base> B7_FIXTURE_DIR=<fixture> node scripts/provar-tauri-b7.mjs livros <tema>` (também `plano`) | `$B7_BASE/estado-b7-<tema>.json` |
| B7#2 (indexar PDF/arXiv) | `scripts/capturar-153-b11f3.mjs estante` | `scripts/provar-tauri-b11f3.mjs importar` | `revisao-b7a`, fixture `livros` igual dos dois lados | rode antes `node scripts/provar-tauri-b11f3.mjs importar claro` (gera `casca-claro/livros`); depois `node scripts/capturar-153-b11f3.mjs estante <tema>` e `node scripts/provar-tauri-b11f3.mjs importar <tema>` | `$B11F3_BASE/estado-b7a-importar-<tema>.json` |
| B7a "vencendo hoje" / Caderno | `scripts/capturar-153-b11f3.mjs caderno` | `scripts/provar-tauri-b11f3.mjs caderno` | `revisao-b7a`, fixture `livros` igual dos dois lados | `node scripts/capturar-153-b11f3.mjs caderno <tema>` e `node scripts/provar-tauri-b11f3.mjs caderno <tema>` | `$B11F3_BASE/estado-b7a-caderno-<tema>.json` |
| Caderno e anotações | `scripts/capturar-153-caderno-anotacoes.mjs` | `scripts/provar-tauri-caderno-anotacoes.mjs` | `plano-congelado`, instante 15/12 14:32, `rotuloSessao: "Sessão de 15/12, 14:32"`, `fixture {livros, notas}`, xopp sintético | `node scripts/capturar-153-caderno-anotacoes.mjs <tema> todos` e `node scripts/provar-tauri-caderno-anotacoes.mjs <tema> todos` | `capturas-caderno-anotacoes/estado-<tema>-<estado>.json` |
| B9#8 fullscreen | `scripts/capturar-153-fullscreen.mjs` | `scripts/provar-tauri-b11f4.mjs fullscreen` | `mesa-limpa`, bounds 1100×700, `fixture {livros, notas}` | `node scripts/capturar-153-fullscreen.mjs <tema> capturas/153-fullscreen-<tema>.png` e `node scripts/provar-tauri-b11f4.mjs fullscreen <tema>` | `capturas/estado-fullscreen-<tema>.json` |

Comparadores (o metadado é obrigatório; par com hash divergente sai 1 com
`ERRO_ESTADO_TRAVADO` nomeando os dois hashes e sem gerar relatório/heatmap):

- PNG: `node scripts/comparar-capturas.mjs <fiel.png> <porte.png> --estado <metadado.json>`
- estrutura: `node scripts/estrutural-comparar.mjs <fiel.json> <porte.json> <relatorio.txt> [baseFiel] [basePorte] <metadado.json>`

Nenhum preset novo foi necessário: os presets existentes (`mesa-limpa`,
`plano-congelado`, `revisao-b7a`) servem a todos os itens. As opções que
faltavam entraram no núcleo do módulo (`scripts/estado-travado/nucleo.mjs`, já
listado em `MODULO.txt`): `semUiLanguage`, `kindCurso`, `extrasCurso`,
`rotuloSessao`, `fixture.notas` e cópia de fixture sem apagar a origem quando
origem=destino.

## 2. De onde vinha o estado antigo (base `4560cd2b`)

| Item | Semente antiga (arquivo:linha em `4560cd2b`) | Como ficou |
|---|---|---|
| R5MENU | `capturar-153-b11r5menu.mjs:65-91` e `provar-tauri-b11r5menu.mjs:57-81` (`semearRuntime` escrevia `config/desk/estado` inline, VIRGEM de idioma; shim antigo `semearRevisao` dava o selo "Caderno 1") | `mesa-limpa` com `semUiLanguage` no módulo; sem cópia de VIRGEM |
| b11sel | `capturar-153-b11sel.mjs:62-98` e `provar-tauri-b11sel.mjs:45-72` (`semearRuntime` inline; `pdf-notes.json` `{"curso-b1":[]}`) | `mesa-limpa` + `pdfNotes` no módulo |
| b11f5 | `capturar-153-b11f5.mjs:44-87` (inline) e `provar-tauri-b11f5.mjs:40,103` (cópia de `VIRGEM` + `estado.study/passivityNotice` inline) | `mesa-limpa` + `kindCurso`/`extrasCurso`/`extrasEstado`; sem VIRGEM |
| b11f8 | `capturar-153-b11f8.mjs:61-101` (inline) e `provar-tauri-b11f8.mjs:107-127` (`estadoSemente` inline) | `mesa-limpa` + opções no módulo; sem template |
| b11f10 | `capturar-153-b11f10.mjs:50-88` (inline) e `provar-tauri-b11f10.mjs:33,60` (cópia de `TEMPLATE` da fatia 8 + `estado.study` inline) | `mesa-limpa` + `study.xopp`/`passivityNotice`; sem template |
| B7 | `capturar-153-b7.mjs:39-109` (`planoSemeado()` + cópia de `PROVA_TAURI/livros`, `review/schedule/pdf-notes/study-stats` e `Notas`) e `provar-tauri-b7.mjs:40-52` (`semearConfigB7` inline) | `plano-congelado` + `fixture {livros, notas}` no módulo |
| B7#2 / B7a | `capturar-153-b11f3.mjs:45-59` e `provar-tauri-b11f3.mjs:33,82-90` já usavam `revisao-b7a`, mas com `Date.now()`/cópia condicional de `VIRGEM` e sem metadado (a semente antiga `scripts/semente-b11f3.mjs` foi absorvida pelo módulo) | `revisao-b7a` + `INSTANTE_CONGELADO_MS` + fixture `livros` declarada nos dois lados + metadado |
| Caderno e anotações | `capturar-153-caderno-anotacoes.mjs:48-125` (`planoSemeado()`, cópia de `TEMPLATE`/`livros`/`estudo`/`Notas`, sessão 15/12 14:32) e `provar-tauri-caderno-anotacoes.mjs:68-100` (`semearPorte` inline) | `plano-congelado` + `INSTANTE_CADERNO_MS`, `rotuloSessao` e `fixture` no módulo |
| B9#8 fullscreen | `capturar-153-fullscreen.mjs:37-104` (`planoSemeado()` + cópia de `PROVA_TAURI`) e `provar-tauri-b11f4.mjs:37,98` (cópia de `VIRGEM`) | `mesa-limpa` + `fixture` no módulo; `provar-tauri-b11f4` não copia mais VIRGEM |

## 3. O que mudou

- **Módulo** (`scripts/estado-travado/nucleo.mjs`, `scripts/semente-estado-travado.mjs`):
  opções novas acima; `planoCongelado` com `page: 0`; campos de boot
  preservados; `MODULO.txt` não precisou de linha nova (nenhum arquivo novo no
  diretório do módulo).
- **Esqueleto comum** (`scripts/estado-par-captura.mjs`, novo): `gravarEstadoLado`
  (confere o disco no momento da foto, grava o metadado do lado e recompõe
  `{estado, hashDeclarado, hashFiel, hashPorte, camposDeBoot, divergenciaBoot, valido}`),
  `validarMetadadoPar` (usado pelos dois comparadores; inclui divergência de
  campo de boot) e `executarModoSeco` (roda o roteiro sem app, monta o estado
  pelo módulo, confere no disco, exercita a recusa de um par divergente e, com
  `SUMMA_SECO_HASH_DIVERGENTE=1`, força a recusa nomeando os dois hashes).
- **18 roteiros migrados** (tabela 1): cada um tem `opcoesEstadoTravado(raiz,
  tema)` usado tanto na captura real quanto em `--seco`; sem semente inline,
  sem cópia de `VIRGEM`/`TEMPLATE`; foto grava metadado via `gravarEstadoLado`.
  Modo seco: `node scripts/<roteiro>.mjs <args> --seco`.
- **Comparadores**: `scripts/estrutural-comparar.mjs` e
  `scripts/comparar-capturas.mjs` validam o metadado por `validarMetadadoPar`
  antes de gerar relatório/heatmap; `comparar-capturas` aceita `--estado` ou
  `ESTADO_PAR_METADADOS` e imprime `estado/hashEstado/hashFiel/hashPorte`.
- **Allowlist**: `scripts/guarda-sementes-allowlist.json` **69 → 62** entradas
  (só remoções: `planoSemeado` de b7/caderno-anotacoes/fullscreen,
  `(nível do módulo)` de provar b11f10/b11f4/b11f5, `estadoSemente` de provar
  b11f8). Nenhuma entrada nova.
- **Testes novos**: `tests/estado-par-captura.test.mjs` (metadado dos dois
  lados, estado divergente falha nomeando hashes e comparador sem relatório,
  par válido imprime hash) e `tests/recaptura-roteiros.test.mjs` (todos os
  pares em `--seco`: mesmo hash fiel×porte, cada roteiro recusa par divergente;
  comportamento de `semUiLanguage`, `fixture {livros, notas}`, `kindCurso`,
  `extrasCurso`, `rotuloSessao`); `tests/comparar-capturas.test.mjs` ganhou os
  casos de metadado (válido, ausente, divergente).

## 4. Vermelho / verde

- **Vermelho real da guarda após a migração**: `npm run check` acusou 7
  entradas órfãs na allowlist (`planoSemeado` em b7/caderno-anotacoes/
  fullscreen; `(nível do módulo)` em provar b11f10/b11f4/b11f5; `estadoSemente`
  em provar b11f8) — removidas; nenhuma asserção de teste ou critério mudou.
- **Vermelho do modo seco**: `SUMMA_SECO_HASH_DIVERGENTE=1 node
  scripts/capturar-153-b11r5menu.mjs claro --seco` → exit 1,
  `ERRO_ESTADO_TRAVADO: ... hashDeclarado=097d... hash=e97d...` (nomeia os
  dois hashes). O mesmo vale para os 18 roteiros no teste novo.
- **Verde dirigido**: `node --test tests/recaptura-roteiros.test.mjs
  tests/estado-par-captura.test.mjs tests/semente-estado-travado.test.mjs
  tests/comparar-capturas.test.mjs` → `tests 31 / pass 31 / fail 0 / skipped 0`.
- **Verde dos pares em `--seco` (exemplos)**: R5MENU
  `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` nos dois
  lados; b11sel `12beee88549f9c436f70086aef96d850bee1ac734e809a63d2301d0680e278d5`;
  B7 `a1277edaad0aa7e58bfa44b3a858553b6fdf607b4fe16ba07261f5ff7418b7de`;
  B7#2/B7a `1e39a1485392ab3bba8a9edf6114412fdd5d935ef614b1480163d9793e0895a5`;
  caderno-anotacoes `06de0127afbb243ed8c487d25dd8821e87243827d2e45d0ae0040b81c1dee50a`;
  fullscreen `436a2d021ea148147da1d3c99409d118da3c061fe6f34540194427e1b18bceea`.

## 5. Gates (após a última edição de código)

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`):
  `tests 1121 / suites 9 / pass 1118 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 58792.480125`, `EXIT_TEST=0`.
- **`npm run check`**:
  `check: sintaxe ok em 419 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- **`npm run verify:fidelidade`**:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## 6. Lacunas

- **Sem build/app/captura** (por pedido): a prova é de módulo, modo seco e
  comparadores em processo Node; os 18 roteiros reais não foram exercitados
  contra Electron/Tauri. Em particular, os hashes reais pós-boot (fiel e
  porte) e a foto não foram produzidos aqui.
- **Fixture de livros/notas não versionada**: B7, fullscreen, caderno-anotacoes
  e B7#2/B7a continuam dependendo do asset histórico (`B7_FIXTURE_DIR`,
  `B7_SEED_DIR`, `B11F3_BASE/casca-claro/livros`). O módulo só o copia e o
  inclui no hash; o asset precisa existir na orquestradora (fora do repo).
  No modo seco sem o asset, o teste usa fixture sintética temporária.
- **Ordem de B7#2**: `capturar-153-b11f3.mjs estante` exige
  `casca-claro/livros` gerado por `provar-tauri-b11f3.mjs importar claro`
  (rodar o porte `importar claro` antes do par).
- **Projeção herdada**: `study`/`xopp`, `exam-rounds` (b11f10 `rodada`),
  `pending`/caderno (caderno-anotacoes pós-gesto) e `pdfs` não entram no
  `hashEstadoDados`; o metadado cobre a projeção de dados do módulo (plano,
  revisão, lojas, tutor, notas, livros). Em b11sel o metadado é gravado na foto
  `antes` (antes de salvar a nota); em b11f5 com `SUMMA_B11F5_RUNTIME_ORIGEM`
  o runtime é reusado e o metadado só é gravado quando há semente nova.
- **`capturar-153-b11sel.mjs` tem 553 linhas** (já tinha 558 antes; regra de
  <500 linhas não foi alcançada sem refatorar o roteiro inteiro).
- **Comparadores de phone/acessibilidade** (`comparar-phonepar`,
  `comparar-phone-sonda-fonte`, `comparar-acessmac`) não foram tocados nesta
  fatia (não são destes itens).
