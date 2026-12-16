# RESULTADO — Aba Livros: par travado da estante + guardas de livro aberto (aba-livros)

Branch `t3/aba-livros` (base `94a4a79`). Item 7 da PARIDADE
(**Aba Livros: estante, leitura, índice de exercícios/figuras**)
segue `[~]` até revisão/merge do Duet — `PARIDADE.md` e
`ESTADO.md` intocados, como manda o pedido. A fatia anterior
(`livros-corrigir-blocos`, mesclada em `4a23ddf`) já tinha
gateado `corrigir`; aqui fecham as duas metades restantes do
`[~]`: o par travado da estante e os guardas de
`salvar`/`estado` (marcas).

## Progresso (datado)

- 2026-12-15 19:1x — Leitura da fiel 1.5.3 (`leitura-host.cjs`,
  `marcas-host.mts`, `livros-host.cjs`) e do porte; divergências
  confirmadas nos guardas e nas cores do campo arXiv. Blast
  conferido (renderer fiel abre antes de salvar/marcar; sem
  chamadores internos novos no porte).
- 2026-12-15 19:1x — Teste novo vermelho observado; guardas
  portados 1:1 (`exigirLivroAberto` em salvar/marcas, mesmo
  helper do corrigir); setups de 8 testes existentes ganharam
  `livrosAbrir` (nenhuma assertiva mudou). Verde: suítes de
  livros/estudo/migração/guardas (82) e adjacentes b11 (34).
- 2026-12-15 19:49–19:55 — Semente sintética regenerada pelo
  porte (livro `a506f3df…`, 12 páginas); recaptura baseline
  fiel×porte nos dois temas (bounds 1100×700, estado travado,
  locale pt-BR): **0 CAIXA nos dois temas**; restavam só
  ESTILO do campo arXiv (1 no claro, 2 no escuro).
- 2026-12-15 20:0x–20:13 — Correção das cores no shim
  (`aplicarEstiloArxivCores`), `casca.html` pelo gerador,
  rebuild pela trava e recaptura do porte: **0 falhas nos
  dois temas** (73×73, exit 0 do comparador).
- 2026-12-15 20:1x — Gates finais (testes, check, fidelidade,
  hash do `casca.html` 3×), limpeza das bases de captura,
  este resultado. Commit do código: `6f394cb` (este
  RESULTADO vai no commit seguinte, como no precedente).

Os dois builds do `.app` (baseline e pós-fix) rodaram pela
trava `comum/pesado.sh` via `scripts/build-macos-assinado.sh`,
com o `.app` copiado para
`~/Library/Caches/summa-nativo/casca-b7-prova/SummaTauriB7.app`
(nunca em `/Applications`). O primeiro build, lançado em
segundo plano num turno anterior, não sobreviveu ao fim do
turno; refeito em primeiro plano no mesmo turno da recaptura.

## Fontes da fiel 1.5.3 (ref153, só leitura)

Guardas de livro aberto:

- `src/livros/leitura-host.cjs:122` — `abertos` é um `Map` em
  memória, populado só por `abrir` (`:133`).
- `src/livros/leitura-host.cjs:136-138` — `salvar(id, …)`:
  `abertos.get(id)`; sem entrada lança
  `livros: livro não aberto`, **antes** de qualquer leitura.
- `src/livros/leitura-host.cjs:147-149` — `corrigir` idem
  (já portado na fatia anterior).
- `src/livros/leitura-host.cjs:168-170` — `estado(id)` idem;
  devolve `{dir, indice, leuAte}` do livro em cache.
- `src/livros/marcas-host.mts:67-72` — `criarMarcasHost(leitor)`:
  `ler(id)` chama `leitor.estado(id)` primeiro; `:82` expõe
  `listar`/`marcar` por `ler` — logo as marcas exigem livro
  aberto **pela mesma porta do `estado`**, antes de validar
  a operação (`:73-78`).
- Fiação sem validação prévia: `livros-host.cjs:161-165`
  (`livros-abrir`/`-salvar-leitura`/`-corrigir-blocos`/
  `-marcas`/`-marcar` repassam ao host; o erro nasce no host).
- Renderer: `src/livros/leitor.mjs:133` abre
  (`livrosAbrir`) antes de salvar em `:195` (com
  `catch → erro()`, ou seja, o erro do host é observável na
  tela); `marcas-view.mjs` roda dentro do leitor aberto.
