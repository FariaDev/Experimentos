# Itens fechados cedo — pares 1.5.3 × porte no Windows (claro e escuro)

- **Escopo:** Tarefa 6 (Windows) — comparação em execução real, nos temas **claro** e **escuro**, entre o Summa **1.5.3** (Electron) e o **porte Tauri** (`summa-nativo/fase-1`) para os 4 itens apontados como fechados cedo na auditoria:
  1. Diálogo nativo de abrir PDF
  2. Soltar PDF na janela
  3. Atividades e cards
  4. Histórico antigo
- **Branch de trabalho:** `devin/fechados-cedo-windows` (sem escrita nem merge em `summa-nativo/fase-1`; nenhum item de `PARIDADE.md` foi marcado como fechado).
- **Dados:** 100% sintéticos (`Cálculo Sintético`, `sintetico.pdf` de 3 páginas, conversas/cards/atividades gerados na hora). Sem caminhos pessoais nem tokens.

---

## Ambiente e protocolo

| Item | Valor |
| --- | --- |
| Sistema | Windows Server 2022 (`1600×1200`, área útil `1600×1160`, 96 DPI / 100%) |
| Referência (1.5.3) | `FariaDev/summa` tag `v1.5.3` — Electron `45.6.1`, Chromium `156.0.8078.129` |
| Porte (Tauri) | `summa-nativo/tauri` (build debug `summa-nativo-tauri.exe`) — WebView2 `131.0.2903.86` |
| Isolamento | `summa-nativo/tauri/scripts/isolamento-captura.mjs` (bases temporárias isoladas, `HOME`/`USERPROFILE`/`APPDATA`/`LOCALAPPDATA`/`TMP` isolados, `LEARNING_DESK_RUNTIME` na 1.5.3 e `SUMMA_NATIVO_CASCA=1` + `SUMMA_NATIVO_CASCA_DIR` no porte, conferidos via `conferirSementeSintetica`) |
| Geometria da janela | `{ x: 63, y: 62, width: 1100, height: 700 }` em todas as capturas |

As métricas de pixel abaixo usam `diff` RGB canal a canal (`mean` = média absoluta 0–255; `>10` = % de pixels com diferença máxima de canal > 10) apenas como apoio — o veredito de cada item vem do comportamento e da inspeção visual das capturas.

---

## Resumo executivo

| # | Item | Tema claro (1.5.3 × porte) | Tema escuro (1.5.3 × porte) | Achado principal no Windows |
| --- | --- | --- | --- | --- |
| 1 | Diálogo nativo de abrir PDF | **Quebra no porte (crash)** | **Quebra no porte (crash)** | Clicar em `Abrir` abre o diálogo `#32770` e carrega `sintetico.pdf` na 1.5.3; no porte **encerra o processo com `0xC0000005` (`3221225477`)** antes de o diálogo aparecer. |
| 2 | Soltar PDF na janela | **Quebra no porte (erro ao abrir)** | **Quebra no porte (erro ao abrir)** | Arrasto real pelo Explorer abre `sintetico.pdf` (`1 / 3`) na 1.5.3; no porte o drop e a validação passam, mas o leitor falha com `Não foi possível abrir este PDF: abra outro material.` (`hashOriginal.toHex is not a function` no WebView2 `131.0.2903.86`). |
| 3 | Atividades e cards | **Card igual; atividade quebra** | **Card igual; atividade quebra** | Card de quiz e resposta (`cardAnswer`) renderizam e funcionam quase idênticos nos dois temas (`mean 0.67–0.77`). Atividade publicada no formato 1.5.3 (`activities/`) abre na 1.5.3 (`Quadro fechado ↻ Abrir` -> iframe vivo), mas no porte exibe `Atividade não encontrada nesta sessão.`. |
| 4 | Histórico antigo | **Parcial com 2 divergências** | **Parcial com 2 divergências** | Lista `Sessões da matéria` exibe as conversas legadas nos dois apps. Porém: (a) com `courseStates.<curso>.sessions` migrado da 1.5.3, o porte cai em `desk.openSession "tutor desligado"` (`O OpenCode não está instalado.`) e não abre; (b) com `sessions: []`, o porte abre via `desk.abrirLegado` em somente leitura (mensagens idênticas), mas não encontra a atividade legada (`Atividade não encontrada nesta sessão.`). |

