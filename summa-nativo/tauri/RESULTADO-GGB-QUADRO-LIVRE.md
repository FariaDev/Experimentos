# Resultado — ggb-quadro-livre (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-quadro-livre`, base `t3/ggb-quadro-dividir` `954a38e7`. Sem
subagentes, sem stash, sem push, sem trailer, sem build, sem app/fiel, sem
rede, sem dados reais. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e
`testes-janela/` intocados. Fiel só leitura em `~/Developer/summa/desk`.

## Linhas da fiel

- `desk/free-session-host.cjs:184-192` — `focusFreeMaterial`: em `:188`
  `const next=current.slice(0,2);next[index]=first;` (no máximo dois leitores);
  em `:190-191`, com `index===0` e entrada do quadro existente, `entry.open=''`.
- `desk/free-session-host.cjs:95-103` — `restoreFreeQuadro`: lê o `open`
  lembrado (`:96`), monta as peças com `pieceCallId` da conversa em ordem
  reversa e sem repetir id (`:98-100`) e chama `restoreQuadro([...materials,
  ...pieces],remembered,remembered.startsWith('act-')?undefined:readerPath)`
  (`:102`).
- `desk/free-session-host.cjs:135-156` — `persistFreeSession`: em `:152-153`
  refaz `live.state.quadro[free:<id>] = restoreFreeQuadro(record,
  availableFreeMaterials(record.materials), live.state.pdfs?.[0]?.path)`.
- `desk/free-host.cjs:75-76` — `free-save-material`: `focusFreeMaterial(saved.material);
  persist();`.
- `desk/free-host.cjs:46-47` — `free-open-pdf`: `focusFreeMaterial(imported.material);
  persist();`.
- `desk/pdf-host.cjs:59` — `open-dropped-pdf` na Livre:
  `focusFreeMaterial(imported.material,index);persist();`.

## O que mudou

- `casca-real/shim-boot.mjs` (+65/−38 linhas; líquido +27):
  - `pecasLivresDaConversa` e `montarQuadroLivre` espelham
    `restoreFreeQuadro` (`free-session-host.cjs:95-103`) reutilizando
    `materiaisLivresDisponiveis`, a loja de atividades e `restoreQuadro`.
  - `focarMaterialLivre` espelha `focusFreeMaterial`
    (`free-session-host.cjs:184-192`): `atuais.slice(0,2)`, substitui o
    leitor no índice pedido e, no índice 0, limpa `quadro[free:<id>].open`.
  - `focarEPersistirMaterialLivre` é o `focusFreeMaterial(...); persist();`
    fiel: foca, refaz `quadro[free:<id>]` com materiais disponíveis e
    atividades e persiste o layout da sessão. Usado em `aoMaterialLivreGerado`
    (`free-host.cjs:75-76`), `freeOpenPdf` (`free-host.cjs:46-47`) e no ramo
    Livre de `openDroppedPDF` (`pdf-host.cjs:59`). Os dois `abertos.slice(1)`
    saíram; os leitores agora usam `slice(0,2)` como a fiel.
  - `aplicarHidratacaoLivre` passou a usar `montarQuadroLivre` (mesmo
    comportamento anterior) em vez de repetir a montagem de peças/quadro.
- `tests/casca-ggb-quadro-livre.test.mjs` (novo, 198 linhas): 3 testes
  comportamentais sobre o shim real em Node.
- `casca.html` regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-KJL8E/ULsw6vYF/K8fzeEhXw09u6QN1G4w9BTQ+UFHw= ->
  sha256-o/MR/Cn45uEPeoIlb6wibWBvLnyMQPpUmbH1YEIFzCw= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-o/MR/Cn45uEPeoIlb6wibWBvLnyMQPpUmbH1YEIFzCw=)`. Arquivo
  `sha256 82f78d58a84ca94832896b76757d73c20499dcf7167273f8b621c6b465c0ea08`.

## Testes novos e vermelho/verde

Testes em `tests/casca-ggb-quadro-livre.test.mjs` (logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`):

1. `Livre: aoMaterialLivreGerado limpa open, refaz quadro com
   materiais/atividades e mantém 2 leitores`: estado com 3 leitores, 3
   materiais (um ausente no `stat`), peça `act-velha` aberta e atividades
   (peças em ordem reversa, duplicada e sem `pieceCallId`); depois de
   `desk.freeSaveMaterial`, exige `[Aula, antigo2]` (só 2 leitores),
   `quadro['free:s1'] = {tabs:[m_antigo1, m_antigo2, materials/Aula.pdf,
   act-nova, act-velha], open:'materials/Aula.pdf'}` e o mesmo `quadroOpen`
   no workspace e no layout.
2. `Livre: freeOpenPdf mantém 2 leitores, limpa open e refaz o quadro com
   atividades`: mesmo cenário com `desk.freeOpenPdf` importando
   `Importado.pdf`; exige 2 leitores, quadro refeito com material importado
   e atividades, `open` no material importado.
