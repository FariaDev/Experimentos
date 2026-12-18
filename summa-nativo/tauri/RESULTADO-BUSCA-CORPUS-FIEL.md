# RESULTADO — busca de estudos fiel ao corpus da 1.5.3 (busca-corpus-fiel)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/restauro-layout-fiel`,
branch `t3/busca-corpus-fiel` (base `2535b1f1`). Pedido em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-busca-corpus-fiel.md` + `comum-regras.md`.
Referência só leitura em `~/Developer/summa` (v1.5.3). Sem subagentes, sem app/captura,
sem dados reais, sem `npm install`; `casca-real/src`, allowlist/MODULO/guarda, PARIDADE e
ESTADO não tocados; `casca.html` só pelo gerador (2 passagens, a 2ª diz "shim
inalterado"). Outros agentes em `shim-boot.mjs` (motivos de `invalidarConnect`) e
`cartao-atividades-shim.mjs`: `shim-boot.mjs` recebeu só a fiação da busca (4 deps +
`lerTextoPdfBusca` reusando `textoDaPaginaPdf`) e `cartao-atividades-shim.mjs` não foi
tocado. `estudo-shim.mjs` encolheu de 2196 para 1998 linhas; a lógica nova mora em
`busca-fontes-shim.mjs` (460 linhas).

**Atualização 18/12/2026 (correções 1 e 2 — seção 7):** código final
`42ce25abd544cb492159e560e79a1b1dc56faf45`; a lógica da busca agora está em sete
módulos de `casca-real/` (todos abaixo de 500 linhas); diff final do app na seção 5.

Sha completo do código da entrega original: `14d557eed064b23892657192f463c58bfd12ace5`. Commits por fonte:
`55f08bd5` (conversas principais), `0340a826` (sessões Livre), `f7bf510c` (materiais),
`aef889ce` (PDFs), `f192665f` (caminhos nativos no Windows + pdf.js dos testes a partir
de `node_modules`) e `14d557ee` (teste de PDF no build legacy do pdf.js para o Node 22 do
CI). CI (push na branch): run `50267681684` — `success` —
https://github.com/FariaDev/Experimentos/actions/runs/50267681684 . Runs intermediários
`50265101333` e `50266807309` falharam só nos testes novos (public/pdfjs ausente no
checkout e `Promise.try` no Node 22) e foram corrigidos; o run final passou nos 3 SOs,
incluindo instaladores.

## 1. Tabela fonte × 1.5.3 (arquivo:linha) × porte

(Linhas `arquivo:linha` abaixo são da entrega original em arquivo único `14d557ee`;
a divisão posterior está na seção 7.)

| fonte | 1.5.3 | porte (feito/lacuna) |
| --- | --- | --- |
| conversas principais (descritores nativos) | `search-sources.cjs:214-245` (`claudeCandidates`), `:344-350` (`chatFields`), `search-extract.cjs:45-48` (`extractMessages`), `search.cjs:441-452` (resolve `cv:`) | **feito** em `busca-fontes-shim.mjs:240-250,137-140,454`; lê `conversations/<motor>-<uuid>.json` via `casca_legado_listar` + `casca_conversa_ler` + `analisarConversaNativa`, de todas as matérias (courseId do descritor; scope `runtime` sem dono/`mesa-free`/Livre ou `course`), sem os descritores nativos de laterais (`nativeSidechatFiles`, `:193-203,228`; exclusão em `busca-fontes-shim.mjs:235-241`). Ordem/labels/título/tópico/favorito/`chatId` iguais (`search-sources.cjs:286-350`, `busca-fontes-shim.mjs:81-98`). |
| rótulos `chat-library.json` | `search-sources.cjs:286-350` (`chatLabelStore`/`chatLabelFor`) | **feito** em `busca-fontes-shim.mjs:81-98`: valida versão/limites, chave JSON `[matéria, rel]`, `chatId = chat-<sha256(função) 32>`, fallback por caminho só sem ambiguidade; arquivo ilegível/symlink não derruba a busca. Também aceita a chave absoluta gravada pelo `biblioteca-shim` do porte. |
| JSONL do Pi | `search-sources.cjs:119-172` (`piSessionCandidates`), `search-extract.cjs:26-44` (`extractPi`) | **lacuna**: o porte não tem comando que liste/leia `<casca>/pi-*.jsonl` (nem sessões fora de `conversations/`); `casca_legado_ler` só aceita `conversations/`, `sidechats/`, `activities/` e `estado.json`. Não criei comando Rust. |
| chat lateral | `search-sources.cjs:173-213,246-271` (`sidechatRecords`/`nativeSidechatFiles`/`sidechatMessages`/`sidechatCandidates`), `search-extract.cjs:49-72` (`extractSidechat`), `search.cjs:454-456` (resolve `sc:`) | **feito** em `busca-fontes-shim.mjs:252-262,141-145,455`: descritor `sidechats/sc-*.json` via `lerLaterais`; histórico nativo de `claude`/`opencode` lido do descritor do motor (`nativePath`, validação `analisarConversaNativa`) e cache Pi do descritor; envelope de contexto sai da fala do usuário; fallback JSONL Pi em `sidechats/` via `casca_legado_ler`. Descritor nativo do lateral não entra como conversa principal. |
| Caderno de revisão | `search-sources.cjs:280-285,399-400` (`reviewCandidate`), `search-extract.cjs:73-111` (`extractReview`), `search.cjs:406-420` (resolve `rv:`) | **feito** em `busca-fontes-shim.mjs:263-268,146-160,430-438`: `review.json` por matéria (todas as matérias, não só a corrente); `reviewKey` `rv:<sha1 20>`; filtro estrito por matéria autorizada; `dest.unavailable` preservado pela abertura existente. |
| anotações de página (`nota`) | `search-sources.cjs:272-279,401-402` (`notesCandidate`), `search-extract.cjs:147-176` (`extractNotes`), `search.cjs:391-405` (resolve `nt:`) | **feito** em `busca-fontes-shim.mjs:263-268,161-174,424-429`: `pdf-notes.json` por escopo (todos), `noteId = id`, `nt:<id>`, filtro estrito. **Divergência do porte:** notas Markdown do curso continuam indexadas como `nota` (`nc:`), ver seção 3. |
| sessões Livre (`livre`) | `search-sources.cjs:362-370,404-423` (`freeRecords`/gather free), `search-extract.cjs:112-133` (`extractFree`), `search.cjs:423-425` (resolve `fr:`, sem `messageIndex`, #143) | **feito** em `busca-fontes-shim.mjs:269-275,175-184,445`: `livreSessoes.listar()` (registro do porte), título/rascunho/materiais, `fr:<sessionId>:<slot>`, `ids` sem fala, filtro `scope.freeSessionId` (`search.cjs:247`) e abertura existente (`free`). |
| materiais da matéria (`materia`) | `search-sources.cjs:441-453` (material + nomes da biblioteca do curso), `search-extract.cjs:134-146` (`extractMaterial`), `search.cjs:426-436` (resolve `mt:`) | **feito** em `busca-fontes-shim.mjs:276-281,185-193,430-434`: matéria visível + Livre (`courses` do main, `main.cjs:269`), biblioteca via `bibliotecaCursoConfig` (`shim-boot.mjs:3637`), nome da matéria + nome de cada PDF com `relativePath` normalizado em `/`; `mt:` estável por `materialKey`; matéria sem arquivo `openable:false`; biblioteca externa `_state.md` não é lida pelo porte (lacuna na seção 4). |
| PDFs (matéria e Livre) | `search-sources.cjs:424-439,454-465`, `search-extract.cjs:177-233` (`extractPdf`/`defaultPdfText`), `search.cjs:437-440` (resolve `pd:`) | **feito** em `busca-fontes-shim.mjs:276-281,194-203,453`, `shim-boot.mjs:4477-4505` (`lerTextoPdfBusca`: reusa `textoDaPaginaPdf` e `ler_pdf`, mesmo formato `{pages,title}` do `defaultPdfText`), `abrir-promovida-estudo.mjs:120,142` aceita `scope:'free'` da 1.5.3. Texto por página, teto 400 páginas/4000 chars por fala, aliases arquivo/título, `pd:<key>:<página>`, `scope:'free'`/`course`. |
| consulta, formato, ordem, tetos, filtros, `skipped`, `index.incomplete`, `ref` | `search.cjs:46-368` (filtros, orçamento 2500 ms, 400 arquivos, 200 hits, 3/arquivo, 400 falas, 4000 chars, 8 MiB, `skipped.large/errors`, `index.*`, `partial`, `truncated`), `search.cjs:370-468` (`resolve`/`catalog`) | **feito** em `busca-fontes-shim.mjs:300-406,408-458`: mesmos campos/ordem/desempate (`rankWeight`, `count`, `when`, ordem das fontes, `id`), mesmos ids opacos e `sourceLabel` do núcleo; catálogo com 7 fontes + todas as matérias visíveis + Livre; lista explícita vazia de fontes = nenhuma; matéria explícita filtra docs e Livre. **Índice em memória** (seção 4). |

## 2. Prova vermelho/verde e comparação com a 1.5.3

Testes novos (fiação real do shim, runtime sintético temporário, zero dados reais):
`tests/ajuda-busca-corpus-fiel.mjs`, `tests/casca-busca-conversa.test.mjs`,
`tests/casca-busca-livre.test.mjs`, `tests/casca-busca-material.test.mjs`,
`tests/casca-busca-pdf.test.mjs`.

Vermelho na base `2535b1f1` (produção da base, só os testes novos no working tree):

```text
$ node --test tests/casca-busca-conversa.test.mjs tests/casca-busca-livre.test.mjs tests/casca-busca-material.test.mjs tests/casca-busca-pdf.test.mjs   # base 2535b1f1
ℹ tests 7
ℹ pass 0
ℹ fail 7
✖ conversa: descritores de todas as matérias com rótulos, sem duplicar lateral e com filtro de fonte
✖ conversa: abrir resultado de outra matéria troca de matéria pelo caminho existente
✖ livre: registro, título e materiais da sessão Livre com filtro de fonte
✖ livre: abrir resultado da sessão troca para a Livre pelo caminho existente
✖ material: nomes da biblioteca de todas as matérias com o próprio nome e filtro de fonte/matéria
✖ pdf: texto por página de matérias e da Livre, com filtro de fonte/matéria e arquivo ilegível contado
✖ pdf: abrir PDF da matéria e da Livre pelo caminho existente
```

Verde depois da correção (código final):

```text
$ node --test tests/casca-busca-conversa.test.mjs tests/casca-busca-livre.test.mjs tests/casca-busca-material.test.mjs tests/casca-busca-pdf.test.mjs
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

Cobertura pedida: lateral não aparece duas vezes (descritor nativo do lateral excluído
de `conversa`), outra matéria aparece com o próprio nome (catálogo + `courseName` de
material/PDF + hit de conversa com `courseId` da outra matéria), arquivo ilegível não
derruba a busca (`Corrompido.pdf` em `skipped.errors` + `chat-library.json` quebrado
sem rótulo) e filtro de fonte/matéria em cada fonte. Abertura real pelo caminho
existente (`studySearchOpen`): conversa de outra matéria, sessão Livre, material de
PDF, PDF da matéria e PDF da Livre; os testes existentes seguem cobrindo Caderno, nota
Markdown, chat lateral e recusas de escopo.

Mesmo dado sintético pela `search.cjs` da 1.5.3: extraí `desk` de `v1.5.3` com
`git archive` num diretório temporário (só para a conferência local; nada disso vai
para o repositório ou CI) e alimentei o mesmo `runtime` temporário no shim real e na
`search.cjs` (mesmas matérias, incluindo `Livre`, mesmo `nowMs` congelado). 11 escopos
× 11 consultas = 121 comparações; `deepEqual` em `hits`, `skipped`, `index`,
`truncated`, `partial`, `sources` e `courses`:

```text
comparacoes=121 hits_diferentes=0 metadados_diferentes=0
```

Também comparei a sequência de buscas no shim e na 1.5.3: `index` (`reused/added/
removed/total/incomplete`) e `skipped` bateram consulta a consulta na fixture.

Gates em `summa-nativo/tauri`:

```text
$ npm run check
check: sintaxe ok em 575 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.

$ npm test
ℹ tests 1736
ℹ suites 9
ℹ pass 1733
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)

$ git diff --check
(diff-check ok)
```

Sem mudança em Rust, `cargo test --lib --offline` não foi rodado (regra comum). O
`casca.html` foi regenerado 2×; a 2ª passagem disse `shim inalterado
(sha256-+HJed2o5d0iC1opcWLY7vu48lfanh6VBtg4TZTIFyQ4=)`.

## 3. Decisões e divergências do porte (fontes preservadas, não removidas)

O que a 1.5.3 chama de `nota` e `materia` e o porte tratava diferente:

- **`nota`**: na 1.5.3 é só anotação de página (`pdf-notes.json`, `search-extract.cjs:147-176`),
  em todos os escopos, com id `nt:<id>`. O porte chamava de `nota` também as notas
  Markdown do curso (`casca-curso-notas`, `nc:`, só da matéria corrente). Mantive as
  duas: anotações agora seguem a 1.5.3 (todos os escopos, `nt:<id>`, filtro estrito) e
  as notas Markdown continuam como fonte própria do porte (`nc:`, abertura `curso`),
  que **não existe na busca da 1.5.3**. Não removi.
- **`material` → `materia`**: a 1.5.3 usa a chave `materia` para nome da matéria +
  nomes dos PDFs da biblioteca do curso (metadados; `mt:` com `relativePath`). O porte
  usava `material` para os blocos do livro semeado dos Livros (`md:`, `kind:'book'`,
  destino `livro`). Alinhei a chave/rótulo/`sourceLabel` do porte à 1.5.3 (`materia`) e
  mantive o livro semeado como registros extras dessa fonte (`md:`), porque removê-lo
  exigiria provar que a 1.5.3 não o tem — ele não tem, mas a regra manda listar e
  esperar. As notas Markdown (`nc:`) e o livro semeado (`md:`) estão listados aqui para
  decisão; o restante de `materia`/`nota`/demais fontes bate com a 1.5.3.
- **Rótulos da biblioteca**: a 1.5.3 grava a chave `[curso, caminho relativo]`; o
  `biblioteca-shim` do porte grava `[curso, sessão absoluta]`. A busca aceita as duas
  formas na leitura (prioridade para a chave relativa da 1.5.3) e calcula o `chatId` a
  partir da chave original; `biblioteca-shim.mjs` não foi alterado.
- **Abertura**: o destino `scope:'free'` dos PDFs da Livre (`search.cjs:439`) passou a
  ser aceito em `abrir-promovida-estudo.mjs:120,142` (o porte já usava `idLivre` para
  notas e testes antigos). Todos os destinos novos abrem pelo `studySearchOpen`; o
  material só com nome da matéria continua sem botão Abrir (`openable:false`), como na
  1.5.3. O mapa de refs do porte para `livro`/`curso` foi preservado.

## 4. Lacunas e adaptações

1. **Pi JSONL**: não indexado (sem comando de listagem/leitura para `pi-*.jsonl` fora de
   `conversations/`; `casca_legado_ler` é confinado a conversations/sidechats/activities).
   Descritores `claude`/`opencode` e laterais estão cobertos.
2. **Índice em disco**: a 1.5.3 escreve `<runtime>/study-search/index.json` (24 MiB,
   modo 0600). O porte não tem comando Rust que grave esse caminho (lista fechada de
   `estudo.rs`; não mexi em allowlist), então o índice ficou **em memória** por
   instância do estudo; assinaturas, contadores `added/reused/removed/total`, remoção de
   arquivo apagado, teto de 24 MiB e `incomplete` por orçamento seguem a 1.5.3 dentro da
   sessão e zeram ao reiniciar. Registro aqui conforme a regra.
3. **Biblioteca do curso**: uso `metodosConfig.bibliotecaCursoConfig` (varredura
   confinada de `casca_listar_pdfs`, a mesma biblioteca exibida pelo app). A
   `courseLibrary` da 1.5.3 também lê raízes externas de `_state.md` (`courses.cjs:122-137`);
   o porte não tem esse leitor em `bibliotecaCursoConfig` — só a pasta da matéria.
4. **Listagem de `conversations/`**: usa `casca_legado_listar`, que ordena e tem teto de
   5000 entradas; a 1.5.3 faz `readdir` sem teto. Para o corpus normal é equivalente.
