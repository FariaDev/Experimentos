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

## O que falta verificar

- macOS e Windows não verificados localmente. O [workflow multiplataforma no commit da correção](https://github.com/FariaDev/Experimentos/actions/runs/50646291190) foi disparado, mas os resultados desses runners ainda não estavam disponíveis na verificação local.
- Tema escuro pós-correção, seleção de trecho e reabertura do app real após salvar. A verificação desta rodada cobriu a abertura no claro, a lista e a gravação em disco.
- Nenhum item de `PARIDADE.md` foi marcado como fechado.
