# RESULTADO — abrir conversa Livre promovida e resultado da busca de estudo (livre-promovida-estudo)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/livre-promovida-estudo` (base `6a68bdbe`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-livre-promovida-estudo.md` + `comum-regras.md`.
Fiel só leitura em `~/Developer/summa` (v1.5.3). Sem subagentes, sem app/captura, sem
dados reais, sem `npm install`; `casca-real/src`, allowlist/MODULO, guarda, PARIDADE e
ESTADO não tocados; `casca.html` só pelo gerador (2 passagens, a 2ª diz "shim
inalterado"). Outro agente mexe em `cartao-atividades-shim.mjs`/`peca-shim.mjs`: não
tocados; a mudança em `shim-boot.mjs` ficou no mínimo (ramo Livre do `openSession` +
fiação de deps + dois helpers pequenos), com a lógica nova em módulo próprio.

Sha completo: `99b494b905f1f56c198d5cb900b5be1eaa90526a`. CI (push na branch):
run `50238443081` — `success` —
https://github.com/FariaDev/Experimentos/actions/runs/50238443081

## 1. Tabela fiel × porte (arquivo:linha)

| comportamento | fiel 1.5.3 | porte |
| --- | --- | --- |
| `open-session` no escopo Livre envolve `withHostNav` e recusa token desconhecido | `session-library-host.cjs:64-66,121` | `shim-boot.mjs:5985-5992` (`comNavegacao` em `shim-boot.mjs:6448`) |
| conversa promovida: acha a matéria de `promotion.courseId`; ausente = `err.session.promotedMissing` | `session-library-host.cjs:69-71` | `shim-boot.mjs:5996-6001` → `abrir-promovida-estudo.mjs:82-96` |
| `assertIdle(err.idle.switchSession)` antes de qualquer troca | `session-library-host.cjs:72` (texto em `src/locales/pt-BR.json:829`) | `abrir-promovida-estudo.mjs:94` + `shim-boot.mjs:5937-5942` (`afirmarRepousoTutor`) |
| `persist(); stopBridge('abrir conversa promovida'); applyCourse; persist(); initialData()` | `session-library-host.cjs:73-74` | `abrir-promovida-estudo.mjs:95` → `trocarCursoLivre` (`shim-boot.mjs:3146-3185`): persist, `invalidarConnectTutor`+`escopoLegadoVar=null` (ponto do `stopBridge`), applyCourse, persist |
| atalho da sessão corrente e `assertIdle` da sessão Livre não promovida | `session-library-host.cjs:76-77` | `shim-boot.mjs:6002-6010` |
| `study-search-open` inteiro dentro de `withHostNav`; resolve e `assertIdle(err.idle.openStudy)` | `study-host.cjs:30-32` | `estudo-shim.mjs:1244-1259` (`comNavegacao`, resolve, `afirmarRepouso` em `:1257`) |
| destino `free` → `findWorkspace` / `err.studyhost.freeGone` | `study-host.cjs:38-41` | `abrir-promovida-estudo.mjs:112-115` |
| escopo `free:<id>` → `findWorkspace` / `freeGone` | `study-host.cjs:42-45` | `abrir-promovida-estudo.mjs:116-119` |
| escopo Livre + `path` (pdf/material) → dono do material / `err.studyhost.freePdfGone` | `study-host.cjs:46-49` | `abrir-promovida-estudo.mjs:120-124` (chave `mesa-free` do porte) |
| `conversation` → `freeRecordForToken` + autorizada conhecida define `targetId` | `study-host.cjs:50-54` | `abrir-promovida-estudo.mjs:125-129` |
| `note` sem targetId → `targetId = scope` | `study-host.cjs:55` | `abrir-promovida-estudo.mjs:129-135` (escopo `free:` do porte acha o dono pelo material) |
| `sidechat` → `readSidechatTarget` (`:8-18`) define `targetId`/`freeRecord` | `study-host.cjs:56-59` | `abrir-promovida-estudo.mjs:136-140` + `criarLeitorAlvoLateral` `:54-76` |
| `freeRecord`/escopo Livre → `targetId = freeId` | `study-host.cjs:60-61` | `abrir-promovida-estudo.mjs:141-142` |
| `err.studyhost.courseUnset` | `study-host.cjs:62` | `abrir-promovida-estudo.mjs:143-145` |
| `targetPaths` (Livre = materiais; matéria = `courseLibrary` + pdfs salvos existentes) | `study-host.cjs:65-70` | `abrir-promovida-estudo.mjs:148-160` (`bibliotecaCursoConfig` + `statExecutor12`) |
| pdf/material → `err.studyhost.pdfUnauthorized` | `study-host.cjs:71` | `abrir-promovida-estudo.mjs:161-166` |
| note/review → `destination.unavailable` | `study-host.cjs:72-74` | `abrir-promovida-estudo.mjs:167-169` |
| conversation/sidechat fora da Livre → `err.studyhost.sessionGone` nas autorizadas | `study-host.cjs:75-78` | `abrir-promovida-estudo.mjs:170-175` |
| `persist(); stopBridge('abrir resultado de estudo'); applyCourse(targetId)` só depois das validações | `study-host.cjs:79` | `abrir-promovida-estudo.mjs:178-180` (`trocarCurso` interno sem reentrar na guarda, `shim-boot.mjs:3589`) |
| abre a conversa (token Livre ou `file` da matéria, com `courseSessions`) | `study-host.cjs:80-85` | `abrir-promovida-estudo.mjs:181-187` |
| devolve `{destination, data: initialData(), sidechat}` | `study-host.cjs:86-87` | `abrir-promovida-estudo.mjs:189-191` |
| corpus lateral: `docsFromMessages`/`stripContextEnvelope`/`sidechatCandidates` (texto do descritor nativo, eco fora) | `search-sources.cjs:47-70,72-77,208-259` | `estudo-shim.mjs:1077-1093,1136-1165` + resolve `:1281` |
| textos `err.idle.*`/`err.studyhost.*`/`err.session.promotedMissing` nos dois idiomas | `src/locales/pt-BR.json:824,829,1027,1048-1055` | `abrir-promovida-estudo.mjs:16-39` |

Zerar a vaga do connect e o `escopoLegadoVar` **no ponto em que a fiel chama
`stopBridge`** (depois das validações, nunca antes): o ramo promovido e o handler da
busca chamam `trocarCursoLivre`, que só invalida depois de validar o destino
(`shim-boot.mjs:3171-3173`); validação que falha deixa matéria, sessão e connect em voo
intactos (provado nos dois testes de connect em voo).

## 2. Prova vermelho/verde

Testes novos: `tests/casca-livre-promovida-estudo.test.mjs` (17). No código de `6a68bdbe`
(shim-boot/estudo-shim da base; o módulo novo é parte da correção), os 12 testes de
comportamento falham e os 5 de unidade do módulo novo passam (o módulo não existe na
base — a falha deles ali é de importação):

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs   # base 6a68bdbe
✖ abrir conversa Livre promovida leva à matéria de destino
✖ conversa Livre promovida para matéria inexistente dá err.session.promotedMissing e não muda nada
✖ tutor ocupado recusa abrir resultado de estudo (err.idle.openStudy) sem mudar nada; o fim do turno libera
✖ tutor ocupado recusa abrir conversa Livre promovida (err.idle.switchSession) sem mudar nada; o fim do turno libera
✖ resultado de outra matéria troca de matéria antes de abrir
✖ resultado de matéria removida da config falha com err.studyhost.courseUnset sem mudar nada
✖ review com PDF fora da biblioteca marca destination.unavailable sem erro e sem trocar a matéria
✖ sidechat de outra matéria troca de matéria, abre a conversa principal e devolve o sidechat
✖ sidechat com conversa principal não autorizada falha com err.studyhost.sessionGone sem mudar nada
✖ sidechat com descritor ilegível falha com err.studyhost.sideUnreadable sem mudar nada
✖ connect em voo não é cancelado quando a validação do resultado falha
✖ connect em voo é cancelado no sucesso da troca de matéria
✔ pdf fora da biblioteca autorizada falha com err.studyhost.pdfUnauthorized antes de trocar de matéria
✔ material de matéria inexistente falha com err.studyhost.courseUnset sem trocar nada
✔ sessão Livre ausente falha com err.studyhost.freeGone e PDF fora da Livre com err.studyhost.freePdfGone
✔ conversa não autorizada na matéria falha com err.studyhost.sessionGone sem trocar nada
✔ lerAlvoLateral fiel: descritor ausente ou torto vira err.studyhost.sideUnreadable
ℹ tests 17
ℹ pass 5
ℹ fail 12
```

Depois da correção (`99b494b9`):

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs
ℹ tests 17
ℹ pass 17
ℹ fail 0
```

## 3. Adaptações do porte (sem tocar no proibido)

- **Escopo Livre das anotações:** a fiel usa a chave `free:<idDaSessão>`
  (`annotations.cjs:69-73`); o porte usa a matéria `mesa-free` como chave única. No
  open, o dono do PDF é achado pelo material da sessão Livre
  (`abrir-promovida-estudo.mjs:133-135`) — sem o id da sessão na chave.
- **Destinos só do porte:** `curso` (nota Markdown do Caderno, TASK-253) mantém a guarda
  da aba oculta e o evento `desk-open-notebook-note`, agora depois das validações/troca
  (`estudo-shim.mjs:1254-1256`); `livro` (bloco do livro sintético) não troca de
  matéria. Nenhum dos dois existe na busca fiel.
- **`assertIdle` do porte** (`shim-boot.mjs:5937-5942`): envio em curso + turno aberto +
  compactação manual do tradutor — o `isTurnActive` fiel (`service.cjs:286`). Sem ponte
  OpenCode de verdade, não há `parkBridge`/`adapter.binding` para conferir.
- **`readSidechatTarget`** lê pelo nome do descritor (`casca_lateral_ler`) em vez de
  caminho absoluto; a validação de campos é a mesma (`:8-18`).
- **`gerar-shim-casca.mjs`:** `abrir-promovida-estudo.mjs` entrou na lista de módulos
  embutidos e no strip de imports do shim (2 linhas). O guarda-sementes pegou um
  template literal aninhado meu em `estudo-shim.mjs` (desligava o mascaramento do
  detector); corrigido por concatenação — `guarda-sementes: ok` (58 entradas).
- A `sidechatRead` do porte confere o escopo com a matéria fixa `curso-b1`
  (`shim-boot.mjs:1302`, pré-existente); o teste do sidechat usa essa matéria.

## 4. Lacunas

1. **Corpus da busca não indexa** conversas (`cv:`), sessões Livre (`fr:`), PDFs
   (`pd:`) nem material de pasta com caminho (`mt:`) — só nota, caderno, notas do
   curso, livro sintético e, agora, chat lateral. Os ramos fieis desses destinos estão
   portados e provados com destinos injetados (`tests/casca-livre-promovida-estudo.test.mjs:509-574`),
   mas nenhum hit real da busca os produz ainda. Dono: busca/corpus (B.7 nº 5).
2. **Sidechat de matéria ≠ `curso-b1`**: a leitura do lateral no porte recusa pelo
   `escopoConfere` com a matéria fixa (limite pré-existente acima); abrir resolve a
   conversa principal, mas o `sidechatManager.read` devolve `err.sidechat.wrongSession`.
3. **`openSessionWithinNav` do ramo de matéria** (`:82-90`, assertIdle `:86`): o porte
   segue o `openSession` do apoio (sem `assertIdle` próprio); fora do recorte pedido.

## 5. Gates

`npm run check` (sintaxe 557 arquivos + guarda-sementes ok) · `npm test` (1643 testes,
1640 pass, 0 fail, 3 skip pré-existentes) · `npm run verify:fidelidade` (673 arquivos
ok) · `npm run test:tear` (200/200) · `git diff --check` limpo. Sem Rust → sem
`cargo test`. `casca.html` regenerado 2x (sha do bloco
`sha256-+FYlmEM4KWDIFBblGvsQfBdT6MCnsVa9co5FdkRScu0=`).

## 6. Diff do app (sem casca.html e sem testes)

```diff
diff --git a/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs b/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs
new file mode 100644
index 00000000..72ab9005
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs
@@ -0,0 +1,193 @@
+// @ts-check
+/* Navegação que abre conversa Livre já promovida e resultado da busca de
+   estudo, fiéis a `desk/session-library-host.cjs:62-81` (openSessionWithinNav
+   no escopo Livre) e `desk/study-host.cjs:30-88` (study-search-open). Toda
+   validação vem antes de trocar matéria ou sessão; a vaga do connect
+   (`invalidarConnectTutor`) e o `escopoLegadoVar` são zerados no ponto em que
+   a fiel chama `stopBridge` — depois das validações, nunca antes. */
+
+/** Textos do catálogo fiel (`desk/src/locales/pt-BR.json` e `en.json`). */
+const TEXTOS = {
+  'pt-BR': {
+    'err.session.promotedMissing': 'Esta sessão já foi promovida para uma matéria que não está configurada.',
+    'err.idle.switchSession': 'Pare a resposta antes de trocar de sessão.',
+    'err.idle.openStudy': 'Pare a resposta antes de abrir outro estudo.',
+    'err.studyhost.courseUnset': 'A matéria deste estudo não está configurada.',
+    'err.studyhost.freeGone': 'Esta sessão Livre não está mais disponível.',
+    'err.studyhost.freePdfGone': 'O PDF saiu da biblioteca do Livre.',
+    'err.studyhost.pdfUnauthorized': 'O PDF saiu da biblioteca autorizada.',
+    'err.studyhost.sessionGone': 'A sessão não está disponível nesta matéria.',
+    'err.studyhost.sideUnreadable': 'Este chat lateral está ilegível; o arquivo foi preservado.',
+  },
+  en: {
+    'err.session.promotedMissing': 'This session was already promoted to a course that is not set up.',
+    'err.idle.switchSession': 'Stop the reply before switching session.',
+    'err.idle.openStudy': 'Stop the reply before opening another Study.',
+    'err.studyhost.courseUnset': 'This study’s course is not configured.',
+    'err.studyhost.freeGone': 'This Explore session is no longer available.',
+    'err.studyhost.freePdfGone': 'The PDF left the Explore library.',
+    'err.studyhost.pdfUnauthorized': 'The PDF left the authorized library.',
+    'err.studyhost.sessionGone': 'The session is not available in this course.',
+    'err.studyhost.sideUnreadable': 'This side chat is unreadable; the file was preserved.',
+  },
+};
+
+/**
+ * Texto do catálogo de abertura no idioma da UI.
+ * @param {unknown} idioma `'en'` ou `'pt-BR'`
+ * @param {string} chave
+ * @returns {string}
+ */
+export function textoAberturaEstudo(idioma, chave) {
+  const tabela = idioma === 'en' ? TEXTOS.en : TEXTOS['pt-BR'];
+  return tabela[chave] || TEXTOS['pt-BR'][chave] || chave;
+}
+
+/**
+ * O `readSidechatTarget` fiel (`study-host.cjs:8-18`): lê o descritor do chat
+ * lateral pelo nome e devolve `{id, courseId, mainSession}`; qualquer falha
+ * ou campo ausente vira `err.studyhost.sideUnreadable`.
+ * @param {(nome: string) => Promise<unknown>} lerTexto leitura do descritor pelo nome (`sc-<uuid>.json`)
+ * @param {() => string} idioma
+ * @returns {(sessionPath: unknown) => Promise<{id: string, courseId: string, mainSession: string}>}
+ */
+export function criarLeitorAlvoLateral(lerTexto, idioma) {
+  return async function lerAlvoLateral(sessionPath) {
+    try {
+      const nome = String(sessionPath || '').replace(/\\/g, '/').split('/').pop() || '';
+      const texto = nome ? await lerTexto(nome) : null;
+      if (typeof texto !== 'string' || !texto) throw new Error('sem descritor');
+      const record = JSON.parse(texto);
+      if (record && typeof record === 'object'
+        && 'id' in record && typeof record.id === 'string' && record.id
+        && 'courseId' in record && typeof record.courseId === 'string'
+        && 'mainSession' in record && typeof record.mainSession === 'string' && record.mainSession) {
+        return {id: record.id, courseId: record.courseId, mainSession: record.mainSession};
+      }
+    } catch { /* o descritor pode ter mudado desde a busca */ }
+    throw new Error(textoAberturaEstudo(typeof idioma === 'function' ? idioma() : 'pt-BR', 'err.studyhost.sideUnreadable'));
+  };
+}
+
+/**
+ * Abre uma conversa Livre promovida: acha a matéria de destino (ausente é
+ * `err.session.promotedMissing`), confere o repouso do tutor
+ * (`err.idle.switchSession`) e só então troca de matéria pelo caminho do
+ * `switch-course` (persist, zera a vaga do connect e o escopo legado,
+ * applyCourse, persist, initialData). Fiel `session-library-host.cjs:69-75`.
+ * @param {{cursos: () => Promise<Array<{id: string}>>, afirmarRepouso: (texto: string) => Promise<void>,
+ *   trocarCurso: (id: string) => Promise<any>, idioma?: () => string}} deps
+ * @returns {(registro: Record<string, any>) => Promise<any>}
+ */
+export function criarAberturaPromovida(deps) {
+  const idioma = () => (typeof deps.idioma === 'function' ? deps.idioma() : 'pt-BR');
+  return async function abrirPromovida(registro) {
+    const cursoId = String(registro?.promotion?.courseId || '');
+    const promovida = (await deps.cursos()).find((curso) => curso?.id === cursoId);
+    if (!promovida) throw new Error(textoAberturaEstudo(idioma(), 'err.session.promotedMissing'));
+    await deps.afirmarRepouso(textoAberturaEstudo(idioma(), 'err.idle.switchSession'));
+    return deps.trocarCurso(promovida.id);
+  };
+}
+
+/**
+ * O handler `study-search-open` fiel (`study-host.cjs:30-88`): resolve o
+ * destino (o chamador já resolveu), valida TUDO antes de mexer na matéria,
+ * troca de matéria pelo caminho do `switch-course` (persist, zera a vaga do
+ * connect e o escopo legado, applyCourse), abre a conversa (Livre ou da
+ * matéria) e devolve `{destination, data, sidechat?}`.
+ * @param {Record<string, any>} deps fiação do shim (ver `obterEstudoB7` no shim-boot)
+ * @returns {(destination: Record<string, any>) => Promise<{destination: Record<string, any>, data: any, sidechat?: any}>}
+ */
+export function criarAberturaResultadoBusca(deps) {
+  const idioma = () => (typeof deps.idioma === 'function' ? deps.idioma() : 'pt-BR');
+  const t = (/** @type {string} */ chave) => textoAberturaEstudo(idioma(), chave);
+  return async function abrirResultado(destination) {
+    const idLivre = deps.idLivre;
+    let targetId = typeof destination.courseId === 'string' ? destination.courseId : '';
+    /** @type {Record<string, any> | null} */
+    let freeRecord = null;
+    /** @type {{id: string, courseId: string, mainSession: string} | null} */
+    let sideRecord = null;
+    if (destination.kind === 'free') {
+      freeRecord = deps.buscarRegistroLivre(destination.sessionId) || null;
+      if (!freeRecord) throw new Error(t('err.studyhost.freeGone'));
+    }
+    if (typeof destination.scope === 'string' && destination.scope.startsWith('free:')) {
+      freeRecord = deps.buscarRegistroLivre(destination.scope.slice(5)) || null;
+      if (!freeRecord) throw new Error(t('err.studyhost.freeGone'));
+    }
+    if (destination.scope === idLivre && destination.path && ['pdf', 'material'].includes(destination.kind)) {
+      freeRecord = deps.registrosLivres().find((/** @type {any} */ record) => (record.materials || []).some((/** @type {any} */ material) => material.path === destination.path)) || null;
+      if (!freeRecord) throw new Error(t('err.studyhost.freePdfGone'));
+    }
+    if (destination.kind === 'conversation') {
+      freeRecord = deps.registroLivrePorToken(destination.sessionPath) || null;
+      const known = (await deps.conversasAutorizadas()).find((/** @type {any} */ row) => row.session === destination.sessionPath);
+      if (known) targetId = known.courseId;
+    }
+    if (destination.kind === 'note' && !targetId && !freeRecord) targetId = typeof destination.scope === 'string' ? destination.scope : '';
+    /* Escopo Livre do porte: as anotações da aba Livre moram na chave
+       `mesa-free` (o `free:<sessão>` fiel não existe aqui); a sessão dona do
+       PDF é a que tem o material na biblioteca. */
+    if (destination.kind === 'note' && destination.scope === idLivre && destination.path && !freeRecord) {
+      freeRecord = deps.registrosLivres().find((/** @type {any} */ record) => (record.materials || []).some((/** @type {any} */ material) => material.path === destination.path)) || null;
+    }
+    if (destination.kind === 'sidechat') {
+      sideRecord = await deps.lerAlvoLateral(destination.sessionPath);
+      targetId = sideRecord.courseId;
+      freeRecord = deps.registroLivrePorToken(sideRecord.mainSession) || null;
+    }
+    if (freeRecord) targetId = idLivre;
+    if (destination.scope === idLivre) targetId = idLivre;
+    const cursos = await deps.cursos();
+    if (targetId && targetId !== idLivre && !cursos.some((/** @type {any} */ curso) => curso?.id === targetId)) {
+      throw new Error(t('err.studyhost.courseUnset'));
+    }
+    /* Todas as validações acontecem antes de mudar a matéria do host. Uma
+       referência que sumiu não deve deixar renderer e host em matérias
+       distintas (`study-host.cjs:63-64`). */
+    const targetCourse = cursos.find((/** @type {any} */ curso) => curso?.id === targetId);
+    const cursoAtualId = deps.cursoAtualId();
+    const targetSaved = targetId === cursoAtualId ? {pdfs: deps.pdfsAtuais()} : deps.estadoCursoSalvo(targetId);
+    /** @type {Set<string>} */
+    const targetPaths = new Set();
+    if (targetId === idLivre) {
+      for (const item of freeRecord?.materials || []) if (item?.path) targetPaths.add(item.path);
+    } else {
+      const biblioteca = targetCourse?.path ? await deps.bibliotecaDoCurso(targetCourse.path) : null;
+      for (const item of biblioteca?.library || []) if (item?.path) targetPaths.add(item.path);
+      for (const item of Array.isArray(targetSaved?.pdfs) ? targetSaved.pdfs : []) {
+        if (item?.path && await deps.arquivoExiste(item.path)) targetPaths.add(item.path);
+      }
+    }
+    if (['pdf', 'material'].includes(destination.kind)
+      && (!destination.path || !targetPaths.has(destination.path) || !(await deps.arquivoExiste(destination.path)))) {
+      throw new Error(t('err.studyhost.pdfUnauthorized'));
+    }
+    if (destination.kind === 'note' || destination.kind === 'review') {
+      if (destination.path && (!targetPaths.has(destination.path) || !(await deps.arquivoExiste(destination.path)))) destination.unavailable = true;
+    }
+    if (!freeRecord && (destination.kind === 'conversation' || sideRecord)) {
+      const file = sideRecord?.mainSession || destination.sessionPath;
+      const autorizadas = await deps.conversasAutorizadas();
+      if (!autorizadas.some((/** @type {any} */ row) => row.courseId === targetId && row.session === file)) {
+        throw new Error(t('err.studyhost.sessionGone'));
+      }
+    }
+    /* Só agora a matéria muda: `persist(); stopBridge(...); applyCourse(targetId)`
+       (`study-host.cjs:79`), que no porte é o caminho do `switch-course`. */
+    if (targetId && targetId !== cursoAtualId) await deps.trocarCurso(targetId);
+    if (freeRecord) {
+      const token = freeRecord.nativePath || `free-session:${freeRecord.id}`;
+      await deps.abrirSessao(token);
+    } else if (destination.kind === 'conversation' || sideRecord) {
+      const file = sideRecord?.mainSession || destination.sessionPath;
+      const sessoes = await deps.sessoesDoCurso(targetId);
+      if (!sessoes.some((/** @type {any} */ sessao) => sessao?.path === file)) throw new Error(t('err.studyhost.sessionGone'));
+      await deps.abrirSessao(file);
+    }
+    const data = await deps.dadosIniciais();
+    return {destination, data, ...(sideRecord ? {sidechat: await deps.lerLateral({id: sideRecord.id})} : {})};
+  };
+}
diff --git a/summa-nativo/tauri/casca-real/estudo-shim.mjs b/summa-nativo/tauri/casca-real/estudo-shim.mjs
index c1395757..4d72d7b3 100644
--- a/summa-nativo/tauri/casca-real/estudo-shim.mjs
+++ b/summa-nativo/tauri/casca-real/estudo-shim.mjs
@@ -12,6 +12,7 @@
    passa por `coletarTutor` — o transporte fake da B.3 (DECISÃO B.7 nº 1):
    formato e erros são os do host; o texto é o do fake. */
 import {sanitizeStudyPlan} from './src/study/study-plan.mjs';
+import {criarAberturaResultadoBusca, textoAberturaEstudo} from './abrir-promovida-estudo.mjs';

 /** @type {any} */
 const sha1Hex = (texto) => {
@@ -167,6 +168,18 @@ function criarMetodosEstudo(deps) {
   const searchCore = nucleos.studysearch;
   const noHintsCore = nucleos.rodadasemdicas;
   const undoStore = criarUndoStore(nucleos.undoview);
+  /* Idioma da UI para os textos de catálogo da abertura. */
+  const idiomaUi = () => (typeof deps.idiomaUi === 'function' ? deps.idiomaUi() : 'pt-BR');
+  /* O handler `study-search-open` fiel (`study-host.cjs:30-88`) sobre a
+     fiação do host (`deps.abrirDestino`, montada no shim-boot); sem a fiação
+     (harness de unidade do estudo) vale o caminho mínimo de só devolver os
+     dados da matéria corrente. */
+  const abrirResultadoBusca = deps.abrirDestino && typeof deps.abrirDestino === 'object'
+    ? criarAberturaResultadoBusca({
+      ...deps.abrirDestino,
+      dadosIniciais: async () => (typeof deps.dadosIniciais === 'function' ? await deps.dadosIniciais() : null),
+    })
+    : null;
   /* Escopo capturado na leitura (achado 10/P2): espelha o `noteScope`
      do study-host fiel — salvar/desfazer fora do (curso, sessão) lidos
      recusa em vez de gravar na matéria nova em silêncio. Antes da
@@ -1049,6 +1062,38 @@ function criarMetodosEstudo(deps) {
     return `${inicio > 0 ? '…' : ''}${texto.slice(inicio, alvo).replace(/\s+/g, ' ').trim()}${alvo < texto.length ? '…' : ''}`;
   };

+  /* O envelope de contexto do chat lateral é digest do principal: fica FORA
+     do índice para o mesmo texto não aparecer duas vezes
+     (`stripContextEnvelope` fiel, search-sources.cjs:79-84). */
+  const FIM_CONTEXTO_LATERAL = '\n[Fim do contexto do chat lateral]\n\n';
+  const semEnvelopeLateral = (corpo) => {
+    if (!corpo.startsWith('[Contexto do chat lateral]')) return corpo;
+    const at = corpo.indexOf(FIM_CONTEXTO_LATERAL);
+    return at === -1 ? corpo : corpo.slice(at + FIM_CONTEXTO_LATERAL.length);
+  };
+
+  /* `docsFromMessages` fiel (search-sources.cjs:48-72): só fala user/assistant
+     com parte de texto; o envelope do lateral sai da fala do usuário. */
+  function docsDeMensagens(mensagens) {
+    const docs = [];
+    for (const mensagem of Array.isArray(mensagens) ? mensagens : []) {
+      if (!ehObjetoB7(mensagem)) continue;
+      const role = mensagem.role === 'user' ? 'user' : mensagem.role === 'assistant' ? 'assistant' : '';
+      if (!role) continue;
+      let corpo = '';
+      if (typeof mensagem.content === 'string') corpo = mensagem.content;
+      else if (Array.isArray(mensagem.content)) {
+        for (const parte of mensagem.content) {
+          if (ehObjetoB7(parte) && parte.type === 'text' && typeof parte.text === 'string') corpo += (corpo ? '\n' : '') + parte.text;
+        }
+      }
+      if (!corpo.trim()) continue;
+      if (role === 'user') corpo = semEnvelopeLateral(corpo);
+      docs.push({i: docs.length, role, text: corpo.slice(0, 4000), when: Number(mensagem.timestamp) || 0});
+    }
+    return docs;
+  }
+
   async function corpusBusca() {
     const curso = deps.cursoAtual?.() || {};
     const docs = [];
@@ -1082,9 +1127,41 @@ function criarMetodosEstudo(deps) {
         prefixo: 'nt', source: 'nota', kind: 'note', courseId: curso.id || '', courseName: curso.name || '',
         title: item.quote || item.note, text: `${item.quote}\n${item.note}`, page: item.ref.page,
         when: item.updatedAt || item.createdAt || 0, fileName: item.ref.name, openable: true,
-        ref: {name: item.ref.name, page: item.ref.page, path: item.ref.path, quote: item.quote, note: item.note, noteKind: item.kind, id: item.id},
+        ref: {name: item.ref.name, page: item.ref.page, path: item.ref.path, quote: item.quote, note: item.note, noteKind: item.kind, id: item.id, scope: key},
       });
     }
+    /* Chats laterais (`sidechatCandidates` fiel, search-sources.cjs:239-259):
+       o texto vem do descritor nativo da conversa do lateral — `messages` do
+       descritor lateral é eco parcial e não serve de fonte (#136). */
+    if (typeof deps.lerLaterais === 'function') {
+      const dirCasca = typeof deps.dirCasca === 'function' ? String(deps.dirCasca() || '').replace(/\/+$/, '') : '';
+      const prefixoLateral = dirCasca ? dirCasca + '/' : '';
+      for (const lateral of await deps.lerLaterais()) {
+        if (!lateral || typeof lateral.id !== 'string' || !lateral.id) continue;
+        let mensagens = [];
+        if (typeof lateral.nativePath === 'string' && lateral.nativePath) {
+          const nome = lateral.nativePath.replace(/\\/g, '/').split('/').pop() || '';
+          try {
+            const texto = nome ? await invoke('casca_conversa_ler', {nome}) : null;
+            const nativo = typeof texto === 'string' ? JSON.parse(texto) : null;
+            mensagens = Array.isArray(nativo?.messages) ? nativo.messages : [];
+          } catch { mensagens = []; }
+        } else if (lateral.engine === 'pi') {
+          mensagens = Array.isArray(lateral.messages) ? lateral.messages : [];
+        }
+        for (const doc of docsDeMensagens(mensagens)) {
+          docs.push({
+            prefixo: 'sc', source: 'lateral', kind: 'sidechat', courseId: lateral.courseId || '', courseName: '',
+            title: '', text: doc.text, page: 0, when: doc.when, fileName: '', openable: true, role: doc.role,
+            ref: {
+              sidechat: true, id: lateral.id, messageIndex: doc.i, title: '',
+              sessionPath: prefixoLateral + 'sidechats/' + lateral.id + '.json',
+              courseId: lateral.courseId || '',
+            },
+          });
+        }
+      }
+    }
     /* Itens do Caderno de revisão. */
     for (const item of await lerItensReview(curso.id)) {
       docs.push({
@@ -1134,10 +1211,10 @@ function criarMetodosEstudo(deps) {
       const rank = searchCore.best(atTitulo >= 0, atTexto === 0, wordHit);
       hits.push({
         id: `${doc.prefixo}:${sha1Hex(`${doc.ref?.id || doc.title}\u0000${doc.page}\u0000${doc.text.slice(0, 120)}`).slice(0, 32)}`,
-        source: doc.source, sourceLabel: doc.source === 'nota' ? 'Anotação' : doc.source === 'caderno' ? 'Caderno de revisão' : 'Material',
+        source: doc.source, sourceLabel: doc.source === 'nota' ? 'Anotação' : doc.source === 'caderno' ? 'Caderno de revisão' : doc.source === 'lateral' ? 'Chat lateral' : 'Material',
         kind: doc.kind, title: doc.title, topic: '', favorite: false, chatId: '',
         openable: doc.openable, courseId: doc.courseId, courseName: doc.courseName,
-        role: '', page: doc.page || 0, fileName: doc.fileName || '', path: '',
+        role: doc.role || '', page: doc.page || 0, fileName: doc.fileName || '', path: '',
         when: doc.when || 0, snippet: snippetDe(atTexto >= 0 ? doc.text : doc.title, at, at + query.length),
         rank: {RankTitle: 'titulo', RankStart: 'inicio', RankWord: 'palavra', RankAny: 'qualquer'}[rank?.$] || 'qualquer', count,
         _peso: Number(searchCore.rankWeight(rank)),
@@ -1159,19 +1236,31 @@ function criarMetodosEstudo(deps) {
   async function studySearchCatalog() {
     const curso = deps.cursoAtual?.() || {};
     return {
-      sources: FONTES_BUSCA.map((key) => ({key, label: key === 'nota' ? 'Anotação' : key === 'caderno' ? 'Caderno de revisão' : key === 'material' ? 'Material' : key === 'pdf' ? 'PDF' : key})),
+      sources: FONTES_BUSCA.map((key) => ({key, label: key === 'nota' ? 'Anotação' : key === 'caderno' ? 'Caderno de revisão' : key === 'material' ? 'Material' : key === 'pdf' ? 'PDF' : key === 'lateral' ? 'Chat lateral' : key})),
       courses: curso.id ? [{id: curso.id, name: curso.name || ''}] : [],
     };
   }

   async function studySearchOpen(id) {
-    /* O preload da 1.5.3 expõe `studySearchOpen({id, destino?})`: resolve o
-       destino e devolve os dados da conversa de destino (conversa/caderno).
-       O `withHostNav` fiel (`study-host.cjs:30`) envolve o handler inteiro. */
+    /* Fiel `study-search-open` (`study-host.cjs:30-88`): `withHostNav` envolve
+       o handler inteiro; resolve, confere o repouso do tutor e valida o
+       destino inteiro antes de trocar matéria/sessão. O preload aceita
+       `{id, destino?}` (o `destino` é o formato antigo do renderer). */
     return comNavegacao(async () => {
       const destino = id?.destino || id;
       const resolvido = await studySearchResolve({id: destino?.id || String(id?.id || '')});
       if (resolvido.ok === false) throw new Error(resolvido.error);
+      if (abrirResultadoBusca) {
+        if (resolvido.kind === 'curso' && typeof deps.cadernoOculto === 'function' && deps.cadernoOculto()) {
+          throw new Error(MSG.searchNotebookHidden[idiomaUi() === 'en' ? 'en' : 'pt-BR']);
+        }
+        if (typeof deps.afirmarRepouso === 'function') await deps.afirmarRepouso(textoAberturaEstudo(idiomaUi(), 'err.idle.openStudy'));
+        const aberto = await abrirResultadoBusca(resolvido);
+        if (resolvido.kind === 'curso') deps.abrirNotaDoCaderno?.(resolvido);
+        return aberto;
+      }
+      /* Harness de unidade sem a fiação do host: devolve os dados da matéria
+         corrente e abre a nota do Caderno, como o porte fazia. */
       const dados = await deps.dadosIniciais?.(resolvido);
       if (resolvido.kind === 'curso') {
         if (dados?.config?.desk?.notebookTab === false) {
@@ -1188,13 +1277,16 @@ function criarMetodosEstudo(deps) {
     const id = typeof payload.id === 'string' ? payload.id : '';
     if (refsBusca.has(id)) {
       const ref = refsBusca.get(id);
+      if (ref.sidechat === true) {
+        return {ok: true, kind: 'sidechat', sessionPath: ref.sessionPath, courseId: ref.courseId, messageIndex: ref.messageIndex, title: ref.title || ''};
+      }
       if (ref.rel) {
         const lida = await courseNotesRead(ref).catch(() => null);
         if (!lida) return {ok: false, error: MSG.searchNoteMissing};
         return {ok: true, kind: 'curso', courseId: ref.courseId, rel: lida.rel, title: lida.title, page: 0, name: lida.title};
       }
       if (ref.id && ref.quote !== undefined && ref.question === undefined) {
-        return {ok: true, kind: 'note', id: ref.id, page: ref.page, name: ref.name, path: ref.path, quote: ref.quote, note: ref.note, noteKind: ref.noteKind};
+        return {ok: true, kind: 'note', id: ref.id, scope: ref.scope, page: ref.page, name: ref.name, path: ref.path, quote: ref.quote, note: ref.note, noteKind: ref.noteKind};
       }
       if (ref.question !== undefined) {
         return {ok: true, kind: 'review', courseId: ref.courseId, page: ref.page, name: ref.name, path: ref.path, question: ref.question};
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index a1b0cf0c..64da0003 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -102,6 +102,10 @@ import {criarComponentesAtualizador} from './atualizador-componentes-shim.mjs';
 /* B.11 N36: o Alt que alterna a barra do menu fora do macOS (o shim só
    escuta o keydown; quem decide/aplica é o Rust, casca_menu_alternar). */
 import {instalarMenuAlt} from './menu-alt-shim.mjs';
+/* Abertura fiel de conversa Livre promovida (`session-library-host.cjs:62-81`)
+   e de resultado da busca de estudo (`study-host.cjs:30-88`). */
+import {criarAberturaPromovida, criarLeitorAlvoLateral, textoAberturaEstudo} from './abrir-promovida-estudo.mjs';
+import {lerLojaLateral} from './loja-lateral.mjs';

 const parametros = new URLSearchParams(location.search);
 /* R5 (idioma virgem): sem idioma salvo, a fiel resolve do locale do sistema
@@ -3553,6 +3557,42 @@ function obterEstudoB7() {
       }
       return dataUrl;
     },
+    /* Livre-promovida-estudo: o handler `study-search-open` fiel
+       (`study-host.cjs:30-88`) sobre a fiação do host. As funções trocam de
+       matéria/abrem sessão pelas versões internas da navegação
+       (`abrirCursoDentroDeNavegacao`/`abrirSessaoDentroDeNavegacao`, sem
+       reentrar na guarda `comNavegacao`). */
+    idiomaUi: idiomaUiNavegacao,
+    cadernoOculto: () => metodosConfig.configGuardadaAtual()?.desk?.notebookTab === false,
+    afirmarRepouso: afirmarRepousoTutor,
+    dirCasca: () => configCasca?.dir || '',
+    /* Chats laterais da loja fiel (`sidechats/sc-*.json`) para o corpus da
+       busca (o `sidechatCandidates` fiel, `search-sources.cjs:239-259`). */
+    lerLaterais: async () => {
+      const loja = await lerLojaLateral(invoke, {dirCasca: configCasca?.dir || ''});
+      return Object.values(loja.descriptors);
+    },
+    abrirDestino: {
+      idLivre: ID_LIVRE,
+      idioma: idiomaUiNavegacao,
+      cursos: cursosConhecidosNavegacao,
+      cursoAtualId: () => String(cursoAtualB7().id || ''),
+      estadoCursoSalvo: (/** @type {string} */ id) => estadoEmMemoria.courseStates?.[id],
+      pdfsAtuais: () => estadoEmMemoria.pdfs,
+      bibliotecaDoCurso: (/** @type {string} */ pasta) => metodosConfig.bibliotecaCursoConfig(pasta),
+      arquivoExiste: async (/** @type {string} */ caminho) => (await statExecutor12(caminho)) !== null,
+      registroLivrePorToken: (/** @type {unknown} */ token) => livreSessoes.registrarPorToken(token),
+      buscarRegistroLivre: (/** @type {unknown} */ id) => livreSessoes.buscar(id),
+      registrosLivres: () => livreSessoes.listar(),
+      conversasAutorizadas: () => autorizadasBiblioteca(),
+      sessoesDoCurso: (/** @type {string} */ id) => sessoes.listaDoCurso(id),
+      trocarCurso: (/** @type {string} */ id) => (abrirCursoDentroDeNavegacao || deskReal.switchCourse)(id),
+      abrirSessao: (/** @type {string} */ arquivo) => (abrirSessaoDentroDeNavegacao || deskReal.openSession)(arquivo),
+      /* O `readSidechatTarget` fiel (`study-host.cjs:8-18`). */
+      lerAlvoLateral: criarLeitorAlvoLateral((/** @type {string} */ nome) => invoke('casca_lateral_ler', {nome}), idiomaUiNavegacao),
+      /* O `sidechatManager.read` fiel (`study-host.cjs:87`). */
+      lerLateral: (/** @type {any} */ carga) => lateral.metodos.sidechatRead(carga),
+    },
   });
   estudoB7.registrar(registrarReal, registrarChamada, stubNomeado);
   return estudoB7;
@@ -5884,6 +5924,40 @@ for (const nomeSessao of ['newSession', 'openSession']) {
    embrulhos acima. O `newSession` do apoio fica guardado para alocar o
    caminho nativo das conversas livres na loja do tutor fake. */
 novoCaminhoTutorApoio = deskReal.newSession;
+
+/** Idioma da UI para os textos do catálogo fiel. @returns {string} */
+function idiomaUiNavegacao() {
+  return String(estadoEmMemoria.uiLanguage || estadoEmMemoria.language || idioma) === 'en' ? 'en' : 'pt-BR';
+}
+
+/* O `assertIdle` fiel (`tutor-bridge-host.cjs:95-99`): turno aberto no tutor
+   principal recusa a navegação com o texto do catálogo. A vaga do connect e
+   o escopo legado só são zerados depois, no ponto em que a fiel chama
+   `stopBridge`. */
+async function afirmarRepousoTutor(/** @type {string} */ texto) {
+  const ocupado = estadoEnviosTutor.emCurso > 0
+    || tradutorTutor.ocupado()
+    || (typeof tradutorTutor.compactando === 'function' && tradutorTutor.compactando() === true);
+  if (ocupado) throw Error(texto);
+}
+
+/* O `live.courses` fiel para a checagem de matéria configurada: as matérias
+   da config mais a sintética que o `switch-course` do porte aceita. */
+async function cursosConhecidosNavegacao() {
+  const dados = await metodosConfig.construirDadosIniciais().catch(() => null);
+  const cursos = (Array.isArray(dados?.courses) ? dados.courses : []).filter((/** @type {any} */ curso) => curso?.id && curso.kind !== 'free');
+  if (!cursos.some((/** @type {any} */ curso) => curso.id === 'curso-b1')) cursos.push({id: 'curso-b1', name: 'Estudo (B.1)', path: ''});
+  return cursos.map((/** @type {any} */ curso) => ({id: String(curso.id), name: String(curso.name || curso.id), path: String(curso.path || '')}));
+}
+
+/* Fiel `session-library-host.cjs:69-75`: abrir conversa Livre promovida leva à
+   matéria de destino (validações antes de qualquer troca). */
+const abrirPromovidaLivre = criarAberturaPromovida({
+  cursos: cursosConhecidosNavegacao,
+  afirmarRepouso: afirmarRepousoTutor,
+  trocarCurso: (/** @type {string} */ id) => trocarCursoLivre(id),
+  idioma: idiomaUiNavegacao,
+});
 {
   const newSessionAntes19 = deskReal.newSession;
   const openSessionAntes19 = deskReal.openSession;
@@ -5920,15 +5994,21 @@ novoCaminhoTutorApoio = deskReal.newSession;
     const registroToken = livreSessoes.registrarPorToken(arquivo);
     if (!registroToken) throw new Error('Conversa não encontrada.');
     if (registroToken.promotion?.status === 'promoted') {
-      throw new Error('Esta sessão livre virou uma matéria que não está neste porte.');
+      /* Fiel `session-library-host.cjs:67-75`: conversa promovida não continua
+         em dois escopos — abrir leva à matéria de destino; a matéria ausente é
+         `err.session.promotedMissing` antes de qualquer troca. */
+      return abrirPromovidaLivre(registroToken);
     }
     const atual19 = livreSessoes.ativo();
     /* Com escopo legado aberto sobre a Livre, o atalho não pode devolver a
        carga sem limpar o escopo: a legada ocupa o histórico vivo, como na
-       fiel (`session-library-host.cjs:77`), e reabrir a Livre segue o caminho
+       fiel (`session-library-host.cjs:76`), e reabrir a Livre segue o caminho
        completo (persist, stopBridge, hydrateFreeRecord). */
     if (!escopoLegadoVar && atual19 && registroToken.id === atual19.id && registroToken.nativePath) return dadosMesaCorrente();
-    /* Fiel `open-session` Livre (`session-library-host.cjs:64-80`): registro
+    /* Fiel `session-library-host.cjs:77`: `assertIdle(err.idle.switchSession)`
+       depois do atalho e antes de trocar a sessão Livre. */
+    await afirmarRepousoTutor(textoAberturaEstudo(idiomaUiNavegacao(), 'err.idle.switchSession'));
+    /* Fiel `open-session` Livre (`session-library-host.cjs:78-80`): registro
        existe e não está promovido (validações acima); zera a vaga antes de
        trocar a sessão Livre. */
     invalidarConnectTutor?.();
diff --git a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
index a7b2e606..37dd9ab5 100644
--- a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
+++ b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
@@ -60,6 +60,7 @@ const MODULOS_EMBUTIDOS = [
   'peca-lib-gerada.mjs',
   'line-height-normal-gerado.mjs',
   'livros-shim.mjs',
+  'abrir-promovida-estudo.mjs',
   'estudo-shim.mjs',
   'cartao-atividades-shim.mjs',
   'peca-shim.mjs',
@@ -187,7 +188,7 @@ const prefixos = [

 const corpo = lerNormalizado(fonte)
   .replace(/^\/\/ @ts-check\n/, '')
-  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|turno-principal)\.mjs';\n/gm, '')
+  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
   .replace(/^import \{[^}]*\} from '\.\/src\/(opencode-providers-state|study\/study-plan|study\/quadro\/quadro-state|materials\/model)\.mjs';\n/gm, '')
   .replace(
     "import {invoke} from '@tauri-apps/api/core';",
```

## 7. Correção 1 — o curso do chat lateral (e da passividade)

Sha do código: `4eba52ee8ea76eec1e86f73a842c212c058e9fa2` (sobre `4833aca2`). Run do CI
do código: `50245849514`.

### 7.1 Tabela fiel × porte (Correção 1)

| comportamento | fiel 1.5.3 | porte |
| --- | --- | --- |
| matéria corrente do lateral (`current().courseId`) = `live.courseId`, na Livre inclusive | `sidechat-host.cjs:89` | `shim-boot.mjs:1305-1308` (`sessaoPrincipal` → `cursoAtualB7().id`) |
| conferências de escopo do lateral usam esse `courseId` | `sidechat-manager.cjs:148,223,236,476` | `sidechat-shim.mjs:101-103` (`escopoConfere`, intocado) |
| descritor novo grava `courseId: ctx.courseId`; conversa nativa nasce com ele | `sidechat-manager.cjs:440,451` | `sidechat-shim.mjs:1383,1397` (via `sessaoPrincipal`, intocado) |
| `courseName` do snapshot: vazio na Livre; fora dela o nome da matéria (ou o id) | `sidechat-host.cjs:56` | `shim-boot.mjs:1315-1320` (`nomeCurso`) |
| `current().courseName`: vazio na Livre; nome da matéria | `sidechat-host.cjs:89` | não usado pelo manager do porte (só `ctx.session/courseId/engine/model/effort`): nada a portar |
| passividade: matéria corrente viva; na Livre não há fato | `passivity-host.cjs:20-21,33-40` | `shim-boot.mjs:1213-1215` (`cursoId` vazio na Livre) |
| ramo legado do lateral | — | `shim-boot.mjs:1306` (inalterado) |

- **Fonte escolhida: `cursoAtualB7()`** — é a resolução viva de matéria do shim
  (estado + config; devolve `ID_LIVRE` na Livre ou sem matérias), a mesma que
  `cursoDoPrompt` (`shim-boot.mjs:5682`), `abrirNotaDoCaderno` (`:3554`) e o estudo
  (`abrirDestino.cursoAtualId`, `:3591`) já usam. `estadoEmMemoria.courseId` sozinho não
  cobre a Livre por `configSemMaterias()` nem a config; `sessoes.cursoAtualId()` não
  conhece a Livre.
- **Item 3 (`shim-boot.mjs:1213`, passividade): é o MESMO defeito** — a fiel usa
  `live.courseId` e devolve `null` na Livre (`passivity-host.cjs:20-21`), e
  `dismissPassivity` compara `payload.courseId` com `live.courseId` (`:33-40`).
  Corrigido no mesmo ponto: `cursoAtualB7().id`, e vazio na Livre para o
  `!estado.cursoId` de `passividade-shim.mjs:111` reproduzir o `null` fiel. Teste novo
  junto (dispensa em matéria real ≠ `curso-b1`).
- **Item 4 (id da Livre): a fiel grava `courseId: 'mesa-free'`** no descritor lateral
  da Livre — `FREE_ID = free.freeCourseId() = core.freeCourseId() = "mesa-free"`
  (`desk/main.cjs:70`, `desk/free-workspaces.cjs:97`,
  `desk/src/generated/freeworkspaces.core.js:62-64`, `core/freeworkspaces.bend:45-46`,
  `desk/src/study/free-names.mjs:20`). O literal `'free'` da 1.5.3 é o `scope` de
  candidato/`destination.scope` da busca, não o `courseId`. O porte usa o mesmo
  `'mesa-free'` (`casca-real/livre-shim.mjs:19`), então lê esses descritores sem
  conversão (mesma chave em `escopoConfere`; na Livre `ctx.path` é o `nativePath` da
  sessão, que o `aoEntrarSessao` já põe em `sessaoAtualVar.path`). Sem lacuna aqui.
- **Item 5:** nenhuma tolerância para descritores antigos com `curso-b1`, nenhuma
  migração, `escopoConfere` intocado.

### 7.2 Vermelho/verde (Correção 1)

Em `4833aca2` (só o `shim-boot.mjs` da base; testes novos), 6 testes falham (os 5
pedidos + o da passividade); depois, 22/22 verdes:

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs   # base 4833aca2
✖ sidechat de outra matéria (real, ≠ curso-b1) troca de matéria, abre a conversa principal e devolve o sidechat (263.901208ms)
✖ lateral aberto em matéria real grava o courseId dessa matéria no descritor (13.605083ms)
✖ descritor da 1.5.3 com matéria real e mesma conversa é lido sem erro (11.184333ms)
✖ descritor de OUTRA matéria continua recusado com err.sidechat.wrongSession (9.39625ms)
✖ lateral na Livre: courseName vazio e o courseId da Livre no descritor (8.872458ms)
✖ passividade usa a matéria corrente viva: dispensa vale na matéria real e recusa em outra (8.045291ms)
ℹ tests 22
ℹ pass 16
ℹ fail 6
✖ failing tests:
✖ sidechat de outra matéria (real, ≠ curso-b1) troca de matéria, abre a conversa principal e devolve o sidechat (263.901208ms)
✖ lateral aberto em matéria real grava o courseId dessa matéria no descritor (13.605083ms)
✖ descritor da 1.5.3 com matéria real e mesma conversa é lido sem erro (11.184333ms)
✖ descritor de OUTRA matéria continua recusado com err.sidechat.wrongSession (9.39625ms)
✖ lateral na Livre: courseName vazio e o courseId da Livre no descritor (8.872458ms)
✖ passividade usa a matéria corrente viva: dispensa vale na matéria real e recusa em outra (8.045291ms)
```

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs   # 4eba52ee
ℹ tests 22
ℹ pass 22
ℹ fail 0
```

### 7.3 Gates (Correção 1)

`npm run check` (sintaxe 557 arquivos + guarda-sementes ok, 58 entradas) ·
`npm test` (1648 testes, 1645 pass, 0 fail, 3 skip pré-existentes) ·
`npm run verify:fidelidade` (673 arquivos ok) · `npm run test:tear` (200/200) ·
`git diff --check` limpo. Suíte do Mac aguardada livre antes dos gates pesados. Sem
Rust → sem `cargo test`. `casca.html` regenerado 2x (sha do bloco
`sha256-bPYGFrGf37B3Sy84MXdtFPyytOgmfx0MonDk7gOtokE=`).

### 7.4 Diff do app da Correção 1 (sem `casca.html` e sem testes)

```diff
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 64da0003..f2ceeeee 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -1210,7 +1210,10 @@ const passividadeLateral = criarPassividade({
       avisoDesligado: estadoEmMemoria.passivityNotice === false || estadoEmMemoria.desk?.passivityNotice === false,
       contextoDesligado: configCasca?.desk?.studyContext === false,
       titulo: estudo.title, xopp: estudo.xopp,
-      cursoId: 'curso-b1', sessao: String(sessaoAtualVar.path || DESCRITOR_TUTOR),
+      /* Fiel `createPassivityFacts` (`passivity-host.cjs:20-21`): a matéria é a
+         corrente viva (`live.courseId`), e na Livre não há fato nenhum. */
+      cursoId: cursoAtualB7().id === ID_LIVRE ? '' : cursoAtualB7().id,
+      sessao: String(sessaoAtualVar.path || DESCRITOR_TUTOR),
       dispensacoes: estadoEmMemoria.passivityDismissals,
     };
   },
@@ -1295,17 +1298,26 @@ lateral = criarLateral({
   invoke, tutorHttp, garantirTutor, tutorLigado, registrarReal, registrarChamada, stubNomeado,
   dirCasca: () => String(configCasca?.dir || ''),
   agora: () => relogioProvaMs ?? Date.now(),
+  /* Fiel `sidechat-host.cjs:89`: o lateral lê a matéria corrente viva
+     (`live.courseId`), na Livre inclusive — `cursoAtualB7().id` é a mesma
+     fonte viva dos vizinhos (cursoDoPrompt, estudo). O ramo legado segue
+     com o escopo congelado do leitor legado. */
   sessaoPrincipal: () => (escopoLegadoVar
     ? {id: escopoLegadoVar.token, path: escopoLegadoVar.token, courseId: escopoLegadoVar.courseId}
     : {id: String(sessaoAtualVar.nativeSessionId || sessaoAtualVar.id),
-      path: String(sessaoAtualVar.path || DESCRITOR_TUTOR), courseId: 'curso-b1'}),
+      path: String(sessaoAtualVar.path || DESCRITOR_TUTOR), courseId: String(cursoAtualB7().id || '')}),
   lerLateralLegado: () => (leitorLegado
     ? leitorLegado.listarLateral()
     : Promise.resolve({mapping: {}, descriptors: {}})),
   historicoPrincipal: historicoDoDescritorPrincipal,
   estudoAtual: estudoDoDom,
   estudoDesligado: () => configCasca?.desk?.studyContext === false,
-  nomeCurso: () => String(estadoEmMemoria.courseName || 'Estudo (B.1)'),
+  /* Fiel `sidechatSnapshot` (`sidechat-host.cjs:56`): vazio na Livre; fora
+     dela, o nome da matéria corrente (ou o id, se não houver nome). */
+  nomeCurso: () => {
+    const curso = cursoAtualB7();
+    return curso.id === ID_LIVRE ? '' : String(curso.name || curso.id || '');
+  },
   /* A fiel valida as refs contra a biblioteca aberta (os PDFs que a mesa
      tem abertos); no porte essa lista é o `pdfs` do estado que o renderer
      mantém, mais os livros e o PDF de configuração da prova — e, desde o
```
