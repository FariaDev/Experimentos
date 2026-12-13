# RESULTADO — pré-merge da fatia B.11 editor P2 reprep2 sobre `bce955d`

Pré-merge por `git merge --no-ff d257290` (sem push, sem
fast-forward) da reprep2 da fatia editor P2 sobre a base `bce955d`
(merge GGB-03 aplicado), na worktree `editorp2-pre`, branch
`t3/b11-editorp2-pre`. O push de correção Linux/Windows do GGB-03
(em andamento na árvore principal) **não entra** neste pré-merge: a
base é `bce955d` fixada. Commit do merge: `c2e8f86` (pais
`bce955d` + `d257290`).

**A P2 só mescla depois da P1.** Este pré-merge está sobre `bce955d`,
sem a P1 mesclada; conflitos P1×P2 ficam para a união no merge da P2
(ver §Pendências). Nenhum cargo foi rodado, nenhum app foi lançado e
o `target-tauri` compartilhado não foi usado.

## Mapa

| Origem | Destino neste pré-merge |
|---|---|
| Base da reprep2 `d6a2642` | base nova `bce955d` (GGB-03 mesclado; `d6a2642` é ancestral) |
| `35bdba5` diálogo sempre, rótulos com teto/quarentena, escopo capturado, pasta real, sanitize, fila de homônimos, portão exato, loja 4MiB/link, ids `n-` (achados 8–17) | entra via merge `c2e8f86` |
| `97d8af7` resultado do cotejo + nota no PARIDADE | entra via merge `c2e8f86` (auto-merge do `PARIDADE.md`) |
| `859f8bf` portão da semente na união (substrato A) | entra via merge `c2e8f86` |
| `d257290` RESULTADO da reprep2 | entra via merge `c2e8f86` |

Diff final do merge contra `bce955d`: 10 arquivos, 1335 inserções,
88 deleções — exatamente o conjunto da reprep2 (`PARIDADE.md`,
`RESULTADO-B11-EDITOR-P2.md`, `RESULTADO-B11-EDITOR-P2-REPREP2.md`,
`casca-real/estudo-shim.mjs`, `casca-real/shim-boot.mjs`,
`casca.html`, `src-tauri/src/estudo.rs`, `src-tauri/src/lib.rs`,
`tests/casca-b11-editor-p2.test.mjs`, `tests/casca-pdf.test.mjs`).
`ESTADO.md` intocado (diff vazio); `casca-real/ggb-quadro.mjs` do
lado GGB-03 intacto (diff vazio contra `bce955d`).

## Conflitos e resolução

Resolução como **uniões preservando os dois lados** em todos os
arquivos tocados pelos dois lados:

- `summa-nativo/tauri/casca.html` (artefato gerado): **único
  conflito de conteúdo do merge**. Resolução: `git checkout --ours`
  (base `bce955d`) + regeneração com
  `scripts/gerar-shim-casca.mjs` (CSP `sha256-yLwqTU3b…` →
  `sha256-KUaa8PL3…`, 3 ocorrências). Idempotência conferida com
  segunda rodada do gerador sobre a árvore final: `shim inalterado
  (sha256-KUaa8PL3…)`. Nenhum artefato gerado foi editado à mão;
  nenhum outro arquivo gerado mudou na regeneração. As fontes
  `casca-real/` já estavam mescladas como união (o lado GGB-03 só
  tocou `ggb-quadro.mjs` em `casca-real/`, fora das regiões da P2;
  `estudo-shim.mjs` e `shim-boot.mjs` vieram limpos da reprep2).
- `summa-nativo/fase-1/PARIDADE.md`: **auto-merge limpo**, união
  conferida — a nota «GGB-03 fechado» e as notas GGB-04 da base
  `bce955d` seguem intactas e a nota «editor P2 (mesma revisão,
  achados 8–17, sem caixa própria)» da reprep2 entrou (+20 linhas,
  nenhuma caixa nova; só auto-merge/notas da reprep).
- `summa-nativo/tauri/src-tauri/src/lib.rs`: **auto-merge limpo**,
  união conferida — lado GGB-03 preservado (`mod ggb`,
  `mod ggb_consentimento`, `mod ggb_pack`, oferta de terminal,
  `mesa-ggb`, comandos `casca_ggb_*`/`casca_ggb_capturar_vista`) e
  lado P2 presente (`via_abertura_pdf`, teto/quarentena de rótulos,
  `estudo::casca_curso_pasta_abrir` no `invoke_handler`, testes
  `test_abrir_pdf`/`test_rotulos`).
- `casca-real/estudo-shim.mjs`, `casca-real/shim-boot.mjs`,
  `src-tauri/src/estudo.rs`, `tests/casca-b11-editor-p2.test.mjs`,
  `tests/casca-pdf.test.mjs`,
  `RESULTADO-B11-EDITOR-P2.md`,
  `RESULTADO-B11-EDITOR-P2-REPREP2.md`: mesclaram limpos, sem
  conflito.

