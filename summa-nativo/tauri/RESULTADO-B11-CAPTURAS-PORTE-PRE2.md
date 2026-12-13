# RESULTADO B.11 — Pré-merge 2 das capturas-porte (reprep2 sobre o tip da fase 1)

Pré-merge 2 da fatia B.11 capturas-porte sobre o tip atual da fase 1.
Worktree `capturas-porte-pre2`, branch `t3/b11-capturas-porte-pre2`,
base `5e22d1c` (`5e22d1ce79ddb63db5f9e0a3c140099af37718c9`). Merge do
tip do repreparo 2 da fatia, `b0ef815`
(`b0ef815951ce84d4220cdd2087e94f405d0bfe34`, branch
`t3/b11-capturas-porte-reprep2` sobre `d6a2642` — a base comum dos
dois lados). Nenhuma outra árvore tocada. `ESTADO.md` intocado. Sem
push. Nenhum app lançado; nenhum harness de captura re-executado
nesta fatia.

**Tip do merge:** `d3210b87c47fafb116906332cc6546d600cc3440`
(pais: `5e22d1c` + `b0ef815`), com este RESULTADO no commit seguinte.
29 arquivos, 1284 inserções, 16 deleções contra `5e22d1c` (o delta
exato da fatia sobre `d6a2642`, fora o `casca.html` regenerado).

**Veredito:** merge resolvido como união conferida nos dois sentidos.
Um único conflito git (`casca.html`, gerado); os demais compartilhados
auto-mesclaram e foram conferidos por diff contra os dois lados.
Suíte npm verde (seção Provas). Cargo, `test:janela` e
`test:atualizador` seguem pendentes declarados para a suíte do merge
(proibidos nesta fatia).

## Mapa de conflitos

1. **`casca.html` — único conflito git.** Nunca editado à mão:
   `git checkout --ours` (versão de `5e22d1c`) +
   `node scripts/gerar-shim-casca.mjs` de `summa-nativo/tauri`.
   1ª passagem: CSP `sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=`
   → `sha256-SiHkzj2sr4uEINm7H/ZQIBZFhYxnnJZmDfOuKr2TA14=` (3
   ocorrências). 2ª passagem: `shim inalterado`. O gerador
   `scripts/gerar-shim-casca.mjs` ficou intocado contra `5e22d1c`.
   União conferida por grep no artefato e contagem nos dois lados:
   sondas da fatia (`sondaExportPend` 14, `sondaMiniPend` 7,
   `sondaQuadroPend` 11 — as mesmas 11 do `b0ef815`) e da mainline
   (`sondarProvaFimPar` 2, `sondarProvaHistPar` 2,
   `sondarProvaExportPend` 2 — as mesmas 2 do `5e22d1c`) presentes
   juntas.
2. **`casca-real/shim-boot.mjs` — auto-merge, união conferida.**
   Contra `5e22d1c`: +172/−0 (inserção pura, nada da mainline
   perdido). Os ramos inline `exportpend`/`minipend`/`quadropend`
   de `sondarProvaLateral` da fatia entraram ao lado das sondas
   `sondarProvaFimPar`/`HistPar` da mainline e do despacho que
   responde `exportpend` antes da lateral (ver Registro).
3. **`src-tauri/src/janela.rs` — auto-merge, união conferida.**
   Allowlist `lado_prova_de` com `minipend`/`quadropend` ao fim,
   após `attachparimg`, ao lado dos modos da mainline (`fimpar`,
   `histpar`, `notaguard`, `notapar`, `openimagepar`, `attachpar`);
   doc da sonda estendida com as capturas porte. Nenhuma outra
   linha do arquivo tocada pelo merge.
4. **`src-tauri/src/lib.rs` — auto-merge, união conferida.**
   +2/−0: `"minipend"` e `"quadropend"` ao fim da lista do teste
   nomeado `lado_prova_de`, após `"attachparimg"`.
5. **`fase-1/PARIDADE.md` — auto-merge, união conferida.** 3 hunks
   de notas da fatia (mini §3, exportar §2 com a nota de repreparo 2,
   quadro §4) sobre o texto da mainline. Nenhum cabeçalho de item
   `- [x]`/`[~]`/`[ ]` tocado (conferência por grep no diff contra
   `5e22d1c`: zero linhas de caixa); os colchetes do diff são prosa
   das notas. Nenhuma caixa virada neste pré-merge.
