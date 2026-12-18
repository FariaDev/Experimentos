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

Os 9 testes de `tests/casca-materias-descoberta-cofre.test.mjs` e
`tests/casca-materias-descoberta-cofre-shim.test.mjs` falhavam na base
`fd4c7371` e passam com a fatia. Os gates do topo mesclado estão no MARCO.

## 4. Lacunas / observações

- Notas de matéria só descoberta: ver
  `RESULTADO-PROPOSTA-NOTAS-MATERIA-DESCOBERTA.md` (commit próprio).
- Busca: percorre a mesma lista viva (`live.courses`), então a matéria só
  descoberta também aparece no catálogo.
- Adoção de pacote importado ainda não funde revisão, marcadores e retomada
  nem desfaz tudo em falha; fatia própria (`adocao-pacote-fiel`).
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