- Testes da própria fiel: `tests/livros-leitura.test.mjs:80`
  (`salvar` sem abrir lança), `tests/livros-marcas.test.mjs:37`
  (`listar` sem abrir lança), `tests/livros-blocos.test.mjs:119`
  (`corrigir` — fatia anterior).

Estante/layout:

- `src/livros-estante.css` (fiel) — `.livros-arxiv input{flex:1;
  min-width:0}`: **nenhuma regra de autor** para borda/fundo
  do campo; valem os UA de cada motor. O porte
  (`casca-real/src/livros-estante.css`) é idêntico (diff vazio).
- Cores computadas medidas na fiel (despejos travados):
  claro borda `rgb(118,118,118)`, fundo `rgb(255,255,255)`;
  escuro borda `rgb(133,133,133)`, fundo `rgb(59,59,59)`.
- Padrão de tema escuro sem atributo:
  `src/livros/leitor.css:89,93`
  (`:root[data-theme="dark"]` e media
  `prefers-color-scheme:dark` com `:root:not([data-theme])`).
- A deriva de `line-height` que gerou os 15 CAIXA de 2–4 px
  da G2 (14/12) já foi corrigida no porte em `d9064d4`
  (`aplicarEstiloLeitorLineHeight` em
  `casca-real/shim-boot.mjs`); a recaptura baseline abaixo
  revalidou **0 CAIXA** antes desta fatia tocar em CSS.

## Guardas salvar/marcas: divergência confirmada e portada 1:1

O porte gateava só `corrigir`. `livrosSalvarLeitura`,
`livrosMarcas` e `livrosMarcar` liam o livro direto do disco:
salvavam e marcavam livro nunca aberto nesta sessão.
Corrigido em `casca-real/livros-shim.mjs` (commit `6f394cb`):

- novo helper `exigirLivroAberto(id)` (lança
  `livros: livro não aberto`), usado por `salvar`,
  `corrigir` (refatorado para o mesmo helper, sem mudança de
  comportamento) e pelas duas portas de marcas;
- ordem 1:1 com a fiel: o gate vem **antes** de
  `prepararLivro`/`ehIdLivro` — id inexistente ou malformado
  recebe `livro não aberto`, como no host fiel (que não
  valida formato em `salvar`/`estado`/`corrigir`, só consulta
  o `Map`); nas marcas, o gate vem antes da validação da
  operação, como o `ler → estado` da fiel;
- a fila por livro (`0956690`) e o cálculo `leuAte` não
  mudaram: o gate roda dentro da função enfileirada, antes
  da leitura — os testes de fila/`leuAte` seguem verdes sem
  troca de assertiva.

Blast (provado por execução, não só por leitura): o renderer
fiel abre antes de salvar/marcar (`leitor.mjs:133→195`); no
porte não há chamador interno dos métodos gateados fora do
bridge (`shim-boot.mjs:3493` é só a lista de nomes); os
testes de migração já abriam antes. Os 8 testes de
`casca-estudo` que salvavam/marcavam sem abrir ganharam
`livrosAbrir` no setup (mesmo padrão da fatia anterior);
nenhuma assertiva foi alterada.

## Cache `abertos`: DECISÃO — não portar o conteúdo

A fiel cacheia o livro preparado (`leitura-host.cjs:122,133`):
`salvar`/`estado` leem `leitura.json` do disco mas usam
`total`/`passos`/`leituraBase.revisao` do cache (`:139,144,171`);
`corrigir` opera sobre os `blocos` cacheados e atualiza o
cache (`:153,164`). O porte é stateless assíncrono (relê o
disco a cada chamada, com fila por livro) e guarda só o
**conjunto de ids** abertos — suficiente para o gate.

A divergência observável exigiria mutação do disco **fora
do app** entre o `abrir` e as chamadas seguintes (editor
externo, corrupção, segundo processo escrevendo): não existe
no fluxo do app, que tem escritor único e persiste em
`guardarIndice` antes de devolver. Portar o cache de
conteúdo exigiria guardar o livro preparado em todos os
métodos (abrir/salvar/corrigir/marcas/exercício/quiz/prova/
tutor/resumo) e invalidar na regeneração do índice — blast
grande para ganho observável nulo. Registrado como lacuna;
o conjunto nunca despeja, como o `Map` fiel (nenhum dos
dois tem "fechar livro").

