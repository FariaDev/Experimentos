# RESULTADO — matérias descobertas no cofre (`<vault>/Courses/<matéria>/_state.md`)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/p3-resync`, branch
`t3/materias-descoberta-cofre`, base `fd4c7371`. Pedido em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-materias-descoberta-cofre.md` +
`comum-regras.md`. Fiel só leitura em `~/Developer/summa` (v1.5.3); o `desk` da
v1.5.3 foi extraído só para pasta temporária para o script de paridade (apagada
no fim). Sem subagentes, sem abrir app nem captura, sem dados reais, sem
`npm install`; `casca-real/src` intocável; `casca.html` só pelo gerador oficial
(2 passagens, a 2ª diz "shim inalterado").

Sha completo da implementação: `e18e13e146150bd29b775bf162b07ce6e38b44da`
(commits `6db17d3a...` Rust e `e18e13e1...` shim/provas/casca; o relatório é
commit posterior).
CI (push na branch): run `50319162441` — `success` —
https://github.com/FariaDev/Experimentos/actions/runs/50319162441

## 1. O que foi feito (citações da 1.5.3)

1. **Comando Rust só de leitura `casca_cursos_descobrir`**
   (`src-tauri/src/config.rs:406-475`, registrado em `src-tauri/src/lib.rs:2118`;
   testes `config.rs:846-931`): lê o `config.json` isolado da casca
   (`casca_dir`, nunca um caminho vindo da webview), pega o `vaultPath` gravado
   (aparado; vazio/ausente = `[]` sem erro). Para `<vaultPath>/Courses`:
   ausente (ou link quebrado, como `fs.existsSync`) = `[]` sem erro; erro de
   `read_dir` devolve `{cursos: [], erro: <code>}` no formato do `error.code`
   do Node (`ENOTDIR` para arquivo, `EACCES` sem permissão; mapeado também
   `ERROR_DIRECTORY` 267 no Windows em `codigo_erro_io`); senão percorre as
   entradas na ordem do `read_dir` (o `readdirSync` fiel, sem ordenar):
   `std::fs::metadata` segue symlink (link quebrado/ilegível fora) e
   `pasta.join("_state.md").exists()` (também segue link) confirma o estado.
   Espelha `desk/courses.cjs:5` (`DEFAULT_LABELS`), `:27-30` (`isCourseFolder`) e
   `:40-51` (`discoverCourses`). Só há `read_dir`/`metadata`/`exists`: **nada é
   escrito** no cofre nem no config; a prova Rust cobre pastas com/sem
   `_state.md`, arquivo no lugar de pasta, symlinks válido/quebrado/sem estado,
   `Courses` ausente/arquivo/sem permissão e a ordem do `read_dir`.

2. **Descoberta, rótulos e mescla no shim** (`casca-real/config-shim.mjs:20-25,
   302-307, 551-588, 600-644, 660-665`):
   - `DEFAULT_LABELS` copia exatamente os quatro rótulos de
     `desk/courses.cjs:5`; nomes da config (`courses[]` com `id` e `name`)
     vencem por id, como `mergeCourses` (`desk/courses.cjs:148-150`).
   - `descobrirCursosConfig(config, descoberta, log, platform)` transforma a
     resposta do comando Rust exatamente no que `discoverCourses` produz:
     `{id: nome, name: rótulos[nome] || nome, path: path.join(vaultPath,
     'Courses', nome)}` (`desk/courses.cjs:44-50`), e no erro emite a linha
     fiel `pasta Courses do cofre ilegível (<código>): nenhuma matéria
     descoberta` na área `courses` (`desk/courses.cjs:49`; o Rust devolve o
     código, ex. `ENOTDIR`/`EACCES`, o mesmo `error?.code||'erro'`).
   - `cursosVisiveisConfig(config, platform, descobertos, existe)` mantém o
     núcleo `mergeCourses`/`hiddenAfterSave` de `desk/courses.cjs:147-173` e
     ganha o prefiltro `fs.existsSync(c.path)` da config **antes** do núcleo
     (`desk/courses.cjs:151-155`), agora aplicado via `existe` (o set
     `caminhos_cursos_existentes` do `casca_config_ler`); antes o filtro era
     pós-mescla. Config explícito vence a oculta; ocultas casam por id OU
     caminho, dobrando caixa/NFC em darwin/win32 e exatas no Linux.
   - `precisaDeSetupConfig(config, vaultExiste, cursos)` recebe o
     `live.courses` mesclado (`desk/config.cjs:340-343` `needsSetup(config,
     courses)`; `boot-ipc-host.mts:107`); o 3º argumento é opcional para os
     chamadores/testes antigos.

3. **`live.courses` no porte** (`casca-real/config-metodos.mjs:78-85, 173-219,
   263-277, 283-290, 364-390, 533-575, 828-854`): `cursosVivos` é o snapshot
   `mergeCourses` (config existente + cofre descoberto − ocultas) recalculado
   só nos cinco pontos fiéis e exposto como `cursosAtuais()` (`{id,name,path}`,
   a forma de `fromCourses`, `desk/courses.cjs:10,172`):
   - **boot**: `carregarConfigUmaVez` lê `casca_config_ler` + a descoberta, e
     `atualizarCursosVivos` uma vez por carga (`desk/src/boot-host.mts:124`);
     `construirDadosIniciais` usa o snapshot em `courses`/`visibleCourses`
     (`desk/course-state-host.cjs:140-141,262-266`; `boot-ipc-host.mts:107`) e
     em `needsSetup`;
   - **Salvar**: `saveConfig` passa `cursosVivos` (já mesclado) a
     `withHiddenCourses` (`desk/src/boot-ipc-host.mts:129`) e, após gravar,
     recompõe o snapshot (`:152 live.courses = mergeCourses(live.config,
     deps.appendLog)`), inclusive com novo `vaultPath`/ocultas;
   - **promoção da Livre**: `adotarConfigPromovida` (chamado por
     `shim-boot.mjs:2788`) recompõe sem `appendLog`, como
     `desk/free-promotion-host.cjs:160-161` (`mergeCourses(live.config)`);
   - **restauração**: `carregarConfig(true)` relê config + descoberta e refaz
     o snapshot; `shim-boot.mjs:6846` escolhe o destino do `afterRestore` na
     lista viva, como `desk/main.cjs:275-278`;
   - **adoção**: `adotarCursoImportado` grava a matéria no config e recompõe o
     snapshot com log, como `desk/main.cjs:280-284` (`config=next;
     courses=mergeCourses(config,appendLog)`), chamado por
     `shim-boot.mjs:6878-6881` (`adotarMaterial`).
   Comando ausente/erro de IPC (fakes antigos) = descoberta vazia, sem log:
   o comportamento anterior (só config) continua nos testes existentes.

4. **Salvar / ocultas** (`desk/courses.cjs:185-190, 210-245`):
   `withHiddenCourses` continua recebendo `previousSavedCourses =
   configGuardada.courses` (linhas cruas), mas agora `previousCourses` é o
   `live.courses` mesclado: a matéria **descoberta** que o aluno tira do
   formulário entra em `hiddenCourses` por `{id, path}`; devolver a mesma
   pasta/id a retira das ocultas; o config explícito continua vencendo a
   oculta. Nada é gravado no cofre em descobrir, Salvar, devolver, promover ou
   restaurar; só a config isolada é gravada no Salvar/promoção/adoção, como
   antes (testes conferem retrato byte a byte do cofre sintético).

5. **Consumidores da lista `courses` do host** (levantados e ajustados):
   - **lista de matérias**: 1.5.3 `boot-host.mts:124,127`,
     `course-state-host.cjs:140-141,262-266`, `boot-ipc-host.mts:107`; porte
     `config-metodos.mjs:366-390` (`construirDadosIniciais`: `courses`,
     `visibleCourses`, `courseId`/`course` e `needsSetup`) e
     `shim-boot.mjs:5394-5397` (payload `get-config`). A matéria descoberta
     aparece na lista e vira ativa do boot; `config.courses` segue só config.
   - **troca**: 1.5.3 `boot-ipc-host.mts:91` (destino válido em
     `live.courses`), `course-state-host.cjs:148-163` (`applyCourse`),
     `main.cjs:277-278` (`target` pós-restauro), `free-host.cjs:84,98`
     (`course-save-material`/`free-add-material`); porte
     `shim-boot.mjs:3243` (`idsConhecidos` pelo `construirDadosIniciais`),
     `config-metodos.mjs:215-219` (`cursoAtivoConfig`), `shim-boot.mjs:2654-2672`
     (`resolverCursoSalvar`/`listarCursos` agora sobre `cursosAtuais()`) e
     `shim-boot.mjs:6846` (alvo pós-restauro). Teste full shim troca para a
     matéria descoberta `Physics I` e a ativa.
   - **backup (`cursosBackup()`)**: 1.5.3 `main.cjs:88,269-270` (backup recebe
     `courses:()=>courses`, o `live.courses`), `study-backup-host.cjs:51`
     (`backup-active-course` → `services.courseFor(courseId())`);
     porte `shim-boot.mjs:6785-6792` (`cursosBackup()` devolve
     `cursosAtuais()` + extras adotados, sem duplicar id),
     `shim-boot.mjs:6772-6775` (`cursoAtivoIdBackup` usa `configSemMaterias`/
     `cursoAtivoConfig` sobre a lista mesclada). Testes full shim
     `backupActiveCourse` devolve `{id,name,path}` da descoberta e A17 segue
     passando.
   - **biblioteca**: 1.5.3 `session-library-host.cjs:46-61` (lista de
     conversas percorre `live.courses`), `courses.cjs:120-134` (`courseLibrary`
     pela pasta da matéria ativa), `free-host.cjs:84,98` (materiais);
     porte `shim-boot.mjs:5003-5013` (`autorizadasBiblioteca` usa
     `cursosAtuais()` para ids/nomes e `idsCursos`), `shim-boot.mjs:5108`
     (checagem legada), `shim-boot.mjs:1182-1236` (`bibliotecaDoCurso` pelo
     `cursoAtualB7().pastaCurso`, que vem de `cursoAtivoConfig`) e
     `config-metodos.mjs:292-298` (`pastaMateriaAtiva`). Testes full shim
     `courseLibrary`/`revealCourseFolder` usam a pasta descoberta.
   - **busca**: 1.5.3 `services.cjs:33-34,82` passa `courses()` (o
     `live.courses`) ao `search`/`materialSearch`; `study-host.cjs:62-65`
     valida destino/fonte contra `courses()`; porte `shim-boot.mjs:6049-6053`
     (`cursosConhecidosNavegacao` deriva de `construirDadosIniciais`, logo do
     snapshot mesclado), usado por `abrir-promovida-estudo.mjs`
     (`abrirDestino.cursos`/`abrirPromovida`), e `cursoAtualB7()` (via
     `cursoAtivoConfig`) alimenta `estudo-shim.mjs:1100,1182,1239`; a busca de
     estudo do porte segue a implementação simplificada atual (matéria
     corrente), sem leitura crua de `config.courses`.
   - **`needsSetup`**: 1.5.3 `boot-ipc-host.mts:107` + `config.cjs:340-343`
     (`needsSetup(config, live.courses)`); porte
     `config-metodos.mjs:384` `precisaDeSetupConfig(cfg, vaultExiste,
     cursosVivos)` e `config-shim.mjs:660-665`.
   - **demais nomes derivados**: `sidechat-host.cjs:56,89`,
     `tutor-prompt-host.cjs:86,112`, `session-handoff-host.cjs:102`,
     `chat-export-host.cjs:35`, `course-state-host.cjs:214,250` usam
     `live.courses.find(...)` na 1.5.3; no porte passam por
     `cursoAtualB7()`/`cursoAtivoConfig()`/payload de `construirDadosIniciais`
     (já sobre o snapshot mesclado). A biblioteca/Caderno de notas tem a
     trava de caminho abaixo.

## 2. Script de paridade com o `courses.cjs` real da 1.5.3

`scripts/provar-materias-descoberta-cofre.mjs <pasta-extraida-da-1.5.3>` roda
`discoverCourses`/`mergeCourses` reais (`desk/courses.cjs:25-52,147-173`) ×
`descobrirCursosConfig`/`cursosVisiveisConfig` do porte sobre o mesmo cofre
sintético (adaptador reproduz o contrato do comando Rust; o Rust de verdade é
provado em `config.rs`). Só pasta temporária, apagada no fim; retrato byte a byte
do cofre antes/depois igual em todos os casos.

```
```
caso | 1.5.3 | porte | igual
cofre básico (estado/sem _state/arquivo + symlink válido/quebrado/sem estado) | Calculus I(Cálculo I), Linkada, Physics I(Física I) | Calculus I(Cálculo I), Linkada, Physics I(Física I) | sim
Courses ausente | [] | [] | sim
Courses como arquivo (ENOTDIR + log) | [] | [] | sim
  log 1.5.3: courses:pasta Courses do cofre ilegível (ENOTDIR): nenhuma matéria descoberta
  log porte: courses:pasta Courses do cofre ilegível (ENOTDIR): nenhuma matéria descoberta
Courses sem permissão (EACCES + log) | [] | [] | sim
  log 1.5.3: courses:pasta Courses do cofre ilegível (EACCES): nenhuma matéria descoberta
  log porte: courses:pasta Courses do cofre ilegível (EACCES): nenhuma matéria descoberta
rótulo padrão (DEFAULT_LABELS) | Algorithms II(Algoritmos II), Calculus I(Cálculo I), Discrete Math(Matemática Discreta), Matéria Sem Rótulo, Physics I(Física I) | Algorithms II(Algoritmos II), Calculus I(Cálculo I), Discrete Math(Matemática Discreta), Matéria Sem Rótulo, Physics I(Física I) | sim
rótulo da config (por id, sem inventar) | Calculus I(Meu Cálculo) | Calculus I(Meu Cálculo) | sim
matéria na config e descoberta ao mesmo tempo | Calculus I(Cálculo da Config) | Calculus I(Cálculo da Config) | sim
oculta por id | [] | [] | sim
oculta por caminho | [] | [] | sim
caixa diferente em darwin (oculta minúscula × Calculus I) | [] | [] | sim
caixa diferente em win32 (oculta minúscula × Calculus I) | [] | [] | sim
caixa diferente em linux (oculta minúscula × Calculus I) | Calculus I(Cálculo I) | Calculus I(Cálculo I) | sim
caixa visível em win32 (id/nome; separador é o do host simulado) | Calculus I(Cálculo I) | Calculus I(Cálculo I) | sim

TODOS IGUAIS: true (13 casos); cofre intacto em todos.
```

