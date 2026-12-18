# RESULTADO — projeção ampla do estado travado (projecao-ampla)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`, branch
`t3/projecao-ampla`, base `t3/recaptura-roteiros` `3db2f720`. Sem subagentes,
sem stash, sem push, sem trailer, sem build, sem abrir app/fiel, sem rodar
captura, sem rede, sem dados reais; `ESTADO.md`, `PARIDADE.md` e
`casca-real/src` intocados; `node_modules` não foi copiado/instalado. Arquivos
alterados ficaram abaixo de 500 linhas (`nucleo.mjs` 428, `projecao.mjs` 271,
`capturar-153-b11sel.mjs` 496).

## 1. Dado → preset/roteiro → projeção canônica

A projeção fiel×porte continua no núcleo (`scripts/estado-travado/nucleo.mjs`,
com os leitores canônicos em `scripts/estado-travado/projecao.mjs`, novo e
listado em `MODULO.txt`). Forma canônica: JSON com chaves ordenadas pelo
`hashEstadoDados`; binários por `{nome, sha256 dos bytes}` (caminho absoluto
não entra); arrays ordenados por forma estável; `null`/`[]` quando o dado não
existe dos dois lados.

| Arquivo (layout fiel / porte) | Campo na projeção | Presets/roteiros que gravam | Forma canônica |
|---|---|---|---|
| `desk.json` `courseStates[cid].study` / `estado.json` `study` | `study` | `mesa-limpa`+`extrasCurso`/`extrasEstado.study` (b11f5, b11f8, b11f10, roteiros); `semearRuntimeB11AmbitusGui` (porte) | `{title (trim), xopp: {nome, sha256}\|null}` |
| `.xopp` sob a raiz | `arquivosXopp` | b11f10 (fiel/porte), caderno-anotacoes (fiel/porte), `semearRuntimeB11AmbitusGui` | lista `{nome, sha256}` ordenada (cobre `.xopp` não referenciado no estado) |
| `desk.json` `courseStates[cid].pdfs` (ou `desk.pdfs` legado) / `estado.json` `pdfs` | `pdfs` | R5MENU e b11sel (fiel via `extrasCurso.pdfs`, porte via `extrasEstado.pdfs`); `montarRuntimeEstudoB1/B9`, B6/B7/G4, `presetB11f15Fiel`, `presetB11d2d3Fiel`, roteiros legados | lista `{arquivo:{nome,sha256}, page, zoom, rotation, scrollX, scrollY, invert, minimized}`; entrada sem `path` (painel vazio que a fiel grava no boot) não é dado; `cursoId` de semente não existe no schema pós-boot |
| `.pdf` sob a raiz | `arquivosPdf` | R5MENU, b11sel, B.9, B.6, fixtures de livros, `avulso/` do editor | lista `{nome, sha256}` ordenada |
| `exam-rounds/*.json` / `estudo/exam-rounds.json` | `examRounds` | b11f10 cenário `rodada` (fiel semeia arquivo; porte grava mapa em `estudo/`) | lista de registros (sem nome/chave de sessão) ordenada por JSON estável |
| `pending.json` (raiz nos dois) | `pending` | caderno-anotacoes (gesto `mandar-pagina` grava o caderno) | lista de entradas sem a chave de sessão; `notebooks[].caminho` → `arquivo:{nome,sha256}`; itens/refs/pdfs normalizados |
| `cards/<hash>.json` (fiel) / `estudo/cards.json` (porte) | `cards` | `presetB11followFiel`/`presetB11followPorte`, `semearRuntimeNotaMarkdown` | lista de cartões ordenada, sem `session` (caminho absoluto difere) |
| `chat-library.json` (fiel) / `estudo/chat-library.json` (porte) | `chatLibrary` | `presetB11r2Fiel`/`presetB11r2Porte` | lista ordenada de `{title, topic, favorite}` (chave de sessão fora) |
| lojas herdadas: `review.json`, `review-schedule.json`, `pdf-notes.json`, `study-stats.json`, `cards.json` legado, `tutor-sessoes.json`/descritor, `Notas/*.md`, `livros/`, `studyPlan` | `review`, `reviewSchedule`, `pdfNotes`, `studyStats`, `cards`, `tutorSessoes`, `notas`, `livrosDigest`, `studyPlan` | todos os presets do módulo | mantidas como estavam (cards fiel agora também lê `cards/` e normaliza para a mesma lista do porte) |

### Campos de boot da fiel

`CAMPOS_DE_BOOT` continua `['studyStats.meta.frozen']` (`desk/src/study-data/statistics.cjs:359`:
`recordActivity` do boot grava `false`; comentário no núcleo). Auditoria desta
fatia: `study`/`pdfs` são reescritos pelo save do boot fiel
(`desk/src/state.mjs:622` → `desk-state-host.cjs:42`), mas canonicalizam para
o mesmo valor do seed (título aparado, `minimized` default `false`, painel sem
`path` ignorado); `pending`, `exam-rounds`, `arquivosXopp` e `arquivosPdf` não
são gravados no boot. Nenhum campo novo mudou de valor no boot, então nada
entrou/saiu por exclusão silenciosa.

