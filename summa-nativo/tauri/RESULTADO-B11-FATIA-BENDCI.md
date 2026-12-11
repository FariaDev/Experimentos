# RESULTADO B.11 — Fatia bend-CI: patch Windows do bend pinado, sem tolerância

O passo Provas Bend do CI tolerava falha no Windows
(`PROVAS_TOLERAR_FALHA=1` só no job windows) porque o bend 2.0.39 não
resolve imports naquele SO. Esta fatia remove a tolerância do workflow
corrigindo a causa no checkout pinado do bend: um patch de texto versionado
em `scripts/provas-bend/bend-windows-path.patch`, aplicado pelo workflow
logo após o checkout do bend, idêntico nos três SOs. `REQUIRE_BEND=1`
vale agora para macOS, Windows e Linux — bend vermelho reprova o CI nos
três. Não é lei caída: é defeito do bend upstream 2.0.39 ao fatiar o
`realpathSync` por `/` (run 48849292315, "no such file:
.../tauri/LAWS.bend").

Commits desta fatia (sem push, sem trailer; branch do worktree
`t3/bend-ci-windows-path-patch`, integração na `summa-nativo/fase-1` e o
push são do orquestrador):

- `bed28ea` — patch + workflow + verificador + testes.
- este RESULTADO (commit seguinte).

## 1. Causa-raiz no bend pinado (`bend2/bend.ts`)

Pin confirmado nos dois lados: o workflow faz checkout de
`bendlang/bend@9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad` para `.bend-ci`
(`.github/workflows/summa-nativo-tauri-builds.yml:128`), e a cópia local
usada para gerar o patch é `~/.bend/versions/9e8d7b79` — a mesma fonte que
`core/toolchain.json` da 1.5.3 documenta ("bendlang/bend@9e8d7b79 (bend2/ +
guide/)", bend 2.0.39; `VERSION = "2.0.39"` em `bend2/main.ts:33`).

Em `book_load`, antes do patch:

```ts
// bend2/bend.ts:966 (9e8d7b79)
  const dir   = real.slice(0, real.lastIndexOf("/") + 1);
```

`real` é `fs.realpathSync(file)` (`bend.ts:954`, via `book_file`). No
Windows o realpath volta com `\` (ex.: `C:\...\provas-bend\PROOF.bend`):
`lastIndexOf("/")` é `-1`, o diretório sai vazio e o import `./LAWS.bend`
resolve contra o cwd do processo (a pasta `tauri`, daí o "no such file"
do run).

Depois do patch:

```ts
// bend2/bend.ts:966 (patcheado)
  const dir   = path.dirname(real) + path.sep;
```

`path` de `node:path` já era importado no arquivo (`bend.ts:242`):
`path.dirname` aceita os dois separadores porque é a API da plataforma —
no Windows fatia em `\`, em POSIX em `/`, e o `+ path.sep` final mantém o
contrato antigo do código (o diretório termina no separador; `parse_book`
concatena prefixos a partir dele, ex. `def.i.push(p.dir + eff)` em
`bend.ts:2538`). `real` em si não muda, então a comparação
`real === BASE_BEND` (`bend.ts:1019`) segue intacta.

### Por que o patch toca 3 linhas, não 1

Corrigir só a extração não basta no Windows: as duas chamadas `path.posix`
do mesmo laço recebem caminhos com letra de unidade e `\`, que o POSIX não
entende como caminho absoluto. Simulação local com `path.win32` (Node no
macOS, caminhos ilustrativos):

```text
real(win32)      = C:\work\repo\summa-nativo\tauri\scripts\provas-bend\PROOF.bend
dir antigo       = ""
dir novo         = C:\work\repo\summa-nativo\tauri\scripts\provas-bend\
posix.resolve(oldDir) = /Users/would/.t3/worktrees/Experimentos/t3-c1773dec-1865db2a6f6aef7c/LAWS.bend
win32.resolve(newDir) = C:\work\repo\summa-nativo\tauri\scripts\provas-bend\LAWS.bend
posix.relative(dirNovo,got) = ../C:\work\repo\summa-nativo\tauri\scripts\provas-bend\LAWS.bend
win32.relative+split/join  = LAWS.bend
```

Ou seja: com o diretório corrigido mas `path.posix.resolve` mantido, o
resolve prefixaria o cwd outra vez (caminho `C:\...` não é absoluto para
o POSIX); e `path.posix.relative` produziria `../C:\...\LAWS.bend`, que
reprova no regex `ok()` de `bend.ts:973-974` (barras invertidas e `:` fora
da gramática de nomes). Por isso o patch troca também:

- `bend.ts:1007` — `path.posix.resolve(dir, rel)` → `path.resolve(dir, rel)`
  (a plataforma resolve a letra de unidade; `rel` já vem normalizado em
  `/` pela gramática de imports do `.bend`, que o win32 aceita);
- `bend.ts:1010` — `path.posix.relative(top, got)` →
  `path.relative(top, got).split(path.sep).join("/")` (o relativo sai com
  separador da plataforma e volta para `/`, a forma que `ok()` e o alias
  `sub` esperam).

Em POSIX as três trocas são identidade de comportamento:
`path === path.posix` fora do Windows, e `split('/').join('/')` não muda
nada. É o que a prova local da seção 5 confere (com patch, `ALL PROOFS
CHECK` no macOS).

Limite honesto do patch: imports do hub (`0x<hash>/...`) no Windows seguem
quebrados upstream — a comparação `got.startsWith(lib)` de `bend.ts:1008`
e o fatiamento do hub em `book_file` também assumem `/`. As provas do porte
usam só imports locais, então isso não afeta o `test:proof`; registrar
para não confundir com lei caída se um dia o hub for exercitado no Windows.

## 2. O patch aplicado

Arquivo: `summa-nativo/tauri/scripts/provas-bend/bend-windows-path.patch`,
gerado com `git diff` sobre a cópia pinada local (baseline git em cópia
descartável em `/tmp`, ver seção 5) — 1 arquivo, 3 linhas trocadas, hunks
contra `bend2/bend.ts` do commit `9e8d7b79…` exato. Verbatim:

```diff
diff --git a/bend2/bend.ts b/bend2/bend.ts
index a435fb0..c49b4e8 100644
--- a/bend2/bend.ts
+++ b/bend2/bend.ts
@@ -963,7 +963,7 @@ export async function book_load(book: Book, file: string, ns: string, seen: Map<
     return book.order.length;
   }
   seen.set(real, null);
-  const dir   = real.slice(0, real.lastIndexOf("/") + 1);
+  const dir   = path.dirname(real) + path.sep;
   const top   = root ?? dir;
   const text  = fs.readFileSync(real, "utf8");
   const lines = text.split("\n");
@@ -1004,10 +1004,10 @@ export async function book_load(book: Book, file: string, ns: string, seen: Map<
     if (!ok(as.replace(/^\.\//, "").slice(0, -5), hub(as))) {
       throw bad();
     }
-    const got = await book_file(book, hub(as) ? BEND_LIB + "/" + rel : path.posix.resolve(dir, rel), sp);
+    const got = await book_file(book, hub(as) ? BEND_LIB + "/" + rel : path.resolve(dir, rel), sp);
     const lib = fs.existsSync(BEND_LIB) ? fs.realpathSync(BEND_LIB) + "/" : "\0";
     const sub = (got.startsWith(lib) ? got.slice(lib.length)
-      : path.posix.relative(top, got)).replace(/\.bend$/, "");
+      : path.relative(top, got).split(path.sep).join("/")).replace(/\.bend$/, "");
     if (!ok(sub, got.startsWith(lib)) || (hub(ns) && !got.startsWith(lib))) {
       throw bad();
     }
```

Ida e volta do próprio arquivo conferida localmente: na cópia com
baseline, `git stash` → `git apply --check` → `git apply` do arquivo
versionado reproduziu as mesmas 3 trocas (`bend2/bend.ts | 6 +++---`).
Se o contexto do patch um dia não casar com o checkout pinado, o
`git apply` do CI falha alto (passo vermelho) em vez de seguir sem patch —
falha segura, nunca silenciosa.

## 3. Workflow (`.github/workflows/summa-nativo-tauri-builds.yml`)

Passo novo logo após o checkout do bend e antes das Provas Bend, sem
`if` por SO — o mesmo patch nos três sistemas operacionais
(`summa-nativo-tauri-builds.yml:144`):

```yaml
      - name: Patch do bend pinado (caminho Windows)
        run: git -C "${{ github.workspace }}/.bend-ci" apply "${{ github.workspace }}/summa-nativo/tauri/scripts/provas-bend/bend-windows-path.patch"
```

No passo Provas Bend (`:153`) saiu a linha
`PROVAS_TOLERAR_FALHA: ${{ contains(matrix.os, 'windows') && '1' || '0' }}`;
ficou só `REQUIRE_BEND: "1"` (`:156`) para os três SOs. O `BEND_BIN` segue
apontando para o `bend2/main.ts` do checkout — agora patcheado — rodado
via bun 1.4.2 pinado, como antes.

## 4. Verificador e testes

A tolerância dentro de `scripts/verificar-provas-bend.mjs` fica, mas só
para uso local/manual: os comentários (`:106` e `:125`) e a mensagem de
tolerância (`:134`, prefixo `PROVAS FALHARAM sob PROVAS_TOLERAR_FALHA=1`
mantido) agora dizem isso explicitamente — o workflow não define a
variável mais. Nenhum comportamento do verificador muda fora do texto.

Em `tests/verificar-provas.test.mjs`, sem afrouxar assert nenhum:

- o teste da tolerância (`:97`) só mudou o título/comentário — de
  "(CI Windows)" para "(uso local; CI não usa mais)"; os asserts são os
  mesmos (status 0 tolerado só com a variável, mensagem presente);
- teste novo (`:115`, "workflow aplica o patch do bend e exige
  REQUIRE_BEND nos três SOs") fixa o comportamento novo: o patch existe
  e corrige via `path.dirname(real) + path.sep`; o passo de patch está
  entre o checkout do bend e as Provas Bend, com `git -C ...apply
  ...bend-windows-path.patch`, sem `if:` (vale para os três SOs);
  `REQUIRE_BEND: "1"` presente e `PROVAS_TOLERAR_FALHA` ausente do
  workflow inteiro.

## 5. Saídas reais locais (macOS, 2026-12-11)

Cópias descartáveis do bend pinado em `/tmp/bend-fatia-bendci/` (`base`
sem patch, `patched` com o patch aplicado via `git apply` do arquivo
versionado); ambas apagadas ao fim da fatia. Runs do verificador com
`REQUIRE_BEND=1`, `BUN_BIN` = bun 1.4.2 local, `nice -n 10`:

Com patch (`BEND_BIN=/tmp/bend-fatia-bendci/patched/bend2/main.ts`),
saída na íntegra — `EXIT=0`, 13,3 s:

```text
ALL PROOFS CHECK
Use --verdict for mathematical validity.
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).
```

Sem patch (`BEND_BIN=/tmp/bend-fatia-bendci/base/bend2/main.ts`), sanidade
— `EXIT=0`, 13,1 s, mesma saída:

```text
ALL PROOFS CHECK
Use --verdict for mathematical validity.
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).
```

Sem patch passar no macOS é o esperado: o defeito só aparece com realpath
de barras invertidas, que o macOS não produz — por isso a simulação win32
da seção 1. Com patch seguir verde prova que as 3 trocas são identidade
em POSIX.

Suíte completa e `test:proof` (em `summa-nativo/tauri`, após `npm ci` —
a worktree nasce sem `node_modules` e sem ele os testes de casca morrem
com `ERR_MODULE_NOT_FOUND` de `@tauri-apps/api`, ambiental):

- `npm test`: `tests 238 / pass 238 / fail 0`, `EXIT=0`, 11,6 s
  (inclui os 8 testes de `verificar-provas.test.mjs`, entre eles o novo
  do workflow/patch e o da tolerância renomeado).
- `npm run test:proof` local (bend local padrão): `ALL PROOFS CHECK`,
  `EXIT=0`, 15,5 s.
- `npm run test:proof` com `REQUIRE_BEND=1` e `BEND_BIN` para o bend
  patcheado (espelho do CI): `ALL PROOFS CHECK`, `EXIT=0`, 13,5 s.

## 6. Ressalva — a prova no Windows é o CI

Tudo acima é macOS. A simulação com `path.win32` da seção 1 é evidência
da lógica, não uma corrida no Windows. A prova definitiva de que o patch
resolve o caminho no Windows é o run do CI Windows após o push do
orquestrador (esta fatia não faz push): se o Windows não imprimir
`ALL PROOFS CHECK` com o patch aplicado — ou se o `git apply` falhar por
drift de contexto — o CI fica vermelho por design (sem tolerância), e o
item bend volta a `[~]` com dono "bend upstream", registrado aqui para a
contagem não depender da memória de ninguém.
