# RESULTADO — Whitelist dos modos de prova como const array (fatia whitelist-prova)

Data: 2026-12-16. Worktree `/Volumes/Hd 1tb/summa-slices/whitelist-prova`,
branch `t3/whitelist-prova`, base `c1b3a6e`. Sem push, sem subagentes, sem
`git stash`, sem abrir o app e sem build.

## Progresso

- 2026-12-16 12:29 — Lista de modos de `lado_prova_de` extraída de
  `janela.rs` como linha de base (34 modos).
- 2026-12-16 12:31 — `MODOS_PROVA` criado em `janela.rs`; `lado_prova_de`
  passou a ser `MODOS_PROVA.contains(&valor)`; teste de `lib.rs` passou a
  iterar `MODOS_PROVA` e ganhou `modos_prova_nao_tem_repetidos`; helper
  `tests/apoio-modos-prova.mjs` criado e os 14 testes JS migrados.
- 2026-12-16 12:32 — Diff da lista antes/depois vazio (34 para 34); testes
  migrados verdes em conjunto (92/92); `npm run check` e
  `npm run verify:fidelidade` verdes.
- 2026-12-16 12:34 — Prova vermelha: `openimagepar` removido de
  `MODOS_PROVA`, `casca-b11-openimage.test.mjs` falhou no caso do modo;
  modo recolocado, mesmo teste verde (11/11).
- 2026-12-16 12:36 — Gerador 2×: `shim inalterado` nas duas; `casca.html`
  sem diferença.
- 2026-12-16 12:41 — `npm test` inteiro em bash: 974 testes, 971 pass, 0
  fail, 3 skipped.
- 2026-12-16 12:51 — `cargo test` do módulo `test_costuras_inertes::`
  verde pela trava `../comum/pesado.sh`: 10 passed, 0 failed (inclui os dois
  testes da fatia); 346 filtrados.
- 2026-12-16 12:52 — Entrega: RESULTADO datado, commit local e árvore limpa.

## Modos de prova antes/depois

Extraídos por `grep -o '"[a-z0-9-]*"'` do bloco de `lado_prova_de` antes
(`match`) e do `MODOS_PROVA` depois (`const`).

- Antes: **34** modos
- Depois: **34** modos
- `diff antes depois`: **vazio** (`exit=0`)

Lista (mesma ordem e mesmos nomes nos dois lados):

`lado`, `detach`, `passividade`, `prova`, `passividade2`, `rodada`, `ggb`,
`peca12`, `figura11`, `revisao11`, `leitor`, `leitor-sel`, `acess16`,
`d2d3`, `exportpend`, `fimpar`, `histpar`, `notaguard`, `notapar`,
`openimagepar`, `attachpar`, `attachparimg`, `backuppar`, `minipend`,
`quadropend`, `phonepop`, `phonepare`, `estrutura`, `pdfescala`,
`ladoestrutura`, `mesaestrutura`, `mesacorrecao`, `xournale2e`, `acessmac`.

## Mudanças

