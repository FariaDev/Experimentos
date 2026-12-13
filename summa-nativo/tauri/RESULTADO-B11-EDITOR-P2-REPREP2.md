# RESULTADO — repreparo da fatia B.11 editor P2 sobre `d6a2642` (reprep2)

Repreparo por cherry-pick em ordem da prep P2 (base original `e74e13e`)
sobre a base nova `d6a2642` (mescla capturas-followup), na worktree
`editorp2-reprep2`, branch `t3/b11-editorp2-reprep2`. Só reprepara e
prova: **o merge desta fatia só vem depois do Editor P1**.

## Mapa antigo → novo

| Antigo (base `e74e13e`) | Novo (base `d6a2642`) |
|---|---|
| `bc0cdb6` diálogo sempre, rótulos com teto/quarentena, escopo capturado, pasta real, sanitize, fila de homônimos, portão exato, loja 4MiB/link, ids `n-` (achados 8–17) | `35bdba5` |
| `62fd0b1` resultado do cotejo + nota no PARIDADE | `97d8af7` |
| `20c14f6` portão da semente na união (substrato A) | `859f8bf` |

Resultado integral do cotejo antigo segue carregado em
`RESULTADO-B11-EDITOR-P2.md` (240 linhas, via `97d8af7`), sem edição
nesta repreparo; este arquivo é só o delta do repreparo.

## Conflitos e resolução

- `bc0cdb6` → `35bdba5`: conflito de conteúdo **só em `casca.html`**
  (artefato gerado). Resolução: `git checkout --ours` (base do pick,
  `d6a2642`) + regeneração com `scripts/gerar-shim-casca.mjs`
  (CSP `sha256-2icSkmQ9…` → `sha256-uj25MKw3…`, 3 ocorrências). Os
  demais arquivos (`estudo-shim.mjs`, `shim-boot.mjs`, `estudo.rs`,
  `lib.rs`, testes) mesclaram limpos; o diff final do pick ficou com
  935 inserções/88 deleções, igual ao original.
- `62fd0b1` → `97d8af7`: **sem conflito** (auto-merge limpo do
  `PARIDADE.md` e do `RESULTADO-B11-EDITOR-P2.md` novo).
- `20c14f6` → `859f8bf`: conflito de conteúdo **só em `casca.html`**
  (artefato gerado), mesmo procedimento: `--ours` + regeneração (CSP
  `sha256-uj25MKw3…` → `sha256-nLiC/0c…`, 3 ocorrências; difere do
  hash do commit antigo porque a base `d6a2642` traz o followup de
  capturas embutido). `estudo-shim.mjs` mesclou limpo, com os mesmos
  blobs do original (`3510fa4` → `20e7846`).
- Nenhum artefato gerado (`casca.html`, `shim-*.mjs` gerados) foi
  editado à mão; nenhum outro arquivo gerado mudou na regeneração.

Nota do portão da semente (pick `859f8bf`): o gate usa
`deps.sementeDeProva?.() === true` em `semearNotas` (só ela;
`semearNotasCurso` fica como a mainline, igual ao original). Nesta
base, sem a P1 mesclada, o boot não injeta a dep `sementeDeProva`
(só o teste P2 a injeta, como `() => false`) — o gate fica desligado
(`?.()` falso) até a união com a P1 trazer o provedor; confirmar no
merge. É o comportamento carregado verbatim do prep antigo, não uma
mudança desta repreparo.

## DECISÃOs herdadas (julgamento no merge — registradas, não decididas)

Verbatim do §DECISÃOs do `RESULTADO-B11-EDITOR-P2.md` original, as
duas com dono para a revisão seguinte da área:

1. **Achado 10 leniente pré-leitura** (captura vazia antes do primeiro
   `read`): desvio pinado, não espelho estrito da fiel. Dono: revisão
   seguinte da área, se quiser fechar.
2. **Achado 16, teto de escrita do Rust (8 MiB)** como guarda externa:
   resíduo inalcançável sob os tetos normais. Dono: revisão seguinte.

