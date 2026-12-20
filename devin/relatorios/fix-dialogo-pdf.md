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

Reprodução local do porte, log de exceção, teste vermelho/verde e suíte
do binário Rust pendentes.
