# RESULTADO — dívida B de sementes, lote D (divida-sementes-d)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/divida-sementes-d`, branch
`t3/divida-sementes-d`, base `t3/guarda-sementes-ci` `04f5b62e`. Sem build,
sem abrir app/fiel, sem recapturar; `ESTADO.md`, `PARIDADE.md` e `casca-real/`
intocados; sem push, sem stash, sem subagentes, sem trailer. `node_modules`
copiado por `rsync -a` da `fase-1` (worktree veio sem).

## 1. Migração por arquivo (11 entradas da allowlist)

Todas as sementes foram para funções novas acrescentadas **no fim** de
`scripts/semente-estado-travado.mjs` (presets existentes não foram reordenados
nem alterados; os dois `import` no topo só ganharam `symlinkSync` e
`DESCRITOR_TUTOR`/`SESSAO_TUTOR`). Instante sempre por parâmetro; nenhum
`Date.now()` dentro do módulo. O que cada função grava no disco é o mesmo
conteúdo byte a byte do bloco inline antigo.

| Arquivo | O que saiu | Função/preset do módulo | Bytes gravados (idênticos ao código antigo) |
|---|---|---|---|
| `scripts/capturar-153-b11editor.mjs` | `function semearRuntime()` (fiel) inline | `semearRuntimeB11Editor({lado:'fiel', ...})` | `config.json`/`desk.json`/`estado.json` indent 1, `pdf-notes.json` = `{"curso-b1": []}\n`, PDF avulso `gerarPdfComOutline()` (29 652 B), limpa runtime/HOME |
| `scripts/provar-tauri-b11editor.mjs` | `function semearRuntime()` (porte) inline | `semearRuntimeB11Editor({lado:'porte', ...})` | `config.json` (com `language:"pt-BR"`) / `estado.json` indent 1, `estudo/pdf-notes.json` = `{"curso-b1": []}\n`, mesmo PDF avulso, limpa runtime/HOME |
| `scripts/provar-tauri-b11porte.mjs` | bloco `(nível do módulo)` (rm/mkdir, config/estado/tutor-sessoes) | `semearRuntimeB11Porte({...})` | `config.json`, `estado.json` e `estudo/tutor-sessoes.json` minificados + `\n` (2 sessões, T1/T2 e rótulos por parâmetro) |
| `scripts/provar-tauri-b11-ambitus-gui.mjs` | `function semear(runtime)` inline | `semearRuntimeB11AmbitusGui({...})` | `config.json`/`estado.json`/`desk.json` indent 2 + `\n` e `caderno-sintetico-ambitus.xopp`; devolve o caminho do `.xopp` |
| `scripts/provar-tauri-b11.mjs` | `function resetarSemente()` e cópia `cpSync` de nível do módulo | `copiarSementeDeOrigem({origem, destino, limparDestino?})` | cópia recursiva da semente B.7; `limparDestino:true` nos cenários de reset/retry, omitido na cópia inicial (preserva sobra) |
| `scripts/capturar-153-cdp.mjs` | `function semearRuntime(runtime, tema)` inline | `semearRuntimeCapturar153Cdp({raiz, tema, opencodePath})` | `config.json`/`desk.json`/`estado.json` indent 2 + `\n`; `opencodePath` vira `''` se o caminho não existe (como antes) |
| `scripts/capturar-153-fatia-janela.mjs` | `function semearRuntime()` inline | `semearRuntimeFatiaJanela153({raiz, tema, opencodePath, pack938, homeIso, criarSessao})` | `config.json`/`desk.json` indent 2 + `\n`, symlink `geogebra` → pack, limpa runtime/HOME; `criarSessao` mantém a chamada externa `createNativeConversation` com as mesmas opções |
| `scripts/provar-tauri-nota-markdown.mjs` | `function semearRuntime(dir, tema)` inline e constantes da semente | `semearRuntimeNotaMarkdown({raiz, tema, instanteMs})` + `NOTA_MARKDOWN_SEMENTE` | nota `.md`, `config.json`/`estado.json` minificados + `\n`, `estudo/tutor-sessoes.json` e `estudo/cards.json` minificados **sem** `\n`; `started`/`createdAt` por parâmetro |
| `scripts/provar-pdf-escala.mjs` | `function semearRuntime(runtime)` inline | `semearRuntimePdfEscala(runtime, instanteMs)` | `Aula-base.pdf` (`%PDF-1.7 aula-base sintética da prova pdf-escala\n`), `config.json`/`estado.json` minificados + `\n`, sha256 real do PDF, timestamps ISO por parâmetro; devolve `free/s1/materials` |
| `scripts/provar-mediabox-n37.mjs` | `function semearPorte()` inline | `semearRuntimeMediaboxN37(runtime, instanteMs)` | limpa runtime, `Aula-base.pdf` (`%PDF-1.7 aula-base sintética da prova n37\n`), `config.json`/`estado.json` minificados + `\n`, sha256 `'0'.repeat(64)`, timestamps ISO por parâmetro |
| `scripts/guarda-sementes-allowlist.json` | 11 entradas removidas (11 × 6 linhas = 66 linhas; só deleções) | — | 112 → **101** entradas; permanece só `provar-tauri-b11porte.mjs::conferirSementeSintetica` (guarda harness de leitura, não é semente de par) |

