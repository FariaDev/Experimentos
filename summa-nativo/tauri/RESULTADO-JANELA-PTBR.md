# Resultado — locale pt-BR no `test:janela` (fatia janela-ptbr)

## Progresso

- 15/12 10:58 — Início na worktree `janela-ptbr` (branch `t3/janela-ptbr`, base
  `7accd8a`). Carga 4,63 e disco 58.866.860 KiB livres em `/` no início.
  Hipótese inicial pela leitura do código: a semente de `testes-janela/executar.mjs`
  (`semearCascaJanela`) escreve `estado.json` **sem** `uiLanguage`; sem idioma
  salvo, o produto resolve do locale do sistema (salvo > sistema em
  `src-tauri/src/lib.rs` `resolver_idioma_ui`/`locale_sistema_do_processo`, e no
  renderer `casca-real/shim-boot.mjs` via `?lang=`/`navigator.language`). O
  `AppleLanguages` do sistema aqui é `(en-BR, pt-BR)` e o `LANG` do shell é
  `C.UTF-8`, então o resolvido é `en`. Reproduzindo com o bundle release
  existente (08:46) antes de corrigir.
- 15/12 10:58 — Reprodução (bundle existente, `SUMMA_TESTE_SO=casca-livre`):
  caso ✓ em 12,4 s, mas a foto `testes-janela/saida/casca-livre.png` saiu toda
  em inglês (“Summa — Explore”, “Explore session”, “What do you want to
  study?”, “Open PDF”, “Create a course”, “Ask here.”). O `desk.log` da
  semente gravou o redirect `casca.html?tema=claro&lang=en` e o `estado.json`
  persistiu `uiLanguage: ""`. Causa provada: semente sem `uiLanguage` →
  resolvido cai no locale do sistema (`en-BR` primeiro no `AppleLanguages`,
  `LANG=C.UTF-8`) → `?lang=en` → UI em inglês. Não é bug de produto: é o
  mecanismo fiel (salvo > sistema) com a entrada do harness faltando; os
  harnesses fiéis (B6, varredura G2) travam pt-BR na semente + argv + LANG.
- 15/12 10:59 — Correção só no harness (`testes-janela/executar.mjs`):
  `uiLanguage: 'pt-BR'` na semente de `estado.json`; lançamento com
  `-AppleLanguages (pt-BR)` no argv e `LANG`/`LC_ALL=pt_BR.UTF-8` no env
  (os três canais que o produto já honra, mesmo precedente do B6/G2; nenhum
  override de produto, nada em `casca-real/src`/`casca.html`). Os dois casos
  de casca ganharam afirmação comportamental `lang=pt-BR` na linha
  `desk.endereco` do boot (regressão: volta a falhar se nascer em inglês).
  Verde parcial com o bundle existente: `casca-livre` ✓ 13,4 s, foto agora
  em pt-BR (“Summa — Livre”, “Nenhum material”, “Escolha um PDF da
  biblioteca ou abra um arquivo local.”), `desk.log` com `lang=pt-BR` e
  `uiLanguage` persistido `'pt-BR'`. `npm run check` ok (331 arquivos);
  `guardas-ci` + `isolamento-captura` 34/34. O bundle das 08:46 difere da
  base `7accd8a` em 5 arquivos (conferir/sidechat/leitor-legado), então a
  prova final 10/10 roda com bundle novo construído pela trava.
- 15/12 11:03 — Bundle novo da árvore `7accd8a` pela trava
  (`../comum/pesado.sh npm run tauri build`, `CARGO_HOME`/`CARGO_TARGET_DIR`
  do pedido); `.app` copiado para pasta própria
  (`~/Library/Caches/summa-nativo/janela-ptbr/…`, nunca `/Applications`) e
  usado via `SUMMA_TESTE_BIN`. O `Summa.app` das 11:07 no cache é de outra
  branch, não foi usado. O `prebuild` não alterou o `casca.html` versionado.
- 15/12 11:10 — Prova final: `npm run test:janela` completo **10/10 em
  47,1 s** no bundle novo. Os dois `desk.log` da casca gravaram
  `casca.html?…&lang=pt-BR`. Fotos conferidas uma a uma:
  `casca-livre.png` em pt-BR (“Summa — Livre”, “Sessão livre”, “O que você
  quer estudar?”, “+ Abrir PDF”, “PDF pelo tutor”, “Criar matéria”,
  “Pergunte aqui.”, “Conferir”, “automático” — os mesmos pontos que saíam
  “Explore session”, “What do you want to study?”, “Create a course”,
  “Ask here.”) e `casca-curso.png` em pt-BR (“Summa — Cálculo ILucas”,
  “Livre/Caderno/GeoGebra/Livros”, “Estudar”, “Buscar…”, “Nenhum material”,
  “Solte um PDF aqui”, “Abrir/Pasta/Pedir ao tutor”, “Cancelar”, “Conferir”,
  “Chamando o tutor”). Vermelha/verde já registradas acima; nenhum
  processo do harness nem `opencode serve` das bases isoladas ficou vivo
  (os `serve` da casa real são do usuário, intocados).

