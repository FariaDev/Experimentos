# Windows — abertura da pasta da matéria e primeira execução NSIS

## Rodada 4 — Parte A, tarefa 9

- Branch rebaseada sobre o topo de `origin/summa-nativo/fase-1`
  (`bb477babf9840b037f56a7297fe3ec84dd073d02`); código a validar:
  `3a84589badbd302ce8ff7fb5204cc0ea12e8c9cd`.
- Windows Server 2022 (build 20348), `npm test`: 2.253 testes,
  2.236 aprovados, 0 falhas, 17 ignorados. O teste do botão Folder
  requer o executável instalado e não rodou nessa passagem.
  Fidelidade: 673 arquivos; sintaxe: 732 arquivos; paridade: 3
  verificadores; tear: 200/200 com Bun 1.4.2;
  Bend: `ALL PROOFS CHECK`, 77 módulos e 75 artefatos.
- **Crash de partida não reproduzido (0/2).** No Server 2022
  (20348.5622, WebView2 159.0.4402.72), compilei dois releases x64
  com `npm run tauri -- build --bundles nsis` no ambiente MSVC:
  base (10,85 MiB) e branch (10,86 MiB). Usei destinos de instalação
  separados e um perfil vazio novo para cada execução, com
  `isolamento-captura.mjs`, runtime e WebView2 isolados, sem dados
  reais. A base foi instalação nova; a branch passou por
  **Add/Reinstall components**, em outro destino. Cliquei com o
  mouse em **Finish** com **Run Summa** marcado, sem executar o
  binário manualmente. Em ambos, `SETUP EXIT: 0`, novo PID do
  executável instalado, `Welcome to Summa.` e `Responding: True`
  após cerca de 41 s. Os dois escreveram `desk.log` no runtime isolado.
  O código NSIS gerado liga o checkbox a `RunMainBinary` →
  `nsis_tauri_utils::RunAsUser`; a correção de Folder não altera
  esse caminho de partida.

| Pacote | Final do NSIS | Primeiro lançamento | Event Viewer (UTC, 20/12) |
| --- | --- | --- | --- |
| Base `bb477bab` | [Run Summa marcado](https://app.devin.ai/attachments/3307ff1d-8e09-4c06-b0de-e9e135e27f7a/ss_071d3cee.png) | [Welcome to Summa](https://app.devin.ai/attachments/30fa4f46-6e68-4ed2-a1d8-0076b3cf2c4b/ss_4972866b.png), PID 9412 | 17:07:51–17:09:03, `APPLICATION EVENTS: 0` |
| Branch `3a84589b` | [Run Summa marcado](https://app.devin.ai/attachments/4188b4fc-b1d9-4c77-a24a-a951b4004a52/ss_4a8e331f.png) | [Welcome to Summa](https://app.devin.ai/attachments/ed4a8f91-ce05-46cd-84d4-19ea11ca5c7a/ss_b29f6dc7.png), PID 8276 | 17:09:32–17:10:48, `APPLICATION EVENTS: 0` |

Consultei `Get-WinEvent` no log **Application** desde o início
de cada tentativa, filtrando **Application Error**, **Windows Error
Reporting**, **.NET Runtime** e registros de **WebView2** referentes
à Summa, ao instalador ou a `msedgewebview2`. Não houve entradas
correspondentes nem dump de partida. Isso não descarta um crash
intermitente nem atribui a falha histórica ao instalador.

- A regressão `node --test tests/curso-pasta-windows.test.mjs`,
  com `SUMMA_TESTE_BIN` apontado para o release da branch instalado,
  passou: `pass 1`, `fail 0`, `skipped 0`. O aviso de limpeza
  `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps` é do harness no Windows;
  nenhum teste gráfico iniciou o Tutor.
- Rust local (`cargo test --locked --release --features
  tauri/custom-protocol`): `running 554 tests`. Falhou
  `partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`;
  `ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` ficou
  em `has been running for over 60 seconds`; interrompi o processo
  de teste sem resumo final. Repeti os dois testes isoladamente,
  por nome exato, no código sem a correção de Folder em
  `origin/summa-nativo/fase-1` (`bb477bab`), na mesma VM:
  - Órfãos: `0 passed; 1 failed` em 33,28 s. Pânico em
    `opencode_orfaos_integracao_testes.rs:154:13`:
    `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
  - GeoGebra: `has been running for over 60 seconds`; encerrei
    por timeout após 70 s (`ETIMEDOUT`).
  Os dois problemas locais são reproduzíveis sem o patch. Na branch,
  repeti o mesmo comando Rust acrescentando somente estes dois filtros:

  ```text
  cargo test --locked --release --features tauri/custom-protocol -- --skip partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho --skip ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so
  test result: ok. 550 passed; 0 failed; 2 ignored; 0 measured; 2 filtered out; finished in 5.48s
  ```

- [GitHub Actions, run 50653162290](https://github.com/FariaDev/Experimentos/actions/runs/50653162290):
  `9 passed, 0 failed, 0 pending, 0 skipped`. A matriz completa
  rodou no SHA de código rebaseado `3a84589b`; os commits
  posteriores só alteram este relatório e não acionam o workflow
  pelo filtro `push.paths`.

| Job completo | Node | Rust (release, sem filtros adicionais) |
| --- | --- | --- |
| [Linux](https://github.com/FariaDev/Experimentos/actions/runs/50653162290/job/156303584021) | 2.247 aprovados, 0 falhas | 579 aprovados, 0 falhas, 2 ignorados |
| [macOS](https://github.com/FariaDev/Experimentos/actions/runs/50653162290/job/156303584130) | 2.249 aprovados, 0 falhas | 580 aprovados, 0 falhas, 1 ignorado |
| [Windows](https://github.com/FariaDev/Experimentos/actions/runs/50653162290/job/156303584040) | 2.236 aprovados, 0 falhas | 552 aprovados, 0 falhas, 2 ignorados |

No CI Windows, os testes de órfãos e GeoGebra passaram sem exclusões.
Os harnesses dedicados `test:janela` e `test:atualizador` para
bundle macOS não foram executados nesta VM.

**Veredito: pronta.** As suítes completas passaram no CI dos três
sistemas, o teste de Folder passou no Windows com o binário instalado
e o crash pelo Finish não foi reproduzido em nenhum dos dois
instaladores. A suíte Rust local sem filtros continua sem resultado
verde nesta VM pelos dois problemas reproduzidos na base; não houve
mudança no código do NSIS nem se declarou corrigido o crash.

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
