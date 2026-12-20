# Rodada 3, tarefa 7 — Diálogo de anotações no Linux

A branch `devin/fix-anotacao-linux` saiu de `origin/summa-nativo/fase-1` em `a695f02a`. A correção se limita às anotações; não altera a corrida de abertura do B.7 nem o Caderno, que estão com outra equipe.

## Referência e reprodução

Summa 1.5.3 (`FariaDev/summa`, tag `v1.5.3`, `4ff6c306`, somente leitura) e porte Tauri em Ubuntu 22.04, WebKitGTK 2.50.4, Xvfb, viewport 1191 × 763, tema claro. Usei runtimes independentes via `isolamento-captura.mjs`, matéria e PDF sintéticos, sem anotações prévias. Abri **Anotações do material** com `Ctrl+Shift+N` (atalho real X11). É o diálogo do PDF, não o Xournal++.

| Build | Resultado | Captura |
| --- | --- | --- |
| Electron 1.5.3 | “Nenhuma anotação ainda. Selecione um trecho no PDF para anotar.” | [1.5.3](fix-anotacao-linux-evidencias/fiel-1.5.3.png) |
| Tauri `a695f02a` | `undefined is not an object (evaluating 'annotCore.scopeOf')` | [antes](fix-anotacao-linux-evidencias/porte-antes.png) |
| Tauri com a correção desta branch | Mesma mensagem da 1.5.3, sem erro; a anotação sintética salva apareceu na lista e em `estudo/pdf-notes.json`. | [depois](fix-anotacao-linux-evidencias/porte-depois.png) |