## Causa

`testes-janela/executar.mjs` semeava os casos de casca sem `uiLanguage` e
lançava o app sem preferência de idioma por processo. Sem idioma salvo, o
produto resolve do sistema — fiel ao desenho (`salvo > sistema` em
`resolver_idioma_ui`/`locale_sistema_do_processo`, `src-tauri/src/lib.rs`;
redirect `?lang=` em `src/main.js`; `idiomaDoLocaleSistema` em
`casca-real/shim-boot.mjs`): aqui `AppleLanguages=(en-BR, pt-BR)` e
`LANG=C.UTF-8` ⇒ resolvido `en` ⇒ foto em inglês, embora os retratos/pixels
passassem (o harness não lia texto nenhum da casca). Não é bug de produto:
faltava ao harness a mesma trava pt-BR que os harnesses fiéis já usam
(`provar-tauri-b6.mjs` cenário config, varredura G2): semente
`uiLanguage: 'pt-BR'` + `-AppleLanguages (pt-BR)` + `LANG/LC_ALL=pt_BR.UTF-8`.

## Mudança (só harness, nenhum override de produto)

Em `summa-nativo/tauri/testes-janela/executar.mjs`:

1. `semearCascaJanela`: `uiLanguage: 'pt-BR'` no `estado.json` semeado (o
   salvo manda na resolução dos dois lados, Rust e shim).
2. `SessaoApp`: todo lançamento com `-AppleLanguages (pt-BR)` à frente do
   argv (vira a 1ª língua preferida no Rust; o parser ignora o par e segue
   achando o `--pdf`) e `LANG`/`LC_ALL=pt_BR.UTF-8` no env base (move o
   `navigator.language` do WKWebView), antes de `...envExtra`.
3. Casos `casca-livre` e `casca-curso`: afirmação comportamental
   `lang=pt-BR` na linha de boot `desk.endereco` — regressão volta a
   falhar se a casca nascer em inglês em vez de só aparecer na foto.

`scripts/isolamento-captura.mjs`, `casca-real/src`, `casca.html`,
`src-tauri/` e `src/` intocados; `ESTADO.md`/`PARIDADE.md` intocados.

## Prova (saídas reais)

- Vermelha (antes, bundle 08:46, `SUMMA_TESTE_SO=casca-livre`):
  `✓ casca-livre (12.4 s)` com foto em inglês e `desk.log`
  `casca.html?tema=claro&lang=en`, `uiLanguage` persistido `""`.
- Verde parcial (depois, mesmo bundle): `✓ casca-livre (13.4 s)`, foto
  pt-BR, `lang=pt-BR`, `uiLanguage` persistido `'pt-BR'`.
- Verde final (bundle novo da árvore, cópia própria via `SUMMA_TESTE_BIN`):
  `npm run test:janela` → **10/10 casos passaram em 47.1 s**
  (boot-eventos, primeira-pagina “física 1 de 1000 · impressa i”,
  salto-impressa-700, busca-contador “1 de 3”, chat-formulas,
  geogebra-carregado, tema-claro, casca-livre, casca-curso, tema-escuro);
  textos/fotos pt-BR conferidos nas duas fotos de casca (acima).
- `npm run check` → `check: sintaxe ok em 331 arquivos.`
- `npm run verify:fidelidade` →
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3`.
- Adjacentes: `node --test tests/guardas-ci.test.mjs
  tests/isolamento-captura.test.mjs` → 34/34.

## Lacunas / decisões

- Fora da casca, os 8 casos de fatia (`SUMMA_NATIVO_CASCA=0`) já eram pt-BR
  por texto fixo do calço (retratos “física … · impressa …”); a trava de
  argv/env vale para eles também, sem mudar o comportamento observável.
- Não toquei `ambienteIsolado` de propósito: outros roteiros provam de
  propósito o virgem em inglês (`provar-tauri-b11r5menu`) e perderiam esse
  controle se a trava morasse no módulo comum.
- Nada fora do harness precisou mudar; o menu nativo do SO segue o mesmo
  `?lang=` resolvido, sem lacuna nova registrada nesta fatia.

## Commit e disco

- Commit local do código+harness: `3b6d9c411063221e41f4098d0f16dd674eafaa4e` (branch `t3/janela-ptbr`,
  sem trailer, sem push). Este RESULTADO entra no commit de registro
  seguinte; o hash final da branch vai na resposta ao orquestrador.
- Disco livre final em `/`: 58.444.416 KiB (`df -k /`, 19% usado).