## 2. b11sel — metadado da foto `antes`

- O metadado continua gravado logo depois de `fotografar(antes)` e **antes**
  de qualquer gesto (seleção/Citar/Enviar/Salvar), nos dois lados
  (`capturar-153-b11sel.mjs`, `provar-tauri-b11sel.mjs`): o par compara o
  estado anterior à gravação da nota (`pdf-notes.json` ainda vazio).
- Correção necessária com a projeção ampla: o PDF da semente era escrito
  **depois** de `montarEstadoTravado`, e na fiel estava em `extrasEstado.pdfs`
  (`estado.json`, que a fiel não lê) em vez de `extrasCurso.pdfs`
  (`desk.courseStates[cid].pdfs`). Agora o PDF é escrito antes do
  `montarEstadoTravado` nos dois lados e a fiel semeia em `extrasCurso.pdfs`;
  o hash declarado cobre os bytes do PDF e o estado do disco no `antes` confere.
- O mesmo ajuste de PDF antes do hash e `extrasCurso.pdfs` foi aplicado ao
  R5MENU, que tinha o mesmo padrão de semente.
- `capturar-153-b11sel.mjs`: **553 → 496 linhas** (CDP mínimo extraído sem
  mudança de comportamento para `scripts/b11sel-cdp.mjs`, 62 linhas; a única
  mudança de comportamento é a ordem da semente/correção de `pdfs` acima).

### Roteiros ajustados para o hash declarado incluir a semente

- b11sel/R5MENU (fiel e porte): PDF escrito antes de `montarEstadoTravado`.
- b11f10 (fiel e porte): `.xopp` escrito antes de `montarEstadoTravado`; na
  fiel o `exam-rounds/` do cenário `rodada` também é escrito antes (sessão
  determinística `UUID_SESSAO_SINTETICA`), então o hash declarado cobre a rodada.
- caderno-anotacoes (fiel e porte): `.xopp` escrito antes de
  `montarEstadoTravado`; como o `pending.json` é criado pelo gesto real depois
  da semente, o metadado de cada foto usa `hashEstadoAtual` (novo export do
  módulo) para declarar o estado pós-gesto do disco — o par só fica válido se
  fiel e porte tiverem o mesmo hash pós-gesto (divergência de `pending`/caderno
  reprova). Na fiel o registro do `composer` passou para depois de
  `esperarPendenteNotebook`.
- b11f10 cenário `rodada` (fiel e porte): metadado usa `hashEstadoAtual` no fim
  do cenário, porque a rodada muda de `Tentando` para `Abandonada` durante o
  roteiro.

## 3. Hashes declarados — antes → depois

Presets do módulo (`montarEstadoTravado`, `INSTANTE_CONGELADO_MS`, fiel = porte):

| Preset | Antes | Depois |
|---|---|---|
| `mesa-limpa` | `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` | `419adb235f6564c4dd96cc0496b288f01bef89b6f696e3c09f49d4260a5bac62` |
| `plano-congelado` | `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568` | `15185ba1aa36322d5cdcd0c94b7f6c4ea449ff86ed24b3cf67405d4e87f85684` |
| `plano-congelado-vazio` | `53db15e59d4385c179cc2bf8be09b21cbf0e20187aec8c10bf9d553b1029ac21` | `dec8dbd489e0dbab28351eb4104ba72c972008e67741be29db0d4c61ee9509b7` |
| `revisao-b7a` | `6f9b4284d4264389794035ebc217dd0d38d901552797e5ce07e44aa0d74697db` | `1800a7129ea2760dc50047cac62c23754efa1a5722a5b8c116d8a4ce903f4422` |
| `plano-com-prova-b11f6` | `821ae8dd31d58bce9d5b204d93cfe6e99f529a2c5829d4bb82ec17c9f44d74b3` | `15aea5c817c2ab28e4ea6601f0d04e3b832791b39824f7f37b93e241f4637319` |

Pares dos roteiros (`--seco`, tema claro, mesmo hash fiel × porte; caderno usa
`INSTANTE_CADERNO_MS`):

