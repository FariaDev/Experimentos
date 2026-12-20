# Tarefa 4 — estabilidade da suíte Tauri no Windows

**Parcial:** base `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, Windows Server 2022 Standard x64 (build 20348.5622). Dependências instaladas com `npm ci`; Node 22.24.0 (a mesma versão principal do CI), npm 10.9.9 na medição, Bun 1.4.2 e Rust 1.100.1 MSVC.

As cinco primeiras execuções oficiais de `npm test` saíram com código 0: **2.204 testes, 2.188 passaram, 0 falharam, 16 pulados** em cada. Tempos de parede: 91,044 s; 100,024 s; 78,829 s; 78,128 s; 78,874 s. Os verificadores de fidelidade, sintaxe, paridade e provas Bend também passaram nas cinco; Tear concluiu **200/200** em cada uma das quatro primeiras.

As duas primeiras tentativas de `cargo test --locked --release --features tauri/custom-protocol` iniciaram 544 testes, mas não produziram o resumo final; precisaram ser interrompidas. Nas duas, `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` ainda estava em execução após 60 s. Ambas também sinalizaram `FAILED` no teste `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`; na segunda, o erro capturado foi: “a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)”. As demais tentativas estão em andamento com um limite externo de 100 s por tentativa.

Uma execução de preparação, fora da contagem, falhou em `provas: bend ausente pula com 0, como o proof.mjs fiel` (`ERR_ASSERTION`: `1 !== 0`, `REQUIRE_BEND=1 mas o bend não foi achado`). O ensaio exportava `REQUIRE_BEND=1` para todos os estágios; o workflow define a variável só para `test:proof`. A medição oficial restringiu-a a esse comando. Nenhum teste ou código foi alterado.
