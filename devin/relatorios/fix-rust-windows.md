# Tarefa 2 — suíte Rust no Windows

**Diagnóstico entregue; sem alteração de código.** O teste sem conclusão foi
`ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so`.
No Windows Server 2022 (build 20348), o teste trata `con.b64` como arquivo
comum, mas o caminho Win32 aponta para o dispositivo de console `CON`.
Com console anexado, a escrita termina, mas a leitura do console espera
entrada/EOF em vez de reler o valor. Base: `6384810d4ce092569d96d52cf860602cc15726dd`.

## Evidência

- [Primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/flaky-windows/devin/relatorios/flaky-windows.md)
  (base `fd7790e5`): o teste ultrapassou 60 s em 10/10 execuções, sem
  conclusão antes da interrupção. O teste de órfãos do OpenCode registrou
  uma falha de asserção em separado; não foi o teste pendente aos 60 s.
- No checkout atual, com Rust 1.100.1 MSVC e dados sintéticos, compilei com
  `cargo test --locked --release --features tauri/custom-protocol --no-run`.
  No binário de testes do crate, executei um teste por vez com `--exact`:
  com console, `running 1 test` e timeout em 12,12 s; sem console, exit
  101 em 0,03 s, com `The handle is invalid. (os error 6)` ao gravar
  `con`. O teste vizinho sem esse id passou: `1 passed; 0 failed`
  (0,14 s de parede).
- Com console e sem filtros, a execução de
  `cargo test --locked --release --features tauri/custom-protocol -- --nocapture`
  anunciou `running 552 tests` e, após um minuto, emitiu
  `test ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so has been running for over 60 seconds`.
  Encerrei a árvore do comando por timeout em 85,06 s, sem resumo final.
  O teste de órfãos voltou a emitir `FAILED` **antes** desse aviso;
  o `panic!` em `opencode_orfaos_integracao_testes.rs:154` diz
  “a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu
  em 2 s sob carga)”. Não investiguei essa falha separada.
- Na mesma revisão do código do GeoGebra, o
  [job Windows do GitHub Actions para `6384810d`](https://github.com/FariaDev/Experimentos/runs/156220465786)
  usou **Windows Server 2025** (`windows-2025-vs2026`): GeoGebra e órfãos
  passaram. Resultado do binário principal: `550 passed; 0 failed; 2 ignored`,
  em 10,30 s. O teste de paridade Node no mesmo job registrou
  `casca/ggb/con.b64` como arquivo literal, com quatro bytes, nas duas sondas
  (fixture 1.5.3 e fake do porte). Não é uma contraprova no Server 2022.
- Na sonda local com Python/Win32, em diretório sintético, `GetFullPathNameW`
  devolveu `\\.\con` para o caminho absoluto usual terminado em `con.b64`.
  O filho com console novo escreveu `QUJD`; `GetFileType` identificou a
  leitura como dispositivo de caractere (`2`), e ela bloqueou até o
  timeout de 8,06 s. Sem console, as duas operações deram erro 6 (0,06 s).
  Com o prefixo literal `\\?\`, o mesmo nome foi um arquivo em disco
  (`GetFileType = 1`) e releu os quatro bytes. O controle `a..b64`
  também releu o valor nos dois modos. O ADS `a:b` não é atingido.
- Em Rust 1.100.1 MSVC, compilei separadamente o módulo de cache e seu
  arquivo de testes com `rustc --test --edition 2021 -O`, retirando
  apenas os atributos Tauri na cópia e adicionando marcadores antes de
  gravar, ler e apagar. Com `--exact` e limite de 12 s, o último
  marcador com console foi `"con": ler` (timeout em 12,12 s). Sem
  console, o mesmo teste falhou em `"con": gravar` com `The handle is
  invalid. (os error 6)`, exit 101 em 0,03 s. O teste vizinho
  `aceita_ids_reais_da_153_com_acento_espaco_e_pontos`, sem `con`, passou
  com console em 0,11 s. Essa sonda não precisou de testes concorrentes,
  subprocesso OpenCode ou dependências do Tauri para reproduzir.
- Localmente, `node --test tests/casca-ggb-cache-windows.test.mjs` teve
  3 aprovados e 0 falhas. No mesmo Server 2022, tanto a fixture da 1.5.3
  quanto o fake do porte gravaram `casca/ggb/con.b64` como arquivo de
  quatro bytes. O teste Node não exercita o Rust; no Node usado (24.22.2)
  as operações de arquivo passam por `ToNamespacedPath`. O teste do
  binário Electron 1.5.3 não faz parte desta tarefa.

## Código e alcance no app

O teste chama as funções de produção diretamente: o laço em
`summa-nativo/tauri/src-tauri/src/ggb_cache_testes.rs:109–113` inclui
`con` e exige ida e volta. `ggb_cache.rs:74–95` monta o caminho comum
`<casca>/ggb/con.b64` e `ggb_cache.rs:100–104` usa
`std::fs::read_to_string`. Os comandos IPC
`casca_ggb_cache_{ler,gravar,apagar}` (`ggb_cache.rs:139–155`) usam essas
mesmas funções, sem trocar o tipo do caminho.

Um cenário sintético do app é uma matéria com `courses[].id: "con"` no
`config.json` da casca isolada, com `path` apontando para uma pasta que
existe e tem nome normal (por exemplo, `CursoA`). Não é necessário criar
uma pasta chamada `con`: `normalizarMateriaConfig` preserva o id explícito
e `cursosVisiveisConfig` o mantém após a mescla (verificado com os
módulos JS reais). Ao selecionar a matéria ou iniciar nela,
`shim-boot.mjs:3437,5571` chama `ggbCache.read(id)`, que invoca o Rust
(`casca-real/ggb-cache.mjs:107–114`). Para a tentativa de gravação, salve
um snapshot GeoGebra na matéria; a persistência percorre o mesmo cache.
O executável release usa o subsistema Windows sem console adicional
(`src-tauri/src/main.rs:2`). Numa sonda destacada sem console, chamando
os próprios wrappers Rust (sem o macro Tauri, com diretório sintético), a
leitura foi `Ok("")`, a escrita deu erro 6 e a pasta `ggb` ficou vazia
(0,37 s). Não executei o roteiro na interface; essa sonda verifica o
efeito nativo, não a apresentação ao usuário.

Isso não é só um erro no teste: retirar `con` ou forçar um caminho literal
apenas na fixture esconderia o comportamento da implementação. Não
alterei o código do app, os testes, a configuração ou os critérios de
paridade.

## Como repetir o travamento

1. No Windows Server 2022, gere o frontend com `npm ci` e `npm run build`
   em `summa-nativo/tauri`. Compile em `src-tauri` com o comando
   `cargo test --locked --release --features tauri/custom-protocol --no-run`.
2. Use o executável indicado na linha `Executable unittests src\lib.rs`.
   Aponte `TEMP` e `TMP` para uma pasta sintética local de caminho
   absoluto usual (sem prefixo `\\?\`). Em PowerShell, rode somente o teste
   em um novo console e aplique o timeout externamente:

   ```powershell
   $teste = 'ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so'
   $p = Start-Process -FilePath '<executável de testes>' -ArgumentList '--exact', $teste, '--nocapture' -PassThru
   if (-not $p.WaitForExit(12000)) { taskkill.exe /PID $p.Id /T /F }
   ```

3. Não alimente o console. O teste não emite resultado até o timeout.
   Como controle, execute `ggb_cache::testes_ggb_cache::aceita_ids_reais_da_153_com_acento_espaco_e_pontos`
   nas mesmas condições: o teste deve concluir sem usar `CON`.