## 3. Prova vermelho → verde

Vermelho na base `fd4c7371` (antes de tocar nos shims; testes novos
`tests/casca-materias-descoberta-cofre.test.mjs` e
`tests/casca-materias-descoberta-cofre-shim.test.mjs`):

```
$ node --test tests/casca-materias-descoberta-cofre.test.mjs tests/casca-materias-descoberta-cofre-shim.test.mjs
$ node --test tests/casca-materias-descoberta-cofre.test.mjs tests/casca-materias-descoberta-cofre-shim.test.mjs
✖ shim real: boot descobre, ativa a matéria do cofre, backup enxerga e Salvar tira/devolve sem tocar no cofre
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: actual [] × expected ['Calculus I', 'Physics I']
✖ shim real: promoção da Livre preserva a matéria descoberta na lista remesclada
  AssertionError [ERR_ASSERTION]: promoção (free-promotion-host.cjs:161) remescla mergeCourses(live.config) e mantém a descoberta; veio []
✖ boot descobre matérias do cofre (rótulo padrão e da config) sem gravar nada
  AssertionError [ERR_ASSERTION]: só pastas com _state.md; arquivo e pasta sem estado ficam fora
✖ boot com Courses como arquivo: linha fiel areas/texto e código do erro, sem derrubar
  AssertionError [ERR_ASSERTION]: mesma área e mesma frase de desk/courses.cjs:50-51 (actual [], expected [{area:'courses', level:'info', msg:'pasta Courses do cofre ilegível (ENOTDIR): nenhuma matéria descoberta'}])
✖ ocultas por id e por caminho escondem a descoberta; needsSetup usa a lista mesclada
  AssertionError [ERR_ASSERTION]: needsSetup fiel recebe live.courses: matéria descoberta não pede setup (true !== false)
✖ Salvar: tirar a descoberta do formulário entra nas ocultas, devolver tira, cofre intocado
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: actual [] × expected ['Calculus I', 'Physics I']
✖ restauração: recarregar o config refaz a descoberta e a lista viva
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: actual [] × expected ['Calculus I', 'Physics I']
✖ adoção de pacote: grava a matéria no config e remescla com a descoberta
  TypeError [Error]: disco.fabrica.adotarCursoImportado is not a function
✖ promoção da Livre: a lista remesclada mantém a descoberta e soma a matéria promovida
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: actual [] × expected ['Calculus I']
ℹ tests 9
ℹ pass 0
ℹ fail 9
```

Verde depois:

```
$ node --test tests/casca-materias-descoberta-cofre.test.mjs tests/casca-materias-descoberta-cofre-shim.test.mjs
✔ shim real: boot descobre, ativa a matéria do cofre, backup enxerga e Salvar tira/devolve sem tocar no cofre (1882.546208ms)
✔ shim real: promoção da Livre preserva a matéria descoberta na lista remesclada (17.149958ms)
✔ boot descobre matérias do cofre (rótulo padrão e da config) sem gravar nada (5.417833ms)
✔ boot com Courses como arquivo: linha fiel areas/texto e código do erro, sem derrubar (1.165875ms)
✔ ocultas por id e por caminho escondem a descoberta; needsSetup usa a lista mesclada (2.382708ms)
✔ Salvar: tirar a descoberta do formulário entra nas ocultas, devolver tira, cofre intocado (3.639958ms)
✔ restauração: recarregar o config refaz a descoberta e a lista viva (2.152791ms)
✔ adoção de pacote: grava a matéria no config e remescla com a descoberta (2.078417ms)
✔ promoção da Livre: a lista remesclada mantém a descoberta e soma a matéria promovida (1.6965ms)
ℹ tests 9
ℹ pass 9
ℹ fail 0
ℹ skipped 0
```

## 4. Gates

- `npm run check`: `check: sintaxe ok em 586 arquivos.` e `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm test`: `tests 1817`, `pass 1814`, `fail 0`, `skipped 3` (`duration_ms 197844.649166`; skips pré-existentes).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0.
- Cargo (em `src-tauri`, `CARGO_TARGET_DIR="/Volumes/Hd 1tb/summa-slices/orq5/target-agentes" ../../comum/pesado.sh cargo test --lib --offline`):
  `test result: ok. 448 passed; 0 failed; 1 ignored;` — inclui
  `config::testes::cursos_descoberta_espelha_discover_courses`,
  `config::testes::cursos_descoberta_courses_arquivo_devolve_enotdir` e
  `config::testes::cursos_descoberta_sem_permissao_devolve_eacces`.
- Gerador 2×: primeira passagem `gerar-shim-casca: CSP ...` (do último incremento)
  e segunda `gerar-shim-casca: shim inalterado (sha256-g3D8m8sygdz2PY8K/fSsLh0mkjvWKSayHZgqPJCKUiY=)`;
  conferido novamente 2× no fim (`shim inalterado` nas duas).
- CI run `50319162441` (head `e18e13e146150bd29b775bf162b07ce6e38b44da`):
  `status: completed`, `conclusion: success`; jobs verdes:
  `confirmar SHA já verificado em t3/*`, `checagem rápida (macos|windows|linux)`,
  `instaladores (macos|windows|linux)`, `dois monitores Linux (Xvfb + RandR)`,
  `notificacao Linux (dbus-monitor)`.

## 5. Lacunas / observações

- **Notas de curso da matéria descoberta esbarram na guarda de caminho do
  Rust** (`src-tauri/src/estudo.rs:596-619` `pasta_raiz_nota` →
  `src-tauri/src/config.rs:344-349` `pasta_curso_do_dir`, que só procura o
  `courseId` em `config.courses`). A 1.5.3 autoriza as notas para a matéria
  ativa resolvida no `live.courses` (`desk/main.cjs:436`: `root:
  courses.find(entry=>entry.id===courseId)?.path||''`), com as guardas de
  `desk/course-notes-host.cjs:10-43` (escopo pela matéria ativa, `rel`
  validado pelo núcleo) e `desk/src/study-data/course-notes.cjs:64-100,158-180`
  (raiz/Notas sem link). Não afrouxei a guarda: uma matéria **só** descoberta
  (fora de `config.courses`) não cria/lista/lê nota (`casca_curso_notas_*`,
  revelar, Obsidian falham no `NOTA_CAMINHO`); se a mesma pasta também estiver
  em `config.courses`, funciona. PDFs/materiais da matéria descoberta não
  batem nessa trava: `casca_listar_pdfs`/`casca_curso_pdfs_listar` só validam
  pasta absoluta existente (`estudo.rs:218-296`), `casca_curso_pasta_abrir`
  valida pasta absoluta (`:796-818`), `casca_curso_material_gravar/apagar`
  recebem o `dirCurso` já resolvido por `resolverCursoSalvar`/`listarCursos`
  (pasta descoberta), e o teste full shim prova `courseLibrary`/
  `revealCourseFolder` pela pasta descoberta.
- O comando Rust novo lê o `config.json` a cada chamada e o shim só o chama
  nos pontos de recomposição do snapshot (boot/Salvar/promoção/restauração/
  adoção); não há redescobrimento a cada `initialData` nem gravação no cofre.
- Fakes antigos sem `casca_cursos_descobrir` (ou que lançam no comando
  desconhecido) caem em descoberta vazia e seguem com o comportamento
  config-only anterior; a suíte existente (1815+ testes) valida isso.
- Sem mudança em allowlist, `MODULO.txt`, `guarda-sementes`, capabilities,
  guarda de caminho, CSP, critérios, tolerâncias, prazos de teste, workflow,
  `casca-real/src`, `PARIDADE`/`ESTADO`, `estudo/tutor-sessoes.json` ou
  `activities.json`. `npm run check` confirma 58 entradas de allowlist e 148
  declarações no módulo travado.

## 6. Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/config-metodos.mjs b/summa-nativo/tauri/casca-real/config-metodos.mjs
index 37e778a8..53591b04 100644
--- a/summa-nativo/tauri/casca-real/config-metodos.mjs
+++ b/summa-nativo/tauri/casca-real/config-metodos.mjs
@@ -7,7 +7,7 @@
 /* executável pelo diálogo nativo. Os puros (normalização) moram em
    `config-shim.mjs`; aqui só o estado da caixa e a fiação. */
 import {
-  cursosVisiveisConfig, idiomaSalvoNormalizado, modificarFavoritosConfig, modificarLojaPresetsConfig,
+  cursosVisiveisConfig, descobrirCursosConfig, idiomaSalvoNormalizado, modificarFavoritosConfig, modificarLojaPresetsConfig,
   normalizarConfig, normalizarFavoritoConfig, normalizarIdiomaTutor, precisaDeSetupConfig,
   resolverIdiomaUi, sanitizarLojaPresetsConfig, sementeConfig, withHiddenCourses,
 } from './config-shim.mjs';
