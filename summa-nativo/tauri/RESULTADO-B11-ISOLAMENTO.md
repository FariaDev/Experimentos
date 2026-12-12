# Resultado — B.11 isolamento obrigatório de captura (incidente 12/12)

Branch `summa-nativo/fase-1`, pasta `summa-nativo/`. Motivo: na fatia
capturas-pendentes, um roteiro lançou a Summa 1.5.3 isolada SEM
`--user-data-dir`; o Electron leu o userData real do Lucas,
fotografou matéria real e salvou um export no vault real (05:55 BRT,
12/12). A partir desta fatia, todo roteiro que lança a 1.5.3 ou o
porte passa pelo módulo compartilhado e pela guarda de matéria
sintética. Nada em `casca-real/src/` ou `src-tauri/` mudou (só
roteiros de prova).

## O módulo (`scripts/isolamento-captura.mjs`, novo)

- `criarBaseIsolada(rotulo, baseInformada?)` → `{base, userDataDir,
  homeIso, tmpDir, runtimeDir}`: `mkdtemp` sob
  `~/Library/Caches/summa-nativo/iso-<rotulo>-…` (macOS) ou
  `/tmp/summa-nativo-isolamento/…`; com base informada (o `--base` de
  `capturar-153-cdp.mjs`), usa a pasta dada. Cria os 4 subdiretórios.
- `argumentosElectronIsolados(iso)` → `['--user-data-dir=<dir>']`
  (valida a base; erro nomeado se inválida).
- `ambienteIsolado(iso, extra)` → env do filho: copia o ambiente sem
  `ELECTRON_RUN_AS_NODE`, aplica `extra`, e FORÇA `HOME`/`TMPDIR`
  (mais `TEMP`/`TMP`, `XDG_DATA_HOME`, e no Windows
  `APPDATA`/`LOCALAPPDATA`/`USERPROFILE`) para a base — `extra` nunca
  vence HOME/TMPDIR. Para o porte, `SUMMA_NATIVO_CASCA_DIR` cai na
  pasta runtime temporária quando o roteiro não semeia a sua (nenhuma
  env nova no Rust; são as que os roteiros atuais já usavam).
  `SUMMA_NATIVO_GGB_PACK` do pai é preservado (o pacote GeoGebra
  compartilhado é só-leitura e o porte o descobre pelo HOME real;
  quem passa o pack no `extra` vence).
- `exigirMateriaSintetica(texto, marcador)` → erro fatal
  `ERRO_ISOLAMENTO_MATERIA_REAL` (com marcador, tamanho e início do
  texto recebido) se o marcador sintético não aparece.
- `conferirSementeSintetica(dir, marcador)` (extensão na mesma
  guarda): lê `config.json`/`estado.json`/`desk.json`/
  `pending.json`/`review.json`/`review-schedule.json` da pasta
  semeada e exige o marcador neles, antes do spawn. É a forma da
  guarda nos roteiros do porte, que não leem DOM.
- Teste novo em `tests/isolamento-captura.test.mjs` (7 casos:
  criação/validação da base, flag, env forçado + CASCA_DIR padrão +
  pack preservado, guarda aceita/aborta, conferidor de semente).

## Varredura completa (grep em `scripts/`, `testes-janela/`, `updater-teste/`)

### Lançam app — migrados (57 arquivos modificados + módulo + teste)

Electron 1.5.3 (spawn do binário, do `cli.js` ou via harness;
`--user-data-dir` temporário + env isolado + guarda no DOM, salvo
nota): `capturar-153-b3, b4, b5, b6, b7` (app empacotado),
`capturar-153-b8, b9, b11` (já tinham flag manual — agora via
módulo), `capturar-153-b11d2d3, b11f3, b11f5, b11f6, b11f7, b11f8,
b11f10, b11f12, b11f14, b11f15, b11f16, b11f19, b11r2, b11sel,
fatia-janela`, mais:
- `captura-cdp.mjs` (ajudante): `ambienteIsoladoCaptura` delega ao
  módulo (mesmos caminhos/tests); `capturarViaCdp` ABORTA antes do
  spawn se `argsApp` não trouxer `--user-data-dir=` e, com
  `marcadorSintetico`, exige o marcador no DOM antes do PNG.
- `capturar-153-cdp.mjs`: base via `criarBaseIsolada` (respeita
  `--base`), flag nos `argsApp`, marcador `Cálculo ILucas`.
- `capturar-153-b11-blob.mjs` e `capturar-153-b11f11.mjs`
  (harness): flag antes do caminho do harness + `setPath(userData)`
  para a pasta do módulo (o f11 nem tinha `setPath` — só HOME).
  Sem guarda externa: não leem DOM/log do app; o material nasce na
  página gerada pelo próprio roteiro e os checks internos do
  harness (`pronta`/pixel magenta no blob, diálogo aberto no f11)
  continuam valendo.
