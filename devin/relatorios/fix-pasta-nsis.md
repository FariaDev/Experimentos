# Windows — abertura da pasta da matéria e primeira execução NSIS

**Parcial — preparação e referência verificadas.** Base da rodada 3:
`a695f02ab0aeca994316248433b5597f954b23c0`. Windows Server 2022, build 20348.
Não alterei o porte nem os critérios de paridade nesta etapa.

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

## Pendente

O [relatório Windows da primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md)
registra `0xC0000005` antes do primeiro clique no release NSIS. O
relato do seletor nativo de PDFs não é prova de crash em
`casca_curso_pasta_abrir`; são comandos diferentes. Ainda faltam a
reprodução do porte atual com evento ou dump, o diagnóstico, o teste de
regressão, a correção e os resultados da suíte.
