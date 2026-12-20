# Task 3 — Funções no Linux

**Estado: roteiro Linux executado nos dois apps (passos 1–11), com diferenças abertas.** Este relatório mede a paridade; não encerra itens de `PARIDADE.md`.

## Ambiente e verificações

- Ubuntu 22.04; porte no topo de `summa-nativo/fase-1` em `fd7790e5`; referência da tag `v1.5.3`, commit `4ff6c306`.
- Porte: `npm ci` e `npx tauri build --debug --no-bundle` concluídos com Node 22.24.0 e Rust 1.100.0. Binário executável em `summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri` (390.090.376 bytes; nenhuma biblioteca faltante no `ldd`). O build emitiu 51 avisos de Rust, sem erro.
- Referência: `git archive v1.5.3` da cópia local de `FariaDev/summa` para um diretório isolado, acessível nesta máquina por `/tmp/summa-153/desk`. `npm ci` instalou o binário `node_modules/electron/dist/electron`; o pacote informou Summa 1.5.3 e `electron --version` sob Xvfb informou `v45.6.1`. Nenhuma biblioteca faltante no `ldd`. O npm informou 5 vulnerabilidades moderadas na árvore histórica; as dependências da referência não foram alteradas.
- WebKitGTK / `WebKitWebDriver` 2.50.4 e `tauri-driver` 2.2.0 disponíveis; driver nativo sob Xvfb respondeu `{"value":{"ready":true,"message":"No sessions"}}`. `xvfb-run` executou com código 0, `pdftotext` informou 22.02.0 e `xdotool`, 3.20211022.1.
- A instalação do sistema precisou de `libxdo-dev` (e sua dependência `libxdo3`); os demais pré-requisitos de build já estavam disponíveis.

## Roteiro Linux — DEVIN.md §8, passos 1–11

- Electron por CDP; Tauri por `tauri-driver` e `WebKitWebDriver`. Ambos sob Xvfb (1440 × 960), Openbox e locale `pt_BR.UTF-8`, com perfis temporários separados criados pelos helpers de `isolamento-captura.mjs`. Cada repetição de persistência reutilizou o perfil do respectivo app. Não foi testada instalação de pacote: este ensaio usou o binário debug e a cópia da tag como solicitado.
- Dados sintéticos: `Curso Sintetico Orion`, `Orion.pdf` (3 páginas numeradas), uma questão de revisão e um material de óptica com 60 parágrafos numerados. As perguntas ao tutor usaram o fixture `testes-fakes/fake-opencode.mjs`, não um provedor real.
- Capturas abaixo em `devin/relatorios/capturas-funcoes-linux/`. As imagens foram verificadas visualmente, reduzidas quando necessário e tiveram trechos de chat com caminhos do ambiente ocultados. As medidas de janela e canvas são anteriores ao redimensionamento das imagens.

| Passo | Summa Electron 1.5.3 | Porte Tauri | Evidência |
| --- | --- | --- | --- |
| 1. Primeira abertura | `Boas-vindas à Summa.`, `Português (Brasil)` e tema `Claro` selecionável. | Mesmo fluxo e opção de tema. | [1.5.3](capturas-funcoes-linux/fiel-01-boas-vindas.png) · [Tauri](capturas-funcoes-linux/porte-01-boas-vindas.png) |
| 2. Criar curso | A aba apareceu com o nome completo e voltou ativa após fechar e reabrir. | Mesmo resultado. | [1.5.3](capturas-funcoes-linux/fiel-11-reaberto.png) · [Tauri](capturas-funcoes-linux/porte-11-reaberto.png) |
| 3. Ler PDF | Três páginas renderizadas com conteúdo; rolagem e troca de página funcionaram. Canvas de ~495 px na amostra. | Mesmas três páginas, rolagem e troca de página; canvas de ~505 px na mesma janela de teste. | [1.5.3](capturas-funcoes-linux/fiel-03-leitor.png) · [Tauri](capturas-funcoes-linux/porte-03-leitor.png) |
| 4. Trocar tema | Claro ↔ escuro sem reiniciar; chrome da aplicação acompanhou a escolha. | Mesmo resultado; o fundo branco da página do PDF foi preservado nos dois. | [1.5.3](capturas-funcoes-linux/fiel-04-escuro.png) · [Tauri](capturas-funcoes-linux/porte-04-escuro.png) |
| 5. Caderno, GeoGebra, Livros, Plano | Quatro abas responderam. GeoGebra passou de `Carregando…` para a grade; Livros e Plano exibiram seus estados iniciais. | Grade e estados iniciais também renderizaram, sem congelar; no Caderno houve erro ao carregar a agenda (ver passo 6). | GeoGebra: [1.5.3](capturas-funcoes-linux/fiel-05-geogebra.png) · [Tauri](capturas-funcoes-linux/porte-05-geogebra.png) |
| 6. Salvar questão | A pergunta digitada foi salva; `Caderno 1` e a pergunta voltaram após reabrir o app. | A confirmação fechou o formulário sem guardar a questão: Caderno continuou vazio também após reabrir. | [Questão na 1.5.3](capturas-funcoes-linux/fiel-06-questao.png) · [Caderno reaberto no porte](capturas-funcoes-linux/porte-06-erro-reaberto.png) |
| 7. Buscar | `Buscar` e `Ctrl+K` abriram a paleta; `GeoGebra` encontrou uma ação homônima; `Esc` fechou. | Mesmo resultado. `Orion` não retornou ação em nenhum dos apps. | [1.5.3](capturas-funcoes-linux/fiel-07-comando-positivo.png) · [Tauri](capturas-funcoes-linux/porte-07-comando-positivo.png) |
| 8. Tutor Livre e Montar PDF | Recebeu a resposta do fake; salvou `Material Sintetico Orion.pdf`; arquivo abriu no MuPDF fora do app. | Recebeu a resposta do fake e exportou o mesmo material; arquivo abriu no mesmo visor externo. | Página 1 no MuPDF: [1.5.3](capturas-funcoes-linux/fiel-09-externo.png) · [Tauri](capturas-funcoes-linux/porte-09-externo.png) |
| 9. Inspecionar PDF | 4 folhas A4; título e 60 parágrafos presentes. `reflexão` extraído em 60 ocorrências. | Mesmos título, contagem e quebras de página; `pdftotext -layout` extraiu `re exão` nas 60 ocorrências. | Números abaixo. |
| 10. Estado da janela | Minimizou/restaurou; entrou e saiu da tela cheia sem corte ou segunda barra observada. | Mesmo resultado. | Tela cheia: [1.5.3](capturas-funcoes-linux/fiel-10-tela-cheia.png) · [Tauri](capturas-funcoes-linux/porte-10-tela-cheia.png) |
| 11. Fechar/reabrir | Curso ativo e tema escuro voltaram, mas a janela voltou a `(20, 20; 1400 × 920)` em vez de `(110, 120; 1130 × 730)`. | Curso ativo, tema escuro e geometria `(110, 120; 1130 × 730)` voltaram. | [1.5.3](capturas-funcoes-linux/fiel-11-reaberto.png) · [Tauri](capturas-funcoes-linux/porte-11-reaberto.png) |