- `capturar-153-b11r5.mjs` e `capturar-153-b9.mjs`: não leem DOM
  (só sondam `/json/list` ou dormem) — guarda na semente antes do
  lançamento (`Curso B11 R5` / `Estudo (B.9)` em config/estado).
- Marcadores no DOM = nome do curso semeado daquele roteiro
  (conferidos um a um no fonte da semente): `Cálculo ILucas` na
  maioria (const `CURSO_NOME` ou literal), `Estudo (B.1)` nos
  b3–b7/r2, `Estudo (B.8)`/`Estudo (B.11)` nos b8/b11, `Cálculo 1`
  no b11f6 (nome do curso daquela semente — genérico, limitação
  registrada; a proteção principal segue sendo runtime semeado +
  flag), `Curso B11 Sel` no b11sel.

Porte Tauri (env isolado + `SUMMA_NATIVO_CASCA_DIR` de prova;
guarda na semente antes do spawn, salvo nota):
`provar-tauri-b11, b8, b9` (família `subir(extras)`: guarda
condicional — pula os casos virgem/setup com
`SUMMA_NATIVO_CASCA_VIRGEM`; marcador `Estudo (B.1)` para a semente
copiada da B.7 e `releaseNotesSeen` no b9, cujo estado é remendado
em todo caso), `provar-tauri-b11d2d3, b11f10, b11f12, b11f14, b11f15,
b11f16, b11f19, b11f8, b11r2, b11sel, fatia-janela` (marcador do
config semeado/template: `Cálculo ILucas`, `Estudo (B.1)` no r2,
`Curso B11 Sel` no sel), `provar-tauri-b11f3` (marcador
`O que o teorema garante?` na revisão semeada em `runtime/estudo`),
`provar-tauri-b11f11` (após escrever a semente), `provar-tauri-b11f6`
(`Estudo (B.1)`), `provar-tauri-b11f4, b11f5` (cópia da semente
virgem B.7: marcador assumido `Estudo (B.1)` — ver ressalva abaixo),
`provar-tauri-b6, b7` (**sem guarda de semente**: os casos são de
setup/config/fronteiras sobre a pasta virgem, sem matéria semeada
pelo roteiro para marcar; valem env isolado + CASCA_DIR de prova), e
`provar-tauri-b6b` (guarda pós-boot: o `config.json` que o porte
escreve na pasta de prova precisa conter o próprio caminho da
pasta, conferido antes da primeira foto).

Outros lançadores:
- `capturar-tauri-webdriver.mjs`: o driver sobe com env isolado (o
  app herda dele) e `SUMMA_NATIVO_CASCA_DIR` temporário padrão. Sem
  guarda: o roteiro não lê DOM/log de matéria (só dimensões do PNG).
- `testes-janela/executar.mjs`: toda sessão sobe com
  `ambienteIsolado` (o `SUMMA_NATIVO_CASCA_DIR` semeado do caso
  vence o padrão) e `semearCascaJanela` confere a semente
  (`Cálculo ILucas`) antes de escrever/devolver. Casos sem casca
  usam o PDF sintético de 1000 páginas por construção.
- `updater-teste/executar.mjs`: env isolado em toda subida. Sem
  guarda de matéria: nenhum caso lê material de estudo.
- Shell: `capturar.sh`, `medir-preliminar.sh`, `provar-dmg.sh`
  criam a base pelo mesmo módulo (via `node --input-type=module`),
  exportam `HOME`/`TMPDIR`/`SUMMA_NATIVO_CASCA_DIR` temporários e
  ABORTAM se o PDF não tiver cara de sintético (`sintet` ou
  `summa-nativo` no nome). O binário do porte não lê
  `--user-data-dir`; a flag é só do Electron.

Ressalvas dos marcadores herdados: `provar-tauri-b11/b8/b11f4/b11f5`
copiam a semente virgem da B.7
(`~/Library/Caches/summa-nativo/casca-b7-prova/virgem`), ausente
nesta máquina — o marcador `Estudo (B.1)` foi inferido dos roteiros
B.7. Se a semente real tiver outro nome de curso, a guarda aborta
com o texto lido na mensagem (comportamento desejado: corrigir o
marcador em vez de fotografar às cegas).

### Não lançam app — intocados

`comparar-capturas.mjs` (só compara PNGs), `copiar-pdfjs.mjs`,
`gerar-fixtures-capturas.mjs`, `gerar-lib-roteiro.mjs`,
`gerar-pdf-outline-b11f15.mjs` (só gera PDF), `gerar-pdf-sintetico.mjs`,
`gerar-shim-casca.mjs`, `preparar-fiel-cdp.mjs` (só `npm ci` da
cópia, não sobe a Summa), `semente-b11f3.mjs` (só escreve a semente),
`verificar-fidelidade-renderer.mjs`, `verificar-macos.sh` (só
codesign/spctl), `verificar-provas-bend.mjs`, `verificar-sintaxe.mjs`,
`build-macos-assinado.sh` (só builda/assina). Os `.swift`
(`janela`, `janelas`, `gestos`, `achar-pilula`, `ativar-app`,
`pixel`) só consultam/fotografam janela por pid — não lançam app.
Auditoria pós-migração: nenhum `.mjs` lançador sem o módulo, sem
flag (lado Electron) ou sem `ambienteIsolado`.

