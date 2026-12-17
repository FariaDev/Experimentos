# Resultado — ggb-quadro-dividir (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-quadro-dividir`, base `t3/ggb-restauro-serial` `9860d6fc`. Sem
subagentes, sem stash, sem push, sem trailer, sem build, sem app/fiel, sem
rede, sem dados reais. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e
`testes-janela/` intocados. Fiel só leitura em `~/Developer/summa/desk`.

## Módulos e linhas

- `casca-real/ggb-quadro.mjs`: **451 linhas** (antes 551). Ficou com o iframe,
  a ponte, o quadro guardado, o comando de prova e os métodos `desk.ggb*`.
- `casca-real/ggb-capturas.mjs`: **102 linhas**. Exporta `criarCapturasGgb`:
  mapa `capturas` por chave com `seq`/`settled`, leitura da época da emissão,
  `snapshotVivo` (`tooBig`/`saveRefused`), `snapshotParaRestaurar`,
  `withoutSnapshots`, guarda do `aoQuaseSaindo` e limpeza do vivo.
- `casca-real/ggb-restauro-epoca.mjs`: **85 linhas**. Exporta
  `criarRestauroPorEpoca`: época, fila `restaurando`, restauro em voo por
  época, releitura do snapshot na aplicação, re-carimbo da página e
  `resetRestored`.
- `scripts/gerar-shim-casca.mjs`: `ggb-capturas.mjs` e `ggb-restauro-epoca.mjs`
  entraram em `MODULOS_EMBUTIDOS` antes de `ggb-quadro.mjs`.
- `casca.html`: regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-KSi3K4wxkfiv8rFMoCI4gicuvE3mSKLSNNSJVsiSYnI= ->
  sha256-KJL8E/ULsw6vYF/K8fzeEhXw09u6QN1G4w9BTQ+UFHw= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-KJL8E/ULsw6vYF/K8fzeEhXw09u6QN1G4w9BTQ+UFHw=)`. Arquivo
  `sha256 fca1efed31b1fbf1e01553aee0240fe688c6758e6a5d0f97f87f7cc69b1beb8a`.
- Comentários do arquivo original foram preservados nos módulos de destino.

## Divergências achadas pelos testes novos e correções

1. **`snapshotVivo` de `tooBig` não voltava no reload** (`geogebra-host.cjs:78-81,96-99`):
   o porte validava o snapshot com `snapshotValido` no restauro, e o desenho
   acima do teto (`> 400000`) só vive em memória; a fiel restaura o
   `liveSnapshot` mesmo acima do teto (o teste fiel `#689` em
   `tests/geogebra-host.test.mjs:148-170` prova). Corrigido
   em `casca-real/ggb-capturas.mjs:77` (`snapshotParaRestaurar` devolve o vivo
   da mesma chave sem validar tamanho) e `casca-real/ggb-restauro-epoca.mjs:34`
   (remove as duas guardas `snapshotValido` do restauro; só ausência de alvo
   marca `restaurado`, como `geogebra-host.cjs:90`).
2. **`aoMaterialLivreGerado` não persistia o layout da sessão Livre**
   (`free-host.cjs:75-76`: `focusFreeMaterial(saved.material); persist();` →
   `course-state-host.cjs:84-87` chama `persistFreeSession()` →
   `free-session-host.cjs:135-156` grava `pdfs: live.state.pdfs||[]` no
   layout): o porte só trocava o `pdfs` de topo; o `free.sessions[s1].pdfs`
   ficava com os leitores velhos até outro persist. Corrigido em
   `casca-real/shim-boot.mjs:2263` (`aoMaterialLivreGerado` agora é async e
   chama `livreSessoes.persistirSessao(snapshotEstadoLivre())` quando há sessão
   ativa) e `casca-real/livre-materiais.mjs:314` (aguarda o callback, como o
   `persist()` síncrono fiel).

## Testes novos (`tests/casca-ggb-restauro-serial.test.mjs`)

- `withoutSnapshots limpa snapshotVivo: saveRefused vale no reload só até a
  suspensão` (linha 366): captura com gravação recusada guarda o vivo; sem
  `withoutSnapshots` o reload restaura o vivo; depois de `withoutSnapshots`
  o reload volta ao persistido.
- `withoutSnapshots limpa snapshotVivo: tooBig vale no reload só até a
  suspensão` (linha 407): idem com desenho de 400001 caracteres; o controle
  positivo (vivo vence antes da suspensão) falhou no vermelho e provou a
  divergência 1.
- `Livre: pdf de aoMaterialLivreGerado entra no layout pelo persistFreeSession`
  (linha 441): gera PDF com `desk.freeSaveMaterial`, confere o `pdfs` do
  layout da sessão já na geração (primeiro leitor novo, segundo preservado) e
  depois do snapshot da Livre; falhou no vermelho e provou a divergência 2.

