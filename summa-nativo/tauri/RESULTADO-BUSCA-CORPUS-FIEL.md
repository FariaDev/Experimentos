# RESULTADO — busca de estudos fiel ao corpus da 1.5.3 (busca-corpus-fiel)

**CI final (correção 4 — seção 9):** branch `t3/busca-corpus-fiel-fila`, run
`50320688753` — `success` — https://github.com/FariaDev/Experimentos/actions/runs/50320688753 ;
código final `98f7c6e94e03b4b667e132fab28b120b29aa99dc`. O run anterior `50319504480`
falhou só no Windows num teste novo (caminho absoluto `C:\...` recusado pelo
`caminhoNativoLivre`), corrigido em `98f7c6e9` sem tocar no app.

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

**Atualização 18/12/2026 (correções 1, 2 e 3 — seções 7 e 8):** código final
`d4c5d3fda06b24ffd8b09fe6efc3b333d5d908b8`; a lógica da busca está em seis módulos de
`casca-real/` (todos abaixo de 500 linhas); `nc:` e `md:` foram retirados da busca
por decisão do Duet; diff final do app na seção 5.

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
index 00000000..4c5a8b63
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-consulta.mjs
@@ -0,0 +1,429 @@
+// @ts-check
+/* Busca de estudos — consulta, índice incremental em memória, varredura e
+   ordenação fiéis à 1.5.3 (`search.cjs:46-411`). A resolução de destino mora
+   em `busca-resolucao.mjs`. */
+
+/**
+ * Cria o motor de busca (índice em memória, hits e catálogo).
+ * @param {{caminhos: Record<string, any>,
+ *   rotulosFontes: Record<string, any>,
+ *   extracao: Record<string, any>,
+ *   nucleos: Record<string, any>,
+ *   agora: () => number}} entrada
+ * @returns {{search: Function, catalog: Function}}
+ */
+export function criarBuscaConsulta({caminhos, rotulosFontes, extracao, nucleos, agora}) {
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
+  function matchOf(record, doc, match) {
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
+    const {_weight, _order, rank, ...rest} = hit;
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
+  return {search, catalog};
+}
diff --git a/summa-nativo/tauri/casca-real/busca-extracao.mjs b/summa-nativo/tauri/casca-real/busca-extracao.mjs
new file mode 100644
index 00000000..d17aeb09
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-extracao.mjs
@@ -0,0 +1,353 @@
+// @ts-check
+/* Busca de estudos — extração de documentos por fonte fiel à 1.5.3
+   (`search-extract.cjs:12-233`): falas, Caderno, anotações, Livre, materiais
+   e PDFs. */
+
+/**
+ * Cria o extrator de candidatos da busca de estudos.
+ * @param {{caminhos: Record<string, any>,
+ *   deps: Record<string, any>,
+ *   normalizarNotas?: (itens: unknown[]) => any[],
+ *   chatFields: (chat: Record<string, any> | null) => Record<string, any>}} entrada
+ * @returns {{extractCandidate: Function}}
+ */
+export function criarBuscaExtracao({caminhos, deps, normalizarNotas, chatFields}) {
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
diff --git a/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
new file mode 100644
index 00000000..d4bfc755
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
@@ -0,0 +1,53 @@
+// @ts-check
+/* Busca de estudos da casca: composição fiel de `search.cjs`/`search-sources.cjs`/
+   `search-extract.cjs` da 1.5.3 sobre o I/O do porte (invoke injetado). Cobre
+   conversas nativas de todas as matérias, chats laterais, Caderno, anotações,
+   sessões Livre, materiais e PDFs, com índice em memória (o estudo-search/index.json
+   da 1.5.3 não tem comando confinado no Rust). */
+import {criarBuscaTextoCaminhos} from './busca-texto-caminhos.mjs';
+import {criarBuscaRotulosFontes} from './busca-rotulos-fontes.mjs';
+import {criarBuscaExtracao} from './busca-extracao.mjs';
+import {criarBuscaConsulta} from './busca-consulta.mjs';
+import {criarBuscaResolucao} from './busca-resolucao.mjs';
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
+ *   cursos?: () => Promise<any[]>}} opts
+ * @returns {{search: Function, catalog: Function, resolve: Function,
+ *   gather: Function, cursosParaBusca: Function}}
+ */
+export function criarBuscaFontes(opts) {
+  const {invoke, nucleos, agora, sha1Hex} = opts;
+  const deps = opts.deps || {};
+  const erros = opts.erros || {};
+  const caminhos = criarBuscaTextoCaminhos({invoke, nucleos, sha1Hex, deps});
+  const rotulosFontes = criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes: opts});
+  const extracao = criarBuscaExtracao({
+    caminhos,
+    deps,
+    normalizarNotas: opts.normalizarNotas,
+    chatFields: rotulosFontes.chatFields,
+  });
+  const consulta = criarBuscaConsulta({caminhos, rotulosFontes, extracao, nucleos, agora});
+  const resolucao = criarBuscaResolucao({
+    caminhos,
+    rotulosFontes,
+    erros,
+    normalizarNotas: opts.normalizarNotas,
+  });
+  return {
+    search: consulta.search,
+    catalog: consulta.catalog,
+    resolve: resolucao.resolve,
+    gather: rotulosFontes.gather,
+    cursosParaBusca: rotulosFontes.cursosParaBusca,
+  };
+}
diff --git a/summa-nativo/tauri/casca-real/busca-resolucao.mjs b/summa-nativo/tauri/casca-real/busca-resolucao.mjs
new file mode 100644
index 00000000..7069f2e4
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-resolucao.mjs
@@ -0,0 +1,203 @@
+// @ts-check
+/* Busca de estudos — resolução de destino fiel à 1.5.3 (`search.cjs:387-459`):
+   relê Caderno e anotações do disco e redescobre conversas, materiais, PDFs e
+   laterais pelo corpus vivo. */
+
+/**
+ * Cria o resolvedor de IDs da busca de estudos.
+ * @param {{caminhos: Record<string, any>,
+ *   rotulosFontes: Record<string, any>,
+ *   erros: Record<string, string>,
+ *   normalizarNotas?: (itens: unknown[]) => any[]}} entrada
+ * @returns {{resolve: Function}}
+ */
+export function criarBuscaResolucao({
+  caminhos,
+  rotulosFontes,
+  erros,
+  normalizarNotas,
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
index 00000000..450a0419
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
@@ -0,0 +1,385 @@
+// @ts-check
+/* Busca de estudos — rótulos da biblioteca de conversas e candidatos por fonte
+   (`search-sources.cjs:121-469`). */
+import {analisarConversaNativa} from './loja-conversa.mjs';
+
+/**
+ * Monta os rótulos (`chat-library.json`) e coleta os candidatos da 1.5.3.
+ * @param {{caminhos: Record<string, any>,
+ *   deps: Record<string, any>,
+ *   invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
+ *   opcoes: Record<string, any>}} entrada
+ * @returns {{carregarRotulos: Function, labelFor: Function, chatFields: Function,
+ *   cursosParaBusca: Function, gather: Function}}
+ */
+export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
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
index 4d72d7b3..b47cc685 100644
--- a/summa-nativo/tauri/casca-real/estudo-shim.mjs
+++ b/summa-nativo/tauri/casca-real/estudo-shim.mjs
@@ -13,6 +13,7 @@
    formato e erros são os do host; o texto é o do fake. */
 import {sanitizeStudyPlan} from './src/study/study-plan.mjs';
 import {criarAberturaResultadoBusca, textoAberturaEstudo} from './abrir-promovida-estudo.mjs';
+import {criarBuscaFontes} from './busca-fontes-shim.mjs';

 /** @type {any} */
 const sha1Hex = (texto) => {
@@ -138,10 +139,7 @@ const MSG = {
   searchUnknown: 'Resultado não reconhecido.',
   searchUnauthorized: 'O resultado saiu da biblioteca autorizada.',
   searchNoteMissing: 'Anotação não encontrada.',
-  searchNotebookHidden: {
-    en: 'The Notebook tab is hidden. Show it in Settings to open this note.',
-    'pt-BR': 'A aba Caderno está oculta. Mostre-a nos Ajustes para abrir esta nota.',
-  },
+  searchReviewMissing: 'Item do Caderno não encontrado.',
   examUnavailable: 'Esta rodada não está disponível.',
   examCaptureUnavailable: 'A rodada precisa de uma captura. Conecte o Ambitus.',
   examCaptureMissing: 'Capture o simulado preenchido com Conferir antes de entregar.',
@@ -1052,194 +1050,17 @@ function criarMetodosEstudo(deps) {
     return {ok: true, items: await lerItensReview((deps.cursoAtual?.() || {}).id)};
   }

-  /* ---- busca: corpus isolado semeado (DECISÃO B.7 nº 5) ---- */
+  /* ---- busca: fonte fiel 1.5.3 sobre o I/O do porte (busca-fontes-shim.mjs) ---- */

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
-
-  async function corpusBusca() {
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
-  }
+  const buscaFontes = criarBuscaFontes({
+    invoke, nucleos, agora, sha1Hex, deps, erros: MSG,
+    cursoAtual: () => deps.cursoAtual?.() || {},
+    normalizarNotas: normalizarListaNotas,
+    cursos: deps.cursosBusca,
+  });
+  const studySearch = (payload = {}) => buscaFontes.search(payload);
+  const studySearchCatalog = () => buscaFontes.catalog();
+  const studySearchResolve = (payload = {}) => buscaFontes.resolve(typeof payload?.id === 'string' ? payload.id : '');

   async function studySearchOpen(id) {
     /* Fiel `study-search-open` (`study-host.cjs:30-88`): `withHostNav` envolve
@@ -1251,62 +1072,16 @@ function criarMetodosEstudo(deps) {
       const resolvido = await studySearchResolve({id: destino?.id || String(id?.id || '')});
       if (resolvido.ok === false) throw new Error(resolvido.error);
       if (abrirResultadoBusca) {
-        if (resolvido.kind === 'curso' && typeof deps.cadernoOculto === 'function' && deps.cadernoOculto()) {
-          throw new Error(MSG.searchNotebookHidden[idiomaUi() === 'en' ? 'en' : 'pt-BR']);
-        }
         if (typeof deps.afirmarRepouso === 'function') await deps.afirmarRepouso(textoAberturaEstudo(idiomaUi(), 'err.idle.openStudy'));
-        const aberto = await abrirResultadoBusca(resolvido);
-        if (resolvido.kind === 'curso') deps.abrirNotaDoCaderno?.(resolvido);
-        return aberto;
+        return await abrirResultadoBusca(resolvido);
       }
       /* Harness de unidade sem a fiação do host: devolve os dados da matéria
-         corrente e abre a nota do Caderno, como o porte fazia. */
+         corrente, como o porte fazia. */
       const dados = await deps.dadosIniciais?.(resolvido);
-      if (resolvido.kind === 'curso') {
-        if (dados?.config?.desk?.notebookTab === false) {
-          const idioma = dados.language?.ui === 'en' ? 'en' : 'pt-BR';
-          throw new Error(MSG.searchNotebookHidden[idioma]);
-        }
-        deps.abrirNotaDoCaderno?.(resolvido);
-      }
       return {destination: resolvido, data: dados};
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
@@ -2188,9 +1963,7 @@ function criarMetodosEstudo(deps) {
     recusaRodada,
     lerItensReview,
     sincronizarAgenda,
-    corpusBusca,
     studySearch,
-    _refsBusca: refsBusca,
   };
 }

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
index e4920002..ee475079 100644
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
@@ -3574,30 +3574,7 @@ function obterEstudoB7() {
       ...concessoesLeitor.autorizados(),
     ],
     livrosIds: idsDosLivrosB7,
-    lerIndiceLivroTexto: async () => {
-      const ids = await idsDosLivrosB7();
-      const blocos = [];
-      for (const id of ids) {
-        const bruto = await obterLivrosB7().lerIndiceBruto(id);
-        const secoes = Array.isArray(bruto.secoes) ? bruto.secoes : [];
-        for (const bloco of bruto.blocos || []) {
-          if (!bloco.texto) continue;
-          const secao = [...secoes].reverse().find((s) => s.pagina <= bloco.pagina);
-          blocos.push({
-            titulo: secao?.titulo || bruto.titulo || 'Livro sintético B.7',
-            texto: bloco.texto, pagina: bloco.pagina,
-            ref: {livroId: id, pagina: bloco.pagina, passo: bloco.passo, name: bruto.titulo || ''},
-          });
-        }
-      }
-      return blocos;
-    },
     dadosIniciais: dadosMesaCorrente,
-    abrirNotaDoCaderno: (/** @type {any} */ {courseId, rel}) => {
-      setTimeout(() => {
-        if (cursoAtualB7().id === courseId) window.dispatchEvent(new CustomEvent('desk-open-notebook-note', {detail: rel}));
-      }, 0);
-    },
     abrirPdf: async () => { registrarReal('examRound.abrirPdf', 'pdf de partida sintético'); },
     /* B8#10: captura a janela da Summa (página do simulado aberta nela);
        permissão negada ou janela ausente vira o erro nomeado do host. */
@@ -3619,15 +3596,26 @@ function obterEstudoB7() {
        (`abrirCursoDentroDeNavegacao`/`abrirSessaoDentroDeNavegacao`, sem
        reentrar na guarda `comNavegacao`). */
     idiomaUi: idiomaUiNavegacao,
-    cadernoOculto: () => metodosConfig.configGuardadaAtual()?.desk?.notebookTab === false,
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
@@ -4457,6 +4445,35 @@ function urlsPdfjsExecutor() {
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
index 37dd9ab5..4491e2bc 100644
--- a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
+++ b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
@@ -61,6 +61,12 @@ const MODULOS_EMBUTIDOS = [
   'line-height-normal-gerado.mjs',
   'livros-shim.mjs',
   'abrir-promovida-estudo.mjs',
+  'busca-texto-caminhos.mjs',
+  'busca-rotulos-fontes.mjs',
+  'busca-extracao.mjs',
+  'busca-consulta.mjs',
+  'busca-resolucao.mjs',
+  'busca-fontes-shim.mjs',
   'estudo-shim.mjs',
   'cartao-atividades-shim.mjs',
   'peca-shim.mjs',
@@ -188,7 +194,7 @@ const prefixos = [

 const corpo = lerNormalizado(fonte)
   .replace(/^\/\/ @ts-check\n/, '')
-  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
+  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|busca-texto-caminhos|busca-rotulos-fontes|busca-extracao|busca-consulta|busca-resolucao|busca-fontes-shim|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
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

Na correção 3 (seção 8), `busca-fontes-porte.mjs` foi removido; os seis módulos
restantes ficaram com 241/385/353/429/203/53 linhas e maior linha 129.

As fontes próprias entravam por `fontesExtras` em um único ponto
(`busca-fontes-shim.mjs:37`), sem serem removidas. Os sete módulos entraram em
`MODULOS_EMBUTIDOS` e na regex de imports do gerador
(`scripts/gerar-shim-casca.mjs:64-70,198`); os nomes de topo são só as sete fábricas
únicas. `loja-lateral.mjs` ficou com 216 linhas. O diff completo do app (base
`2535b1f1` até o código final, sem `casca.html`, testes e este relatório) está na
seção 5. As lacunas da seção 4 permanecem as mesmas (Pi JSONL fora de
`conversations/`, índice em memória, biblioteca externa `_state.md`, teto 5000 de
`casca_legado_listar` e fallback JSONL de lateral confinado a `sidechats/`).

## 8. Correção 3 (18/12/2026): retirar `nc:` e `md:` da busca (decisão do Duet)

Pedido relido em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-busca-corpus-fiel-correcao-3.md`,
base `22b7173f`. Commit próprio depois da divisão:
`d4c5d3fda06b24ffd8b09fe6efc3b333d5d908b8` (sem trailer).

Retirados da busca as fontes que a 1.5.3 não busca (`search-sources.cjs:384-469`
`gather`, `search-text.cjs:37` `KNOWN_SOURCES`; `search.cjs:421-458` não resolve
`nc:` nem `md:`): apagado `busca-fontes-porte.mjs`, removida a lista `fontesExtras`
das fábricas e os laços/ramos em `resolve`, `matchOf`, `hitId` e extração. A fiação
só usada por elas também saiu: `courseNotesList`/`courseNotesRead` das opções de
`criarBuscaFontes`, `lerIndiceLivroTexto` do `shim-boot.mjs` (grep depois da remoção:
só restava no wiring da busca e em deps de testes) e `corpusBusca`/`_refsBusca`
de `estudo-shim.mjs` (grep: sem uso). Os ramos `kind === 'curso'` do
`studySearchOpen` e `abrirNotaDoCaderno`/`cadernoOculto`/`searchNotebookHidden`
também saíram; a tela de Livros e os métodos de notas do curso (`courseNotesList`,
`courseNotesRead`, `courseNotesWrite`, `courseNotesReveal`, ...) não foram tocados.
O gerador perdeu `busca-fontes-porte.mjs` de `MODULOS_EMBUTIDOS` e da regex de imports.

### 8.1 Testes antigos que esperavam `nc:`/`md:` nos resultados (agora ausência)

| arquivo · teste antes | antes | depois | 1.5.3 arquivo:linha |
| --- | --- | --- | --- |
| `tests/casca-notas-args.test.mjs` · `Abrir resultado Markdown retorna dados da matéria e abre a nota no Caderno` | `studySearch({query:'esfera topológica'})` achava `nc:...` e abria a nota (`destination.rel`) | `busca não retorna nota Markdown do curso (nc: ausente como na 1.5.3)`: mesma consulta, 0 resultados `nc:`/`md:` (0 hits no total) | `search-sources.cjs:384-469` (`gather`), `search-text.cjs:37` (`KNOWN_SOURCES`) |
| `tests/casca-notas-args.test.mjs` · `Abrir resultado Markdown recusa enquanto a aba Caderno estiver oculta` | `studySearch` achava `nc:...` e `studySearchOpen` recusava por aba Caderno oculta | `busca não devolve nota Markdown do curso mesmo com a aba Caderno oculta`: mesma consulta com `notebookTab:false`, 0 resultados `nc:`/`md:` (0 hits) | `search-sources.cjs:384-469`, `search-text.cjs:37` |
| `tests/casca-estudo.test.mjs` · `busca: acha o texto do livro e resolve o destino` | `studySearch({query:'funções contínuas', limit:10})` achava `md:...` e `studySearchResolve` devolvia `ok:true` | `busca não indexa o texto do livro semeado (md: ausente como na 1.5.3)`: mesma consulta, 0 resultados `md:`/`nc:` (0 hits) | `search-sources.cjs:384-469`, `search-text.cjs:37`; `search.cjs:421-458` (resolve sem livro/nota) |

### 8.2 Vermelho → verde da comparação com a `search.cjs` real

A fixture de `tests/ajuda-busca-corpus-fiel.mjs` ganhou mapas opcionais
`notasCurso`/`livros` (só usados nesta conferência): nota sintética
`Notas/Secreta.md` (`criptorquídea sintética`, `Formulário de cálculo`) e livro
`bbbb…` (`isomorfismo espectral`, `Formulário de cálculo`). Além dos 121 casos
(11 escopos × 11 consultas), rodei 3 consultas × 11 escopos = 33 casos extras:
`criptorquídea sintética` (só na nota do curso), `isomorfismo espectral` (só no
livro) e `Formulário de cálculo` (nota + livro + PDF/anotação de página normal).
Comparação de `hits`, `truncated`, `partial`, `skipped` e `index` nos dois lados
(mais `resolve` para cada hit e os 9 casos de estado alterado da seção 7.3).

No código anterior (`22b7173f`), as fontes do porte ainda respondiam:
`nc:`/`md:` apareciam como hits extras e `resolve('nc:…'/'md:…')` devolvia
`ok:true` onde a 1.5.3 devolve `unauthorized`:

```text
antes (22b7173f):
comparacoes=121 comparacoesExtras=33 hitsDiferentes=18 metaDiferentes=154 hitsUnicos=24 resolveTotal=24 resolveDiferentes=2

depois (d4c5d3fd):
comparacoes=121 comparacoesExtras=33 hitsDiferentes=0 metaDiferentes=0 hitsUnicos=22 resolveTotal=22 extraCasos=9 resolveDiferentes=0
```

### 8.3 Gates finais e arquivos da busca após a remoção

```text
$ npm run check
check: sintaxe ok em 581 arquivos.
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
gerar-shim-casca: shim inalterado (sha256-IaoDU+r3EnH8VUUZdacow3wcB/O/zZC97MFAmd81doQ=)
```

| arquivo em `summa-nativo/tauri/casca-real/` | linhas | maior linha | responsabilidade |
| --- | ---: | ---: | --- |
| `busca-texto-caminhos.mjs` | 241 | 113 | texto/dobra/trecho, caminhos nativos, hashes, estatística/leitura |
| `busca-rotulos-fontes.mjs` | 385 | 129 | rótulos `chat-library.json`, candidatos por fonte e `gather` |
| `busca-extracao.mjs` | 353 | 102 | extração de falas, Caderno, anotações, Livre, materiais e PDFs |
| `busca-consulta.mjs` | 429 | 103 | consulta, índice em memória, hits e catálogo |
| `busca-resolucao.mjs` | 203 | 110 | `resolve` (relê Caderno/anotações e corpus vivo) |
| `busca-fontes-shim.mjs` | 53 | 91 | composição/fachada (`criarBuscaFontes`) |

`busca-fontes-porte.mjs` foi apagado. `loja-lateral.mjs` segue com 216 linhas. O diff
final do app (base `2535b1f1` até `d4c5d3fd`, sem `casca.html`, testes e este relatório)
está na seção 5. As lacunas da seção 4 continuam (Pi JSONL fora de `conversations/`,
índice em memória, biblioteca externa `_state.md`, teto 5000 de `casca_legado_listar`
e fallback JSONL de lateral confinado a `sidechats/`).

## 9. Correção 4 (18/12/2026): conversa do `desk.json`, matérias visíveis e comparação

Pedido relido em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-busca-corpus-fiel-correcao-4.md`
e `comum-regras.md`. Sem subagentes, sem app/captura, sem dados reais, sem `npm install`;
`casca-real/src`, allowlist, `MODULO.txt`, guarda, updater, CSP, workflow, PARIDADE e
ESTADO não tocados; nenhuma gravação nova em `tutor-sessoes.json`/`activities.json`;
`casca.html` só pelo gerador (2×, a 2ª diz "shim inalterado").

**Passo 0 (merge).** `git merge --no-ff fd4c7371b22f067f429fdcd7172c7a6fb56feb2e` gerou
`d7f30bc6b981060e2c70304c82adcc03239ab6d8`. Além do `casca.html` (gerado e refeito),
houve conflito em `casca-real/shim-boot.mjs` e `scripts/gerar-shim-casca.mjs`, só de
"manter os dois lados": imports (`criarCicloEstudo`, `traduzirErroAtividade`,
`erroMensagemPeca` do lado `fd4c7371`; `textoDaPaginaPdf` e módulos `busca-*` do lado
HEAD), lista `MODULOS_EMBUTIDOS` e regex de imports do gerador (união com
`estudo-ciclo`); nenhuma lógica nova no conflito. `casca.html` foi regenerado pelo
gerador oficial. Antes do trabalho, `npm run check` e `npm test` passaram no merge.

Commits da entrega (sem trailer):
- `4f98470c1b396f3c7e99e032f43591d11058e54f` — app + `casca.html` (correção 4);
- `f145063388820047ca873105d70524002fc85345` — testes/regressão, retirada dos stubs e
  `scripts/comparar-busca-153.mjs`;
- `98f7c6e94e03b4b667e132fab28b120b29aa99dc` — ajuste só do teste novo de `pi-*.jsonl`
  para Windows (código final; CI final run `50320688753`, `success`, jobs dos 3 SOs +
  instaladores verdes; run anterior `50319504480` falhou só no npm test Windows nesse
  teste, sem defeito do app).

### 9.1 Problema 1 — sessões Pi do estado salvo (duplicata herdada de propósito)

A 1.5.3 faz `persist()` antes de buscar (`desk/src/study-data/services.cjs:73`:
`search:payload=>{persist();return search.search(runtime(),{...payload,...options()});}`),
`persist()` grava o estado vivo em `desk.json` (`desk/course-state-host.cjs:82-96`,
`:145-147` `deskPayload` com `session`/`courseId`/`courseStates`) e a busca relê o
arquivo (`search-sources.cjs:115-118` `readState`/`readJson(desk.json)`).

Portado em `casca-real/busca-rotulos-fontes.mjs`:
- `lerEstadoDesk` (`:180-204`) tira um retrato JSON do estado recebido por
  `estadoDesk` (sem mutar nem gravar): mesmo efeito de ler o `desk.json` recém-gravado.
- `candidatosPi` (`:206-266`) copia `search-sources.cjs:121-172`: percorre
  `state.courseStates` em ordem de inserção — `courseState.sessions[*]` com
  `{courseId, title: session.preview, when: session.started}` e depois
  `courseState.session` (`:149-156`), `state.session` com dono
  `state.courseId`/`scope:'free'` se `mesa-free` (`:157-160`), `nativePath` das
  Livres (`:161-163`), varredura de `pi-*.jsonl` (`:164-170`) e corte
  `MAX_STATE_SESSIONS = 2000` (`:171`; `search-text.cjs:22`; port
  `busca-rotulos-fontes.mjs:39,265`); `when` cai em `Math.round(mtimeMs)` (`:146`).
- Mescla do mesmo arquivo por caminho absoluto (`search-sources.cjs:132-137`): primeiro
  candidato manda; `courseId` só entra se o existente estiver vazio; `scope` só sobe
  para `'free'`; `stats` do `casca_stat_simples` testa arquivo regular (`:125-131`).
- Ordem dos candidatos (`search-sources.cjs:384-398`): Pi antes de `claudeCandidates`
  (`gather` `busca-rotulos-fontes.mjs:462-479`); `labelFor` aplica
  `search-sources.cjs:390-397` (`free` usa `mesa-free`; `chatFields`
  `search-sources.cjs:346-350` em `busca-rotulos-fontes.mjs:96-100`).
- `extractPi`/`parsePiLine` (`search-extract.cjs:18-44`): `extrairPi`
  (`busca-extracao.mjs:139-184`), `parsePiLine` fiel já existente (`:42-69`, sem
  `stripContextEnvelope` como na 1.5.3), `case 'pi'` no switch (`:372-373`);
  texto lido por `cerca_legado_ler` confinado (`lerLegado` + caminho relativo,
  `busca-extracao.mjs:139-146`); `raw === null` lança e vira `skipped.errors` como
  `extractPi` (`search-extract.cjs:28`).
- Troca de cache por `kind`: `busca-consulta.mjs:305` já compara
  `cached.kind === candidate.kind` (`search.cjs:264-265`); com Pi e Claude no mesmo
  arquivo, o índice reextrai os dois e `index.added` conta 2 para 1 chave (regressão em
  `tests/casca-busca-conversa.test.mjs:79-114`).
- `resolve` (`search.cjs:441-452`; port `busca-resolucao.mjs:175-187`) agora encontra o
  candidato Pi primeiro: devolve `kind:'conversation'`, `engine:'pi'`, `scope` `'runtime'`
  ou `'free'`, `courseId`, `sessionPath`, `messageIndex` e `title`/`chatId` do candidato.
- Comentário no código (`busca-rotulos-fontes.mjs:202-205`): a linha duplicada de
  título/tópico (`kind:'pi'` antes de `claude`) é defeito herdado de propósito da
  1.5.3 (`search-sources.cjs:118-170,214-245`).

**Qual estado do porte equivale a `persist(); ler desk.json`.** Uso o estado **em
memória já normalizado**, `estadoEmMemoria`, exposto por `estadoDesk: () => estadoEmMemoria`
(`shim-boot.mjs:3642`) e passado por `estudo-shim.mjs:1063-1065`. No porte,
`estadoEmMemoria` é carregado por `normalizarEstadoCarregado`
(`shim-boot.mjs:5213-5219`, espelho de `sanitizeState` fiel `desk/desk-state-sanitize.cjs:90-152`)
e é exatamente o objeto que `gravarEstadoDaMesa` serializa em `estado.json`
(`shim-boot.mjs:402-412`; só omite `ggbBase64` duplicado e o Rust mescla
bounds/mini, campos que a busca não lê). O `estado.json` do disco poderia estar
defasado em relação às mutações da sessão e, principalmente, não podemos gravar por
causa da busca; o retrato JSON do estado em memória normalizado dá o mesmo resultado de
`persist()` seguido de leitura, sem nenhuma gravação (o teste novo confere que, entre o
início de `studySearch` e o fim de `studySearchResolve`, o fake não recebe nenhum
comando `*gravar*`/`*quarentenar*` — `tests/casca-busca-conversa.test.mjs:113`).

### 9.2 Problema 2 — `cursosBusca` com `hiddenCourses` `{id, path}` e pasta ausente

`shim-boot.mjs:3630-3642` (`cursosBusca`) deixou de montar `Set` de `hiddenCourses`
como textos (que não casava objetos e não removia pasta ausente) e passou a usar a
mesma lista visível do resto do app: `metodosConfig.cursosVisiveisDaConfig(cfg)` —
`config-metodos.mjs:169-172`, exportada em `:775`, que aplica
`cursosVisiveisConfig` (`config-shim.mjs:538`; núcleo `courses.bend`/`config.bend`,
config explícito vence oculta e oculta casa id/caminho com a dobra de plataforma) e
filtra `pastaMateriaExisteConfig` (`config-metodos.mjs:156-160`) com os caminhos
existentes que o Rust já entrega em `casca_config_ler`
(`config.rs:375-403` `caminhos_cursos_existentes`; o fake
`tests/ajuda-busca-corpus-fiel.mjs:205-208` passa o mesmo campo). A lista sai como na
1.5.3 (`main.cjs:269`: `courses:()=>[{id:FREE_ID,name:'Livre'},...courses]`): Livre
primeiro, depois as visíveis existentes; `cursosParaBusca`
(`busca-rotulos-fontes.mjs:107-134`) quando o host injeta `cursos` usa a lista
autoritativa sem inventar matéria corrente (o fallback de harness de unidade só
continua sem a injeção). No cenário (d) o script compara contra o
`courses.cjs#mergeCourses` real extraído da 1.5.3 (descoberta do cofre + ocultas +
config), e a matéria de pasta ausente some de `courses`, do catálogo e dos resultados.

### 9.3 Prova versionada (`scripts/comparar-busca-153.mjs`)

Levei `orq5/comparar-busca.mjs` para `scripts/comparar-busca-153.mjs`. Uso:
`node scripts/comparar-busca-153.mjs <pasta-extraida-da-1.5.3>` (extração com
`git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C <temp>`; temp apagado no fim).
Sai **2** se a 1.5.3 faltar, **1** se houver qualquer diferença (não há diferença
silenciosa: cada divergência sai no log e no código de saída) e **0** se tudo bater.
Compara `hits`, `skipped`, `truncated`, `partial`, `index` inteiro (`reused`, `added`,
`removed`, `total`, `incomplete`), `sources`/`courses` e `resolve`, removendo só `ms`.
Cenários: (a) sem `desk.json` (no porte, estado sem `session`/`courseStates` e saída do
descritor que o boot criaria; o `free` fica no estado como o `workspace.json` fica no
disco da 1.5.3); (b) com `desk.json`; (c) com `desk.json` e duas sessões Livre — uma
com conversa nativa OpenCode em `conversations/` e outra com o `pi-*.jsonl` sintético
(ambas com `nativePath` real, mais o lateral já da fixture); (d) com matéria oculta
descoberta no cofre (`_state.md` + `hiddenCourses` objeto) e matéria de pasta ausente.
As consultas `ornitorrinco` (só nota Markdown) e `axolote` (só livro) dão 0 nos dois
lados em todos os cenários. Por cenário: 17 escopos × 28 consultas × 2 limites = 952
buscas × 2 rodadas (inicial e disco mudado) = 1904 comparações, 62–64 `resolve`s.

**Vermelho (código da base `d7f30bc6`, sem a correção; script final):**

```text
cenário (a): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=0 indexDiferente=0 resolveDiferente=0 catalogoDiferente=0 outros=0 diferenças=0
cenário (b): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=62 indexDiferente=1502 resolveDiferente=7 catalogoDiferente=0 outros=0 diferenças=1571
cenário (c): comparações=1904 comHits=352 resolves=64 ids=26 resultadosDiferentes=78 indexDiferente=1486 resolveDiferente=9 catalogoDiferente=0 outros=0 diferenças=1573
cenário (d): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=1904 indexDiferente=0 resolveDiferente=7 catalogoDiferente=1 outros=0 diferenças=1912
comparação 1.5.3: 5056 diferença(s)
```

O (b) dá exatamente os **62 buscas e 7 resoluções diferentes** do pedido (mais as
1502 diferenças só de `index` que a comparação nova também acusa: o `pi` entra em
`added`/`reused`); amostra do log:

```text
DIFERE [b] inicial {"query":"limites"}
   index {"reused":0,"added":15,"removed":0,"total":13,"incomplete":false} ≠ {"reused":0,"added":13,"removed":0,"total":13,"incomplete":false}
DIFERE [b] inicial {"query":"cálculo"}
   ordem 153 ... cv:d396bd570d4a88dbd79b:t cv:d396bd570d4a88dbd79b:t ...
   ordem port ... cv:d396bd570d4a88dbd79b:t ...
   só 153  {"id":"cv:d396bd570d4a88dbd79b:t",...,"kind":"pi","title":"Integração por partes",...}
```

**Verde (código final `98f7c6e9`):**

```text
[a] ornitorrinco: 1.5.3=0 porte=0
[a] axolote: 1.5.3=0 porte=0
cenário (a): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=0 indexDiferente=0 resolveDiferente=0 catalogoDiferente=0 outros=0 diferenças=0
[b] ornitorrinco: 1.5.3=0 porte=0
[b] axolote: 1.5.3=0 porte=0
cenário (b): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=0 indexDiferente=0 resolveDiferente=0 catalogoDiferente=0 outros=0 diferenças=0
[c] ornitorrinco: 1.5.3=0 porte=0
[c] axolote: 1.5.3=0 porte=0
cenário (c): comparações=1904 comHits=352 resolves=64 ids=26 resultadosDiferentes=0 indexDiferente=0 resolveDiferente=0 catalogoDiferente=0 outros=0 diferenças=0
[d] ornitorrinco: 1.5.3=0 porte=0
[d] axolote: 1.5.3=0 porte=0
cenário (d): comparações=1904 comHits=350 resolves=62 ids=25 resultadosDiferentes=0 indexDiferente=0 resolveDiferente=0 catalogoDiferente=0 outros=0 diferenças=0
comparação 1.5.3: 0 diferenças
```

**Regressões novas** (`tests/casca-busca-conversa.test.mjs:79-145` linha duplicada,
limite/`truncated` com a duplicata, contagem de `index` pela troca de `kind`, `resolve`
`engine:'pi'`/`scope:'runtime'` e `pi-*.jsonl` sintético; `tests/casca-busca-material.test.mjs:63-80`
matéria oculta/folder ausente). Vermelho na base (`d7f30bc6`, só os testes novos):

```text
✖ conversa: estado salvo duplica título/tópico com kind pi, ocupa vaga no limite e resolve engine pi
  AssertionError [ERR_ASSERTION]: a conversa do estado e o descritor aparecem os dois (título/tópico em dobro)
  1 !== 2
✖ conversa: pi JSONL sintético no corpus entra como pi pelo parsePiLine e resolve engine pi
  AssertionError [ERR_ASSERTION]: extrai as falas do pi-*.jsonl sintético
    actual: undefined
✖ material: matéria oculta e pasta ausente ficam fora da busca como no host 1.5.3
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  +   'ausente'
    actual: [ 'mesa-free', 'calculo', 'fisica', 'ausente' ],
    expected: [ 'mesa-free', 'calculo', 'fisica' ]
ℹ tests 3 | pass 0 | fail 3
```

Verde (testes novos e os 14 dos arquivos de busca): `tests 3 pass 3 fail 0` nos três
novos; `node --test tests/casca-busca-*.test.mjs` → `tests 14 pass 14 fail 0`; no
`npm test` completo, `tests 1824 | pass 1821 | fail 0 | skipped 3`.

Stubs `lerIndiceLivroTexto` (sem uso) retirados de `casca-b11-fatia3`,
`casca-boot-sem-regravar`, `casca-estudo`, `casca-sem-semente-porte`, `casca-prova-b11`,
`relogio-estatisticas` e também de `estudo-ciclo-janela` (stub que veio do merge
`fd4c7371`, mesmo caso).

### 9.4 Gates finais (`summa-nativo/tauri`, código `98f7c6e9`)

```text
$ npm run check
check: sintaxe ok em 596 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.

$ npm test
ℹ tests 1824
ℹ suites 9
ℹ pass 1821
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)

$ git diff --check
(ok)

$ node scripts/gerar-shim-casca.mjs   # 1ª / 2ª
gerar-shim-casca: CSP sha256-oJuNZYK0u98zEUch9JNX3vn/sar9AquMULnkQdSkubU= -> sha256-QQqFVEPYBkdCSkp2R77vUuvCPu//KpHhNGLB1sl9HU4= (3 ocorrências)
gerar-shim-casca: shim inalterado (sha256-QQqFVEPYBkdCSkp2R77vUuvCPu//KpHhNGLB1sl9HU4=)
```

Sem mudança em Rust, `cargo test --lib --offline` não foi rodado (regra comum). O
run `50320688753` no CI é `success` nos checks macOS/Linux/Windows, dois monitores,
dbus e os três instaladores. (Um run anterior `50319504480` falhou só no teste novo do
`pi-*.jsonl` no Windows; o teste passou a ler o arquivo sem depender de `nativePath`
absoluto `C:\` e foi corrigido em `98f7c6e9`.)

### 9.5 Lacunas e observações desta correção

1. **`pi-*.jsonl` na raiz do runtime (layout 1.5.3)**: não há comando nos limites
   atuais que liste a raiz do runtime ou leia `pi-*.jsonl` fora de
   `conversations/`/`sidechats/`/`activities/` (`casca_legado_listar` só aceita essas
   três pastas — `legado.rs:16,83-88`; `casca_legado_ler` só aceita essas pastas ou
   `estado.json` — `legado.rs:32-48`). Não afrouxei guarda nem criei comando. No
   porte, o layout migrado tem os `pi-*.jsonl` em `conversations/` (como o
   `leitor-host.mjs:30-43`), e `candidatosPi` varre os `conversations/pi-*.jsonl` via
   `casca_legado_listar` (`busca-rotulos-fontes.mjs:256-264`). Um `pi-*.jsonl`
   referenciado no estado/Livre que fique fora dessas pastas (ex.: `<runtime>/free/<id>/pi-*.jsonl`
   ou `tutor/...`) é estatável por `casca_stat_simples` mas `casca_legado_ler` o recusa:
   vira `skipped.errors` em vez de indexar (1.5.3 leria). No cenário (c) o `pi-*.jsonl`
   sintético fica em `conversations/` (legível pelos comandos atuais) e é ligado à
   Livre por `nativePath`, então as duas pontas leem o mesmo arquivo.
2. **Observação de boot do porte**: `sincronizarSessaoDoBoot`
   (`shim-boot.mjs:6228-6244`) reescreve `courseStates.sessions` a partir de
   `listaDoCurso`, que só reconhece descritores nativos de matéria; uma sessão
   `pi-*.jsonl` que exista apenas em `courseStates` do estado legado sai do estado em
   memória no boot (o arquivo em `conversations/` continua achado pela varredura como
   `pi` de runtime, sem `courseId`/`title`/`when` de estado). Não mexi nesse boot (fora
   do pedido); a comparação usa o estado normalizado do porte.
3. **Estado usado**: `estadoEmMemoria` normalizado (não o `estado.json` antigo do
   disco); explicado na seção 9.1. Nenhuma gravação nova pela busca/resolve.
4. **Lacunas anteriores**: continuam as das seções 2/4 (índice em memória, biblioteca
   externa `_state.md`, teto 5000 de `casca_legado_listar`, fallback JSONL de lateral
   confinado a `sidechats/`, `nc:`/`md:` fora da busca).

### 9.6 Diff do app (sem `casca.html`; base `d7f30bc6` até `98f7c6e9`, só `casca-real/`)

```diff
diff --git a/summa-nativo/tauri/casca-real/busca-extracao.mjs b/summa-nativo/tauri/casca-real/busca-extracao.mjs
index d17aeb09..3f7745bd 100644
--- a/summa-nativo/tauri/casca-real/busca-extracao.mjs
+++ b/summa-nativo/tauri/casca-real/busca-extracao.mjs
@@ -136,6 +136,45 @@ export function criarBuscaExtracao({caminhos, deps, normalizarNotas, chatFields}
     throw Error('pdf');
   }

+  async function lerTextoPi(file) {
+    if (typeof deps.lerArquivoPi === 'function') return deps.lerArquivoPi(file);
+    const rel = caminhoRelativo(dirCasca(), file).split(/[\\/]/).join('/');
+    if (!rel || rel.startsWith('..') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
+    return await lerLegado(rel);
+  }
+
+  /* `extractPi` fiel (`search-extract.cjs:26-44`): sem tirar o envelope de
+     contexto (o lateral é que tira), com os mesmos tetos de linhas/falas. */
+  async function extrairPi(candidate) {
+    const raw = await lerTextoPi(candidate.file);
+    if (raw === null) throw new Error('Não foi possível ler o arquivo da conversa.');
+    const docs = [];
+    let partial = false;
+    const lines = raw.split('\n');
+    if (lines.length > 20000) partial = true;
+    for (let index = 0; index < lines.length && index < 20000; index++) {
+      const message = parsePiLine(lines[index]);
+      if (!message) continue;
+      if (docs.length >= MAX_DOCS) {
+        partial = true;
+        break;
+      }
+      if (message.text.length > MAX_DOC_CHARS) partial = true;
+      docs.push({
+        i: docs.length,
+        role: message.role,
+        text: clip(message.text),
+        when: message.when || candidate.when || 0,
+      });
+    }
+    return {
+      title: candidate.chat?.title || candidate.title || firstUserTitle(docs),
+      docs,
+      partial,
+      ...chatFields(candidate.chat),
+    };
+  }
+
   async function extrairClaude(candidate) {
     const {docs, partial} = docsFromMessages(candidate.messages || [], candidate.when || 0);
     return {
@@ -330,6 +369,8 @@ export function criarBuscaExtracao({caminhos, deps, normalizarNotas, chatFields}

   async function extractCandidate(candidate) {
     switch (candidate.kind) {
+      case 'pi':
+        return extrairPi(candidate);
       case 'claude':
         return extrairClaude(candidate);
       case 'sidechat':
diff --git a/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs b/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
index 450a0419..e5486704 100644
--- a/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
+++ b/summa-nativo/tauri/casca-real/busca-rotulos-fontes.mjs
@@ -33,8 +33,10 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
   const FREE = 'mesa-free';
   const PDF_RE = /\.pdf$/i;
   const NATIVE_RE = /^(?:claude|opencode)-[0-9a-f-]{36}\.json$/;
+  const PI_SESSION_RE = /^pi-\d+\.jsonl$/;
   const CHAT_ID_RE = /^chat-[a-f0-9]{32}$/;
   const FREE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
+  const MAX_STATE_SESSIONS = 2000;

   async function lerDescritorConversa(nome) {
     const texto = await lerConversaTexto(nome);
@@ -99,9 +101,13 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
     favorite: chat?.favorite === true,
   });

+  /* Matérias da busca: quando o host injeta `cursos` (o `courses` do main,
+     `main.cjs:269`), a lista já é a autoritativa (visíveis + Livre); sem a
+     injeção (harness de unidade), mantém Livre + matéria corrente. */
   async function cursosParaBusca() {
+    const temCursos = typeof opcoes.cursos === 'function';
     let raw = [];
-    if (typeof opcoes.cursos === 'function') {
+    if (temCursos) {
       try {
         raw = await opcoes.cursos();
       } catch {
@@ -109,11 +115,13 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
       }
     }
     if (!Array.isArray(raw)) raw = [];
-    if (!raw.some((c) => c?.id === FREE)) raw = [{id: FREE, name: 'Livre', path: ''}, ...raw];
-    if (!raw.some((c) => c?.id && c.id !== FREE)) {
-      const atual = opcoes.cursoAtual?.() || {};
-      if (atual.id && atual.id !== FREE) {
-        raw.push({id: atual.id, name: atual.name || atual.id, path: atual.pastaCurso || ''});
+    if (!temCursos) {
+      if (!raw.some((c) => c?.id === FREE)) raw = [{id: FREE, name: 'Livre', path: ''}, ...raw];
+      if (!raw.some((c) => c?.id && c.id !== FREE)) {
+        const atual = opcoes.cursoAtual?.() || {};
+        if (atual.id && atual.id !== FREE) {
+          raw.push({id: atual.id, name: atual.name || atual.id, path: atual.pastaCurso || ''});
+        }
       }
     }
     const out = [];
@@ -169,6 +177,94 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
     }
   }

+  async function lerEstadoDesk() {
+    const fn = typeof opcoes.estadoDesk === 'function'
+      ? opcoes.estadoDesk
+      : (typeof deps.estadoDesk === 'function'
+        ? deps.estadoDesk
+        : (typeof deps.lerEstado === 'function' ? deps.lerEstado : null));
+    if (typeof fn !== 'function') return {};
+    let bruto;
+    try {
+      bruto = fn();
+    } catch {
+      return {};
+    }
+    if (!plain(bruto)) return {};
+    try {
+      const copia = JSON.parse(JSON.stringify(bruto));
+      return plain(copia) ? copia : {};
+    } catch {
+      return {};
+    }
+  }
+
+  /* Sessões Pi conhecidas: estados por matéria + sessão corrente + Livre +
+     `pi-*.jsonl` — fiel a `search-sources.cjs:119-172`. O defeito da linha
+     duplicada (`kind: 'pi'` antes de `claudeCandidates`) é herdado de propósito
+     da 1.5.3 (`search-sources.cjs:118-170,214-245`). */
+  async function candidatosPi(state, livres) {
+    const out = new Map();
+    const push = async (file, meta = {}) => {
+      if (typeof file !== 'string' || !file) return;
+      const abs = caminhoAbsoluto(file);
+      const stats = await estatisticaArquivo(abs);
+      if (!stats || !stats.isFile) return;
+      if (out.has(abs)) {
+        const existing = out.get(abs);
+        if (!existing.courseId && meta.courseId) existing.courseId = meta.courseId;
+        if (meta.scope === 'free') existing.scope = 'free';
+        return;
+      }
+      out.set(abs, {
+        file: abs,
+        kind: 'pi',
+        source: 'conversa',
+        scope: meta.scope || 'runtime',
+        courseId: text(meta.courseId, 200),
+        title: text(meta.title, MAX_TITLE),
+        when: whole(meta.when) || Math.round(stats.mtimeMs) || 0,
+        stats,
+      });
+    };
+    const courseStates = plain(state.courseStates) ? state.courseStates : {};
+    for (const [courseId, courseState] of Object.entries(courseStates)) {
+      if (!plain(courseState)) continue;
+      for (const session of Array.isArray(courseState.sessions) ? courseState.sessions : []) {
+        if (!plain(session)) continue;
+        await push(session.path, {courseId, title: session.preview, when: session.started});
+      }
+      await push(courseState.session, {courseId});
+    }
+    if (state.session) {
+      const owner = text(state.courseId, 200);
+      await push(state.session, {courseId: owner, scope: owner === FREE ? 'free' : 'runtime'});
+    }
+    for (const freeSession of livres) {
+      if (freeSession.nativePath) {
+        await push(freeSession.nativePath, {
+          scope: 'free',
+          courseId: FREE,
+          title: freeSession.title,
+          when: Date.parse(freeSession.updatedAt) || 0,
+        });
+      }
+    }
+    /* No porte os `pi-*.jsonl` legados moram em `conversations/` (a raiz do
+       runtime não tem comando de listagem/leitura sem afrouxar guarda). */
+    try {
+      const lista = await invoke('casca_legado_listar', {pasta: 'conversations'});
+      for (const rel of Array.isArray(lista) ? lista : []) {
+        if (typeof rel !== 'string') continue;
+        const partes = rel.split('/');
+        if (partes.length !== 2 || partes[0] !== 'conversations') continue;
+        if (!PI_SESSION_RE.test(partes[1])) continue;
+        await push(juntarCaminho(dirCasca(), 'conversations', partes[1]));
+      }
+    } catch { /* sem conversas legadas: nada a varrer */ }
+    return [...out.values()].slice(0, MAX_STATE_SESSIONS);
+  }
+
   async function candidatosConversas(candidates, labels, laterais, nativosLateral) {
     let rels = [];
     try {
@@ -279,8 +375,8 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
     }
   }

-  async function candidatosLivres(candidates, labels) {
-    const livres = (await lerRegistrosLivres())
+  async function candidatosLivres(candidates, labels, registros = null) {
+    const livres = (registros || await lerRegistrosLivres())
       .filter((r) => plain(r) && FREE_ID_RE.test(String(r.id || '')));
     for (const record of livres) {
       const m = Array.isArray(record.materials) ? record.materials : [];
@@ -363,6 +459,8 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
   }

   async function gather(courses) {
+    const state = await lerEstadoDesk();
+    const livres = await lerRegistrosLivres();
     const labels = await carregarRotulos();
     const laterais = await registrosLaterais();
     const nativosLateral = new Set();
@@ -373,10 +471,14 @@ export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
         : typeof lat?.claude === 'string' ? lat.claude : '';
       if (nat) nativosLateral.add(caminhoAbsoluto(nat));
     }
+    for (const one of await candidatosPi(state, livres)) {
+      one.chat = labelFor(labels, one.file, one.scope === 'free' ? FREE : one.courseId);
+      candidates.push(one);
+    }
     await candidatosConversas(candidates, labels, laterais, nativosLateral);
     await candidatosLaterais(candidates, laterais);
     await candidatosArquivos(candidates);
-    await candidatosLivres(candidates, labels);
+    await candidatosLivres(candidates, labels, livres);
     await candidatosMaterias(candidates, courses);
     return {candidates};
   }
diff --git a/summa-nativo/tauri/casca-real/config-metodos.mjs b/summa-nativo/tauri/casca-real/config-metodos.mjs
index 37e778a8..61b145b2 100644
--- a/summa-nativo/tauri/casca-real/config-metodos.mjs
+++ b/summa-nativo/tauri/casca-real/config-metodos.mjs
@@ -166,7 +166,7 @@ export function criarMetodosConfig(deps) {
    * @param {string} plataforma
    * @returns {any[]}
    */
-  function cursosVisiveisDaConfig(config, plataforma) {
+  function cursosVisiveisDaConfig(config, plataforma = plataformaConfig()) {
     return cursosVisiveisConfig(config || {}, plataforma)
       .filter((curso) => pastaMateriaExisteConfig(curso.path));
   }
@@ -772,5 +772,5 @@ export function criarMetodosConfig(deps) {
      `live.config` fiel que o menu nativo lê (`desk-menu.cjs:78`). */
   const configGuardadaAtual = () => configGuardada;
   const adotarConfigPromovida = (/** @type {any} */ config) => { configGuardada = normalizarConfig(config, {}); };
-  return {metodos, construirDadosIniciais, carregarConfig, configGuardadaAtual, configSemMaterias, cursoAtivoConfig, bibliotecaCursoConfig, pastaMateriaAtiva, adotarConfigPromovida};
+  return {metodos, construirDadosIniciais, carregarConfig, configGuardadaAtual, configSemMaterias, cursoAtivoConfig, cursosVisiveisDaConfig, bibliotecaCursoConfig, pastaMateriaAtiva, adotarConfigPromovida};
 }
diff --git a/summa-nativo/tauri/casca-real/estudo-shim.mjs b/summa-nativo/tauri/casca-real/estudo-shim.mjs
index 7ba4c60b..fdd79b0c 100644
--- a/summa-nativo/tauri/casca-real/estudo-shim.mjs
+++ b/summa-nativo/tauri/casca-real/estudo-shim.mjs
@@ -1060,6 +1060,9 @@ function criarMetodosEstudo(deps) {
     cursoAtual: () => deps.cursoAtual?.() || {},
     normalizarNotas: normalizarListaNotas,
     cursos: deps.cursosBusca,
+    estadoDesk: typeof deps.estadoDesk === 'function'
+      ? deps.estadoDesk
+      : (typeof deps.lerEstado === 'function' ? deps.lerEstado : null),
   });
   const studySearch = (payload = {}) => buscaFontes.search(payload);
   const studySearchCatalog = () => buscaFontes.catalog();
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 5db33e8a..a1c70f6f 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -3629,14 +3629,17 @@ function obterEstudoB7() {
        main, main.cjs:269), biblioteca da matéria, sessões Livre e texto de PDF. */
     cursosBusca: async () => {
       const cfg = metodosConfig.configGuardadaAtual();
-      const ocultas = new Set(Array.isArray(cfg?.hiddenCourses) ? cfg.hiddenCourses : []);
-      const lista = (Array.isArray(cfg?.courses) ? cfg.courses : [])
-        .filter((/** @type {any} */ c) => c && c.id && !ocultas.has(c) && !ocultas.has(c.id) && !ocultas.has(c.path))
-        .map((/** @type {any} */ c) => ({id: String(c.id), name: String(c.name || c.id), path: String(c.path || '')}));
+      const visiveis = cfg && typeof metodosConfig.cursosVisiveisDaConfig === 'function'
+        ? metodosConfig.cursosVisiveisDaConfig(cfg)
+        : null;
+      const lista = Array.isArray(visiveis)
+        ? visiveis.map((/** @type {any} */ c) => ({id: String(c.id), name: String(c.name || c.id), path: String(c.path || '')}))
+        : [];
       const ativo = cursoAtualB7();
-      const base = lista.length ? lista : (ativo.id ? [{id: ativo.id, name: ativo.name, path: ativo.pastaCurso || ''}] : []);
+      const base = cfg ? lista : (ativo.id ? [{id: ativo.id, name: ativo.name, path: ativo.pastaCurso || ''}] : []);
       return [{id: ID_LIVRE, name: 'Livre', path: ''}, ...base.filter((c) => c.id !== ID_LIVRE)];
     },
+    estadoDesk: () => estadoEmMemoria,
     lerBibliotecaCurso: (/** @type {string} */ pasta) => metodosConfig.bibliotecaCursoConfig(pasta),
     lerRegistrosLivres: () => livreSessoes.listar(),
     lerTextoPdf: (/** @type {string} */ caminho, /** @type {any} */ candidato) => lerTextoPdfBusca(caminho, candidato),
```