## Provas (comandos e saídas reais desta worktree)

Verificadores (em `summa-nativo/tauri/`, após `npm ci` local):

```text
$ npm test
ℹ tests 488
ℹ pass 488
ℹ fail 0
$ npm run check
check: sintaxe ok em 220 arquivos.
$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

Guarda aborta (1) sem a flag, antes de qualquer spawn (chamada
direta ao ajudante, nenhum app sobe):

```text
$ node -e "import('./scripts/captura-cdp.mjs').then(async (m) => { try { await m.capturarViaCdp({binario:'/bin/echo', argsApp:['sem-flag'], ...}); } catch (e) { console.log(String(e)); } });"
Error: ERRO_ISOLAMENTO: argsApp=["sem-flag"]; esperado --user-data-dir temporário de argumentosElectronIsolados(criarBaseIsolada(...))
```

Guarda aborta (2) com o marcador sabotado no roteiro real (troca
temporária de `Cálculo ILucas` por
`MARCADOR_SINTETICO_INEXISTENTE_XYZ`, revertida depois) — aborta
antes do PNG, nenhum arquivo escrito:

```text
$ node scripts/capturar-153-cdp.mjs claro --desk /tmp/summa-isolamento-prova/ref153 --saida /tmp/summa-isolamento-prova/aborta.png
clique de boot: sem aviso
ERRO_INESPERADO: ERRO_ISOLAMENTO_MATERIA_REAL: marcador sintético "MARCADOR_SINTETICO_INEXISTENTE_XYZ" ausente no texto lido (26974 caracteres; início: "\n\nPular para o tutor\n\n\n  \n    Summa\n    \n      \n      Português·English\n      \n      Estudar sem matéria\n..."); esperado o runtime sintético semeado pelo roteiro — abortando antes de qualquer captura (...)
png existe? NAO
```

Guarda do shell aborta com PDF sem cara de sintético:

```text
$ bash scripts/capturar.sh /bin/echo /tmp/material-real.pdf /tmp/summa-iso-abort-test
ERRO_ISOLAMENTO_MATERIA_REAL: PDF=/tmp/material-real.pdf; esperado PDF sintético (nome com 'sintet' ou 'summa-nativo')
```

Captura real pequena dos dois lados pelo caminho novo (cópia da
1.5.3 preparada uma vez em `/tmp/summa-isolamento-prova/ref153` via
`preparar-fiel-cdp.mjs`, apagada na limpeza; bundle do porte já
existente no cache `target-tauri`):

```text
$ node scripts/capturar-153-cdp.mjs claro --desk /tmp/summa-isolamento-prova/ref153 --saida /tmp/summa-isolamento-prova/fiel-claro.png
clique de boot: sem aviso
{"ok":true,"tema":"claro","saida":".../fiel-claro.png","largura":1600,"altura":1020,"bytes":43679}
$ SUMMA_TESTE_SO=casca-livre npm run test:janela
✓ casca-livre (10.2 s) [summa-nativo-tauri] SUMMA_CASCA REAL desk.livre.boot "... tutor/ses_local_1" livre_px media=255 desvio=7 barra media=252
1/1 casos passaram em 12.5 s
```

A foto da fiel foi aberta e conferida: aba do curso sintético
`Cálculo ILucas`, painéis `Nenhum material` — nenhum dado real (se
houvesse, seria apagada na hora, conforme a regra da fatia). A
guarda do DOM passou com o marcador real nos dois sentidos:
presente → captura completa; ausente → aborta sem PNG.

Não rodado (fica para o orquestrador no merge, conforme o
briefing): suíte completa de merge (`cargo`, bundle novo,
`test:janela` inteiro, `test:atualizador`). Os demais roteiros
migrados não foram executados além deste par; cada um ganhou
flag/env/guarda sem mudar produto, semente ou coreografia.

## Limpeza

`node_modules`/`dist` da worktree removidos (o `npm ci` foi só para
`npm test`), `testes-janela/saida` da rodada apagado, cópia
Electron de prova (`/tmp/summa-isolamento-prova/`) e bases
`iso-*` criadas no cache removidas. Nenhum processo desta sessão
vivo; trava pesado nunca tomada (nenhum cargo rodado). Disco após
a limpeza: 26.948.000 KiB livres (acima do piso de 26.214.400 KiB);
nada de `tmutil`.