5. **Fallback JSONL do lateral Pi**: só é lido quando o caminho fica sob `sidechats/`
   (relativo aceito por `casca_legado_ler`); `record.session` absoluto fora dessa pasta
   não é legível pelo comando confinado (o porte antigo não lia fallback nenhum).
6. **Fontes próprias preservadas**: livro semeado (`md:`, `kind:'book'`) e notas
   Markdown do curso (`nc:`, `kind:'course-note'`), fora da busca da 1.5.3; mantidas e
   listadas para decisão.

## 5. Diff do app (sem `casca.html` e sem testes)

```diff
diff --git a/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs b/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs
index 72ab9005..a0939c8d 100644
--- a/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs
+++ b/summa-nativo/tauri/casca-real/abrir-promovida-estudo.mjs
@@ -117,7 +117,7 @@ export function criarAberturaResultadoBusca(deps) {
       freeRecord = deps.buscarRegistroLivre(destination.scope.slice(5)) || null;
       if (!freeRecord) throw new Error(t('err.studyhost.freeGone'));
     }
-    if (destination.scope === idLivre && destination.path && ['pdf', 'material'].includes(destination.kind)) {
+    if ((destination.scope === idLivre || destination.scope === 'free') && destination.path && ['pdf', 'material'].includes(destination.kind)) {
       freeRecord = deps.registrosLivres().find((/** @type {any} */ record) => (record.materials || []).some((/** @type {any} */ material) => material.path === destination.path)) || null;
       if (!freeRecord) throw new Error(t('err.studyhost.freePdfGone'));
     }
@@ -139,7 +139,7 @@ export function criarAberturaResultadoBusca(deps) {
       freeRecord = deps.registroLivrePorToken(sideRecord.mainSession) || null;
     }
     if (freeRecord) targetId = idLivre;
-    if (destination.scope === idLivre) targetId = idLivre;
+    if (destination.scope === idLivre || destination.scope === 'free') targetId = idLivre;
     const cursos = await deps.cursos();
     if (targetId && targetId !== idLivre && !cursos.some((/** @type {any} */ curso) => curso?.id === targetId)) {
       throw new Error(t('err.studyhost.courseUnset'));
diff --git a/summa-nativo/tauri/casca-real/busca-consulta.mjs b/summa-nativo/tauri/casca-real/busca-consulta.mjs
new file mode 100644
index 00000000..c5491de0
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-consulta.mjs
@@ -0,0 +1,448 @@
+// @ts-check
+/* Busca de estudos — consulta, índice incremental em memória, varredura e
+   ordenação fiéis à 1.5.3 (`search.cjs:46-411`). A resolução de destino mora
+   em `busca-resolucao.mjs`; as fontes extras do porte entram pela lista. */
+
+/**
+ * Cria o motor de busca (índice em memória, hits e catálogo).
+ * @param {{caminhos: Record<string, any>,
+ *   rotulosFontes: Record<string, any>,
+ *   extracao: Record<string, any>,
+ *   fontesExtras: Array<Record<string, any>>,
+ *   nucleos: Record<string, any>,
+ *   agora: () => number}} entrada
+ * @returns {{search: Function, catalog: Function, refs: Map<string, any>}}
+ */
+export function criarBuscaConsulta({caminhos, rotulosFontes, extracao, fontesExtras, nucleos, agora}) {
+  const {
+    MAX_DOCS,
+    MAX_INDEX_BYTES,
+    MAX_FILE_BYTES,
+    text,
+    whole,
+    nomeBase,
+    chaveArquivo,
+    sha1Hex,
+    fold,
+    snippetOf,
+    findMatches,
+    clampLimit,
+    estatisticaArquivo,
+  } = caminhos;
+  const {gather, cursosParaBusca} = rotulosFontes;
+  const {extractCandidate} = extracao;
+  const core = nucleos?.studysearch || {};
+  const KNOWN = ['conversa', 'lateral', 'nota', 'caderno', 'livre', 'materia', 'pdf'];
+  const TAGS = {
+    conversa: {$: 'HsConv'},
+    lateral: {$: 'HsSide'},
+    nota: {$: 'HsNote'},
+    caderno: {$: 'HsReview'},
+    livre: {$: 'HsFree'},
+    materia: {$: 'HsMaterial'},
+    pdf: {$: 'HsPdf'},
+  };
+  const SOURCE_ORDER = new Map(KNOWN.map((key, index) => [key, index]));
+  const RANK_NAMES = {
+    RankTitle: 'titulo',
+    RankStart: 'inicio',
+    RankWord: 'palavra',
+    RankAny: 'qualquer',
+  };
+  const rankName = (tag) => RANK_NAMES[tag?.$] || 'qualquer';
+  const refs = new Map();
+  let indice = {version: 3, files: {}};
+
+  const sourceLabel = (source) => {
+    if (core.sourceLabel) return core.sourceLabel(TAGS[source] || TAGS.conversa);
+    return source;
+  };
+
+  function sourceAllowed(candidate, {selectedCourses, sources, hasPdf, hasAnyCourses}) {
+    if (!sources.has(candidate.source)) return false;
+    const tag = TAGS[candidate.source];
+    const fallback = (ok, courseOk, pdfOk) => {
+      if (tag?.$ === 'HsPdf') return ok && courseOk && pdfOk;
+      if (tag?.$ === 'HsMaterial') return courseOk;
+      return ok;
+    };
+    const allowed = core.allowed
+      ? (ok, courseOk, pdfOk) => core.allowed(tag, ok, courseOk, pdfOk)
+      : fallback;
+    if (candidate.source === 'pdf') {
+      const courseOk = candidate.scope === 'free'
+        ? hasPdf
+        : hasAnyCourses && selectedCourses.has(candidate.courseId);
+      return allowed(true, courseOk, hasPdf);
+    }
+    if (candidate.source === 'materia') {
+      return allowed(true, selectedCourses.has(candidate.courseId), false);
+    }
+    return allowed(true, true, false);
+  }
+
+  function selectedCoursesOf(raw, courses) {
+    const all = [...new Set([...courses.map((c) => c.id), 'mesa-free'])];
+    if (!Array.isArray(raw)) return new Set(all);
+    const validos = raw.map((id) => text(id, 200)).filter((id) => all.includes(id));
+    return new Set(validos);
+  }
+
+  function selectedSourcesOf(raw) {
+    if (!Array.isArray(raw)) return new Set(KNOWN);
+    const validas = raw.map((key) => text(key, 40)).filter((key) => KNOWN.includes(key));
+    return new Set(validas);
+  }
+
+  function docCourseAllowed(courseId, {selectedCourses, explicit, authorizedCourses}, strict = false) {
+    const raw = text(courseId, 200);
+    const scope = raw.startsWith('free:') ? 'mesa-free' : raw;
+    if (!scope) return !explicit;
+    if (strict && scope !== 'mesa-free') {
+      if (!authorizedCourses || !authorizedCourses.has(scope)) return false;
+    }
+    return !explicit || selectedCourses.has(scope);
+  }
+
+  function hitId(record, doc) {
+    for (const extra of fontesExtras) {
+      const id = extra.idDoHit?.(record, doc);
+      if (id) return id;
+    }
+    const slot = whole(doc?.i) < 0 ? 't' : String(Math.max(0, whole(doc?.i)));
+    switch (record.kind) {
+      case 'pi':
+      case 'claude':
+        return `cv:${record.key}:${slot}`;
+      case 'sidechat':
+        return `sc:${record.key}:${slot}`;
+      case 'pdf':
+        return `pd:${record.key}:${Math.max(1, whole(doc.page))}`;
+      case 'review':
+        return `rv:${doc.reviewId}`;
+      case 'free':
+        return `fr:${record.sessionId}:${slot}`;
+      case 'material':
+        return `mt:${doc.materialId}`;
+      case 'notes':
+        return `nt:${doc.noteId}`;
+      default:
+        return `xx:${record.key}:${Math.max(0, whole(doc.i))}`;
+    }
+  }
+
+  function refDoDoc(doc) {
+    for (const extra of fontesExtras) {
+      const ref = extra.refDoDoc?.(doc);
+      if (ref) return ref;
+    }
+    return null;
+  }
+
+  function matchOf(record, doc, match) {
+    const ref = refDoDoc(doc);
+    return {
+      id: hitId(record, doc),
+      source: record.source,
+      sourceLabel: sourceLabel(record.source),
+      kind: record.kind,
+      title: text(record.title || doc.title || '', 160),
+      topic: text(record.topic || '', 80),
+      favorite: record.favorite === true,
+      chatId: /^chat-[a-f0-9]{32}$/.test(String(record.chatId || '')) ? record.chatId : '',
+      openable: record.kind !== 'material' || !!doc.materialPath,
+      courseId: doc.courseId ?? record.courseId ?? '',
+      courseName: record.courseName || '',
+      role: doc.role || '',
+      page: Math.max(0, whole(doc.page)),
+      fileName: record.materialName
+        || (record.file && !record.file.startsWith('course:') ? nomeBase(record.file) : ''),
+      path: record.kind === 'pdf' ? record.file : '',
+      when: whole(doc.when) || whole(record.when) || 0,
+      snippet: match.snippet,
+      rank: match.rank,
+      count: match.count || 1,
+      _weight: Number(core.rankWeight ? core.rankWeight(match.rank) : 0),
+      _order: SOURCE_ORDER.get(record.source) ?? 99,
+      ...(ref ? {_ref: ref} : {}),
+    };
+  }
+
+  function scanRecord(record, needle, {limit, selection}) {
+    const out = [];
+    const perFile = Number(core.maxPerFile?.() ?? 3);
+    const strict = record.source === 'nota' || record.source === 'caderno';
+    const allowedScope = (courseId) => docCourseAllowed(courseId, selection, strict);
+    const aliases = Array.isArray(record.aliases) ? record.aliases : [];
+    const titleFields = [...new Set([record.title, ...aliases].filter(Boolean))];
+    const achadoTitulo = titleFields
+      .map((field) => ({field, at: fold(field).indexOf(needle)}))
+      .find((hit) => hit.at >= 0);
+    const titleHit = allowedScope(record.courseId) ? achadoTitulo || null : null;
+    const topicHit = allowedScope(record.courseId)
+      && !!record.topic
+      && fold(record.topic).includes(needle);
+    if (record.kind !== 'material' && (titleHit || topicHit)) {
+      const field = titleHit ? titleHit.field : record.topic;
+      const at = titleHit ? titleHit.at : fold(field).indexOf(needle);
+      const best = core.best ? core.best(true, false, false) : {$: 'RankTitle'};
+      out.push(matchOf(
+        record,
+        {i: -1, role: '', text: field, title: record.title || field, when: record.when},
+        {snippet: snippetOf(field, at, at + needle.length), rank: best, count: 1},
+      ));
+    }
+    for (const doc of record.docs || []) {
+      if (out.length >= perFile) break;
+      if (!allowedScope(doc.courseId ?? record.courseId)) continue;
+      const room = perFile - out.length;
+      const titleMatch = fold(doc.title || '').includes(needle);
+      const matches = findMatches(doc.text || '', needle, Math.max(1, room + 1));
+      if (!matches.length) {
+        if (titleMatch) {
+          const at = fold(doc.title).indexOf(needle);
+          const best = core.best ? core.best(true, false, false) : {$: 'RankTitle'};
+          out.push(matchOf(record, doc, {
+            snippet: snippetOf(doc.title, at, at + needle.length),
+            rank: best,
+            count: 1,
+          }));
+        }
+        continue;
+      }
+      const count = matches.length;
+      for (const match of matches) {
+        if (out.length >= perFile) break;
+        const rank = core.best
+          ? core.best(titleMatch, match.startHit, match.wordHit)
+          : {$: 'RankAny'};
+        out.push(matchOf(record, doc, {
+          snippet: match.snippet,
+          rank,
+          count,
+          index: match.index,
+        }));
+      }
+    }
+    return out.slice(0, limit);
+  }
+
+  function compareHits(a, b) {
+    return (b._weight - a._weight)
+      || (b.count - a.count)
+      || ((b.when || 0) - (a.when || 0))
+      || (a._order - b._order)
+      || String(a.id).localeCompare(String(b.id));
+  }
+
+  function publicHit(hit) {
+    const {_weight, _order, rank, _ref, ...rest} = hit;
+    return {...rest, rank: rankName(rank)};
+  }
+
+  async function search(options = {}) {
+    const clock = agora;
+    const startedAt = clock();
+    const maxQuery = Number(core.maxQueryChars?.() ?? 80);
+    const query = text(options.query, maxQuery).trim();
+    const courses = await cursosParaBusca();
+    const selectedCourses = selectedCoursesOf(options.scope?.courses, courses);
+    const sources = selectedSourcesOf(options.scope?.sources);
+    const limit = clampLimit(options.limit);
+    const result = {
+      query,
+      limit,
+      sources: [...sources],
+      courses: courses.map((c) => ({id: c.id, name: c.name})),
+      hits: [],
+      truncated: false,
+      skipped: {large: 0, errors: 0, files: 0},
+      index: {reused: 0, added: 0, removed: 0, total: 0, incomplete: false},
+      ms: 0,
+    };
+    if (query.length < Number(core.minQueryChars?.() ?? 2)) {
+      result.short = true;
+      result.ms = clock() - startedAt;
+      return result;
+    }
+    const needle = fold(query);
+    const {candidates} = await gather(courses);
+    if (options.fresh) indice = {version: 3, files: {}};
+    const records = [];
+    const presentKeys = new Set(candidates.map((c) =>
+      c.kind === 'material' ? `material:${c.courseId}` : chaveArquivo(c.file)));
+    let dirty = false;
+    let stoppedByBudget = false;
+    let inspected = 0;
+    const deadline = startedAt + Number(core.timeBudgetMs?.() ?? 2500);
+    const maxHitsN = Number(core.maxHits?.() ?? 200);
+    const maxFilesN = Number(core.maxFiles?.() ?? 400);
+    for (const candidate of candidates) {
+      if (options.scope?.freeSessionId
+        && candidate.scope === 'free'
+        && candidate.sessionId !== text(options.scope.freeSessionId, 200)) continue;
+      if (inspected >= maxFilesN) {
+        result.truncated = true;
+        break;
+      }
+      inspected++;
+      const stats = candidate.kind === 'material' || candidate.virtual
+        ? null
+        : candidate.stats !== undefined
+          ? candidate.stats
+          : await estatisticaArquivo(candidate.file);
+      if (candidate.kind !== 'material' && !candidate.virtual && !stats) continue;
+      if (stats && stats.size > MAX_FILE_BYTES) {
+        result.skipped.large++;
+        result.truncated = true;
+        continue;
+      }
+      const key = candidate.kind === 'material'
+        ? `material:${candidate.courseId}`
+        : chaveArquivo(candidate.file);
+      const labelSig = candidate.chat
+        ? sha1Hex([
+          candidate.chat.id,
+          candidate.chat.title,
+          candidate.chat.topic,
+          candidate.chat.favorite,
+        ].join('\u0000')).slice(0, 12)
+        : '';
+      let sig;
+      if (candidate.kind === 'material') {
+        const names = (candidate.names || []).map((pdf) => [pdf.path, pdf.relativePath]);
+        sig = sha1Hex(JSON.stringify([candidate.title, names])).slice(0, 16);
+      } else if (candidate.virtual) {
+        sig = `v:${candidate.sigExtra || ''}${labelSig}`;
+      } else {
+        sig = `${Math.round(stats.mtimeMs)}:${stats.size}:${candidate.sourceSig || ''}${labelSig}`;
+      }
+      const cached = indice.files[key];
+      if (cached && cached.sig === sig && cached.kind === candidate.kind) {
+        cached.at = clock();
+        cached.courseId = candidate.courseId ?? cached.courseId;
+        cached.courseName = candidate.courseName || cached.courseName;
+        cached.title = cached.docs?.length ? cached.title : candidate.title;
+        if (candidate.chat) {
+          cached.chatId = candidate.chat.id;
+          cached.topic = candidate.chat.topic;
+          cached.favorite = candidate.chat.favorite === true;
+        }
+        cached.partial = cached.partial === true;
+        records.push(cached);
+        result.index.reused++;
+        continue;
+      }
+      if (clock() > deadline) {
+        result.truncated = true;
+        stoppedByBudget = true;
+        break;
+      }
+      try {
+        const extracted = await extractCandidate(candidate);
+        const record = {
+          key,
+          sig,
+          kind: candidate.kind,
+          source: candidate.source,
+          scope: candidate.scope,
+          file: candidate.kind === 'material' ? '' : candidate.file,
+          courseId: candidate.courseId || '',
+          courseName: candidate.courseName || '',
+          title: text(extracted.title, 160),
+          aliases: Array.isArray(extracted.aliases)
+            ? extracted.aliases.map((v) => text(v, 160)).filter(Boolean).slice(0, 4)
+            : [],
+          topic: text(extracted.topic, 80),
+          favorite: extracted.favorite === true,
+          chatId: /^chat-[a-f0-9]{32}$/.test(String(extracted.chatId || ''))
+            ? extracted.chatId
+            : '',
+          partial: !!extracted.partial,
+          when: whole(candidate.when),
+          sessionId: candidate.sessionId || '',
+          materialName: candidate.materialName || '',
+          virtual: candidate.virtual === true,
+          at: clock(),
+          docs: extracted.docs.slice(0, MAX_DOCS),
+        };
+        indice.files[key] = record;
+        records.push(record);
+        dirty = true;
+        result.index.added++;
+      } catch {
+        result.skipped.errors++;
+      }
+    }
+    const hits = [];
+    const selection = {
+      selectedCourses,
+      explicit: Array.isArray(options.scope?.courses),
+      authorizedCourses: new Set(courses.map((c) => c.id)),
+    };
+    let partialRecords = 0;
+    for (const record of records) {
+      const permitido = sourceAllowed(record, {
+        selectedCourses,
+        sources,
+        hasPdf: sources.has('pdf'),
+        hasAnyCourses: courses.length > 0,
+      });
+      if (!permitido) continue;
+      if (record.partial) partialRecords++;
+      for (const hit of scanRecord(record, needle, {limit: maxHitsN, selection})) {
+        hits.push(hit);
+        if (hits.length >= maxHitsN) break;
+      }
+      if (hits.length >= maxHitsN) {
+        result.truncated = true;
+        break;
+      }
+    }
+    if (partialRecords) result.truncated = true;
+    result.partial = partialRecords;
+    const seenKeys = new Set(records.map((r) => r.key));
+    for (const key of Object.keys(indice.files)) {
+      if (seenKeys.has(key)) continue;
+      const record = indice.files[key];
+      if (record.virtual) {
+        if (presentKeys.has(key)) continue;
+      } else {
+        if (!record.file || (await estatisticaArquivo(record.file))) continue;
+      }
+      delete indice.files[key];
+      result.index.removed++;
+      dirty = true;
+    }
+    if (dirty && JSON.stringify(indice).length > MAX_INDEX_BYTES) {
+      const keys = Object.keys(indice.files).sort((a, b) =>
+        (indice.files[a]?.at || 0) - (indice.files[b]?.at || 0));
+      for (const key of keys) {
+        if (JSON.stringify(indice).length <= MAX_INDEX_BYTES) break;
+        delete indice.files[key];
+      }
+    }
+    result.index.total = Object.keys(indice.files).length;
+    result.index.incomplete = stoppedByBudget;
+    hits.sort(compareHits);
+    if (hits.length > limit) {
+      result.truncated = true;
+      hits.length = limit;
+    }
+    for (const hit of hits) {
+      if (hit._ref) refs.set(hit.id, hit._ref);
+    }
+    result.hits = hits.map(publicHit);
+    result.ms = clock() - startedAt;
+    return result;
+  }
+
+  async function catalog() {
+    const courses = await cursosParaBusca();
+    return {
+      sources: KNOWN.map((key) => ({key, label: sourceLabel(key)})),
+      courses: courses.map((c) => ({id: c.id, name: c.name})),
+    };
+  }
+  return {search, catalog, refs};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-extracao.mjs b/summa-nativo/tauri/casca-real/busca-extracao.mjs
new file mode 100644
index 00000000..f287b948
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-extracao.mjs
@@ -0,0 +1,358 @@
+// @ts-check
+/* Busca de estudos — extração de documentos por fonte fiel à 1.5.3
+   (`search-extract.cjs:12-233`): falas, Caderno, anotações, Livre, materiais
+   e PDFs. Fontes extras do porte entram pela lista `fontesExtras`. */
+
+/**
+ * Cria o extrator de candidatos da busca de estudos.
+ * @param {{caminhos: Record<string, any>,
+ *   deps: Record<string, any>,
+ *   normalizarNotas?: (itens: unknown[]) => any[],
+ *   fontesExtras: Array<Record<string, any>>,
+ *   chatFields: (chat: Record<string, any> | null) => Record<string, any>}} entrada
+ * @returns {{extractCandidate: Function}}
+ */
+export function criarBuscaExtracao({caminhos, deps, normalizarNotas, fontesExtras, chatFields}) {
+  const {
+    MAX_DOCS,
+    MAX_DOC_CHARS,
+    MAX_PDF_PAGES,
+    MAX_TITLE,
+    plain,
+    text,
+    whole,
+    clip,
+    dirCasca,
+    nomeBase,
+    caminhoRelativo,
+    chaveMaterial,
+    chaveRevisao,
+    lerLegado,
+  } = caminhos;
+  const CONTEXT_END = '\n[Fim do contexto do chat lateral]\n\n';
+
+  function firstUserTitle(docs) {
+    for (const doc of docs) {
+      if (doc.role === 'user' && doc.text.trim()) {
+        return doc.text.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);
+      }
+    }
+    return '';
+  }
+
+  function parsePiLine(line) {
+    if (typeof line !== 'string' || !line.trim() || line.indexOf('"message"') === -1) return null;
+    let entry;
+    try {
+      entry = JSON.parse(line);
+    } catch {
+      return null;
+    }
+    if (!plain(entry)) return null;
+    const message = plain(entry.message) ? entry.message : entry;
+    if (!plain(message)) return null;
+    if (entry.type !== undefined && entry.type !== 'message' && !plain(entry.message)) return null;
+    const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : '';
+    if (!role) return null;
+    let body = '';
+    if (typeof message.content === 'string') {
+      body = message.content;
+    } else if (Array.isArray(message.content)) {
+      for (const part of message.content) {
+        if (plain(part) && part.type === 'text' && typeof part.text === 'string') {
+          body += (body ? '\n' : '') + part.text;
+        }
+      }
+    }
+    if (!body.trim()) return null;
+    const when = whole(message.timestamp) || Date.parse(entry.timestamp) || 0;
+    return {role, text: body, when: Number.isFinite(when) ? when : 0};
+  }
+
+  function stripContextEnvelope(body) {
+    if (!body.startsWith('[Contexto do chat lateral]')) return body;
+    const at = body.indexOf(CONTEXT_END);
+    return at === -1 ? body : body.slice(at + CONTEXT_END.length);
+  }
+
+  function docsFromMessages(messages, when = 0) {
+    const list = Array.isArray(messages) ? messages : [];
+    const docs = [];
+    let partial = list.length > MAX_DOCS;
+    for (let index = 0; index < list.length && index < MAX_DOCS; index++) {
+      const message = list[index];
+      if (!plain(message)) continue;
+      const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : '';
+      if (!role) continue;
+      let body = '';
+      if (typeof message.content === 'string') {
+        body = message.content;
+      } else if (Array.isArray(message.content)) {
+        for (const part of message.content) {
+          if (plain(part) && part.type === 'text' && typeof part.text === 'string') {
+            body += (body ? '\n' : '') + part.text;
+          }
+        }
+      }
+      if (!body.trim()) continue;
+      if (role === 'user') body = stripContextEnvelope(body);
+      if (body.length > MAX_DOC_CHARS) partial = true;
+      docs.push({
+        i: docs.length,
+        role,
+        text: body.slice(0, MAX_DOC_CHARS),
+        when: whole(message.timestamp) || when,
+      });
+    }
+    return {docs, partial};
+  }
+
+  function extractPiText(raw, candidate) {
+    if (raw === null) return {docs: [], partial: false};
+    const docs = [];
+    const lines = raw.split('\n');
+    let partial = lines.length > 20000;
+    for (let index = 0; index < lines.length && index < 20000; index++) {
+      const message = parsePiLine(lines[index]);
+      if (!message) continue;
+      if (docs.length >= MAX_DOCS) {
+        partial = true;
+        break;
+      }
+      if (message.text.length > MAX_DOC_CHARS) partial = true;
+      const body = message.role === 'user' ? stripContextEnvelope(message.text) : message.text;
+      docs.push({
+        i: docs.length,
+        role: message.role,
+        text: clip(body),
+        when: message.when || candidate.when || 0,
+      });
+    }
+    return {docs, partial};
+  }
+
+  async function lerTextoPdf(file, candidate) {
+    if (typeof deps.lerTextoPdf === 'function') return deps.lerTextoPdf(file, candidate);
+    if (typeof deps.pdfText === 'function') return deps.pdfText(file, candidate);
+    throw Error('pdf');
+  }
+
+  async function extrairClaude(candidate) {
+    const {docs, partial} = docsFromMessages(candidate.messages || [], candidate.when || 0);
+    return {
+      title: candidate.chat?.title || candidate.title || firstUserTitle(docs),
+      docs,
+      partial,
+      ...chatFields(candidate.chat),
+    };
+  }
+
+  async function extrairSidechat(candidate) {
+    if (candidate.messages) {
+      const {docs, partial} = docsFromMessages(candidate.messages, candidate.when);
+      return {title: candidate.title || firstUserTitle(docs), docs, partial};
+    }
+    const rel = candidate.fallbackFile
+      ? caminhoRelativo(dirCasca(), candidate.fallbackFile).split(/[\\/]/).join('/')
+      : '';
+    const raw = rel ? await lerLegado(rel) : null;
+    const r = extractPiText(raw, candidate);
+    return {title: candidate.title || firstUserTitle(r.docs), docs: r.docs, partial: r.partial};
+  }
+
+  async function extrairReview(candidate) {
+    const docs = [];
+    let partial = false;
+    for (const [courseId, items] of Object.entries(candidate.store || {})) {
+      if (!Array.isArray(items)) continue;
+      for (const item of items) {
+        if (!plain(item)) continue;
+        const question = text(item.question, 400);
+        const attempt = text(item.attempt, 400);
+        const difficulty = text(item.difficulty, 240);
+        const ref = plain(item.ref) ? item.ref : {};
+        const page = Math.max(1, whole(ref.page));
+        const file = text(ref.path, 4096);
+        const name = text(ref.name, 200);
+        const body = [question, attempt, difficulty].filter((part) => part.trim()).join('\n') || name;
+        if (!body.trim()) continue;
+        if (docs.length >= MAX_DOCS) {
+          partial = true;
+          break;
+        }
+        docs.push({
+          i: docs.length,
+          role: '',
+          text: clip(body),
+          title: clip(question || name),
+          page,
+          when: 0,
+          courseId,
+          reviewId: chaveRevisao(courseId, question, file, page),
+          materialName: name,
+        });
+      }
+      if (partial) break;
+    }
+    return {title: candidate.title || '', docs, partial};
+  }
+
+  async function extrairNotes(candidate) {
+    const docs = [];
+    let partial = false;
+    for (const [scope, items] of Object.entries(candidate.store || {})) {
+      const lista = normalizarNotas ? normalizarNotas(items) : Array.isArray(items) ? items : [];
+      for (const one of lista) {
+        if (!plain(one) || !one.id) continue;
+        const ref = plain(one.ref) ? one.ref : {};
+        const body = [ref.name, one.quote, one.note]
+          .filter((part) => String(part || '').trim())
+          .join('\n');
+        if (!body.trim()) continue;
+        if (docs.length >= MAX_DOCS) {
+          partial = true;
+          break;
+        }
+        docs.push({
+          i: docs.length,
+          role: '',
+          text: clip(body),
+          title: clip(one.note || one.quote || ref.name),
+          page: whole(ref.page),
+          when: whole(one.updatedAt),
+          courseId: scope,
+          noteId: one.id,
+          materialName: text(ref.name, 200),
+          materialPath: text(ref.path, 4096),
+        });
+      }
+      if (partial) break;
+    }
+    return {title: candidate.title || '', docs, partial};
+  }
+
+  async function extrairFree(candidate) {
+    const record = candidate.record || {};
+    const docs = [];
+    const title = text(record.title, MAX_TITLE);
+    const draftRaw = typeof record.draft === 'string' ? record.draft : '';
+    const draft = text(draftRaw, 20000);
+    let partial = draftRaw.length > 20000;
+    if (title || draft) {
+      docs.push({
+        i: 0,
+        role: '',
+        text: clip([title, draft].filter(Boolean).join('\n')),
+        title: clip(title),
+        when: candidate.when,
+      });
+    }
+    for (const material of Array.isArray(record.materials) ? record.materials : []) {
+      const name = text(material?.name, 200);
+      if (!name) continue;
+      if (docs.length >= MAX_DOCS) {
+        partial = true;
+        break;
+      }
+      docs.push({
+        i: docs.length,
+        role: '',
+        text: clip(name),
+        title: clip(name),
+        when: candidate.when,
+        materialName: name,
+      });
+    }
+    return {
+      title: candidate.chat?.title || candidate.title || text(record?.title, MAX_TITLE),
+      docs,
+      partial,
+      ...chatFields(candidate.chat),
+    };
+  }
+
+  async function extrairMaterial(candidate) {
+    const docs = [];
+    let partial = false;
+    if (candidate.title) {
+      docs.push({
+        i: 0,
+        role: '',
+        text: clip(candidate.title),
+        title: clip(candidate.title),
+        when: 0,
+        materialName: candidate.title,
+        materialId: chaveMaterial(candidate.courseId, candidate.title),
+      });
+    }
+    for (const pdf of candidate.names || []) {
+      if (docs.length >= MAX_DOCS) {
+        partial = true;
+        break;
+      }
+      docs.push({
+        i: docs.length,
+        role: '',
+        text: clip(pdf.name),
+        title: clip(pdf.name),
+        when: 0,
+        materialName: pdf.name,
+        materialPath: pdf.path,
+        materialId: chaveMaterial(candidate.courseId, pdf.relativePath),
+      });
+    }
+    return {title: candidate.title, docs, partial};
+  }
+
+  async function extrairPdf(candidate) {
+    const result = await lerTextoPdf(candidate.file, candidate);
+    const pages = Array.isArray(result) ? result : Array.isArray(result?.pages) ? result.pages : [];
+    const docs = [];
+    let partial = pages.length > MAX_PDF_PAGES;
+    for (const page of pages.slice(0, MAX_PDF_PAGES)) {
+      const number = Math.max(1, whole(page?.page));
+      if (typeof page?.text === 'string' && page.text.length > MAX_DOC_CHARS) partial = true;
+      const body = clip(page?.text);
+      if (!body.trim()) continue;
+      docs.push({
+        i: docs.length,
+        role: '',
+        page: number,
+        text: body,
+        when: 0,
+        materialName: candidate.materialName || nomeBase(candidate.file),
+      });
+    }
+    const baseName = nomeBase(candidate.file);
+    const pdfTitle = typeof result?.title === 'string' ? text(result.title, MAX_TITLE) : '';
+    const aliases = [...new Set([baseName, pdfTitle].filter((v) => v && v !== candidate.title))];
+    return {title: candidate.title || pdfTitle || baseName, aliases, docs, partial};
+  }
+
+  async function extractCandidate(candidate) {
+    for (const extra of fontesExtras) {
+      const extraido = await extra.extrair?.(candidate);
+      if (extraido) return extraido;
+    }
+    switch (candidate.kind) {
+      case 'claude':
+        return extrairClaude(candidate);
+      case 'sidechat':
+        return extrairSidechat(candidate);
+      case 'review':
+        return extrairReview(candidate);
+      case 'notes':
+        return extrairNotes(candidate);
+      case 'free':
+        return extrairFree(candidate);
+      case 'material':
+        return extrairMaterial(candidate);
+      case 'pdf':
+        return extrairPdf(candidate);
+      default:
+        return {title: candidate.title || '', docs: []};
+    }
+  }
+
+  return {extractCandidate};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-fontes-porte.mjs b/summa-nativo/tauri/casca-real/busca-fontes-porte.mjs
new file mode 100644
index 00000000..862fa6c7
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-fontes-porte.mjs
@@ -0,0 +1,205 @@
+// @ts-check
+/* Busca de estudos — fontes próprias do porte que a 1.5.3 não tem: o livro
+   semeado dos Livros (`md:`, `kind:'book'`) e as notas Markdown do curso
+   (`nc:`, `kind:'course-note'`). Ficam isoladas neste módulo e entram na busca
+   pela lista `fontesExtras`, para poderem ser retiradas sem tocar no resto. */
+
+/**
+ * Cria o plugue das fontes próprias do porte (candidatos, extração, id,
+ * referência de destino e resolução).
+ * @param {{caminhos: Record<string, any>,
+ *   deps: Record<string, any>,
+ *   opcoes: Record<string, any>,
+ *   erros: Record<string, string>}} entrada
+ * @returns {{nome: string, adicionarCandidatos: Function, extrair: Function,
+ *   idDoHit: Function, refDoDoc: Function, resolver: Function}}
+ */
+export function criarFontesDoPorte({caminhos, deps, opcoes, erros}) {
+  const {
+    MAX_TITLE,
+    plain,
+    text,
+    whole,
+    clip,
+    dirCasca,
+    juntarCaminho,
+    nomeBase,
+    sha1Hex,
+  } = caminhos;
+  const FREE = 'mesa-free';
+
+  async function adicionarCandidatos({candidates, curso}) {
+    if (typeof deps.lerIndiceLivroTexto === 'function') {
+      try {
+        const blocos = await deps.lerIndiceLivroTexto() || [];
+        for (const bloco of blocos) {
+          if (!bloco?.texto) continue;
+          const titulo = text(bloco.titulo, MAX_TITLE);
+          candidates.push({
+            file: `livro:${bloco.ref?.livroId || ''}:${bloco.pagina}:${bloco.passo || 0}`,
+            kind: 'book',
+            source: 'materia',
+            scope: 'course',
+            courseId: curso.id || '',
+            courseName: curso.name || '',
+            title: titulo,
+            when: 0,
+            bookText: String(bloco.texto),
+            bookPage: whole(bloco.pagina),
+            bookRef: bloco.ref || {},
+            materialName: titulo,
+            virtual: true,
+            sigExtra: sha1Hex(JSON.stringify([bloco.titulo, bloco.pagina, bloco.texto])),
+          });
+        }
+      } catch {
+        /* índice de livro ausente não derruba a busca */
+      }
+    }
+    const temNotas = typeof opcoes.courseNotesList === 'function' && typeof opcoes.courseNotesRead === 'function';
+    if (!curso.id || curso.id === FREE || !temNotas) return;
+    try {
+      const notas = await opcoes.courseNotesList(curso.id) || [];
+      for (const nota of notas) {
+        if (!plain(nota) || !nota.rel) continue;
+        let lida = null;
+        try {
+          lida = await opcoes.courseNotesRead({courseId: curso.id, rel: nota.rel});
+        } catch {
+          lida = null;
+        }
+        if (!lida || typeof lida.content !== 'string') continue;
+        const titulo = text(lida.title || nota.title, MAX_TITLE);
+        candidates.push({
+          file: juntarCaminho(dirCasca(), 'notas', curso.id, nota.rel),
+          kind: 'course-note',
+          source: 'nota',
+          scope: 'runtime',
+          courseId: curso.id,
+          courseName: curso.name || '',
+          title: titulo,
+          when: whole(lida.mtime),
+          virtual: true,
+          note: {
+            rel: lida.rel || nota.rel,
+            title: lida.title || nota.title,
+            content: lida.content,
+            mtime: lida.mtime,
+            page: 0,
+          },
+          sigExtra: sha1Hex(JSON.stringify([lida.title, lida.content, lida.mtime])),
+        });
+      }
+    } catch {
+      /* notas do curso ausentes não derrubam a busca */
+    }
+  }
+
+  async function extrair(candidate) {
+    if (candidate.kind === 'book') {
+      const ref = candidate.bookRef || {};
+      const origem = `${ref.livroId || ''}\u0000${candidate.bookPage}\u0000${candidate.bookText.slice(0, 120)}`;
+      const id = sha1Hex(origem).slice(0, 32);
+      const title = candidate.title || nomeBase(ref.name || '');
+      return {
+        title,
+        docs: [{
+          i: 0,
+          role: '',
+          text: clip(candidate.bookText),
+          title: clip(title),
+          page: candidate.bookPage,
+          when: 0,
+          materialName: title,
+          materialPath: 'livro',
+          bookId: id,
+          bookRef: candidate.bookRef,
+        }],
+      };
+    }
+    if (candidate.kind === 'course-note') {
+      const note = candidate.note || {};
+      const title = text(note.title, MAX_TITLE) || nomeBase(note.rel || '');
+      const body = String(note.content || '');
+      const origem = `${title}\u0000${Math.max(1, whole(note.page))}\u0000${body.slice(0, 120)}`;
+      const id = sha1Hex(origem).slice(0, 32);
+      return {
+        title,
+        docs: [{
+          i: 0,
+          role: '',
+          text: clip(body),
+          title: clip(title),
+          when: whole(note.mtime),
+          courseId: candidate.courseId,
+          materialName: `${title}.md`,
+          courseNoteId: `nc:${id}`,
+          courseRef: {
+            kind: 'curso',
+            courseId: candidate.courseId,
+            rel: note.rel,
+            title,
+          },
+        }],
+      };
+    }
+    return null;
+  }
+
+  function idDoHit(record, doc) {
+    if ((record.kind === 'book' || record.kind === 'material') && doc.bookId) return `md:${doc.bookId}`;
+    if (record.kind === 'course-note') return doc.courseNoteId || '';
+    return '';
+  }
+
+  function refDoDoc(doc) {
+    if (doc.bookRef) return {kind: 'livro', ...doc.bookRef};
+    if (doc.courseRef) return doc.courseRef;
+    return null;
+  }
+
+  async function resolver(id, parsed, {refs}) {
+    const unknown = erros.searchUnknown || 'Resultado não reconhecido.';
+    if (parsed.prefix === 'nc') {
+      const ref = refs.get(id);
+      if (ref?.kind === 'curso') return {ok: true, ...ref};
+      const curso = opcoes.cursoAtual?.() || {};
+      const temNotas = typeof opcoes.courseNotesList === 'function'
+        && typeof opcoes.courseNotesRead === 'function';
+      if (curso.id && temNotas) {
+        try {
+          const notas = await opcoes.courseNotesList(curso.id) || [];
+          for (const nota of notas) {
+            if (!nota?.rel) continue;
+            const lida = await opcoes.courseNotesRead({courseId: curso.id, rel: nota.rel}).catch(() => null);
+            if (!lida) continue;
+            const title = text(lida.title || nota.title, MAX_TITLE);
+            const origem = `${title}\u0000${Math.max(1, whole(lida.page))}\u0000${String(lida.content || '').slice(0, 120)}`;
+            const idAtual = `nc:${sha1Hex(origem).slice(0, 32)}`;
+            if (idAtual === id) {
+              return {
+                ok: true,
+                kind: 'curso',
+                courseId: curso.id,
+                rel: lida.rel || nota.rel,
+                title,
+                page: 0,
+                name: title,
+              };
+            }
+          }
+        } catch {
+          /* nota ausente */
+        }
+      }
+      return {ok: false, error: unknown};
+    }
+    if (parsed.prefix === 'md') {
+      const ref = refs.get(id);
+      return ref?.kind === 'livro' ? {ok: true, ...ref} : {ok: false, error: unknown};
+    }
+    return null;
+  }
+
+  return {nome: 'porte', adicionarCandidatos, extrair, idDoHit, refDoDoc, resolver};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
new file mode 100644
index 00000000..8fa5d6b5
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
@@ -0,0 +1,63 @@
+// @ts-check
+/* Busca de estudos da casca: composição fiel de `search.cjs`/`search-sources.cjs`/
+   `search-extract.cjs` da 1.5.3 sobre o I/O do porte (invoke injetado). Cobre
+   conversas nativas de todas as matérias, chats laterais, Caderno, anotações,
+   sessões Livre, materiais e PDFs, com índice em memória (o estudo-search/index.json
+   da 1.5.3 não tem comando confinado no Rust). As fontes próprias do porte que a
+   1.5.3 não busca (`nc:` notas Markdown e `md:` livro) entram só por
+   `fontesExtras` (`busca-fontes-porte.mjs`). */
+import {criarBuscaTextoCaminhos} from './busca-texto-caminhos.mjs';
+import {criarBuscaRotulosFontes} from './busca-rotulos-fontes.mjs';
+import {criarBuscaExtracao} from './busca-extracao.mjs';
+import {criarBuscaConsulta} from './busca-consulta.mjs';
+import {criarBuscaResolucao} from './busca-resolucao.mjs';
+import {criarFontesDoPorte} from './busca-fontes-porte.mjs';
+
+/**
+ * Cria o motor de busca de estudos da casca.
+ * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
+ *   nucleos: Record<string, any>,
+ *   agora: () => number,
+ *   sha1Hex: (texto: string) => string,
+ *   deps?: Record<string, any>,
+ *   erros?: Record<string, string>,
+ *   cursoAtual?: () => Record<string, any>,
+ *   normalizarNotas?: (itens: unknown[]) => any[],
+ *   courseNotesList?: (courseId: string) => Promise<any[]>,
+ *   courseNotesRead?: (pedido: {courseId: string, rel: string}) => Promise<any>,
+ *   cursos?: () => Promise<any[]>}} opts
+ * @returns {{search: Function, catalog: Function, resolve: Function,
+ *   refs: Map<string, any>, gather: Function, cursosParaBusca: Function}}
+ */
+export function criarBuscaFontes(opts) {
+  const {invoke, nucleos, agora, sha1Hex} = opts;
+  const deps = opts.deps || {};
+  const erros = opts.erros || {};
+  const caminhos = criarBuscaTextoCaminhos({invoke, nucleos, sha1Hex, deps});
+  const fontesExtras = [criarFontesDoPorte({caminhos, deps, opcoes: opts, erros})];
+  const rotulosFontes = criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes: opts, fontesExtras});
+  const extracao = criarBuscaExtracao({
+    caminhos,
+    deps,
+    normalizarNotas: opts.normalizarNotas,
+    fontesExtras,
+    chatFields: rotulosFontes.chatFields,
+  });
+  const consulta = criarBuscaConsulta({caminhos, rotulosFontes, extracao, fontesExtras, nucleos, agora});
+  const resolucao = criarBuscaResolucao({
+    caminhos,
+    rotulosFontes,
+    fontesExtras,
+    erros,
+    normalizarNotas: opts.normalizarNotas,
+    refs: consulta.refs,
+  });
+  return {
+    search: consulta.search,
+    catalog: consulta.catalog,
+    resolve: resolucao.resolve,
+    refs: consulta.refs,
+    gather: rotulosFontes.gather,
+    cursosParaBusca: rotulosFontes.cursosParaBusca,
+  };
+}
diff --git a/summa-nativo/tauri/casca-real/busca-resolucao.mjs b/summa-nativo/tauri/casca-real/busca-resolucao.mjs
new file mode 100644
index 00000000..8c2a43ae
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-resolucao.mjs
@@ -0,0 +1,211 @@
+// @ts-check
+/* Busca de estudos — resolução de destino fiel à 1.5.3 (`search.cjs:387-459`):
+   relê Caderno e anotações do disco, chama as fontes extras do porte e
+   redescobre conversas, materiais, PDFs e laterais pelo corpus vivo. */
+
+/**
+ * Cria o resolvedor de IDs da busca de estudos.
+ * @param {{caminhos: Record<string, any>,
+ *   rotulosFontes: Record<string, any>,
+ *   fontesExtras: Array<Record<string, any>>,
+ *   erros: Record<string, string>,
+ *   normalizarNotas?: (itens: unknown[]) => any[],
+ *   refs: Map<string, any>}} entrada
+ * @returns {{resolve: Function}}
+ */
+export function criarBuscaResolucao({
+  caminhos,
+  rotulosFontes,
+  fontesExtras,
+  erros,
+  normalizarNotas,
+  refs,
+}) {
+  const {
+    plain,
+    text,
+    whole,
+    nomeBase,
+    chaveArquivo,
+    chaveMaterial,
+    chaveRevisao,
+    lerEstudo,
+  } = caminhos;
+  const {gather, cursosParaBusca} = rotulosFontes;
+  const FREE = 'mesa-free';
+
+  function parseId(id) {
+    const parts = text(id, 400).split(':');
+    if (parts.length < 2 || !parts[1]) return null;
+    return {
+      prefix: parts[0],
+      key: parts[1],
+      index: whole(parts[2]),
+      page: whole(parts[2]),
+    };
+  }
+
+  function courseScopeAuthorized(scope, courses) {
+    const id = text(scope, 200);
+    if (!id || id.startsWith('free:') || id === 'mesa-free') return true;
+    return new Set(courses.map((c) => c.id)).has(id);
+  }
+
+  async function resolverNota(parsed, courses) {
+    const texto = await lerEstudo('pdf-notes.json');
+    let store = {};
+    try {
+      const v = JSON.parse(texto || '{}');
+      if (plain(v)) store = v;
+    } catch {
+      store = {};
+    }
+    for (const [scope, items] of Object.entries(store)) {
+      const lista = normalizarNotas ? normalizarNotas(items) : Array.isArray(items) ? items : [];
+      for (const one of lista) {
+        if (!plain(one) || one.id !== parsed.key) continue;
+        if (!courseScopeAuthorized(scope, courses)) {
+          return {ok: false, error: erros.searchUnauthorized || 'O resultado saiu da biblioteca autorizada.'};
+        }
+        const ref = plain(one.ref) ? one.ref : {};
+        return {
+          ok: true,
+          kind: 'note',
+          id: one.id,
+          scope,
+          page: whole(ref.page),
+          name: text(ref.name, 4096),
+          path: text(ref.path, 4096),
+          quote: text(one.quote, 4096),
+          note: text(one.note, 4096),
+          noteKind: one.kind === 'duvida' ? 'duvida' : 'nota',
+        };
+      }
+    }
+    return {ok: false, error: erros.searchNoteMissing || 'Anotação não encontrada.'};
+  }
+
+  async function resolverReview(parsed, courses) {
+    const texto = await lerEstudo('review.json');
+    let store = null;
+    try {
+      store = JSON.parse(texto || 'null');
+      if (!plain(store)) store = null;
+    } catch {
+      store = null;
+    }
+    for (const [courseId, items] of Object.entries(store || {})) {
+      for (const item of Array.isArray(items) ? items : []) {
+        const question = text(item?.question, 400);
+        const ref = plain(item?.ref) ? item.ref : {};
+        const page = Math.max(1, whole(ref.page));
+        const file = text(ref.path, 4096);
+        if (chaveRevisao(courseId, question, file, page) !== parsed.key) continue;
+        if (!courseScopeAuthorized(courseId, courses)) {
+          return {ok: false, error: erros.searchUnauthorized || 'O resultado saiu da biblioteca autorizada.'};
+        }
+        return {
+          ok: true,
+          kind: 'review',
+          courseId,
+          page,
+          name: text(ref.name, 200),
+          path: file,
+          question,
+        };
+      }
+    }
+    return {ok: false, error: erros.searchReviewMissing || 'Item do Caderno não encontrado.'};
+  }
+
+  async function resolve(id) {
+    const parsed = parseId(id);
+    const unknown = erros.searchUnknown || 'Resultado não reconhecido.';
+    const unauthorized = erros.searchUnauthorized || 'O resultado saiu da biblioteca autorizada.';
+    if (!parsed) return {ok: false, error: unknown};
+    const courses = await cursosParaBusca();
+    for (const extra of fontesExtras) {
+      const resolvido = await extra.resolver?.(id, parsed, {courses, refs});
+      if (resolvido) return resolvido;
+    }
+    if (parsed.prefix === 'nt') return resolverNota(parsed, courses);
+    if (parsed.prefix === 'rv') return resolverReview(parsed, courses);
+    const {candidates} = await gather(courses);
+    for (const candidate of candidates) {
+      if (parsed.prefix === 'fr' && candidate.kind === 'free' && candidate.sessionId === parsed.key) {
+        return {
+          ok: true,
+          kind: 'free',
+          sessionId: candidate.sessionId,
+          title: candidate.title,
+          chatId: candidate.chat?.id || '',
+        };
+      }
+      if (candidate.kind === 'material') {
+        if (chaveMaterial(candidate.courseId, candidate.title) === parsed.key) {
+          return {
+            ok: true,
+            kind: 'material',
+            courseId: candidate.courseId,
+            courseName: candidate.courseName,
+            name: candidate.title,
+            path: '',
+          };
+        }
+        const names = candidate.names || [];
+        const pdf = names.find((one) => chaveMaterial(candidate.courseId, one.relativePath) === parsed.key);
+        const legacy = names.filter((one) => chaveMaterial(candidate.courseId, one.name) === parsed.key);
+        const target = pdf || (legacy.length === 1 ? legacy[0] : null);
+        if (target) {
+          return {
+            ok: true,
+            kind: 'material',
+            courseId: candidate.courseId,
+            courseName: candidate.courseName,
+            name: target.name,
+            path: target.path,
+          };
+        }
+        continue;
+      }
+      if (chaveArquivo(candidate.file) !== parsed.key) continue;
+      if (parsed.prefix === 'pd' && candidate.kind === 'pdf') {
+        return {
+          ok: true,
+          kind: 'pdf',
+          path: candidate.file,
+          name: candidate.materialName || nomeBase(candidate.file),
+          page: Math.max(1, parsed.page),
+          courseId: candidate.courseId,
+          scope: candidate.scope,
+        };
+      }
+      if (parsed.prefix === 'cv' && (candidate.kind === 'pi' || candidate.kind === 'claude')) {
+        return {
+          ok: true,
+          kind: 'conversation',
+          engine: candidate.kind === 'pi' ? 'pi' : 'claude',
+          sessionPath: candidate.file,
+          courseId: candidate.courseId,
+          scope: candidate.scope,
+          messageIndex: Math.max(0, parsed.index),
+          title: candidate.title,
+          chatId: candidate.chat?.id || '',
+        };
+      }
+      if (parsed.prefix === 'sc' && candidate.kind === 'sidechat') {
+        return {
+          ok: true,
+          kind: 'sidechat',
+          sessionPath: candidate.file,
+          courseId: candidate.courseId,
+          messageIndex: Math.max(0, parsed.index),
+          title: candidate.title,
+        };
+      }
+    }
+    return {ok: false, error: unauthorized};
+  }
+
+  return {resolve};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs b/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
new file mode 100644
index 00000000..3a2adfdf
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
@@ -0,0 +1,391 @@
+// @ts-check
+/* Busca de estudos — rótulos da biblioteca de conversas e candidatos por fonte
+   (`search-sources.cjs:121-469`). As fontes próprias do porte entram pela lista
+   `fontesExtras`, sem este módulo conhecer os tipos delas. */
+import {analisarConversaNativa} from './loja-conversa.mjs';
+
+/**
+ * Monta os rótulos (`chat-library.json`) e coleta os candidatos da 1.5.3.
+ * @param {{caminhos: Record<string, any>,
+ *   deps: Record<string, any>,
+ *   invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
+ *   opcoes: Record<string, any>,
+ *   fontesExtras: Array<Record<string, any>>}} entrada
+ * @returns {{carregarRotulos: Function, labelFor: Function, chatFields: Function,
+ *   cursosParaBusca: Function, gather: Function}}
+ */
+export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes, fontesExtras}) {
+  const {
+    MAX_TITLE,
+    plain,
+    text,
+    whole,
+    dirCasca,
+    caminhoAbsoluto,
+    juntarCaminho,
+    nomeBase,
+    caminhoRelativo,
+    resolverCaminho,
+    sha1Hex,
+    sha256Hex,
+    estatisticaArquivo,
+    lerEstudo,
+    lerConversa: lerConversaTexto,
+  } = caminhos;
+  const FREE = 'mesa-free';
+  const PDF_RE = /\.pdf$/i;
+  const NATIVE_RE = /^(?:claude|opencode)-[0-9a-f-]{36}\.json$/;
+  const CHAT_ID_RE = /^chat-[a-f0-9]{32}$/;
+  const FREE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
+
+  async function lerDescritorConversa(nome) {
+    const texto = await lerConversaTexto(nome);
+    return typeof texto === 'string' ? analisarConversaNativa(texto, nome) : null;
+  }
+
+  async function carregarRotulos() {
+    const byKey = new Map();
+    const byRel = new Map();
+    const texto = await lerEstudo('chat-library.json');
+    if (texto === null || new TextEncoder().encode(texto).length > 2 * 1024 * 1024) {
+      return {byKey, byRel};
+    }
+    let raw;
+    try {
+      raw = JSON.parse(texto);
+    } catch {
+      return {byKey, byRel};
+    }
+    if (!plain(raw) || raw.version !== 1 || !plain(raw.items)) return {byKey, byRel};
+    const entries = Object.entries(raw.items);
+    if (entries.length > 10000) return {byKey, byRel};
+    for (const [key, value] of entries) {
+      let parts;
+      try {
+        parts = JSON.parse(key);
+      } catch {
+        continue;
+      }
+      const partsOk = Array.isArray(parts) && parts.length === 2 && typeof parts[0] === 'string' && typeof parts[1] === 'string';
+      if (!partsOk) continue;
+      const title = text(value?.title, MAX_TITLE);
+      const topic = text(value?.topic, 80);
+      const favorite = value?.favorite === true;
+      if (!title && !topic && !favorite) continue;
+      const id = `chat-${(await sha256Hex(key)).slice(0, 32)}`;
+      const label = {id, rel: parts[1], title, topic, favorite};
+      byKey.set(`${parts[0]}\u0000${parts[1]}`, label);
+      if (parts[1].startsWith('/') || /^[A-Za-z]:[\\/]/.test(parts[1])) {
+        byKey.set(`${parts[0]}\u0000${resolverCaminho(parts[1])}`, label);
+      }
+      byRel.set(parts[1], byRel.has(parts[1]) ? null : label);
+    }
+    return {byKey, byRel};
+  }
+
+  function labelFor(store, file, courseId) {
+    if (!store || !file) return null;
+    const rel = caminhoRelativo(dirCasca(), file);
+    if (!rel || rel.startsWith('..') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
+    const prefixo = `${courseId || ''}\u0000`;
+    return store.byKey.get(prefixo + rel)
+      || store.byKey.get(prefixo + resolverCaminho(file))
+      || store.byKey.get(prefixo + file)
+      || store.byRel.get(rel)
+      || null;
+  }
+
+  const chatFields = (chat) => ({
+    chatId: chat && CHAT_ID_RE.test(String(chat.id || '')) ? chat.id : '',
+    topic: chat ? text(chat.topic, 80) : '',
+    favorite: chat?.favorite === true,
+  });
+
+  async function cursosParaBusca() {
+    let raw = [];
+    if (typeof opcoes.cursos === 'function') {
+      try {
+        raw = await opcoes.cursos();
+      } catch {
+        raw = [];
+      }
+    }
+    if (!Array.isArray(raw)) raw = [];
+    if (!raw.some((c) => c?.id === FREE)) raw = [{id: FREE, name: 'Livre', path: ''}, ...raw];
+    if (!raw.some((c) => c?.id && c.id !== FREE)) {
+      const atual = opcoes.cursoAtual?.() || {};
+      if (atual.id && atual.id !== FREE) {
+        raw.push({id: atual.id, name: atual.name || atual.id, path: atual.pastaCurso || ''});
+      }
+    }
+    const out = [];
+    const seen = new Set();
+    for (const one of raw) {
+      if (!plain(one)) continue;
+      const id = text(one.id, 200);
+      const name = text(one.name, 200) || id;
+      if (!id || seen.has(id)) continue;
+      seen.add(id);
+      let dir = text(one.path, 4096);
+      if (!dir && id !== FREE) dir = juntarCaminho(dirCasca(), 'learning/Courses', id);
+      out.push({id, name, path: dir});
+    }
+    return out;
+  }
+
+  async function lerBiblioteca(curso) {
+    if (!curso.path) return [];
+    const fn = typeof deps.lerBibliotecaCurso === 'function'
+      ? deps.lerBibliotecaCurso
+      : deps.abrirDestino?.bibliotecaDoCurso;
+    if (typeof fn !== 'function') return [];
+    try {
+      const r = await fn(curso.path);
+      if (Array.isArray(r?.library)) return r.library;
+      return Array.isArray(r) ? r : [];
+    } catch {
+      return [];
+    }
+  }
+
+  async function lerRegistrosLivres() {
+    const fn = typeof deps.lerRegistrosLivres === 'function'
+      ? deps.lerRegistrosLivres
+      : deps.abrirDestino?.registrosLivres;
+    if (typeof fn !== 'function') return [];
+    try {
+      const r = await fn();
+      return Array.isArray(r) ? r : [];
+    } catch {
+      return [];
+    }
+  }
+
+  async function registrosLaterais() {
+    if (typeof deps.lerLaterais !== 'function') return [];
+    try {
+      const r = await deps.lerLaterais();
+      return Array.isArray(r) ? r : Object.values(r || {});
+    } catch {
+      return [];
+    }
+  }
+
+  async function candidatosConversas(candidates, labels, laterais, nativosLateral) {
+    let rels = [];
+    try {
+      const lista = await invoke('casca_legado_listar', {pasta: 'conversations'});
+      rels = Array.isArray(lista) ? lista : [];
+    } catch {
+      rels = [];
+    }
+    for (const rel of rels) {
+      if (typeof rel !== 'string' || rel.split('/').length !== 2) continue;
+      const base = rel.split('/').pop() || '';
+      if (!NATIVE_RE.test(base)) continue;
+      const file = juntarCaminho(dirCasca(), 'conversations', base);
+      if (nativosLateral.has(file)) continue;
+      const stats = await estatisticaArquivo(file);
+      if (!stats || !stats.isFile) continue;
+      const record = await lerDescritorConversa(base);
+      if (!record) continue;
+      const courseId = text(record.courseId, 200);
+      const one = {
+        file,
+        kind: 'claude',
+        source: 'conversa',
+        libraryCourseId: courseId,
+        scope: courseId === FREE || !courseId ? 'runtime' : 'course',
+        courseId,
+        engine: base.startsWith('claude-') ? 'claude' : 'opencode',
+        title: text(record.preview, MAX_TITLE),
+        when: whole(record.started),
+        messages: Array.isArray(record.messages) ? record.messages : [],
+        stats,
+      };
+      one.chat = labelFor(labels, file, courseId);
+      candidates.push(one);
+    }
+  }
+
+  async function candidatosLaterais(candidates, laterais) {
+    for (const lat of laterais) {
+      if (!plain(lat) || typeof lat.id !== 'string' || !lat.id) continue;
+      const fileName = typeof lat.fileName === 'string' && lat.fileName ? lat.fileName : `${lat.id}.json`;
+      const file = juntarCaminho(dirCasca(), 'sidechats', fileName);
+      const stats = await estatisticaArquivo(file);
+      const courseId = text(lat.courseId, 200);
+      const engine = ['pi', 'claude', 'opencode'].includes(lat.engine) ? lat.engine : 'pi';
+      const natPath = typeof lat.nativePath === 'string' && lat.nativePath
+        ? lat.nativePath
+        : typeof lat.claude === 'string' ? lat.claude : '';
+      let messages = [];
+      if (engine === 'pi') {
+        messages = Array.isArray(lat.messages) ? lat.messages : [];
+      } else if (natPath) {
+        const nativo = await lerDescritorConversa(nomeBase(natPath));
+        messages = Array.isArray(nativo?.messages) ? nativo.messages : [];
+      }
+      const piFile = typeof lat.session === 'string' && lat.session
+        ? lat.session
+        : juntarCaminho(dirCasca(), 'sidechats', `${lat.id}.jsonl`);
+      const fallbackFile = messages.length || engine !== 'pi' ? '' : piFile;
+      const sourceFile = engine !== 'pi' ? natPath : '';
+      const sigStat = sourceFile || fallbackFile
+        ? await estatisticaArquivo(caminhoAbsoluto(sourceFile || fallbackFile))
+        : null;
+      candidates.push({
+        file,
+        kind: 'sidechat',
+        source: 'lateral',
+        scope: courseId === FREE || !courseId ? 'runtime' : 'course',
+        courseId,
+        title: '',
+        when: whole(lat.updatedAt) || whole(lat.createdAt),
+        messages: messages.length ? messages : null,
+        fallbackFile,
+        sourceSig: sigStat ? `${Math.round(sigStat.mtimeMs)}:${sigStat.size}:` : '',
+        engine,
+        stats: stats || {mtimeMs: 0, size: 1, isFile: true},
+      });
+    }
+  }
+
+  async function candidatosArquivos(candidates) {
+    const arquivos = [
+      ['review.json', 'review', 'caderno', 'review.json'],
+      ['pdf-notes.json', 'notes', 'nota', 'pdf-notes.json'],
+    ];
+    for (const [nome, kind, source, arquivo] of arquivos) {
+      const texto = await lerEstudo(nome);
+      if (texto === null) continue;
+      let store = null;
+      try {
+        store = JSON.parse(texto);
+        if (!plain(store)) store = null;
+      } catch {
+        store = null;
+      }
+      candidates.push({
+        file: juntarCaminho(dirCasca(), arquivo),
+        kind,
+        source,
+        scope: 'runtime',
+        courseId: '',
+        title: '',
+        when: 0,
+        virtual: true,
+        store,
+        sigExtra: sha1Hex(texto),
+      });
+    }
+  }
+
+  async function candidatosLivres(candidates, labels) {
+    const livres = (await lerRegistrosLivres())
+      .filter((r) => plain(r) && FREE_ID_RE.test(String(r.id || '')));
+    for (const record of livres) {
+      const m = Array.isArray(record.materials) ? record.materials : [];
+      const materials = m
+        .map((mat) => ({name: text(mat?.name, 200), path: text(mat?.path, 4096)}))
+        .filter((mat) => mat.name && mat.path);
+      const sigMaterial = m.map((mat) => text(mat?.name, 200));
+      candidates.push({
+        file: juntarCaminho(dirCasca(), 'free', record.id, 'workspace.json'),
+        kind: 'free',
+        source: 'livre',
+        scope: 'free',
+        courseId: FREE,
+        chat: record.nativePath ? labelFor(labels, caminhoAbsoluto(record.nativePath), FREE) : null,
+        title: text(record.title, MAX_TITLE),
+        when: Date.parse(record.updatedAt) || 0,
+        sessionId: record.id,
+        materials,
+        record: {...record, materials: m},
+        virtual: true,
+        sigExtra: sha1Hex(JSON.stringify([record.title, record.draft, sigMaterial])),
+      });
+      for (const mat of m) {
+        const file = text(mat?.path, 4096);
+        if (!file || !PDF_RE.test(file)) continue;
+        const stats = await estatisticaArquivo(file);
+        if (!stats || !stats.isFile) continue;
+        candidates.push({
+          file: resolverCaminho(file),
+          kind: 'pdf',
+          source: 'pdf',
+          scope: 'free',
+          courseId: FREE,
+          courseName: '',
+          title: text(mat?.name, MAX_TITLE),
+          when: 0,
+          materialName: text(mat?.name, 200),
+          sessionId: record.id,
+          stats,
+        });
+      }
+    }
+  }
+
+  async function candidatosMaterias(candidates, courses) {
+    for (const course of courses) {
+      const pdfs = (await lerBiblioteca(course)).filter((p) => plain(p) && p.name && p.path);
+      const names = pdfs
+        .map((pdf) => ({
+          name: text(pdf.name, 200),
+          path: text(pdf.path, 4096),
+          relativePath: caminhoRelativo(course.path, pdf.path).split(/[\\/]/).join('/'),
+        }))
+        .filter((p) => p.name && p.path);
+      candidates.push({
+        file: `course:${course.id}`,
+        kind: 'material',
+        source: 'materia',
+        scope: 'course',
+        courseId: course.id,
+        courseName: course.name,
+        title: course.name,
+        when: 0,
+        names,
+      });
+      for (const pdf of pdfs) {
+        candidates.push({
+          file: resolverCaminho(String(pdf.path)),
+          kind: 'pdf',
+          source: 'pdf',
+          scope: 'course',
+          courseId: course.id,
+          courseName: course.name,
+          title: text(pdf.name, MAX_TITLE),
+          when: 0,
+          materialName: text(pdf.name, 200),
+        });
+      }
+    }
+  }
+
+  async function gather(courses) {
+    const labels = await carregarRotulos();
+    const laterais = await registrosLaterais();
+    const nativosLateral = new Set();
+    const candidates = [];
+    const curso = opcoes.cursoAtual?.() || {};
+    for (const lat of laterais) {
+      const nat = typeof lat?.nativePath === 'string'
+        ? lat.nativePath
+        : typeof lat?.claude === 'string' ? lat.claude : '';
+      if (nat) nativosLateral.add(caminhoAbsoluto(nat));
+    }
+    await candidatosConversas(candidates, labels, laterais, nativosLateral);
+    await candidatosLaterais(candidates, laterais);
+    await candidatosArquivos(candidates);
+    await candidatosLivres(candidates, labels);
+    await candidatosMaterias(candidates, courses);
+    for (const extra of fontesExtras) {
+      await extra.adicionarCandidatos?.({candidates, curso});
+    }
+    return {candidates};
+  }
+
+  return {carregarRotulos, labelFor, chatFields, cursosParaBusca, gather};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-texto-caminhos.mjs b/summa-nativo/tauri/casca-real/busca-texto-caminhos.mjs
new file mode 100644
index 00000000..492b068d
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-texto-caminhos.mjs
@@ -0,0 +1,241 @@
+// @ts-check
+/* Busca de estudos — texto, caminhos e hashes fiéis à 1.5.3
+   (`search-text.cjs:12-126`). Tudo fica dentro da fábrica para não colidir
+   com outros módulos embutidos no mesmo bloco clássico da casca. */
+
+/**
+ * Cria os auxiliares de dobra/casamento/trecho, caminhos nativos e leitura.
+ * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
+ *   nucleos: Record<string, any>,
+ *   deps?: Record<string, any>,
+ *   sha1Hex: (texto: string) => string}} opts
+ * @returns {Record<string, any>}
+ */
+export function criarBuscaTextoCaminhos(opts) {
+  const {invoke, nucleos, sha1Hex} = opts;
+  const deps = opts.deps || {};
+  const core = nucleos?.studysearch || {};
+  const MAX_DOCS = 400;
+  const MAX_DOC_CHARS = 4000;
+  const MAX_PDF_PAGES = 400;
+  const MAX_TITLE = 160;
+  const MAX_INDEX_BYTES = 24 * 1024 * 1024;
+  const MAX_FILE_BYTES = 8 * 1024 * 1024;
+  const MARK = /[\u0300-\u036f]/g;
+
+  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
+  const text = (v, max = 4096) => (typeof v === 'string' ? v.slice(0, max) : '');
+  const whole = (v) => {
+    const n = Number(v);
+    return Number.isFinite(n) ? Math.trunc(n) : 0;
+  };
+  const clip = (v) => String(v ?? '').slice(0, MAX_DOC_CHARS);
+
+  const rawDir = () => String(typeof deps.dirCasca === 'function' ? deps.dirCasca() : '');
+  const sep = () => {
+    const r = rawDir();
+    return r.includes('\\') && !r.includes('/') ? '\\' : '/';
+  };
+
+  /** Resolve `.`/`..` preservando o separador nativo da pasta da casca. */
+  function resolverCaminho(raw) {
+    const cru = String(raw || '').replace(/\\/g, '/');
+    let drive = '';
+    let resto = cru;
+    if (/^[A-Za-z]:/.test(cru)) {
+      drive = cru.slice(0, 2);
+      resto = cru.slice(2);
+      if (!resto.startsWith('/')) resto = '/' + resto;
+    }
+    const abs = !!drive || cru.startsWith('/');
+    const partes = [];
+    for (const seg of resto.split('/')) {
+      if (!seg || seg === '.') continue;
+      if (seg === '..') {
+        if (partes.length && partes[partes.length - 1] !== '..') partes.pop();
+        else if (!abs) partes.push('..');
+        continue;
+      }
+      partes.push(seg);
+    }
+    const s = sep();
+    return drive ? drive + s + partes.join(s) : (abs ? s : '') + partes.join(s);
+  }
+
+  const dirCasca = () => resolverCaminho(rawDir());
+
+  function caminhoAbsoluto(file) {
+    const cru = String(file || '');
+    if (cru.startsWith('/') || /^[A-Za-z]:[\\/]/.test(cru)) return resolverCaminho(cru);
+    return resolverCaminho(`${rawDir().replace(/[\\/]+$/, '')}/${cru}`);
+  }
+
+  const juntarCaminho = (...partes) => resolverCaminho(partes.map((p) => String(p || '')).join('/'));
+  const nomeBase = (file) => String(file || '').replace(/\\/g, '/').split('/').pop() || '';
+
+  function caminhoRelativo(base, file) {
+    const s = sep();
+    const div = (v) => resolverCaminho(v).split(/[\\/]/).filter(Boolean);
+    const b = div(base);
+    const f = div(file);
+    let i = 0;
+    while (i < b.length && i < f.length && b[i] === f[i]) i++;
+    return [...b.slice(i).map(() => '..'), ...f.slice(i)].join(s);
+  }
+
+  const chaveArquivo = (file) => sha1Hex(resolverCaminho(file)).slice(0, 20);
+  const chaveMaterial = (courseId, name) => sha1Hex(`${courseId}\u0000${name}`).slice(0, 20);
+  const chaveRevisao = (courseId, question, file, page) =>
+    sha1Hex(`${courseId}\u0000${question}\u0000${file}\u0000${page}`).slice(0, 20);
+
+  async function sha256Hex(value) {
+    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
+    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
+  }
+
+  /** Dobra por code point com mapa UTF-16 para recortar no texto original. */
+  function foldText(source) {
+    const input = String(source ?? '');
+    const map = [];
+    let folded = '';
+    let index = 0;
+    for (const ch of input) {
+      const piece = ch.normalize('NFD').replace(MARK, '').toLowerCase().normalize('NFD').replace(MARK, '');
+      for (let i = 0; i < piece.length; i++) {
+        folded += piece[i];
+        map.push(index);
+      }
+      index += ch.length;
+    }
+    return {folded, map};
+  }
+
+  const fold = (source) => foldText(source).folded;
+  const isHigh = (c) => c >= 0xd800 && c <= 0xdbff;
+  const isLow = (c) => c >= 0xdc00 && c <= 0xdfff;
+
+  function snippetOf(source, start, end) {
+    const input = String(source ?? '');
+    const len = input.length;
+    const matchLen = Math.max(0, end - start);
+    const budget = Math.max(0, Number(core.maxSnippetChars?.() ?? 160) - matchLen);
+    const before = Math.min(48, Math.floor(budget / 2));
+    const after = Math.max(0, budget - before);
+    let from = Math.max(0, start - before);
+    let to = Math.min(len, end + after);
+    if (from > 0 && from < len && isLow(input.charCodeAt(from)) && isHigh(input.charCodeAt(from - 1))) from -= 1;
+    if (to > 0 && to < len && isHigh(input.charCodeAt(to - 1)) && isLow(input.charCodeAt(to))) to += 1;
+    const body = input.slice(from, to).replace(/\s+/g, ' ').trim() || input.slice(start, end);
+    if (core.clipText) return core.clipText(from > 0, to < len, body);
+    return `${from > 0 ? '…' : ''}${body}${to < len ? '…' : ''}`;
+  }
+
+  function findMatches(source, needle, limit) {
+    const input = String(source ?? '');
+    if (!input || !needle) return [];
+    const {folded, map} = foldText(input);
+    const out = [];
+    let at = 0;
+    while ((at = folded.indexOf(needle, at)) !== -1) {
+      const start = map[at];
+      if (start == null) break;
+      let end = at + needle.length < map.length ? map[at + needle.length] : input.length;
+      if (end <= start) end = start + ((input.codePointAt(start) || 0) > 0xffff ? 2 : 1);
+      if (end > input.length) end = input.length;
+      out.push({
+        index: start,
+        snippet: snippetOf(input, start, end),
+        startHit: at === 0,
+        wordHit: at === 0 || !/[a-z0-9]/.test(folded[at - 1] || ''),
+      });
+      if (out.length >= limit) break;
+      at += Math.max(1, needle.length);
+    }
+    return out;
+  }
+
+  function clampLimit(value) {
+    const n = Math.floor(Number(value));
+    const invalid = !Number.isFinite(n) || n < 1;
+    const over = n > Number(core.maxLimit?.() ?? 50);
+    const capped = Number.isFinite(n) ? Math.max(0, n) : 0;
+    if (core.clampLimit) return Number(core.clampLimit(invalid, over, capped));
+    return invalid ? 30 : over ? 50 : n;
+  }
+
+  async function estatisticaArquivo(file) {
+    try {
+      const st = typeof deps.estatistica === 'function'
+        ? await deps.estatistica(file)
+        : await invoke('casca_stat_simples', {caminho: file});
+      if (!st) return null;
+      return {
+        mtimeMs: whole(st.mtimeMs ?? st.mtime_ms),
+        size: whole(st.size ?? st.tamanho),
+        isFile: st.isFile !== false && st.ehArquivo !== false,
+      };
+    } catch {
+      return null;
+    }
+  }
+
+  async function lerEstudo(nome) {
+    try {
+      const t = await invoke('casca_estudo_ler', {nome});
+      return typeof t === 'string' ? t : null;
+    } catch {
+      return null;
+    }
+  }
+
+  async function lerLegado(rel) {
+    try {
+      const t = await invoke('casca_legado_ler', {relativo: rel});
+      return typeof t === 'string' ? t : null;
+    } catch {
+      return null;
+    }
+  }
+
+  async function lerConversa(nome) {
+    try {
+      const t = await invoke('casca_conversa_ler', {nome});
+      return typeof t === 'string' ? t : null;
+    } catch {
+      return null;
+    }
+  }
+
+  return {
+    MAX_DOCS,
+    MAX_DOC_CHARS,
+    MAX_PDF_PAGES,
+    MAX_TITLE,
+    MAX_INDEX_BYTES,
+    MAX_FILE_BYTES,
+    plain,
+    text,
+    whole,
+    clip,
+    dirCasca,
+    resolverCaminho,
+    caminhoAbsoluto,
+    juntarCaminho,
+    nomeBase,
+    caminhoRelativo,
+    chaveArquivo,
+    chaveMaterial,
+    chaveRevisao,
+    sha1Hex,
+    sha256Hex,
+    foldText,
+    fold,
+    snippetOf,
+    findMatches,
+    clampLimit,
+    estatisticaArquivo,
+    lerEstudo,
+    lerLegado,
+    lerConversa,
+  };
+}
diff --git a/summa-nativo/tauri/casca-real/estudo-shim.mjs b/summa-nativo/tauri/casca-real/estudo-shim.mjs
index 4d72d7b3..47408173 100644
--- a/summa-nativo/tauri/casca-real/estudo-shim.mjs
+++ b/summa-nativo/tauri/casca-real/estudo-shim.mjs
@@ -13,6 +13,7 @@
    formato e erros são os do host; o texto é o do fake. */
 import {sanitizeStudyPlan} from './src/study/study-plan.mjs';
 import {criarAberturaResultadoBusca, textoAberturaEstudo} from './abrir-promovida-estudo.mjs';
+import {criarBuscaFontes} from './busca-fontes-shim.mjs';

 /** @type {any} */
 const sha1Hex = (texto) => {
@@ -138,6 +139,7 @@ const MSG = {
   searchUnknown: 'Resultado não reconhecido.',
   searchUnauthorized: 'O resultado saiu da biblioteca autorizada.',
   searchNoteMissing: 'Anotação não encontrada.',
+  searchReviewMissing: 'Item do Caderno não encontrado.',
   searchNotebookHidden: {
     en: 'The Notebook tab is hidden. Show it in Settings to open this note.',
     'pt-BR': 'A aba Caderno está oculta. Mostre-a nos Ajustes para abrir esta nota.',
@@ -1052,193 +1054,27 @@ function criarMetodosEstudo(deps) {
     return {ok: true, items: await lerItensReview((deps.cursoAtual?.() || {}).id)};
   }

-  /* ---- busca: corpus isolado semeado (DECISÃO B.7 nº 5) ---- */
-
-  const FONTES_BUSCA = ['conversa', 'lateral', 'livre', 'material', 'pdf', 'caderno', 'nota'];
-  const foldBusca = (s) => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
-  const snippetDe = (texto, at, fim) => {
-    const inicio = Math.max(0, at - 60);
-    const alvo = Math.min(texto.length, fim + 60);
-    return `${inicio > 0 ? '…' : ''}${texto.slice(inicio, alvo).replace(/\s+/g, ' ').trim()}${alvo < texto.length ? '…' : ''}`;
-  };
-
-  /* O envelope de contexto do chat lateral é digest do principal: fica FORA
-     do índice para o mesmo texto não aparecer duas vezes
-     (`stripContextEnvelope` fiel, search-sources.cjs:79-84). */
-  const FIM_CONTEXTO_LATERAL = '\n[Fim do contexto do chat lateral]\n\n';
-  const semEnvelopeLateral = (corpo) => {
-    if (!corpo.startsWith('[Contexto do chat lateral]')) return corpo;
-    const at = corpo.indexOf(FIM_CONTEXTO_LATERAL);
-    return at === -1 ? corpo : corpo.slice(at + FIM_CONTEXTO_LATERAL.length);
-  };
-
-  /* `docsFromMessages` fiel (search-sources.cjs:48-72): só fala user/assistant
-     com parte de texto; o envelope do lateral sai da fala do usuário. */
-  function docsDeMensagens(mensagens) {
-    const docs = [];
-    for (const mensagem of Array.isArray(mensagens) ? mensagens : []) {
-      if (!ehObjetoB7(mensagem)) continue;
-      const role = mensagem.role === 'user' ? 'user' : mensagem.role === 'assistant' ? 'assistant' : '';
-      if (!role) continue;
-      let corpo = '';
-      if (typeof mensagem.content === 'string') corpo = mensagem.content;
-      else if (Array.isArray(mensagem.content)) {
-        for (const parte of mensagem.content) {
-          if (ehObjetoB7(parte) && parte.type === 'text' && typeof parte.text === 'string') corpo += (corpo ? '\n' : '') + parte.text;
-        }
-      }
-      if (!corpo.trim()) continue;
-      if (role === 'user') corpo = semEnvelopeLateral(corpo);
-      docs.push({i: docs.length, role, text: corpo.slice(0, 4000), when: Number(mensagem.timestamp) || 0});
-    }
-    return docs;
-  }
+  /* ---- busca: fonte fiel 1.5.3 sobre o I/O do porte (busca-fontes-shim.mjs) ---- */

+  const buscaFontes = criarBuscaFontes({
+    invoke, nucleos, agora, sha1Hex, deps, erros: MSG,
+    cursoAtual: () => deps.cursoAtual?.() || {},
+    normalizarNotas: normalizarListaNotas,
+    courseNotesList,
+    courseNotesRead,
+    cursos: deps.cursosBusca,
+  });
+  const refsBusca = buscaFontes.refs;
+  const studySearch = (payload = {}) => buscaFontes.search(payload);
+  const studySearchCatalog = () => buscaFontes.catalog();
+  const studySearchResolve = (payload = {}) => buscaFontes.resolve(typeof payload?.id === 'string' ? payload.id : '');
   async function corpusBusca() {
-    const curso = deps.cursoAtual?.() || {};
-    const docs = [];
-    /* Livro sintético: blocos de texto do índice isolado. */
-    if (deps.lerIndiceLivroTexto) {
-      for (const bloco of await deps.lerIndiceLivroTexto()) {
-        docs.push({
-          prefixo: 'md', source: 'material', kind: 'material', courseId: curso.id || '', courseName: curso.name || '',
-          title: bloco.titulo, text: bloco.texto, page: bloco.pagina, when: 0, fileName: bloco.titulo,
-          openable: true, ref: bloco.ref,
-        });
-      }
-    }
-    const courseId = cursoNotasId();
-    const notas = await courseNotesList(courseId).catch(() => []);
-    for (const nota of notas || []) {
-      const lida = await courseNotesRead({courseId, rel: nota.rel}).catch(() => null);
-      if (lida?.content) {
-        docs.push({
-          prefixo: 'nc', source: 'nota', kind: 'note', courseId, courseName: curso.name || '',
-          title: lida.title, text: lida.content, page: 0, when: Math.floor(lida.mtime || 0), fileName: `${lida.title}.md`,
-          openable: true, ref: {courseId, rel: lida.rel},
-        });
-      }
-    }
-    /* Anotações do leitor. */
-    const key = await escopoAtual();
-    const {store} = await lerNotasStore();
-    for (const item of notasDoEscopo(store, key).items) {
-      docs.push({
-        prefixo: 'nt', source: 'nota', kind: 'note', courseId: curso.id || '', courseName: curso.name || '',
-        title: item.quote || item.note, text: `${item.quote}\n${item.note}`, page: item.ref.page,
-        when: item.updatedAt || item.createdAt || 0, fileName: item.ref.name, openable: true,
-        ref: {name: item.ref.name, page: item.ref.page, path: item.ref.path, quote: item.quote, note: item.note, noteKind: item.kind, id: item.id, scope: key},
-      });
-    }
-    /* Chats laterais (`sidechatCandidates` fiel, search-sources.cjs:239-259):
-       o texto vem do descritor nativo da conversa do lateral — `messages` do
-       descritor lateral é eco parcial e não serve de fonte (#136). */
-    if (typeof deps.lerLaterais === 'function') {
-      const dirCasca = typeof deps.dirCasca === 'function' ? String(deps.dirCasca() || '').replace(/\/+$/, '') : '';
-      const prefixoLateral = dirCasca ? dirCasca + '/' : '';
-      for (const lateral of await deps.lerLaterais()) {
-        if (!lateral || typeof lateral.id !== 'string' || !lateral.id) continue;
-        let mensagens = [];
-        if (typeof lateral.nativePath === 'string' && lateral.nativePath) {
-          const nome = lateral.nativePath.replace(/\\/g, '/').split('/').pop() || '';
-          try {
-            const texto = nome ? await invoke('casca_conversa_ler', {nome}) : null;
-            const nativo = typeof texto === 'string' ? JSON.parse(texto) : null;
-            mensagens = Array.isArray(nativo?.messages) ? nativo.messages : [];
-          } catch { mensagens = []; }
-        } else if (lateral.engine === 'pi') {
-          mensagens = Array.isArray(lateral.messages) ? lateral.messages : [];
-        }
-        for (const doc of docsDeMensagens(mensagens)) {
-          docs.push({
-            prefixo: 'sc', source: 'lateral', kind: 'sidechat', courseId: lateral.courseId || '', courseName: '',
-            title: '', text: doc.text, page: 0, when: doc.when, fileName: '', openable: true, role: doc.role,
-            ref: {
-              sidechat: true, id: lateral.id, messageIndex: doc.i, title: '',
-              sessionPath: prefixoLateral + 'sidechats/' + lateral.id + '.json',
-              courseId: lateral.courseId || '',
-            },
-          });
-        }
-      }
-    }
-    /* Itens do Caderno de revisão. */
-    for (const item of await lerItensReview(curso.id)) {
-      docs.push({
-        prefixo: 'rv', source: 'caderno', kind: 'review', courseId: curso.id || '', courseName: curso.name || '',
-        title: item.question, text: `${item.question}\n${item.attempt}\n${item.difficulty}`, page: item.ref.page,
-        when: 0, fileName: item.ref.name, openable: true,
-        ref: {name: item.ref.name, page: item.ref.page, path: item.ref.path, question: item.question, courseId: curso.id},
-      });
-    }
-    return docs;
-  }
-
-  const refsBusca = new Map();
-
-  async function studySearch(payload = {}) {
-    const inicio = agora();
-    const query = typeof payload.query === 'string' ? payload.query.trim().slice(0, Number(searchCore.maxQueryChars())) : '';
-    const curso = deps.cursoAtual?.() || {};
-    const fontesPedidas = Array.isArray(payload.scope?.sources) ? payload.scope.sources : FONTES_BUSCA;
-    const fontes = FONTES_BUSCA.filter((f) => fontesPedidas.includes(f));
-    const limite = Math.min(Math.max(1, Number(payload.limit) || 40), 100);
-    const resultado = {
-      query, limit: limite, sources: fontes,
-      courses: curso.id ? [{id: curso.id, name: curso.name || ''}] : [],
-      hits: [], truncated: false,
-      skipped: {large: 0, errors: 0, files: 0},
-      index: {reused: 0, added: 0, removed: 0, total: 0, incomplete: false},
-      ms: 0,
-    };
-    if (query.length < Number(searchCore.minQueryChars())) {
-      resultado.short = true;
-      resultado.ms = agora() - inicio;
-      return resultado;
-    }
-    const needle = foldBusca(query);
-    const docs = (await corpusBusca()).filter((doc) => fontes.includes(doc.source));
-    const hits = [];
-    for (const doc of docs) {
-      const alvoTitulo = foldBusca(doc.title);
-      const alvoTexto = foldBusca(doc.text);
-      const atTitulo = alvoTitulo.indexOf(needle);
-      const atTexto = alvoTexto.indexOf(needle);
-      if (atTitulo < 0 && atTexto < 0) continue;
-      const at = atTexto >= 0 ? atTexto : atTitulo;
-      const count = atTexto >= 0 ? alvoTexto.split(needle).length - 1 : 1;
-      const wordHit = atTexto > 0 && /\s/.test(String(doc.text[atTexto - 1] || ' '));
-      const rank = searchCore.best(atTitulo >= 0, atTexto === 0, wordHit);
-      hits.push({
-        id: `${doc.prefixo}:${sha1Hex(`${doc.ref?.id || doc.title}\u0000${doc.page}\u0000${doc.text.slice(0, 120)}`).slice(0, 32)}`,
-        source: doc.source, sourceLabel: doc.source === 'nota' ? 'Anotação' : doc.source === 'caderno' ? 'Caderno de revisão' : doc.source === 'lateral' ? 'Chat lateral' : 'Material',
-        kind: doc.kind, title: doc.title, topic: '', favorite: false, chatId: '',
-        openable: doc.openable, courseId: doc.courseId, courseName: doc.courseName,
-        role: doc.role || '', page: doc.page || 0, fileName: doc.fileName || '', path: '',
-        when: doc.when || 0, snippet: snippetDe(atTexto >= 0 ? doc.text : doc.title, at, at + query.length),
-        rank: {RankTitle: 'titulo', RankStart: 'inicio', RankWord: 'palavra', RankAny: 'qualquer'}[rank?.$] || 'qualquer', count,
-        _peso: Number(searchCore.rankWeight(rank)),
-      });
-      doc._refBusca = doc.ref;
-      hits[hits.length - 1]._ref = doc.ref;
-    }
-    hits.sort((a, b) => (b._peso - a._peso) || (b.count - a.count) || (b.when - a.when) || a.id.localeCompare(b.id));
-    const cortados = hits.slice(0, limite);
-    resultado.truncated = hits.length > limite;
-    resultado.hits = cortados.map(({_peso, _ref, ...resto}) => resto);
-    for (const hit of cortados) refsBusca.set(hit.id, hit._ref);
-    resultado.ms = agora() - inicio;
-    resultado.index.total = docs.length;
-    resultado.index.added = docs.length;
-    return resultado;
-  }
-
-  async function studySearchCatalog() {
-    const curso = deps.cursoAtual?.() || {};
-    return {
-      sources: FONTES_BUSCA.map((key) => ({key, label: key === 'nota' ? 'Anotação' : key === 'caderno' ? 'Caderno de revisão' : key === 'material' ? 'Material' : key === 'pdf' ? 'PDF' : key === 'lateral' ? 'Chat lateral' : key})),
-      courses: curso.id ? [{id: curso.id, name: curso.name || ''}] : [],
-    };
+    const {candidates} = await buscaFontes.gather(await buscaFontes.cursosParaBusca());
+    return candidates.map((candidato) => ({
+      source: candidato.source, kind: candidato.kind, courseId: candidato.courseId || '',
+      courseName: candidato.courseName || '', title: candidato.title || '', text: candidato.record?.draft || candidato.note?.content || candidato.bookText || '',
+      page: candidato.bookPage || 0, when: candidato.when || 0, openable: true, ref: candidato.bookRef || null,
+    }));
   }

   async function studySearchOpen(id) {
@@ -1273,40 +1109,6 @@ function criarMetodosEstudo(deps) {
     });
   }

-  async function studySearchResolve(payload = {}) {
-    const id = typeof payload.id === 'string' ? payload.id : '';
-    if (refsBusca.has(id)) {
-      const ref = refsBusca.get(id);
-      if (ref.sidechat === true) {
-        return {ok: true, kind: 'sidechat', sessionPath: ref.sessionPath, courseId: ref.courseId, messageIndex: ref.messageIndex, title: ref.title || ''};
-      }
-      if (ref.rel) {
-        const lida = await courseNotesRead(ref).catch(() => null);
-        if (!lida) return {ok: false, error: MSG.searchNoteMissing};
-        return {ok: true, kind: 'curso', courseId: ref.courseId, rel: lida.rel, title: lida.title, page: 0, name: lida.title};
-      }
-      if (ref.id && ref.quote !== undefined && ref.question === undefined) {
-        return {ok: true, kind: 'note', id: ref.id, scope: ref.scope, page: ref.page, name: ref.name, path: ref.path, quote: ref.quote, note: ref.note, noteKind: ref.noteKind};
-      }
-      if (ref.question !== undefined) {
-        return {ok: true, kind: 'review', courseId: ref.courseId, page: ref.page, name: ref.name, path: ref.path, question: ref.question};
-      }
-      return {ok: true, kind: 'livro', livroId: ref.livroId, pagina: ref.pagina, passo: ref.passo, name: ref.name || ''};
-    }
-    const [prefixo, chave] = id.split(':', 2);
-    if (!prefixo || !chave) return {ok: false, error: MSG.searchUnknown};
-    /* Rebusca no corpus vivo: o id sobrevive à tela envelhecida. */
-    const docs = await corpusBusca();
-    for (const doc of docs) {
-      const candidato = `${doc.prefixo}:${sha1Hex(`${doc.ref?.id || doc.title}\u0000${doc.page}\u0000${doc.text.slice(0, 120)}`).slice(0, 32)}`;
-      if (candidato === id) {
-        refsBusca.set(id, doc.ref);
-        return studySearchResolve({id});
-      }
-    }
-    return {ok: false, error: MSG.searchUnknown};
-  }
-
   /* ---- estatísticas: porta de statistics.cjs (núcleo studystats) ---- */

   const BOOT_ESTUDO = {id: uuid(), at: agora()};
diff --git a/summa-nativo/tauri/casca-real/loja-lateral.mjs b/summa-nativo/tauri/casca-real/loja-lateral.mjs
index 262c0f7d..3fe627f4 100644
--- a/summa-nativo/tauri/casca-real/loja-lateral.mjs
+++ b/summa-nativo/tauri/casca-real/loja-lateral.mjs
@@ -107,6 +107,39 @@ export async function lerLojaLateral(invoke, {dirCasca = ''} = {}) {
   return {mapping, descriptors, temIndice};
 }

+/**
+ * Descritores laterais da busca como `sidechatRecords` fiel
+ * (`search-sources.cjs:176-192`): lê `sidechats/sc-*.json` e aceita o registro
+ * só por `schemaVersion: 1` e `engine` conhecido. Não exige `mainSession` nem
+ * o restante do descritor; quem valida o alvo ao abrir é o `readSidechatTarget`
+ * (`study-host.cjs:8-18`).
+ * @param {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke
+ * @returns {Promise<Array<Record<string, any>>>}
+ */
+export async function lerDescritoresLateraisBusca(invoke) {
+  /** @type {string[]} */
+  let nomes = [];
+  try {
+    const lista = await invoke('casca_lateral_listar');
+    if (Array.isArray(lista)) nomes = lista.filter((nome) => typeof nome === 'string');
+  } catch { nomes = []; }
+  /** @type {Array<Record<string, any>>} */
+  const out = [];
+  for (const nome of nomes) {
+    if (!LOJA_LATERAL_NOME_DESCRITOR_RE.test(nome)) continue;
+    let texto = null;
+    try { texto = await invoke('casca_lateral_ler', {nome}); } catch { texto = null; }
+    if (typeof texto !== 'string' || new TextEncoder().encode(texto).length > LOJA_LATERAL_MAX_BYTES) continue;
+    let record;
+    try { record = JSON.parse(texto); } catch { continue; }
+    if (!record || typeof record !== 'object' || Array.isArray(record)) continue;
+    if (record.schemaVersion !== 1 || !['pi', 'claude', 'opencode'].includes(record.engine)) continue;
+    const id = typeof record.id === 'string' && record.id ? record.id : nome.slice(0, -'.json'.length);
+    out.push({...record, id, fileName: nome});
+  }
+  return out;
+}
+
 /**
  * Existe `sidechats/sc-<uuid>.json` na loja viva? No disco real migrado o
  * lateral legado da 1.5.3 mora nesse mesmo caminho: a adoção lê sem regravar
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index e4920002..4cee85af 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -51,7 +51,7 @@ import {criarMetodosLivros} from './livros-shim.mjs';
 import {criarMetodosEstudo} from './estudo-shim.mjs';
 import {criarMetodosCartaoAtividades, criarRascunhosPreviaAtividade, montarDocumentoAtividade, normalizarSpecAtividade, sha256HexTexto} from './cartao-atividades-shim.mjs';
 import {criarMetodosPeca, erroPecaIdAusente, idAtividadeSeguro, mensagemErroPeca, validarEntradasVerPeca} from './peca-shim.mjs';
-import {criarLeitorPaginasPdf, renderizarPaginaPdf} from './pdfpagina-shim.mjs';
+import {criarLeitorPaginasPdf, renderizarPaginaPdf, textoDaPaginaPdf} from './pdfpagina-shim.mjs';
 import {lerPaginaCaderno, descomprimirGzipCaderno} from './caderno-shim.mjs';
 import {criarMedidorDePrevia} from './previsao-shim.mjs';
 import {criarHostPreviaMaterial} from './material-previa-shim.mjs';
@@ -105,7 +105,7 @@ import {instalarMenuAlt} from './menu-alt-shim.mjs';
 /* Abertura fiel de conversa Livre promovida (`session-library-host.cjs:62-81`)
    e de resultado da busca de estudo (`study-host.cjs:30-88`). */
 import {criarAberturaPromovida, criarLeitorAlvoLateral, textoAberturaEstudo} from './abrir-promovida-estudo.mjs';
-import {lerLojaLateral} from './loja-lateral.mjs';
+import {lerDescritoresLateraisBusca} from './loja-lateral.mjs';

 const parametros = new URLSearchParams(location.search);
 /* R5 (idioma virgem): sem idioma salvo, a fiel resolve do locale do sistema
@@ -3622,12 +3622,24 @@ function obterEstudoB7() {
     cadernoOculto: () => metodosConfig.configGuardadaAtual()?.desk?.notebookTab === false,
     afirmarRepouso: afirmarRepousoTutor,
     dirCasca: () => configCasca?.dir || '',
+    /* Fiação da busca fiel: todas as matérias visíveis + Livre (o `courses` do
+       main, main.cjs:269), biblioteca da matéria, sessões Livre e texto de PDF. */
+    cursosBusca: async () => {
+      const cfg = metodosConfig.configGuardadaAtual();
+      const ocultas = new Set(Array.isArray(cfg?.hiddenCourses) ? cfg.hiddenCourses : []);
+      const lista = (Array.isArray(cfg?.courses) ? cfg.courses : [])
+        .filter((/** @type {any} */ c) => c && c.id && !ocultas.has(c) && !ocultas.has(c.id) && !ocultas.has(c.path))
+        .map((/** @type {any} */ c) => ({id: String(c.id), name: String(c.name || c.id), path: String(c.path || '')}));
+      const ativo = cursoAtualB7();
+      const base = lista.length ? lista : (ativo.id ? [{id: ativo.id, name: ativo.name, path: ativo.pastaCurso || ''}] : []);
+      return [{id: ID_LIVRE, name: 'Livre', path: ''}, ...base.filter((c) => c.id !== ID_LIVRE)];
+    },
+    lerBibliotecaCurso: (/** @type {string} */ pasta) => metodosConfig.bibliotecaCursoConfig(pasta),
+    lerRegistrosLivres: () => livreSessoes.listar(),
+    lerTextoPdf: (/** @type {string} */ caminho, /** @type {any} */ candidato) => lerTextoPdfBusca(caminho, candidato),
     /* Chats laterais da loja fiel (`sidechats/sc-*.json`) para o corpus da
        busca (o `sidechatCandidates` fiel, `search-sources.cjs:239-259`). */
-    lerLaterais: async () => {
-      const loja = await lerLojaLateral(invoke, {dirCasca: configCasca?.dir || ''});
-      return Object.values(loja.descriptors);
-    },
+    lerLaterais: () => lerDescritoresLateraisBusca(invoke),
     abrirDestino: {
       idLivre: ID_LIVRE,
       idioma: idiomaUiNavegacao,
@@ -4457,6 +4469,35 @@ function urlsPdfjsExecutor() {
   };
 }

+/** Texto por página da busca de estudos: reusa o pdf.js e o texto da página do
+ * leitor (`textoDaPaginaPdf`), com o mesmo formato do `defaultPdfText` fiel
+ * (páginas `{page,text}`, texto colapsado e título dos metadados). */
+async function lerTextoPdfBusca(caminho) {
+  const pdfjs = await carregarPdfjsExecutor();
+  const bytes = bytesB64Executor(await invoke('ler_pdf', {caminho}));
+  const loading = pdfjs.getDocument({data: bytes, isEvalSupported: false, useSystemFonts: false, verbosity: 0, fontExtraProperties: true, ...urlsPdfjsExecutor()});
+  try {
+    const doc = await loading.promise;
+    try {
+      const meta = await doc.getMetadata().catch(() => null);
+      const title = String(meta?.info?.Title || '').trim().slice(0, 160);
+      const pages = [];
+      const total = Math.min(doc.numPages, 400);
+      for (let number = 1; number <= total; number++) {
+        const page = await doc.getPage(number);
+        const content = await page.getTextContent();
+        const body = textoDaPaginaPdf(content.items).replace(/\s+/g, ' ').trim();
+        if (body) pages.push({page: number, text: body});
+        try { page.cleanup(); } catch { /* página descartável */ }
+      }
+      return {pages, title};
+    } finally { try { await doc.destroy?.(); } catch { /* já destruído */ } }
+  } catch (erro) {
+    try { await loading.destroy?.(); } catch { /* já destruído */ }
+    throw erro;
+  }
+}
+
 /**
  * Páginas do PDF para o `attachChatPDF` (R4): o equivalente porte do
  * `pdfPageReader.count` fiel (pdf.js abrindo o arquivo já validado em
diff --git a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
index 37dd9ab5..2e00e006 100644
--- a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
+++ b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
@@ -61,6 +61,13 @@ const MODULOS_EMBUTIDOS = [
   'line-height-normal-gerado.mjs',
   'livros-shim.mjs',
   'abrir-promovida-estudo.mjs',
+  'busca-texto-caminhos.mjs',
+  'busca-rotulos-fontes.mjs',
+  'busca-extracao.mjs',
+  'busca-fontes-porte.mjs',
+  'busca-consulta.mjs',
+  'busca-resolucao.mjs',
+  'busca-fontes-shim.mjs',
   'estudo-shim.mjs',
   'cartao-atividades-shim.mjs',
   'peca-shim.mjs',
@@ -188,7 +195,7 @@ const prefixos = [

 const corpo = lerNormalizado(fonte)
   .replace(/^\/\/ @ts-check\n/, '')
-  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
+  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|busca-texto-caminhos|busca-rotulos-fontes|busca-extracao|busca-fontes-porte|busca-consulta|busca-resolucao|busca-fontes-shim|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
   .replace(/^import \{[^}]*\} from '\.\/src\/(opencode-providers-state|study\/study-plan|study\/quadro\/quadro-state|materials\/model)\.mjs';\n/gm, '')
   .replace(
     "import {invoke} from '@tauri-apps/api/core';",
```

