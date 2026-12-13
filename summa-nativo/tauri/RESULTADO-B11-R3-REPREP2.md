# RESULTADO B.11 — reprep2 da fatia R3 capturas (backup/share) sobre d6a2642

Repreparo (branch `t3/b11-r3-reprep2`, base `d6a2642`, sem merge,
sem push): a cadeia da prep sobre `e74e13e` foi transplantada para
cima da mainline atual (`d6a2642`, que já mesclou as capturas-followup
R1/R11/R8) e os 20 PNGs recapturados foram incorporados num commit
próprio. Os resultados da fatia e da recaptura seguem em
`RESULTADO-B11-R3-CAPTURAS.md` e no RESULTADO da recaptura
(`RESULTADO-B11-R3-CAPTURAS-RECAPTURA.md`, na worktree de origem);
este arquivo registra só o repreparo, as provas npm na árvore nova
e os limites. **Nenhuma caixa do PARIDADE foi alterada** (a virada é
do orquestrador no merge) e o `ESTADO.md` não foi tocado.

## Mapa velho → novo

| Origem | Transplantado | Papel |
|---|---|---|
| base `d6a2642` (`summa-nativo/fase-1`, merge capturas-followup R1/R11/R8) | — | base nova, intocada exceto pela fatia |
| `1670fab` par visual R3 backup/share (cherry-pick, conflitos abaixo) | `76b2ce3` | sonda `backuppar`, roteiros do par, fix do verificar, nota datada no PARIDADE |
| `885aa86` regex do attachpar aceita backuppar ao fim (união; pick limpo) | `58c543b` | idem, sem conflito nesta base |
| `72f85e6` adendo da prep sobre `e74e13e` | `1b37e92` | registro do transplante anterior (`RESULTADO-B11-R3CAPTURAS-PREP.md`) |
| (ajuste de união novo, exigido pela base nova) | `76ef134` | regex do teste `followpar` aceita `backuppar` ao fim |
| 20 PNGs untracked da recaptura (`t3/b11-r3capturas-recaptura`, 72f85e6) | `1f99888` | capturas recapturadas nos mesmos caminhos relativos |
| este resultado | tip da branch | registro do repreparo |

Diff total vs `d6a2642`: 37 arquivos (14 da fatia + attachpar +
followpar + o RESULTADO da prep + 20 PNGs), zero toque em
`casca-real/src/`. A modificação untracked do `PARIDADE.md` da
worktree de recaptura **não foi copiada**; dela veio só a nota
datada do RESULTADO da recaptura, usada como fonte abaixo.
No `PARIDADE.md` desta worktree entra apenas a nota datada que a
prep já tinha feito (+14 linhas, sem virar caixa) — declarada aqui.

## Conflitos e resolução (só união)

- `casca-real/shim-boot.mjs` — os dois lados inseriram sondas no
  mesmo ponto (mainline `d6a2642`: `sondarProvaFimPar` /
  `sondarProvaNotaPar` / `sondarProvaHistPar` sob
  `guardaSinteticaSonda`; fatia: `sondarProvaBackupPar`). Ficaram
  **as duas sequências de funções, em sequência**, e os dois
  despachos no `if` (`fimpar|histpar|notaguard|notapar` e
  `backuppar`, este já mesclado pelo pick); nenhuma linha da
  mainline foi apagada.
- `casca.html` — artefato gerado: `git checkout --ours` +
  regeneração com o gerador do projeto
  (`node scripts/gerar-shim-casca.mjs`, duas passagens; a 2ª
  idempotente: "shim inalterado"). Hash CSP do bloco:
  `sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=` →
  `sha256-omN0+EYEitx7BGBteSmS+S03j6LQOZGIXRS7aDZ31/Q=` (3
  ocorrências). O artefato carrega as sondas dos dois lados.
- `src-tauri/src/janela.rs` — allowlist virou união:
  `... | "fimpar" | "histpar" | "notaguard" | "notapar" |
  "openimagepar" | "attachpar" | "attachparimg" | "backuppar"`.
- `src-tauri/src/lib.rs` — mesclou limpo (união já correta:
  `backuppar` somado sem apagar `fimpar` etc.), conferido.
- Testes em conflito (`casca-b11-exportwhere`, `casca-b11-fatia15`)
  — regexes da allowlist re-escritas como união com
  `( \| "backuppar")?` ao fim, mantendo o grupo
  `("fimpar" | "histpar" | "notaguard" | "notapar")?` da mainline.
  `casca-b11-openimage` mesclou limpo com a mesma união.
- `casca-b11-attachpar` — pick limpo de `885aa86→58c543b`
  (mesma união ao fim).
- `casca-b11-followpar` (sem conflito no pick; commit `76ef134`) —
  teste nascido na base nova (`d6a2642`) cuja regex ancorava o fim
  em `"attachparimg")`; mesma união ao fim. Sem isto, o `npm test`
  falharia neste arquivo.
- `PARIDADE.md` e `casca-real/backup-shim.mjs` mesclaram limpos;
  conferidos à mão (fix `ok: relatorio?.okay === true` presente,
  nota datada sem caixa).
- **Gerador intocado**: `scripts/gerar-shim-casca.mjs` não mudou.

## Os 20 PNGs incorporados (commit `1f99888`)