@@ -75,6 +75,13 @@ export function criarMetodosConfig(deps) {
   let modo = null;
   /** @type {Record<string, any> | null} */
   let configGuardada = null;
+  /** O `live.courses` fiel: matérias visíveis (config explícito existente +
+   *  cofre descoberto − ocultas), snapshot atualizado no boot, Salvar,
+   *  promoção da Livre, restauração e adoção — nunca só por ler. @type {any[]} */
+  let cursosVivos = [];
+  /** Última resposta de `casca_cursos_descobrir` (`{cursos, erro}`);
+   *  comando ausente (fakes antigos) = lista vazia, sem erro. */
+  let descobertaCursos = {cursos: [], erro: ''};
   /**
    * Caminhos de pastas de matéria existentes no último `casca_config_ler`;
    * `null` = comando antigo sem o campo (desconhecido: tudo existe).
@@ -131,7 +138,7 @@ export function criarMetodosConfig(deps) {
     return promessaConfigCarregada;
   }

-  const configSemMaterias = () => configGuardada?.courses.length === 0;
+  const configSemMaterias = () => configGuardada != null && cursosVivos.length === 0;

   /** A plataforma da identidade das matérias (mesma de `construirDadosIniciais`). */
   const plataformaConfig = () => {
@@ -159,23 +166,57 @@ export function criarMetodosConfig(deps) {
     return caminhosCursosExistentesConfig.has(caminho);
   }

+  /** A descoberta vem do Rust (`casca_cursos_descobrir`), que lê o
+   *  `vaultPath` da config gravada e não aceita caminho da webview. Comando
+   *  ausente/antigo ou erro de IPC = sem descoberta (o config explícito segue
+   *  valendo, como num fake legado). */
+  async function lerDescobertaCursosConfig() {
+    try {
+      const resposta = /** @type {any} */ (await deps.invoke('casca_cursos_descobrir'));
+      descobertaCursos = {
+        cursos: Array.isArray(resposta?.cursos)
+          ? resposta.cursos.filter((/** @type {unknown} */ nome) => typeof nome === 'string' && nome)
+          : [],
+        erro: typeof resposta?.erro === 'string' ? resposta.erro : '',
+      };
+    } catch {
+      descobertaCursos = {cursos: [], erro: ''};
+    }
+  }
+
+  /** O `appendLog(area, line)` fiel (`desk/courses.cjs:50-51`) na área do log. */
+  const registrarLogCursosConfig = (/** @type {string} */ area, /** @type {string} */ linha) => {
+    registrarLogFiel(area, 'info', linha);
+  };
+
   /**
-   * As matérias visíveis da config (o `live.courses` fiel sem a descoberta do
-   * cofre): config explícito que vence oculta e cuja pasta existe.
-   * @param {Record<string, any> | null} config
-   * @param {string} plataforma
-   * @returns {any[]}
+   * O `mergeCourses(config, log)` fiel (`desk/courses.cjs:147-173`): aplica
+   * rótulos à descoberta, prefiltra o config explícito pela existência da
+   * pasta e mescla com as ocultas pelo núcleo (`cursosVisiveisConfig`). O log
+   * do erro de leitura de `Courses` sai pela área `courses`; a promoção da
+   * Livre passa `registrarLog` no-op porque `free-promotion-host.cjs:161`
+   * chama `mergeCourses(live.config)` sem `appendLog`.
    */
-  function cursosVisiveisDaConfig(config, plataforma) {
-    return cursosVisiveisConfig(config || {}, plataforma)
-      .filter((curso) => pastaMateriaExisteConfig(curso.path));
+  function atualizarCursosVivos(
+    config = configGuardada,
+    plataforma = plataformaConfig(),
+    registrarLog = registrarLogCursosConfig,
+  ) {
+    const descobertos = descobrirCursosConfig(config || {}, descobertaCursos, registrarLog, plataforma);
+    cursosVivos = cursosVisiveisConfig(config || {}, plataforma, descobertos, pastaMateriaExisteConfig);
+    return cursosVivos;
   }

+  /** O `live.courses` fiel da mesa (para lista, troca, backup, biblioteca,
+   *  busca): `{id, name, path}` como o `mergeCourses` da 1.5.3 devolve. */
+  const cursosAtuais = () => cursosVivos.map((/** @type {any} */ curso) => ({
+    id: String(curso.id), name: String(curso.name ?? ''), path: String(curso.path ?? ''),
+  }));
+
   function cursoAtivoConfig(estado = deps.lerEstado()) {
     const id = estado.activeCourseId;
     if (!configGuardada || id === ID_LIVRE_METODOS) return null;
-    return configGuardada.courses.find((/** @type {any} */ curso) => curso.id === id)
-      || cursosVisiveisConfig(configGuardada)[0] || configGuardada.courses[0] || null;
+    return cursosVivos.find((/** @type {any} */ curso) => curso.id === id) || cursosVivos[0] || null;
   }

   /** @param {string} pasta */
@@ -222,6 +263,7 @@ export function criarMetodosConfig(deps) {
     modo = 'config';
     vaultExiste = lida.vault_existe === true;
     guardarExistenciaCursosConfig(lida);
+    await lerDescobertaCursosConfig();
     const casca = await deps.lerConfigCasca().catch(() => null);
     const virgem = casca?.virgem === true && !lida.existe;
     if (virgem || !lida.config || typeof lida.config !== 'object') {
@@ -230,16 +272,21 @@ export function criarMetodosConfig(deps) {
     } else {
       configGuardada = normalizarConfig(lida.config, {});
     }
+    /* Boot (`boot-host.mts:124`): uma vez por carga da config, com o mesmo
+       log da fiel para `Courses` ilegível. */
+    atualizarCursosVivos(configGuardada);
     return modo;
   }

-  /** Re-lê só os fatos de disco (`vaultExiste` e pastas das matérias) após gravar. */
+  /** Re-lê os fatos de disco (`vaultExiste`, pastas das matérias e a
+   *  descoberta do cofre) após gravar. */
   async function atualizarVaultExiste() {
     try {
       const lida = /** @type {any} */ (await deps.invoke('casca_config_ler'));
       if (lida && typeof lida === 'object' && 'vault_existe' in lida) vaultExiste = lida.vault_existe === true;
       if (lida && typeof lida === 'object') guardarExistenciaCursosConfig(lida);
     } catch { /* o fato fica o anterior */ }
+    await lerDescobertaCursosConfig();
   }

   /**
@@ -314,7 +361,9 @@ export function criarMetodosConfig(deps) {
     if (modo === 'legado') return deps.comMetaTutor(await hidratarResume(await deps.dadosLegados(estadoBase)));
     const cfg = /** @type {Record<string, any>} */ (configGuardada);
     const plataforma = plataformaConfig();
-    const visiveis = cursosVisiveisDaConfig(cfg, plataforma);
+    /* O `live.courses` fiel: snapshot atualizado no boot/Salvar/promoção/
+       restauração (não redescobre a cada payload nem a cada getConfig). */
+    const visiveis = cursosVivos;
     const estado = {...estadoBase};
     const ativoSalvo = typeof estado.activeCourseId === 'string' ? estado.activeCourseId : '';
     const ehLivre = ativoSalvo === ID_LIVRE_METODOS || configSemMaterias();
@@ -330,7 +379,9 @@ export function criarMetodosConfig(deps) {
     const fatos = deps.fatosTutor();
     const language = idiomaResolvido(estado);
     const dados = {
-      needsSetup: precisaDeSetupConfig(cfg, vaultExiste),
+      /* `needsSetup` fiel recebe `live.courses` (`boot-ipc-host.mts:107`): a
+         matéria descoberta no cofre conta como matéria. */
+      needsSetup: precisaDeSetupConfig(cfg, vaultExiste, cursosVivos),
       courseId: ehLivre ? ID_LIVRE_METODOS : (cursoAtivo?.id || ''),
       course: ehLivre ? (language.ui === 'en' ? 'Free' : 'Livre') : (cursoAtivo?.name || ''),
       courses: visiveis.map((/** @type {any} */ curso) => ({
@@ -482,9 +533,11 @@ export function criarMetodosConfig(deps) {
         aoIgnorarExecutavel: (campo) => registrarLogFiel('config', 'info', `${campo} ignorado: o caminho muda só pelo botão Escolher ou Detectar`),
       });
       /* boot-ipc-host.mts:129: `withHiddenCourses(live.courses, hidden, next, appendLog, live.config.courses)`
-         recalcula as ocultas e preserva matéria de pasta ausente antes do normalize final. */
+         recalcula as ocultas e preserva matéria de pasta ausente antes do normalize final.
+         A lista anterior é `live.courses` (já mesclada com a descoberta): a
+         matéria descoberta que o aluno tira do formulário entra nas ocultas. */
       const plataforma = plataformaConfig();
-      const visiveisAnteriores = cursosVisiveisDaConfig(configGuardada, plataforma);
+      const visiveisAnteriores = cursosVivos;
       const comOcultas = withHiddenCourses(
         visiveisAnteriores,
         configGuardada?.hiddenCourses || [],
@@ -514,6 +567,9 @@ export function criarMetodosConfig(deps) {
       const mudouOpenCode = salva.opencodePath !== anterior?.opencodePath;
       configGuardada = salva;
       await atualizarVaultExiste();
+      /* `boot-ipc-host.mts:152`: `live.courses = mergeCourses(live.config, appendLog)`
+         depois de gravar. */
+      atualizarCursosVivos(salva, plataforma);
       /* Fiel `save-config` (`boot-ipc-host.mts:151-153`): depois de gravar a
          config com sucesso, `stopBridge('configuração salva')` antes de aplicar. */
       if (typeof deps.invalidarConnect === 'function') deps.invalidarConnect('configuração salva');
@@ -771,6 +827,30 @@ export function criarMetodosConfig(deps) {
   /* A guardada sync (null antes da carga ou no legado): o espelho do
      `live.config` fiel que o menu nativo lê (`desk-menu.cjs:78`). */
   const configGuardadaAtual = () => configGuardada;
-  const adotarConfigPromovida = (/** @type {any} */ config) => { configGuardada = normalizarConfig(config, {}); };
-  return {metodos, construirDadosIniciais, carregarConfig, configGuardadaAtual, configSemMaterias, cursoAtivoConfig, bibliotecaCursoConfig, pastaMateriaAtiva, adotarConfigPromovida};
+  /* Adoção pós-promoção Livre (`free-promotion-host.cjs:160-161`):
+     `live.config = normalize(...); live.courses = mergeCourses(live.config)`
+     — sem `appendLog`, como a fiel. */
+  const adotarConfigPromovida = async (/** @type {any} */ config) => {
+    configGuardada = normalizarConfig(config, {});
+    await atualizarVaultExiste();
+    atualizarCursosVivos(configGuardada, plataformaConfig(), () => {});
+  };
+  /* Adoção de pacote importado (`main.cjs:280-284`): entra no config gravado
+     e `courses = mergeCourses(config, appendLog)`. */
+  const adotarCursoImportado = async (/** @type {any} */ curso) => {
+    if (!configGuardada) await carregarConfig();
+    if (!configGuardada || modo !== 'config') return null;
+    const base = configGuardada;
+    const next = normalizarConfig({...base, courses: [...(Array.isArray(base.courses) ? base.courses : []), curso]}, {guardada: base});
+    await deps.invoke('casca_config_gravar', {configJson: JSON.stringify(next)});
+    configGuardada = next;
+    await atualizarVaultExiste();
+    atualizarCursosVivos(next, plataformaConfig());
+    return next;
+  };
+  return {
+    metodos, construirDadosIniciais, carregarConfig, configGuardadaAtual, configSemMaterias,
+    cursoAtivoConfig, cursosAtuais, bibliotecaCursoConfig, pastaMateriaAtiva,
+    adotarConfigPromovida, adotarCursoImportado,
+  };
 }
diff --git a/summa-nativo/tauri/casca-real/config-shim.mjs b/summa-nativo/tauri/casca-real/config-shim.mjs
index 9dbe9710..11845112 100644
--- a/summa-nativo/tauri/casca-real/config-shim.mjs
+++ b/summa-nativo/tauri/casca-real/config-shim.mjs
@@ -17,6 +17,15 @@
 import configCore from './src/generated/config.core.js';
 import coursesCore from './src/generated/courses.core.js';

+/** Rótulos padrão das matérias descobertas no cofre (`desk/courses.cjs:5`,
+ *  cópia exata; nomes da config vencem por id em `descobrirCursosConfig`). */
+export const DEFAULT_LABELS = Object.freeze({
+  'Calculus I': 'Cálculo I',
+  'Discrete Math': 'Matemática Discreta',
+  'Physics I': 'Física I',
+  'Algorithms II': 'Algoritmos II',
+});
+
 /**
  * @typedef {{
  *   invoke: (comando: string, args?: Record<string, unknown>) => Promise<unknown>,
@@ -286,6 +295,16 @@ function caminhoOcultoConfig(valor, plataforma = plataformaPadraoConfig()) {
   return dobraIdentidadeConfig(plataforma) ? normalizado.normalize('NFC') : normalizado;
 }

+/** O `path.join` do host para os caminhos exibidos das matérias descobertas
+ *  (`discoverCourses`: `path.join(vault, 'Courses', name)`), sem node:path na
+ *  webview: posix no darwin/linux e win32 no Windows. @param {string[]} partes
+ *  @param {string} [plataforma] @returns {string} */
+function juntarCaminhoConfig(partes, plataforma = plataformaPadraoConfig()) {
+  return plataforma === 'win32'
+    ? normalizarCaminhoWin32Config(partes.join('\\'))
+    : normalizarCaminhoPosixConfig(partes.join('/'));
+}
+
 /** @param {unknown} valor @param {string} [plataforma] @returns {string} `path.basename` do host */
 function basenameCaminhoConfig(valor, plataforma = plataformaPadraoConfig()) {
   const texto = String(valor ?? '');
@@ -525,22 +544,66 @@ export function sementeConfig(runtimePath) {
 }

 /**
- * As matérias visíveis (o `mergeCourses` fiel sem a descoberta do cofre, que
- * o porte não tem): o config explícito vence a oculta; as ocultas casam por
- * id OU caminho (normalizado sem barra final), dobrando caixa/forma em
- * darwin/win32 e exatas no Linux. `descobertos` é só uma lista já
- * descoberta injetada para provar a regra de ocultas do núcleo.
+ * As matérias descobertas no cofre a partir do que o comando Rust de leitura
+ * `casca_cursos_descobrir` devolveu (`{cursos: string[], erro?: string}`),
+ * espelho de `discoverCourses` (`desk/courses.cjs:25-52`): a pasta de
+ * `Courses` só entra se o Rust já conferiu diretório (symlink seguido) e
+ * `_state.md`; aqui entram os rótulos (`DEFAULT_LABELS` + `id`/`name` da
+ * config), o caminho `path.join(vaultPath, 'Courses', nome)` e a linha fiel do
+ * erro de leitura de `Courses` na área `courses`.
+ * @param {Record<string, any>} config config normalizada
+ * @param {{cursos?: string[], erro?: string} | null | undefined} descoberta resposta do comando Rust
+ * @param {(area: string, line: string) => void} [log] diário do host
+ * @param {string} [platform] plataforma do `path.join`
+ * @returns {Array<{id: string, name: string, path: string}>}
+ */
+export function descobrirCursosConfig(
+  config,
+  descoberta,
+  log = () => {},
+  platform = plataformaPadraoConfig(),
+) {
+  if (!descoberta || typeof descoberta !== 'object') return [];
+  const vault = typeof config?.vaultPath === 'string' ? config.vaultPath.trim() : '';
+  if (!vault) return [];
+  const erro = typeof descoberta.erro === 'string' ? descoberta.erro : '';
+  if (erro) log('courses', `pasta Courses do cofre ilegível (${erro}): nenhuma matéria descoberta`);
+  const pastas = Array.isArray(descoberta.cursos)
+    ? descoberta.cursos.filter((nome) => typeof nome === 'string' && nome)
+    : [];
+  /** @type {Record<string, string>} */
+  const labels = {};
+  for (const c of Array.isArray(config?.courses) ? config.courses : []) {
+    if (c?.id && c.name) labels[c.id] = c.name;
+  }
+  const nomes = {...DEFAULT_LABELS, ...labels};
+  return pastas.map((name) => ({
+    id: name,
+    name: nomes[name] || name,
+    path: juntarCaminhoConfig([vault, 'Courses', name], platform),
+  }));
+}
+
+/**
+ * As matérias visíveis (o `mergeCourses` fiel): config explícito que vence
+ * oculta; ocultas casam por id OU caminho (normalizado sem barra final),
+ * dobrando caixa/forma em darwin/win32 e exatas no Linux. `descobertos` é a
+ * lista já descoberta por `descobrirCursosConfig`. `existe` reproduz o
+ * prefiltro `fs.existsSync(c.path)` de `desk/courses.cjs:153` (aplicado ao
+ * config explícito ANTES do núcleo, como na 1.5.3; sem ele, tudo existe).
  * @param {Record<string, any>} config
  * @param {string} [platform]
  * @param {Array<{id: string, name?: string, path: string}>} [descobertos]
+ * @param {(path: string) => boolean} [existe]
  * @returns {any[]}
  */
-export function cursosVisiveisConfig(config, platform = plataformaPadraoConfig(), descobertos = []) {
+export function cursosVisiveisConfig(config, platform = plataformaPadraoConfig(), descobertos = [], existe = null) {
   const fichas = Array.isArray(config?.courses) ? config.courses : [];
   /** @type {Array<{id: string, name: string, path: string}>} */
   const cfg = [];
   for (const curso of fichas) {
     if (!curso?.path) continue;
+    if (typeof existe === 'function' && !existe(curso.path)) continue;
     cfg.push({
       id: curso.id || basenameCaminhoConfig(curso.path, platform),
       name: curso.name || '',
@@ -585,12 +648,18 @@ export function cursosVisiveisConfig(config, platform = plataformaPadraoConfig()
 /**
  * O `needsSetup` fiel (`$needsSetup`: NOT usable AND courses empty): sem
  * pasta de dados utilizável E sem nenhuma matéria, a primeira abertura tem vez.
+ * A lista de matérias é o `live.courses` mesclado (config + descobertas),
+ * como `needsSetup(live.config, live.courses)` em `boot-ipc-host.mts:107`;
+ * sem o terceiro argumento cai em `config.courses` (compatibilidade dos
+ * chamadores antigos).
  * @param {Record<string, any>} config
  * @param {boolean} vaultExiste
+ * @param {any[] | null} [cursos]
  * @returns {boolean}
  */
-export function precisaDeSetupConfig(config, vaultExiste) {
-  return vaultExiste !== true && (Array.isArray(config.courses) ? config.courses : []).length === 0;
+export function precisaDeSetupConfig(config, vaultExiste, cursos = null) {
+  const lista = Array.isArray(cursos) ? cursos : (Array.isArray(config.courses) ? config.courses : []);
+  return vaultExiste !== true && lista.length === 0;
 }

 /**
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 95d29788..be396814 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -2652,18 +2652,20 @@ const livreMateriais = criarMateriaisLivres(livreSessoes, {
     nomeOrigem: pedido.nomeOrigem, dirCurso: pedido.dirCurso,
   }),
   resolverCursoSalvar: async () => {
+    await metodosConfig.carregarConfig().catch(() => null);
     const id = String(estadoEmMemoria.activeCourseId || estadoEmMemoria.courseId || '');
     if (!id || id === ID_LIVRE) return null;
-    const lida = /** @type {any} */ (await invoke('casca_config_ler').catch(() => null));
-    const config = /** @type {any} */ (lida?.config ?? null);
-    const curso = (Array.isArray(config?.courses) ? config.courses : []).find((/** @type {any} */ item) => item && item.id === id);
+    /* `free-host.cjs:84`: `courses().find(c=>c.id===courseId())` sobre o
+       `live.courses` mesclado (inclui a matéria descoberta no cofre). */
+    const curso = metodosConfig.cursosAtuais().find((/** @type {any} */ item) => item && item.id === id);
     if (curso) return {id: String(curso.id), nome: String(curso.name || ''), name: String(curso.name || ''), path: String(curso.path || '')};
     return {id, nome: 'Curso B.1', name: 'Curso B.1', path: ''};
   },
   listarCursos: async () => {
-    const lida = /** @type {any} */ (await invoke('casca_config_ler').catch(() => null));
-    const config = /** @type {any} */ (lida?.config ?? null);
-    return (Array.isArray(config?.courses) ? config.courses : [])
+    await metodosConfig.carregarConfig().catch(() => null);
+    /* `free-host.cjs:98`: `courses().find(c=>c.id===payload?.courseId)` sobre
+       o `live.courses` mesclado (a descoberta do cofre aparece aqui). */
+    return metodosConfig.cursosAtuais()
       .filter((/** @type {any} */ curso) => curso && curso.id !== ID_LIVRE)
       .map((/** @type {any} */ curso) => ({
         id: String(curso.id), nome: String(curso.name || ''), name: String(curso.name || ''), path: String(curso.path || ''),
@@ -2785,7 +2787,7 @@ const livreMateriais = criarMateriaisLivres(livreSessoes, {
     escopoLegadoVar = null;
     await turnoPrincipal.aguardar();
     turnoPrincipal.reiniciarServico?.();
-    metodosConfig.adotarConfigPromovida(alvo.configAtualizada);
+    await metodosConfig.adotarConfigPromovida(alvo.configAtualizada);
     cursoAntesDoLivre = null;
     const idPromovido = String(alvo.cursoId || '');
     const salvo = sanitizarEstadoCurso(alvo.courseState || {});
@@ -4997,16 +4999,18 @@ async function autorizadasBiblioteca() {
   };
   const cursoCorrente = String(cursoAtualB7().id || estadoEmMemoria.courseId || 'curso-b1');
   const nomeAbaLivre = idioma === 'en' ? 'Free' : 'Livre';
-  const cfgBiblioteca = metodosConfig.configGuardadaAtual();
+  /* `session-library-host.cjs:55`: percorre o `live.courses` mesclado — a
+     matéria descoberta no cofre entra na biblioteca com o nome dela. */
+  const cursosBiblioteca = metodosConfig.cursosAtuais();
   /** @type {Map<string, string>} */
   const nomesCursos = new Map();
-  for (const curso of Array.isArray(cfgBiblioteca?.courses) ? cfgBiblioteca.courses : []) {
+  for (const curso of cursosBiblioteca) {
     if (curso?.id) nomesCursos.set(String(curso.id), String(curso.name || curso.id));
   }
   const nomeSintetico = typeof estadoEmMemoria.courseName === 'string' && estadoEmMemoria.courseName
     ? estadoEmMemoria.courseName : 'Estudo (B.1)';
   const idsCursos = new Set([...nomesCursos.keys(), cursoCorrente]);
-  if (!cfgBiblioteca || !Array.isArray(cfgBiblioteca.courses) || !cfgBiblioteca.courses.length) idsCursos.add('curso-b1');
+  if (!cursosBiblioteca.length) idsCursos.add('curso-b1');
   const caminhoAtual = sessoes.caminhoAtualDoCurso(cursoCorrente);
   for (const cursoId of idsCursos) {
     if (cursoId === ID_LIVRE) continue;
@@ -5100,9 +5104,8 @@ const biblioteca = criarBiblioteca({
       return abrirLegado(alvo.session, alvo.courseId, 'abrir conversa de outra matéria');
     }
     const corrente = cursoAtualB7().id;
-    const cfg = metodosConfig.configGuardadaAtual();
     let destino = alvo.courseId;
-    if (destino === 'curso-b1' && cfg && !cfg.courses.some((curso) => curso.id === destino)) {
+    if (destino === 'curso-b1' && !metodosConfig.cursosAtuais().some((/** @type {any} */ curso) => curso.id === destino)) {
       // A loja legada de conversas não guarda a matéria de cada sessão.
       destino = corrente === ID_LIVRE
         ? metodosConfig.cursoAtivoConfig({activeCourseId: cursoAntesDoLivre?.courseId})?.id || destino
@@ -6775,14 +6778,15 @@ function cursoAtivoIdBackup() {
 }

 /** A lista de cursos do Backup/Compartilhar no boot (`boot-host.mts:124` +
- *  `main.cjs:88,270`): a config guardada manda; cursos adotados na sessão
- *  entram no fim, sem duplicar id. */
+ *  `main.cjs:88,270`): o `live.courses` fiel (config explícito existente +
+ *  cofre descoberto − ocultas); cursos adotados na sessão entram no fim, sem
+ *  duplicar id. Em `main.cjs:269` o backup recebe `courses:()=>courses` —
+ *  a mesma lista viva mesclada. */
 function cursosBackup() {
-  const config = metodosConfig.configGuardadaAtual();
-  const daConfig = config && Array.isArray(config.courses) ? config.courses : [];
+  const atuais = metodosConfig.cursosAtuais();
   const extras = (Array.isArray(estadoEmMemoria.courses) ? estadoEmMemoria.courses : [])
-    .filter((/** @type {any} */ curso) => !daConfig.some((/** @type {any} */ item) => item?.id === curso?.id));
-  return [...daConfig, ...extras];
+    .filter((/** @type {any} */ curso) => !atuais.some((/** @type {any} */ item) => item?.id === curso?.id));
+  return [...atuais, ...extras];
 }

 function backupPreguicoso() {
@@ -6837,9 +6841,9 @@ function backupPreguicoso() {
         await metodosConfig.carregarConfig(true);
         if (cursoSalvo !== null) {
           /* `target` do `afterRestore` fiel (`main.cjs:277-278`): a matéria
-             de `state.courseId` ou a primeira da config, senão a Livre. */
-          const configRestaurada = metodosConfig.configGuardadaAtual();
-          const cursos = Array.isArray(configRestaurada?.courses) ? configRestaurada.courses : [];
+             de `state.courseId` ou a primeira do `live.courses` recém-mesclado
+             por `mergeCourses(config, appendLog)`, senão a Livre. */
+          const cursos = metodosConfig.cursosAtuais();
           const alvo = cursoSalvo === ID_LIVRE
             ? ID_LIVRE
             : (cursos.find((/** @type {any} */ curso) => curso?.id === cursoSalvo)?.id || cursos[0]?.id || ID_LIVRE);
@@ -6868,6 +6872,14 @@ function backupPreguicoso() {
       },
       adotarMaterial: async (resultado) => {
         const curso = resultado.course;
+        /* `main.cjs:280-284` (adopt): a matéria importada entra no config
+           gravado e `courses = mergeCourses(config, appendLog)` a soma ao
+           `live.courses` (config + cofre descoberto − ocultas). O extra em
+           `estadoEmMemoria.courses` segue para o fallback de testes antigos
+           sem config carregada. */
+        if (curso?.id) {
+          await metodosConfig.adotarCursoImportado({id: curso.id, name: curso.name, path: curso.path}).catch(() => null);
+        }
         const lista = Array.isArray(estadoEmMemoria.courses) ? estadoEmMemoria.courses : [];
         if (curso?.id && !lista.some((item) => item?.id === curso.id)) {
           estadoEmMemoria = {...estadoEmMemoria, courses: [...lista, {id: curso.id, name: curso.name, path: curso.path}]};
diff --git a/summa-nativo/tauri/scripts/provar-materias-descoberta-cofre.mjs b/summa-nativo/tauri/scripts/provar-materias-descoberta-cofre.mjs
new file mode 100644
index 00000000..341e7725
--- /dev/null
+++ b/summa-nativo/tauri/scripts/provar-materias-descoberta-cofre.mjs
@@ -0,0 +1,241 @@
+// @ts-check
+/* Prova de paridade da descoberta de matérias no cofre contra o `courses.cjs`
+   REAL da 1.5.3 (extraído para uma pasta temporária):
+     - 1.5.3: `discoverCourses`/`mergeCourses` de `desk/courses.cjs:25-52,147-173`;
+     - porte: `descobrirCursosConfig` + `cursosVisiveisConfig` de
+       `casca-real/config-shim.mjs` sobre a mesma resposta sintética do comando
+       Rust `casca_cursos_descobrir` (o adaptador abaixo replica o contrato do
+       comando; o Rust de verdade tem testes próprios em `src-tauri/src/config.rs`).
+   Cobre: pasta com/sem `_state.md`, arquivo no lugar de pasta, symlink válido
+   e quebrado, `Courses` ausente/arquivo/sem permissão, rótulo padrão, rótulo da
+   config, oculta por id e por caminho, caixa diferente (darwin/win32 × linux),
+   matéria na config e descoberta ao mesmo tempo. Só cofre sintético em pasta
+   temporária; nada é escrito no cofre; a pasta temporária é apagada no fim.
+
+   Uso: node scripts/provar-materias-descoberta-cofre.mjs <pasta-extraida-da-1.5.3>
+   extraia com: git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C <tmp>
+*/
+import assert from 'node:assert/strict';
+import fs from 'node:fs';
+import os from 'node:os';
+import path from 'node:path';
+import {createRequire} from 'node:module';
+import {descobrirCursosConfig, cursosVisiveisConfig} from '../casca-real/config-shim.mjs';
+
+const dir153 = process.argv[2];
+if (!dir153) {
+  console.error('uso: node scripts/provar-materias-descoberta-cofre.mjs <pasta-extraida-da-1.5.3>');
+  process.exit(2);
+}
+const caminhoCourses = path.resolve(dir153, 'desk', 'courses.cjs');
+if (!fs.existsSync(caminhoCourses)) {
+  console.error(`1.5.3 não encontrada em ${caminhoCourses} (extraia com: git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C <tmp>)`);
+  process.exit(2);
+}
+const require153 = createRequire(import.meta.url);
+const courses153 = require153(caminhoCourses);
+const {discoverCourses, mergeCourses} = courses153;
+
+/** O contrato do comando Rust `casca_cursos_descobrir` (só leitura). */
+function descobrirComando(vault) {
+  const vazio = {cursos: [], erro: ''};
+  if (!vault || typeof vault !== 'string' || !vault.trim()) return vazio;
+  const root = path.join(vault.trim(), 'Courses');
+  if (!fs.existsSync(root)) return vazio;
+  let entradas;
+  try {
+    entradas = fs.readdirSync(root);
+  } catch (erro) {
+    return {cursos: [], erro: String(/** @type {any} */ (erro)?.code || 'erro')};
+  }
+  const cursos = entradas.filter((nome) => {
+    const pasta = path.join(root, nome);
+    try {
+      if (!fs.statSync(pasta).isDirectory()) return false;
+    } catch {
+      return false;
+    }
+    return fs.existsSync(path.join(pasta, '_state.md'));
+  });
+  return {cursos, erro: ''};
+}
+
+function rotulosDaConfig(config) {
+  const labels = {};
+  for (const c of config?.courses || []) if (c?.id && c.name) labels[c.id] = c.name;
+  return labels;
+}
+
+function semExtras(lista) {
+  return lista.map((curso) => ({id: curso.id, name: curso.name, path: curso.path}));
+}
+
+function retrato(raiz) {
+  /** @type {Record<string, string>} */
+  const mapa = {};
+  const andar = (dir, prefixo) => {
+    let entradas;
+    try {
+      entradas = fs.readdirSync(dir, {withFileTypes: true});
+    } catch (erro) {
+      mapa[`${prefixo}:ilegivel`] = String(/** @type {any} */ (erro)?.code || 'erro');
+      return;
+    }
+    for (const entrada of entradas.sort((a, b) => a.name.localeCompare(b.name))) {
+      const cheio = path.join(dir, entrada.name);
+      const rel = path.relative(raiz, cheio);
+      if (entrada.isSymbolicLink()) {
+        mapa[rel] = `link:${fs.readlinkSync(cheio)}`;
+      } else if (entrada.isDirectory()) {
+        mapa[`${rel}/`] = 'dir';
+        andar(cheio, rel);
+      } else {
+        mapa[rel] = `file:${fs.readFileSync(cheio, 'utf8')}`;
+      }
+    }
+  };
+  andar(raiz, raiz);
+  return mapa;
+}
+
+const raizTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-paridade-descoberta-'));
+let proximo = 0;
+function novoCofre() {
+  proximo += 1;
+  const vault = path.join(raizTmp, `vault-${proximo}`);
+  fs.mkdirSync(path.join(vault, 'Courses'), {recursive: true});
+  return vault;
+}
+function materia(vault, nome, estado = `---\ncourse: ${nome}\n---\n`) {
+  const pasta = path.join(vault, 'Courses', nome);
+  fs.mkdirSync(pasta, {recursive: true});
+  if (estado !== null) fs.writeFileSync(path.join(pasta, '_state.md'), estado);
+  return pasta;
+}
+
+const resultados = [];
+function compararCaso(nome, vault, config, platform = process.platform, {compararCaminhos = true} = {}) {
+  const antes = fs.existsSync(vault) ? retrato(vault) : {};
+  const logs153 = [];
+  const logsPorte = [];
+  const merged153 = semExtras(mergeCourses(config, (area, linha) => logs153.push([area, linha]), platform));
+  const descoberta = descobrirComando(vault);
+  const descobertosPorte = descobrirCursosConfig(config, descoberta, (area, linha) => logsPorte.push([area, linha]), platform);
+  const mergedPorte = semExtras(cursosVisiveisConfig(config, platform, descobertosPorte, (caminho) => fs.existsSync(caminho)));
+  const comparar = (a, b) => compararCaminhos ? a : a.map(({id, name}) => ({id, name}));
+  const igualMerged = JSON.stringify(comparar(merged153, mergedPorte)) === JSON.stringify(comparar(mergedPorte, merged153));
+  const igualLogs = JSON.stringify(logs153) === JSON.stringify(logsPorte);
+  const desc153 = semExtras(discoverCourses(vault, rotulosDaConfig(config), () => {}));
+  const igualDescoberta = JSON.stringify(comparar(desc153, descobertosPorte)) === JSON.stringify(comparar(descobertosPorte, desc153));
+  const depois = fs.existsSync(vault) ? retrato(vault) : {};
+  const cofreIntacto = JSON.stringify(antes) === JSON.stringify(depois);
+  const igual = igualMerged && igualLogs && igualDescoberta && cofreIntacto;
+  assert.ok(igual, `${nome}: divergência 1.5.3×porte`);
+  resultados.push({nome, igual, merged153, mergedPorte, logs153, logsPorte, desc153, descobertosPorte});
+}
+
+try {
+  /* 1. Cofre com pastas elegíveis, pasta sem _state, arquivo e symlinks. */
+  const v1 = novoCofre();
+  materia(v1, 'Calculus I');
+  materia(v1, 'Physics I');
+  materia(v1, 'Sem Estado', null);
+  fs.writeFileSync(path.join(v1, 'Courses', 'arquivo.txt'), 'não é pasta');
+  let v1Links = '';
+  if (process.platform !== 'win32') {
+    const fora = path.join(raizTmp, 'fora-linkada');
+    fs.mkdirSync(fora, {recursive: true});
+    fs.writeFileSync(path.join(fora, '_state.md'), '---\ncourse: Linkada\n---\n');
+    fs.symlinkSync(fora, path.join(v1, 'Courses', 'Linkada'));
+    fs.symlinkSync(path.join(raizTmp, 'nao-existe'), path.join(v1, 'Courses', 'Quebrado'));
+    const foraSem = path.join(raizTmp, 'fora-sem-estado');
+    fs.mkdirSync(foraSem, {recursive: true});
+    fs.symlinkSync(foraSem, path.join(v1, 'Courses', 'LinkSemEstado'));
+    v1Links = ' + symlink válido/quebrado/sem estado';
+  }
+  compararCaso(`cofre básico (estado/sem _state/arquivo${v1Links})`, v1, {vaultPath: v1, courses: []});
+
+  /* 2. Courses ausente. */
+  const v2 = path.join(raizTmp, 'vault-ausente');
+  fs.mkdirSync(v2, {recursive: true});
+  compararCaso('Courses ausente', v2, {vaultPath: v2, courses: []});
+
+  /* 3. Courses sendo arquivo. */
+  const v3 = path.join(raizTmp, 'vault-courses-arquivo');
+  fs.mkdirSync(v3, {recursive: true});
+  fs.writeFileSync(path.join(v3, 'Courses'), 'arquivo no lugar da pasta');
+  compararCaso('Courses como arquivo (ENOTDIR + log)', v3, {vaultPath: v3, courses: []});
+
+  /* 4. Courses sem permissão de leitura (unix não-root). */
+  if (process.platform !== 'win32') {
+    const v4 = novoCofre();
+    materia(v4, 'Calculus I');
+    const courses4 = path.join(v4, 'Courses');
+    fs.chmodSync(courses4, 0o000);
+    try {
+      compararCaso('Courses sem permissão (EACCES + log)', v4, {vaultPath: v4, courses: []});
+    } finally {
+      fs.chmodSync(courses4, 0o755);
+    }
+  }
+
+  /* 5. Rótulos padrão (DEFAULT_LABELS) e caixa. */
+  const v5 = novoCofre();
+  for (const nome of ['Calculus I', 'Discrete Math', 'Physics I', 'Algorithms II', 'Matéria Sem Rótulo']) materia(v5, nome);
+  compararCaso('rótulo padrão (DEFAULT_LABELS)', v5, {vaultPath: v5, courses: []});
+
+  /* 6. Rótulo da config vence o padrão (mesmo com a pasta da config ausente). */
+  const v6 = novoCofre();
+  materia(v6, 'Calculus I');
+  compararCaso('rótulo da config (por id, sem inventar)', v6, {
+    vaultPath: v6,
+    courses: [{id: 'Calculus I', name: 'Meu Cálculo', path: path.join(raizTmp, 'pasta-que-nao-existe')}],
+  });
+
+  /* 7. Matéria na config e descoberta ao mesmo tempo (não duplica). */
+  const v7 = novoCofre();
+  const pasta7 = materia(v7, 'Calculus I');
+  compararCaso('matéria na config e descoberta ao mesmo tempo', v7, {
+    vaultPath: v7,
+    courses: [{id: 'Calculus I', name: 'Cálculo da Config', path: pasta7}],
+  });
+
+  /* 8. Oculta por id. */
+  const v8 = novoCofre();
+  materia(v8, 'Calculus I');
+  compararCaso('oculta por id', v8, {
+    vaultPath: v8, courses: [], hiddenCourses: [{id: 'Calculus I', path: ''}],
+  });
+
+  /* 9. Oculta por caminho. */
+  const v9 = novoCofre();
+  const pasta9 = materia(v9, 'Calculus I');
+  compararCaso('oculta por caminho', v9, {
+    vaultPath: v9, courses: [], hiddenCourses: [{id: 'outro-id', path: pasta9}],
+  });
+
+  /* 10. Caixa diferente: darwin/win32 dobram, linux casa exato. */
+  const v10 = novoCofre();
+  materia(v10, 'Calculus I');
+  const ocultaCaixa = {vaultPath: v10, courses: [], hiddenCourses: [{id: 'calculus i', path: ''}]};
+  for (const plataforma of ['darwin', 'win32', 'linux']) {
+    const esperadoVazio = plataforma !== 'linux';
+    compararCaso(`caixa diferente em ${plataforma} (oculta minúscula × Calculus I)`, v10, ocultaCaixa, plataforma, {
+      compararCaminhos: plataforma !== 'win32' || process.platform === 'win32',
+    });
+    const ultimo = resultados[resultados.length - 1];
+    assert.equal(ultimo.mergedPorte.length === 0, esperadoVazio, `${plataforma}: visibilidade por caixa`);
+  }
+  compararCaso('caixa visível em win32 (id/nome; separador é o do host simulado)', v10, {vaultPath: v10, courses: []}, 'win32', {compararCaminhos: false});
+
+  console.log('caso | 1.5.3 | porte | igual');
+  for (const r of resultados) {
+    const fmt = (/** @type {any[]} */ lista) => lista.map((c) => `${c.id}${c.name && c.name !== c.id ? `(${c.name})` : ''}`).join(', ') || '[]';
+    const logs = (/** @type {any[][]} */ lista) => lista.map(([a, l]) => `${a}:${l}`).join(' | ') || '—';
+    console.log(`${r.nome} | ${fmt(r.merged153)} | ${fmt(r.mergedPorte)} | ${r.igual ? 'sim' : 'NÃO'}`);
+    if (r.logs153.length || r.logsPorte.length) console.log(`  log 1.5.3: ${logs(r.logs153)}\n  log porte: ${logs(r.logsPorte)}`);
+  }
+  console.log(`\nTODOS IGUAIS: ${resultados.every((r) => r.igual)} (${resultados.length} casos); cofre intacto em todos.`);
+} finally {
+  fs.rmSync(raizTmp, {recursive: true, force: true});
+}
diff --git a/summa-nativo/tauri/src-tauri/src/config.rs b/summa-nativo/tauri/src-tauri/src/config.rs
index c81d934d..c395c7ec 100644
--- a/summa-nativo/tauri/src-tauri/src/config.rs
+++ b/summa-nativo/tauri/src-tauri/src/config.rs
@@ -59,6 +59,7 @@ fn codigo_erro_io(erro: &std::io::Error) -> String {
             32 | 33 => "EBUSY",
             39 | 112 => "ENOSPC",
             80 | 183 => "EEXIST",
+            267 => "ENOTDIR",
             _ => "",
         };
         #[cfg(not(any(unix, windows)))]
@@ -402,6 +403,77 @@ pub fn casca_config_ler(estado: tauri::State<'_, crate::EstadoConfig>) -> Config
     ConfigLida { existe: config.is_some(), config, vault_existe, caminhos_cursos_existentes }
 }

+/// O que `casca_cursos_descobrir` devolve: os nomes das pastas de
+/// `<vaultPath>/Courses` que são diretório (symlink seguido; link quebrado
+/// fica fora) e têm `_state.md`, na ordem do `readdirSync`; e o código do
+/// erro no formato do Node (`ENOTDIR`, `EACCES`, ...) quando `Courses`
+/// existe mas não dá para listar — é o código da linha fiel
+/// `pasta Courses do cofre ilegível (<código>): nenhuma matéria descoberta`.
+#[derive(Debug, Serialize, PartialEq)]
+pub struct CursosDescoberta {
+    pub cursos: Vec<String>,
+    #[serde(skip_serializing_if = "Option::is_none")]
+    pub erro: Option<String>,
+}
+
+fn vault_path_do_config(config: Option<&Value>) -> Option<String> {
+    config?
+        .get("vaultPath")?
+        .as_str()
+        .map(str::trim)
+        .filter(|v| !v.is_empty())
+        .map(str::to_string)
+}
+
+fn descobrir_cursos_no_vault(vault: Option<&str>) -> CursosDescoberta {
+    let Some(vault) = vault.map(str::trim).filter(|v| !v.is_empty()) else {
+        return CursosDescoberta { cursos: Vec::new(), erro: None };
+    };
+    let root = Path::new(vault).join("Courses");
+    if !root.exists() {
+        return CursosDescoberta { cursos: Vec::new(), erro: None };
+    }
+    let entradas = match std::fs::read_dir(&root) {
+        Ok(entradas) => entradas,
+        Err(erro) => {
+            let codigo = codigo_erro_io(&erro);
+            return CursosDescoberta {
+                cursos: Vec::new(),
+                erro: Some(if codigo.is_empty() { "erro".to_string() } else { codigo }),
+            };
+        }
+    };
+    let mut cursos = Vec::new();
+    for entrada in entradas.flatten() {
+        let pasta = entrada.path();
+        let nome = entrada.file_name().to_string_lossy().into_owned();
+        /* `metadata` segue symlink (o `statSync` fiel); link quebrado ou sem
+           permissão cai no `unwrap_or(false)` e fica fora. `_state.md` também
+           segue link, como `existsSync`. */
+        let eh_diretorio = std::fs::metadata(&pasta).map(|meta| meta.is_dir()).unwrap_or(false);
+        if eh_diretorio && pasta.join("_state.md").exists() {
+            cursos.push(nome);
+        }
+    }
+    CursosDescoberta { cursos, erro: None }
+}
+
+fn descobrir_cursos_config(config: Option<&Value>) -> CursosDescoberta {
+    let vault = vault_path_do_config(config);
+    descobrir_cursos_no_vault(vault.as_deref())
+}
+
+/// Leitura pura: lê o `config.json` isolado da casca (o `vaultPath` gravado;
+/// nenhum caminho vem da webview) e devolve as matérias de
+/// `<vault>/Courses` com `_state.md` na ordem do `readdirSync`. Nada é
+/// escrito — nem no config, nem no cofre.
+#[tauri::command]
+pub fn casca_cursos_descobrir(estado: tauri::State<'_, crate::EstadoConfig>) -> CursosDescoberta {
+    let dir = estado.0.lock().map(|c| c.casca_dir.clone()).unwrap_or_default();
+    let config = ler_json_objeto(&caminho_config(&dir));
+    descobrir_cursos_config(config.as_ref())
+}
+
 /// Recusa de `runtimePath` diferente da pasta da casca, como a fiel
 /// (`err.runtime.cannotChange` de `boot-ipc-host.mts`): o payload
 /// inicial manda `cfg.runtimePath || dirCasca()`, então salvar sem
@@ -771,6 +843,91 @@ mod testes {
         dir
     }

+    #[test]
+    fn cursos_descoberta_espelha_discover_courses() {
+        let dir = dir_temporario("cursos-cofre");
+        let vault = dir.join("vault");
+        let courses = vault.join("Courses");
+        std::fs::create_dir_all(courses.join("Calculus I")).unwrap();
+        std::fs::write(courses.join("Calculus I").join("_state.md"), "---\ncourse: Calculus I\n---\n").unwrap();
+        std::fs::create_dir_all(courses.join("Sem Estado")).unwrap();
+        std::fs::write(courses.join("arquivo.txt"), "não é pasta").unwrap();
+        let mut esperados = vec!["Calculus I".to_string()];
+        #[cfg(unix)]
+        {
+            use std::os::unix::fs::symlink;
+            let fora = dir.join("fora").join("Linkada");
+            std::fs::create_dir_all(&fora).unwrap();
+            std::fs::write(fora.join("_state.md"), "---\ncourse: Linkada\n---\n").unwrap();
+            symlink(&fora, courses.join("Linkada")).unwrap();
+            symlink(dir.join("nao-existe"), courses.join("Quebrado")).unwrap();
+            let fora_sem_estado = dir.join("fora").join("SemEstadoLinkado");
+            std::fs::create_dir_all(&fora_sem_estado).unwrap();
+            symlink(&fora_sem_estado, courses.join("LinkSemEstado")).unwrap();
+            esperados.push("Linkada".to_string());
+        }
+        let config = serde_json::json!({ "vaultPath": vault.to_string_lossy() });
+        let lida = descobrir_cursos_config(Some(&config));
+        assert_eq!(lida.erro, None);
+        let mut achados = lida.cursos.clone();
+        achados.sort();
+        let mut ordenados = esperados.clone();
+        ordenados.sort();
+        assert_eq!(achados, ordenados, "só pasta-diretório com _state.md (symlink válido segue; quebrado e sem estado ficam fora)");
+        /* A ordem é a do read_dir (o readdirSync do Node), sem ordenação: */
+        let da_varredura: Vec<String> = std::fs::read_dir(&courses)
+            .unwrap()
+            .flatten()
+            .map(|e| e.file_name().to_string_lossy().into_owned())
+            .filter(|nome| esperados.iter().any(|alvo| alvo == nome))
+            .collect();
+        assert_eq!(lida.cursos, da_varredura, "ordem do readdir preservada");
+        assert_eq!(
+            descobrir_cursos_no_vault(None),
+            CursosDescoberta { cursos: Vec::new(), erro: None }
+        );
+        assert_eq!(
+            descobrir_cursos_config(Some(&serde_json::json!({ "vaultPath": "" }))),
+            CursosDescoberta { cursos: Vec::new(), erro: None }
+        );
+        assert_eq!(
+            descobrir_cursos_no_vault(Some(dir.join("sem-cofre").to_string_lossy().as_ref())),
+            CursosDescoberta { cursos: Vec::new(), erro: None },
+            "Courses ausente devolve vazio sem erro"
+        );
+        std::fs::remove_dir_all(&dir).unwrap();
+    }
+
+    #[test]
+    fn cursos_descoberta_courses_arquivo_devolve_enotdir() {
+        let dir = dir_temporario("cursos-arquivo");
+        let vault = dir.join("vault");
+        std::fs::create_dir_all(&vault).unwrap();
+        std::fs::write(vault.join("Courses"), "sou um arquivo").unwrap();
+        let lida = descobrir_cursos_no_vault(Some(vault.to_string_lossy().as_ref()));
+        assert!(lida.cursos.is_empty());
+        assert_eq!(lida.erro.as_deref(), Some("ENOTDIR"));
+        assert_eq!(std::fs::read_to_string(vault.join("Courses")).unwrap(), "sou um arquivo");
+        std::fs::remove_dir_all(&dir).unwrap();
+    }
+
+    #[cfg(unix)]
+    #[test]
+    fn cursos_descoberta_sem_permissao_devolve_eacces() {
+        use std::os::unix::fs::PermissionsExt;
+        let dir = dir_temporario("cursos-permissao");
+        let vault = dir.join("vault");
+        let courses = vault.join("Courses");
+        std::fs::create_dir_all(courses.join("Calculus I")).unwrap();
+        std::fs::write(courses.join("Calculus I").join("_state.md"), "x").unwrap();
+        std::fs::set_permissions(&courses, std::fs::Permissions::from_mode(0o000)).unwrap();
+        let lida = descobrir_cursos_no_vault(Some(vault.to_string_lossy().as_ref()));
+        std::fs::set_permissions(&courses, std::fs::Permissions::from_mode(0o755)).unwrap();
+        assert!(lida.cursos.is_empty());
+        assert_eq!(lida.erro.as_deref(), Some("EACCES"));
+        std::fs::remove_dir_all(&dir).unwrap();
+    }
+
     #[test]
     fn config_lida_lista_so_caminhos_de_curso_existentes() {
         let dir = dir_temporario("cursos-existentes");
diff --git a/summa-nativo/tauri/src-tauri/src/lib.rs b/summa-nativo/tauri/src-tauri/src/lib.rs
index 6ac59248..e1cbad0d 100644
--- a/summa-nativo/tauri/src-tauri/src/lib.rs
+++ b/summa-nativo/tauri/src-tauri/src/lib.rs
@@ -2115,6 +2115,7 @@ pub fn run() {
             conferir::casca_conferir_global_definir,
             config::casca_config_ler,
             config::casca_config_gravar,
+            config::casca_cursos_descobrir,
             config::casca_bookmarks_ler,
             config::casca_bookmarks_gravar,
             config::casca_listar_pdfs,
diff --git a/summa-nativo/tauri/tests/casca-materias-descoberta-cofre-shim.test.mjs b/summa-nativo/tauri/tests/casca-materias-descoberta-cofre-shim.test.mjs
new file mode 100644
index 00000000..6cfed052
--- /dev/null
+++ b/summa-nativo/tauri/tests/casca-materias-descoberta-cofre-shim.test.mjs
@@ -0,0 +1,316 @@
+// @ts-check
+/* Descoberta de matérias no cofre pela FIAÇÃO REAL do shim (`shim-boot.mjs`
+   importado com invoke fake sobre cofre sintético em pasta temporária):
+   - boot em modo config mostra a matéria de `<vault>/Courses/<matéria>/_state.md`
+     em `courses`/`visibleCourses`, ativa a primeira e não grava no cofre;
+   - Salvar tira a descoberta do formulário -> entra em `hiddenCourses`; devolver
+     a mesma pasta tira das ocultas; nada é escrito no cofre;
+   - `backupActiveCourse` (backupShare/cursosBackup) enxerga a matéria descoberta;
+   - promoção da Livre (`freePromote`) remescla `live.config` e mantém a
+     descoberta junto da matéria promovida.
+   Só dados sintéticos; nunca o cofre real. */
+import test from 'node:test';
+import assert from 'node:assert/strict';
+import fs from 'node:fs';
+import os from 'node:os';
+import path from 'node:path';
+import {nucleos, ajudantes} from '../casca-real/nucleos-casca.mjs';
+
+/** O contrato do comando Rust `casca_cursos_descobrir` sobre o cofre sintético. */
+function descobrirComandoSintetico(/** @type {string | null | undefined} */ vault) {
+  if (!vault || typeof vault !== 'string' || !vault.trim()) return {cursos: [], erro: ''};
+  const root = path.join(vault.trim(), 'Courses');
+  if (!fs.existsSync(root)) return {cursos: [], erro: ''};
+  let entradas;
+  try {
+    entradas = fs.readdirSync(root);
+  } catch (erro) {
+    return {cursos: [], erro: String(/** @type {any} */ (erro)?.code || 'erro')};
+  }
+  const cursos = entradas.filter((nome) => {
+    const pasta = path.join(root, nome);
+    try {
+      if (!fs.statSync(pasta).isDirectory()) return false;
+    } catch {
+      return false;
+    }
+    return fs.existsSync(path.join(pasta, '_state.md'));
+  });
+  return {cursos, erro: ''};
+}
+
+function cofreSintetico(/** @type {string[]} */ nomes) {
+  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-shim-descoberta-'));
+  const vault = path.join(base, 'vault');
+  fs.mkdirSync(path.join(vault, 'Courses'), {recursive: true});
+  for (const nome of nomes) {
+    const pasta = path.join(vault, 'Courses', nome);
+    fs.mkdirSync(pasta, {recursive: true});
+    fs.writeFileSync(path.join(pasta, '_state.md'), `---\ncourse: ${nome}\n---\n`);
+  }
+  return {base, vault};
+}
+
+function retratoCofre(/** @type {string} */ raiz) {
+  /** @type {Record<string, string>} */
+  const mapa = {};
+  const andar = (/** @type {string} */ dir) => {
+    for (const entrada of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
+      const cheio = path.join(dir, entrada.name);
+      if (entrada.isDirectory()) andar(cheio);
+      else mapa[path.relative(raiz, cheio)] = fs.readFileSync(cheio, 'utf8');
+    }
+  };
+  if (fs.existsSync(raiz)) andar(raiz);
+  return mapa;
+}
+
+function estadoLivreSintetico() {
+  return {
+    courseId: 'mesa-free',
+    activeCourseId: 'mesa-free',
+    free: {
+      activeId: 's1',
+      sessions: {
+        s1: {
+          nativePath: 'free-session:s1', engine: 'opencode', draft: '',
+          pdfs: [], pdfRotations: {}, study: {title: '', xopp: ''},
+          referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: '',
+        },
+      },
+      workspaces: {
+        s1: {
+          version: 2, id: 's1', title: 'Sessão livre', draft: '',
+          nativePath: 'free-session:s1', materials: [], promotion: null, rev: 0,
+          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
+        },
+      },
+    },
+    quadro: {},
+  };
+}
+
+/**
+ * Sobe o shim real (uma instância por `sufixo`) com config/desk em memória,
+ * cofre sintético em tmp e invoke fake que responde descoberta de verdade.
+ * @param {{sufixo: string, vault: string, estadoInicial: Record<string, any>, configInicial: Record<string, any>, pastaPaiPromocao?: string}} opcoes
+ */
+async function subirCasca({sufixo, vault, estadoInicial, configInicial, pastaPaiPromocao = ''}) {
+  const dirCasca = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-shim-casca-'));
+  let estadoJson = JSON.stringify(estadoInicial);
+  let configAtual = JSON.parse(JSON.stringify(configInicial));
+  /** @type {Array<{area: string, level: string, mensagem: string}>} */
+  const logsDesk = [];
+  /** @type {string[]} */
+  const pastasAbertas = [];
+  const estudo = new Map();
+  const platform = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux';
+  let proximoId = 0;
+  const promo = {plano: /** @type {any} */ (null)};
+  globalThis.__summaB7 = {nucleos, ajudantes};
+  globalThis.window = globalThis;
+  globalThis.location = /** @type {any} */ ({search: '?lang=pt-BR', href: 'http://tauri.localhost/?lang=pt-BR'});
+  globalThis.__TAURI_INTERNALS__ = {
+    invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
+      if (comando === 'casca_config') {
+        return {
+          dir: dirCasca, platform, estadoJson, medir: false, pdf: null, livre: false, virgem: false,
+          tutorFake: false, tutorReal: false, tutorBinario: '', tutorVersaoAntiga: '', capturarDisponivel: false,
+        };
+      }
+      if (comando === 'casca_config_ler') {
+        const caminhos = (Array.isArray(configAtual?.courses) ? configAtual.courses : [])
+          .map((/** @type {any} */ c) => (typeof c?.path === 'string' ? c.path : ''))
+          .filter((/** @type {string} */ p) => p && fs.existsSync(p));
+        return {
+          existe: true,
+          config: JSON.parse(JSON.stringify(configAtual)),
+          vault_existe: Boolean(typeof configAtual?.vaultPath === 'string' && configAtual.vaultPath
+            && fs.existsSync(configAtual.vaultPath)),
+          caminhos_cursos_existentes: caminhos,
+        };
+      }
+      if (comando === 'casca_cursos_descobrir') {
+        assert.deepEqual(args ?? {}, {}, 'o comando não recebe caminho da webview');
+        return descobrirComandoSintetico(configAtual?.vaultPath);
+      }
+      if (comando === 'casca_config_gravar') {
+        configAtual = JSON.parse(args.configJson);
+        return {ok: true};
+      }
+      if (comando === 'casca_gravar_estado') {
+        estadoJson = args.estadoJson;
+        return null;
+      }
+      if (comando === 'casca_desk_log') {
+        logsDesk.push({area: String(args.area || ''), level: String(args.level || ''), mensagem: String(args.mensagem || '')});
+        return null;
+      }
+      if (comando === 'casca_barra_modo') return 'system';
+      if (comando === 'casca_escolher') {
+        if (args?.tipo === 'pasta' && pastaPaiPromocao) return {caminho: pastaPaiPromocao};
+        return null;
+      }
+      if (comando === 'casca_livre_promover_preparar') {
+        proximoId += 1;
+        const nomePasta = `${args.nomePastaBase}`;
+        promo.plano = {
+          status: 'prepared', token: args.token, at: '',
+          folderName: nomePasta, folderPath: path.join(String(args.parentDir), nomePasta),
+          parentDir: String(args.parentDir), stagingPath: path.join(String(args.parentDir), `.staging-${args.token}`),
+          materials: (args.materiais || []).map((/** @type {any} */ m) => ({name: m.name, bytes: m.bytes, sha256: m.sha256})),
+          courseId: '', courseName: '',
+        };
+        return promo.plano;
+      }
+      if (comando === 'casca_livre_promover_commit') {
+        const plano = promo.plano || args.plano;
+        if (plano?.folderPath) fs.mkdirSync(plano.folderPath, {recursive: true});
+        return null;
+      }
+      if (comando === 'casca_livre_promover_desfazer') return null;
+      if (comando === 'casca_livre_diario_abrir') return null;
+      if (comando === 'casca_livre_diario_marcar') return null;
+      if (comando === 'casca_livre_diario_restaurar') return null;
+      if (comando === 'casca_livre_diario_concluir') return null;
+      if (comando === 'casca_livre_diarios_listar') return [];
+      if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
+      if (comando === 'casca_estudo_gravar') { estudo.set(args.nome, args.texto); return null; }
+      if (comando === 'casca_estudo_quarentenar') return null;
+      if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
+      if (comando === 'casca_retomada_ler') return null;
+      if (comando === 'casca_listar_pdfs') {
+        const dir = String(args.dir || '');
+        if (configAtual?.vaultPath && dir === path.join(String(configAtual.vaultPath), 'Courses', 'Physics I')) {
+          return [{name: 'aula-sintetica.pdf', path: path.join(dir, 'aula-sintetica.pdf'), folder: ''}];
+        }
+        return [];
+      }
+      if (comando === 'casca_curso_pdfs_listar') return [];
+      if (comando === 'casca_curso_pasta_abrir') {
+        pastasAbertas.push(String(args.pasta || ''));
+        return null;
+      }
+      if (comando === 'casca_caminho_real') return args.caminho;
+      if (comando === 'casca_ggb_cache_ler') return '';
+      if (comando === 'casca_ggb_cache_gravar' || comando === 'casca_ggb_cache_apagar') return null;
+      if (comando === 'casca_ggb_guardados_ler') return [];
+      if (comando === 'casca_ggb_guardados_gravar') return null;
+      if (comando === 'casca_xopp_canonico') return null;
+      if (typeof comando === 'string' && comando.startsWith('casca_atividade_loja_')) return null;
+      return undefined;
+    },
+  };
+  await import(`../casca-real/shim-boot.mjs?materias-descoberta-cofre-${sufixo}`);
+  const desk = /** @type {any} */ (globalThis.window).desk;
+  return {
+    desk,
+    dirCasca,
+    logsDesk,
+    pastasAbertas,
+    estadoAtual: () => JSON.parse(estadoJson),
+    configAtual: () => JSON.parse(JSON.stringify(configAtual)),
+    limpar: () => {
+      fs.rmSync(dirCasca, {recursive: true, force: true});
+    },
+  };
+}
+
+function formularioDe(/** @type {any} */ dados, /** @type {any[]} */ cursos) {
+  const cfg = dados.config;
+  return {
+    vaultPath: cfg.vaultPath, runtimePath: cfg.runtimePath,
+    piPath: cfg.piPath, claudePath: cfg.claudePath, xournalPath: cfg.xournalPath, opencodePath: cfg.opencodePath,
+    courses: cursos.map((/** @type {any} */ c) => ({id: c.id, name: c.name, path: c.path})),
+    desk: cfg.desk,
+  };
+}
+
+test('shim real: boot descobre, ativa a matéria do cofre, backup enxerga e Salvar tira/devolve sem tocar no cofre', async () => {
+  const cofre = cofreSintetico(['Calculus I', 'Physics I']);
+  const antes = retratoCofre(cofre.vault);
+  const casca = await subirCasca({
+    sufixo: 'boot-save',
+    vault: cofre.vault,
+    estadoInicial: {courseId: '', activeCourseId: '', session: '', courseStates: {}, pdfs: []},
+    configInicial: {vaultPath: cofre.vault, runtimePath: '', courses: [], hiddenCourses: [], desk: {}},
+  });
+  try {
+    const inicial = await casca.desk.init();
+    assert.deepEqual(inicial.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'Physics I']);
+    assert.equal(inicial.courseId, inicial.visibleCourses[0].id, 'a matéria descoberta é a ativa do boot');
+    assert.equal(inicial.course, inicial.visibleCourses[0].name);
+    assert.deepEqual(inicial.courses.map((/** @type {any} */ c) => c.id).filter((/** @type {string} */ id) => id !== 'mesa-free').sort(),
+      ['Calculus I', 'Physics I']);
+
+    /* Backup (`cursosBackup()` → services.courses() do main fiel) enxerga a descoberta. */
+    const ativaBackup = await casca.desk.backupActiveCourse();
+    assert.equal(ativaBackup.id, inicial.courseId, 'backupActiveCourse usa o live.courses mesclado (id)');
+    assert.equal(ativaBackup.name, inicial.course, 'backupActiveCourse usa o live.courses mesclado (nome)');
+    assert.equal(ativaBackup.path, path.join(cofre.vault, 'Courses', inicial.courseId),
+      'backupActiveCourse usa o live.courses mesclado (pasta da matéria descoberta)');
+
+    /* Troca de matéria: a matéria descoberta é destino válido e ativa. */
+    const trocado = await casca.desk.switchCourse('Physics I');
+    assert.equal(trocado.courseId, 'Physics I');
+    assert.equal(trocado.course, 'Física I');
+
+    /* PDF/biblioteca da matéria descoberta: a varredura usa a pasta que veio
+       da descoberta e devolve a biblioteca (sem guarda de config no caminho). */
+    const biblioteca = await casca.desk.courseLibrary();
+    assert.equal(biblioteca.courseId, 'Physics I');
+    assert.deepEqual(biblioteca.library.map((/** @type {any} */ item) => item.path),
+      [path.join(cofre.vault, 'Courses', 'Physics I', 'aula-sintetica.pdf')],
+      'courseLibrary varre a pasta da matéria descoberta');
+    await casca.desk.revealCourseFolder();
+    assert.deepEqual(casca.pastasAbertas, [path.join(cofre.vault, 'Courses', 'Physics I')],
+      'revealCourseFolder abre a pasta da matéria descoberta (pastaMateriaAtiva)');
+
+    /* Salvar tirando Calculus I do formulário: entra nas ocultas. */
+    const semCalculus = formularioDe(inicial, inicial.visibleCourses.filter((/** @type {any} */ c) => c.id !== 'Calculus I'));
+    const salvo = await casca.desk.saveConfig(semCalculus);
+    const caminhoCalculus = path.join(cofre.vault, 'Courses', 'Calculus I');
+    assert.deepEqual(salvo.config.hiddenCourses, [{id: 'Calculus I', path: caminhoCalculus}]);
+    assert.deepEqual(salvo.visibleCourses.map((/** @type {any} */ c) => c.id), ['Physics I']);
+
+    /* Devolver a mesma pasta: sai das ocultas e volta para a lista. */
+    const comCalculus = formularioDe(salvo, [
+      ...salvo.visibleCourses,
+      {id: 'Calculus I', name: 'Cálculo I', path: caminhoCalculus},
+    ]);
+    const devolvido = await casca.desk.saveConfig(comCalculus);
+    assert.deepEqual(devolvido.config.hiddenCourses, []);
+    assert.deepEqual(devolvido.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'Physics I']);
+    assert.deepEqual(retratoCofre(cofre.vault), antes, 'boot, backup e Salvar (tirar/devolver) não escrevem no cofre');
+  } finally {
+    casca.limpar();
+    fs.rmSync(cofre.base, {recursive: true, force: true});
+  }
+});
+
+test('shim real: promoção da Livre preserva a matéria descoberta na lista remesclada', async () => {
+  const cofre = cofreSintetico(['Calculus I']);
+  const casca = await subirCasca({
+    sufixo: 'promocao',
+    vault: cofre.vault,
+    estadoInicial: estadoLivreSintetico(),
+    configInicial: {vaultPath: cofre.vault, runtimePath: '', courses: [], hiddenCourses: [], desk: {}},
+    pastaPaiPromocao: cofre.base,
+  });
+  const antes = retratoCofre(cofre.vault);
+  try {
+    await casca.desk.init();
+    const resultado = await casca.desk.freePromote({name: 'Física Nova'});
+    assert.equal(resultado.created, true);
+    const idNovo = resultado.course.id;
+    assert.equal(resultado.data.courseId, idNovo, 'a matéria promovida vira a ativa');
+    const idsVisiveis = resultado.data.visibleCourses.map((/** @type {any} */ c) => c.id);
+    assert.ok(idsVisiveis.includes('Calculus I'),
+      `promoção (free-promotion-host.cjs:161) remescla mergeCourses(live.config) e mantém a descoberta; veio ${JSON.stringify(idsVisiveis)}`);
+    assert.ok(idsVisiveis.includes(idNovo), 'a matéria promovida entra na lista mesclada');
+    assert.deepEqual(retratoCofre(cofre.vault), antes, 'a promoção só cria a pasta escolhida fora do cofre; o cofre fica intocado');
+  } finally {
+    casca.limpar();
+    fs.rmSync(cofre.base, {recursive: true, force: true});
+  }
+});
diff --git a/summa-nativo/tauri/tests/casca-materias-descoberta-cofre.test.mjs b/summa-nativo/tauri/tests/casca-materias-descoberta-cofre.test.mjs
new file mode 100644
index 00000000..9481dadf
--- /dev/null
+++ b/summa-nativo/tauri/tests/casca-materias-descoberta-cofre.test.mjs
@@ -0,0 +1,378 @@
+// @ts-check
+/* Descoberta de matérias no cofre (`<vault>/Courses/<matéria>/_state.md`):
+   a regra e os rótulos vêm de `desk/courses.cjs:25-52,147-173` da 1.5.3.
+   O comando Rust `casca_cursos_descobrir` lê a config gravada, devolve as
+   pastas elegíveis na ordem do `readdirSync` e o `error.code` quando `Courses`
+   não é legível; o shim aplica rótulos (`DEFAULT_LABELS` + nomes da config) e
+   a mescla de `cursosVisiveisConfig`. Aqui a fiação real de
+   `criarMetodosConfig` roda sobre um cofre sintético em pasta temporária e um
+   disco de config em memória: nada é gravado no cofre e nada sai sem Salvar. */
+import test from 'node:test';
+import assert from 'node:assert/strict';
+import fs from 'node:fs';
+import os from 'node:os';
+import path from 'node:path';
+import {criarMetodosConfig} from '../casca-real/config-metodos.mjs';
+import {normalizarConfig, precisaDeSetupConfig} from '../casca-real/config-shim.mjs';
+
+/** Cria um cofre sintético temporário com o conteúdo pedido.
+ * @param {Record<string, string | null>} pastas mapa relativo -> conteúdo de `_state.md` (string) ou pasta sem estado (`null`)
+ * @returns {{base: string, vault: string, limpar: () => void}}
+ */
+function cofreSintetico(pastas) {
+  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-descoberta-'));
+  const vault = path.join(base, 'vault');
+  fs.mkdirSync(path.join(vault, 'Courses'), {recursive: true});
+  for (const [rel, estado] of Object.entries(pastas)) {
+    const pasta = path.join(vault, 'Courses', rel);
+    if (estado === null) {
+      fs.mkdirSync(pasta, {recursive: true});
+    } else {
+      fs.mkdirSync(pasta, {recursive: true});
+      fs.writeFileSync(path.join(pasta, '_state.md'), estado);
+    }
+  }
+  return {base, vault, limpar: () => fs.rmSync(base, {recursive: true, force: true})};
+}
+
+/** O contrato do comando Rust `casca_cursos_descobrir` (só leitura) sobre o
+ * cofre sintético: nomes de pastas-diretório (symlink seguido) com `_state.md`
+ * na ordem do `readdirSync`, e o `code` quando `Courses` existe e não dá para
+ * listar. O comando Rust de verdade tem provas próprias em `config.rs`.
+ * @param {string | null | undefined} vault
+ * @returns {{cursos: string[], erro: string}}
+ */
+function descobrirComandoSintetico(vault) {
+  if (!vault || typeof vault !== 'string' || !vault.trim()) return {cursos: [], erro: ''};
+  const root = path.join(vault.trim(), 'Courses');
+  if (!fs.existsSync(root)) return {cursos: [], erro: ''};
+  let entradas;
+  try {
+    entradas = fs.readdirSync(root);
+  } catch (erro) {
+    return {cursos: [], erro: String(/** @type {any} */ (erro)?.code || 'erro')};
+  }
+  const cursos = entradas.filter((nome) => {
+    const pasta = path.join(root, nome);
+    try {
+      if (!fs.statSync(pasta).isDirectory()) return false;
+    } catch {
+      return false;
+    }
+    return fs.existsSync(path.join(pasta, '_state.md'));
+  });
+  return {cursos, erro: ''};
+}
+
+/** Fiação real de `criarMetodosConfig` com config em memória e cofre em tmp. */
+function montarFabrica({configInicial = null, plataforma = process.platform} = {}) {
+  const baseCasca = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-descoberta-casca-'));
+  let configDisco = configInicial ? JSON.parse(JSON.stringify(configInicial)) : null;
+  const bookmarks = {};
+  /** @type {Array<{area: string, level: string, msg: string}>} */
+  const logs = [];
+  const invocacoes = /** @type {Array<{comando: string, args: any}>} */ ([]);
+  let estado = {};
+  const deps = {
+    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
+      invocacoes.push({comando, args});
+      if (comando === 'casca_config_ler') {
+        const caminhos = (Array.isArray(configDisco?.courses) ? configDisco.courses : [])
+          .map((/** @type {any} */ c) => (typeof c?.path === 'string' ? c.path.trim() : ''))
+          .filter((/** @type {string} */ p) => p && fs.existsSync(p));
+        let vaultExiste = false;
+        try {
+          vaultExiste = typeof configDisco?.vaultPath === 'string' && configDisco.vaultPath.trim() !== ''
+            && fs.statSync(configDisco.vaultPath.trim()).isDirectory();
+        } catch { /* cofre ausente */ }
+        return {
+          existe: configDisco != null,
+          config: configDisco == null ? null : JSON.parse(JSON.stringify(configDisco)),
+          vault_existe: vaultExiste,
+          caminhos_cursos_existentes: caminhos,
+        };
+      }
+      if (comando === 'casca_cursos_descobrir') {
+        assert.deepEqual(args ?? {}, {}, 'o comando não recebe caminho da webview');
+        return descobrirComandoSintetico(configDisco?.vaultPath);
+      }
+      if (comando === 'casca_config_gravar') {
+        configDisco = JSON.parse(args.configJson);
+        return {ok: true};
+      }
+      if (comando === 'casca_bookmarks_ler') return bookmarks;
+      if (comando === 'casca_listar_pdfs') return [];
+      return undefined;
+    },
+    registrarReal: () => {},
+    registrarChamada: () => {},
+    registrarLogFiel: (/** @type {string} */ area, /** @type {string} */ level, /** @type {string} */ msg) => {
+      logs.push({area, level, msg});
+    },
+    dirCasca: () => baseCasca,
+    lerConfigCasca: async () => ({virgem: false, dir: baseCasca}),
+    lerEstado: () => estado,
+    aplicarEstado: async (/** @type {Record<string, any>} */ patch) => { estado = {...estado, ...patch}; },
+    idiomaAtual: () => 'pt-BR',
+    definirIdioma: () => {},
+    tutorLigado: () => false,
+    relinkTutor: async () => ({relinked: false}),
+    dadosLegados: async () => ({needsSetup: false, courseId: 'curso-b1', courses: [{id: 'curso-b1'}], state: estado, config: {}}),
+    comMetaTutor: async (/** @type {any} */ dados) => dados,
+    fatosTutor: () => ({ligado: false, binario: ''}),
+    capturarAtiva: () => false,
+    plataforma: () => plataforma,
+  };
+  const fabrica = criarMetodosConfig(/** @type {any} */ (deps));
+  return {
+    fabrica,
+    logs,
+    invocacoes,
+    disco: () => configDisco,
+    gravarConfigDisco: (/** @type {any} */ novo) => { configDisco = JSON.parse(JSON.stringify(novo)); },
+    definirEstado: (/** @type {Record<string, any>} */ novo) => { estado = novo; },
+    limpar: () => fs.rmSync(baseCasca, {recursive: true, force: true}),
+  };
+}
+
+/** O formulário das Configurações (`readSettingsForm` fiel): sem hiddenCourses. */
+function formularioConfig(/** @type {any} */ info, /** @type {any[]} */ cursos) {
+  const cfg = info.config;
+  const cores = new Map((Array.isArray(cfg.courses) ? cfg.courses : []).map((/** @type {any} */ c) => [c.id, c.color]));
+  return {
+    vaultPath: cfg.vaultPath,
+    runtimePath: cfg.runtimePath,
+    piPath: cfg.piPath,
+    claudePath: cfg.claudePath,
+    xournalPath: cfg.xournalPath,
+    opencodePath: cfg.opencodePath,
+    courses: cursos.map((/** @type {any} */ c) => ({id: c.id, name: c.name, path: c.path, ...(cores.get(c.id) ? {color: cores.get(c.id)} : {})})),
+    desk: cfg.desk,
+  };
+}
+
+/** Retrato byte a byte do cofre sintético para provar que descobrir/salvar não escreve nele. */
+function retratoCofre(/** @type {string} */ raiz) {
+  /** @type {Record<string, string>} */
+  const mapa = {};
+  const andar = (/** @type {string} */ dir) => {
+    for (const entrada of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
+      const cheio = path.join(dir, entrada.name);
+      const rel = path.relative(raiz, cheio);
+      if (entrada.isDirectory()) andar(cheio);
+      else mapa[rel] = fs.readFileSync(cheio, 'utf8');
+    }
+  };
+  andar(raiz);
+  return mapa;
+}
+
+test('boot descobre matérias do cofre (rótulo padrão e da config) sem gravar nada', async () => {
+  const cofre = cofreSintetico({
+    'Calculus I': '---\ncourse: Calculus I\n---\n',
+    'Physics I': '---\ncourse: Physics I\n---\n',
+    'Sem Estado': null,
+  });
+  fs.writeFileSync(path.join(cofre.vault, 'Courses', 'arquivo.txt'), 'não é pasta');
+  const config = normalizarConfig({
+    vaultPath: cofre.vault,
+    runtimePath: '/tmp/runtime-sintetico',
+    courses: [{id: 'Physics I', name: 'Física Custom', path: path.join(cofre.vault, 'Courses', 'Physics I')}],
+    hiddenCourses: [],
+  });
+  const antesCofre = retratoCofre(cofre.vault);
+  const disco = montarFabrica({configInicial: config});
+  try {
+    const dados = await disco.fabrica.metodos.getConfig();
+    const porId = Object.fromEntries(dados.visibleCourses.map((/** @type {any} */ c) => [c.id, c]));
+    assert.deepEqual(Object.keys(porId).sort(), ['Calculus I', 'Physics I'], 'só pastas com _state.md; arquivo e pasta sem estado ficam fora');
+    assert.equal(porId['Calculus I'].name, 'Cálculo I', 'DEFAULT_LABELS da 1.5.3');
+    assert.equal(porId['Calculus I'].path, path.join(cofre.vault, 'Courses', 'Calculus I'), 'caminho da pasta como path.join fiel');
+    assert.equal(porId['Physics I'].name, 'Física Custom', 'nome da config vence o rótulo padrão (config explícito vence)');
+    assert.equal(dados.visibleCourses.length, 2, 'matéria da config e descoberta ao mesmo tempo não duplica');
+    assert.equal(dados.courses.filter((/** @type {any} */ c) => c.id === 'Physics I').length, 1, 'lista de matérias com uma linha por matéria');
+    assert.ok(dados.visibleCourses.some((/** @type {any} */ c) => c.id === dados.courseId), 'matéria descoberta pode ser a ativa do boot');
+    assert.equal(dados.course, porId[dados.courseId].name);
+    assert.equal(dados.needsSetup, false);
+    assert.deepEqual(dados.config.courses, config.courses, 'config.courses não ganha cópia da descoberta');
+    assert.deepEqual(disco.disco(), config, 'descobrir não grava config.json');
+    assert.deepEqual(retratoCofre(cofre.vault), antesCofre, 'nada é escrito no cofre');
+    assert.deepEqual(disco.logs, [], 'descoberta sadia não gera log');
+    assert.ok(disco.invocacoes.some((chamada) => chamada.comando === 'casca_cursos_descobrir'),
+      'a fiação chama o comando Rust de descoberta');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+  }
+});
+
+test('boot com Courses como arquivo: linha fiel areas/texto e código do erro, sem derrubar', async () => {
+  const cofre = cofreSintetico({});
+  fs.rmdirSync(path.join(cofre.vault, 'Courses'));
+  fs.writeFileSync(path.join(cofre.vault, 'Courses'), 'arquivo no lugar da pasta');
+  const config = normalizarConfig({vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: []});
+  const disco = montarFabrica({configInicial: config});
+  try {
+    const dados = await disco.fabrica.metodos.getConfig();
+    assert.deepEqual(dados.visibleCourses, [], 'sem descoberta, o config explícito (vazio) segue valendo');
+    assert.deepEqual(disco.logs, [{
+      area: 'courses', level: 'info',
+      msg: 'pasta Courses do cofre ilegível (ENOTDIR): nenhuma matéria descoberta',
+    }], 'mesma área e mesma frase de desk/courses.cjs:50-51');
+    assert.equal(fs.readFileSync(path.join(cofre.vault, 'Courses'), 'utf8'), 'arquivo no lugar da pasta');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+  }
+});
+
+test('ocultas por id e por caminho escondem a descoberta; needsSetup usa a lista mesclada', async () => {
+  const cofre = cofreSintetico({
+    'Calculus I': '---\ncourse: Calculus I\n---\n',
+    'Physics I': '---\ncourse: Physics I\n---\n',
+  });
+  const disco = montarFabrica({
+    configInicial: normalizarConfig({
+      vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [],
+      hiddenCourses: [
+        {id: 'Calculus I', path: ''},
+        {id: 'outro', path: path.join(cofre.vault, 'Courses', 'Physics I')},
+      ],
+    }),
+  });
+  try {
+    const dados = await disco.fabrica.metodos.getConfig();
+    assert.deepEqual(dados.visibleCourses, [], 'oculta casa por id OU por caminho, como mergeCourses');
+    assert.equal(precisaDeSetupConfig({vaultPath: '', courses: []}, false, [{id: 'x', name: 'X', path: '/x'}]), false,
+      'needsSetup fiel recebe live.courses: matéria descoberta não pede setup');
+    assert.equal(precisaDeSetupConfig({vaultPath: '', courses: []}, false, []), true);
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+  }
+});
+
+test('Salvar: tirar a descoberta do formulário entra nas ocultas, devolver tira, cofre intocado', async () => {
+  const cofre = cofreSintetico({
+    'Calculus I': '---\ncourse: Calculus I\n---\n',
+    'Physics I': '---\ncourse: Physics I\n---\n',
+  });
+  const antesCofre = retratoCofre(cofre.vault);
+  const disco = montarFabrica({
+    configInicial: normalizarConfig({vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [], hiddenCourses: []}),
+  });
+  try {
+    const inicial = await disco.fabrica.metodos.getConfig();
+    assert.deepEqual(inicial.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'Physics I']);
+
+    /* O aluno tira Calculus I do formulário e salva. */
+    const semCalculus = formularioConfig(inicial, inicial.visibleCourses.filter((/** @type {any} */ c) => c.id !== 'Calculus I'));
+    const salvo = await disco.fabrica.metodos.saveConfig(semCalculus);
+    const caminhoCalculus = path.join(cofre.vault, 'Courses', 'Calculus I');
+    assert.deepEqual(salvo.config.hiddenCourses, [{id: 'Calculus I', path: caminhoCalculus}],
+      'withHiddenCourses recebe live.courses já mesclada (boot-ipc-host.mts:129)');
+    assert.deepEqual(disco.disco()?.hiddenCourses, [{id: 'Calculus I', path: caminhoCalculus}], 'a oculta foi gravada no config.json');
+    assert.deepEqual(salvo.visibleCourses.map((/** @type {any} */ c) => c.id), ['Physics I']);
+    assert.deepEqual(disco.logs, [
+      {area: 'config', level: 'info', msg: 'matérias ocultas: Calculus I'},
+      {area: 'config', level: 'info', msg: 'configurações salvas'},
+    ]);
+    assert.deepEqual(retratoCofre(cofre.vault), antesCofre, 'tirar do formulário não apaga nada do cofre');
+
+    /* O aluno devolve a matéria ao formulário (mesma pasta) e salva. */
+    disco.logs.length = 0;
+    const devolvido = formularioConfig(salvo, [
+      ...salvo.visibleCourses,
+      {id: 'Calculus I', name: 'Cálculo I', path: caminhoCalculus},
+    ]);
+    const salvo2 = await disco.fabrica.metodos.saveConfig(devolvido);
+    assert.deepEqual(salvo2.config.hiddenCourses, [], 'devolver a mesma pasta tira a matéria das ocultas');
+    assert.deepEqual(salvo2.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'Physics I']);
+    assert.deepEqual(disco.logs, [
+      {area: 'config', level: 'info', msg: 'matérias ocultas: nenhuma'},
+      {area: 'config', level: 'info', msg: 'configurações salvas'},
+    ]);
+    assert.deepEqual(retratoCofre(cofre.vault), antesCofre, 'devolver também não escreve no cofre');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+  }
+});
+
+test('restauração: recarregar o config refaz a descoberta e a lista viva', async () => {
+  const cofre = cofreSintetico({
+    'Calculus I': '---\ncourse: Calculus I\n---\n',
+    'Physics I': '---\ncourse: Physics I\n---\n',
+  });
+  const disco = montarFabrica({
+    configInicial: normalizarConfig({vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [], hiddenCourses: []}),
+  });
+  try {
+    const antes = await disco.fabrica.metodos.getConfig();
+    assert.deepEqual(antes.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'Physics I']);
+    /* O backup restaurado troca o config no disco; `carregarConfig(true)` é o
+       caminho do `afterRestore` (`main.cjs:275-278`). */
+    const restaurado = normalizarConfig({
+      vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [],
+      hiddenCourses: [{id: 'Physics I', path: ''}],
+    });
+    disco.gravarConfigDisco(restaurado);
+    await disco.fabrica.carregarConfig(true);
+    const depois = await disco.fabrica.construirDadosIniciais();
+    assert.deepEqual(depois.visibleCourses.map((/** @type {any} */ c) => c.id), ['Calculus I'],
+      'após restaurar, mergeCourses(config) esconde a nova oculta e mantém a descoberta');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+  }
+});
+
+test('adoção de pacote: grava a matéria no config e remescla com a descoberta', async () => {
+  const cofre = cofreSintetico({'Calculus I': '---\ncourse: Calculus I\n---\n'});
+  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-descoberta-adocao-'));
+  const pastaImportada = path.join(base, 'Importada');
+  fs.mkdirSync(pastaImportada, {recursive: true});
+  const disco = montarFabrica({
+    configInicial: normalizarConfig({vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [], hiddenCourses: []}),
+  });
+  try {
+    await disco.fabrica.metodos.getConfig();
+    await disco.fabrica.adotarCursoImportado({id: 'importada', name: 'Importada', path: pastaImportada});
+    const dados = await disco.fabrica.construirDadosIniciais();
+    assert.deepEqual(dados.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'importada'],
+      'main.cjs:282-284: config=next; courses=mergeCourses(config) mantém a descoberta e soma a importada');
+    assert.deepEqual(disco.disco()?.courses, [{id: 'importada', name: 'Importada', path: pastaImportada}],
+      'a matéria importada entra no config.json gravado');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+    fs.rmSync(base, {recursive: true, force: true});
+  }
+});
+
+test('promoção da Livre: a lista remesclada mantém a descoberta e soma a matéria promovida', async () => {
+  const cofre = cofreSintetico({'Calculus I': '---\ncourse: Calculus I\n---\n'});
+  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-descoberta-promo-'));
+  const pastaPromovida = path.join(base, 'Física Nova');
+  fs.mkdirSync(pastaPromovida, {recursive: true});
+  const configInicial = normalizarConfig({vaultPath: cofre.vault, runtimePath: '/tmp/r', courses: [], hiddenCourses: []});
+  const disco = montarFabrica({configInicial});
+  try {
+    const inicial = await disco.fabrica.metodos.getConfig();
+    assert.deepEqual(inicial.visibleCourses.map((/** @type {any} */ c) => c.id), ['Calculus I']);
+    const configPromovida = normalizarConfig({
+      ...configInicial,
+      courses: [{id: 'nova-materia', name: 'Física Nova', path: pastaPromovida}],
+    });
+    disco.gravarConfigDisco(configPromovida);
+    await disco.fabrica.adotarConfigPromovida(configPromovida);
+    const depois = await disco.fabrica.construirDadosIniciais();
+    assert.deepEqual(depois.visibleCourses.map((/** @type {any} */ c) => c.id).sort(), ['Calculus I', 'nova-materia'],
+      'mergeCourses(live.config) pós-promoção inclui config nova + cofre descoberto');
+    assert.deepEqual(disco.logs, [], 'free-promotion-host.cjs:161 chama mergeCourses sem appendLog');
+  } finally {
+    disco.limpar();
+    cofre.limpar();
+    fs.rmSync(base, {recursive: true, force: true});
+  }
+});

```
