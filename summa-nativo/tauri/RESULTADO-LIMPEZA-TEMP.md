# RESULTADO — limpeza-temp (testes e scripts não deixam diretório temporário)

Data: 17/12/2026 07:31 BRT
Worktree: `/Volumes/Hd 1tb/summa-slices/limpeza-temp` (branch `t3/limpeza-temp`, base `fb4a3175`)
Escopo: `summa-nativo/tauri` (testes, `scripts/`, `testes-janela/`, `updater-teste/`). `orq3/suite-mac.sh` e `orq5/par-checkbox-real.sh` só lidos e relatados. Sem build, sem app, sem rede real, sem dados reais, sem tocar `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/estado-travado/`.

## 1. Inventário (linhas na base `fb4a3175`)

Legenda "antes": sim = apagava no fim do caminho normal e no erro; "só último teste" = limpeza num teste final da suíte (vaza se um teste anterior falhar); não = vazava.

| arquivo:linha | o que cria | antes | depois |
|---|---|---|---|
| `tests/casca-acessibilidade-mac.test.mjs:53` | `summa-acessmac-teste-*` | sim (finally) | helper `t.after` |
| `tests/casca-b11-openimage.test.mjs:24` | `summa-openimage-*` (módulo) | só último teste | helper `after` |
| `tests/fake-ambitus-cliente.test.mjs:88` | `fake-ambitus-*` | sim (finally) | helper `t.after` |
| `tests/fake-ambitus-cliente.test.mjs:103` | `fake-ambitus-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:682` | `guardas-casa-real-*` | não (1 vazou no baseline) | helper `t.after` |
| `tests/guardas-ci.test.mjs:683` | `guardas-base-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:742` | `guardas-runtime-real-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:807` | `guardas-retrato-mesa-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:838` | `guardas-retrato-vazia-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:853` | `guardas-retrato-link-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:854` | `guardas-retrato-alvo-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:873` | `guardas-sentinela-casa-*` | sim (finally) | helper `t.after` |
| `tests/guardas-ci.test.mjs:874` | `guardas-runtime-sintetico-*` (path tmpdir) | sim (finally) | helper `t.after` (filho inexistente) |
| `tests/isolamento-captura.test.mjs:17` | `summa-iso-teste-*` | sim (finally) | helper `t.after` |
| `tests/isolamento-captura.test.mjs:112` | `summa-iso-pack-*` | sim (finally) | helper `t.after` |
| `tests/isolamento-captura.test.mjs:148` | `summa-iso-semente-*` | sim (finally) | helper `t.after` |
| `tests/isolamento-limpeza.test.mjs:27` | `summa-limpeza-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `tests/migracao-pasta-shims.test.mjs:98` | `summa-shims-copia-*` | sim (`t.after`) | helper `t.after` |
| `tests/modelo-gratis-ao-vivo.test.mjs:139` | `modelo-gratis-serve-fake-*` | sim (finally) | helper `t.after` |
| `tests/relogio-estatisticas.test.mjs:63` | `relogio-fiel-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `tests/verificar-sintaxe.test.mjs:19` | `sintaxe-cenario-*` | **não** (2/execução) | helper `t.after` |
| `tests/casca-b11-r8-popular-historico.test.mjs:23` | `summa-r8-popular-*` (módulo) | só último teste | helper `after` |
| `tests/comparar-capturas.test.mjs:40` | `summa-capturas-*` | sim (`limpar`/finally) | helper `t.after` |
| `tests/comparar-capturas.test.mjs:116` | `summa-heatmap-*` | sim (finally) | helper `t.after` |
| `tests/comparar-capturas.test.mjs:145` | `summa-gerador-*` | sim (finally) | helper `t.after` |
| `tests/verificar-provas.test.mjs:20` | `provas-bend-*` | **não** (8/execução) | helper `t.after` |
| `tests/verificar-provas.test.mjs:21` | `provas-generated-*` | **não** (8/execução) | helper `t.after` |
| `tests/verificar-provas.test.mjs:40` | `bend-fake-*` | **não** (4/execução) | helper `t.after` |
| `tests/casca-mesa-b11.test.mjs:25` | `mesa-b11-*` | **não** (2/execução) | helper `t.after` |
| `tests/verificar-fidelidade.test.mjs:20` | `fidelidade-alvo-*` | **não** (3/execução) | helper `t.after` |
| `tests/verificar-fidelidade.test.mjs:28` | `fidelidade-manifesto-*` | **não** (3/execução) | helper `t.after` |
| `tests/casca-estrutural.test.mjs:268` | `estrutural-teste-*` | sim (finally) | helper `t.after` |
| `tests/casca-b11-r8-media.test.mjs:25` | `summa-r8-media-*` (módulo) | só último teste | helper `after` |
| `tests/semente-estado-travado.test.mjs:24` | `estado-travado-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `tests/guarda-sementes.test.mjs:28` | `guarda-sementes-*` | sim (finally/comCenario) | helper + `apagarDiretorioTemporario` no finally |
| `tests/guarda-sementes.test.mjs:175` | `guarda-sementes-git-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `tests/casca-b11-exportchat.test.mjs:33` | `summa-exportchat-*` | sim (`after`) | helper `after` |
| `tests/casca-b11-exportchat.test.mjs:185` | `summa-exportchat-desk-*` | sim (`after`) | helper `after` |
| `tests/comparar-cor-efetiva.test.mjs:106` | `prova-oklab-*` | sim (finally) | helper `t.after` |
| `tests/casca-b11-exportwhere.test.mjs:21` | `summa-exportwhere-*` | sim (`after`) | helper `after` |
| `scripts/isolamento-captura.mjs:183` | `iso-<rótulo>-*` em `~/Library/Caches/summa-nativo` | **não** (só webview/serve; base ficava) | helper + apagada em `encerrarCapturaIsolada[Sincrono]` e no gancho de saída; `SUMMA_MANTER_ISO=1` mantém |
| `scripts/capturar-153-r3par.mjs:434` | `summa-r3par-destino-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `scripts/provar-tauri-r3par.mjs:379` | `summa-r3par-destino-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `scripts/prova-isolamento-webview.mjs:28` | `summa-iso-webview-*` | sim (`.finally`) | helper + `apagarDiretorioTemporario` no `.finally` |
| `scripts/publicar-atualizador.mjs:143` | `summa-publicar-atualizador-*` | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `scripts/modelo-gratis-ao-vivo.mjs:195` | `iso-modelo-gratis-*` sob a cópia | sim (finally) | helper + `apagarDiretorioTemporario` no finally |
| `scripts/capturar-153-opencode-popover-rolagem.mjs:122` | arquivo `opencode-zen-fetch-prova-<pid>.cjs` em tmpdir | **não** | helper (dir) + apagado no finally |
| `scripts/medir-preliminar.sh:13` | `TMP=$(mktemp -d)` e `ISO_BASE` (via node) | **não** | trap `EXIT INT TERM` apaga TMP e ISO_BASE; `SUMMA_MANTER_ISO=1` só na criação do path |
| `scripts/provar-dmg.sh:17` | `WORK=$(mktemp -d /tmp/summa-dmg-prova.*)` e `ISO_BASE` | sim (trap `encerrar`) | mantido; `SUMMA_MANTER_ISO=1` na criação do path |
| `scripts/capturar.sh` (ISO_BASE via node `criarBaseIsolada`) | `iso-capturar-sh-*` | **não** | trap `EXIT INT TERM` apaga ISO_BASE; `SUMMA_MANTER_ISO=1` na criação do path |
| `testes-janela/executar.mjs:18` | `iso-testes-janela-*` (via `criarBaseIsolada`) | **não** (Caches) | apagada pelo gancho de saída do isolamento |
| `updater-teste/executar.mjs:28` | `iso-updater-teste-*` (via `criarBaseIsolada`) | **não** (Caches) | apagada pelo gancho de saída do isolamento |
| `orq3/suite-mac.sh:12` (só leitura) | `suite-mac.*` | sim (trap EXIT linha 13) | não editado; OK |
| `orq5/par-checkbox-real.sh:6` (só leitura) | `par-checkbox.*` | sim (trap EXIT linha 7) | não editado; OK |

