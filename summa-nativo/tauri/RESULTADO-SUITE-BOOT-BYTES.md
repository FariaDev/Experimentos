# RESULTADO — caso boot-sem-regravar no test:janela (suite-boot-bytes)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/revisao-vazia-porte`,
branch `t3/suite-boot-bytes`, base `t3/boot-sem-regravar` `49971fd9`. Pedido:
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-suite-boot-bytes.md`.
Sem subagentes, sem push, sem build, sem abrir app/fiel, sem rodar
`test:janela`, sem rede, sem dados reais. `node_modules` segue symlink;
`package.json`/lock, `casca-real/src`, `ESTADO.md`, `PARIDADE.md` e Rust não
foram tocados.

## 1. O caso novo `boot-sem-regravar` (test:janela)

Arquivos:

- **`testes-janela/lojas-boot.mjs`** (novo, a alavanca): `semearLojasBoot(dir)`
  faz `montarEstadoTravado('plano-congelado', {lado:'porte', raiz:dir, tema:
  'claro', instanteMs: INSTANTE_CONGELADO_MS})` do módulo compartilhado
  (`scripts/semente-estado-travado.mjs` — import, sem copiar dado),
  `conferirSementeSintetica(dir, 'Estudo (B.1)')` e devolve os bytes de
  `review-schedule.json` e `study-stats.json` antes do app. `compararLojasBoot
  (antes, dir)` relê os bytes depois do boot e confere:
  - `review-schedule.json` byte a byte igual (falha com trecho antes/depois e
    posição da 1ª diferença);
  - `study-stats.json`: `CAMPOS_DE_BOOT` do módulo (abaixo), `meta.lifecycle.kind
    === 'show'` e igualdade de bytes (ordem de chaves inclusa) depois de
    apagar os voláteis (abaixo); divergência fora da lista falha nomeando o
    campo e os dois valores (`recebido X; esperado Y`).
- **`testes-janela/executar.mjs`**:
  - `SessaoApp`: com `SUMMA_NATIVO_SEMENTE_BOOT=plano-congelado` semeia por
    `semearLojasBoot` (guarda `this.lojasBootAntes`) em vez de
    `semearCascaJanela`; o marcador é retirado do ambiente do app
    (`SUMMA_NATIVO_SEMENTE_BOOT: undefined`); os demais casos seguem iguais.
  - Caso `boot-sem-regravar`: `CASCA=1`, `CASCA_DIR=<saida>/boot-sem-regravar-run`,
    `TEMA=claro`, `TUTOR_FAKE=1`, `SUMMA_NATIVO_SEMENTE_BOOT=plano-congelado` e
    `SUMMA_NATIVO_RELOGIO_PROVA=INSTANTE_CONGELADO_MS` (o relógio congelado é o
    que faz o Caderno ter 2 para hoje: `due` do preset é relativo a
    `diaCongelado()`). Espera a linha do espelho de DOM do Caderno, exige
    `total=4`, `hoje=2`, `selo=2`, espera o primeiro batimento pelo observável
    em disco (`study-stats.json` com `meta.seen.length >= 2`: id do `show` +
    id do batimento) e roda `compararLojasBoot`.
- **`casca-real/shim-boot.mjs`** (e `casca.html` regenerado só pelo gerador):
  espelho de DOM do Caderno. Só age com `SUMMA_NATIVO_DEBUG=1`
  (`config_inicial().debug`) **e** relógio de prova congelado
  (`casca_relogio_prova > 0`); abre a aba Caderno pelo botão real
  (`#review-tab.click()`), espera as linhas do quadro e publica em
  `SUMMA_CASCA` via `registrarReal`: `REAL desk.caderno.boot total=<linhas
  #review-list .review-row> hoje=<linhas do 1º .review-group> selo=<#review-count>
  pergunta=<#review-today .review-question>`. Produção e os casos
  `casca-livre`/`casca-curso` (sem relógio de prova) não clicam nem publicam.
- **`tests/lojas-boot.test.mjs`** (novo, modo seco): 5 testes sobre
  `semearLojasBoot`/`compararLojasBoot` sem app — igual passa; mudança fora da
  lista falha nomeando `prompts[0].question` (`recebido ""; esperado <ausente>`)
  e `activity.<dia>.curso-b1.seconds` (os dois valores); regressões nomeiam
  `meta.frozen` (`recebido true; esperado false`), `meta.lifecycle.kind`
  (`"hide"`), ordem de chaves do topo e o byte a byte do `review-schedule`.
- **`testes-janela/README.md`**: linha do caso na tabela e nota do espelho.
- `PROPOSTA-SUITE-BOOT.diff` antigo apagado no mesmo commit.

## 2. Voláteis e campos de boot (origem na fiel)

Fiel: `~/Developer/summa/desk/src/study-data/statistics.cjs` v1.5.3 = cópia
vendorizada `casca-real/src/study-data/statistics.cjs` (conferida por
`verify:fidelidade`).

| Campo em `study-stats.json` | Tratamento | Origem na fiel (statistics.cjs) |
|---|---|---|
| `meta.frozen` | `CAMPOS_DE_BOOT` do módulo (`studyStats.meta.frozen`); esperado **`false`** | `recordLifecycle` no `show`: `:493` (`frozen = false`); o batimento preserva (`:391`) |
| `meta.boot` | volátil (apagado dos dois lados) | `claimBoot` `:292` (`{id: PROCESS.id, at: PROCESS.at}`), gravado no `show` `:495` e no batimento `:392` |
| `meta.seen` | volátil | `addSeen` `:265-269`, no `show` `:496` e no batimento `:393` |
| `meta.beats` | volátil | régua do batimento anda para o agora no `show` `:491` e no batimento `:390` |
| `meta.lifecycle` | volátil; `kind` conferido como `'show'` | `recordLifecycle` `:494` (`{kind, at}` acrescentado no boot) |

