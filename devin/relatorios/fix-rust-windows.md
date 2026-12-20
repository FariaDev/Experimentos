# Tarefa 2 — suíte Rust no Windows

**Parcial.** O teste sem conclusão na primeira rodada foi
`ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so`.
No Windows Server 2022 (build 20348), uma sonda isolou uma leitura bloqueante
de `con.b64` com console anexado. Ainda falta executar o teste Rust exato e
a suíte completa nesta máquina. Base: `6384810d4ce092569d96d52cf860602cc15726dd`.

## Evidência

- [Primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/flaky-windows/devin/relatorios/flaky-windows.md)
  (base `fd7790e5`): o teste ultrapassou 60 s em 10/10 execuções, sem
  conclusão antes da interrupção. O teste de órfãos do OpenCode registrou
  uma falha de asserção em separado; não foi o teste pendente aos 60 s.
- Na mesma revisão do código do GeoGebra, o
  [job Windows do GitHub Actions para `6384810d`](https://github.com/FariaDev/Experimentos/runs/156220465786)
  usou **Windows Server 2025** (`windows-2025-vs2026`): GeoGebra e órfãos
  passaram. Resultado do binário principal: `550 passed; 0 failed; 2 ignored`,
  em 10,30 s. O teste de paridade Node no mesmo job registrou
  `casca/ggb/con.b64` como arquivo literal, com quatro bytes, nas duas sondas
  (fixture 1.5.3 e fake do porte). Não é uma contraprova no Server 2022.
- Na sonda local com Python/Win32, em diretório sintético, `GetFullPathNameW`
  devolveu `\\.\con` para o caminho absoluto usual terminado em `con.b64`.
  O filho com console novo escreveu `QUJD` e bloqueou na leitura até o
  timeout de 8 s. Sem console anexado, escrita e leitura retornaram em
  0,08 s com erro 6. O controle `a..b64` escreveu e releu os quatro bytes
  nos dois modos. Isso refuta a hipótese de espera inerente ao arquivo
  temporário, às extensões em geral ou ao ADS `a:b` (ausente da sonda).

O teste chama as funções de produção diretamente: o laço em
`summa-nativo/tauri/src-tauri/src/ggb_cache_testes.rs:109–113` inclui
`con` e exige ida e volta. `ggb_cache.rs:74–95` monta o caminho comum
`<casca>/ggb/con.b64` e `ggb_cache.rs:100–104` usa
`std::fs::read_to_string`. Os comandos IPC do mesmo módulo usam essas
funções. A sonda mostra o mecanismo no SO, não ainda uma execução Rust ou
uma reprodução pela interface. Nenhum código, configuração da suíte ou
critério de paridade foi alterado.