Não são diretório temporário de rascunho (por design, fora da migração): `scripts/provar-pdf-escala.mjs:34` (`--saida` padrão em `tmpdir()/summa-pdf-escala-saida` guarda artefatos da medição), `scripts/retrato-dados-reais.mjs:181,198` (defaults de CLI), `tests/worklog-parity.mjs:4` (só menciona arquivo de snapshot). `scripts/provar-fiel-xournal-e2e.mjs:13` tinha `mkdtempSync` importado sem uso (removido).

Além dos `mkdtemp`/`mktemp` diretos, há 123 chamadas a `criarBaseIsolada(...)` em `scripts/`, `testes-janela/` e `updater-teste/` (apêndice) que criam `iso-*` por `isolamento-captura.mjs:183`; todas as bases criadas pelo módulo (sem `baseInformada`) passam a ser apagadas no fim. Chamadas com `baseInformada` (`--base`/`SUMMA_D23_ISO_BASE`, ex.: `capturar-153-b11editor.mjs:44`, `capturar-153-cdp.mjs:80`, `provar-tauri-opencode-estrutural.mjs:52`) não são apagadas pelo módulo (a base é do roteiro).

## 2. O que mudou

- **Auxiliar único** `scripts/diretorio-temporario.mjs`: `criarDiretorioTemporario(prefixo, {raiz, t, aoFim, aoSair})` (mkdtemp + registra limpeza em `t.after`/`aoFim` + gancho de saída do processo) e `apagarDiretorioTemporario(caminho)` (idempotente, tira do registro). `aoSair:false` é usado só pelo isolamento, que apaga a base depois de encerrar serve/webview.
- **`isolamento-captura.mjs` / `encerrar-captura.mjs`**: a base `iso-*` criada pelo módulo ganha `apagarBaseNoFim` (não enumerável; `false` para base informada) e é apagada em `encerrarCapturaIsolada`/`encerrarCapturaIsoladaSincrono` (inclusive no gancho de `exit`), depois de encerrar serve, apagar armazenamento webview e verificar sobreviventes — ou seja, depois de o roteiro copiar o que precisa guardar. `SUMMA_MANTER_ISO=1` mantém a base para inspeção (documentado em `README.md` e nos comentários). O que a captura mede e as guardas de isolamento não mudaram.
- **Testes**: todos os `mkdtempSync` migrados para o auxiliar; removidos os 3 testes finais que só limpavam a fixture (`openimage`, `r8-media`, `r8-popular`), substituídos pela limpeza registrada (`after`/`t.after`). Novo `tests/diretorio-temporario.test.mjs`: comportamento do auxiliar (sucesso, falha, `t.after` no sucesso e na falha), base `iso-*` apagada no sucesso/falha e mantida com `SUMMA_MANTER_ISO=1`, fumaça em TMPDIR isolado rodando 4 testes que antes vazavam, e guarda que proíbe `mkdtemp` direto fora do auxiliar.
- **Scripts**: `r3par` (fiel/porte), `prova-isolamento-webview`, `publicar-atualizador`, `modelo-gratis-ao-vivo`, patch temporário do popover migrados para o auxiliar; `capturar.sh` e `medir-preliminar.sh` ganharam trap de limpeza (e `SUMMA_MANTER_ISO=1` na chamada `node -e` que só devolve o caminho da base); `provar-dmg.sh` idem na criação do path. `orq3/suite-mac.sh` e `orq5/par-checkbox-real.sh` não foram editados.