| Par | Antes | Depois |
|---|---|---|
| R5MENU | `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` | `246ea1232ce423d9b427ad017c4b567f8c34f9b018f28a90854f8216232128da` |
| b11sel | `12beee88549f9c436f70086aef96d850bee1ac734e809a63d2301d0680e278d5` | `1f82d76fd6122230e35006b3d311473b8cb099dcf8c27a540060936a6ef28bdb` |
| b11f5 (lado) | `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` | `0581c6272cc12dceb55d5bc64d0b034567a7a54bb766cd6ecc0e3856351dcccd` |
| b11f8 (lado) | `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` | `0581c6272cc12dceb55d5bc64d0b034567a7a54bb766cd6ecc0e3856351dcccd` |
| b11f10 (passividade2) | `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639` | `58328f90783fbce9e43468738aa2ea3c40da3879734a97c598a3b98c81ebb446` |
| B7 (Livros) | `a1277edaad0aa7e58bfa44b3a858553b6fdf607b4fe16ba07261f5ff7418b7de` | `bd32d9ed876443a1029b13a999c54a7c5710cea9809cb3c4ac083e18e6d89fe9` |
| B7#2 / B7a | `1e39a1485392ab3bba8a9edf6114412fdd5d935ef614b1480163d9793e0895a5` | `8b66895478c0432f6135c84e00c4bfc3c21f6e59df9038fe7e8a99cf30b11cf5` |
| caderno-anotacoes | `06de0127afbb243ed8c487d25dd8821e87243827d2e45d0ae0040b81c1dee50a` | `19e77ff2893bd504d5bd4ba4ec252920b35db81d74d06306a23f8c1c2966c395` |
| fullscreen | `436a2d021ea148147da1d3c99409d118da3c061fe6f34540194427e1b18bceea` | `9c57582591130cca73a328acd64ecb1b20b8efdb4c5937e9633a4e738bfebb8f` |

## 4. Testes novos (`tests/projecao-ampla.test.mjs`, 6 testes)

Para `study/.xopp`, `pdfs/PDF`, `exam-rounds`, `pending/caderno`, `cards`/
`chat-library` e binários `.xopp`/`.pdf` não referenciados: mesmo dado nos dois
layouts dá o mesmo hash; alterar só um dado num lado muda o hash, o metadado
sai inválido e o comparador sai 1 com `ERRO_ESTADO_TRAVADO` nomeando os dois
hashes sem gerar RESULTADO; ordem de chaves (estudo, PDF, rodada, pending,
notebook, rótulos) não muda o hash. Também simula a reescrita de boot da fiel
para `pdfs` (`minimized:false` + painel sem `path`) conferindo o mesmo hash
declarado. `tests/recaptura-roteiros.test.mjs` ganhou o `study` equivalente no
porte do teste `kindCurso/extrasCurso` (agora `study` entra no hash).

## 5. Gates (após a última edição de código)

- **Vermelho dirigido (antes de ajustar o teste do módulo):** `node --test
  tests/semente-estado-travado.test.mjs tests/recaptura-roteiros.test.mjs
  tests/estado-par-captura.test.mjs` → 19 pass / 1 fail: o teste
  `kindCurso/extrasCurso` comparava fiel com `study` contra porte sem `study`
  e os hashes divergiram (`70bfaad8…` × `fcf990bf…`), provando que `study`
  agora entra na projeção; o porte do teste recebeu o `study` equivalente.
- **Verde dirigido:** `node --test tests/projecao-ampla.test.mjs
  tests/recaptura-roteiros.test.mjs tests/semente-estado-travado.test.mjs
  tests/estado-par-captura.test.mjs` → `tests 26 / pass 26 / fail 0 / skipped 0`.
- **`npm test` inteiro em bash:** `tests 1127 / suites 9 / pass 1124 / fail 0
  / cancelled 0 / skipped 3 / todo 0`, `duration_ms 40104.870708`,
  `EXIT_TEST=0`.
- **`npm run check`:** `check: sintaxe ok em 422 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  189 declarações no módulo travado.` (allowlist sem entrada nova; 62 → 62.)
- **`npm run verify:fidelidade`:** `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## 6. Lacunas

- **Sem build/app/captura** (por pedido): os 18 roteiros reais não foram
  exercitados contra Electron/Tauri; o pós-boot da fiel foi simulado em teste
  de unidade (reescrita de `pdfs`). Em particular, `b11sel` real pós-boot e o
  `antes` nos dois temas não foram produzidos aqui.
- **`pending`/caderno é pós-gesto**: o metadado de caderno-anotacoes declara o
  hash lido do disco no momento da foto (`hashEstadoAtual`) e não o hash da
  semente; divergência entre fiel e porte continua reprovando o par, mas o
  seed em si não é re-conferido naqueles três estados.
- **b11f10 `rodada`**: a fiel semeia `exam-rounds/` com `simulado-1` em
  `Tentando` e o porte abre a rodada pela UI; o metadado final usa o hash do
  disco (`hashEstadoAtual`) depois de `Abandonada`. Se o registro do porte
  divergir do da fiel (exame criado pela UI) o par será invalidado — não
  verificado com app nesta fatia.
- **B7#2 importar**: `provar-tauri-b11f3.mjs importar` adiciona livro em
  `livros/` durante o gesto; `livrosDigest` (já coberto) e `arquivosPdf`
  mudam em relação à semente declarada no fim do roteiro; o par real precisa
  de decisão de estado no momento da foto (não exercitado aqui).
- **Dados legados fora dos pares desta recaptura** não entraram na projeção
  (`free` workspace de B6/B9/pdf-escala, `activities`, `sidechats`,
  `mesa-backup`, `geogebra` pack, mensagens completas de sessão); ficam como
  estão na projeção herdada. `cards/` e `chat-library` foram normalizados
  porque são gravados por presets do módulo.