## 6. Correção pedida em 18/12/2026 — bloqueio no ponto 1 (testes antigos dependem do atalho)

Pedido relido em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-busca-corpus-fiel-correcao.md`,
base da correção `0ad296e3` (`0ad296e35461a918a0e82fa7499911527cea747f`).

Tentativa (sem commitar): tirei de `busca-fontes-shim.mjs` o atalho `refs.has(id)`
para `sc`/`nt`/`rv` e os `_ref` de `note`/`review`/`sidechat`, fazendo `resolve`
reler o disco e passar por `gather`, como `search.cjs:387-459`. Criei o teste de
regressão `tests/casca-busca-resolve-fiel.test.mjs` com 4 casos (nota editada depois
da busca abre com o texto novo; nota de matéria removida da config → `unauthorized`;
item do Caderno apagado → `reviewMissing`; lateral apagado → `unauthorized` e lateral
vivo com `title` do candidato vazio):

```text
$ node --test tests/casca-busca-resolve-fiel.test.mjs   # base 0ad296e3 (vermelho)
✖ resolve: nota apagada → noteMissing; nota editada depois da busca → texto novo
  actual: 'Formulário de cálculo de área' | expected: 'Trecho novo depois da busca'
✖ resolve: nota de matéria removida da config → unauthorized (actual true | expected false)
✖ resolve: item do Caderno apagado → reviewMissing (actual true | expected false)
✖ resolve: lateral apagado → unauthorized; lateral vivo → title do candidato (vazio)
  actual: 'Pergunta lateral sobre telescópios orbitais' | expected: ''