## Estante: recaptura fiel×porte antes×depois

Método (o das recapturas da varredura, G2): fiel 1.5.3 do
fonte ref153 via `scripts/capturar-153-b7.mjs` (CDP, despejo
estrutural opt-in com locale pt-BR recusando ≠pt e estado
travado exigindo `Paper do arXiv` no despejo); porte via
`scripts/provar-tauri-b7.mjs livros` com a sonda
`SUMMA_NATIVO_LADO_PROVA=estrutura` (canal
`sonda-estrutura.kept.json`, decodificado por
`estrutural-do-log.mjs`, locale pt-BR recusado se ≠pt).
Comparador: `scripts/estrutural-comparar.mjs`, página
inteira sem escopo, tolerância de 1 px do comparador.

- **Semente (sintética, a mesma dos dois lados)**: porte
  gerou `virgem/` em
  `~/Library/Caches/summa-nativo/casca-b7-prova` (livro
  `a506f3df923b…`, 12 páginas, capa, `estudo/`); a fiel
  copia `livros/` + lojas de estudo + `Notas/` para o seu
  runtime; cada corrida do porte usou uma cópia-snapshot
  (`semente-claro`/`semente-escuro`, logs limpos).
- **Viewport casado**: bounds 1100×700 dos dois lados
  (fiel `desk.bounds`, porte `janela-limites.json`);
  despejos de **73 linhas dos dois lados nos dois temas**
  (fiel×porte), locale `pt-BR` nos quatro. Fotos da
  janela 2200×1400 (retina), abertas e conferidas.
- **Fora das caixas**: nenhum dado real — todo lançamento
  por `scripts/isolamento-captura.mjs` (`lancarAppIsolado`,
  bases temporárias, matéria `Estudo (B.1)` conferida).

Antes (baseline, `leitor-*-estrutural-antes.txt`):

| par | linhas | falhas | composição |
|---|---|---|---|
| claro | 73×73 | 1 | ESTILO `border-top-color` do input arXiv: fiel `rgb(118,118,118)` × porte `rgb(128,128,128)` |
| escuro | 73×73 | 2 | ESTILO `background-color` `rgb(59,59,59)` × `rgb(32,32,32)` + borda `rgb(133,133,133)` × `rgb(128,128,128)` |

**0 CAIXA nos dois temas** (o comparador só publica
`CAIXA` além de 1 px): o artigo mede `[278,76,260,559]` dos
dois lados; o input mede fiel `[562,397,198,30]` × porte
`[562,398,198,29]` (dy=1, dh=1 — dentro do critério
“mais de 1 px é layout real” do Lucas e da tolerância do
comparador; registrado como resíduo ≤1 px honesto, sem
correção: forçar 30px seria número mágico sobre métrica
de UA que hoje passa no critério).

Causa raiz: sem regra de autor na fiel para borda/fundo do
campo, o valor computado é o do UA de cada motor
(Chromium × WebKit) — diferença de **motor**, não de
produto, mas visível e medida em ESTILO nos dois temas.
Correção em `casca-real/shim-boot.mjs`
(`aplicarEstiloArxivCores`, só no shim; nada em
`casca-real/src`): regra de autor com os valores computados
da fiel por tema — claro `border-color:rgb(118,118,118);
background-color:rgb(255,255,255)`; escuro (escopo
`:root[data-theme="dark"]` + fallback `@media
(prefers-color-scheme:dark)` com `:root:not([data-theme])`,
o padrão da própria fiel em `leitor.css:89,93`)
`border-color:rgb(133,133,133);background-color:rgb(59,59,59)`.
O comentário de `aplicarEstiloLeitorLineHeight`, que
deixava as cores “fora”, foi atualizado para apontar o
override irmão.

Depois (`leitor-*-estrutural-depois.txt`, dumps da fiel
reusados — lado fiel inalterado; porte recapturado do
build novo): **falhas 0, avisos 0 nos dois temas, exit 0**
do comparador. Cores do input no porte-depois: claro
`rgb(118)`/`rgb(255)`, escuro `rgb(133)`/`rgb(59)` —
iguais às da fiel. Artefatos em `capturas-aba-livros/`
(dumps `fiel-*.json`/`porte-*.json`, baseline
`porte-*-antes.json`, fotos `fiel-*.png`/`porte-*.png`/
`porte-*-antes.png`, relatórios `leitor-*-estrutural-
antes.txt`/`-depois.txt` e logs das corridas).