As demais decisões do original já nascem fechadas/carregadas: nº 3
(convergência do portão — fechada pelo achado 15), nº 4 (teto único
da loja — fechada na leitura, 4 MiB ⇒ corrupção) e nº 5 (numeração
P2 divergente entre documentos — esta fatia seguiu a numeração
8–17 da `REVISAO-B11-AREA-EDITOR-TINTA.md`).

## Notas carregadas (não editadas nesta repreparo)

- `97d8af7` carrega a nota «editor P2 (achados 8–17, sem caixa
  própria)» no `PARIDADE.md`, verbatim do prep antigo. Esta
  repreparo **não editou** `PARIDADE.md` além desse pick.
- `ESTADO` intocado.

## Verificação (saídas reais, nesta worktree)

- `npm ci`: exit 0 (`added 45 packages, and audited 46 packages`).
- `npm test`: **603 tests, 8 suites, 603 pass, 0 fail** (duration_ms
  74107).
- `npm run verify:fidelidade`: exit 0 — **673 arquivos conferem** com
  `desk/src` v1.5.3 (nenhum byte divergiu).
- `npm run check`: exit 0 — sintaxe ok em **252 arquivos**.
- Regeneração conferida idempotente sobre a árvore final:
  `gerar-shim-casca: shim inalterado (sha256-nLiC/0c…)`.
- `cargo test` (via `../comum/pesado.sh`, `CARGO_TARGET_DIR` em
  `target-tauri`, `CARGO_INCREMENTAL=0`, log em
  `/tmp/editorp2-reprep2-cargo-test.log`): **cargo pendente para a
  suíte do merge** — a trava `pesado.trava` ficou ocupada
  continuamente desde 20:47:28 por processos vivos de outras fatias:
  dono inicial pid 35941 (`cargo test`, liberou até as 20:54), depois
  pid 49928 (`bash scripts/build-macos-assinado.sh` desde 20:54:15;
  filho 49935 com 0,01 s de CPU em 13m44s às 21:07, nenhum
  `cargo`/`rustc` ativo). Nossa rodada enfileirou às 20:53:36, com
  log de 0 bytes, e nunca adquiriu a trava; decorridos >20 min desde
  20:47 sem a nossa vez chegar, encerrou-se só o nosso wrapper
  (SIGKILL nos pids 49164/49165, linha de comando completa conferida
  antes; trava alheia intacta, dono 49928), sem matar processo de
  outra fatia, conforme a regra da fatia. A suíte do merge roda o
  cargo na união com a P1.

## Pendências declaradas

1. **Só mesclar depois da Editor P1** (dependência da fatia; regiões
   vizinhas — Save/Undo do estudo, gets de `shim-boot` — podem pedir
   conflito pequeno no merge pelo orquestrador, como já diziam os
   limites do original).
2. **Cargo pendente para a suíte do merge** (acima).
3. **Prova visual/GUI não feita** — herdada do original, dono: fatia
   de capturas/sonda GUI da B.11 (diálogo nativo real do achado 8,
   Finder real do 12, drop real no WKWebView do 14, par
   abrir→anotar nos dois temas). Nenhum app foi lançado nesta
   repreparo; a guarda `isolamento-captura.mjs` não foi necessária.
4. As 2 DECISÃOs herdadas acima, para julgamento no merge.

## Limites honestos

- Os testes Node provam os comportamentos pelos fakes nomeados e
  pelo boot real do shim; achados 8 (diálogo nativo) e 12 (Finder)
  seguem sem prova do gesto real, como no original.
- Achado 13 segue com um mundo de boot comprometido (matriz completa
  no desenho espelhado, não em teste), e o ramo sem-pasta do achado
  12 só no Rust — herdados do original, sem mudança nesta repreparo.
- O portão da semente depende do provedor `sementeDeProva` da metade
  da P1 na união (ver nota acima); isolado nesta base, é desligado.