## 2. Prova comportamental byte a byte (fixture gerada antes da mudança)

Antes de qualquer edição, a fixture `tests/fixtures/semente-estado-travado-d.json`
(72 KB, `gerado_antes_da_mudanca: true`) foi gerada executando os **textos
antigos** extraídos de `git show HEAD:./scripts/...` (`04f5b62e`) em `vm`, com
relógio fixo `1797065820000` (`2026-12-12T08:57:00.000Z`), e fotografando
diretórios, links simbólicos e conteúdo (texto e binário) de cada caso —
inclusive os dois temas (claro/escuro) dos pares.

`tests/semente-estado-travado-d.test.mjs` (9 testes, todos verdes) chama cada
função nova com os mesmos inputs e compara **byte a byte** com a fixture:

- `B.11 editor fiel e porte`: 4 casos (claro/escuro) — 5/4 arquivos, 5/6 dirs,
  PDF binário comparado byte a byte (29 652 B).
- `B.11 editor: par fiel × porte tem o mesmo dado lógico`: projeção dos dados
  (curso, tema, bounds, chat/pdf, pdf-notes, PDF) tem o mesmo
  `hashEstadoDados` (`sha256`) nos dois lados.
- `B.11 porte`: export claro e mini escuro (T1/T2 e rótulos diferentes).
- `B.11 Ambitus GUI`: claro/escuro + retorno do `.xopp`.
- `B.11 cópia B.7`: inicial preserva sobra; reset limpa e copia.
- `capturar-153-cdp`: claro/escuro com fake existente e caso sem fake (`''`).
- `capturar-153-fatia-janela`: claro/escuro, link `geogebra`, callback de
  sessão conferido (`{runtime, courseId:'curso-sintetico', engine:'opencode'}`).
- `nota-markdown`: claro/escuro + retorno da nota.
- `pdf-escala` e `mediabox-n37`: bytes exatos (PDF, config, estado, sha,
  timestamps ISO do instante fixo).

## 3. Gates

- `node --test tests/semente-estado-travado-d.test.mjs`:
  `tests 9 / pass 9 / fail 0 / cancelled 0 / skipped 0 / todo 0` (exit 0);
  `node --test tests/guarda-sementes.test.mjs`: `tests 7 / pass 7 / fail 0`.
- `npm test` inteiro em bash (após a última edição; com `node_modules` da
  `fase-1` sincronizado):
  `tests 1061 / suites 9 / pass 1058 / fail 0 / cancelled 0 / skipped 3 /
  todo 0`, `duration_ms 67477.309917`, `EXIT_TEST=0`.
- `npm run check`:
  `check: sintaxe ok em 403 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 101 entrada(s) na allowlist conferem; 65 declarações no módulo travado.`
  `EXIT_CHECK=0`.
- `npm run verify:fidelidade`:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
  `EXIT_FID=0`.

## 4. Lacunas

- Sem build, abertura de app/fiel, captura ou recaptura (por pedido): o
  comportamento real da fiel 1.5.3 e do bundle Tauri não foi exercitado; a
  prova é a fixture do código antigo + testes das funções do módulo + gates.
- Fixture com relógio fixo `1797065820000`: os scripts continuam passando o
  instante atual (`Date.now()`) em `nota-markdown`, `pdf-escala` e
  `mediabox-n37`; o formato do ISO/`started` é o mesmo, mas o valor muda a
  cada execução real (como antes).
- `capturar-153-fatia-janela`: o arquivo de conversa nativa em si continua
  sendo criado pelo módulo externo da fiel (`conversations.cjs`) via callback
  `criarSessao`; a fixture usa um callback determinístico e prova os bytes de
  `config.json`/`desk.json` e o symlink, não a gravação interna do módulo
  externo. O alvo do symlink na fixture é `/tmp/pack938-fixture` (o pack real
  não foi aberto/copiado).
- `provar-tauri-b11`: a cópia foi provada com uma origem B.7 sintética
  (config/estudo/livros) e com sobra no destino; o cache real
  `~/Library/Caches/summa-nativo/casca-b7-prova/virgem` não foi usado.
- `provar-tauri-nota-markdown`: a guarda `conferirSementeSintetica` era
  chamada no meio do corpo antigo (antes de gravar `tutor-sessoes.json`/
  `cards.json`) e agora é chamada logo após a função do módulo gravar tudo; no
  caminho de sucesso os bytes são idênticos, mas numa falha de guarda a pasta
  temporária isolada pode conter esses dois arquivos já escritos.
- Sem verificação nos outros SOs (o `guarda-sementes` já documenta a
  limitação de caminhos fora do macOS); nenhum critério/tolerância foi mudado.