Vermelho → verde (logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`):

- `ggb-quadro-divisao.log` (06:06): depois só da divisão, GeoGebra 39/39.
- `ggb-quadro-vermelho.log` (06:07): 1º vermelho com os 3 testes; 2 falhas
  foram do assert inicial do próprio teste (`estadoAtual().ggbBase64` é omitido
  no desk de matéria) e 1 real (pdfs no layout).
- `ggb-quadro-vermelho3.log` (06:08): 2º vermelho, já com asserts ajustados e
  pdfs corrigidos; 1 falha real (`tooBig` não voltava no reload).
- `ggb-quadro-verde.log` (06:08): exit 0; `ℹ tests 7`, `ℹ pass 7`,
  `ℹ fail 0`, `duration_ms 232.513`.

## Gates

- **Testes do GeoGebra antes** (`bash -c 'node --test tests/casca-ggb*.test.mjs'`,
  `ggb-quadro-antes.log`, 17/12 06:00): exit 0; `ℹ tests 39`, `ℹ suites 0`,
  `ℹ pass 39`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`, `ℹ todo 0`,
  `duration_ms 32868.5525`.
- **Testes do GeoGebra depois** (mesma lista, `ggb-quadro-depois.log`, 17/12
  06:11): exit 0; `ℹ tests 42`, `ℹ suites 0`, `ℹ pass 42`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 0`, `ℹ todo 0`, `duration_ms 24279.631125`
  (39 anteriores + 3 novos, todos verdes).
- **Vizinhos diretos** (`node --test tests/casca-b11-d2d3.test.mjs
  tests/casca-b11-fatia19.test.mjs tests/casca-fatia-janela.test.mjs
  tests/casca-b11-fatia16.test.mjs tests/casca-restauro-sessao-fiel.test.mjs`,
  `ggb-quadro-vizinhos.log`): exit 0; `ℹ tests 67`, `ℹ suites 3`,
  `ℹ pass 67`, `ℹ fail 0`.
- **`npm test` inteiro em bash** (`ggb-quadro-npm-test.log`, 17/12 06:13):
  exit 0; `ℹ tests 1064`, `ℹ suites 9`, `ℹ pass 1061`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms 130465.85375`
  (1061 anteriores + 3 novos).
- **`npm run check`** (`ggb-quadro-check.log`): exit 0; `check: sintaxe ok em
  406 arquivos.` (404 anteriores + 2 módulos novos).
- **`npm run verify:fidelidade`** (`ggb-quadro-fidelidade.log`): exit 0;
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum
  byte divergiu).`
- **Gerador 2×**: `ggb-quadro-gerador1.log` e `ggb-quadro-gerador2.log`
  (17/12 06:10), saídas acima; exit 0.
- **`git diff --check`**: exit 0. Rust não mudou; não rodado (sem build).
  Disco `/` ao fim: `df -k /` 28.061.736 KiB livres (~26,8 GiB); `uptime` com
  carga 1 min 1,20.

## Lacunas / observações

- **Sem app/fiel/build por regra**: a prova são os fakes de página/ponte e o
  `shim-boot` real em Node; o applet GeoGebra real em WKWebView não foi
  exercitado.
- **`quadro[free:<id>]`**: refazer com `restoreQuadro`/atividades no
  `persistFreeSession` e limpar `quadro[free:<id>].open` no
  `aoMaterialLivreGerado` (`focusFreeMaterial`, `free-session-host.cjs:184-190`)
  seguem fora desta fatia; o teste novo cobre `pdfs` (dois leitores). O porte
  também mantém `abertos.slice(1)` em vez do `current.slice(0,2)` fiel, ou seja,
  com 3+ leitores preserva mais que os dois primeiros — não coberto pelo pedido.
- **`withoutSnapshots`**: o teste novo cobre a limpeza de `snapshotVivo` em
  `saveRefused` e `tooBig`; a captura em voo que vira `stale` já estava no
  teste anterior.
- **`persistFreeSession`**: `pdfs` vindos de `aoMaterialLivreGerado` agora são
  gravados no layout já na geração e preservados no `persistFreeSession` do
  snapshot; `quadro` continua na hidratação e nos métodos de material/abertura.

## Progresso datado

- 17/12/2026 06:00 BRT — regras, skills e fiel lidos; baseline dos testes do
  GeoGebra (39/39).
- 17/12/2026 06:06 BRT — `ggb-quadro.mjs` dividido em `ggb-capturas.mjs` e
  `ggb-restauro-epoca.mjs` (451/102/85 linhas), lista do gerador ajustada;
  testes do GeoGebra seguem 39/39.
- 17/12/2026 06:07 BRT — 3 testes novos escritos; 1º vermelho aponta a
  divergência de `pdfs` do `aoMaterialLivreGerado`.
- 17/12/2026 06:08 BRT — correção do persist do material Livre; 2º vermelho
  aponta a divergência do `tooBig` no reload; correção do restauro sem
  `snapshotValido`; verde 7/7.
- 17/12/2026 06:10 BRT — `casca.html` regenerado 2× (2ª inalterada).
- 17/12/2026 06:13 BRT — gates finais: GeoGebra 42/42, `npm test`
  1064/1061/0/3, `check` 406, `verify:fidelidade` 673.
- 17/12/2026 06:14 BRT — relatório e commit local sem push.