3. `Livre: openDroppedPDF no segundo leitor mantém 2 leitores e refaz o
   quadro sem limpar o open`: solta `Solto.pdf` no painel 1; exige 2
   leitores, quadro refeito com o material novo e a peça aberta preservada
   (`act-velha`).

Vermelho → verde:

- `ggb-quadro-livre-vermelho.log` (06:24): primeira execução com 2 testes;
  falhou antes do vermelho real porque o assert inicial lia o estado
  persistido em vez do `state` do `init` (a hidratação não regrava o desk);
  assert ajustado para o `inicial.state.quadro`.
- `ggb-quadro-livre-vermelho2.log` (06:25): exit 1; `ℹ tests 2`,
  `ℹ pass 0`, `ℹ fail 2` — ambos falharam no terceiro leitor preservado
  (`slice(1)` em vez de `slice(0,2)`); o fluxo antigo também só persistia o
  layout sem refazer o quadro.
- `ggb-quadro-livre-verde.log` (06:29): exit 0; `ℹ tests 3`, `ℹ pass 3`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`, `duration_ms 184.337208`.

## Gates

- **Testes `casca-ggb*` antes** (`bash -c 'node --test tests/casca-ggb*.test.mjs'`,
  `ggb-quadro-livre-antes.log`, 17/12 06:21): exit 0; `ℹ tests 42`,
  `ℹ suites 0`, `ℹ pass 42`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ todo 0`, `duration_ms 31107.091042`.
- **Testes `casca-ggb*` depois** (mesma lista, `ggb-quadro-livre-depois.log`,
  17/12 06:29): exit 0; `ℹ tests 45`, `ℹ suites 0`, `ℹ pass 45`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`, `ℹ todo 0`,
  `duration_ms 24337.968125` (42 anteriores + 3 novos).
- **`npm test` inteiro em bash** (`ggb-quadro-livre-npm-test.log`, 17/12
  06:30): exit 0; `ℹ tests 1067`, `ℹ suites 9`, `ℹ pass 1064`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms 86435.009791`
  (1064 anteriores + 3 novos).
- **`npm run check`** (`ggb-quadro-livre-check.log`): exit 0;
  `check: sintaxe ok em 407 arquivos.` (406 anteriores + 1 teste novo).
- **`npm run verify:fidelidade`** (`ggb-quadro-livre-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×**: `ggb-quadro-livre-gerador1.log` e
  `ggb-quadro-livre-gerador2.log` (17/12 06:28), saídas acima; exit 0.
- **`git diff --check`**: exit 0. Diff de produto em `shim-boot.mjs`:
  65 inserções / 38 remoções (líquido +27, abaixo do teto de ~120 linhas).
  Rust não mudou; não rodado (sem build). Disco `/` ao fim: `df -k /`
  26.404.444 KiB livres (~25,2 GiB); `uptime` com carga 1 min 6,35.

## Lacunas / observações

- **Sem app/fiel/build por regra**: a prova são o `shim-boot` real em Node
  com invoke fake e atividades/estado sintéticos; WKWebView e applet reais
  não foram exercitados.
- **Demais chamadas de `persistFreeSession`**: `desk.save` (`quadroPiece`),
  snapshot do GeoGebra, troca/nova/abertura de sessão e `switchCourse`
  continuam usando `atualizarSessao`/`persistirSessao` sem refazer o quadro
  com `restoreQuadro`/atividades a cada persist; nesta fatia o refazer ficou
  nos caminhos de foco de material (`aoMaterialLivreGerado`, `freeOpenPdf`,
  `openDroppedPDF`) e na hidratação, como pedido.
- **`casca.html`**: alteração é só o shim embutido regenerado; nenhum outro
  arquivo do renderer mudou.

## Progresso datado

- 17/12/2026 06:21 BRT — regras, skills e fiel lidos; baseline dos testes
  `casca-ggb*` (42/42).
- 17/12/2026 06:25 BRT — 2 testes novos escritos; vermelho real mostra o
  terceiro leitor preservado e o quadro sem refazer.
- 17/12/2026 06:26 BRT — helpers fiéis (`pecasLivresDaConversa`,
  `montarQuadroLivre`, `focarMaterialLivre`, `focarEPersistirMaterialLivre`)
  e fiação em `aoMaterialLivreGerado`, `freeOpenPdf` e `openDroppedPDF`.
- 17/12/2026 06:27 BRT — 3º teste (PDF solto no painel 2); verde 3/3.
- 17/12/2026 06:28 BRT — `casca.html` regenerado 2× (2ª inalterada).
- 17/12/2026 06:30 BRT — gates finais: `casca-ggb*` 45/45, `npm test`
  1067/1064/0/3, `check` 407, `verify:fidelidade` 673.
- 17/12/2026 06:31 BRT — relatório e commit local sem push.