## 3. Contagem antes/depois (saídas reais)

### Antes (base `fb4a3175`, `npm test` em bash, $TMPDIR padrão)
```
ℹ tests 1068
ℹ suites 9
ℹ pass 1065
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
```
Novos em `$TMPDIR` nessa execução (31, todos nossos): `provas-bend-*` 8, `provas-generated-*` 8, `bend-fake-*` 4, `fidelidade-alvo-*` 3, `fidelidade-manifesto-*` 3, `sintaxe-cenario-*` 2, `mesa-b11-*` 2, `guardas-casa-real-*` 1.
Em `~/Library/Caches/summa-nativo`: 0 `iso-*` criados por `npm test` (apareceu `pesado.trava` de outro agente rodando `pesado.sh`).

### Vermelho (novo teste antes de migrar os 4 arquivos que vazavam)
```
✖ fumaça: testes que antes vazavam não deixam diretório novo em TMPDIR
  AssertionError [ERR_ASSERTION]: verificar-sintaxe.test.mjs deixou entradas em TMPDIR
✖ guarda: nenhum arquivo do projeto chama mkdtemp direto fora do auxiliar
  actual: [ 28 arquivos com mkdtempSync( ]
ℹ tests 4 / pass 2 / fail 2
```
(Os 2 testes verdes nesse momento são os do próprio auxiliar: apaga no sucesso e na falha, e `t.after` antes do teste seguinte.)