`review-schedule.json`: nenhum campo ignorado — a fiel não grava no boot
(`review-schedule.cjs:275-323`, `sync` só marca `changed` quando o checklist
muda; ver `RESULTADO-BOOT-SEM-REGRAVAR.md` §1).

## 3. Vermelho / verde

- **Modo seco (`node --test tests/lojas-boot.test.mjs`,
  `capturas-suite-boot-bytes/lojas-boot.txt`), exit 0**:
  ```
  ✔ semearLojasBoot monta o preset plano-congelado e devolve os bytes das lojas
  ✔ compararLojasBoot: boot que só grava CAMPOS_DE_BOOT e voláteis passa (igual salvo a lista)
  ✔ compararLojasBoot: mudança fora da lista falha nomeando o campo e os dois valores
  ✔ compararLojasBoot: regressões do boot falham nomeando o que faltou
  ✔ compararLojasBoot: bytesLojasBoot lê as duas lojas da pasta isolada
  ℹ tests 5 / pass 5 / fail 0
  ```
  (o "vermelho" da comparação são os `assert.throws` desses testes: campo fora
  da lista, `frozen` não gravado, `lifecycle.kind` errado, ordem de chaves e
  `review-schedule` regravado falham nomeando campo e valores).
- **Contra o `.app`**: não rodado aqui (pedido proíbe build/abrir
  app/test:janela); a rodada vermelha/verde do caso `boot-sem-regravar` é da
  orquestradora (seção 5).

## 4. Gates (saídas reais)

- **`npm test` inteiro em bash** (`capturas-suite-boot-bytes/npm-test.txt`),
  exit 0: `tests 1060 / suites 9 / pass 1057 / fail 0 / cancelled 0 / skipped 3
  / todo 0 / duration_ms 104194.500375`.
- **`npm run check`** (`capturas-suite-boot-bytes/check.txt`), exit 0:
  `check: sintaxe ok em 405 arquivos.` Nenhuma entrada nova em allowlist
  (nenhum arquivo de guarda/allowlist tocado; `guardas-ci` passou no
  `npm test`).
- **`npm run verify:fidelidade`** (`capturas-suite-boot-bytes/fidelidade.txt`),
  exit 0: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`gerador-1.txt`/`gerador-2.txt`), exit 0:
  1ª `gerar-shim-casca: CSP sha256-wKWg4DuLGGRryYI1Vci7c+NNoNJtmph+R2bC0hCcKUs= ->
  sha256-lk5b9S1wJZoxZ3W+zhxIN/LBaE6GGUcBAEDFc093oHg= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-lk5b9S1wJZoxZ3W+zhxIN/LBaE6GGUcBAEDFc093oHg=)`;
  `casca.html` sha256 `1d620cf0bb61340a517f7c203b74040810ba7cc009ee82f5d256684750b0669a`.
- **Rust**: não alterado; nenhum cargo/build rodado.
- Disco livre em `/`: 25306120 KiB (24 GiB).

## 5. Comando para a orquestradora

Suíte Mac completa (build do `.app` pela trava, `npm run copiar-pdfjs`, gerador,
`test:janela` com 11 casos — incluindo `boot-sem-regravar` — e
`test:atualizador`, com `SUMMA_TESTE_SAIDA` em pasta temporária do SSD):

```sh
bash "/Volumes/Hd 1tb/summa-slices/orq3/suite-mac.sh" \
  "/Volumes/Hd 1tb/summa-slices/revisao-vazia-porte" \
  "/tmp/suite-suite-boot-bytes.log"
```

Só o caso novo, com `.app` já copiado para o SSD:

```sh
cd "/Volumes/Hd 1tb/summa-slices/revisao-vazia-porte/summa-nativo/tauri"
SUMMA_TESTE_SO=boot-sem-regravar \
SUMMA_TESTE_BIN="/caminho/Summa.app/Contents/MacOS/summa-nativo-tauri" \
SUMMA_TESTE_SAIDA="$(mktemp -d "$TMPDIR/janela.XXXX")" \
npm run test:janela
```

Esperado no verde: `✓ boot-sem-regravar (...) lojas do boot: review-schedule
inalterado (N B), study-stats igual salvo voláteis (M B); caderno total=4
hoje=2 selo=2 seen=2`.

## 6. Lacunas

- O caso `boot-sem-regravar` não foi executado contra o `.app` (proibido no
  pedido): o espelho de DOM e a comparação de bytes só foram provados em node
  (modo seco + `npm test`); a rodada real fica para a suíte da orquestradora.
- O espelho de DOM abre a aba Caderno por `#review-tab.click()` (módulo
  `review.mjs` é lazy no renderer fiel): depende do renderer montar as abas e
  do `studyReviewToday` responder; se o quadro não pintar em 15 s o espelho
  publica o DOM atual (0 itens) e o caso falha com a linha recebida.
- O batimento é esperado pelo disco (`meta.seen.length >= 2`); ele só dispara
  com `document.visibilityState === 'visible'` no intervalo de 15 s do shim —
  janela oculta/coberta no Mac faria o caso estourar 45 s com a mensagem do
  observável (não é skip).
- O caso não confere pixel nem captura; a prova de pintura continua nos casos
  `casca-livre`/`casca-curso`.
- `meta.lifecycle` inteiro fica fora da comparação de bytes (só `kind` é
  conferido como `'show'`), porque a fiel o acrescenta no boot; `at` é o
  volátil. `meta.boot`/`meta.beats`/`meta.seen` também são apagados inteiros
  (os valores são por processo), não comparados por chave.
- Sem push, sem trailer, sem config do T3 alterada; `node_modules` segue
  symlink.
