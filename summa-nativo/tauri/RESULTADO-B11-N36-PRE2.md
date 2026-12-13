# B.11 N36 pré-merge 2 — menu Alt sobre aeff152 (fase-1 atual)

Segundo pré-merge da fatia B.11 N36 (menu nasce escondido no
Win/Linux e alterna com Alt): o tip do repreparo 2 (`90141ae`,
branch `t3/b11-n36-reprep2` sobre `d6a2642`, cherry-pick de
`59b0230` no conteúdo `85b4258`) mesclado sobre o tip atual da
fase-1, para a suíte do merge da orquestradora. Branch
`t3/b11-n36-pre2`, worktree
`/Volumes/Hd 1tb/summa-slices/n36-pre2`. Este arquivo registra só
o pré-merge 2; a fatia está em `RESULTADO-B11-N36-ALT.md` e o
repreparo 2 em `RESULTADO-B11-N36-REPREP2.md`, transplantados
junto pelo merge. `ESTADO.md` intocado.

## Mapa (base → tip)

| Papel | Commit |
|---|---|
| Base comum | `d6a26426969a52992aa72c87ea78d0f5ade79d93` — mescla capturas-followup |
| Lado base (nosso) | `aeff152a3a9dfa465102b44940787eeb6de981e1` — CI 49063231327 verde x3, Docs FECHADO; desde a base comum traz Ambitus, D29/atualizador-componentes, menus/i18n P2 (+repreparo 2), R3, Docs e o resto da fase-1 (149 arquivos, +20646/−417 vs a base comum) |
| Lado mesclado (deles) | `90141ae1cc2912e0db99e0030f6d7ad8d7aef944` — RESULTADO do repreparo 2 sobre `85b4258` (conteúdo N36: `menu-alt-shim.mjs`, decisão pura e comando no Rust, fiação no shim e no gerador, teste `casca-b11-n36-menu-alt.test.mjs`, nota no PARIDADE) sobre `d6a2642` (10 arquivos, +704/−2 vs a base comum) |
| Merge | `git merge --no-commit --no-ff 90141ae` sobre `aeff152` — merge commit `f64ac22b666727a7f254957ba0fd21937d9904c7` (pais `aeff152` + `90141ae`), sem push, sem trailer |
| Tip | este RESULTADO, commit seguinte ao merge, na branch `t3/b11-n36-pre2` |

Diff do merge contra cada pai reproduz exatamente o stat do lado
correspondente: contra `aeff152`, 10 arquivos (+704/−2), igual ao
diff base-comum→`90141ae`; contra `90141ae`, 149 arquivos
(+20646/−417), igual ao diff base-comum→`aeff152`. Nada de um lado
só sumiu (conferido nos dois sentidos, abaixo).

## Conflitos e resolução em união

Cinco conflitos textuais (`casca.html`, `casca-real/shim-boot.mjs`,
`src-tauri/src/menu.rs`, `scripts/gerar-shim-casca.mjs`,
`fase-1/PARIDADE.md`); `src-tauri/src/lib.rs` auto-mesclou. Todas
as uniões foram conferidas nos dois sentidos: toda linha
adicionada contra a base comum por qualquer um dos lados está no
resultado (multiset conferido arquivo a arquivo, 0 faltando nos
cinco; a única exceção é a linha-regex do gerador, cuja união é
um superset numa linha só, conferida à parte no item 4).

1. **`casca.html` (conflito, gerado):** resolução prescrita —
   `git checkout --ours casca.html` + `node
   scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`, duas passagens; a 2ª diz
   `gerar-shim-casca: shim inalterado
   (sha256-mcD6D0MFBUt5HBcOHL5eu62CHR9sD0HpPJazkZPfOLc=)`.
   Hash CSP do bloco: `sha256-NVUtDmBT8esCLRfX6J044RNHoIx3kQyjioKo04YSJEE=`
   (lado base `aeff152`) → `sha256-mcD6D0MFBUt5HBcOHL5eu62CHR9sD0HpPJazkZPfOLc=`
   (união, 3 ocorrências). Nunca editado à mão. O resultado embute
   o `menu-alt-shim` (deles) e mantém Ambitus e
   atualizador-componentes (nosso).