### Depois — verde do teste novo
```
✔ auxiliar cria o diretório e apaga no sucesso e na falha do processo
✔ auxiliar registra t.after e apaga antes do teste seguinte, no sucesso e na falha
✔ base iso-* criada pelo isolamento é apagada no sucesso e na falha; SUMMA_MANTER_ISO=1 mantém
✔ fumaça: testes que antes vazavam não deixam diretório novo em TMPDIR
✔ guarda: nenhum arquivo do projeto chama mkdtemp direto fora do auxiliar
ℹ tests 5 / pass 5 / fail 0
```

### Depois — `npm test` inteiro
1. Rodada com `TMPDIR` privado vazio (para não misturar com outros agentes na máquina compartilhada):
```
rc=0
ℹ tests 1070
ℹ suites 9
ℹ pass 1067
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
```
Entradas de teste deixadas no `TMPDIR` privado: **0** (ficou só `node-compile-cache/`, cache do próprio Node; a pasta privada foi apagada no fim). Novos em `~/Library/Caches/summa-nativo`: **0**.
2. Rodada com `$TMPDIR` padrão e snapshot antes/depois: rc=0, mesmos 1070/1067/0/3. Os 34 nomes novos nesse intervalo (`sintaxe-cenario-*`, `provas-*`, `bend-fake-*`, `fidelidade-*`, `mesa-b11-*`, `guardas-casa-real-*`, `summa-r8-media-*`) não são desta árvore: `ps` mostrou dois `npm test` concorrentes em outras worktrees (`tutor-compactacao` 07:28:29 e `guarda-sementes-ci` 07:28:58) rodando o código antigo; nova rodada após terminarem não trouxe nenhum prefixo de teste (só `TemporaryDirectory.*` do `suite-mac.sh`/swift de outro agente e `iso-testes-janela-*` do mesmo suite). Rodando os 8 testes antes vazadores em `$TMPDIR` padrão isoladamente: `novos:` vazio (0).

## 4. Gates

- `npm test`: rc=0, 1070 testes, 1067 pass, 3 skip, 0 fail (log `/tmp/limpeza-npm-test-final2.log`; rodada controlada `/tmp/limpeza-npm-test-ctrl2.log`).
- `npm run check`:
```
check: sintaxe ok em 408 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 55 declarações no módulo travado.
```
- `npm run verify:fidelidade`:
```
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```
- Gerador 2×: não rodado porque o shim/`casca-real` não mudou (verify:fidelidade 673 arquivos iguais; nenhum `casca.html` alterado).

## 5. Lacunas / o que ficou para a orquestradora

- `orq3/suite-mac.sh` e `orq5/par-checkbox-real.sh` não foram editados (pedido): ambos já limpam seu `mktemp -d` com `trap ... EXIT`; os `iso-*` que eles geravam via `test:janela`/`test:atualizador`/capturas agora são apagados pela mudança em `isolamento-captura.mjs`.
- Não rodei build, app, `test:janela`, `test:atualizador` nem capturas reais (regras da fatia); a limpeza de `iso-*` em roteiros reais foi provada por teste comportamental em processo filho (sucesso/falha/`SUMMA_MANTER_ISO=1`) e pelos testes Node, não por uma captura de tela real.
- `scripts/provar-dmg.sh` e `scripts/medir-preliminar.sh` ainda usam `mktemp -d` de shell com trap (não passam pelo auxiliar Node); ambos apagam no sucesso e na falha.
- `scripts/provar-pdf-escala.mjs` continua deixando por design a pasta padrão de saída em `tmpdir()` quando `--saida` não é passado (artefatos da medição), e `scripts/retrato-dados-reais.mjs` tem default de arquivo em `tmpdir()` para a CLI; não são diretórios de rascunho de teste.
- O `node-compile-cache/` que o Node cria em `TMPDIR` (quando `npm test` roda com `TMPDIR` novo) não é criado pelo projeto; não foi apagado nada de terceiros/outros agentes em `$TMPDIR` nem em `~/Library/Caches/summa-nativo`.

