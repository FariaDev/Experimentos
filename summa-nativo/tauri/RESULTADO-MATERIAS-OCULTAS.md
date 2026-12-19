# RESULTADO — matérias ocultas (`hiddenCourses` no formato da 1.5.3)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-blocos`, branch
`t3/materias-ocultas`, base `15f0f13f0c5ac928d8606e5ba258787fe9c8f95a`. Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-materias-ocultas.md` + `comum-regras.md`.
Fiel só leitura em `~/Developer/summa` (v1.5.3); sem subagentes, sem abrir app/captura, sem
dados reais, sem `npm install`; `casca-real/src` intocável; `casca.html` só pelo gerador oficial
(2 passagens, a 2ª diz "shim inalterado"). O `desk` real da v1.5.3 foi extraído só num
temporário aprovado para gerar o fixture e a tabela comparativa; o temporário foi apagado no fim
(`/private/var/folders/.../opencode/materias-ocultas-tmp-*` removido).

Sha completo da implementação: `930a7398cd57bdc36a37c47b334411c032f6c608`.
CI (push na branch): run `50291458884` — `success` —
https://github.com/FariaDev/Experimentos/actions/runs/50291458884

## 1. O que foi feito (citações da 1.5.3)

1. **Normalização de `hiddenCourses`** (`casca-real/config-shim.mjs:366` `normalizarOcultasConfig`,
   chamada por `normalizarConfig`): usa o núcleo gerado que já estava em
   `casca-real/src/generated/config.core.js` (`configCore.normalizeHidden`, espelho de
   `desk/config.cjs:192-214` + `desk/src/generated/config.core.js:216-244`): `id`/`path` aparados,
   campos opcionais, registro descartado quando os dois ficam vazios, lista ausente vazia. Texto
   legado do porte (`hiddenCourses: ["Matéria"]`) é lido como `{id: texto, path: ''}`; a gravação
   sai sempre como `{id, path}` (formato de `desk/config.cjs:116-121,208-211`).
   `scripts/gerar-shim-casca.mjs` embute `configCore`/`coursesCore` (IIFEs antes dos módulos) e
   tira o import default de `./src/generated/...` do corpo embutido; `casca.html` regenerado
   (CSP `sha256-czgbLDf0l7lB5qvbJI1jxeDbaTF3DItnwXx5563trB4=`, sha256 do arquivo
   `22c745b0a192c57744019687b9f2d00465cf1b267fb35d8aa9259941e99af857`).

2. **Visíveis** (`casca-real/config-shim.mjs:538` `cursosVisiveisConfig`): mesma regra de
   `mergeCourses` (`desk/courses.cjs:147-173`: prefiltro `:156-171` + `core.mergeCourses` via
   `casca-real/src/generated/courses.core.js`): oculta casa por **id OU caminho** normalizado sem
   barra final (`desk/courses.cjs:44-48` `hiddenPath`), dobrando caixa/NFC em `darwin`/`win32` e
   exata no Linux (`identityEntry`), e **o config explícito vence a oculta**. O parâmetro opcional
   `descobertos` só injeta uma lista já descoberta para provar a regra (o porte não descobre o
   cofre). `casca-real/config-metodos.mjs:149-176` guarda `caminhos_cursos_existentes` vindo do
   `casca_config_ler` e filtra a existência da pasta como `fs.existsSync(c.path)` de
   `desk/courses.cjs:152-155`; `construirDadosIniciais` (`:317-333`) usa essa lista em
   `courses`/`visibleCourses`, como `allCourses`/`live.courses` fiéis
   (`desk/course-state-host.cjs:140`, `desk/src/boot-ipc-host.mts:107`).

3. **Salvar Configurações** (`casca-real/config-shim.mjs:386,425,448` +
   `casca-real/config-metodos.mjs:478-518`): espelha
   `desk/courses.cjs:185-190` (`hiddenCoursesAfterSave`), `:210-219`
   (`coursesPreservedAfterSave`) e `:237-245` (`withHiddenCourses`), chamado antes do normalize
   final como em `desk/src/boot-ipc-host.mts:129`. Retirada entra na lista, quem volta (mesmo id
   ou caminho normalizado) sai; matéria salva com pasta ausente fica em `courses` (não vira oculta
   nem é apagada). As linhas de log de `desk/courses.cjs:241,243` saem somente via
   `registrarLogFiel(area, 'info', linha)` (`casca-real/config-metodos.mjs:492`) e só quando a
   1.5.3 as escreve ("matérias ocultas: ..." quando a lista muda; "matérias com pasta ausente
   preservadas no config: ..." quando há preservada). `casca-real/src/desk-boot-config.mts:87` e
   `config-salvage.mts:93` (cópia fiel intocável) já falam em `hiddenCourses.length`/preservam a
   lista crua; a primeira abertura do porte passa por `normalizarConfig` atualizado.

4. **Rust**:
   - `src-tauri/src/restauracao.rs:616` `ocultos_normalizados` lê o formato novo `{id, path}` e o
     texto legado do porte (`String` vira `{id: trim(texto), path: ""}`; vazio cai), usado por
     `normalizar_config_fiel` (`:649`) e pela fusão da restauração `fundir_config_restaurada`
     (`desk/src/restore-config.cjs:67`); teste novo `:1999`.
   - `src-tauri/src/config.rs:372-402` `ConfigLida.caminhos_cursos_existentes` expõe ao shim os
     caminhos de `courses` cuja pasta existe hoje (sem fs síncrono na webview), com teste `:775`.
     Não há outro leitor de `hiddenCourses` no Rust (grep só acha `restauracao.rs`).

5. **Leitores de `hiddenCourses` no porte (auditoria)**:
   - JS: `casca-real/config-shim.mjs` (normalização/visíveis/salvar) e
     `casca-real/config-metodos.mjs` (getConfig/saveConfig) atualizados; `casca-real/shim-boot.mjs`
     não lê `hiddenCourses` diretamente nesta branch — `lerConfigJson`/`gravarConfigJson`
     (~`:2656-2660`) passam o objeto cru e `cursosBackup` (~`:6751`) lê `config.courses`;
     `backup-shim.mjs`/`backup-metodos-shim.mjs` tratam o config externo como JSON cru (copiam o
     arquivo), `biblioteca-shim.mjs`/`bibliotecaCursoConfig` não leem ocultas (a biblioteca usa a
     pasta da matéria ativa). A cópia fiel intocável em `casca-real/src` (`boot-ipc-host.mts:129`,
     `config-salvage.mts:93`, `desk-boot-config.mts:87`, `generated/config.core.js`) já usa
     objetos da 1.5.3.
   - Rust: `restauracao.rs` atualizado; `config.rs` só lê `courses[].path`; demais comandos não
     tocam `hiddenCourses`.

## 2. Fixture da 1.5.3 real (só sintética)

Extraído com `git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C <tmp>` e gerado rodando
o código real (`normalize`/`withHiddenCourses`) com dados inventados
(`/tmp/summa-sintetico-ocultas/...`): config com uma matéria visível
(`calculo-sintetico`) e duas ocultas (`fisica-sintetica`, `logica-sintetica`; uma entrou com
barra final no caminho e saiu normalizada pelo `hiddenPath` da 1.5.3). Fixture gravada em
`tests/fixtures/materias-ocultas/config-153.json` (55 linhas); `tests/casca-materias-ocultas.test.mjs:101`
abre no porte (`criarMetodosConfig`), confere `config.hiddenCourses` e salva sem mudar: a mesma
lista volta ao `config.json` e só sai a linha `configurações salvas` (sem log de ocultas).

## 3. Tabela comparativa porte × 1.5.3 real

Saída do script temporário comparando as funções do porte com o `desk/config.cjs` +
`desk/courses.cjs` extraídos da v1.5.3 (`igual: true` em todas):

| caso | 1.5.3 real | porte | igual |
| --- | --- | --- | --- |
| ocultar (removida do formulário) | `[{id:"B",path:"/v/B"}]` | igual | sim |
| reexibir por id | `[]` | igual | sim |
| reexibir por caminho | `[]` | igual | sim |
| caminho com barra final normaliza | `[{id:"B",path:"/v/B"}]` | igual | sim |
| barra final volta e casa | `[]` | igual | sim |
| item inválido/aparado (`{id:"",path:""}, "  A  ", null, 7, {path:"  /v/B  "}, {id:" C "}`) | `[{id:"A",path:"/v/A"},{id:"",path:"/v/B"},{id:"C",path:""}]` | igual | sim |
| lista ausente/vazia | `[]` / `[]` | igual | sim |
| pasta ausente preservada + log | `courses` com `A` + `fisica`, `hiddenCourses: []`, log `matérias com pasta ausente preservadas no config: fisica` | igual | sim |
| Linux × darwin (`bio` salva × `Bio` visível) | linux `[bio]`, darwin `[]` | igual | sim |
| oculta minúscula × descoberta `Calculus I` | darwin `[]`, linux `["Calculus I"]` | igual | sim |

`tests/casca-materias-ocultas.test.mjs` espelha `desk/tests/course-hidden.test.mjs` (casos
`#516/#663/#665-1/#706-2`) com os dados sintéticos; `tests/casca-config.test.mjs:74` foi
atualizado para a regra fiel de config explícito vencer a oculta.

