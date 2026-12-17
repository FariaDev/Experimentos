# RESULTADO — fixtures-windows (17/12/2026)

Branch `t3/fixtures-windows` na worktree `/Volumes/Hd 1tb/summa-slices/resync-fila`
(base `e5a2c55c`, `t3/sementes-modulo`; sem push). `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `testes-janela/`, `scripts/estado-travado/`, as fixtures e
`node_modules` (symlink) ficaram intocados.

## Progresso (17/12/2026)

- 07:4x — Li pedido, regras e skills; conferi log do CI 50028003835
  (`gh run view 50028003835 --log-failed`): 30 falhas no job Windows, todas
  nos 4 arquivos de fixture indicados. Reproduzi o defeito no auxiliar novo
  com a lógica antiga (vermelho).
- 07:5x — Implementei `tests/caminho-de-fixture.mjs`, o teste com
  `path.win32`, e troquei a normalização local dos 4 arquivos; foco verde
  (43/43 nos 5 arquivos).
- 08:0x — Rodei `npm test` completo, `npm run check` e
  `npm run verify:fidelidade`; resultado e commit local no fim.

## Causa (CI 50028003835, Windows, linhas do log)

`gh run view 50028003835 --log-failed` mostrou **30 `not ok`** no job
`instaladores (windows)` / testes npm, todos nos 4 arquivos:

- `tests/divida-sementes-a.test.mjs`: 5 falhas (`not ok` 872, 873, 874, 875,
  877; linhas 9979, 10185, 10362, 10622, 10685 do log).
- `tests/semente-estado-travado-d.test.mjs`: 7 falhas (`not ok` 987, 989, 990,
  992, 993, 994, 995; linhas 11634, 11722, 11757, 11847, 11932, 11967, 12002).
- `tests/semente-lote-b.test.mjs`: 10 falhas (`not ok` 1009–1018; linhas
  12115, 12215, 12417, 12524, 12724, 12831, 13033, 13217, 13497, 13723).
- `tests/semente-lote-c.test.mjs`: 8 falhas (`not ok` 1020–1024, 1026–1028;
  linhas 13929, 14102, 14160, 14412, 14480, 14601, 14779, 14847).

No Windows a semente grava caminhos nativos (`C:\...\runtime\Estudo (B.1)`
em texto cru, e `C:\\...\\runtime\\Estudo (B.1)` em JSON). A normalização
antiga dos testes trocava só a raiz/base pela marca (`<RAIZ>`, `__BASE__`,
`{{RAIZ}}`, ...) e não os separadores depois dela; além disso, em JSON
escapado a raiz aparece com `\\`, então `split(raiz)`/`split(token)` às vezes
nem trocava a raiz. Exemplos reais do log:

- linha 9979 (`not ok 872`, `divida-sementes-a`):
  `+ '      "path": "<RAIZ>\\\\Estudo (B.1)",\n' +`
  `- '      "path": "<RAIZ>/Estudo (B.1)",\n' +`
  e o mesmo para `folder`, `session`, `sessions[0].path` e `pdfs[0].path`.
- linha 11722 (`not ok 989`, `semente-estado-travado-d`):
  actual `"runtimePath":"C:\\\\Users\\\\RUNNER~1\\\\AppData\\\\Local\\\\Temp\\\\estado-travado-d-yFi2yV\\\\casca"`
  (raiz JSON escapada não casou com `split(raiz)` e separadores ficaram `\\`)
  contra expected `"runtimePath":"{{RAIZ}}/casca"`.
- linha 11932 (`not ok 993`, `semente-estado-travado-d`, `readlink`):
  actual `'runtime/geogebra': 'D:\\tmp\\pack938-fixture'` contra expected
  `'/tmp/pack938-fixture'` (no Windows o alvo absoluto `/tmp/...` resolveu
  para `D:\tmp\...`).
- linha 12115 (`not ok 1009`, `semente-lote-b`):
  actual `' "vaultPath": "C:\\\\Users\\\\RUNNER~1\\\\...\\\\base\\\\vault-sintetico",\n'`
  contra expected `' "vaultPath": "__BASE__/vault-sintetico",\n'`; idem
  `runtimePath`, `opencodePath` (`D:\\a\\...\\__REPO__`), `courses[].path`.

O app real lê caminho nativo no Windows; o certo é gravar nativo (não mudou
nada em `scripts/estado-travado/` nem nas fixtures). O defeito era do teste.

## O que mudou

- **`tests/caminho-de-fixture.mjs`** (auxiliar único):
  `normalizarCaminhoDeFixture(texto, substituicoes, {pathImpl = path,
  valorDeCaminho = false})`.
  - Monta as variantes de cada raiz/base com `pathImpl.resolve` + `path.sep`
    e `JSON.stringify(...).slice(1, -1)`: crua, crua com `/`, JSON escapada
    (`\\`) e JSON com `/`; ordena por comprimento para raiz mais específica
    vencer.
  - Troca a raiz pela marca e consome só o sufixo de caminho que vem logo
    depois dela, até `"`, controle ou caractere inválido de caminho: converte
    separadores crus `\` e JSON `\\` em `/`, mantendo componentes com
    espaços/parênteses/acentos (`Estudo (B.1)`, `Cálculo ILucas`). Texto fora
    dos caminhos (inclusive com `\` cru ou `\\` em JSON) não muda.
  - `valorDeCaminho: true` (nomes de arquivo/diretório e `readlink`) também
    passa o valor inteiro para a forma posix: raiz vira marca
    (`{{RAIZ}}/casca/...`) e caminho absoluto de outro drive perde a letra
    (`D:\tmp\pack938-fixture` → `/tmp/pack938-fixture`), reproduzindo o que o
    macOS grava nas fixtures.
  - `pathImpl` é parâmetro para o teste simular `path.win32` em qualquer SO.
- **`tests/caminho-de-fixture.test.mjs`**: 5 testes com `path.win32`
  simulando Windows: raiz crua com `\` e sufixo; JSON com `\\` (path,
  session, vaultPath); Windows × posix produzindo o mesmo texto marcado;
  `\` fora do caminho (cru, JSON e junto de caminho) intacto; `readlink`/valor
  de caminho com raiz e com drive `D:\tmp\...`.
- **4 arquivos** substituíram a normalização local pelo auxiliar:
  - `divida-sementes-a.test.mjs`: removido `normalizar` local; conteúdo,
    `soltado-b9.pdf` e `rel` de nomes de arquivo/diretório usam o auxiliar.
  - `semente-estado-travado-d.test.mjs`: `item` (nomes/dirs), `readlink` e
    texto dos arquivos usam o auxiliar.
  - `semente-lote-b.test.mjs` e `semente-lote-c.test.mjs`: o laço de tokens
    dentro de `normalizar` virou `normalizarCaminhoDeFixture(texto, tokens)`;
    as demais trocas (rótulo, datas, instantes, hash de 40 hex) continuam
    iguais.

## Vermelho / verde

- **Vermelho antes** (auxiliar só trocando as variantes da raiz, sem
  normalizar o sufixo — mesma lógica antiga), `node --test
  tests/caminho-de-fixture.test.mjs`: 4 de 5 testes falharam:
  - `actual: 'antes <RAIZ>\\Estudo (B.1)\\sintetico-1000.pdf depois'`
    vs `expected: 'antes <RAIZ>/Estudo (B.1)/sintetico-1000.pdf depois'`;
  - JSON: `actual: '"path": "<RAIZ>\\\\Estudo (B.1)\\\\sintetico-1000.pdf"'`
    vs `expected: '"path": "<RAIZ>/Estudo (B.1)/sintetico-1000.pdf"'`;
  - texto misto: `actual: '{"fora":"um\\\\dois","path":"<RAIZ>\\\\curso\\\\nota.md"}'`
    vs `expected: '{"fora":"um\\\\dois","path":"<RAIZ>/curso/nota.md"}'`;
  - readlink: `actual: 'D:/tmp/pack938-fixture'` vs
    `expected: '/tmp/pack938-fixture'`.
  (O 5º teste comparando Windows × posix com `/` no sufixo já passava; os 4
  vermelhos cobrem as formas crua, JSON, texto externo e readlink.)
- **Verde depois** (`bash -c 'node --test tests/caminho-de-fixture.test.mjs
  tests/divida-sementes-a.test.mjs tests/semente-estado-travado-d.test.mjs
  tests/semente-lote-b.test.mjs tests/semente-lote-c.test.mjs'`):
  `tests 43`, `pass 43`, `fail 0` (inclui os 5 do auxiliar e os 38 dos 4
  arquivos de fixture; no Mac o caminho é posix e as fixtures antigas
  continuam byte a byte).