ℹ tests 4 | pass 0 | fail 4

$ node --test tests/casca-busca-resolve-fiel.test.mjs   # com a correção (verde)
ℹ tests 4 | pass 4 | fail 0
```

Depois da correção, os testes antigos acusaram 3 falhas em
`tests/casca-livre-promovida-estudo.test.mjs` (22 testes; 19 passam):

```text
✖ resultado de matéria removida da config falha com err.studyhost.courseUnset sem mudar nada (linha 347)
  actual: 'O resultado saiu da biblioteca autorizada.' | expected: 'A matéria deste estudo não está configurada.'
✖ sidechat com descritor ilegível falha com err.studyhost.sideUnreadable sem mudar nada (linha 537)
  actual: 'O resultado saiu da biblioteca autorizada.' | expected: 'Este chat lateral está ilegível; o arquivo foi preservado.'
✖ connect em voo não é cancelado quando a validação do resultado falha (linha 561)
  actual: 'O resultado saiu da biblioteca autorizada.' | expected: 'A matéria deste estudo não está configurada.'
ℹ tests 22 | pass 19 | fail 3
```

Os três dependem do atalho: com `resolve` devolvendo a ref em cache, o destino
chegava à validação da abertura (`abrir-promovida-estudo.mjs`, espelho de
`study-host.cjs:30-88`) e falhava com `courseUnset`/`sideUnreadable`. Na 1.5.3,
`resolve` relê: matéria fora da lista em `review.json` → `search.error.unauthorized`
(`search.cjs:406-420`, `:414`); descritor lateral ilegível não entra em
`sidechatRecords` (`search-sources.cjs:176-192`), some do `gather` (`:384-399`) e
`resolve` também devolve `unauthorized` (`search.cjs:421-458`). Logo o comportamento
fiel pedido no ponto 1 é incompatível com as três asserções antigas.

Pela regra do pedido ("Se um teste antigo depender do atalho, NÃO afrouxe o teste:
pare nesse ponto e explique no relatório"): **parei aqui**, sem tocar nos testes
antigos. As alterações de código foram revertidas e os rascunhos removidos do working
tree; o código permanece em `0ad296e3`, que teve CI verde no run `50271710079`.
O item 2 (divisão do módulo) não foi entregue neste ponto porque o pedido o coloca
depois da correção 1. **Atualização:** o pedido de correção 2 autorizou a troca das
três asserções e retomou a correção 1 e a divisão; ver seção 7.

## 7. Correção 2 (18/12/2026): destrave das três asserções, correção 1 e divisão do módulo

Pedido relido em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-busca-corpus-fiel-correcao-2.md`,
topo `52b1d3e1`. Commits desta rodada (sem trailer):

