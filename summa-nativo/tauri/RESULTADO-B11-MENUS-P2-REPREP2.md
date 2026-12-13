# B.11 menus/i18n P2 — repreparo 2 (transplante sobre a base nova)

Branch de trabalho: `t3/b11-menusp2-reprep2`, sobre `d6a2642`
(merge de capturas-followup na mainline `summa-nativo/fase-1`: pares
R1/R11/R8, correção preguiçosa do cartão e allowlist
fimpar/histpar/notaguard/notapar).

Prep anterior: `t3/b11-menus-p2-rebase-prep` @ `feb97f4`, sobre a base
antiga `caa6f4f` (npm 575 na prep). O resultado detalhado achado a
achado (tabela P2 a P2, DECISÃO B.11 nº 33 executada no P2-13,
DECISÃO nº 35 com o motivo exato da prova de runtime pendente e
DECISÃO nº 36 do Alt Win/Linux não executado) está em
`RESULTADO-B11-MENUS-I18N-P2.md`, transplantado sem alteração de
conteúdo. Este arquivo registra só o transplante e as saídas reais
da árvore nova; os limites são os mesmos da prep.

## Commits transplantados

- `bcdd64d` → `7251dce`: código da fatia (ordem do Editar,
  Recarregar, tecla multibyte, teto ordenado com erro, idioma
  resolvido no host, flush no sair e zoom sem painel).
- `feb97f4` → `75eb596`: RESULTADO da fatia e nota no PARIDADE
  (sem mudar nenhuma caixa).

## Conflitos e resolução

Um só conflito de conteúdo, em `summa-nativo/tauri/casca.html`
(arquivo gerado): a prep o regenerou sobre a base antiga e a base
nova o regenerou com o followup. Resolução: restaurei a versão da
base nova e regenerei com `scripts/gerar-shim-casca.mjs` a partir
das fontes já mescladas — o `casca.html` final é a união (followup
+ P2), com a mesma contagem de inserções da prep sobre a base dela
(88 linhas). Os demais arquivos sobrepostos mesclaram limpo e foram
conferidos nas duas pontas:

- `casca-real/shim-boot.mjs`: import de `intencaoZoomJanela`,
  `textoErroMapa`/`textoErroAtalho` e o ouvinte de zoom da prep +
  `montarDepsCaderno`, cartão preguiçoso e stubs nomeados da base.
- `src-tauri/src/janela.rs`: `url_da_lateral`, ordem
  `[cancelar, confirmar]` pelo rótulo e título removido da prep +
  allowlist fimpar/histpar/notaguard/notapar da base.
- `src-tauri/src/lib.rs`: resolvedor de idioma, menu inicial
  localizado, `ExitRequested` com flush e teto de 3 s da prep +
  `casca_abrir_caminho` e testes da allowlist da base.
- `fase-1/PARIDADE.md`: a nota P2 entrou no item do menu B.9 sem
  tocar nenhuma caixa; as notas do followup R12/S1 seguem intactas.

## Saídas reais (árvore repreparada)

- `npm ci` → exit 0 (node_modules ausente na worktree).
- `npm test` → exit 0, **598/598** (598 testes, 0 falhas).
- `npm run verify:fidelidade` → exit 0 (**673 arquivos** conferem
  com `desk/src` v1.5.3; `casca-real/src/` intocado).
- `npm run check` → exit 0 (sintaxe ok em 252 arquivos).
- `cargo test` pela trava (`comum/pesado.sh`,
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`,
  `CARGO_INCREMENTAL=0`, log em `/tmp/menusp2-cargo-test.log`) →
  pendente — cargo enfileirado na trava pesado.sh atrás do bundle da
  orquestradora; a prova do cargo desta fatia é a suíte completa do
  merge.
- `test:proof` não se aplica: nenhuma captura foi produzida ou
  alterada nesta fatia (a base nova já trouxe os pares R1/R11/R8).

## Limites

Os mesmos da prep (`RESULTADO-B11-MENUS-I18N-P2.md`): Enter/Esc do
diálogo destrutivo em runtime sem prova (DECISÃO nº 35, dono:
verificação final), Alt no Win/Linux não executado (DECISÃO nº 36,
dono: multiplataforma/janela), gesto de Sair com flush, `style.zoom`
no WKWebView e valor do `NSLocale` só com prova de unidade/fiação.
A marca `[x]` do item é da orquestradora no merge. A fatia nº 36
(Alt Win/Linux) não foi tocada.