## Gates (saídas reais)

Todos em `bash`, na worktree `/Volumes/Hd 1tb/summa-slices/resync-fila/summa-nativo/tauri`:

- `npm test`:

  ```
  ℹ tests 1115
  ℹ suites 9
  ℹ pass 1112
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 3
  ℹ todo 0
  ℹ duration_ms 107126.813625
  EXIT=0
  ```

- `npm run check`:

  ```
  check: sintaxe ok em 417 arquivos.
  guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 70 entrada(s) na allowlist conferem; 144 declarações no módulo travado.
  EXIT=0
  ```

- `npm run verify:fidelidade`:

  ```
  verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
  EXIT=0
  ```

## Lacunas / não verificado

- **Não rodei em Windows real** (sem push; a orquestradora roda o CI). A
  validação Windows é a simulação com `path.win32` no teste do auxiliar mais
  a reprodução dos formatos observados no log do CI 50028003835 (raiz crua,
  JSON escapada `\\`, `readlink` `D:\tmp\...`). Se o runner Windows devolver
  outra forma de link (ex.: prefixo UNC `\\?\`) ou caminho de rede, não está
  coberto pelo auxiliar.
- No Mac não rodei build, app, fiel, tear nem rede real; só testes Node,
  `check` e `verify:fidelidade`, como manda a fatia.
- Os 3 testes pulados em `npm test` são os `skipped 3` da suíte no Mac (sem
  relação com os 4 arquivos alterados; não investiguei).
- Disco em `/` no fim: 23 Gi livres (`df -h /`, 17/12 ~07:44 -03).
- Commit local único no branch `t3/fixtures-windows`, sem push e sem trailer;
  árvore limpa depois do commit (hash informado na resposta).