## 4. Prova vermelho → verde

Vermelho na base `15f0f13f` (antes de tocar no código), com os testes novos/atualizados:

```
$ node --test tests/casca-materias-ocultas.test.mjs
✖ fixture real 1.5.3: abrir no porte e salvar sem mudar devolve a mesma lista de ocultas
  AssertionError: actual: [], expected: [{id:"fisica-sintetica",...},{id:"logica-sintetica",...}]
✖ 1.5.3 #516: salvar retirando matéria entra nas ocultas, devolver sai e log só quando muda
  TypeError [Error]: withHiddenCourses is not a function
✖ 1.5.3 #516/#665: ocultas casam por id OU caminho, barra final normalizada e plataforma
  TypeError [Error]: hiddenCoursesAfterSave is not a function
✖ 1.5.3 #665-1/#706-2: ocultas inválidas, lista ausente e preservação de pasta ausente/plataforma
  AssertionError: actual: [], expected: [{id:"A",path:"/v/A"},...]
✖ salvar nas Configurações pelo host: retirar entra, voltar sai e pasta ausente fica no config
  AssertionError: actual: [], expected: [{id:"B",path:"/v/B"}]
✖ config antiga do porte com textos: lê como {id, path:""} e grava sempre no formato da 1.5.3
  AssertionError: actual: ["  Fisica Legada  "], expected: [{id:"Fisica Legada",path:""},{id:"objeto",path:"/v/objeto"}]
ℹ tests 6 / ℹ pass 0 / ℹ fail 6

$ node --test tests/casca-config.test.mjs
✖ cursos visiveis: config explicito vence a oculta; oculta casa descoberta por id ou caminho
  AssertionError: actual: ["a"], expected: ["a","b"]
ℹ tests 25 / ℹ pass 24 / ℹ fail 1
```

Verde depois (gates finais nesta branch):