Nota do portão da semente (carregada da reprep2, sem julgamento
novo): o gate usa `deps.sementeDeProva?.() === true` em
`semearNotas` (só ela; `semearNotasCurso` fica como a mainline,
igual ao original). Nesta base, sem a P1 mesclada, o boot não
injeta a dep `sementeDeProva` (só o teste P2 a injeta, como
`() => false`) — o gate fica desligado (`?.()` falso) até a união
com a P1 trazer o provedor; confirmar no merge. É o comportamento
carregado verbatim do prep antigo, não uma mudança deste
pré-merge.

## Verificação (saídas reais, nesta worktree, só npm)

Em `summa-nativo/tauri/` desta worktree (sem cargo, sem lançar o
app):

- `npm ci`: exit 0 (`found 0 vulnerabilities`).
- `npm test`: **603 tests, 8 suites, 603 pass, 0 fail**
  (duration_ms 15315).
- Isolado da fatia: `node --test tests/casca-b11-editor-p2.test.mjs`
  — **11 tests, 11 pass, 0 fail**.
- `npm run verify:fidelidade`: exit 0 — **673 arquivos conferem**
  com `desk/src` v1.5.3 (nenhum byte divergiu).
- `npm run check`: exit 0 — sintaxe ok em **252 arquivos**.
- `npm run test:parity`: exit 0 — **3 verificadores de paridade
  ok**.
- `npm run test:proof`: exit 0 — **ALL PROOFS CHECK** (77 módulos
  vendored, 75 artefatos conferidos).
- Regeneração conferida idempotente sobre a árvore final:
  `gerar-shim-casca: shim inalterado (sha256-KUaa8PL3…)`.

## Pendências declaradas

1. **Só mesclar depois da Editor P1** — este pré-merge está sobre
   `bce955d`, sem a P1. **Conflitos P1×P2 ficam para a união no
   merge da P2**: regiões vizinhas (Save/Undo do estudo, gets de
   `shim-boot`, portão da semente e seu provedor `sementeDeProva`
   da metade da P1) podem pedir conflito pequeno na união pelo
   orquestrador, como já diziam os limites do original.
2. **Cargo pendente para a suíte do merge** — nenhum `cargo` foi
   rodado neste pré-merge (trava pesado/`target-tauri` fora do
   escopo); a suíte do merge roda o cargo na união com a P1.
3. **`test:janela`/`test:atualizador` pendentes para a suíte do
   merge** — não rodados neste pré-merge, pelo mesmo motivo.
4. **Prova visual/GUI não feita** — herdada do original, dono:
   fatia de capturas/sonda GUI da B.11 (ver §Limites herdados).
   Nenhum app foi lançado neste pré-merge.
5. As 2 DECISÃOs herdadas abaixo, para julgamento no merge.

## DECISÃOs herdadas (verbatim da reprep2 — registradas, não decididas)

Verbatim do §DECISÃOs do `RESULTADO-B11-EDITOR-P2.md` original via
`RESULTADO-B11-EDITOR-P2-REPREP2.md`, as duas com dono para a
revisão seguinte da área. Este pré-merge não julga nenhuma das
duas por conta própria:

1. **Achado 10 leniente pré-leitura** (captura vazia antes do primeiro
   `read`): desvio pinado, não espelho estrito da fiel. Dono: revisão
   seguinte da área, se quiser fechar.
2. **Achado 16, teto de escrita do Rust (8 MiB)** como guarda externa:
   resíduo inalcançável sob os tetos normais. Dono: revisão seguinte.

## Limites herdados (verbatim da reprep2)

- Os testes Node provam os comportamentos pelos fakes nomeados e
  pelo boot real do shim; achados 8 (diálogo nativo) e 12 (Finder)
  seguem sem prova do gesto real, como no original.
- Achado 13 segue com um mundo de boot comprometido (matriz completa
  no desenho espelhado, não em teste), e o ramo sem-pasta do achado
  12 só no Rust — herdados do original, sem mudança nesta repreparo.
- O portão da semente depende do provedor `sementeDeProva` da metade
  da P1 na união (ver nota acima); isolado nesta base, é desligado.

Notas carregadas sem edição nova neste pré-merge: o merge carrega
a nota «editor P2 (achados 8–17, sem caixa própria)» no
`PARIDADE.md` por auto-merge, verbatim do pick `97d8af7` da
reprep2; **nenhuma caixa nova** foi aberta e `ESTADO` ficou
intocado. O resultado integral do cotejo antigo segue em
`RESULTADO-B11-EDITOR-P2.md` (240 linhas), sem edição neste
pré-merge.