## Testes e gates (saídas reais)

Vermelho (antes dos guardas, só o teste novo):

```
✖ livros: salvar leitura e marcas sem abrir o livro recusam como a 1.5.3 e não gravam
  AssertionError [ERR_ASSERTION]: Missing expected rejection.
  expected: /livros: livro não aberto/   (tests/casca-estudo.test.mjs:411)
```

Verde (depois):

```
node --test --test-name-pattern="salvar leitura e marcas sem abrir" tests/casca-estudo.test.mjs
✔ … (1 pass)

node --test tests/casca-estudo.test.mjs tests/casca-livros-arxiv.test.mjs \
  tests/casca-livros-regenerar-indice.test.mjs tests/migracao-pasta-shims.test.mjs \
  tests/guardas-ci.test.mjs
ℹ tests 82  ℹ pass 82  ℹ fail 0

node --test tests/casca-b11-fatia12.test.mjs tests/casca-b11-fatia3.test.mjs
ℹ tests 34  ℹ pass 34  ℹ fail 0
  (na fatia anterior falhavam 1+5 por pdfjs-dist ausente;
  o `npm ci` desta worktree instalou as dependências)

npm run check            → check: sintaxe ok em 337 arquivos.
npm run verify:fidelidade → ok — 673 arquivos conferem com desk/src v1.5.3
node scripts/gerar-shim-casca.mjs ×3 → sha256 casca.html idêntico:
  2979bcc1651aacc0af1c0e7364910b59dbd0047aab0d9f601cb820927fb7213e
  (CSP sha256-wuHCcUpSwJsnZomfE9b5JwdUir0UrB4wscrSySIARGg=)
```

`tests/migracao-pasta-e2e.test.mjs` roda **skip local**
(“binário do porte não construído localmente; o CI roda
depois do build”) — observado, não é verde local; o `.app`
das recapturas não é o artefato que esse teste procura.
Nenhum Rust foi tocado (só JS/CSS da casca): sem suíte
Rust nesta fatia.

## Lacunas / fora de escopo

- Cache de conteúdo do `abertos` da fiel não portado
  (DECISÃO acima) — divergência só com mutação externa do
  disco entre chamadas.
- Input arXiv 1 px mais baixo no porte (29×30, dy=1):
  dentro do critério >1 px e da tolerância do comparador;
  sem correção (ver Estante).
- `leitor.mjs` salva com `catch → erro()`: corrida de
  salvar antes do `abrir` resolver mostra o erro fiel —
  comportamento preservado pelo gate (é o mesmo erro).
- Item 7 segue `[~]`: o par da estante zerou nesta
  recaptura, mas a baixa do item é do Duet (revisão/merge),
  incluindo o restante da tela (leitura/índice) já coberto
  pelas fatias mescladas.

## Disco e limpeza

- `df -k /` ao fim: **48.129.596 KiB livres** (mínimo
  exigido 28.311.896). Carga no início das medições: 2,4
  (1 min); builds pela trava `comum/pesado.sh`.
- Apps encerrados pelos próprios scripts de captura
  (`derrubar`); `pgrep` pelas bases desta fatia: vazio ao
  fim. Bases temporárias removidas (`runtime153-b7-*`,
  `semente-*`, `iso-capturar-153-b7-*`/`iso-provar-tauri-b7-*`
  das corridas de hoje). Mantidos, como convenção da
  prova B.7: `virgem/` (semente regenerada) e
  `SummaTauriB7.app` em `casca-b7-prova`. A trava
  `pesado.trava` ao fim era de outro agente
  (`cargo test testes_notificacao`) — intocada.

## Arquivos

- `summa-nativo/tauri/casca-real/livros-shim.mjs` (guardas)
- `summa-nativo/tauri/casca-real/shim-boot.mjs` (cores arXiv)
- `summa-nativo/tauri/casca.html` (pelo gerador)
- `summa-nativo/tauri/tests/casca-estudo.test.mjs`
  (teste novo + setups com `livrosAbrir`)
- `summa-nativo/tauri/capturas-aba-livros/` (dumps, fotos,
  relatórios estruturais, logs)
- `summa-nativo/tauri/RESULTADO-ABA-LIVROS.md` (este arquivo;
  vai no commit seguinte ao `6f394cb`)

