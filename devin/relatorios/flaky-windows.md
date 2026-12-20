# Tarefa 4 — estabilidade da suíte Tauri no Windows

O JavaScript passou nas 10 rodadas. A suíte Rust iniciou os testes nas 10 tentativas, mas não terminou em nenhuma: um teste falhou e outro ficou em execução até a interrupção, sempre os mesmos. Não houve falha intermitente observada; isso não certifica a suíte inteira.

## O que fiz

- Base: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, topo de `summa-nativo/fase-1` na clonagem. Branch do relatório: `devin/flaky-windows`.
- Windows Server 2022 Standard x64 (10.0.20348.5622); Node 22.24.0 (mesma versão principal do CI), npm 10.9.9 na medição, Bun 1.4.2, Rust/Cargo 1.100.1 x86_64 MSVC, Visual Studio Build Tools 17.14.47, WebView2 159.0.4402.72.
- Dependências instaladas com `npm ci` (npm 11.19.1 do ambiente). Em `summa-nativo/tauri`, repeti sequencialmente `npm test`, `npm run verify:fidelidade`, `npm run check`, `npm run test:parity`, `npm run test:proof` e `npm run test:tear` (no PowerShell, `npm.cmd`). Para a prova, usei `REQUIRE_BEND=1` somente nesse estágio, Bun e o Bend pinado no CI (`9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad`, com o patch Windows do repo).
- Em `src-tauri`, repeti `cargo test --locked --release --features tauri/custom-protocol`, com diretório de usuário sintético isolado, após `npm run build`. A primeira execução incluiu a compilação a frio e foi interrompida manualmente após cerca de 8 min de parede (mais de 5 min desde o início dos testes). Nas tentativas 2–10, capturei o erro em tempo real com `RUST_TEST_NOCAPTURE=1` e apliquei limite externo de 100 s por tentativa, encerrando a árvore de processos. Não houve código de saída normal nessas dez tentativas.
- Com o binário gerado separadamente por `cargo build --locked --release --features tauri/custom-protocol`, repeti 10 vezes: `node --test tests/migracao-pasta-e2e.test.mjs` com `E2E_MIGRACAO_EXIGIR=1` e `node scripts/provar-pdf-escala.mjs --binario src-tauri/target/release/summa-nativo-tauri.exe --saida <SAÍDA> --ref scripts/pdf-escala-referencia.json --png` (saída isolada por rodada).

## Resultados por rodada

Tempos de parede em segundos; as séries são consecutivas por suíte, não necessariamente simultâneas entre si.

| Rodada | Node (s) | Exit Node | Total | Passaram | Falharam | Pulados | Rust (s) | Resultado Rust |
|---:|---:|---:|---:|---:|---:|---:|---:|:---|
| 1 | 91,044 | 0 | 2204 | 2188 | 0 | 16 | ~480 | Interrompida |
| 2 | 100,024 | 0 | 2204 | 2188 | 0 | 16 | 100,145 | Timeout |
| 3 | 78,829 | 0 | 2204 | 2188 | 0 | 16 | 100,054 | Timeout |
| 4 | 78,128 | 0 | 2204 | 2188 | 0 | 16 | 100,083 | Timeout |
| 5 | 78,874 | 0 | 2204 | 2188 | 0 | 16 | 100,053 | Timeout |
| 6 | 78,752 | 0 | 2204 | 2188 | 0 | 16 | 100,076 | Timeout |
| 7 | 78,297 | 0 | 2204 | 2188 | 0 | 16 | 100,080 | Timeout |
| 8 | 79,084 | 0 | 2204 | 2188 | 0 | 16 | 100,078 | Timeout |
| 9 | 78,273 | 0 | 2204 | 2188 | 0 | 16 | 100,074 | Timeout |
| 10 | 78,155 | 0 | 2204 | 2188 | 0 | 16 | 100,066 | Timeout |

Em todas as rodadas Node, a saída também mostrou `# cancelled 0` e `# todo 0`. O Rust anunciou `running 544 tests` em cada tentativa; houve uma falha explícita e um teste sem conclusão em cada uma. Sem o resumo final do processo principal, não reporto totais agregados de aprovados/pulados do Rust como se a suíte tivesse terminado.

| Verificador | Resultado nas dez rodadas |
|:---|:---|
| Fidelidade | 10/10, exit 0: 673 arquivos conferem; nenhum byte divergiu. |
| Sintaxe e guarda-sementes | 10/10, exit 0: sintaxe ok em 726 arquivos; guarda-sementes ok. |
| Paridade | 10/10, exit 0: 3 verificadores ok. |
| Bend | 10/10, exit 0: `ALL PROOFS CHECK`; 77 módulos e 75 artefatos conferidos. |
| Tear | 10/10, exit 0: `lateral-entrega`, 200/200 corridas em cada rodada, 2.000/2.000 no total. |
| Migração E2E | 10/10, exit 0: 1 teste por rodada, sem falhas nem pulados. |
| Escala do PDF | 10/10, exit 0: dentro da referência; sem PNG por falta de `pdftoppm`. |

## Falhas e travamentos

| Teste | Ocorrências | Erro observado |
|:---|:---|:---|
| `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho` | **10/10 falharam** | `src/opencode_orfaos_integracao_testes.rs:154:13`: “a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)”. Mensagem capturada nas tentativas 2–10; a primeira registrou `FAILED` antes do travamento, sem descarregar o detalhe. |
| `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` | **10/10 sem conclusão** | `has been running for over 60 seconds`; não emitiu resultado antes do encerramento em nenhuma tentativa. Não foi uma asserção reprovada. |

Uma execução de preparação, fora da contagem, falhou em `provas: bend ausente pula com 0, como o proof.mjs fiel` (`ERR_ASSERTION: 1 !== 0`, “REQUIRE_BEND=1 mas o bend não foi achado”). A variável havia sido exportada para todos os estágios no ensaio. Na série oficial, ela ficou restrita a `test:proof`, como no CI; o teste passou 10/10.

## O que ficou aberto

- A suíte Rust não concluiu nesta máquina. As mensagens acima localizam as ocorrências; não estabelecem a causa do travamento do GeoGebra nem se a falha de CIM ocorre em todo Windows.
- Os 16 pulados do Node por rodada foram 14 condicionados a SO/permissões/shell, 1 comparação da impressão que requer uma cópia externa do código da 1.5.3, e 1 teste de migração reservado ao passo pós-build (executado acima à parte).
- `npm run test:janela` e `npm run test:atualizador` não foram rodados: os harnesses documentados usam respectivamente ferramentas gráficas Swift/AppKit e pacotes macOS `.app`/artefatos `darwin-aarch64`. O PDF foi medido sem imagens; o harness também avisou que não pôde conferir a sobrevivência de processos OpenCode por falta das ferramentas esperadas.
- Nenhuma captura visual nesta tarefa. Logs brutos, PDFs e JSON de medição ficaram locais em `.git/measurement/official/`, fora dos commits. Nenhum código, configuração do projeto ou critério de paridade foi alterado.