6. **Testes de regex da allowlist (5 arquivos) — auto-merge.**
   `attachpar`, `exportwhere`, `fatia15`, `followpar`, `openimage`:
   +1/−1 cada, com os grupos opcionais `( | "minipend")?` e
   `( | "quadropend")?` ao fim das regexes, sobre as regexes já
   estendidas da mainline.
7. **Arquivos próprios da fatia — entraram novos, sem conflito.**
   Script `scripts/provar-tauri-b11porte.mjs` (blob
   `a9f4037f…`, idêntico ao de `b0ef815`), `capturas-prova-b11porte/`
   (10 PNGs + 6 logs; `git ls-tree -r` idêntico ao de `b0ef815`,
   sem recaptura) e os RESULTADO da fatia
   (`RESULTADO-B11-CAPTURAS-PORTE.md` e
   `RESULTADO-B11-CAPTURAS-PORTE-REPREP2.md`).

Conferência nos dois sentidos, resumo: contra `5e22d1c` o merge só
soma a fatia (diffs acima); contra `b0ef815` ficam só os deltas da
mainline desde `d6a2642` (sondas followpar/histpar/fimpar na
mainline, allowlist já estendida, notas do PARIDADE) mais o
`casca.html` regenerado sobre a base nova. `ESTADO.md`: diff vazio
contra `5e22d1c`.

## Registro obrigatório: exportpend e quadropend (sem mudança de comportamento)

O `exportpend` segue respondido pela sonda da mainline
(`sondarProvaExportPend()`, despachada antes da lateral no
`shim-boot.mjs`); o ramo inline da fatia em `sondarProvaLateral`
está transplantado no merge mas permanece inalcançável por esse
modo. E o quadro só está provado pelo fallback da sonda (host
direto + escopo do host alinhado antes da aba Livre), sem o caminho
real do cartão ter sido exercitado na GUI do porte. Nada disso muda
de comportamento nesta fatia — é o mesmo limite já registrado no
repreparo 2 (`RESULTADO-B11-CAPTURAS-PORTE-REPREP2.md`); decidir
caixa e qualquer correção é do orquestrador no merge.

## Provas npm (saídas reais, `summa-nativo/tauri/`, todas exit 0)

- `npm ci` → exit 0 (log `/tmp/b11-pre2-npm-ci.log`).
- `npm test` → **655 pass / 0 fail** (tests 655, skipped 0, todo 0;
  15,6 s), exit 0 (log `/tmp/b11-pre2-npm-test.log`).
- `npm run verify:fidelidade` → ok, **673 arquivos** conferem com
  `desk/src` v1.5.3, exit 0.
- `npm run check` → sintaxe ok em **267 arquivos**, exit 0.
- `npm run test:parity` → ok, 3 verificadores de paridade
  (cores: 60000 comparações em 20000 casos; find: 20000 em 20000;
  worklog ok), exit 0.
- `npm run test:proof` → `ALL PROOFS CHECK`, 77 módulos vendored,
  75 artefatos conferidos, exit 0.

## Pendências declaradas (não rodadas por proibição expressa)

- **Cargo: não rodado** (target-tauri compartilhado e `pesado.sh`
  proibidos nesta fatia). O delta Rust do merge é só a união da
  allowlist (`minipend`/`quadropend` ao fim de `lado_prova_de` na
  doc, no corpo e no teste nomeado em `lib.rs`), conferida por
  leitura do diff e pelos testes npm de regex verdes acima. A prova
  do cargo é a suíte do merge do orquestrador.
- **`npm run test:janela`: não rodado** — pendente para a suíte do
  merge.
- **`npm run test:atualizador`: não rodado** — pendente para a
  suíte do merge.
- **Bundle, GUI e harnesses de captura: não executados.** Nenhum
  app foi lançado e nenhuma captura foi refeita; valem as fotos do
  repreparo 2 (blobs idênticos ao `b0ef815`, acima).
