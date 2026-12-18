# Resultado — ggb-persistir-livre (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-persistir-livre` criado de `6b7dec82` (`t3/ggb-quadro-livre`), sem
mesclar. Sem subagentes, sem stash, sem push, sem trailer, sem build, sem
app/fiel, sem rede, sem dados reais. `casca-real/src`, `ESTADO.md`,
`PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. `node_modules` segue
symlink; `package.json`/lock intocados. Fiel só leitura em
`~/Developer/summa/desk`.

## Linhas da fiel

`persistFreeSession` mora em `desk/free-session-host.cjs:135-156` e tem um
único chamador direto: `desk/course-state-host.cjs:87`, dentro de `persist()`.
Na Livre ele:

- lê o registro ativo (`:137-139`), atualiza rascunho/caminho no store
  (`:140-148`, STALE relê e segue);
- refaz `live.state.quadro[free:<id>]` com `restoreFreeQuadro`
  (`free-session-host.cjs:95-103`, chamado em `:152-153`): materiais
  disponíveis (`availableFreeMaterials`, `:22-24`), peças com `pieceCallId`
  da conversa em ordem reversa sem repetir id (`:98-100`) e `restoreQuadro`
  com o `open` lembrado ou o leitor do primeiro painel quando a aba lembrada
  não é peça (`:102`);
- grava o layout da sessão em `live.state.free.sessions[<id>]` (`:154-155`:
  nativePath, engine, draft, pdfs, rotações, estudo limpo, layout, ggbBase64).

Chamadores de `persist()` que caem nesse ramo da Livre (o que cada um grava
ou refaz):

- `desk/free-host.cjs:47` — `free-open-pdf`: `focusFreeMaterial` + `persist()`
  (já coberto na fatia anterior).
- `desk/free-host.cjs:76` — `free-save-material`: `focusFreeMaterial` +
  `persist()` (já coberto).
- `desk/pdf-host.cjs:59` — `open-dropped-pdf`: `focusFreeMaterial(...,index)`
  + `persist()` (já coberto).
- `desk/desk-state-host.cjs:44-48,51` — `save-state`/`desk.save`: aplica o
  `quadroPiece` (`quadro[free:<id>].open`) e chama `persist()`, que refaz o
  quadro com `restoreFreeQuadro` antes de gravar o layout.
- `desk/course-state-host.cjs:123-139` (`:129`) — `captureGgbSnapshotTarget`:
  `live.state.ggbBase64=data;persist();` quando a captura ainda está na
  origem; na Livre isso refaz o quadro e espelha o desenho no layout.
- `desk/session-library-host.cjs:79` — abrir conversa da Livre:
  `persist()` antes de `hydrateFreeRecord(target)` (refaz o quadro da sessão
  que sai) e `persist()` depois (sessão que entra).
- `desk/session-library-host.cjs:112-113` — nova conversa Livre: `persist()`
  antes de `createFreeSession` (refaz o quadro da sessão que sai) e `persist()`
  depois de limpar draft/estudo (grava a sessão nova).
- `desk/src/boot-ipc-host.mts:93` — `switch-course`: `persist()` antes de
  `applyCourse(id)` (saindo da Livre, refaz o quadro) e `persist()` depois.
- Também chamam `persist()` em contexto Livre, fora da lacuna desta fatia:
  `free-host.cjs:109` (`free-rename`), `course-state-host.cjs:212`
  (`rememberPdfModel`), `free-promotion-host.cjs:168`, `quadro-open-host.cjs:169,175`,
  `session-library-host.cjs:73,99`, `desk-guards-host.cjs:31` (persist adiado)
  e `main.cjs` (fechar janela/tema etc.).

## O que mudou

- `casca-real/shim-boot.mjs` (+40/−16 linhas; líquido +24):
  - `refazerQuadroLivre(registro)` (`shim-boot.mjs:2468`): refaz
    `quadro[free:<id>]` com `montarQuadroLivre` (materiais disponíveis +
    peças da conversa + `restoreQuadro`), reutilizando os auxiliares da fatia
    anterior.
  - `atualizarSessaoLivre()` (`:2477`): o `persistFreeSession` fiel sobre a
    loja do porte: refaz o quadro da sessão ativa, chama
    `livreSessoes.atualizarSessao(snapshotEstadoLivre())` e sincroniza
    `estadoEmMemoria.free`.
  - `persistirSessaoLivre()` (`:2488`): `atualizarSessaoLivre` + gravação do
    estado (`livreSessoes.persistir()`), equivalente ao `persist()` fiel na
    Livre.
  - `focarEPersistirMaterialLivre` (`:2499-2501`) passou a delegar em
    `persistirSessaoLivre` (sem duplicar a montagem do quadro).
  - Chamadores trocados para o mesmo caminho: snapshot do GeoGebra (`:338`),
    `trocarCursoLivre`/`switchCourse` (`:2645`), `desk.save` (`:4679`,
    `atualizarSessaoLivre` + `gravarEstadoComAviso`), `newSession`
    (`:5112,5117`, antes e depois da troca) e `openSession` (`:5140,5143`,
    antes e depois da hidratação). Nenhum caminho do porte sem equivalente
    fiel foi inventado.
- `tests/casca-ggb-persistir-livre.test.mjs` (novo, 319 linhas): 5 testes
  comportamentais no shim real em Node com invoke fake e atividades/estado
  sintéticos; uma atividade nova entra na loja depois do `init` para o quadro
  persistido ficar defasado e provar que cada chamador refaz o quadro:
  1. `desk.save` com `quadroPiece`: `quadro['free:s1'] = {tabs:[m_antigo1,
     m_antigo2, act-recem, act-nova, act-velha], open:'act-recem'}` e layout
     com `quadroOpen:'act-recem'`, 2 leitores (`slice(0,2)` de 3).
  2. snapshot do GeoGebra vivo: grava `ggbBase64` e refaz o quadro com
     `act-recem`, preservando os 2 leitores.
  3. `newSession`: refaz o quadro de `s1` (que sai) e grava `free:<nova> =
     {tabs:[], open:''}`.
  4. `openSession('free-session:s2')`: refaz `s1` e hidrata/persiste `s2`
     com a peça `act-outra` da conversa dela.
  5. `switchCourse('curso-b1')` saindo da Livre: refaz `quadro['free:s1']`
     antes de trocar de matéria.
- `tests/casca-save-estado-fiel.test.mjs`: o teste de `quadroPiece` ganhou
  loja de atividades no fake e passa a esperar o quadro refeito pelo
  `persistFreeSession` (`tabs:['act-peca1']`), não o estado antigo sem
  refazer.
- `casca.html` regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-o/MR/Cn45uEPeoIlb6wibWBvLnyMQPpUmbH1YEIFzCw= ->
  sha256-N8JBgV6VfjiLyTpCC1PS01x5wzAFTvNJPq4KkTQZkkA= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-N8JBgV6VfjiLyTpCC1PS01x5wzAFTvNJPq4KkTQZkkA=)`. Arquivo
  `sha256 98c7ac749611d6ffbb54bc4db8ba371a5b6ca3784ce6bb072b30e70b7595db1c`.

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho** (`ggb-persistir-livre-vermelho.log`, 17/12 07:40, shim do
  HEAD `6b7dec82` com os testes finais): exit 1; `ℹ tests 5`, `ℹ pass 0`,
  `ℹ fail 5`. Todos falharam com o quadro persistido sem a atividade nova:
  `actual: { tabs: [m_antigo1, m_antigo2, act-nova, act-velha], ... }`,
  `expected: { tabs: [m_antigo1, m_antigo2, act-recem, act-nova,
  act-velha], ... }`.