- `src-tauri/src/janela.rs`: `pub const MODOS_PROVA: &[&str]` com os mesmos
  34 modos e comentário curto ("Modo novo entra só aqui: o teste de `lib.rs`
  itera esta lista"); `lado_prova_de` mantém trim e ausente/vazio/desconhecido
  = `""`, agora via `MODOS_PROVA.contains(&valor)`.
- `src-tauri/src/lib.rs`: o teste `lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam`
  itera `MODOS_PROVA` (mantém None/vazio/desconhecido/trim); novo teste
  `modos_prova_nao_tem_repetidos` reprova repetição nomeando o modo.
- `tests/apoio-modos-prova.mjs`: helper único que extrai `MODOS_PROVA` de
  `janela.rs` (independente de ordem/formato) e expõe
  `extrairModosProva`/`modoDeProvaAceito`.

### Testes JS migrados (14 arquivos)

Todos trocaram as regex/`includes` acopladas à ordem e ao `match` por
`modoDeProvaAceito(...)`; as verificações de lista duplicada em `lib.rs`
foram removidas (não há mais lista duplicada lá):

1. `tests/casca-acessibilidade-mac.test.mjs` (`acessmac`)
2. `tests/casca-b11-openimage.test.mjs` (`openimagepar`)
3. `tests/casca-b11-exportwhere.test.mjs` (`exportpend`)
4. `tests/casca-b11-attachpar.test.mjs` (`attachpar`, `attachparimg`)
5. `tests/casca-b11-selecao-tinta.test.mjs` (`leitor-sel`)
6. `tests/casca-b11-followpar.test.mjs` (`fimpar`, `histpar`, `notaguard`, `notapar`)
7. `tests/casca-tutor-tela-inteira.test.mjs` (`ladoestrutura`, `mesaestrutura`)
8. `tests/casca-b11-phone.test.mjs` (`phonepop`, `phonepare`)
9. `tests/casca-b11-r3pares.test.mjs` (`backuppar`)
10. `tests/casca-tutor-mesa-correcao.test.mjs` (`mesacorrecao`)
11. `tests/casca-estrutural.test.mjs` (`estrutura`)
12. `tests/casca-b11-fatia14.test.mjs` (`ggb`)
13. `tests/casca-b11-fatia15.test.mjs` (`leitor`)
14. `tests/casca-xournal-e2e-sonda.test.mjs` (`xournale2e`)

## Vermelho/verde (modo removido de propósito)

Removido `"openimagepar",` de `MODOS_PROVA` em `janela.rs`:

```text
$ bash -c 'node --test tests/casca-b11-openimage.test.mjs'
✖ sonda openimagepar: Rust aceita o modo, shim despacha e o artefato carrega a sonda (par visual B.11)
ℹ tests 11
ℹ pass 10
ℹ fail 1
AssertionError [ERR_ASSERTION]: lado_prova_de aceita openimagepar
    actual: false,
    expected: true,
    operator: '=='
exit=1
```

Modo recolocado (`diff` antes/depois volta vazio):

```text
$ bash -c 'node --test tests/casca-b11-openimage.test.mjs'
✔ sonda openimagepar: Rust aceita o modo, shim despacha e o artefato carrega a sonda (par visual B.11)
ℹ tests 11
ℹ pass 11
ℹ fail 0
exit=0
```

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`): `tests 974`, `suites 9`,
  `pass 971`, `fail 0`, `cancelled 0`, `skipped 3`, `todo 0`
  (`duration_ms 55511.724625`). Os 3 skipped são os condicionais já
  existentes: cópia 1.5.3 ausente em `/tmp/summa-nativo-ref/desk`, teste de
  apagar armazenamento WebView no Linux e E2E que exige binário do porte
  construído localmente.
- `npm run check`: `check: sintaxe ok em 377 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs` duas vezes): as duas
  imprimiram `gerar-shim-casca: shim inalterado
  (sha256-4UJka2cTdhm0miWZjtu9HyjffhvB6ZAtkTLAzmKzjqQ=)`; `git status`
  de `casca.html`/`casca-real` vazio.
- `cargo test` do módulo `test_costuras_inertes::` (inclui
  `lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam` e
  `modos_prova_nao_tem_repetidos`) por `../comum/pesado.sh` com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` e
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`:
  `10 passed; 0 failed; 0 ignored; 346 filtered out; finished in 0.00s`;
  `Finished test profile [unoptimized + debuginfo] target(s) in 9m 55s`.
  Os 11 warnings do crate já existiam (dead code/depreciação em `lib.rs`,
  `mesa.rs`, `pacote.rs`, `migracao_reescrita.rs`), nenhum deste diff.

## Lacunas / não verificado

- App não foi aberto e não houve build, por decisão do pedido ("Esta fatia
  NÃO abre o app: não precisa de build").
- A prova vermelha foi feita em um modo representativo (`openimagepar`);
  os demais testes usam o mesmo helper e o mesmo caminho de asserção para
  os seus modos.
- `node_modules` não existia na worktree; foi instalado com
  `npm ci --offline --ignore-scripts` (gitignored) para rodar o `npm test`.