---

## 1. Diálogo nativo de abrir PDF

### Comportamento observado

- **1.5.3 (claro e escuro):**
  - Clicar em `Abrir` no leitor vazio abre o diálogo nativo do Windows (`#32770`, `786×593`, título `Open`, campo `File name:`, filtro `PDF`, botões `Open` / `Cancel`).
  - Selecionar `sintetico.pdf` fecha o diálogo e abre o documento no leitor (`sintetico.pdf`, página `1 / 3`, contexto `Vai junto sintetico.pdf p. 1`).
  - Evidências:
    - Claro: `fechados-cedo-windows/fiel-claro-dialogo-pdf-antes.png` (`1100×700`), `fechados-cedo-windows/fiel-claro-dialogo-pdf-nativo.png` (`786×593`), `fechados-cedo-windows/fiel-claro-dialogo-pdf.png` (`1100×700`), `fechados-cedo-windows/fiel-claro-dialogo-pdf-aberto.png` (`1100×700`).
    - Escuro: `fechados-cedo-windows/fiel-escuro-dialogo-pdf-antes.png` (`1100×700`), `fechados-cedo-windows/fiel-escuro-dialogo-pdf-nativo.png` (`786×593`), `fechados-cedo-windows/fiel-escuro-dialogo-pdf.png` (`1100×700`), `fechados-cedo-windows/fiel-escuro-dialogo-pdf-aberto.png` (`1100×700`).
- **Porte Tauri (claro e escuro):**
  - A janela inicial carrega normalmente (`fechados-cedo-windows/porte-claro-dialogo-pdf-antes.png`, `fechados-cedo-windows/porte-escuro-dialogo-pdf-antes.png`, `1100×700`).
  - Ao clicar no botão `Abrir` (`casca_abrir_pdf` -> `janela::casca_escolher`), o processo `summa-nativo-tauri.exe` sofre **access violation imediato (`3221225477` / `0xC0000005`)** nos dois temas antes de qualquer janela `#32770` surgir.
  - Reproduzido também fora do perfil isolado (sem override de `USERPROFILE`/`APPDATA`), confirmando que o crash não é artefato do isolamento.
  - Por causa do crash, não existem capturas do diálogo nem do estado pós-seleção no porte.

---

## 2. Soltar PDF na janela

### Comportamento observado

- **Procedimento:** Windows Explorer posicionado ao lado direito (`x=820..1580`), deixando o painel do leitor exposto (`x=63..590`), e arrasto real de `sintetico.pdf` até o ponto `(343, 412)` dentro da zona `Solte um PDF aqui`.
- **1.5.3 (claro e escuro):**
  - O drop é aceito e `sintetico.pdf` abre imediatamente no leitor (`1 / 3`, texto da página 1 renderizado, barra `Vai junto sintetico.pdf p. 1`).
- **Porte Tauri (claro e escuro):**
  - O evento nativo `WindowEvent::DragDrop(DragDropEvent::Drop)` chega ao frontend (`casca-pdf-soltado`), `casca_pdf_soltado_validar` valida caminho absoluto e assinatura `%PDF-`, `openDroppedPDF` e `readPDF` (`invoke('ler_pdf')`) executam.
  - Ao abrir o buffer no leitor, o porte falha e exibe no painel esquerdo: **`Não foi possível abrir este PDF: abra outro material.`**
  - Execução com `SUMMA_NATIVO_DIAG=1` registrou a causa exata no console do renderer:
    - **`PDF não abriu: hashOriginal.toHex is not a function`**
  - Causa técnica: `Uint8Array.prototype.toHex()` existe no Chromium `156` (Electron `45.6.1` da 1.5.3), mas **não existe no WebView2 `131.0.2903.86`** presente no Windows testado.

### Métricas e capturas

| Par | Dimensões | `mean` | Pixels `>10` | Capturas |
| --- | --- | ---: | ---: | --- |
| Soltar PDF — claro | `1100×700` × `1100×700` | `8.26` | `53.85%` | `fiel-claro-drop-pdf.png` × `porte-claro-drop-pdf.png` (`diff-claro-drop-pdf.png`) |
| Soltar PDF — escuro | `1100×700` × `1100×700` | `114.09` | `53.80%` | `fiel-escuro-drop-pdf.png` × `porte-escuro-drop-pdf.png` (`diff-escuro-drop-pdf.png`) |

