# RESULTADO — dívida B de sementes, lote B (divida-sementes-b)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/divida-sementes-b`, branch
`t3/divida-sementes-b`, base `t3/guarda-sementes-ci` `04f5b62e`.
Sem build, sem abrir app/fiel, sem recapturar, sem push, sem stash, sem
subagentes, sem trailer; `ESTADO.md`, `PARIDADE.md`, `casca-real/` e scripts
fora do lote intocados. `node_modules` copiado com `rsync -a` da fase-1
(layout achatado).

## 1. O que saiu e o que entrou, por arquivo

Nada do módulo travado acima do fim foi reordenado ou editado: os presets
novos foram acrescentados no fim de `scripts/semente-estado-travado.mjs`
(498 → 791 linhas; +24 declarações, 53 → 77 no módulo). Todos os presets
recebem instante por parâmetro (`inicioSessao`, `instanteMs` ou `agoraIso`) e
reutilizam `escreverSementeMesaLimpa`/`planoLimpo`/`sementeRevisaoFutura`
quando o dado é a mesa limpa. Cada script foi trocado pelo preset e o código
inline de semente foi apagado (imports/constantes órfãos também).

| Arquivo | Entrada removida da allowlist | Saiu do script | Preset/função do módulo |
|---|---|---|---|
| `scripts/capturar-153-b11attach.mjs` | `semear` | `semear` inline (config em `userDataDir`, `pi-<epoch>.jsonl`, vault/Summa, anexo dir) e o `desk.json` por tema de `fotografarTema`; geração do PDF do anexo ficou no roteiro | `presetB11attachFiel`, `definirTemaB11attachFiel` |
| `scripts/provar-tauri-b11attach.mjs` | `semear` | `semear` inline (config, mesa limpa, estado, tutor, anexo dir) e a reescrita de tema do `estado.json`; geração do anexo ficou em `gerarAnexo` | `presetB11attachPorte`, `definirTemaB11attachPorte` |
| `scripts/capturar-153-exportwhere.mjs` | `semear` | `semear` inline (config em `userDataDir`, sessão vazia, `desk.json`, `desk-ui.json`) e o `desk.json` por tema | `presetExportwhereFiel`, `definirTemaExportwhereFiel` |
| `scripts/provar-tauri-exportwhere.mjs` | `semear` | `semear` inline (config, `escreverSementeMesaLimpa`, estado, tutor) | `presetExportwherePorte` |
| `scripts/capturar-153-openimage.mjs` | `semear` | `semear` inline (config, sessão, `desk-ui.json`, `learning/saida/`) e o `desk.json` por tema | `presetOpenimageFiel`, `definirTemaOpenimageFiel` |
| `scripts/provar-tauri-openimage.mjs` | `semear` | `semear` inline (config, mesa limpa, estado, tutor, `saida/`); geração do PNG ficou em `gerarPng` | `presetOpenimagePorte` |
| `scripts/capturar-153-r3par.mjs` | `semear` | `semear` inline, `bytesPdfSintetico` e o reset/`mesa-backup.json`/`desk.json` por tema | `presetR3parFiel`, `prepararTemaR3parFiel` |
| `scripts/provar-tauri-r3par.mjs` | `semear` | `semear` inline, `bytesPdfSintetico` e o reset/`mesa-backup.json` por tema | `presetR3parPorte`, `prepararTemaR3parPorte` |
| `scripts/capturar-153-b11d2d3.mjs` | `semearRuntime` | `semearRuntime` inline (config/desk/sessão nativa, PDF da aula livre, `workspace.json` v2); a criação da conversa nativa segue na biblioteca fiel via callback `criarSessao`; `agoraIso` entra por parâmetro | `presetB11d2d3Fiel` |
| `scripts/provar-tauri-b11d23phone.mjs` | `semear` | `semear` inline (mesmo estado do exportwhere porte) | `presetB11d23phonePorte` |

Bytes preservados propositalmente: `config.json` em `JSON.stringify(obj, null,
1)` sem `\n` (fiel em `userDataDir`, porte em `runtime/`), `estado.json` e
`desk.json` compactos (exceto reescrita de tema do b11attach porte, também em
indent 1 sem `\n`), `review.json`/`review-schedule.json` com indent 1 + `\n`
via `escreverSementeMesaLimpa`, `tutor-sessoes.json` compacto com
`counter:2`/sessão única, `mesa-backup.json` indent 1 + `\n`, `workspace.json`
e `desk.json` do b11d2d3/b11attach com indent 2 + `\n`, `desk-ui.json`
compacto, PDFs sintéticos do r3par com os mesmos bytes (movidos para o
módulo), `pi-<epoch>.jsonl` vazio. `b11d23phone` e `exportwhere` porte
compartilham o mesmo preset interno de mesa limpa e produzem a mesma árvore e
o mesmo hash.