### Notas dos ensaios

- **Leitor (3):** `Orion - pagina 1`, `2` e `3` apareceram em canvases não vazios. A diferença de ~10 px é uma medida do canvas nessa sessão em janelas de 1400 × 920, não uma comparação pixel a pixel do layout.
- **Abas e Caderno (5–6):** o carregamento inicial do GeoGebra apareceu nos dois, mas foi substituído pela grade em nova observação; não foi testado editar/salvar uma construção. Livros exibiu `Nenhum livro ainda` e Plano exibiu `Plano de estudo` com `Nova tarefa` nos dois. No porte, o Caderno exibiu `Nada guardado ainda` onde a referência mostrou a questão salva. O porte registrou `undefined is not an object (evaluating 'reviewCore.maxItems')` e `undefined is not an object (evaluating 'statsCore.dayNumber')`; o segundo também apareceu no aviso da agenda.
- **Busca (7):** foi verificada uma ação conhecida e um termo sem resultado. A paleta se identifica como busca de ações; a ausência de `Orion` nela não demonstra falha de indexação de PDFs ou cursos.
- **Livre (8):** depois de exportar, a aba com o nome do material apareceu nos dois. Na amostra do retorno à sessão Livre, o porte já mostrava a página 1 no leitor interno, enquanto a referência ainda mostrava o estado de escolha de PDF; não foi medido se era atraso ou um estado persistente. A geração foi comprovada separadamente pela abertura de ambos os arquivos no MuPDF (página 1 legível, sem corte visível) e pela extração das quatro páginas.
- **Janela (10–11):** a tela cheia foi acionada e conferida pelo gerenciador de janelas (1440 × 960), assim como minimizar/restaurar; não equivale a validar um atalho ou menu nativo específico. Na referência, a geometria diferente ao reabrir foi reproduzida com processo novo após o anterior terminar, inclusive fechando com `Alt+F4`, mas somente sob este ambiente Xvfb/Openbox. No porte, o curso e o PDF voltaram para a página 1; não foi demonstrada retomada de uma página arbitrária.

### PDF gerado — `pdfinfo` e `pdftotext -layout`

| Medida | 1.5.3 | Porte |
| --- | --- | --- |
| Título (`Title`) | `Material Sintetico Orion` | `Material Sintetico Orion` |
| Páginas | 4 | 4 |
| Tamanho A4, em pontos | 594,96 × 841,92 | 595 × 842 |
| Tamanho em bytes | 108.062 | 92.642 |
| Parágrafos por página | 1–15; 16–32; 33–49; 50–60 | 1–15; 16–32; 33–49; 50–60 |
| Marcadores por página | 15 / 17 / 17 / 11 | 15 / 17 / 17 / 11 |
| `reflexão` / `re exão` | 60 / 0 | 0 / 60 |

Os 60 marcadores ocorreram em ordem nas mesmas páginas. O texto por página coincide após normalizar espaços/quebras de linha e a diferença `reflexão` → `re exão`; não há igualdade literal do texto extraído. O teste não determina se a diferença vem do mapeamento de glifos, do gerador ou do extrator.
