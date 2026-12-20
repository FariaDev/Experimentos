# Itens fechados cedo — Linux

**Parcial — preparação do ensaio.** Esta rodada não altera o app, o critério nem as marcas de paridade. Windows fica em outra sessão.

Base: porte `6384810d` (`summa-nativo/fase-1`); fiel `v1.5.3` (`4ff6c306`), exportada por `git archive` sem alterar o repositório de origem. Escopo conforme a [auditoria da primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/auditoria-fechados/devin/relatorios/auditoria-fechados.md): diálogo nativo de PDF, soltar PDF, atividades/cards e histórico legado.

O `npm ci` do porte e da cópia fiel terminou; o Electron da tag foi instalado na cópia e a compilação Linux do porte foi iniciada. A execução usará perfis isolados por `scripts/isolamento-captura.mjs`, semente sintética e janelas do mesmo tamanho nos dois temas.

| Item | Claro | Escuro |
| --- | --- | --- |
| Diálogo nativo de PDF | A medir | A medir |
| Soltar PDF na janela | A medir | A medir |
| Atividades e cards | A medir | A medir |
| Histórico antigo | A medir | A medir |
