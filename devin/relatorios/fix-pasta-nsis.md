# Windows — abertura da pasta da matéria e primeira execução NSIS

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
`/S`; o último log era `desk.firstRunDefaults`. Repeti com o release
original instalado, em dois perfis virgens isolados. Ambos chegaram a
`desk.firstRunDefaults`, mostraram `UIA TELA Welcome to Summa.` e
registraram `SOBREVIVEU true`; o `EXIT 1` veio depois, quando a sonda
encerrou o processo. Não há causa confirmada nem correção de partida.
O botão de executar da página final do instalador não foi exercitado; seu
lançamento `RunAsUser` é diferente da abertura manual isolada.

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
  Nenhum desses módulos foi alterado nesta branch.
- CI do commit da correção: `checagem rápida (linux)` passou;
  as suítes completas de Linux e macOS não estavam concluídas.
  Não executei as suítes separadas de janela macOS ou de atualização assinada.
