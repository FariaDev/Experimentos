# Windows — diálogo de abertura de PDF

**Estado: parcial.** Base `a695f02ab0aeca994316248433b5597f954b23c0` de
`origin/summa-nativo/fase-1`. Dados somente sintéticos.

## Referência 1.5.3 e evidência anterior

- A tag `FariaDev/summa:v1.5.3` resolve para `4ff6c306`. Em
  `desk/pdf-host.cjs:16–24`, Electron abre o diálogo nativo vinculado à
  janela, filtra arquivos PDF, devolve `null` no cancelamento e
  `{name, path}` para o arquivo escolhido. O leitor consome a resposta em
  `desk/src/pdf/pdf.mjs:335`.
- [Rodada 2, item 1](https://github.com/FariaDev/Experimentos/blob/devin/fechados-cedo-windows/devin/relatorios/fechados-cedo-windows.md#1-di%C3%A1logo-nativo-de-abrir-pdf):
  a 1.5.3 mostrou o diálogo Win32 `#32770` e abriu `sintetico.pdf` em
  ambos os temas; o porte encerrou com `0xC0000005` antes de exibir o
  diálogo, também sem isolamento do perfil.
- [Rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md)
  observou a mesma exceção no seletor **de pasta**, um caminho distinto;
  esse fluxo não está no escopo desta correção.
- `PARIDADE.md:961–964` distingue o seletor real da costura
  `SUMMA_NATIVO_CASCA_ESCOLHA`. A costura não serve para reproduzir este crash.

## Rastreio no porte

`summa-nativo/tauri/casca-real/shim-boot.mjs:5667–5673` invoca
`casca_abrir_pdf` (`src-tauri/src/lib.rs:1092–1102`), que aguarda
`janela::casca_escolher` (`src-tauri/src/janela.rs:1246–1258`).
Sem a costura, o ramo PDF usa `blocking_pick_file`
(`src-tauri/src/janela.rs:1217`). A origem da exceção ainda não está
confirmada: o uso de um seletor bloqueante, por si só, não prova a causa.

## Verificação

`npm.cmd install` no Windows: 45 pacotes adicionados; 0 vulnerabilidades.

- Referência executada também nesta VM: checkout da tag `v1.5.3` com
  Electron 45.6.1, matéria sintética e perfil separado. Clicar em `Open`
  abriu o seletor nativo do processo; selecionar `sintetico.pdf` mudou
  o título da janela para `Summa — Curso Sintético Notas — p. 1`.
- Suíte Node na base, Windows: `tests 2251`, `pass 2235`, `fail 0`,
  `skipped 16`. `npm.cmd run check`: sintaxe OK em 731 arquivos;
  guarda de sementes OK. `npm.cmd run test:parity`: 3 verificadores OK.
- O `tauri-plugin-dialog` 2.9.0 recomenda a API bloqueante em contextos
  assíncronos e despacha o seletor de arquivo por `run_on_main_thread`
  para `rfd::AsyncFileDialog`; no Windows, o rfd 0.18 executa o seletor
  COM em outro thread. Isso é evidência contra atribuir a exceção ao
  uso de `async` + `blocking_pick_file` sem uma pilha nativa.

## Tentativa de reprodução no Windows

No Windows Server 2022 com WebView2 `159.0.4402.72`, o binário debug
da base, sem alterações no porte, abriu o seletor nativo com o filtro
PDF nos temas claro e escuro. Em ambos, escolher o PDF sintético
carregou a página 1 de 3. No escuro, cancelei primeiro e voltei a
abrir o seletor, sem que o processo encerrasse. O log registrou
`[casca] abrir_pdf via=dialogo-nativo`, seguido de
`[casca-dialogo] tipo=pdf via=nativo caminho=<cancelado>` no
cancelamento e de `desk.readPDF` na seleção. No claro, fechar pela
janela depois da leitura terminou com `app exit: 0 null 0x0`.
Não houve evento de falha do binário (IDs 1000/1001 no log Application)
nem dump WER nesta tentativa.

A rodada 2 usou WebView2 `131.0.2903.86`; o `Cargo.lock` é o mesmo
entre a base daquela rodada e a desta. A diferença de runtime não
estabelece a causa: não foi possível repetir o teste com a versão
antiga nem obter a pilha nativa daquela falha. O teste local passa
pelo mesmo caminho bloqueante descrito acima. Sem reproduzir a
exceção, não foi feita uma troca especulativa do seletor nem foi
demonstrado um teste de regressão vermelho/verde. O próximo passo é
repetir a prova no ambiente da rodada 2 com um dump capturado no
momento da exceção.

## Suíte Rust na base

`cargo test --locked` no Windows compilou e iniciou os 552 testes,
mas não terminou. Saída relevante:

```text
test opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho ... FAILED
test ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so has been running for over 60 seconds
error: test failed, to rerun pass `--lib`
```

Interrompi a suíte quando o teste do cache GeoGebra ainda não havia
terminado. O teste de OpenCode, repetido isoladamente, falhou em
`src-tauri/src/opencode_orfaos_integracao_testes.rs:154` com
`a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
Ambos são resultados da base sem correção e estão fora do escopo desta
tarefa. `npm.cmd run test:proof` informou `bend não encontrado; provas ignoradas`;
as provas Bend não foram verificadas. Não houve alteração de código
compartilhado nem execução em macOS ou Linux.