- `502f5acf8221ff73e27a0070a89f289480db5580` — correção 1: `resolve` relê o corpus
  (sem o atalho de `sc`/`nt`/`rv`), lateral da busca lido como
  `sidechatRecords` (`search-sources.cjs:176-192`), testes antigos ajustados e
  regressão de `resolve`.
- `42ce25abd544cb492159e560e79a1b1dc56faf45` — divisão do módulo em sete arquivos,
  composição por `fontesExtras`, gerador e `casca.html` regenerado.

### 7.1 As três asserções antigas trocadas

| teste antigo (`tests/casca-livre-promovida-estudo.test.mjs`) | antes (esperado) | depois (esperado) | 1.5.3 arquivo:linha | teste novo que guarda a mensagem antiga |
| --- | --- | --- | --- | --- |
| `resultado de matéria removida da config falha com unauthorized sem mudar nada` (linha 355; era `err.studyhost.courseUnset`) | `A matéria deste estudo não está configurada.` (`err.studyhost.courseUnset`, via ref em cache) | `O resultado saiu da biblioteca autorizada.` (`search.error.unauthorized`) | `search.cjs:406-420` (`resolve` de `rv:` fora da config → `unauthorized`, `:414`); `study-host.cjs:31` lança antes de validar | `conversa de matéria removida depois da busca falha com err.studyhost.courseUnset sem mudar nada` (linha 574): `cv:` resolvido e `study-host.cjs:62` recusa com `courseUnset` |
| `sidechat com descritor ilegível falha com unauthorized sem mudar nada` (linha 547; era `err.studyhost.sideUnreadable`) | `Este chat lateral está ilegível; o arquivo foi preservado.` (`err.studyhost.sideUnreadable`) | `O resultado saiu da biblioteca autorizada.` (`search.error.unauthorized`) | `search-sources.cjs:176-192` (JSON que não abre fica fora de `sidechatRecords`); `search.cjs:421-458` (`resolve` → `unauthorized`); `study-host.cjs:31` | `descritor lateral sem mainSession depois da busca falha com err.studyhost.sideUnreadable sem mudar nada` (linha 603): descritor ainda aceito por `schemaVersion:1`/`engine` na busca e `study-host.cjs:8-18` recusa ao abrir |
| `connect em voo não é cancelado quando a validação do resultado falha` (linha 632) | `A matéria deste estudo não está configurada.` (`err.studyhost.courseUnset`, via ref em cache) | `O resultado saiu da biblioteca autorizada.` (`search.error.unauthorized`) | `search.cjs:406-420` (`resolve` de `rv:` de matéria removida → `unauthorized`); `study-host.cjs:31` lança antes de validar/tocar no tutor | mesmo teste mantém a asserção de que o connect em voo não é cancelado; a mensagem `courseUnset` é coberta pelo teste novo da conversa (linha 574) |