Copiados da worktree de recaptura para os mesmos caminhos relativos
(`summa-nativo/tauri/capturas-prova-b11r3par/`); contagem conferida
(20) e md5 da cópia idêntico ao da origem (diff dos dois
`md5 *.png` sem saída); todos 2382×1526 conferidos com `sips` na
cópia. Nada foi recapturado nesta fatia.

| Etapa | Fiel claro | Fiel escuro | Porte claro | Porte escuro |
|---|---|---|---|---|
| Painel | 153-claro-r3-painel.png (265941 B) | 153-escuro-r3-painel.png (269847 B) | tauri-claro-r3-painel.png (276002 B) | tauri-escuro-r3-painel.png (278723 B) |
| Criado | 153-claro-r3-criado.png (282867 B) | 153-escuro-r3-criado.png (286009 B) | tauri-claro-r3-criado.png (291218 B) | tauri-escuro-r3-criado.png (293171 B) |
| Restaurar (lista) | 153-claro-r3-restaurar.png (267928 B) | 153-escuro-r3-restaurar.png (265945 B) | tauri-claro-r3-restaurar.png (270740 B) | tauri-escuro-r3-restaurar.png (266947 B) |
| Verificar | 153-claro-r3-verificar.png (266826 B) | 153-escuro-r3-verificar.png (264649 B) | tauri-claro-r3-verificar.png (270461 B) | tauri-escuro-r3-verificar.png (266589 B) |
| Prévia | 153-claro-r3-previa.png (335429 B) | 153-escuro-r3-previa.png (338990 B) | tauri-claro-r3-previa.png (312418 B) | tauri-escuro-r3-previa.png (314058 B) |

## Decisão para o Duet (verbatim da recaptura, não corrigida aqui)

> - **1.5.3 faz X**: a prévia lista “Materiais da versão (as pastas
>   originais são preservadas):” com os cursos da versão e a caixa
>   “Usar as cópias restauradas (a pasta original não é tocada)”
>   (visível nas duas fotos `153-*-r3-previa.png`).
> - **Porte faz Y**: a prévia não lista materiais nem mostra essa
>   caixa — só “Restaurar também minhas configurações e matérias”
>   (visível nas duas fotos `tauri-*-r3-previa.png`). As contagens
>   também divergem por conteúdo de runtime (fiel claro 10
>   substituídos/2 novos/4 fora; escuro 11/2/5; porte 11/1/2 nos
>   dois temas), o que é esperado entre snapshots diferentes.
> - **Caminho provável (arquivo:linha)**: o painel do porte
>   renderiza a lista e a caixa **só quando o plano traz materiais**
>   (`casca-real/src/backup-panel.mjs:511-520`, `materials.length`);
>   o plano vem de `previaRestauracao` no shim
>   (`casca-real/backup-shim.mjs:265-276` → `decorarPlano`)
>   alimentado por `casca_copia_preparar`
>   (`src-tauri/src/restauracao.rs:748`), cujos grupos saem de
>   `grupos_material` (`restauracao.rs:222-240`, filtro
>   `kind == "material"` em `courses/<id>/…`) sobre o `materials` do
>   manifesto gravado na criação (`src-tauri/src/copiacria.rs:469`).
> - **Recomendação**: corrigir no porte (dono R3) para listar
>   materiais e a caixa como a fiel. **Visível: sim** — é informação
>   de restauração com consequência direta (“a pasta original não é
>   tocada”); escondê-la muda a decisão do usuário sem aviso. Esta
>   fatia **não** corrige por conta própria (divergência já nomeada;
>   não vira caixa por aqui).

Chrome/host já decidido (verbatim da recaptura): spinner nativo do
WKWebView (fiel) × stepper custom (porte) durante as cargas;
titlebar clara no escuro da fiel × escura no porte; tooltip
“Fechar” sobre o × em algumas fotos de painel dos dois lados
(artefato de captura).

## Provas npm na árvore repreparada (saída em /tmp, nada via pipe)

- `npm ci` — exit 0.
- `npm test` — **595/595, exit 0**.
- `npm run verify:fidelidade` — **ok, 673 arquivos** conferem com
  `desk/src` v1.5.3, exit 0.
- `npm run check` — **sintaxe ok em 254 arquivos**, exit 0.

Esta fatia não toca Rust: **cargo pendente para a suíte do merge**
(não rodado; a trava está congestionada). Nenhum app foi lançado
nesta fatia; nada foi recapturado.

## Limites honestos

- Confirmar/aplicar restauração, exportar e importar **não** foram
  fotografados (escopo retomado = até a prévia, igual ao original;
  os roteiros param após a prévia por `SUMMA_R3PAR_PARAR_APOS=previa`).
- Contagens/tamanhos de snapshot variam com o runtime montado em
  cada corrida (fiel 12–13 arquivos); as telas são comparáveis em
  layout/texto, não em bytes de snapshot.
- Sem Rust compilado: a allowlist `backuppar` em `janela.rs`/
  `lib.rs` foi conferida por leitura e pelas regexes dos testes
  npm, não por `cargo test` (cargo pendente para a suíte do merge).
- Sem recaptura: os pares visuais seguem provados pelo RESULTADO da
  recaptura; este repreparo só copiou os PNGs (md5 idêntico ao da
  origem) e não re-fotografou nada.
