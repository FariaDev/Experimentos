# Windows — abertura da pasta da matéria e primeira execução NSIS

## Rodada 4 — Parte A, tarefa 9 (parcial)

- Branch rebaseada sobre o topo de `origin/summa-nativo/fase-1`
  (`bb477babf9840b037f56a7297fe3ec84dd073d02`); código a validar:
  `3a84589badbd302ce8ff7fb5204cc0ea12e8c9cd`.
- Windows Server 2022 (build 20348), `npm test`: 2.253 testes,
  2.236 aprovados, 0 falhas, 17 ignorados. O teste do botão Folder
  requer o executável instalado e não rodou nessa passagem.
  Fidelidade: 673 arquivos; sintaxe: 732 arquivos; paridade: 3
  verificadores; tear: 200/200 com Bun 1.4.2;
  Bend: `ALL PROOFS CHECK`, 77 módulos e 75 artefatos.
- Pendentes nesta etapa: cliques em Finish nos dois pacotes release
  e consulta do Event Viewer, suíte Rust local e resultado da
  [matriz GitHub Actions no SHA rebaseado](https://github.com/FariaDev/Experimentos/commit/3a84589badbd302ce8ff7fb5204cc0ea12e8c9cd/checks).
  Os resultados abaixo são da rodada anterior, não retestes do rebase.

## Rodada 3

**Correção reproduzida para Folder; crash de partida não reproduzido.**
Base: `a695f02ab0aeca994316248433b5597f954b23c0`.
Windows Server 2022, build 20348. Nenhum critério de paridade foi alterado.

## Referência v1.5.3

- Instalei o `Summa-Setup-1.5.3.exe` oficial, em modo silencioso. Saída:
  `v1.5.3 installer exit: 0`.
- A primeira execução manual do binário instalado, com perfil vazio isolado,
  mostrou `TELA Welcome to Summa` e `SOBREVIVEU true`. O instalador
  interativo também prevê a abertura no fim da instalação
  (`desk/scripts/summa.nsi:36`); não acionei esse botão nesta etapa.
- Em outro perfil isolado, com o leitor vazio e a matéria sintética
  `Curso Sintetico Pasta`, o botão **Folder** abriu a pasta da matéria no
  Explorer e o processo permaneceu aberto. Saída: `CLICK PASTA true`,
  `SOBREVIVEU true`; a URL do Explorer terminava em
  `/runtime/Curso%20Sintetico%20Pasta`. O caminho de referência é
  `course-reveal-folder` → `shell.openPath(folder)`
  (`desk/pdf-host.cjs:28–34` na tag).
- Usei `isolamento-captura.mjs`. O executor avisou
  `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps para identificar o opencode serve pela base`
  ao limpar no Windows; não usei tutor nem material real.

## Folder: causa, teste e correção

- Na base, o botão chegou a `src-tauri/src/estudo.rs:814–816` e chamou
  `ShellExecuteW` dentro do processo da Summa
  (`src-tauri/src/abrir_so.rs:144` na base). O minidump capturado com ProcDump
  mostra a thread do IPC esperando em `shell32!ShellExecuteW`, com
  `casca_curso_pasta_abrir` na pilha. A thread do shell falhou ao consultar
  caminhos de pastas conhecidas para a telemetria do Explorer:

  ```text
  ExceptionCode: c0000005 (Access violation)
  IMAGE_NAME:  windows.storage.dll
  FAILURE_BUCKET_ID:  INVALID_POINTER_READ_c0000005_windows.storage.dll!kfapi::CFolderCache::GetPath
  ```

  Isso localiza a falha; o dump não explica por que o cache interno do
  Windows continha um ponteiro inválido.
- A regressão (`e37ede50`) usa o botão real por UI Automation e exige que
  o Explorer abra a pasta sintética exata (com espaço, vírgula e `&`) e o
  app permaneça aberto. Com o release original instalado:
  `Error: Summa: 0xc0000005. Clique: Folder`, `pass 0`, `fail 1`.
- A correção (`9bb89cd8`) desvia só a pasta da matéria no Windows
  (`src-tauri/src/estudo.rs:816–821`): lança o `explorer.exe` do diretório
  do Windows em outro processo (`src-tauri/src/abrir_so.rs:171`), sem
  executar o verbo de pasta dentro da Summa. Outros comandos e a
  implementação fora do Windows continuam iguais.
- Novo pacote NSIS: `Finished 1 bundle`, `NSIS exit: 0`. Mesmo teste com o
  executável instalado: `✔ Folder abre a pasta sintética no Explorer sem encerrar a Summa instalada`,
  `pass 1`, `fail 0`, `skipped 0`.

## Primeira abertura NSIS

O [relatório Windows anterior](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md)
registra `0xC0000005` antes de qualquer clique no release instalado com
`/S`; o último log era `desk.firstRunDefaults`. Em dois perfis virgens
isolados, a abertura manual do release original desta tarefa chegou a
`desk.firstRunDefaults` e a `Welcome to Summa.` sem crash.

Na segunda rodada desta investigação, testei também a **abertura pelo
instalador gráfico**, sem executar o binário instalado à mão:

1. Usei o pacote release original da tarefa (`a695f02a`) e um pacote
   release NSIS reconstruído do topo de `origin/summa-nativo/fase-1`
   (`bb477bab`), em worktree separado; build: `Finished 1 bundle`.
2. Para cada tentativa, `isolamento-captura.mjs` criou outro runtime
   vazio, outra pasta de WebView2 e outro destino de instalação. As
   variáveis de isolamento também foram definidas temporariamente no
   ambiente da conta de teste para o processo iniciado por `RunAsUser`;
   removi-as ao sair. Não usei matéria, tutor nem dados reais.
3. A sonda de UI Automation avançou pelas páginas do NSIS, conferiu
   `UIA CHECK Run Summa=On` e acionou `Finish` pelo controle Win32 que
   ela localizou (notificação de clique, pois o provedor não expunha
   `InvokePattern`). O script NSIS gerado nos dois builds liga essa
   opção a `RunMainBinary` → `nsis_tauri_utils::RunAsUser`.
   Duas tentativas de automação anteriores no pacote original chegaram à
   página final mas não acionaram o botão; não contam como aberturas.
4. Em **ambos** os pacotes, observei um novo PID com o caminho do
   executável recém-instalado, `UIA TELA Welcome to Summa.`,
   `PERFIL SINTETICO DESK LOG: True`, `SETUP EXIT: 0` e
   `APP SOBREVIVEU: True` ao fim dos 28 segundos de observação.
   O pacote original foi instalado sem o registro prévio da instalação
   de teste; o pacote atual passou pela tela de manutenção, mas foi
   instalado em novo destino e executado com perfil vazio.
5. O Event Viewer (`Application`, IDs 1000/1001, desde o início de
   cada tentativa) retornou `EVENTOS Application 1000/1001: 0` para a
   Summa e o instalador, nas duas aberturas realizadas. Sem crash
   reproduzido, não houve dump nem correção no NSIS.

## Suíte e limites

- Windows, `npm test`: `tests 2252`, `pass 2235`, `fail 0`, `skipped 17`.
  O teste que exige desktop e `SUMMA_TESTE_BIN` foi executado separadamente
  sobre o release instalado, conforme acima.
- `npm run check`: `check: sintaxe ok em 732 arquivos.`; `guarda-sementes: ok`.
- `npm run test:proof` com ferramenta pinada: `ALL PROOFS CHECK`;
  `77 módulos vendored, 75 artefatos conferidos`.
- Verificações anteriores ao fix, sem alterações nos seus insumos:
  `verify:fidelidade`: `673 arquivos conferem`;
  `test:parity`: `3 verificadores de paridade ok`;
  `test:tear`: `200/200 passed, 0 failed (2400 steps)`.
- `cargo test --locked`: `pasta_abrir_validar_recusas_nomeadas ... ok`.
  A suíte completa não ficou verde: o teste de órfãos
  `partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`
  marcou `FAILED` também isoladamente:
  `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
  O teste GeoGebra
  `ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` ficou bloqueado
  (`has been running for over 60 seconds`); a execução foi interrompida.
  Nenhum desses módulos foi alterado nesta branch. Repeti os dois
  testes Rust, por nome exato e sem a correção, em `bb477bab`:
  o teste de órfãos repetiu o mesmo pânico (`src/opencode_orfaos_integracao_testes.rs:154:13`,
  `0 passed; 1 failed`, 33,26 s), e o do GeoGebra repetiu
  `has been running for over 60 seconds` e foi interrompido aos 65 s.

## CI por sistema

O [commit que alterou o código, `9bb89cd8`](https://github.com/FariaDev/Experimentos/commit/9bb89cd83dcb6bfd5adface4f0fdde892852db2b/checks),
é o último que acionou o workflow. O conteúdo de `summa-nativo/tauri`
é o mesmo nos commits posteriores, que só alteram este relatório.
O filtro `push.paths` não inclui `devin/relatorios/**`; a consulta ao
HEAD anterior, `72e212c7`, retornou zero checks, e o workflow não existe
na branch padrão `main` para disparo manual. Na última consulta ao SHA
da correção, após a espera bloqueante expirar:

| Sistema | Checagem rápida | Suíte completa |
| --- | --- | --- |
| Windows | Passou | Sem resultado no CI; execução local acima |
| Linux | Passou; notificações e dois monitores também passaram | Sem resultado no CI |
| macOS | Pendente (job `156282405332`) | Sem resultado no CI |

Não executei as suítes separadas de janela macOS ou de atualização assinada.