Nos três, as demais asserções foram mantidas (estado intacto, nenhuma gravação em
`casca_gravar_estado`, connect em voo não cancelado). Nenhum outro teste antigo mudou.

**Bug do porte encontrado pelo teste novo de `sideUnreadable`:** o leitor de
laterais da busca usava a validação completa de descritor (`lerLojaLateral` →
`analisarDescritorLateral`), que exige `mainSession`; na 1.5.3 `sidechatRecords`
(`search-sources.cjs:176-192`) aceita o registro só por `schemaVersion: 1` e
`engine` conhecido, e a falta de `mainSession` só aparece na abertura
(`study-host.cjs:8-18`). Corrigido em `loja-lateral.mjs:111-141`
(`lerDescritoresLateraisBusca`) e ligado só na fiação em `shim-boot.mjs:3642`.
Sem essa correção o `resolve` após a remoção do atalho devolveria `unauthorized` em
vez de deixar a abertura recusar com `sideUnreadable`.

### 7.2 Vermelho → verde

Vermelho no topo `52b1d3e1` (só testes novos/ajustados no working tree):

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs
✖ resultado de matéria removida da config falha com unauthorized sem mudar nada
  actual: 'A matéria deste estudo não está configurada.' | expected: 'O resultado saiu da biblioteca autorizada.'