## Apêndice — chamadas a `criarBaseIsolada(` na base `fb4a3175` (scripts/, testes-janela/, updater-teste/)

Cada linha abaixo cria (quando sem `baseInformada`) uma base `iso-*` via `scripts/isolamento-captura.mjs:183`; todas as bases criadas pelo módulo agora são apagadas no fim (salvo `SUMMA_MANTER_ISO=1`).

```
scripts/capturar-153-atualizador-local.mjs:126:  const iso = criarBaseIsolada('capturar-153-atualizador-local');
scripts/capturar-153-b11-ambitus.mjs:63:const iso = criarBaseIsolada(`capturar-ambitus-153-${tema}`);
scripts/capturar-153-b11-blob.mjs:20:const iso = criarBaseIsolada('capturar-153-b11-blob');
scripts/capturar-153-b11.mjs:32:const iso = criarBaseIsolada('capturar-153-b11');
scripts/capturar-153-b11attach.mjs:293:  const iso = criarBaseIsolada('capturar-153-b11attach');
scripts/capturar-153-b11d23phone.mjs:365:  const iso = criarBaseIsolada('capturar-153-b11d23phone', baseInformada);
scripts/capturar-153-b11d2d3.mjs:31:const iso = criarBaseIsolada('capturar-153-b11d2d3');
scripts/capturar-153-b11editor.mjs:44:const iso = criarBaseIsolada('capturar-153-b11editor', APP_ROOT);
scripts/capturar-153-b11f10.mjs:38:const iso = criarBaseIsolada('capturar-153-b11f10');
scripts/capturar-153-b11f11.mjs:24:const iso = criarBaseIsolada('capturar-153-b11f11');
scripts/capturar-153-b11f12.mjs:29:const iso = criarBaseIsolada('capturar-153-b11f12');
scripts/capturar-153-b11f14.mjs:34:const iso = criarBaseIsolada('capturar-153-b11f14');
scripts/capturar-153-b11f15.mjs:27:const iso = criarBaseIsolada('capturar-153-b11f15');
scripts/capturar-153-b11f16.mjs:33:const iso = criarBaseIsolada('capturar-153-b11f16');
scripts/capturar-153-b11f19.mjs:30:const iso = criarBaseIsolada('capturar-153-b11f19');
scripts/capturar-153-b11f3.mjs:33:const iso = criarBaseIsolada('capturar-153-b11f3');
scripts/capturar-153-b11f5.mjs:33:const iso = criarBaseIsolada('capturar-153-b11f5');
scripts/capturar-153-b11f6.mjs:32:const iso = criarBaseIsolada('capturar-153-b11f6');
scripts/capturar-153-b11f7.mjs:48:const iso = criarBaseIsolada('capturar-153-b11f7');
scripts/capturar-153-b11f8.mjs:36:const iso = criarBaseIsolada('capturar-153-b11f8');
scripts/capturar-153-b11follow.mjs:34:const iso = criarBaseIsolada('capturar-153-b11follow');
scripts/capturar-153-b11pend.mjs:36:const iso = criarBaseIsolada('capturar-153-b11pend', BASE);
scripts/capturar-153-b11r2.mjs:27:const iso = criarBaseIsolada('capturar-153-b11r2');
scripts/capturar-153-b11r5.mjs:43:const iso = criarBaseIsolada('capturar-153-b11r5');
scripts/capturar-153-b11r5menu.mjs:43:const iso = criarBaseIsolada('capturar-153-b11r5menu');
scripts/capturar-153-b11sel.mjs:36:const iso = criarBaseIsolada('capturar-153-b11sel');
scripts/capturar-153-b3.mjs:28:const iso = criarBaseIsolada('capturar-153-b3');
scripts/capturar-153-b4.mjs:22:const iso = criarBaseIsolada('capturar-153-b4');
scripts/capturar-153-b5.mjs:24:const iso = criarBaseIsolada('capturar-153-b5');
scripts/capturar-153-b6.mjs:28:const iso = criarBaseIsolada('capturar-153-b6');
scripts/capturar-153-b7.mjs:29:const iso = criarBaseIsolada('capturar-153-b7');
scripts/capturar-153-b8.mjs:32:const iso = criarBaseIsolada('capturar-153-b8');
scripts/capturar-153-b9.mjs:34:const iso = criarBaseIsolada('capturar-153-b9');
scripts/capturar-153-caderno-anotacoes.mjs:41:const iso = criarBaseIsolada(`capturar-153-caderno-${tema}`);
scripts/capturar-153-cdp.mjs:80:  const iso = criarBaseIsolada('capturar-153-cdp', argumentos.base || null);
scripts/capturar-153-exportwhere.mjs:287:  const iso = criarBaseIsolada('capturar-153-exportwhere');
scripts/capturar-153-fatia-janela.mjs:34:const iso = criarBaseIsolada('capturar-153-fatia-janela');
scripts/capturar-153-fullscreen.mjs:28:const iso = criarBaseIsolada('capturar-153-b7');
scripts/capturar-153-g4.mjs:28:const iso = criarBaseIsolada('capturar-153-g4');
scripts/capturar-153-opencode-estrutural.mjs:44:const iso = criarBaseIsolada('opencode-estrutural-fiel', base);
scripts/capturar-153-opencode-popover-rolagem.mjs:50:const iso = criarBaseIsolada('opencode-rolagem-fiel', base);
scripts/capturar-153-openimage.mjs:371:  const iso = criarBaseIsolada('capturar-153-openimage');
scripts/capturar-153-phone-sonda-fonte.mjs:184:  const iso = criarBaseIsolada('capturar-153-phone-sonda-fonte');
scripts/capturar-153-phonepar.mjs:300:  const iso = criarBaseIsolada('capturar-153-phonepar');
scripts/capturar-153-r3par.mjs:432:  const iso = criarBaseIsolada('r3par');
scripts/capturar-153-tutormesa.mjs:34:const iso = criarBaseIsolada('capturar-153-tutormesa');
scripts/capturar-153-tutorreal.mjs:35:const iso = criarBaseIsolada('capturar-153-tutorreal');
scripts/capturar-153-virgem.mjs:29:const iso = criarBaseIsolada('capturar-153-virgem');
scripts/capturar-fiel-153-opencode-rotulos.mjs:38:const iso = criarBaseIsolada('fiel-153-rotulos');
scripts/capturar-par-estatisticas-relogio.mjs:193:  const iso = criarBaseIsolada('capturar-par-estatisticas-fiel');
scripts/capturar-par-estatisticas-relogio.mjs:373:  const iso = criarBaseIsolada('capturar-par-estatisticas-porte');
scripts/capturar-par-plano-checkbox.mjs:196:  const iso = criarBaseIsolada('capturar-par-plano-fiel');
scripts/capturar-par-plano-checkbox.mjs:302:  const iso = criarBaseIsolada('capturar-par-plano-porte');
scripts/capturar-tauri-webdriver.mjs:131:  const iso = criarBaseIsolada('capturar-tauri-webdriver');
scripts/modelo-gratis-ao-vivo.mjs:196:  const iso = criarBaseIsolada('modelo-gratis-ao-vivo', baseServe);
scripts/prova-barra-janela.mjs:23:const iso = criarBaseIsolada(`barra-${lado}-${tema}`);
scripts/prova-instalador-windows.mjs:145:  const iso = criarBaseIsolada(`instalador-win-${rotulo}`);
scripts/prova-isolamento-webview.mjs:27:const iso = criarBaseIsolada('prova-isolamento-webview');
scripts/prova-notify-linux.mjs:22:const iso = criarBaseIsolada(chave);
scripts/prova-notify-windows.mjs:19:const iso = criarBaseIsolada(`notify-${chave}`);
scripts/provar-ambitus-real-b11.mjs:88:const iso = criarBaseIsolada(`provar-ambitus-real-${tema}`);
scripts/provar-ambitus-real-b11.mjs:142:const isoAmbitus = criarBaseIsolada(`ambitus-real-${tema}`);
scripts/provar-atualizador-local.mjs:40:const iso = criarBaseIsolada('provar-atualizador-local');
scripts/provar-ax-mac.mjs:94:const iso = criarBaseIsolada(`acessmac-${lado}-${tema}`);
scripts/provar-custo-zero-opencode-rolagem.mjs:31:const iso = criarBaseIsolada('custo-zero-rolagem');
scripts/provar-fiel-opencode-catalogo.mjs:33:const iso = criarBaseIsolada('cat-fiel', base);
scripts/provar-fiel-opencode-real-copia.mjs:42:const iso = criarBaseIsolada('opencode-real-fiel', base);
scripts/provar-fiel-xournal-e2e.mjs:46:const iso = criarBaseIsolada('xournal-e2e-fiel', base);
scripts/provar-fix-livros-progresso.mjs:23:const iso = criarBaseIsolada('provar-fix-livros-progresso');
scripts/provar-foco-lateral-mac.mjs:75:const iso = criarBaseIsolada(`foco-lateral-${tema}`);
scripts/provar-mediabox-n37.mjs:72:  const iso = criarBaseIsolada('mediabox-n37-fiel');
scripts/provar-mediabox-n37.mjs:140:  const iso = criarBaseIsolada('mediabox-n37-porte');
scripts/provar-opencode-real-copia.mjs:41:const iso = criarBaseIsolada('opencode-real-porte', base);
scripts/provar-pdf-escala.mjs:85:  const iso = criarBaseIsolada('provar-pdf-escala');
scripts/provar-tauri-anotacao-remover.mjs:87:  const iso = criarBaseIsolada('provar-tauri-anotacao-remover');
scripts/provar-tauri-b11-ambitus-gui.mjs:128:const iso = criarBaseIsolada(`provar-ambitus-gui-${tema}`);
scripts/provar-tauri-b11.mjs:22:const iso = criarBaseIsolada('provar-tauri-b11');
scripts/provar-tauri-b11attach.mjs:245:  const iso = criarBaseIsolada('provar-tauri-b11attach');
scripts/provar-tauri-b11d23phone.mjs:331:  const iso = criarBaseIsolada('provar-tauri-b11d23phone', baseInformada);
scripts/provar-tauri-b11d2d3.mjs:31:const iso = criarBaseIsolada('provar-tauri-b11d2d3');
scripts/provar-tauri-b11editor.mjs:45:const iso = criarBaseIsolada('provar-tauri-b11editor', PROVA);
scripts/provar-tauri-b11f10.mjs:58:const iso = criarBaseIsolada('provar-tauri-b11f10');
scripts/provar-tauri-b11f11.mjs:42:const iso = criarBaseIsolada('provar-tauri-b11f11');
scripts/provar-tauri-b11f12.mjs:53:const iso = criarBaseIsolada('provar-tauri-b11f12');
scripts/provar-tauri-b11f14.mjs:68:const iso = criarBaseIsolada('provar-tauri-b11f14');
scripts/provar-tauri-b11f15.mjs:84:const iso = criarBaseIsolada('provar-tauri-b11f15');
scripts/provar-tauri-b11f16-lateral.mjs:39:const iso = criarBaseIsolada('provar-tauri-b11f16-lateral');
scripts/provar-tauri-b11f16.mjs:85:const iso = criarBaseIsolada('provar-tauri-b11f16');
scripts/provar-tauri-b11f19.mjs:27:const iso = criarBaseIsolada('provar-tauri-b11f19');
scripts/provar-tauri-b11f3.mjs:79:const iso = criarBaseIsolada('provar-tauri-b11f3');
scripts/provar-tauri-b11f4.mjs:96:const iso = criarBaseIsolada('provar-tauri-b11f4');
scripts/provar-tauri-b11f5.mjs:89:const iso = criarBaseIsolada('provar-tauri-b11f5');
scripts/provar-tauri-b11f6.mjs:25:const iso = criarBaseIsolada('provar-tauri-b11f6');
scripts/provar-tauri-b11f8.mjs:100:const iso = criarBaseIsolada('provar-tauri-b11f8');
scripts/provar-tauri-b11follow.mjs:35:const iso = criarBaseIsolada('provar-tauri-b11follow');
scripts/provar-tauri-b11pend.mjs:41:const iso = criarBaseIsolada('provar-tauri-b11pend', BASE);
scripts/provar-tauri-b11porte.mjs:53:const iso = criarBaseIsolada('provar-tauri-b11porte', BASE);
scripts/provar-tauri-b11r2.mjs:32:const iso = criarBaseIsolada('provar-tauri-b11r2');
scripts/provar-tauri-b11r5menu.mjs:52:const iso = criarBaseIsolada('provar-tauri-b11r5menu');
scripts/provar-tauri-b11sel.mjs:36:const iso = criarBaseIsolada('provar-tauri-b11sel');
scripts/provar-tauri-b6.mjs:19:const iso = criarBaseIsolada('provar-tauri-b6');
scripts/provar-tauri-b6b.mjs:13:const iso = criarBaseIsolada('provar-tauri-b6b');
scripts/provar-tauri-b7.mjs:26:const iso = criarBaseIsolada('provar-tauri-b7');
scripts/provar-tauri-b8.mjs:22:const iso = criarBaseIsolada('provar-tauri-b8');
scripts/provar-tauri-b9.mjs:27:const iso = criarBaseIsolada('provar-tauri-b9');
scripts/provar-tauri-caderno-anotacoes.mjs:42:const iso = criarBaseIsolada(`provar-tauri-caderno-${tema}`);
scripts/provar-tauri-exportwhere.mjs:280:  const iso = criarBaseIsolada('provar-tauri-exportwhere');
scripts/provar-tauri-fatia-janela.mjs:153:const iso = criarBaseIsolada('provar-tauri-fatia-janela');
scripts/provar-tauri-g4.mjs:25:const iso = criarBaseIsolada('provar-tauri-g4');
scripts/provar-tauri-nota-markdown.mjs:112:  const iso = criarBaseIsolada(`provar-tauri-nota-markdown-${args.tema}`);
scripts/provar-tauri-opencode-catalogo.mjs:34:const iso = criarBaseIsolada('cat-porte', base);
scripts/provar-tauri-opencode-estrutural.mjs:52:const iso = criarBaseIsolada('opencode-estrutural-porte', base);
scripts/provar-tauri-opencode-popover-rolagem.mjs:60:const iso = criarBaseIsolada('opencode-rolagem-porte', base);
scripts/provar-tauri-openimage.mjs:362:  const iso = criarBaseIsolada('provar-tauri-openimage');
scripts/provar-tauri-phone-sonda-fonte.mjs:189:  const iso = criarBaseIsolada('provar-tauri-phone-sonda-fonte');
scripts/provar-tauri-phonepar.mjs:336:  const iso = criarBaseIsolada('provar-tauri-phonepar');
scripts/provar-tauri-r3par.mjs:378:  const iso = criarBaseIsolada('r3par');
scripts/provar-tauri-tutormesa.mjs:71:const iso = criarBaseIsolada('provar-tauri-tutormesa');
scripts/provar-tauri-tutorreal.mjs:76:const iso = criarBaseIsolada('provar-tauri-tutorreal');
scripts/provar-tauri-xournal-e2e.mjs:43:const iso = criarBaseIsolada('xournal-e2e-porte', base);
scripts/provar-tutor-opencode-real.mjs:187:const iso = criarBaseIsolada('tutor-real', path.join(saida, 'isolado-' + Date.now()));
testes-janela/executar.mjs:18:const iso = criarBaseIsolada('testes-janela');
updater-teste/executar.mjs:28:const iso = criarBaseIsolada('updater-teste');
```