*(No tema escuro o `mean` salta para `114.09` porque a 1.5.3 exibe a folha branca do PDF enquanto o porte exibe a tela escura com a mensagem de erro.)*

---

## 3. Atividades e cards

### Comportamento observado

1. **Cards de estudo (quiz):**
   - Semeado card de múltipla escolha (`Qual é o valor de f'(2) para f(x) = x²?`, opções `1. 2`, `2. 4`, `3. 8`) usando `createCard` (`card-store.cjs` da 1.5.3) e espelho em `estudo/cards.json` para o porte.
   - **Estado inicial:** ambos os apps exibem o card completo nos dois temas (enunciado, dica `Use a regra da potência.`, opções e botão `Dispensar`). Pequena diferença visual de deslocamento vertical/scroll e rasterização de fonte entre Chromium e WebView2.
   - **Interação (`cardAnswer`):** clicar em `2. 4` nos dois apps marca a opção em verde com `✓`, exibe `✓ Correta.`, a explicação (`Como f'(x) = 2x, em x = 2 temos f'(2) = 4.`) e troca os botões para `Concluir` e `Dispensar`. Par praticamente idêntico nos dois temas.
2. **Atividades (`activity-store.cjs` / `activities/`):**
   - Semeada atividade publicada pelo `createActivityStore({runtime}).publish(...)` da própria 1.5.3 (`Quadro legado de frações`, referenciada por `toolCall`/`toolResult` de `mesa_criar_atividade` na conversa).
   - **1.5.3 (claro e escuro):** renderiza `Quadro fechado ↻ Abrir` e `Levar ao tutor`; ao clicar em `Abrir`, monta o iframe sandboxed da atividade com título, conteúdo (`1/2 + 1/4 = 2/4 + 1/4 = 3/4`) e controles de recarregar, fechar e expandir (`fiel-claro-atividade-aberta.png`, `fiel-escuro-atividade-aberta.png`).
   - **Porte Tauri (claro e escuro):** para o mesmo diretório `activities/` gravado pela 1.5.3, o porte exibe **`Atividade não encontrada nesta sessão.`** (sem botão `Abrir` e sem `Levar ao tutor`). O `activityList` do porte procura a sessão pela chave `legado:conversations/claude-<uuid>.json`, enquanto o `activity-store.cjs` da 1.5.3 indexa o hash pelo caminho absoluto `conversationId`.

### Métricas e capturas

| Par | Dimensões | `mean` | Pixels `>10` | Capturas |
| --- | --- | ---: | ---: | --- |
| Card inicial — claro | `1100×700` × `1100×700` | `4.79` | `9.21%` | `fiel-claro-atividades-cards.png` × `porte-claro-atividades-cards.png` |
| Card inicial — escuro | `1100×700` × `1100×700` | `3.54` | `6.30%` | `fiel-escuro-atividades-cards.png` × `porte-escuro-atividades-cards.png` |
| Card respondido — claro | `1100×700` × `1100×700` | `0.77` | `1.61%` | `fiel-claro-card-respondido.png` × `porte-claro-card-respondido.png` |
| Card respondido — escuro | `1100×700` × `1100×700` | `0.67` | `1.07%` | `fiel-escuro-card-respondido.png` × `porte-escuro-card-respondido.png` |
| Atividade aberta (só 1.5.3) | `1100×700` | — | — | `fiel-claro-atividade-aberta.png`, `fiel-escuro-atividade-aberta.png` |

---

## 4. Histórico antigo

### Comportamento observado

Semeados dois descritores legados em `conversations/` (`claude-<uuid>.json` com título `Frações e proporções (legado Claude)`, modelo `claude-sonnet-4` e atividade associada; `opencode-<uuid>.json` com título `Equações do 1º grau (legado OpenCode)`) além de um arquivo em `sidechats/`.

1. **Modal `Sessões da matéria`:**
   - Nos dois apps e nos dois temas, clicar no cabeçalho da sessão abre o modal com a sessão atual e as duas conversas legadas, incluindo data/hora e modelo (`19/12, 03:06 · claude-sonnet-4`).