✖ sidechat com descritor ilegível falha com unauthorized sem mudar nada
  actual: 'Este chat lateral está ilegível; o arquivo foi preservado.' | expected: 'O resultado saiu da biblioteca autorizada.'
✖ connect em voo não é cancelado quando a validação do resultado falha
  actual: 'A matéria deste estudo não está configurada.' | expected: 'O resultado saiu da biblioteca autorizada.'
ℹ tests 24 | pass 21 | fail 3
```

Os dois testes novos de cobertura das mensagens antigas (`courseUnset` via `cv:` e
`sideUnreadable` via lateral sem `mainSession`) já passam nessa base (`21` inclui
ambos). O teste de regressão `tests/casca-busca-resolve-fiel.test.mjs` (4 casos)
também ficou vermelho na base de código sem a correção (0/4; mesmo código em
`0ad296e3`/`52b1d3e1`):

```text
$ node --test tests/casca-busca-resolve-fiel.test.mjs   # base sem a correção 1
✖ resolve: nota apagada → noteMissing; nota editada depois da busca → texto novo
  actual: 'Formulário de cálculo de área' | expected: 'Trecho novo depois da busca'
✖ resolve: nota de matéria removida da config → unauthorized (actual true | expected false)
✖ resolve: item do Caderno apagado → reviewMissing (actual true | expected false)
✖ resolve: lateral apagado → unauthorized; lateral vivo → title do candidato (vazio)
  actual: 'Pergunta lateral sobre telescópios orbitais' | expected: ''