- `npm run check`: `check: sintaxe ok em 573 arquivos.` e `guarda-sementes: ok [...] 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm test`: `tests 1754`, `pass 1751`, `fail 0`, `skipped 3` (skips pré-existentes).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `PASS test lateral-entrega ... 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0.
- `CARGO_TARGET_DIR="/Volumes/Hd 1tb/summa-slices/orq5/target-agentes" ../../comum/pesado.sh cargo test --lib --offline` (em `src-tauri`): `test result: ok. 443 passed; 0 failed; 1 ignored;` — inclui `config::testes::config_lida_lista_so_caminhos_de_curso_existentes` e `restauracao::testes_revisor_restauracao::materias_ocultas_153_e_legado_texto_normalizam_para_objetos`.
- Gerador 2×: `gerar-shim-casca: CSP sha256-K/... -> sha256-czgbLDf0l7lB5qvbJI1jxeDbaTF3DItnwXx5563trB4= (3 ocorrências)` e depois `shim inalterado (sha256-czgbLDf0l7lB5qvbJI1jxeDbaTF3DItnwXx5563trB4=)`.

## 5. Lacunas / observações

- **Sem descoberta do cofre no porte**: não há `discoverCourses` (`<vault>/Courses/<matéria>/_state.md`) nem
  `mergeCourses` de descoberta; `cursosVisiveisConfig` recebe `descobertos` só nos testes. Em
  produção, matérias ocultas só deixam de aparecer porque saem de `config.courses` ao Salvar; se
  o cofre for descoberto no futuro, chamar `cursosVisiveisConfig(config, plataforma, descobertos)`
  já aplica a regra fiel (id/caminho, dobra darwin/win32, exato Linux, config explícito vence).
  A lacuna de descoberta já estava registrada em `RESULTADO-PLANO-RESIDUOS.md:57`.
- **`t3/busca-corpus-fiel` (não mesclada, não tocada)**: em `casca-real/shim-boot.mjs:3629-3634`
  daquela branch a busca faz `const ocultas = new Set(Array.isArray(cfg?.hiddenCourses) ? cfg.hiddenCourses : [])`
  e filtra `!ocultas.has(c) && !ocultas.has(c.id) && !ocultas.has(c.path)`. Com o formato novo
  isso não casa (objetos no `Set`); ela terá de trocar por `cursosVisiveisConfig(cfg, plataforma)`
  (ou `normalizarOcultasConfig` + comparação por id/caminho com dobra de plataforma, lembrando
  que config explícito vence oculta), e não por `Set` de strings.
- Existenciamento de pasta de matéria usa o campo novo `caminhos_cursos_existentes` do
  `casca_config_ler`; fakes antigos sem o campo continuam tratando “desconhecido = existe” para
  não quebrar testes existentes. Em produção o Rust responde com os caminhos reais existentes.
- Sem mudança em `casca-real/src`, allowlist, `MODULO.txt`, guarda, updater, CSP, critérios,
  tolerâncias, prazos de teste ou workflow.

## 6. Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/config-metodos.mjs b/summa-nativo/tauri/casca-real/config-metodos.mjs
index 016fcbb6..9a61e161 100644
--- a/summa-nativo/tauri/casca-real/config-metodos.mjs
+++ b/summa-nativo/tauri/casca-real/config-metodos.mjs
@@ -9,7 +9,7 @@
 import {
   cursosVisiveisConfig, idiomaSalvoNormalizado, modificarFavoritosConfig, modificarLojaPresetsConfig,
   normalizarConfig, normalizarFavoritoConfig, normalizarIdiomaTutor, precisaDeSetupConfig,
-  resolverIdiomaUi, sanitizarLojaPresetsConfig, sementeConfig,
+  resolverIdiomaUi, sanitizarLojaPresetsConfig, sementeConfig, withHiddenCourses,
 } from './config-shim.mjs';
 import {normalizarLayoutCarregado} from './estado-shim.mjs';
 
@@ -75,6 +75,12 @@ export function criarMetodosConfig(deps) {
   let modo = null;
   /** @type {Record<string, any> | null} */
   let configGuardada = null;
+  /**
+   * Caminhos de pastas de matéria existentes no último `casca_config_ler`;
+   * `null` = comando antigo sem o campo (desconhecido: tudo existe).
+   * @type {Set<string> | null}
+   */
+  let caminhosCursosExistentesConfig = null;
   let vaultExiste = false;
   /** @type {Set<string>} */
   const pastasEntregues = new Set();
@@ -127,6 +133,44 @@ export function criarMetodosConfig(deps) {
 
   const configSemMaterias = () => configGuardada?.courses.length === 0;
 
+  /** A plataforma da identidade das matérias (mesma de `construirDadosIniciais`). */
+  const plataformaConfig = () => {
+    const informada = typeof deps.plataforma === 'function' ? deps.plataforma() : '';
+    return informada || 'darwin';
+  };
+
+  /**
+   * O `fs.existsSync(c.path)` do `mergeCourses` fiel (`desk/courses.cjs:153`)
+   * chega pelo Rust no `casca_config_ler` (`caminhos_cursos_existentes`). Fakes
+   * antigos sem o campo deixam `caminhosCursosExistentesConfig` nulo e não
+   * escondem matéria.
+   * @param {any} lida
+   */
+  function guardarExistenciaCursosConfig(lida) {
+    caminhosCursosExistentesConfig = Array.isArray(lida?.caminhos_cursos_existentes)
+      ? new Set(lida.caminhos_cursos_existentes.filter((/** @type {unknown} */ item) => typeof item === 'string'))
+      : null;
+  }
+
+  /** @param {string} caminho @returns {boolean} */
+  function pastaMateriaExisteConfig(caminho) {
+    if (!caminho) return false;
+    if (caminhosCursosExistentesConfig === null) return true;
+    return caminhosCursosExistentesConfig.has(caminho);
+  }
+
+  /**
+   * As matérias visíveis da config (o `live.courses` fiel sem a descoberta do
+   * cofre): config explícito que vence oculta e cuja pasta existe.
+   * @param {Record<string, any> | null} config
+   * @param {string} plataforma
+   * @returns {any[]}
+   */
+  function cursosVisiveisDaConfig(config, plataforma) {
+    return cursosVisiveisConfig(config || {}, plataforma)
+      .filter((curso) => pastaMateriaExisteConfig(curso.path));
+  }
+
   function cursoAtivoConfig(estado = deps.lerEstado()) {
     const id = estado.activeCourseId;
     if (!configGuardada || id === ID_LIVRE_METODOS) return null;
@@ -177,6 +221,7 @@ export function criarMetodosConfig(deps) {
     deps.registrarReal('configModo', 'config');
     modo = 'config';
     vaultExiste = lida.vault_existe === true;
+    guardarExistenciaCursosConfig(lida);
     const casca = await deps.lerConfigCasca().catch(() => null);
     const virgem = casca?.virgem === true && !lida.existe;
     if (virgem || !lida.config || typeof lida.config !== 'object') {
@@ -188,11 +233,12 @@ export function criarMetodosConfig(deps) {
     return modo;
   }
 
-  /** Re-lê só o fato `vaultExiste` após gravar (sem renormalizar o guardado). */
+  /** Re-lê só os fatos de disco (`vaultExiste` e pastas das matérias) após gravar. */
   async function atualizarVaultExiste() {
     try {
       const lida = /** @type {any} */ (await deps.invoke('casca_config_ler'));
       if (lida && typeof lida === 'object' && 'vault_existe' in lida) vaultExiste = lida.vault_existe === true;
+      if (lida && typeof lida === 'object') guardarExistenciaCursosConfig(lida);
     } catch { /* o fato fica o anterior */ }
   }
 
@@ -267,7 +313,8 @@ export function criarMetodosConfig(deps) {
     }
     if (modo === 'legado') return deps.comMetaTutor(await hidratarResume(await deps.dadosLegados(estadoBase)));
     const cfg = /** @type {Record<string, any>} */ (configGuardada);
-    const visiveis = cursosVisiveisConfig(cfg);
+    const plataforma = plataformaConfig();
+    const visiveis = cursosVisiveisDaConfig(cfg, plataforma);
     const estado = {...estadoBase};
     const ativoSalvo = typeof estado.activeCourseId === 'string' ? estado.activeCourseId : '';
     const ehLivre = ativoSalvo === ID_LIVRE_METODOS || configSemMaterias();
@@ -282,12 +329,11 @@ export function criarMetodosConfig(deps) {
     }
     const fatos = deps.fatosTutor();
     const language = idiomaResolvido(estado);
-    const plataforma = typeof deps.plataforma === 'function' ? deps.plataforma() : 'darwin';
     const dados = {
       needsSetup: precisaDeSetupConfig(cfg, vaultExiste),
       courseId: ehLivre ? ID_LIVRE_METODOS : (cursoAtivo?.id || ''),
       course: ehLivre ? (language.ui === 'en' ? 'Free' : 'Livre') : (cursoAtivo?.name || ''),
-      courses: cfg.courses.map((/** @type {any} */ curso) => ({
+      courses: visiveis.map((/** @type {any} */ curso) => ({
         kind: 'course', id: curso.id, name: curso.name, path: curso.path, color: curso.color || '#graphite',
       })),
       visibleCourses: visiveis,
@@ -435,8 +481,24 @@ export function criarMetodosConfig(deps) {
         /* executable-host.cjs:44 (main.cjs:250): o caminho ignorado fica no log. */
         aoIgnorarExecutavel: (campo) => registrarLogFiel('config', 'info', `${campo} ignorado: o caminho muda só pelo botão Escolher ou Detectar`),
       });
+      /* boot-ipc-host.mts:129: `withHiddenCourses(live.courses, hidden, next, appendLog, live.config.courses)`
+         recalcula as ocultas e preserva matéria de pasta ausente antes do normalize final. */
+      const plataforma = plataformaConfig();
+      const visiveisAnteriores = cursosVisiveisDaConfig(configGuardada, plataforma);
+      const comOcultas = withHiddenCourses(
+        visiveisAnteriores,
+        configGuardada?.hiddenCourses || [],
+        normalizada,
+        (area, linha) => registrarLogFiel(area, 'info', linha),
+        configGuardada?.courses || [],
+        plataforma,
+      );
+      const salva = normalizarConfig(comOcultas, {
+        guardada: configGuardada,
+        entregues: executaveisEntregues,
+      });
       try {
-        await deps.invoke('casca_config_gravar', {configJson: JSON.stringify(normalizada)});
+        await deps.invoke('casca_config_gravar', {configJson: JSON.stringify(salva)});
       } catch (erro) {
         /* boot-ipc-host.mts:145: o código do erro vai ao log, nunca à tela; a
            mensagem da tela continua a mesma (o Rust manda {message, code}). */
@@ -448,15 +510,16 @@ export function criarMetodosConfig(deps) {
       }
       /* boot-ipc-host.mts:149: o save bem-sucedido vai ao log fiel. */
       registrarLogFiel('config', 'info', 'configurações salvas');
-      const mudouOpenCode = normalizada.opencodePath !== configGuardada?.opencodePath;
-      configGuardada = normalizada;
+      const anterior = configGuardada;
+      const mudouOpenCode = salva.opencodePath !== anterior?.opencodePath;
+      configGuardada = salva;
       await atualizarVaultExiste();
       /* Fiel `save-config` (`boot-ipc-host.mts:151-153`): depois de gravar a
          config com sucesso, `stopBridge('configuração salva')` antes de aplicar. */
       if (typeof deps.invalidarConnect === 'function') deps.invalidarConnect();
       deps.registrarReal('saveConfig', 'config.json isolado gravado');
       // B.9: o menu nativo guarda a flag do Conferir e o nome do app.
-      if (typeof deps.aoSalvarConfig === 'function') await deps.aoSalvarConfig(normalizada, mudouOpenCode);
+      if (typeof deps.aoSalvarConfig === 'function') await deps.aoSalvarConfig(salva, mudouOpenCode);
       return construirDadosIniciais();
     }),
     switchCourse: async (/** @type {any} */ id) => {
diff --git a/summa-nativo/tauri/casca-real/config-shim.mjs b/summa-nativo/tauri/casca-real/config-shim.mjs
index de5d5aa6..9dbe9710 100644
--- a/summa-nativo/tauri/casca-real/config-shim.mjs
+++ b/summa-nativo/tauri/casca-real/config-shim.mjs
@@ -10,6 +10,12 @@
    a config real do usuário nunca é tocada. Sem config gravada e sem a
    costura virgem, o comportamento das provas B.1–B.5 (curso sintético)
    segue intacto pelo caminho legado injetado. */
+/* Núcleos gerados da cópia fiel (`casca-real/src/generated`, intocáveis):
+   `normalizeHidden` (`desk/config.cjs:192-214` → `core/config.bend`) e
+   `hiddenAfterSave`/`mergeCourses` (`desk/courses.cjs:147-173,185-190` →
+   `core/courses.bend`) usam o MESMO artefato da 1.5.3, sem regra à mão. */
+import configCore from './src/generated/config.core.js';
+import coursesCore from './src/generated/courses.core.js';
 
 /**
  * @typedef {{
@@ -208,6 +214,258 @@ export function normalizarMateriaConfig(bruto) {
   return cor ? {...materia, color: cor} : materia;
 }
 
+/* ---------- ocultas (#516/#665-1/#706-2), espelho de desk/courses.cjs ---------- */
+
+/** @param {unknown} valor @returns {string} plataforma do host, sem `process` no webview */
+function plataformaPadraoConfig() {
+  return typeof process !== 'undefined' && process && typeof process.platform === 'string' ? process.platform : 'darwin';
+}
+
+/** @param {string} plataforma @returns {boolean} darwin/win32 dobram; linux casa exato */
+function dobraIdentidadeConfig(plataforma) {
+  return plataforma === 'darwin' || plataforma === 'win32';
+}
+
+/** @param {string} texto @returns {string} `path.posix.normalize` puro (sem node:path na webview) */
+function normalizarCaminhoPosixConfig(texto) {
+  if (!texto) return '.';
+  const absoluto = texto.startsWith('/');
+  const saida = [];
+  for (const parte of texto.split('/')) {
+    if (!parte || parte === '.') continue;
+    if (parte === '..') {
+      if (saida.length && saida[saida.length - 1] !== '..') saida.pop();
+      else if (!absoluto) saida.push('..');
+    } else saida.push(parte);
+  }
+  const junto = saida.join('/');
+  return absoluto ? `/${junto}` : (junto || '.');
+}
+
+/** @param {string} texto @returns {string} `path.win32.normalize` puro */
+function normalizarCaminhoWin32Config(texto) {
+  const entrada = texto.replace(/\//g, '\\');
+  let prefixo = '';
+  let resto = entrada;
+  if (entrada.startsWith('\\\\')) {
+    const partes = entrada.slice(2).split('\\');
+    const servidor = partes.shift() || '';
+    const recurso = partes.shift() || '';
+    prefixo = `\\\\${servidor}${recurso ? `\\${recurso}` : '\\'}`;
+    resto = partes.join('\\');
+  } else if (/^[A-Za-z]:/.test(entrada)) {
+    prefixo = entrada.slice(0, 2);
+    resto = entrada.slice(2);
+    if (resto.startsWith('\\')) { prefixo += '\\'; resto = resto.slice(1); }
+  } else if (entrada.startsWith('\\')) {
+    prefixo = '\\';
+    resto = entrada.slice(1);
+  }
+  const absoluto = prefixo.endsWith('\\') || prefixo.startsWith('\\\\');
+  const saida = [];
+  for (const parte of resto.split('\\')) {
+    if (!parte || parte === '.') continue;
+    if (parte === '..') {
+      if (saida.length && saida[saida.length - 1] !== '..') saida.pop();
+      else if (!absoluto) saida.push('..');
+    } else saida.push(parte);
+  }
+  const junto = prefixo + saida.join('\\');
+  if (!junto) return '.';
+  return /^[A-Za-z]:$/.test(junto) ? `${junto}.` : junto;
+}
+
+/** @param {unknown} valor @param {string} [plataforma] @returns {string} o `hiddenPath` fiel */
+function caminhoOcultoConfig(valor, plataforma = plataformaPadraoConfig()) {
+  const texto = String(valor ?? '');
+  const semBarra = texto.replace(/[\\/]+$/, '') || texto;
+  if (!semBarra) return '';
+  const normalizado = plataforma === 'win32'
+    ? normalizarCaminhoWin32Config(semBarra)
+    : normalizarCaminhoPosixConfig(semBarra);
+  return dobraIdentidadeConfig(plataforma) ? normalizado.normalize('NFC') : normalizado;
+}
+
+/** @param {unknown} valor @param {string} [plataforma] @returns {string} `path.basename` do host */
+function basenameCaminhoConfig(valor, plataforma = plataformaPadraoConfig()) {
+  const texto = String(valor ?? '');
+  const limpo = texto.replace(plataforma === 'win32' ? /[\\/]+$/ : /\/+$/g, '');
+  if (!limpo) return '';
+  const partes = limpo.split(plataforma === 'win32' ? /[\\/]/ : /\//);
+  return partes[partes.length - 1] || '';
+}
+
+/** @param {unknown} valor @param {string} plataforma @returns {string} o `identityOf` fiel */
+function identidadeTextoConfig(valor, plataforma) {
+  const texto = String(valor ?? '');
+  return dobraIdentidadeConfig(plataforma) ? texto.normalize('NFC').toLowerCase() : texto;
+}
+
+/** @param {any} entrada @param {string} plataforma @returns {{id: string, path: string}} */
+function entradaIdentidadeConfig(entrada, plataforma) {
+  return {
+    id: identidadeTextoConfig(entrada?.id, plataforma),
+    path: identidadeTextoConfig(caminhoOcultoConfig(entrada?.path, plataforma), plataforma),
+  };
+}
+
+/** @param {{id?: string, path?: string}} a @param {{id?: string, path?: string}} b @returns {boolean} */
+function mesmaIdentidadeConfig(a, b) {
+  return !!((a.id && b.id && a.id === b.id) || (a.path && b.path && a.path === b.path));
+}
+
+/** @param {unknown} valor @returns {{$:'None'}|{$:'Some', value: string}} `stringFact` fiel */
+function fatoTextoConfig(valor) {
+  return valor ? {$: 'Some', value: String(valor)} : {$: 'None'};
+}
+
+/** @param {any[]} itens @returns {any} lista `Con`/`Nil` do núcleo */
+function listaParaNucleoConfig(itens) {
+  let no = {$: 'Nil'};
+  for (let i = itens.length - 1; i >= 0; i -= 1) no = {$: 'Con', head: itens[i], tail: no};
+  return no;
+}
+
+/** @param {any} no @returns {any[]} */
+function listaDoNucleoConfig(no) {
+  const saida = [];
+  for (let atual = no; atual && atual.$ === 'Con'; atual = atual.tail) saida.push(atual.head);
+  return saida;
+}
+
+/** @param {any[]} cursos @returns {any} */
+function paraNucleoCursosConfig(cursos) {
+  return listaParaNucleoConfig(cursos.map((c) => ({
+    id: String(c?.id ?? ''), name: String(c?.name ?? ''), path: String(c?.path ?? ''),
+  })));
+}
+
+/** @param {any} no @returns {Array<{id: string, name: string, path: string}>} */
+function deNucleoCursosConfig(no) {
+  return listaDoNucleoConfig(no).map((c) => ({id: String(c.id), name: String(c.name), path: String(c.path)}));
+}
+
+/** @param {any[]} ocultas @returns {any} */
+function paraNucleoOcultasConfig(ocultas) {
+  return listaParaNucleoConfig(ocultas.map((h) => ({id: String(h?.id ?? ''), path: String(h?.path ?? '')})));
+}
+
+/** @param {any} no @returns {Array<{id: string, path: string}>} */
+function deNucleoOcultasConfig(no) {
+  return listaDoNucleoConfig(no).map((h) => ({id: String(h.id), path: String(h.path)}));
+}
+
+/**
+ * `hiddenCourses` normalizado como a 1.5.3 (`desk/config.cjs:192-214` +
+ * `core/config.bend` via `config.core.js`): campos aparados, id/path
+ * opcionais (os dois vazios descartam o item), lista ausente vazia. Texto
+ * legado do porte vira `{id: texto, path: ''}`; a saída é sempre `{id, path}`.
+ * @param {unknown} bruto
+ * @returns {Array<{id: string, path: string}>}
+ */
+export function normalizarOcultasConfig(bruto) {
+  const lista = Array.isArray(bruto) ? bruto : [];
+  const fatos = lista.map((item) => {
+    if (typeof item === 'string') {
+      return {$: 'HiddenCourseFacts', id: fatoTextoConfig(item), path: {$: 'None'}};
+    }
+    const registro = item && typeof item === 'object' ? /** @type {Record<string, unknown>} */ (item) : {};
+    return {$: 'HiddenCourseFacts', id: fatoTextoConfig(registro.id), path: fatoTextoConfig(registro.path)};
+  });
+  return deNucleoOcultasConfig(configCore.normalizeHidden(listaParaNucleoConfig(fatos)));
+}
+
+/**
+ * O `hiddenCoursesAfterSave` fiel (`desk/courses.cjs:185-190`): quem saiu do
+ * config visível entra; quem voltou (mesmo id ou caminho normalizado) sai.
+ * @param {{courses?: any[], hiddenCourses?: any[]}} previous
+ * @param {Array<{id?: string, name?: string, path?: string}>} nextCourses
+ * @param {string} [platform]
+ * @returns {Array<{id: string, path: string}>}
+ */
+export function hiddenCoursesAfterSave(previous, nextCourses, platform = plataformaPadraoConfig()) {
+  const previousCourses = (previous?.courses || []).map((c) => ({...c, path: caminhoOcultoConfig(c?.path, platform)}));
+  const previousHidden = (previous?.hiddenCourses || []).map((h) => ({
+    id: String(h?.id ?? ''), path: caminhoOcultoConfig(h?.path, platform),
+  }));
+  const next = (nextCourses || []).map((c) => ({...c, path: caminhoOcultoConfig(c?.path, platform)}));
+  return deNucleoOcultasConfig(coursesCore.hiddenAfterSave(
+    paraNucleoCursosConfig(previousCourses),
+    paraNucleoCursosConfig(next),
+    paraNucleoOcultasConfig(previousHidden),
+  ));
+}
+
+/** @param {any} entrada @param {string} plataforma @returns {string} o `savedCourseId` fiel */
+function idMateriaSalvaConfig(entrada, plataforma) {
+  const id = String(entrada?.id ?? '').trim();
+  if (id) return id;
+  const pasta = String(entrada?.path ?? '').replace(/[\\/]+$/g, '');
+  return pasta ? basenameCaminhoConfig(pasta, plataforma) : '';
+}
+
+/** @param {any} a @param {any} b @param {string} plataforma @returns {boolean} */
+function mesmaMateriaSalvaConfig(a, b, plataforma) {
+  return mesmaIdentidadeConfig(
+    entradaIdentidadeConfig({...a, id: idMateriaSalvaConfig(a, plataforma)}, plataforma),
+    entradaIdentidadeConfig({...b, id: idMateriaSalvaConfig(b, plataforma)}, plataforma),
+  );
+}
+
+/**
+ * O `coursesPreservedAfterSave` fiel (`desk/courses.cjs:210-219`): linhas do
+ * formulário mais as matérias salvas que ele nunca viu (pasta ausente na
+ * abertura), sem duplicar e sem perder as removidas de propósito.
+ * @param {any[]} savedCourses
+ * @param {any[]} visibleCourses
+ * @param {any[]} nextCourses
+ * @param {string} [platform]
+ * @returns {any[]}
+ */
+export function coursesPreservedAfterSave(savedCourses, visibleCourses, nextCourses, platform = plataformaPadraoConfig()) {
+  const courses = [...(nextCourses || [])];
+  for (const entry of savedCourses || []) {
+    if (!entry || typeof entry !== 'object') continue;
+    if ((visibleCourses || []).some((course) => mesmaMateriaSalvaConfig(entry, course, platform))) continue;
+    if (courses.some((course) => mesmaMateriaSalvaConfig(entry, course, platform))) continue;
+    courses.push({...entry});
+  }
+  return courses;
+}
+
+/**
+ * O `withHiddenCourses` fiel (`desk/courses.cjs:237-245`): devolve o config
+ * do Salvar com a lista de ocultas recalculada e matérias de pasta ausente
+ * preservadas; loga só quando `hiddenCourses` muda ou há preservada.
+ * @param {any[]} previousCourses matérias visíveis antes do Salvar
+ * @param {any[]} previousHidden `config.hiddenCourses` antes do Salvar
+ * @param {Record<string, any>} incoming config normalizada do formulário
+ * @param {(area: string, line: string) => void} [log]
+ * @param {any[]} [previousSavedCourses] `config.courses` salvo antes do Salvar
+ * @param {string} [platform]
+ * @returns {Record<string, any>}
+ */
+export function withHiddenCourses(
+  previousCourses,
+  previousHidden,
+  incoming,
+  log = () => {},
+  previousSavedCourses = previousCourses,
+  platform = plataformaPadraoConfig(),
+) {
+  const nextCourses = incoming?.courses || [];
+  const courses = coursesPreservedAfterSave(previousSavedCourses, previousCourses, nextCourses, platform);
+  const hidden = hiddenCoursesAfterSave({courses: previousCourses, hiddenCourses: previousHidden}, courses, platform);
+  if (JSON.stringify(hidden) !== JSON.stringify(previousHidden || [])) {
+    log('config', `matérias ocultas: ${hidden.map((item) => item.id || basenameCaminhoConfig(item.path, platform)).join(', ') || 'nenhuma'}`);
+  }
+  const preserved = courses.slice(nextCourses.length);
+  if (preserved.length) {
+    log('config', `matérias com pasta ausente preservadas no config: ${preserved.map((item) => idMateriaSalvaConfig(item, platform) || caminhoOcultoConfig(item.path, platform)).join(', ')}`);
+  }
+  return {...incoming, courses, hiddenCourses: hidden};
+}
+
 /**
  * O `config.json` inteiro normalizado, com a regra `keepSaved` dos
  * executáveis fiéis: vazio, o guardado, ou o que a sessão entregou num
@@ -227,9 +485,7 @@ export function normalizarConfig(bruto, opcoes = {}) {
     .map(normalizarMateriaConfig)
     .filter(Boolean)
     .filter((curso, indice, lista) => lista.findIndex((outro) => outro.id === curso.id) === indice);
-  const ocultas = (Array.isArray(fonte.hiddenCourses) ? fonte.hiddenCourses : [])
-    .filter((id) => typeof id === 'string' && id)
-    .slice(0, 500);
+  const ocultas = normalizarOcultasConfig(fonte.hiddenCourses);
   /** @type {Record<string, any>} */
   const config = {
     vaultPath: typeof fonte.vaultPath === 'string' ? fonte.vaultPath.trim().slice(0, 4096) : '',
@@ -269,15 +525,61 @@ export function sementeConfig(runtimePath) {
 }
 
 /**
- * As matérias visíveis (as não ocultadas), já com o `kind` do payload.
+ * As matérias visíveis (o `mergeCourses` fiel sem a descoberta do cofre, que
+ * o porte não tem): o config explícito vence a oculta; as ocultas casam por
+ * id OU caminho (normalizado sem barra final), dobrando caixa/forma em
+ * darwin/win32 e exatas no Linux. `descobertos` é só uma lista já
+ * descoberta injetada para provar a regra de ocultas do núcleo.
  * @param {Record<string, any>} config
+ * @param {string} [platform]
+ * @param {Array<{id: string, name?: string, path: string}>} [descobertos]
  * @returns {any[]}
  */
-export function cursosVisiveisConfig(config) {
-  const ocultas = new Set(Array.isArray(config.hiddenCourses) ? config.hiddenCourses : []);
-  return (Array.isArray(config.courses) ? config.courses : [])
-    .filter((curso) => curso && !ocultas.has(curso.id))
-    .map((curso) => ({kind: 'course', id: curso.id, name: curso.name || curso.id, path: curso.path || '', color: curso.color || '#graphite'}));
+export function cursosVisiveisConfig(config, platform = plataformaPadraoConfig(), descobertos = []) {
+  const fichas = Array.isArray(config?.courses) ? config.courses : [];
+  /** @type {Array<{id: string, name: string, path: string}>} */
+  const cfg = [];
+  for (const curso of fichas) {
+    if (!curso?.path) continue;
+    cfg.push({
+      id: curso.id || basenameCaminhoConfig(curso.path, platform),
+      name: curso.name || '',
+      path: curso.path,
+    });
+  }
+  const hidden = (Array.isArray(config?.hiddenCourses) ? config.hiddenCourses : [])
+    .map((h) => ({id: String(h?.id ?? ''), path: caminhoOcultoConfig(h?.path, platform)}));
+  const filtered = (Array.isArray(descobertos) ? descobertos : [])
+    .map((curso) => ({
+      id: String(curso?.id || basenameCaminhoConfig(curso?.path, platform)),
+      name: String(curso?.name || ''),
+      path: caminhoOcultoConfig(curso?.path, platform),
+    }));
+  const foldedHidden = hidden.map((entry) => entradaIdentidadeConfig(entry, platform));
+  const exactHidden = (/** @type {{id: string, path: string}} */ entry) =>
+    hidden.some((h) => (h.id && h.id === entry.id) || (h.path && h.path === entry.path));
+  const exactCfg = (/** @type {{id: string, path: string}} */ entry) =>
+    cfg.some((c) => (c.id && c.id === entry.id) || (c.path && c.path === entry.path));
+  const visible = filtered.filter((course) => {
+    const folded = entradaIdentidadeConfig(course, platform);
+    const byCfg = cfg.find((entry) => mesmaIdentidadeConfig(entradaIdentidadeConfig(entry, platform), folded));
+    if (byCfg && !exactCfg(course)) {
+      if (!byCfg.name) byCfg.name = course.name;
+      return false;
+    }
+    if (!byCfg && !exactHidden(course) && foldedHidden.some((entry) => mesmaIdentidadeConfig(entry, folded))) return false;
+    return true;
+  });
+  const mesclados = deNucleoCursosConfig(coursesCore.mergeCourses(
+    paraNucleoCursosConfig(visible),
+    paraNucleoCursosConfig(cfg),
+    paraNucleoOcultasConfig(hidden),
+  ));
+  const cores = new Map(fichas.filter((c) => c?.id).map((c) => [c.id, c.color]));
+  return mesclados.map((curso) => ({
+    kind: 'course', id: curso.id, name: curso.name || curso.id, path: curso.path || '',
+    color: cores.get(curso.id) || '#graphite',
+  }));
 }
 
 /**
diff --git a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
index 7784616f..bca93d0d 100644
--- a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
+++ b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
@@ -122,6 +122,7 @@ function corpoEmbutivel(relativo) {
   return lerNormalizado(path.join(RAIZ, 'casca-real', relativo))
     .replace(/^\/\/ @ts-check\n/, '')
     .replace(/^import \{[^}]*\} from '[^']+';\n/gm, '')
+    .replace(/^import [A-Za-z_$][\w$]* from '\.\/src\/generated\/[^']+';\n/gm, '')
     .replace(/^export /gm, '');
 }
 
@@ -182,7 +183,16 @@ function corpoEmbutivelIsolado(relativo) {
   return `const {describeReceived: descreverRecebidoFiel} = (() => {\n${corpoEmbutivel(relativo)}\nreturn {describeReceived};\n})();`;
 }
 
+/* Núcleos gerados usados pelos módulos embutidos (hoje `config-shim.mjs`):
+   o import ESM é removido no corpo embutido; o artefato vira uma IIFE no
+   mesmo escopo do shim, como `MODULOS_EM_ESCOPO` faz para os outros. */
+const CORES_EMBUTIDOS = {
+  configCore: 'src/generated/config.core.js',
+  coursesCore: 'src/generated/courses.core.js',
+};
+
 const prefixos = [
+  ...Object.entries(CORES_EMBUTIDOS).map(([nome, relativo]) => `const ${nome} = (() => {\n${corpoCoreEmbutivel(relativo)}\n})();`),
   ...MODULOS_EMBUTIDOS.map(corpoEmbutivelIsolado),
   ...MODULOS_EM_ESCOPO.map(moduloEmEscopo),
 ];
diff --git a/summa-nativo/tauri/src-tauri/src/config.rs b/summa-nativo/tauri/src-tauri/src/config.rs
index a139e6cb..c81d934d 100644
--- a/summa-nativo/tauri/src-tauri/src/config.rs
+++ b/summa-nativo/tauri/src-tauri/src/config.rs
@@ -365,6 +365,27 @@ pub struct ConfigLida {
     pub config: Option<Value>,
     pub existe: bool,
     pub vault_existe: bool,
+    /// Caminhos de `courses` cuja pasta existe hoje: o `fs.existsSync(c.path)`
+    /// do `mergeCourses` fiel (`desk/courses.cjs:153`) sem fs síncrono na
+    /// webview; a webview lê este campo para não mostrar pasta ausente nem
+    /// apagá-la do config ao Salvar.
+    pub caminhos_cursos_existentes: Vec<String>,
+}
+
+fn caminhos_cursos_existentes(config: Option<&Value>) -> Vec<String> {
+    config
+        .and_then(|c| c.get("courses"))
+        .and_then(Value::as_array)
+        .map(|lista| {
+            lista
+                .iter()
+                .filter_map(|curso| curso.get("path").and_then(Value::as_str))
+                .map(str::trim)
+                .filter(|p| !p.is_empty() && Path::new(p).exists())
+                .map(str::to_string)
+                .collect()
+        })
+        .unwrap_or_default()
 }
 
 #[tauri::command]
@@ -377,7 +398,8 @@ pub fn casca_config_ler(estado: tauri::State<'_, crate::EstadoConfig>) -> Config
         .and_then(|v| v.as_str())
         .map(|p| !p.trim().is_empty() && Path::new(p).is_dir())
         .unwrap_or(false);
-    ConfigLida { existe: config.is_some(), config, vault_existe }
+    let caminhos_cursos_existentes = caminhos_cursos_existentes(config.as_ref());
+    ConfigLida { existe: config.is_some(), config, vault_existe, caminhos_cursos_existentes }
 }
 
 /// Recusa de `runtimePath` diferente da pasta da casca, como a fiel
@@ -749,6 +771,25 @@ mod testes {
         dir
     }
 
+    #[test]
+    fn config_lida_lista_so_caminhos_de_curso_existentes() {
+        let dir = dir_temporario("cursos-existentes");
+        let presente = dir.join("presente");
+        std::fs::create_dir_all(&presente).unwrap();
+        let ausente = dir.join("ausente");
+        let config = serde_json::json!({
+            "courses": [
+                {"id": "a", "name": "A", "path": presente.to_string_lossy()},
+                {"id": "b", "name": "B", "path": ausente.to_string_lossy()},
+                {"id": "c", "name": "C", "path": ""}
+            ]
+        });
+        let existentes = caminhos_cursos_existentes(Some(&config));
+        assert_eq!(existentes, vec![presente.to_string_lossy().into_owned()]);
+        assert!(caminhos_cursos_existentes(None).is_empty());
+        std::fs::remove_dir_all(&dir).unwrap();
+    }
+
     #[test]
     fn biblioteca_da_materia_devolve_subpastas_relativas() {
         let dir = dir_temporario("biblioteca");
diff --git a/summa-nativo/tauri/src-tauri/src/restauracao.rs b/summa-nativo/tauri/src-tauri/src/restauracao.rs
index 06cfed54..3275b165 100644
--- a/summa-nativo/tauri/src-tauri/src/restauracao.rs
+++ b/summa-nativo/tauri/src-tauri/src/restauracao.rs
@@ -619,8 +619,20 @@ fn ocultos_normalizados(bruto: Option<&Value>) -> Vec<Value> {
     };
     let mut mantidos = Vec::new();
     for item in lista {
-        let obj = item.as_object();
-        let buscar = |chave: &str| obj.and_then(|o| o.get(chave));
+        /* Config antiga do porte gravava textos (`hiddenCourses: ["Matéria"]`):
+           lê como `{id: texto, path: ""}` para não perder a lista; a gravação
+           sai sempre no formato da 1.5.3 (`{id, path}`). */
+        if let Value::String(texto) = item {
+            let id = texto.trim().to_string();
+            if !id.is_empty() {
+                mantidos.push(json!({"id": id, "path": ""}));
+            }
+            continue;
+        }
+        let Some(obj) = item.as_object() else {
+            continue;
+        };
+        let buscar = |chave: &str| obj.get(chave);
         let id = fato_texto(buscar("id")).unwrap_or_default().trim().to_string();
         let path = fato_texto(buscar("path")).unwrap_or_default().trim().to_string();
         if id.is_empty() && path.is_empty() {
@@ -1983,6 +1995,36 @@ mod testes_revisor_restauracao {
         let _ = fs::remove_dir_all(&runtime);
     }
 
+    #[test]
+    fn materias_ocultas_153_e_legado_texto_normalizam_para_objetos() {
+        // A 1.5.3 grava `hiddenCourses: [{id, path}]` (`desk/config.cjs:116-121,208-211`);
+        // config antiga do porte com textos vira `{id: texto, path: ""}` sem perder a lista.
+        let normalizada = normalizar_config_fiel(&json!({
+            "hiddenCourses": [
+                {"id": "  A  ", "path": "  /v/A  "},
+                {"id": "", "path": ""},
+                "  Legada  ",
+                "",
+                {"path": "  /v/B  "},
+                7
+            ]
+        }));
+        assert_eq!(
+            normalizada["hiddenCourses"],
+            json!([
+                {"id": "A", "path": "/v/A"},
+                {"id": "Legada", "path": ""},
+                {"id": "", "path": "/v/B"}
+            ])
+        );
+        // A fusão da restauração (`fundir_config_restaurada`) usa a mesma normalização.
+        let fundida = fundir_config_restaurada(
+            &json!({"hiddenCourses": ["Legada"], "extraDoUsuario": true}),
+            &json!({"hiddenCourses": [{"id": "B", "path": "/v/B"}]}),
+        );
+        assert_eq!(fundida["hiddenCourses"], json!([{"id": "B", "path": "/v/B"}]));
+    }
+
     #[test]
     fn revisor_p2_fusao_normaliza_como_o_nucleo_fiel() {
         // Fiel (`restore-config.cjs:67` + `desk/config.cjs:192`): a fusão
```
