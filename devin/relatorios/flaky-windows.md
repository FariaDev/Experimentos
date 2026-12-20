# Tarefa 4 — estabilidade da suíte Tauri no Windows

**Parcial:** base `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, Windows Server 2022 Standard x64 (build 20348.5622). Dependências instaladas com `npm ci`; Node 22.24.0 (a mesma versão principal do CI), npm 10.9.9 na medição, Bun 1.4.2 e Rust 1.100.1 MSVC.

As duas primeiras execuções oficiais de `npm test` saíram com código 0: **2.204 testes, 2.188 passaram, 0 falharam, 16 pulados** em cada. Tempos de parede: 91,044 s e 100,024 s. Os verificadores de fidelidade, sintaxe e paridade também passaram nas duas primeiras rodadas. Na primeira, as provas Bend passaram (`ALL PROOFS CHECK`) e o Tear concluiu **200/200** corridas. A primeira rodada Rust está compilando em perfil release.

Uma execução de preparação, fora da contagem, falhou em `provas: bend ausente pula com 0, como o proof.mjs fiel` (`ERR_ASSERTION`: `1 !== 0`, `REQUIRE_BEND=1 mas o bend não foi achado`). O ensaio exportava `REQUIRE_BEND=1` para todos os estágios; o workflow define a variável só para `test:proof`. A medição oficial restringiu-a a esse comando. Nenhum teste ou código foi alterado.