## 2. Allowlist

- Antes: **112** entradas.
- Removidas: **10** (as 10 entradas do lote, uma por arquivo).
- Depois: **102** entradas, todas conferindo (`guarda-sementes: ok — nenhuma
  semente fora de scripts/semente-estado-travado.mjs; 102 entrada(s) na
  allowlist conferem; 77 declarações no módulo travado.`).

## 3. Prova byte a byte (fixture gerada antes da mudança)

Antes de editar os scripts, `tests/fixtures/sementes-lote-b/*.json` (10
arquivos) foi gerado executando o **código antigo** (cópias temporárias dos
scripts em `scripts/`, com retorno antecipado só depois da escrita de estado
por tema para não lançar app/CDP) em base temporária. O fixture guarda
`dirs` e `arquivos` (conteúdo UTF-8) de cada passo (`seed`, `tema-claro`,
`tema-escuro`), normalizando apenas caminhos/instantes variáveis:
`__BASE__`, `__AREA__`, `__REPO__`, `__RUNTIME__`, `__INICIO__`,
`__ROTULO__`, `__AGORA__`. O `workspace.json` do b11d2d3 usou um stub
determinístico de `conversations.cjs` porque `/tmp/summa-nativo-ref` não
existe neste ambiente; o restante do `semearRuntime` antigo rodou sem
alteração.

`tests/semente-lote-b.test.mjs` (11 testes, todos verdes) chama cada preset
novo e compara a árvore real (pastas + arquivos) com o fixture antigo:
`assert.deepEqual` + `hashEstadoDados` da árvore normalizada (mesmo sha256
nos dois lados: fixture do código antigo × preset novo). Cobre seed e temas
dos fieis/portes que mudam estado por tema, `b11d23phone × exportwhere` com
mesma árvore/hash, reutilização dos bytes de `mesa-limpa` (review/schedule/
plano) e mudança de `instanteMs` mudando a agenda. A geração dos binários do
gesto (`anexo-sintetico/*.pdf|png` e `saida/figura-openimage.png`) ficou nos
roteiros (`gerarAnexo`/`gerarPng`, código inalterado) e é excluída da
fotografia da fixture; o PDF de matéria do r3par é gravado pelo módulo e
entra na fixture. Os demais scripts e arquivos fora do lote não foram
tocados.

## 4. Gates

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`, rodado após
  a última edição de código): `tests 1063 / suites 9 / pass 1060 / fail 0 /
  cancelled 0 / skipped 3 / todo 0`, `duration_ms 98178`, exit 0. Inclui os
  11 testes novos de `tests/semente-lote-b.test.mjs`.
- **`npm run check`** (após a última edição): `check: sintaxe ok em 403
  arquivos.` e `guarda-sementes: ok — nenhuma semente fora de
  scripts/semente-estado-travado.mjs; 102 entrada(s) na allowlist conferem;
  77 declarações no módulo travado.`, exit 0.
- **`npm run verify:fidelidade`**: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.

## 5. Lacunas e divergências

- **“Mesmo hash nos dois lados” (fiel × porte) não é atingível preservando
  o disco byte a byte neste lote:** os scripts antigos do lado fiel não
  gravam `studyPlan`/review (só config/sessão/desk), enquanto os do porte
  gravam a mesa limpa (`escreverSementeMesaLimpa` → plano + review/schedule +
  tutor). Igualar os dois mudaria os arquivos gravados, proibido pelo item 1.
  Os testes provam o mesmo hash **fixture antiga × preset novo** e entre
  presets que compartilham o mesmo dado (`b11d23phone × exportwhere`), além
  do reuso de `mesa-limpa`; alinhar fiel e porte fica para a recaptura/decisão
  da orquestradora.
- Sem build, sem abrir app/fiel e sem recaptura (por pedido): não foram
  exercitados os roteiros completos contra Electron/Tauri reais, nem ligado
  metadado/comparador de hash nesses scripts numa futura captura.
- Geração dos binários sintéticos de gesto (`gerarAnexo` no b11attach porte,
  `gerarPng` no openimage porte, PDF do anexo no b11attach fiel) permaneceu
  nos scripts e fora do módulo travado; só o estado e os diretórios foram
  migrados (o PDF de matéria do r3par foi para o módulo).
- Fora do lote, `scripts/capturar-153-b11d23phone.mjs` ainda tem `semear`
  inline (não estava na allowlist nem no lote; não foi tocado). Observação:
  o check atual não o acusou.
- O módulo `scripts/semente-estado-travado.mjs` passou de 498 para 791 linhas
  (acima do guia de 500) porque o pedido manda acrescentar presets no fim sem
  mexer/reordenar os existentes; os presets novos podem ser extraídos depois
  para um arquivo próprio se o guia for cobrado.
