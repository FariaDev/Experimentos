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

Sha completo do código: `14d557eed064b23892657192f463c58bfd12ace5`. Commits por fonte:
`55f08bd5` (conversas principais), `0340a826` (sessões Livre), `f7bf510c` (materiais),
`aef889ce` (PDFs), `f192665f` (caminhos nativos no Windows + pdf.js dos testes a partir
de `node_modules`) e `14d557ee` (teste de PDF no build legacy do pdf.js para o Node 22 do
CI). CI (push na branch): run `50267681684` — `success` —
https://github.com/FariaDev/Experimentos/actions/runs/50267681684 . Runs intermediários
`50265101333` e `50266807309` falharam só nos testes novos (public/pdfjs ausente no
checkout e `Promise.try` no Node 22) e foram corrigidos; o run final passou nos 3 SOs,
incluindo instaladores.

## 1. Tabela fonte × 1.5.3 (arquivo:linha) × porte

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
diff --git a/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
new file mode 100644
index 00000000..7708e063
--- /dev/null
+++ b/summa-nativo/tauri/casca-real/busca-fontes-shim.mjs
@@ -0,0 +1,460 @@
+// @ts-check
+/* Busca de estudos da casca: fonte fiel search.cjs/search-sources.cjs/search-extract.cjs
+   da 1.5.3 sobre o I/O do porte (invoke injetado). Cobre conversas nativas de todas as
+   matérias, chats laterais, Caderno, anotações, sessões Livre, materiais e PDFs, com
+   índice em memória (o study-search/index.json da 1.5.3 não tem comando confinado no
+   Rust). Mantém as fontes próprias do porte que a 1.5.3 não busca: livro semeado dos
+   Livros e notas Markdown do curso. */
+import {analisarConversaNativa} from './loja-conversa.mjs';
+export function criarBuscaFontes(opts) {
+  const {invoke, nucleos, agora, sha1Hex} = opts, deps = opts.deps || {}, core = nucleos?.studysearch || {}, erros = opts.erros || {};
+  const KNOWN = ['conversa', 'lateral', 'nota', 'caderno', 'livre', 'materia', 'pdf'];
+  const TAGS = {conversa: {$: 'HsConv'}, lateral: {$: 'HsSide'}, nota: {$: 'HsNote'}, caderno: {$: 'HsReview'}, livre: {$: 'HsFree'}, materia: {$: 'HsMaterial'}, pdf: {$: 'HsPdf'}};
+  const FREE = 'mesa-free', MAX_DOCS = 400, MAX_DOC_CHARS = 4000, MAX_PDF_PAGES = 400, MAX_TITLE = 160, MAX_INDEX_BYTES = 24 * 1024 * 1024, MAX_FILE_BYTES = 8 * 1024 * 1024;
+  const PDF_RE = /\.pdf$/i, NATIVE_RE = /^(?:claude|opencode)-[0-9a-f-]{36}\.json$/, CHAT_ID_RE = /^chat-[a-f0-9]{32}$/, MARK = /[\u0300-\u036f]/g, CONTEXT_END = '\n[Fim do contexto do chat lateral]\n\n';
+  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v), text = (v, max = 4096) => (typeof v === 'string' ? v.slice(0, max) : '');
+  const whole = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.trunc(n) : 0; }, clip = (v) => String(v ?? '').slice(0, MAX_DOC_CHARS);
+  /* caminhos e hashes: mesmas chaves opacas da 1.5.3 (keyOf/materialKey/reviewKey) */
+  const rawDir = () => String(typeof deps.dirCasca === 'function' ? deps.dirCasca() : '');
+  const sep = () => { const r = rawDir(); return r.includes('\\') && !r.includes('/') ? '\\' : '/'; };
+  function resolver(raw) {
+    const cru = String(raw || '').replace(/\\/g, '/'); let drive = '', resto = cru;
+    if (/^[A-Za-z]:/.test(cru)) { drive = cru.slice(0, 2); resto = cru.slice(2); if (!resto.startsWith('/')) resto = '/' + resto; }
+    const abs = !!drive || cru.startsWith('/'), partes = [];
+    for (const seg of resto.split('/')) {
+      if (!seg || seg === '.') continue;
+      if (seg === '..') { if (partes.length && partes[partes.length - 1] !== '..') partes.pop(); else if (!abs) partes.push('..'); continue; }
+      partes.push(seg);
+    }
+    const s = sep(); return drive ? drive + s + partes.join(s) : (abs ? s : '') + partes.join(s);
+  }
+  const dirCasca = () => resolver(rawDir());
+  const absPath = (file) => { const cru = String(file || ''); return cru.startsWith('/') || /^[A-Za-z]:[\\/]/.test(cru) ? resolver(cru) : resolver(`${rawDir().replace(/[\\/]+$/, '')}/${cru}`); };
+  const joinPath = (...partes) => resolver(partes.map((p) => String(p || '')).join('/'));
+  const basename = (file) => String(file || '').replace(/\\/g, '/').split('/').pop() || '';
+  function relPath(base, file) { const s = sep(), div = (v) => resolver(v).split(/[\\/]/).filter(Boolean), b = div(base), f = div(file); let i = 0; while (i < b.length && i < f.length && b[i] === f[i]) i++; return [...b.slice(i).map(() => '..'), ...f.slice(i)].join(s); }
+  const keyOf = (file) => sha1Hex(resolver(file)).slice(0, 20);
+  const materialKey = (courseId, name) => sha1Hex(`${courseId}\u0000${name}`).slice(0, 20);
+  const reviewKey = (courseId, question, file, page) => sha1Hex(`${courseId}\u0000${question}\u0000${file}\u0000${page}`).slice(0, 20);
+  async function sha256Hex(value) { const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value))); return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
+  /* dobra por code point com mapa UTF-16, trecho e casamentos (search-text.cjs:48-126) */
+  function foldText(source) {
+    const input = String(source ?? ''), map = []; let folded = '', index = 0;
+    for (const ch of input) { const piece = ch.normalize('NFD').replace(MARK, '').toLowerCase().normalize('NFD').replace(MARK, ''); for (let i = 0; i < piece.length; i++) { folded += piece[i]; map.push(index); } index += ch.length; }
+    return {folded, map};
+  }
+  const fold = (source) => foldText(source).folded;
+  const isHigh = (c) => c >= 0xd800 && c <= 0xdbff, isLow = (c) => c >= 0xdc00 && c <= 0xdfff;
+  function snippetOf(source, start, end) {
+    const input = String(source ?? ''), len = input.length, matchLen = Math.max(0, end - start), budget = Math.max(0, Number(core.maxSnippetChars?.() ?? 160) - matchLen), before = Math.min(48, Math.floor(budget / 2)), after = Math.max(0, budget - before);
+    let from = Math.max(0, start - before), to = Math.min(len, end + after);
+    if (from > 0 && from < len && isLow(input.charCodeAt(from)) && isHigh(input.charCodeAt(from - 1))) from -= 1;
+    if (to > 0 && to < len && isHigh(input.charCodeAt(to - 1)) && isLow(input.charCodeAt(to))) to += 1;
+    const body = input.slice(from, to).replace(/\s+/g, ' ').trim() || input.slice(start, end);
+    return core.clipText ? core.clipText(from > 0, to < len, body) : `${from > 0 ? '…' : ''}${body}${to < len ? '…' : ''}`;
+  }
+  function findMatches(source, needle, limit) {
+    const input = String(source ?? ''); if (!input || !needle) return [];
+    const {folded, map} = foldText(input), out = []; let at = 0;
+    while ((at = folded.indexOf(needle, at)) !== -1) {
+      const start = map[at]; if (start == null) break;
+      let end = at + needle.length < map.length ? map[at + needle.length] : input.length;
+      if (end <= start) end = start + ((input.codePointAt(start) || 0) > 0xFFFF ? 2 : 1);
+      if (end > input.length) end = input.length;
+      out.push({index: start, snippet: snippetOf(input, start, end), startHit: at === 0, wordHit: at === 0 || !/[a-z0-9]/.test(folded[at - 1] || '')});
+      if (out.length >= limit) break;
+      at += Math.max(1, needle.length);
+    }
+    return out;
+  }
+  function clampLimit(value) { const n = Math.floor(Number(value)), invalid = !Number.isFinite(n) || n < 1, over = n > Number(core.maxLimit?.() ?? 50); return Number(core.clampLimit ? core.clampLimit(invalid, over, Number.isFinite(n) ? Math.max(0, n) : 0) : (invalid ? 30 : over ? 50 : n)); }
+  const sourceLabel = (source) => (core.sourceLabel ? core.sourceLabel(TAGS[source] || TAGS.conversa) : source);
+  /* leitura pelo I/O do porte */
+  async function statOf(file) {
+    try { const st = typeof deps.estatistica === 'function' ? await deps.estatistica(file) : await invoke('casca_stat_simples', {caminho: file}); return st ? {mtimeMs: whole(st.mtimeMs ?? st.mtime_ms), size: whole(st.size ?? st.tamanho), isFile: st.isFile !== false && st.ehArquivo !== false} : null; } catch { return null; }
+  }
+  async function lerEstudo(nome) { try { const t = await invoke('casca_estudo_ler', {nome}); return typeof t === 'string' ? t : null; } catch { return null; } }
+  async function lerLegado(rel) { try { const t = await invoke('casca_legado_ler', {relativo: rel}); return typeof t === 'string' ? t : null; } catch { return null; } }
+  async function lerConversa(nome) { try { const t = await invoke('casca_conversa_ler', {nome}); return typeof t === 'string' ? analisarConversaNativa(t, nome) : null; } catch { return null; } }
+  async function lerTextoPdf(file, candidate) { if (typeof deps.lerTextoPdf === 'function') return deps.lerTextoPdf(file, candidate); if (typeof deps.pdfText === 'function') return deps.pdfText(file, candidate); throw Error('pdf'); }
+  /* rótulos de chat-library.json (search-sources.cjs:286-350) */
+  async function carregarRotulos() {
+    const byKey = new Map(), byRel = new Map(), texto = await lerEstudo('chat-library.json');
+    if (texto === null || new TextEncoder().encode(texto).length > 2 * 1024 * 1024) return {byKey, byRel};
+    let raw; try { raw = JSON.parse(texto); } catch { return {byKey, byRel}; }
+    if (!plain(raw) || raw.version !== 1 || !plain(raw.items)) return {byKey, byRel};
+    const entries = Object.entries(raw.items); if (entries.length > 10000) return {byKey, byRel};
+    for (const [key, value] of entries) {
+      let parts; try { parts = JSON.parse(key); } catch { continue; }
+      if (!Array.isArray(parts) || parts.length !== 2 || typeof parts[0] !== 'string' || typeof parts[1] !== 'string') continue;
+      const title = text(value?.title, MAX_TITLE), topic = text(value?.topic, 80), favorite = value?.favorite === true; if (!title && !topic && !favorite) continue;
+      const label = {id: `chat-${(await sha256Hex(key)).slice(0, 32)}`, rel: parts[1], title, topic, favorite};
+      byKey.set(`${parts[0]}\u0000${parts[1]}`, label); if (parts[1].startsWith('/') || /^[A-Za-z]:[\\/]/.test(parts[1])) byKey.set(`${parts[0]}\u0000${resolver(parts[1])}`, label); byRel.set(parts[1], byRel.has(parts[1]) ? null : label);
+    }
+    return {byKey, byRel};
+  }
+  function labelFor(store, file, courseId) {
+    if (!store || !file) return null; const rel = relPath(dirCasca(), file); if (!rel || rel.startsWith('..') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
+    return store.byKey.get(`${courseId || ''}\u0000${rel}`) || store.byKey.get(`${courseId || ''}\u0000${resolver(file)}`) || store.byKey.get(`${courseId || ''}\u0000${file}`) || store.byRel.get(rel) || null;
+  }
+  const chatFields = (chat) => ({chatId: chat && CHAT_ID_RE.test(String(chat.id || '')) ? chat.id : '', topic: chat ? text(chat.topic, 80) : '', favorite: chat?.favorite === true});
+  /* extração por fonte (search-extract.cjs) */
+  function firstUserTitle(docs) { for (const doc of docs) if (doc.role === 'user' && doc.text.trim()) return doc.text.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE); return ''; }
+  function parsePiLine(line) {
+    if (typeof line !== 'string' || !line.trim() || line.indexOf('"message"') === -1) return null;
+    let entry; try { entry = JSON.parse(line); } catch { return null; }
+    if (!plain(entry)) return null;
+    const message = plain(entry.message) ? entry.message : entry;
+    if (!plain(message) || (entry.type !== undefined && entry.type !== 'message' && !plain(entry.message))) return null;
+    const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : ''; if (!role) return null;
+    let body = ''; if (typeof message.content === 'string') body = message.content; else if (Array.isArray(message.content)) for (const part of message.content) if (plain(part) && part.type === 'text' && typeof part.text === 'string') body += (body ? '\n' : '') + part.text;
+    if (!body.trim()) return null; const when = whole(message.timestamp) || Date.parse(entry.timestamp) || 0; return {role, text: body, when: Number.isFinite(when) ? when : 0};
+  }
+  function stripContextEnvelope(body) { if (!body.startsWith('[Contexto do chat lateral]')) return body; const at = body.indexOf(CONTEXT_END); return at === -1 ? body : body.slice(at + CONTEXT_END.length); }
+  function docsFromMessages(messages, when = 0) {
+    const list = Array.isArray(messages) ? messages : [], docs = []; let partial = list.length > MAX_DOCS;
+    for (let index = 0; index < list.length && index < MAX_DOCS; index++) {
+      const message = list[index]; if (!plain(message)) continue;
+      const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : ''; if (!role) continue;
+      let body = ''; if (typeof message.content === 'string') body = message.content; else if (Array.isArray(message.content)) for (const part of message.content) if (plain(part) && part.type === 'text' && typeof part.text === 'string') body += (body ? '\n' : '') + part.text;
+      if (!body.trim()) continue; if (role === 'user') body = stripContextEnvelope(body); if (body.length > MAX_DOC_CHARS) partial = true;
+      docs.push({i: docs.length, role, text: body.slice(0, MAX_DOC_CHARS), when: whole(message.timestamp) || when});
+    }
+    return {docs, partial};
+  }
+  function extractPiText(raw, candidate) {
+    if (raw === null) return {docs: [], partial: false};
+    const docs = [], lines = raw.split('\n'); let partial = lines.length > 20000;
+    for (let index = 0; index < lines.length && index < 20000; index++) {
+      const message = parsePiLine(lines[index]); if (!message) continue;
+      if (docs.length >= MAX_DOCS) { partial = true; break; } if (message.text.length > MAX_DOC_CHARS) partial = true;
+      docs.push({i: docs.length, role: message.role, text: clip(message.role === 'user' ? stripContextEnvelope(message.text) : message.text), when: message.when || candidate.when || 0});
+    }
+    return {docs, partial};
+  }
+  async function extractCandidate(candidate) {
+    switch (candidate.kind) {
+      case 'claude': {
+        const {docs, partial} = docsFromMessages(candidate.messages || [], candidate.when || 0);
+        return {title: candidate.chat?.title || candidate.title || firstUserTitle(docs), docs, partial, ...chatFields(candidate.chat)};
+      }
+      case 'sidechat': {
+        if (candidate.messages) { const {docs, partial} = docsFromMessages(candidate.messages, candidate.when); return {title: candidate.title || firstUserTitle(docs), docs, partial}; }
+        const raw = candidate.fallbackFile ? await lerLegado(relPath(dirCasca(), candidate.fallbackFile).split(/[\\/]/).join('/')) : null, r = extractPiText(raw, candidate);
+        return {title: candidate.title || firstUserTitle(r.docs), docs: r.docs, partial: r.partial};
+      }
+      case 'review': {
+        const docs = []; let partial = false;
+        for (const [courseId, items] of Object.entries(candidate.store || {})) {
+          if (!Array.isArray(items)) continue;
+          for (const item of items) {
+            if (!plain(item)) continue;
+            const question = text(item.question, 400), attempt = text(item.attempt, 400), difficulty = text(item.difficulty, 240), ref = plain(item.ref) ? item.ref : {}, page = Math.max(1, whole(ref.page)), file = text(ref.path, 4096), name = text(ref.name, 200);
+            const body = [question, attempt, difficulty].filter((part) => part.trim()).join('\n') || name; if (!body.trim()) continue;
+            if (docs.length >= MAX_DOCS) { partial = true; break; }
+            docs.push({i: docs.length, role: '', text: clip(body), title: clip(question || name), page, when: 0, courseId, reviewId: reviewKey(courseId, question, file, page), materialName: name, reviewRef: {kind: 'review', courseId, page, name, path: file, question}});
+          }
+          if (partial) break;
+        }
+        return {title: candidate.title || '', docs, partial};
+      }
+      case 'notes': {
+        const docs = []; let partial = false;
+        for (const [scope, items] of Object.entries(candidate.store || {})) {
+          const lista = opts.normalizarNotas ? opts.normalizarNotas(items) : (Array.isArray(items) ? items : []);
+          for (const one of lista) {
+            if (!plain(one) || !one.id) continue;
+            const ref = plain(one.ref) ? one.ref : {}, body = [ref.name, one.quote, one.note].filter((part) => String(part || '').trim()).join('\n'); if (!body.trim()) continue;
+            if (docs.length >= MAX_DOCS) { partial = true; break; }
+            docs.push({i: docs.length, role: '', text: clip(body), title: clip(one.note || one.quote || ref.name), page: whole(ref.page), when: whole(one.updatedAt), courseId: scope, noteId: one.id, materialName: text(ref.name, 200), materialPath: text(ref.path, 4096), noteRef: {kind: 'note', id: one.id, scope, page: whole(ref.page), name: text(ref.name, 4096), path: text(ref.path, 4096), quote: text(one.quote, 4096), note: text(one.note, 4096), noteKind: one.kind === 'duvida' ? 'duvida' : 'nota'}});
+          }
+          if (partial) break;
+        }
+        return {title: candidate.title || '', docs, partial};
+      }
+      case 'free': {
+        const record = candidate.record || {}, docs = [], title = text(record.title, MAX_TITLE), draftRaw = typeof record.draft === 'string' ? record.draft : '', draft = text(draftRaw, 20000); let partial = draftRaw.length > 20000;
+        if (title || draft) docs.push({i: 0, role: '', text: clip([title, draft].filter(Boolean).join('\n')), title: clip(title), when: candidate.when});
+        for (const material of Array.isArray(record.materials) ? record.materials : []) {
+          const name = text(material?.name, 200); if (!name) continue;
+          if (docs.length >= MAX_DOCS) { partial = true; break; }
+          docs.push({i: docs.length, role: '', text: clip(name), title: clip(name), when: candidate.when, materialName: name});
+        }
+        return {title: candidate.chat?.title || candidate.title || text(record?.title, MAX_TITLE), docs, partial, ...chatFields(candidate.chat)};
+      }
+      case 'material': {
+        const docs = []; let partial = false;
+        if (candidate.title) docs.push({i: 0, role: '', text: clip(candidate.title), title: clip(candidate.title), when: 0, materialName: candidate.title, materialId: materialKey(candidate.courseId, candidate.title)});
+        for (const pdf of candidate.names || []) {
+          if (docs.length >= MAX_DOCS) { partial = true; break; }
+          docs.push({i: docs.length, role: '', text: clip(pdf.name), title: clip(pdf.name), when: 0, materialName: pdf.name, materialPath: pdf.path, materialId: materialKey(candidate.courseId, pdf.relativePath)});
+        }
+        return {title: candidate.title, docs, partial};
+      }
+      case 'pdf': {
+        const result = await lerTextoPdf(candidate.file, candidate), pages = Array.isArray(result) ? result : Array.isArray(result?.pages) ? result.pages : [], docs = []; let partial = pages.length > MAX_PDF_PAGES;
+        for (const page of pages.slice(0, MAX_PDF_PAGES)) {
+          const number = Math.max(1, whole(page?.page)); if (typeof page?.text === 'string' && page.text.length > MAX_DOC_CHARS) partial = true;
+          const body = clip(page?.text); if (!body.trim()) continue;
+          docs.push({i: docs.length, role: '', page: number, text: body, when: 0, materialName: candidate.materialName || basename(candidate.file)});
+        }
+        const baseName = basename(candidate.file), pdfTitle = typeof result?.title === 'string' ? text(result.title, MAX_TITLE) : '';
+        return {title: candidate.title || pdfTitle || baseName, aliases: [...new Set([baseName, pdfTitle].filter((v) => v && v !== candidate.title))], docs, partial};
+      }
+      case 'book': {
+        const id = sha1Hex(`${candidate.bookRef?.livroId || ''}\u0000${candidate.bookPage}\u0000${candidate.bookText.slice(0, 120)}`).slice(0, 32), title = candidate.title || basename(candidate.bookRef?.name || '');
+        return {title, docs: [{i: 0, role: '', text: clip(candidate.bookText), title: clip(title), page: candidate.bookPage, when: 0, materialName: title, materialPath: 'livro', bookId: id, bookRef: candidate.bookRef}]};
+      }
+      case 'course-note': {
+        const note = candidate.note || {}, title = text(note.title, MAX_TITLE) || basename(note.rel || ''), body = String(note.content || ''), id = sha1Hex(`${title}\u0000${Math.max(1, whole(note.page))}\u0000${body.slice(0, 120)}`).slice(0, 32);
+        return {title, docs: [{i: 0, role: '', text: clip(body), title: clip(title), when: whole(note.mtime), courseId: candidate.courseId, materialName: `${title}.md`, courseNoteId: `nc:${id}`, courseRef: {kind: 'curso', courseId: candidate.courseId, rel: note.rel, title}}]};
+      }
+      default: return {title: candidate.title || '', docs: []};
+    }
+  }
+  /* candidatos (search-sources.cjs:384-469) */
+  async function cursosParaBusca() {
+    let raw = []; if (typeof opts.cursos === 'function') { try { raw = await opts.cursos(); } catch { raw = []; } }
+    if (!Array.isArray(raw)) raw = [];
+    if (!raw.some((c) => c?.id === FREE)) raw = [{id: FREE, name: 'Livre', path: ''}, ...raw];
+    if (!raw.some((c) => c?.id && c.id !== FREE)) { const atual = opts.cursoAtual?.() || {}; if (atual.id && atual.id !== FREE) raw.push({id: atual.id, name: atual.name || atual.id, path: atual.pastaCurso || ''}); }
+    const out = [], seen = new Set();
+    for (const one of raw) {
+      if (!plain(one)) continue; const id = text(one.id, 200), name = text(one.name, 200) || id; if (!id || seen.has(id)) continue;
+      seen.add(id); let dir = text(one.path, 4096); if (!dir && id !== FREE) dir = joinPath(dirCasca(), 'learning/Courses', id); out.push({id, name, path: dir});
+    }
+    return out;
+  }
+  async function lerBiblioteca(curso) {
+    if (!curso.path) return []; const fn = typeof deps.lerBibliotecaCurso === 'function' ? deps.lerBibliotecaCurso : deps.abrirDestino?.bibliotecaDoCurso; if (typeof fn !== 'function') return [];
+    try { const r = await fn(curso.path); return Array.isArray(r?.library) ? r.library : Array.isArray(r) ? r : []; } catch { return []; }
+  }
+  async function lerRegistrosLivres() {
+    const fn = typeof deps.lerRegistrosLivres === 'function' ? deps.lerRegistrosLivres : deps.abrirDestino?.registrosLivres; if (typeof fn !== 'function') return [];
+    try { const r = await fn(); return Array.isArray(r) ? r : []; } catch { return []; }
+  }
+  async function registrosLaterais() { if (typeof deps.lerLaterais !== 'function') return []; try { const r = await deps.lerLaterais(); return Array.isArray(r) ? r : Object.values(r || {}); } catch { return []; } }
+  async function gather(courses) {
+    const labels = await carregarRotulos(), laterais = await registrosLaterais(), nativosLateral = new Set(), candidates = [], curso = opts.cursoAtual?.() || {};
+    for (const lat of laterais) { const nat = typeof lat?.nativePath === 'string' ? lat.nativePath : typeof lat?.claude === 'string' ? lat.claude : ''; if (nat) nativosLateral.add(absPath(nat)); }
+    /* 1. conversas principais: conversations/<motor>-<uuid>.json (Pi JSONL é lacuna do porte) */
+    let rels = []; try { const lista = await invoke('casca_legado_listar', {pasta: 'conversations'}); rels = Array.isArray(lista) ? lista : []; } catch { rels = []; }
+    for (const rel of rels) {
+      if (typeof rel !== 'string' || rel.split('/').length !== 2) continue;
+      const base = rel.split('/').pop() || ''; if (!NATIVE_RE.test(base)) continue;
+      const file = joinPath(dirCasca(), 'conversations', base); if (nativosLateral.has(file)) continue;
+      const stats = await statOf(file); if (!stats || !stats.isFile) continue;
+      const record = await lerConversa(base); if (!record) continue;
+      const courseId = text(record.courseId, 200);
+      const one = {file, kind: 'claude', source: 'conversa', libraryCourseId: courseId, scope: courseId === FREE || !courseId ? 'runtime' : 'course', courseId, engine: base.startsWith('claude-') ? 'claude' : 'opencode', title: text(record.preview, MAX_TITLE), when: whole(record.started), messages: Array.isArray(record.messages) ? record.messages : [], stats};
+      one.chat = labelFor(labels, file, courseId); candidates.push(one);
+    }
+    /* 2. chats laterais */
+    for (const lat of laterais) {
+      if (!plain(lat) || typeof lat.id !== 'string' || !lat.id) continue;
+      const file = joinPath(dirCasca(), 'sidechats', `${lat.id}.json`), stats = await statOf(file), courseId = text(lat.courseId, 200), engine = ['pi', 'claude', 'opencode'].includes(lat.engine) ? lat.engine : 'pi';
+      const natPath = typeof lat.nativePath === 'string' && lat.nativePath ? lat.nativePath : typeof lat.claude === 'string' ? lat.claude : ''; let messages = [];
+      if (engine === 'pi') messages = Array.isArray(lat.messages) ? lat.messages : [];
+      else if (natPath) { const nativo = await lerConversa(basename(natPath)); messages = Array.isArray(nativo?.messages) ? nativo.messages : []; }
+      const piFile = typeof lat.session === 'string' && lat.session ? lat.session : joinPath(dirCasca(), 'sidechats', `${lat.id}.jsonl`), fallbackFile = messages.length || engine !== 'pi' ? '' : piFile, sourceFile = engine !== 'pi' ? natPath : '';
+      const sigStat = sourceFile || fallbackFile ? await statOf(absPath(sourceFile || fallbackFile)) : null;
+      candidates.push({file, kind: 'sidechat', source: 'lateral', scope: courseId === FREE || !courseId ? 'runtime' : 'course', courseId, title: '', when: whole(lat.updatedAt) || whole(lat.createdAt), messages: messages.length ? messages : null, fallbackFile, sourceSig: sigStat ? `${Math.round(sigStat.mtimeMs)}:${sigStat.size}:` : '', engine, stats: stats || {mtimeMs: 0, size: 1, isFile: true}});
+    }
+    /* 3. Caderno de revisão e 4. anotações de página */
+    for (const [nome, kind, source, arquivo] of [['review.json', 'review', 'caderno', 'review.json'], ['pdf-notes.json', 'notes', 'nota', 'pdf-notes.json']]) {
+      const texto = await lerEstudo(nome); if (texto === null) continue;
+      let store = null; try { store = JSON.parse(texto); if (!plain(store)) store = null; } catch { store = null; }
+      candidates.push({file: joinPath(dirCasca(), arquivo), kind, source, scope: 'runtime', courseId: '', title: '', when: 0, virtual: true, store, sigExtra: sha1Hex(texto)});
+    }
+    /* 5. sessões Livre (registro, título e materiais) e PDFs da Livre */
+    const livres = (await lerRegistrosLivres()).filter((r) => plain(r) && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(String(r.id || '')));
+    for (const record of livres) {
+      const m = Array.isArray(record.materials) ? record.materials : [];
+      candidates.push({file: joinPath(dirCasca(), 'free', record.id, 'workspace.json'), kind: 'free', source: 'livre', scope: 'free', courseId: FREE, chat: record.nativePath ? labelFor(labels, absPath(record.nativePath), FREE) : null, title: text(record.title, MAX_TITLE), when: Date.parse(record.updatedAt) || 0, sessionId: record.id, materials: m.map((mat) => ({name: text(mat?.name, 200), path: text(mat?.path, 4096)})).filter((mat) => mat.name && mat.path), record: {...record, materials: m}, virtual: true, sigExtra: sha1Hex(JSON.stringify([record.title, record.draft, m.map((mat) => text(mat?.name, 200))]))});
+      for (const mat of m) { const file = text(mat?.path, 4096); if (!file || !PDF_RE.test(file)) continue; const stats = await statOf(file); if (!stats || !stats.isFile) continue; candidates.push({file: resolver(file), kind: 'pdf', source: 'pdf', scope: 'free', courseId: FREE, courseName: '', title: text(mat?.name, MAX_TITLE), when: 0, materialName: text(mat?.name, 200), sessionId: record.id, stats}); }
+    }
+    /* 6. matérias: nome da matéria, materiais da biblioteca do curso e PDFs */
+    for (const course of courses) {
+      const pdfs = (await lerBiblioteca(course)).filter((p) => plain(p) && p.name && p.path);
+      candidates.push({file: `course:${course.id}`, kind: 'material', source: 'materia', scope: 'course', courseId: course.id, courseName: course.name, title: course.name, when: 0, names: pdfs.map((pdf) => ({name: text(pdf.name, 200), path: text(pdf.path, 4096), relativePath: relPath(course.path, pdf.path).split(/[\\/]/).join('/')})).filter((p) => p.name && p.path)});
+      for (const pdf of pdfs) candidates.push({file: resolver(String(pdf.path)), kind: 'pdf', source: 'pdf', scope: 'course', courseId: course.id, courseName: course.name, title: text(pdf.name, MAX_TITLE), when: 0, materialName: text(pdf.name, 200)});
+    }
+    /* 7. fontes próprias do porte (a 1.5.3 não busca): livro semeado e notas do curso */
+    if (typeof deps.lerIndiceLivroTexto === 'function') {
+      try { for (const bloco of await deps.lerIndiceLivroTexto() || []) { if (!bloco?.texto) continue; candidates.push({file: `livro:${bloco.ref?.livroId || ''}:${bloco.pagina}:${bloco.passo || 0}`, kind: 'book', source: 'materia', scope: 'course', courseId: curso.id || '', courseName: curso.name || '', title: text(bloco.titulo, MAX_TITLE), when: 0, bookText: String(bloco.texto), bookPage: whole(bloco.pagina), bookRef: bloco.ref || {}, materialName: text(bloco.titulo, MAX_TITLE), virtual: true, sigExtra: sha1Hex(JSON.stringify([bloco.titulo, bloco.pagina, bloco.texto]))}); } } catch { /* índice de livro ausente não derruba a busca */ }
+    }
+    if (curso.id && curso.id !== FREE && typeof opts.courseNotesList === 'function' && typeof opts.courseNotesRead === 'function') {
+      try {
+        for (const nota of await opts.courseNotesList(curso.id) || []) {
+          if (!plain(nota) || !nota.rel) continue; let lida = null; try { lida = await opts.courseNotesRead({courseId: curso.id, rel: nota.rel}); } catch { lida = null; } if (!lida || typeof lida.content !== 'string') continue;
+          candidates.push({file: joinPath(dirCasca(), 'notas', curso.id, nota.rel), kind: 'course-note', source: 'nota', scope: 'runtime', courseId: curso.id, courseName: curso.name || '', title: text(lida.title || nota.title, MAX_TITLE), when: whole(lida.mtime), virtual: true, note: {rel: lida.rel || nota.rel, title: lida.title || nota.title, content: lida.content, mtime: lida.mtime, page: 0}, sigExtra: sha1Hex(JSON.stringify([lida.title, lida.content, lida.mtime]))});
+        }
+      } catch { /* notas do curso ausentes não derrubam a busca */ }
+    }
+    return {candidates};
+  }
+  /* consulta, índice e hits (search.cjs:46-368) */
+  let indice = {version: 3, files: {}};
+  const refs = new Map(), SOURCE_ORDER = new Map(KNOWN.map((key, index) => [key, index])), RANK_NAMES = {RankTitle: 'titulo', RankStart: 'inicio', RankWord: 'palavra', RankAny: 'qualquer'};
+  const rankName = (tag) => RANK_NAMES[tag?.$] || 'qualquer';
+  function sourceAllowed(candidate, {selectedCourses, sources, hasPdf, hasAnyCourses}) {
+    if (!sources.has(candidate.source)) return false;
+    const tag = TAGS[candidate.source], allowed = core.allowed ? (ok, courseOk, pdfOk) => core.allowed(tag, ok, courseOk, pdfOk) : (ok, courseOk, pdfOk) => tag?.$ === 'HsPdf' ? ok && courseOk && pdfOk : tag?.$ === 'HsMaterial' ? courseOk : ok;
+    if (candidate.source === 'pdf') return allowed(true, candidate.scope === 'free' ? hasPdf : hasAnyCourses && selectedCourses.has(candidate.courseId), hasPdf);
+    return candidate.source === 'materia' ? allowed(true, selectedCourses.has(candidate.courseId), false) : allowed(true, true, false);
+  }
+  function selectedCoursesOf(raw, courses) { const all = [...new Set([...courses.map((c) => c.id), FREE])]; return !Array.isArray(raw) ? new Set(all) : new Set(raw.map((id) => text(id, 200)).filter((id) => all.includes(id))); }
+  function selectedSourcesOf(raw) { return !Array.isArray(raw) ? new Set(KNOWN) : new Set(raw.map((key) => text(key, 40)).filter((key) => KNOWN.includes(key))); }
+  function docCourseAllowed(courseId, {selectedCourses, explicit, authorizedCourses}, strict = false) {
+    const raw = text(courseId, 200), scope = raw.startsWith('free:') ? FREE : raw;
+    if (!scope) return !explicit;
+    if (strict && scope !== FREE && (!authorizedCourses || !authorizedCourses.has(scope))) return false;
+    return !explicit || selectedCourses.has(scope);
+  }
+  function hitId(record, doc) {
+    const slot = whole(doc?.i) < 0 ? 't' : String(Math.max(0, whole(doc?.i)));
+    switch (record.kind) {
+      case 'pi': case 'claude': return `cv:${record.key}:${slot}`; case 'sidechat': return `sc:${record.key}:${slot}`;
+      case 'pdf': return `pd:${record.key}:${Math.max(1, whole(doc.page))}`; case 'review': return `rv:${doc.reviewId}`;
+      case 'free': return `fr:${record.sessionId}:${slot}`; case 'material': return doc.bookId ? `md:${doc.bookId}` : `mt:${doc.materialId}`;
+      case 'notes': return `nt:${doc.noteId}`; case 'course-note': return doc.courseNoteId; case 'book': return `md:${doc.bookId}`; default: return `xx:${record.key}:${Math.max(0, whole(doc.i))}`;
+    }
+  }
+  function matchOf(record, doc, match) {
+    return {
+      id: hitId(record, doc), source: record.source, sourceLabel: sourceLabel(record.source), kind: record.kind, title: text(record.title || doc.title || '', MAX_TITLE), topic: text(record.topic || '', 80), favorite: record.favorite === true, chatId: CHAT_ID_RE.test(String(record.chatId || '')) ? record.chatId : '', openable: record.kind !== 'material' || !!doc.materialPath, courseId: doc.courseId ?? record.courseId ?? '', courseName: record.courseName || '', role: doc.role || '', page: Math.max(0, whole(doc.page)),
+      fileName: record.materialName || (record.file && !record.file.startsWith('course:') ? basename(record.file) : ''), path: record.kind === 'pdf' ? record.file : '', when: whole(doc.when) || whole(record.when) || 0, snippet: match.snippet, rank: match.rank, count: match.count || 1,
+      _weight: Number(core.rankWeight ? core.rankWeight(match.rank) : 0), _order: SOURCE_ORDER.get(record.source) ?? 99, ...(doc.bookRef || doc.courseRef || doc.reviewRef || doc.noteRef || record.kind === 'sidechat' ? {_ref: doc.bookRef ? {kind: 'livro', ...doc.bookRef} : doc.courseRef || doc.reviewRef || doc.noteRef || {kind: 'sidechat', sessionPath: record.file, courseId: record.courseId, messageIndex: Math.max(0, whole(doc.i)), title: record.title}} : {}),
+    };
+  }
+  function scanRecord(record, needle, {limit, selection}) {
+    const out = [], perFile = Number(core.maxPerFile?.() ?? 3), strict = record.source === 'nota' || record.source === 'caderno', allowedScope = (courseId) => docCourseAllowed(courseId, selection, strict);
+    const titleFields = [...new Set([record.title, ...(Array.isArray(record.aliases) ? record.aliases : [])].filter(Boolean))];
+    const titleHit = allowedScope(record.courseId) ? titleFields.map((field) => ({field, at: fold(field).indexOf(needle)})).find((hit) => hit.at >= 0) : null;
+    const topicHit = allowedScope(record.courseId) && !!record.topic && fold(record.topic).includes(needle);
+    if (record.kind !== 'material' && (titleHit || topicHit)) {
+      const field = titleHit ? titleHit.field : record.topic, at = titleHit ? titleHit.at : fold(field).indexOf(needle);
+      out.push(matchOf(record, {i: -1, role: '', text: field, title: record.title || field, when: record.when}, {snippet: snippetOf(field, at, at + needle.length), rank: core.best ? core.best(true, false, false) : {$: 'RankTitle'}, count: 1}));
+    }
+    for (const doc of record.docs || []) {
+      if (out.length >= perFile) break;
+      if (!allowedScope(doc.courseId ?? record.courseId)) continue;
+      const room = perFile - out.length, titleMatch = fold(doc.title || '').includes(needle), matches = findMatches(doc.text || '', needle, Math.max(1, room + 1));
+      if (!matches.length) { if (titleMatch) { const at = fold(doc.title).indexOf(needle); out.push(matchOf(record, doc, {snippet: snippetOf(doc.title, at, at + needle.length), rank: core.best ? core.best(true, false, false) : {$: 'RankTitle'}, count: 1})); } continue; }
+      const count = matches.length;
+      for (const match of matches) {
+        if (out.length >= perFile) break;
+        out.push(matchOf(record, doc, {snippet: match.snippet, rank: core.best ? core.best(titleMatch, match.startHit, match.wordHit) : {$: 'RankAny'}, count, index: match.index}));
+      }
+    }
+    return out.slice(0, limit);
+  }
+  const compareHits = (a, b) => (b._weight - a._weight) || (b.count - a.count) || ((b.when || 0) - (a.when || 0)) || (a._order - b._order) || String(a.id).localeCompare(String(b.id));
+  const publicHit = (hit) => { const {_weight, _order, rank, _ref, ...rest} = hit; return {...rest, rank: rankName(rank)}; };
+  async function search(options = {}) {
+    const clock = agora, startedAt = clock(), query = text(options.query, Number(core.maxQueryChars?.() ?? 80)).trim(), courses = await cursosParaBusca();
+    const selectedCourses = selectedCoursesOf(options.scope?.courses, courses), sources = selectedSourcesOf(options.scope?.sources), limit = clampLimit(options.limit);
+    const result = {query, limit, sources: [...sources], courses: courses.map((c) => ({id: c.id, name: c.name})), hits: [], truncated: false, skipped: {large: 0, errors: 0, files: 0}, index: {reused: 0, added: 0, removed: 0, total: 0, incomplete: false}, ms: 0};
+    if (query.length < Number(core.minQueryChars?.() ?? 2)) { result.short = true; result.ms = clock() - startedAt; return result; }
+    const needle = fold(query), {candidates} = await gather(courses);
+    if (options.fresh) indice = {version: 3, files: {}};
+    const records = [], presentKeys = new Set(candidates.map((c) => c.kind === 'material' ? `material:${c.courseId}` : keyOf(c.file)));
+    let dirty = false, stoppedByBudget = false, inspected = 0;
+    const deadline = startedAt + Number(core.timeBudgetMs?.() ?? 2500), maxHitsN = Number(core.maxHits?.() ?? 200), maxFilesN = Number(core.maxFiles?.() ?? 400);
+    for (const candidate of candidates) {
+      if (options.scope?.freeSessionId && candidate.scope === 'free' && candidate.sessionId !== text(options.scope.freeSessionId, 200)) continue;
+      if (inspected >= maxFilesN) { result.truncated = true; break; }
+      inspected++;
+      const stats = candidate.kind === 'material' || candidate.virtual ? null : candidate.stats !== undefined ? candidate.stats : await statOf(candidate.file);
+      if (candidate.kind !== 'material' && !candidate.virtual && !stats) continue;
+      if (stats && stats.size > MAX_FILE_BYTES) { result.skipped.large++; result.truncated = true; continue; }
+      const key = candidate.kind === 'material' ? `material:${candidate.courseId}` : keyOf(candidate.file);
+      const labelSig = candidate.chat ? sha1Hex(`${candidate.chat.id}\u0000${candidate.chat.title}\u0000${candidate.chat.topic}\u0000${candidate.chat.favorite}`).slice(0, 12) : '';
+      const sig = candidate.kind === 'material' ? sha1Hex(JSON.stringify([candidate.title, (candidate.names || []).map((pdf) => [pdf.path, pdf.relativePath])])).slice(0, 16) : candidate.virtual ? `v:${candidate.sigExtra || ''}${labelSig}` : `${Math.round(stats.mtimeMs)}:${stats.size}:${candidate.sourceSig || ''}${labelSig}`;
+      const cached = indice.files[key];
+      if (cached && cached.sig === sig && cached.kind === candidate.kind) {
+        cached.at = clock(); cached.courseId = candidate.courseId ?? cached.courseId; cached.courseName = candidate.courseName || cached.courseName; cached.title = cached.docs?.length ? cached.title : candidate.title;
+        if (candidate.chat) { cached.chatId = candidate.chat.id; cached.topic = candidate.chat.topic; cached.favorite = candidate.chat.favorite === true; }
+        cached.partial = cached.partial === true; records.push(cached); result.index.reused++; continue;
+      }
+      if (clock() > deadline) { result.truncated = true; stoppedByBudget = true; break; }
+      try { const extracted = await extractCandidate(candidate), record = {key, sig, kind: candidate.kind, source: candidate.source, scope: candidate.scope, file: candidate.kind === 'material' ? '' : candidate.file, courseId: candidate.courseId || '', courseName: candidate.courseName || '', title: text(extracted.title, MAX_TITLE), aliases: Array.isArray(extracted.aliases) ? extracted.aliases.map((v) => text(v, MAX_TITLE)).filter(Boolean).slice(0, 4) : [], topic: text(extracted.topic, 80), favorite: extracted.favorite === true, chatId: CHAT_ID_RE.test(String(extracted.chatId || '')) ? extracted.chatId : '', partial: !!extracted.partial, when: whole(candidate.when), sessionId: candidate.sessionId || '', materialName: candidate.materialName || '', virtual: candidate.virtual === true, at: clock(), docs: extracted.docs.slice(0, MAX_DOCS)}; indice.files[key] = record; records.push(record); dirty = true; result.index.added++; } catch { result.skipped.errors++; }
+    }
+    const hits = [], selection = {selectedCourses, explicit: Array.isArray(options.scope?.courses), authorizedCourses: new Set(courses.map((c) => c.id))}; let partialRecords = 0;
+    for (const record of records) {
+      if (!sourceAllowed(record, {selectedCourses, sources, hasPdf: sources.has('pdf'), hasAnyCourses: courses.length > 0})) continue;
+      if (record.partial) partialRecords++;
+      for (const hit of scanRecord(record, needle, {limit: maxHitsN, selection})) { hits.push(hit); if (hits.length >= maxHitsN) break; }
+      if (hits.length >= maxHitsN) { result.truncated = true; break; }
+    }
+    if (partialRecords) result.truncated = true;
+    result.partial = partialRecords;
+    const seenKeys = new Set(records.map((r) => r.key));
+    for (const key of Object.keys(indice.files)) {
+      if (seenKeys.has(key)) continue;
+      const record = indice.files[key];
+      if (record.virtual) { if (presentKeys.has(key)) continue; } else if (!record.file || (await statOf(record.file))) continue;
+      delete indice.files[key]; result.index.removed++; dirty = true;
+    }
+    if (dirty && JSON.stringify(indice).length > MAX_INDEX_BYTES) {
+      for (const key of Object.keys(indice.files).sort((a, b) => (indice.files[a]?.at || 0) - (indice.files[b]?.at || 0))) { if (JSON.stringify(indice).length <= MAX_INDEX_BYTES) break; delete indice.files[key]; }
+    }
+    result.index.total = Object.keys(indice.files).length; result.index.incomplete = stoppedByBudget;
+    hits.sort(compareHits); if (hits.length > limit) { result.truncated = true; hits.length = limit; }
+    for (const hit of hits) if (hit._ref) refs.set(hit.id, hit._ref);
+    result.hits = hits.map(publicHit); result.ms = clock() - startedAt; return result;
+  }
+  /* catálogo e resolução de destino (search.cjs:370-468) */
+  async function catalog() {
+    const courses = await cursosParaBusca();
+    return {sources: KNOWN.map((key) => ({key, label: sourceLabel(key)})), courses: courses.map((c) => ({id: c.id, name: c.name}))};
+  }
+  function parseId(id) { const parts = text(id, 400).split(':'); return parts.length < 2 || !parts[1] ? null : {prefix: parts[0], key: parts[1], index: whole(parts[2]), page: whole(parts[2])}; }
+  function courseScopeAuthorized(scope, courses) { const id = text(scope, 200); return !id || id.startsWith('free:') || id === FREE || new Set(courses.map((c) => c.id)).has(id); }
+  async function resolve(id) {
+    const parsed = parseId(id), unknown = erros.searchUnknown || 'Resultado não reconhecido.', unauthorized = erros.searchUnauthorized || 'O resultado saiu da biblioteca autorizada.';
+    if (!parsed) return {ok: false, error: unknown};
+    const courses = await cursosParaBusca();
+    if ((parsed.prefix === 'sc' || parsed.prefix === 'nt' || parsed.prefix === 'rv') && refs.has(id)) return {ok: true, ...refs.get(id)};
+    if (parsed.prefix === 'nc') {
+      const ref = refs.get(id); if (ref?.kind === 'curso') return {ok: true, ...ref}; const curso = opts.cursoAtual?.() || {};
+      if (curso.id && typeof opts.courseNotesList === 'function' && typeof opts.courseNotesRead === 'function') {
+        try { for (const nota of await opts.courseNotesList(curso.id) || []) { if (!nota?.rel) continue; const lida = await opts.courseNotesRead({courseId: curso.id, rel: nota.rel}).catch(() => null); if (!lida) continue; const title = text(lida.title || nota.title, MAX_TITLE), idAtual = `nc:${sha1Hex(`${title}\u0000${Math.max(1, whole(lida.page))}\u0000${String(lida.content || '').slice(0, 120)}`).slice(0, 32)}`; if (idAtual === id) return {ok: true, kind: 'curso', courseId: curso.id, rel: lida.rel || nota.rel, title, page: 0, name: title}; } } catch { /* nota ausente */ }
+      }
+      return {ok: false, error: unknown};
+    }
+    if (parsed.prefix === 'md') { const ref = refs.get(id); return ref?.kind === 'livro' ? {ok: true, ...ref} : {ok: false, error: unknown}; }
+    if (parsed.prefix === 'nt') {
+      const texto = await lerEstudo('pdf-notes.json'); let store = {}; try { const v = JSON.parse(texto || '{}'); if (plain(v)) store = v; } catch { store = {}; }
+      for (const [scope, items] of Object.entries(store)) for (const one of (opts.normalizarNotas ? opts.normalizarNotas(items) : (Array.isArray(items) ? items : []))) {
+        if (!plain(one) || one.id !== parsed.key) continue; if (!courseScopeAuthorized(scope, courses)) return {ok: false, error: unauthorized};
+        const ref = plain(one.ref) ? one.ref : {}; return {ok: true, kind: 'note', id: one.id, scope, page: whole(ref.page), name: text(ref.name, 4096), path: text(ref.path, 4096), quote: text(one.quote, 4096), note: text(one.note, 4096), noteKind: one.kind === 'duvida' ? 'duvida' : 'nota'};
+      }
+      return {ok: false, error: erros.searchNoteMissing || 'Anotação não encontrada.'};
+    }
+    if (parsed.prefix === 'rv') {
+      const texto = await lerEstudo('review.json'); let store = null; try { store = JSON.parse(texto || 'null'); if (!plain(store)) store = null; } catch { store = null; }
+      for (const [courseId, items] of Object.entries(store || {})) for (const item of Array.isArray(items) ? items : []) {
+        const question = text(item?.question, 400), ref = plain(item?.ref) ? item.ref : {}, page = Math.max(1, whole(ref.page)), file = text(ref.path, 4096); if (reviewKey(courseId, question, file, page) !== parsed.key) continue;
+        if (!courseScopeAuthorized(courseId, courses)) return {ok: false, error: unauthorized}; return {ok: true, kind: 'review', courseId, page, name: text(ref.name, 200), path: file, question};
+      }
+      return {ok: false, error: erros.searchReviewMissing || 'Item do Caderno não encontrado.'};
+    }
+    const {candidates} = await gather(courses);
+    for (const candidate of candidates) {
+      if (parsed.prefix === 'fr' && candidate.kind === 'free' && candidate.sessionId === parsed.key) return {ok: true, kind: 'free', sessionId: candidate.sessionId, title: candidate.title, chatId: candidate.chat?.id || ''};
+      if (candidate.kind === 'material') {
+        if (materialKey(candidate.courseId, candidate.title) === parsed.key) return {ok: true, kind: 'material', courseId: candidate.courseId, courseName: candidate.courseName, name: candidate.title, path: ''};
+        const names = candidate.names || [], pdf = names.find((one) => materialKey(candidate.courseId, one.relativePath) === parsed.key), legacy = names.filter((one) => materialKey(candidate.courseId, one.name) === parsed.key), target = pdf || (legacy.length === 1 ? legacy[0] : null);
+        if (target) return {ok: true, kind: 'material', courseId: candidate.courseId, courseName: candidate.courseName, name: target.name, path: target.path};
+        continue;
+      }
+      if (keyOf(candidate.file) !== parsed.key) continue;
+      if (parsed.prefix === 'pd' && candidate.kind === 'pdf') return {ok: true, kind: 'pdf', path: candidate.file, name: candidate.materialName || basename(candidate.file), page: Math.max(1, parsed.page), courseId: candidate.courseId, scope: candidate.scope};
+      if (parsed.prefix === 'cv' && (candidate.kind === 'pi' || candidate.kind === 'claude')) return {ok: true, kind: 'conversation', engine: candidate.kind === 'pi' ? 'pi' : 'claude', sessionPath: candidate.file, courseId: candidate.courseId, scope: candidate.scope, messageIndex: Math.max(0, parsed.index), title: candidate.title, chatId: candidate.chat?.id || ''};
+      if (parsed.prefix === 'sc' && candidate.kind === 'sidechat') return {ok: true, kind: 'sidechat', sessionPath: candidate.file, courseId: candidate.courseId, messageIndex: Math.max(0, parsed.index), title: candidate.title};
+    }
+    return {ok: false, error: unauthorized};
+  }
+  return {search, catalog, resolve, refs, gather, cursosParaBusca};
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
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index e4920002..53f21272 100644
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
@@ -3622,6 +3622,21 @@ function obterEstudoB7() {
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
     lerLaterais: async () => {
@@ -4457,6 +4472,35 @@ function urlsPdfjsExecutor() {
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
index 37dd9ab5..dac38f34 100644
--- a/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
+++ b/summa-nativo/tauri/scripts/gerar-shim-casca.mjs
@@ -61,6 +61,7 @@ const MODULOS_EMBUTIDOS = [
   'line-height-normal-gerado.mjs',
   'livros-shim.mjs',
   'abrir-promovida-estudo.mjs',
+  'busca-fontes-shim.mjs',
   'estudo-shim.mjs',
   'cartao-atividades-shim.mjs',
   'peca-shim.mjs',
@@ -188,7 +189,7 @@ const prefixos = [

 const corpo = lerNormalizado(fonte)
   .replace(/^\/\/ @ts-check\n/, '')
-  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
+  .replace(/^import \{[^}]*\} from '\.\/(backup-textos|backup-regras|backup-metodos-shim|backup-shim|apoio-shim|pre-mono-shim|modelos-rolagem-shim|tutor-fake|tutor-falhas|ggb-cache|ggb-quadro|conferir-shim|atalhos-shim|config-metodos|erro-detalhe|provedores-shim|livros-shim|abrir-promovida-estudo|busca-fontes-shim|estudo-shim|cartao-atividades-shim|peca-shim|pdfpagina-shim|caderno-shim|passividade-shim|livre-shim|livre-metodos|livre-materiais|xopp-shim|estado-shim|sidechat-shim|previsao-shim|impressao-shim|figura-shim|revisao-shim|material-previa-shim|biblioteca-shim|leitor-mensagens|leitor-legado|leitor-host|link-confirm-shim|config-shim|quadro-abrir-shim|pdf-grants-shim|mini-shim|midia-shim|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim|phone-shim|line-height-normal-gerado|tutor-mcp-shim|loja-tutor|fila-conversa|loja-conversa|loja-sessoes|loja-lateral|turno-principal)\.mjs';\n/gm, '')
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
O item 2 (divisão do módulo) não foi entregue porque o pedido o coloca depois da
correção 1. Aguardo decisão sobre como tratar as três asserções antigas antes de
retomar a correção 1 e a divisão.