2. **Abertura da conversa legada (duas descobertas):**
   - **Caso A — `desk.json`/`estado.json` contendo `courseStates.<curso>.sessions` com caminhos absolutos (layout real migrado da 1.5.3):**
     - Na **1.5.3**, clicar em `Frações e proporções (legado Claude)` com tutor desligado abre a conversa em modo somente leitura imediatamente.
     - No **porte Tauri**, o clique cai em `SUMMA_CASCA STUB desk.openSession "tutor desligado"`, exibe o toast **`O OpenCode não está instalado.`** e permanece na sessão vazia (`Sessão de 20/12, ...`).
   - **Caso B — `courseStates.<curso>.sessions: []` (descoberta pura por `leitorLegadoListar`):**
     - O porte resolve a entrada como `legado:conversations/claude-<uuid>.json` e chama `desk.abrirLegado`, abrindo a conversa em modo somente leitura com fidelidade visual quase total às mensagens e ao rodapé (`Sessão antiga, só para leitura.`, `Continuar no OpenCode com o contexto`, `Nova sessão`).
     - Mesmo no Caso B, a atividade da conversa legada **não abre no porte** (`Atividade não encontrada nesta sessão.`), enquanto na **1.5.3** aparece `Quadro fechado ↻ Abrir` e abre o iframe ao clicar.
3. **Chat lateral:**
   - Clicar no ícone do chat lateral abre o painel `Chat lateral` nos dois apps; na 1.5.3 o painel inclui o campo `Pergunte no lateral...`, `Só aqui`, `Atualizar contexto` e o botão `+`, enquanto no porte (com a sessão legada somente leitura aberta) o painel abre sem o campo de envio e sem o `+`. O sidechat legado semeado em `sidechats/` não foi carregado automaticamente no painel em nenhum dos dois apps sem seleção prévia de referência ativa.

### Métricas e capturas

| Par | Dimensões | `mean` | Pixels `>10` | Capturas |
| --- | --- | ---: | ---: | --- |
| Lista de sessões legadas — claro | `1100×700` × `1100×700` | `1.93` | `3.04%` | `fiel-claro-historico-lista.png` × `porte-claro-historico-lista.png` |
| Lista de sessões legadas — escuro | `1100×700` × `1100×700` | `1.40` | `2.64%` | `fiel-escuro-historico-lista.png` × `porte-escuro-historico-lista.png` |
| Conversa legada aberta — claro | `1100×700` × `1100×700` | `0.91` | `1.94%` | `fiel-claro-historico-aberto.png` × `porte-claro-historico-aberto.png` |
| Conversa legada aberta — escuro | `1100×700` × `1100×700` | `0.87` | `1.23%` | `fiel-escuro-historico-aberto.png` × `porte-escuro-historico-aberto.png` |
| Chat lateral — claro | `1100×700` × `1100×700` | `6.07` | `5.84%` | `fiel-claro-historico-lateral.png` × `porte-claro-historico-lateral.png` |
| Chat lateral — escuro | `1100×700` × `1100×700` | `6.56` | `5.58%` | `fiel-escuro-historico-lateral.png` × `porte-escuro-historico-lateral.png` |

---

## Limitações e o que não foi testado

- **Item 1 (porte):** não foi possível testar filtro PDF, seleção ou abertura pós-diálogo no porte porque o processo encerra com `0xC0000005` antes de exibir o diálogo nativo.
- **Item 2 (porte):** não foi possível verificar renderização de página nem rolagem após drop no porte porque a abertura falha em `hashOriginal.toHex is not a function` no WebView2 `131.0.2903.86`.
- **Item 3 (atividades em sessão ativa com tutor ligado):** o teste rodou sem motor OpenCode/Claude instalado; foram exercitados cards (`cardList`, `cardAnswer`) e abertura de atividade publicada no formato 1.5.3, não a criação de atividade ao vivo por chamada de ferramenta do tutor.
- **Item 4 (`Continuar no OpenCode com o contexto` / handoff):** o botão aparece nos dois apps, mas não foi clicado para disparo real do OpenCode por não haver servidor OpenCode configurado nesta máquina isolada.
- **Escopo de plataforma:** este relatório cobre apenas **Windows**. Os pares de Linux e o consolidado `RESUMO.md` pertencem a outras sessões.
- **Estado de paridade:** nenhum item de `PARIDADE.md` foi marcado como fechado.