- **Verde** (`ggb-persistir-livre-verde.log`, 17/12 07:40): exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `duration_ms 322.3675`.
- **`casca-ggb*`** (`ggb-persistir-livre-casca-ggb.log`): exit 0;
  `ℹ tests 50`, `ℹ suites 0`, `ℹ pass 50`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 0`, `ℹ todo 0`, `duration_ms 24578.45975` (45 anteriores + 5).
- **`casca-save-estado-fiel`** (`ggb-persistir-livre-save-estado.log`):
  exit 0; `ℹ tests 13`, `ℹ pass 13`, `ℹ fail 0`.

## Gates

- **`npm test` inteiro em bash** (`ggb-persistir-livre-npm-test.log`,
  17/12 07:46): exit 0; `ℹ tests 1072`, `ℹ suites 9`, `ℹ pass 1069`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `duration_ms 120686.56375` (1067 anteriores + 5 novos). A primeira rodada
  falhou só no teste antigo de `quadroPiece` (esperava `open` sem refazer);
  ajustado para o comportamento fiel e rodado de novo inteiro.
- **`npm run check`** (`ggb-persistir-livre-check.log`): exit 0;
  `check: sintaxe ok em 408 arquivos.` (407 anteriores + 1 teste novo).
- **`npm run verify:fidelidade`** (`ggb-persistir-livre-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×**: `ggb-persistir-livre-gerador1.log` e
  `ggb-persistir-livre-gerador2.log`, saídas acima; exit 0.
- **`git diff --check`**: exit 0. Rust não mudou; não rodado (sem build).
  Disco `/` ao fim: `df -k /` 23.082.536 KiB livres (~22,0 GiB); `uptime`
  com carga 1 min 4,57.

## Lacunas / observações

- **Sem app/fiel/build por regra**: a prova é o `shim-boot` real em Node com
  invoke fake e atividades/estado sintéticos; WKWebView e applet reais não
  foram exercitados.
- **Fora da lacuna desta fatia**: outros chamadores fiéis de `persist()` na
  Livre continuam sem o mesmo caminho no porte — `free-rename`
  (`free-host.cjs:109`; o `renomear` do porte grava só a loja livre, sem
  layout/quadro), `rememberPdfModel` (`course-state-host.cjs:212`),
  `free-promotion-host.cjs:168`, `quadro-open-host.cjs:169,175` e o persist
  adiado de `desk-guards-host.cjs:31`. Não foram alterados nem inventados
  equivalentes nesta fatia.
- **`casca.html`**: alteração é só o shim embutido regenerado; nenhum outro
  arquivo do renderer mudou.

## Progresso datado

- 17/12/2026 07:25 BRT — regras, skills e fiel lidos; chamadores de
  `persistFreeSession`/`persist()` mapeados.
- 17/12/2026 07:35 BRT — 5 testes comportamentais escritos; vermelho real
  5/5 no shim do HEAD.
- 17/12/2026 07:39 BRT — helpers fiéis (`refazerQuadroLivre`,
  `atualizarSessaoLivre`, `persistirSessaoLivre`) e fiação nos cinco
  chamadores; verde 5/5.
- 17/12/2026 07:40 BRT — `casca.html` regenerado 2× (2ª inalterada);
  `casca-ggb*` 50/50.
- 17/12/2026 07:47 BRT — `npm test` 1072/1069/0/3, `check` 408,
  `verify:fidelidade` 673; relatório e commit local sem push.