O relatório [da rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/linux-pares-faltantes/devin/relatorios/linux-pares-faltantes.md#tinta--anotação-do-pdf) documentou o mesmo erro nos dois temas. Estas capturas demonstram a correção funcional no claro, não são uma comparação de paridade visual.

## Causa raiz e correção

Os caminhos abaixo são relativos a `summa-nativo/tauri/` no commit-base. Em `casca-real/shim-boot.mjs:3762–3764,3794–3798`, `obterEstudoB7()` pode criar e memorizar `estudoB7` antes de `casca-real/nucleos-casca.mjs:121` publicar `__summaB7`. A criação nessa janela congela `annotCore` como `undefined` (`casca-real/estudo-shim.mjs:157–164`). Quando o diálogo pede `studyNotesRead` (`casca-real/src/pdf/pdf-notes.mjs:251–268`), o delegado pega a mesma instância (`casca-real/shim-boot.mjs:5115–5121`), e `escopoAtual` chega a `annotCore.scopeOf` (`casca-real/estudo-shim.mjs:243–249,409–432`). A gravação também passa por `escopoAtual`.

O WebDriver confirmou que o núcleo **já estava publicado** quando o erro apareceu: isso descarta uma ausência permanente do módulo no build. O teste controlado mostra que emitir `casca-estudo-ciclo` antes da publicação já basta para envenenar o cache; a captura real não distingue qual gatilho do primeiro boot ocorreu primeiro.

Nesta branch, `shim-boot.mjs` fornece um acesso tardio só a `studyannotations`. O host de anotações em `estudo-shim.mjs` usa o núcleo injetado se já estiver disponível e, caso contrário, consulta o que foi publicado quando precisa dele. Leitura, normalização e gravação continuam usando o mesmo núcleo e o mesmo formato de dados. Regenerei `casca.html`. O cache compartilhado, a emissão do ciclo e o harness B.11sel ficaram intactos.

## Regressão

O [teste de anotação](../../summa-nativo/tauri/tests/casca-anotacao-boot.test.mjs) dispara o evento inicial com o núcleo ainda indisponível, publica o núcleo e verifica a primeira leitura vazia, a gravação e a leitura do item salvo. Faz parte de `npm test`.

```sh
# A partir de summa-nativo/tauri:
node --test tests/casca-anotacao-boot.test.mjs
```

- Base: `Cannot read properties of undefined (reading 'scopeOf')`; `# pass 0`, `# fail 1`.
- Com a correção (`d716fc97`): `ok 1 - Anotações do material na primeira leitura após o evento inicial de janela`. A execução conjunta com os testes de anotações, seleção/tinta e ciclo registrou `# tests 17`, `# pass 17`, `# fail 0`.

## Suíte Linux

Ubuntu 22.04, Node 22.24.0. Node, Bun e Bend estavam no `PATH`. A primeira execução de `npm test` com `REQUIRE_BEND=1` no ambiente deu uma falha no teste que simula Bend ausente; a variável só deve estar no passo `npm run test:proof`, como no CI.

| Comando | Saída |
| --- | --- |
| `npm test` | `# tests 2252`; `# pass 2247`; `# fail 0`; `# skipped 5`. |
| `npm run check` | `check: sintaxe ok em 732 arquivos.` A guarda de sementes conferiu 57 entradas da allowlist e 205 declarações do módulo travado. |
| `npm run verify:fidelidade` | `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run test:parity` | `test:parity: 3 verificadores de paridade ok.` |
| `REQUIRE_BEND=1 npm run test:proof` | `ALL PROOFS CHECK`; `test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).` |
| `cargo test` (em `src-tauri`) | `test result: ok. 577 passed; 0 failed; 2 ignored; 0 measured; 0 filtered out; finished in 3.52s` |
| `npm run test:tear` | `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)` |
| `npx tauri build --debug --no-bundle` | ``Finished `dev` profile [unoptimized + debuginfo] target(s) in 21.59s``; prova no WebKitGTK: `Anotação sintética visível na lista e gravada em estudo/pdf-notes.json`. |

## Rodada 4 — rebase, persistência e tema escuro

Rebase sobre `origin/summa-nativo/fase-1` em `bb477bab`, sem alterar a correção. O gerador informou `shim inalterado`. O [workflow da rodada 3](https://github.com/FariaDev/Experimentos/actions/runs/50646291190) terminou verde, com Node e Rust completos em Linux, macOS e Windows; esse resultado não substitui o CI da ponta da rodada 4.

### Linux: salvar e reabrir nos dois temas

Ubuntu 22.04, WebKitGTK 2.50.4, Xvfb, viewport 1191 × 763, DPR 1, interface em português. A referência usou a tag `v1.5.3` (`4ff6c306`), sem alterar o repositório original. Os apps usaram perfis separados criados com `isolamento-captura.mjs`, o mesmo curso e PDF sintéticos, tutor desligado e nenhuma anotação prévia. A captura foi feita após renderizar a página e terminar as transições.

No porte, `Ctrl+Shift+N` abriu **Anotações do material** com a mensagem de estado vazio e o formulário, sem erro. Em cada tema, digitei “Anotação sintética — limite de uma função” e cliquei **Salvar anotação**. A nota ficou visível na lista e gravada em `estudo/pdf-notes.json`. Encerrei a sessão WebDriver, confirmei a saída do processo, abri o mesmo perfil num novo PID e conferi o texto integral na lista. A referência foi aberta pela ação do leitor para comparar o mesmo formulário vazio.

| Tema | Fiel 1.5.3 | Porte, formulário vazio | Porte, após reabrir | Mapa de diferenças |
| --- | --- | --- | --- | --- |
| Escuro | [Diálogo](fix-anotacao-linux-evidencias/fiel-escuro-dialogo.png) | [Diálogo](fix-anotacao-linux-evidencias/porte-escuro-dialogo.png) | [Nota persistida](fix-anotacao-linux-evidencias/porte-escuro-reaberto.png) | [Diff](fix-anotacao-linux-evidencias/diff-escuro-dialogo.png) |
| Claro | [Diálogo](fix-anotacao-linux-evidencias/fiel-claro-dialogo.png) | [Diálogo](fix-anotacao-linux-evidencias/porte-claro-dialogo.png) | [Nota persistida](fix-anotacao-linux-evidencias/porte-claro-reaberto.png) | [Diff](fix-anotacao-linux-evidencias/diff-claro-dialogo.png) |

### Comparação pixel a pixel

Para cada coordenada, contei a maior diferença absoluta nos canais RGB; magenta representa delta de 1 a 32, vermelho representa delta maior que 32. Comparei o viewport inteiro (908.733 pixels) e um recorte fixo que contém o diálogo dos dois lados (x = 345–845, y = 221–541, 160.821 pixels). Os pares não são pixel-idênticos.

| Tema | Viewport: qualquer delta / delta > 32 | Recorte: qualquer delta / delta > 32 |
| --- | ---: | ---: |
| Escuro | 397.865 (43,78%) / 24.436 (2,69%) | 9.548 (5,94%) / 6.231 (3,87%) |
| Claro | 84.905 (9,34%) / 24.191 (2,66%) | 9.922 (6,17%) / 6.186 (3,85%) |

A caixa mede 500 × 319,5 px CSS na 1.5.3 e 500 × 319 no porte, nos dois temas. Dentro do recorte, as diferenças visíveis aparecem sobretudo nas bordas dos glifos, nos contornos e na sombra. Fora dele, também aparecem no painel do PDF e no cromo da janela. O percentual alto do viewport escuro não indica uma troca de cores do diálogo: 357.254 dos 397.865 pixels diferentes (89,79%) variam apenas 1 nível RGB, espalhados principalmente pelo fundo. No claro, 48.949 dos 84.905 pixels diferentes (57,65%) variam apenas 1 nível.

As cores computadas de fundo, texto, campo e botão coincidem entre os apps nos dois temas. No escuro, o fundo é `#393939`, o campo é `#161616`, o texto é `#f4f4f4` e o botão primário usa `#161616` sobre `#e6e6e6`. Os contrastes são 10,50:1 para texto/fundo, 16,45:1 para texto/campo e 14,50:1 para o botão. As diferenças medidas não se traduziram em defeito no diálogo: não houve texto ilegível, quebra diferente, elemento ausente ou superfície clara indevida, e o formulário abriu, salvou e recuperou a nota nos dois temas. Por isso, não alterei CSS nem tokens. Isso não equivale a paridade visual pixel a pixel do aplicativo.

### Suítes e pendências

| Verificação local, Linux | Resultado |
| --- | --- |
| `npx tauri build --debug --no-bundle` | `Finished dev profile [unoptimized + debuginfo] target(s) in 2m 36s`. |
| `npm test` | `# tests 2253`; `# pass 2248`; `# fail 0`; `# skipped 5`. |
| `npm run check` | `check: sintaxe ok em 732 arquivos.` |
| `npm run verify:fidelidade` | `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run test:parity` | `test:parity: 3 verificadores de paridade ok.` |
| `REQUIRE_BEND=1 npm run test:proof` | `ALL PROOFS CHECK`; 77 módulos vendored, 75 artefatos conferidos. |
| `npm run test:tear` | `200/200 passed, 0 failed (2400 steps)`. |
| `cargo test --locked --features tauri/custom-protocol` (debug, HOME/XDG isolados) | `577 passed; 0 failed; 2 ignored`. |

O [CI desta branch](https://github.com/FariaDev/Experimentos/actions/workflows/summa-nativo-tauri-builds.yml?query=branch%3Adevin%2Ffix-anotacao-linux) é a fonte de resultados para Linux, macOS e Windows. Em cada linha da matriz roda `npm test`, fidelidade, sintaxe, paridade, provas Bend obrigatórias, tear e `cargo test --locked --release --features tauri/custom-protocol` sem filtro de teste. A interface não foi exercitada no macOS ou Windows nesta sessão; a prova Linux não cobre seleção de trecho nem desenho de marca.

#### CI da rodada 4

Na [tentativa 1](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/attempts/1), no SHA de código `362658b51c8e142b44083fd19c8478a93c898e45`, a matriz principal estava assim no fechamento deste relatório:

| Sistema | Checagem rápida | Job completo |
| --- | --- | --- |
| Linux | [Verde](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300366661) | [Verde — Node e Rust](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156313531954) |
| Windows | [Verde](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300366674) | [Verde — Node e Rust](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156313531893) |
| macOS | [Verde](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300366643) | [Em andamento — etapas Node e Rust verdes](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156313531948) |

Também passaram a [verificação de SHA](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300314319), o [teste Linux com dois monitores](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300314636) e o [teste Linux de notificações](https://github.com/FariaDev/Experimentos/actions/runs/50653551759/job/156300366608). O job completo de macOS saiu da fila após a espera prolongada e ainda não tinha conclusão registrada. Não houve reruns. Este commit altera só o relatório; os links identificam o SHA de código testado.

**Status: parcial.** Falta verificar a conclusão verde do job completo de macOS e da tentativa 1 e obter mais duas tentativas completas verdes nos três sistemas no mesmo SHA de código. Nenhum item de `PARIDADE.md` foi marcado como fechado.