2. **`casca-real/shim-boot.mjs` (conflito, um hunk de imports):**
   união dos dois lados — nosso bloco Ambitus/D29
   (`criarPonteAmbitus`, `achatarPngSobreBrancoAmb`,
   `criarComponentesAtualizador`) mais o import deles
   (`instalarMenuAlt` de `menu-alt-shim.mjs`); a chamada de
   `instalarMenuAlt` auto-mesclou. Contra `aeff152` o diff é só
   +6 (o bloco N36).
3. **`src-tauri/src/menu.rs` (conflito, um hunk nos testes):**
   união dos sete testes — nossos cinco P2
   (`tecla_multibyte_conta_caractere_nao_byte`,
   `teto_de_quarenta_segue_a_ordem_de_envio`,
   `recarregar_tem_accelerator_fixo_do_papel`,
   `rotulos_iniciais_iguam_os_catalogos`,
   `menu_editar_recorta_antes_de_copiar`) mais os dois N36
   (`menu_alt_nasce_escondido_no_windows_e_linux_e_visivel_no_macos`,
   `menu_alt_alterna_so_com_alt_e_o_macos_nunca_esconde`), com o
   `}` de fechamento e o `#[test]` da junção inseridos na
   resolução; as funções N36 (`menu_nasce_escondido`,
   `proximo_menu_visivel`, `casca_menu_alternar`) auto-mesclaram.
   Contra `aeff152` o diff é só +158 (o lado deles inteiro).
4. **`scripts/gerar-shim-casca.mjs` (conflito, dois hunks):**
   `MODULOS_EMBUTIDOS` em união — nossas quatro entradas
   (`ambitus-png.mjs`, `ambitus-shim.mjs`, `ambitus-rotas.mjs`,
   `atualizador-componentes-shim.mjs`) mais `menu-alt-shim.mjs`
   deles; a regex que remove os imports dos módulos embutidos
   virou uma linha só, superset dos dois lados
   (`…|ambitus-png|ambitus-shim|ambitus-rotas|atualizador-componentes-shim|menu-alt-shim`).
5. **`src-tauri/src/lib.rs` (auto-merge, união conferida):**
   contra `aeff152` o diff é só `+menu::casca_menu_alternar,` no
   registro de comandos; todo o lado nosso permanece.
6. **`fase-1/PARIDADE.md` (conflito, um hunk):** união dos
   parágrafos — o nosso (P2 da área de menus + nota do repreparo
   2, sem mudar a caixa) mais o deles (nota N36 do menu Alt,
   comportamento visual `[~]` com dono verificação final
   Win/Linux). Nenhuma caixa tocada: contra `aeff152` o diff é
   só +6, as linhas do parágrafo N36; nenhuma linha `- [~]` /
   `- [x]` existente foi alterada.

## Provas npm nesta worktree (todas exit 0)

Rodadas em `summa-nativo/tauri` com
`npm_config_cache=/Volumes/Hd 1tb/summa-slices/n36-pre2/.npm-cache`
em todo comando npm, sobre a árvore já mesclada (merge
`f64ac22`), sem lançar nenhum app:

| Comando | Exit | Resultado |
|---|---|---|
| `npm ci` | 0 | 0 vulnerabilidades (aviso: install-script de `fsevents@2.3.3` bloqueado, sem efeito nas provas) |
| `npm test` | 0 | 664/664 pass, 0 fail (8 suites) |
| `npm run verify:fidelidade` | 0 | 673 arquivos conferem com `desk/src` v1.5.3 (nenhum byte divergiu) |
| `npm run check` | 0 | sintaxe ok em 271 arquivos |
| `npm run test:parity` | 0 | 3 verificadores de paridade ok |
| `npm run test:proof` | 0 | ALL PROOFS CHECK — 77 módulos vendored, 75 artefatos conferidos |

## Pendências declaradas (não rodadas aqui)

- **`cargo test` não rodado** (proibido nesta fatia: target-tauri
  compartilhado): os 2 testes novos do menu-Alt e os 5 testes P2
  de `menu.rs` unidos neste merge ficam para a suíte do merge.
  No repreparo 2 sobre `d6a2642` o cargo foi 127 ok.
- **`test:janela` e `test:atualizador` não rodados** (proibidos):
  pendentes para a suíte do merge.
- **Par GUI Win/Linux não fotografado**: comportamento visual do
  menu Alt segue `[~]` no PARIDADE, dono verificação final
  Win/Linux (GUI), como no `RESULTADO-B11-N36-ALT.md`.
