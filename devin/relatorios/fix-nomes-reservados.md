# Rodada 3 — cache do GeoGebra com nomes reservados no Windows

Branch `devin/fix-nomes-reservados`, iniciada em `a695f02a` (topo remoto de
`summa-nativo/fase-1` ao iniciar). Escopo: somente a tarefa 5. Nenhum item de
paridade foi marcado como fechado.

## Referência e reprodução

- Na tag `v1.5.3` de `FariaDev/summa`, `desk/src/boot-host.mts:76` cria o cache
  em `runtime/ggb`. `desk/ggb-cache.cjs:21–33` grava, lê e apaga o arquivo
  literal `<id>.b64` via `node:fs`, sem renomear o id. Executei o módulo da
  tag em diretório sintético no Windows Server 2022 (build 20348), com o
  Electron 45.6.1 em modo Node: `v1.5.3: 67/67 gravam, leem e apagam o nome
  literal <id>.b64 (Electron 45.6.1, Node v24.23.0)`. São 66 variantes
  reservadas e o controle `curso-a`.
- O porte forma `<id>.b64` em
  `summa-nativo/tauri/src-tauri/src/ggb_cache.rs:32–59` e, na base
  `a695f02a`, passa um caminho Win32 comum a `std::fs`
  (`ggb_cache.rs:77–95,100–137`). A extensão não evita o alias DOS:
  `con.b64` é interpretado como o dispositivo de console no Windows Server
  2022. Os comandos registrados em `src-tauri/src/lib.rs:2437–2439` são
  invocados por `casca-real/ggb-cache.mjs:85,97,110`; o boot e a troca de
  matéria chamam essa leitura para o id do curso
  (`casca-real/shim-boot.mjs:3437,5571`).
- Compilei as funções dos próprios comandos Rust, omitindo apenas os atributos
  Tauri e apontando `dir_casca()` para uma raiz sintética. Com o processo sem
  console, gravar e apagar `con` retornaram
  `The handle is invalid. (os error 6)`; ler retornou `Ok("")` e a
  pasta ficou vazia (`arquivos=[]`). Isso reproduz no código nativo do app a
  falha documentada na
  [rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/flaky-windows/devin/relatorios/flaky-windows.md)
  e explicada na
  [rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/fix-rust-windows/devin/relatorios/fix-rust-windows.md),
  que também observou o bloqueio de leitura com console anexado.

## Mudança e vermelho → verde

- `1b07a006`: regressão em `src-tauri/src/ggb_cache_testes.rs:178`.
  Testa cada um dos 22 nomes (`CON`, `PRN`, `AUX`, `NUL`, `COM1–9`,
  `LPT1–9`), mais o mesmo id em minúsculas com extensão extra e uma
  variante com espaço/ponto antes de `.b64` (66 casos). Confere o arquivo
  literal antes do I/O para não bloquear no dispositivo, depois exige
  leitura, sobrescrita e remoção do mesmo arquivo. Antes da correção,
  os 66 casos foram listados em `não abriram o arquivo literal`;
  `test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 5 filtered out`.
- `618bb836`: só no Windows, `src-tauri/src/ggb_cache.rs:77–125` resolve
  a pasta base de forma absoluta e usa o namespace literal do Win32
  (`\\?\` ou `\\?\UNC\`) antes de anexar os componentes já validados.
  Leitura, gravação e remoção compartilham o mesmo caminho. O id não é
  recodificado: o layout permanece `ggb/<id>.b64` para ids comuns e
  reservados. A normalização, os streams ADS já aceitos e o código
  executado em Linux/macOS não mudaram.
- `01ca53a3`: a fixture constrói seu prefixo sem chamar `canonicalize`
  diretamente, conforme a guarda de teste do repositório.
- Depois da correção, a sonda dos comandos nativos retornou
  `gravar=Ok(())`, `ler=Ok("QUJD")`, `arquivos=["con.b64"]` e
  `apagar=Ok(())`. A regressão e os cinco testes existentes do módulo
  (incluindo os ids comuns, caminho inválido e ADS) passaram na compilação
  isolada com Rust 1.100.1:
  `test result: ok. 6 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out`.
- No executável Tauri release, iniciado com `isolamento-captura.mjs`, chamei as
  três operações IPC pelo WebView2. `con`, `COM9.ext`, `LPT1 .` e `curso-a`
  gravaram, leram e apagaram os arquivos literais correspondentes.

## Suítes

| Verificação | Saída no Windows Server 2022 |
| --- | --- |
| `npm test` | `ℹ tests 2251`, `ℹ pass 2235`, `ℹ fail 0`, `ℹ skipped 16` |
| `npm run verify:fidelidade` | `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run check` | `check: sintaxe ok em 731 arquivos.`; guarda-sementes OK (57 entradas, 205 declarações). |
| `npm run test:parity` | `test:parity: 3 verificadores de paridade ok.` |
| `npm run test:proof` (Bend pinado, Bun 1.4.2) | `ALL PROOFS CHECK`; 77 módulos vendorizados e 75 artefatos conferidos. |
| `npm run test:tear` | `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)` |
| `npm run build` | `built in 9.38s` (exit 0); `gerar-shim-casca: shim inalterado`. |
| `cargo test --locked --release --features tauri/custom-protocol` (MSVC) | `test result: FAILED. 552 passed; 1 failed; 2 ignored; 0 measured; 0 filtered out; finished in 35.30s`. Os seis testes GeoGebra passaram, inclusive o teste existente que travava. |
| `cargo build --locked --release --features tauri/custom-protocol` (MSVC) | ``Finished `release` profile [optimized] target(s) in 2.40s`` (exit 0). |
| `E2E_MIGRACAO_EXIGIR=1 node --test tests/migracao-pasta-e2e.test.mjs` | `ℹ tests 1`, `ℹ pass 1`, `ℹ fail 0`. |

A única falha Rust foi
`opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`,
em `src/opencode_orfaos_integracao_testes.rs:154:13`:
`a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
O mesmo teste com a mesma mensagem já falhou nas duas rodadas anteriores; a
função do teste e o código de órfãos não foram alterados nesta correção.

## Limites

- A reprodução anterior à correção usou os comandos nativos; após a correção,
  há prova IPC no executável, mas não uma comparação visual dos dois apps
  nem um desenho feito manualmente.
- `test:janela` e `test:atualizador` descritos em `DEVIN.md` são
  harnesses macOS (Swift/AppKit e bundles assinados de teste `.app`);
  não rodei esses harnesses no Windows.
- A limpeza dos perfis sintéticos emitiu `AVISO_SERVE_NAO_VERIFICAVEL: sem
  lsof/ps para identificar o opencode serve pela base`; o harness não
  verificou a sobrevivência de processos do tutor nessa máquina Windows.
- CI do commit de código `01ca53a3`: `8 passed, 0 failed, 1 pending`.
  Checagens rápidas passaram nos três sistemas e a suíte completa passou no
  [Windows](https://github.com/FariaDev/Experimentos/runs/156279409810) e no
  [Linux](https://github.com/FariaDev/Experimentos/runs/156279409878).
  A suíte completa no [macOS](https://github.com/FariaDev/Experimentos/runs/156279409845)
  ainda estava em andamento ao encerrar a janela de espera.