ℹ tests 4 | pass 0 | fail 4
```

Verde depois da correção 1 (`casca-livre-promovida-estudo`, `resolve-fiel` e os 4
arquivos `casca-busca-*`):

```text
$ node --test tests/casca-livre-promovida-estudo.test.mjs tests/casca-busca-resolve-fiel.test.mjs tests/casca-busca-conversa.test.mjs tests/casca-busca-livre.test.mjs tests/casca-busca-material.test.mjs tests/casca-busca-pdf.test.mjs
ℹ tests 35 | pass 35 | fail 0 | skipped 0
```

Depois da divisão, a suíte completa e os gates em `summa-nativo/tauri`:

```text
$ npm run check
check: sintaxe ok em 582 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)

$ npm test
ℹ tests 1742 | pass 1739 | fail 0 | skipped 3

$ git diff --check
(ok)

$ node scripts/gerar-shim-casca.mjs   # 2ª execução
gerar-shim-casca: shim inalterado (sha256-K0vTslfdqKlS2SYKjnJD/BtQ9zM211KW9keQ4QGpnTk=)
```

### 7.3 Comparação com a `search.cjs` da 1.5.3 (incluindo `resolve`)

Mesma fixture sintética nos dois lados (shim real + `search.cjs`/`resolve` da 1.5.3,
`nowMs` congelado, mesmo `pdfText` legacy). 11 escopos × 11 consultas = 121
comparações; `deepEqual` em `hits`, `skipped`, `index`, `truncated`, `partial`,
`sources` e `courses`. Em seguida, `resolve` foi comparado para cada hit único (22) e
para 9 casos de estado alterado: nota editada (texto novo), nota apagada
(`noteMissing`), nota com matéria removida da config (`unauthorized`), Caderno com
matéria removida (`unauthorized`), conversa de matéria removida (`ok` com o destino da
conversa), item do Caderno apagado (`reviewMissing`), lateral apagado
(`unauthorized`), lateral sem `mainSession` (`ok`, título do candidato vazio) e id
desconhecido. Erros do oráculo foram decodificados de `locales/pt-BR.json` (em Node a
`message()` da 1.5.3 devolve a chave marcada).

```text
comparacoes=121 hits_diferentes=0 meta_diferentes=0 hits_unicos=22 resolve_total=22 extra_casos=9 resolve_diferentes=0
```

### 7.4 Arquivos da divisão (todos abaixo de 500 linhas; um comando por linha)

| arquivo em `summa-nativo/tauri/casca-real/` | linhas | maior linha | responsabilidade |
| --- | ---: | ---: | --- |
| `busca-texto-caminhos.mjs` | 241 | 113 | texto/dobra/trecho, caminhos nativos, hashes, estatística/leitura |
| `busca-rotulos-fontes.mjs` | 391 | 129 | rótulos `chat-library.json`, candidatos por fonte e `gather` |
| `busca-extracao.mjs` | 358 | 102 | extração de falas, Caderno, anotações, Livre, materiais e PDFs |
| `busca-consulta.mjs` | 448 | 103 | consulta, índice em memória, hits e catálogo |
| `busca-resolucao.mjs` | 211 | 110 | `resolve` (relê Caderno/anotações, extras e corpus vivo) |
| `busca-fontes-porte.mjs` | 205 | 125 | fontes próprias do porte (`nc:` notas Markdown e `md:` livro), isoladas |
| `busca-fontes-shim.mjs` | 63 | 105 | composição/fachada (`criarBuscaFontes`) |

As fontes próprias entram só por `fontesExtras` em um único ponto
(`busca-fontes-shim.mjs:37`), sem serem removidas. Os sete módulos entraram em
`MODULOS_EMBUTIDOS` e na regex de imports do gerador
(`scripts/gerar-shim-casca.mjs:64-70,198`); os nomes de topo são só as sete fábricas
únicas. `loja-lateral.mjs` ficou com 216 linhas. O diff completo do app (base
`2535b1f1` até o código final, sem `casca.html`, testes e este relatório) está na
seção 5. As lacunas da seção 4 permanecem as mesmas (Pi JSONL fora de
`conversations/`, índice em memória, biblioteca externa `_state.md`, teto 5000 de
`casca_legado_listar` e fallback JSONL de lateral confinado a `sidechats/`).
