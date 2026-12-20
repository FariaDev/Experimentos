# Rodada 4 · tarefa 11 · Windows

**Relatório final — Windows.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no clone). Referência: `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`). VM Windows Server 2022.

| Item de PARIDADE.md | Critério da prova | Estado |
| --- | --- | --- |
| Dois painéis de leitura (linha 257 no pedido; linha 263 na base) | Par 1.5.3 × porte em ambos os temas, dois leitores, escala 1× medida e registro do residual de páginas de tamanho variável. | **Diferente:** geometria e canvases iguais a 1×; na segunda folha o algarismo de página sobe 1 px no porte (83 pixels diferentes por tema). |
| Histórico legado (linha 265 no pedido; linha 272 na base) | Par em ambos os temas para listas de conversas, chat lateral e atividades; distinguir a leitura legada do comportamento pós-`74eda511`. | **Diferente:** conversa e lateral recuperados; o porte não encontra a atividade legada que abre na 1.5.3. |

Protocolo: perfis isolados via `scripts/isolamento-captura.mjs`, dados sintéticos, mesma janela lógica, comparação sem realinhamento. Nenhum item fechado e nenhuma alteração de produto.

## Leitores — medidas DOM a 1×

Referência: Electron 45.6.1 / Chromium 156.0.8078.129. Porte: Tauri 2.13.0 / WebView2 159.0.4402.72. As quatro sondas foram feitas na área web **1400×850 px CSS e físicos**, `devicePixelRatio = 1` (96 DPI efetivos), sem borda nativa. Medi via CDP na 1.5.3 e via **Inspect → Console** no DevTools do WebView2. Em ambos os temas, os dois leitores ficaram simultaneamente em **100%** (`.zoom-label`). Medi as caixas de `.pdf-panel`, `.pdf-page` e `canvas` com `getBoundingClientRect()` e o backing com `canvas.width/height` depois da renderização. As quatro sondas retornaram os mesmos valores, inclusive as frações CSS; a tabela vale para cada tema separadamente.

| Leitor (largura CSS) | Folha | MediaBox (pt) | 1.5.3: página CSS · canvas CSS · backing px | Porte: página CSS · canvas CSS · backing px | Página: px CSS/pt (X; Y), ambos |
| --- | --- | --- | --- | --- | --- |
| Enunciado (504,5) | 1 | 595×842 | 495×700,484375 · 494,625×700,484375 · 495×701 | 495×700,484375 · 494,625×700,484375 · 495×701 | 0,831933; 0,831929 |
| Enunciado (504,5) | 2 | 480×420 | 495×433,125 · 494×433,125 · 495×434 | 495×433,125 · 494×433,125 · 495×434 | 1,031250; 1,031250 |
| Referência (503,5) | 1 | 612×792 | 494×639,28125 · 493,4375×639,28125 · 494×640 | 494×639,28125 · 493,4375×639,28125 · 494×640 | 0,807190; 0,807173 |
| Referência (503,5) | 2 | 792×480 | 494×299,390625 · 492,984375×299,390625 · 494×300 | 494×299,390625 · 492,984375×299,390625 · 494×300 | 0,623737; 0,623730 |

O 1× ajusta cada folha à largura do leitor: a segunda folha muda de escala em px/pt por causa do MediaBox, no mesmo grau nos dois apps. Não significa 1 px = 1 pt.

## Leitores — pares Windows

Comparação RGB exata, sem realinhamento, pelo `compare.py` do relatório da rodada anterior (`origin/devin/windows-paridade-visual`). Δ é o maior delta dos canais; caixas são `[x0,y0,x1,y1)`. A janela tem 1.190.000 pixels; o recorte dos leitores `[0,83,1009,850)` tem 773.903.

| Estado | 1.5.3 · Porte · Diff | Janela Δ>0 | Janela Δ>64 | Caixa Δ>0 | Leitores Δ>0 |
| --- | --- | ---: | ---: | --- | ---: |
| Claro, folha 1 | [1.5.3](prova-r4-11-windows/fiel-claro-leitores-1x-p1.png) · [porte](prova-r4-11-windows/porte-claro-leitores-1x-p1.png) · [diff](prova-r4-11-windows/diff-claro-leitores-1x-p1.png) | 3.011 (0,2530%) | 2.103 | [57,8,1383,791) | 0 |
| Claro, folha 2 | [1.5.3](prova-r4-11-windows/fiel-claro-leitores-1x-p2.png) · [porte](prova-r4-11-windows/porte-claro-leitores-1x-p2.png) · [diff](prova-r4-11-windows/diff-claro-leitores-1x-p2.png) | 3.094 (0,2600%) | 2.145 | [57,8,1383,843) | 83 (0,0107%) |
| Escuro, folha 1 | [1.5.3](prova-r4-11-windows/fiel-escuro-leitores-1x-p1.png) · [porte](prova-r4-11-windows/porte-escuro-leitores-1x-p1.png) · [diff](prova-r4-11-windows/diff-escuro-leitores-1x-p1.png) | 3.010 (0,2529%) | 2.290 | [57,8,1383,791) | 0 |
| Escuro, folha 2 | [1.5.3](prova-r4-11-windows/fiel-escuro-leitores-1x-p2.png) · [porte](prova-r4-11-windows/porte-escuro-leitores-1x-p2.png) · [diff](prova-r4-11-windows/diff-escuro-leitores-1x-p2.png) | 5.481 (0,4606%) | 4.720 | [57,8,1400,850) | 83 (0,0107%) |

Na folha 2, os 83 pixels ficam em duas caixas: **42** em `[483,834,489,843)` (Enunciado) e **41** em `[987,834,994,843)` (Referência), nos dois temas. São do algarismo “2” de `.pdf-page::before` (`src/readers.css:307` nos dois apps), não do PDF. O glifo está **1 px mais alto no porte**: é diferença real de posicionamento visual, não apenas antialiasing. O DOM mostrou `font-size: 11px`, `right: 6px`, `bottom: 4px` nos dois, mas `line-height: normal` na 1.5.3 e `14.5px` no porte. No claro, um controle diagnóstico que mudou **só** o `line-height` do pseudo-elemento para `normal` no DevTools do porte zerou o delta nas duas regiões de 15×14 px em torno dos algarismos (`0/210` cada). O controle não foi commitado nem usado como captura de paridade. As diferenças fora do recorte dos leitores incluem faixa superior, controles da Mesa e estado do foco.

## Histórico — referência 1.5.3

Na mesma área web de 1400×850 e DPR 1, os dois temas mostraram “Frações e proporções (legado Claude)” na lista, restauraram a resposta “Uma metade equivale a duas partes de quatro.”, exibiram o cartão “Atividade: Contador legado R4” e recuperaram as falas sintéticas do lateral. A lista mediu **560×217 px**, a coluna de mensagens com a conversa aberta **390×560 px**, o cartão **366×80 px** e o lateral anexado **504×806 px** (caixas CSS iguais nos dois temas).

| Estado | Claro | Escuro |
| --- | --- | --- |
| Lista de sessões | [PNG](prova-r4-11-windows/fiel-claro-historico-lista.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lista.png) |
| Conversa aberta | [PNG](prova-r4-11-windows/fiel-claro-historico-aberto.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-aberto.png) |
| Após acionar “Abrir” no cartão | [PNG](prova-r4-11-windows/fiel-claro-historico-atividade.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-atividade.png) |
| Lateral anexado | [PNG](prova-r4-11-windows/fiel-claro-historico-lateral.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lateral.png) |

## Histórico — pares Windows

Com a mesma matéria e os mesmos registros sintéticos da 1.5.3, o porte encontrou e abriu a conversa Claude em leitura, com a mesma pergunta e resposta. Nos dois apps, o seletor mostrou “Buscar sessões” e a entrada antiga com data e modelo. O lateral recuperou a pergunta “Pergunta lateral antiga: como comparar as frações?” e a resposta “Resposta lateral antiga: compare os denominadores.” O recorte interior do lateral em ambos os apps, `[506,44,1009,850)` (503×806 px), deu **0/405.418 pixels diferentes** em cada tema. O recorte não inclui a coluna da conversa principal.

A atividade é uma divergência funcional: após abrir a mesma conversa, a 1.5.3 exibe o cartão e, ao acioná-lo, “Atividade antiga: 1/2 = 2/4”. O porte exibe “Atividade não encontrada nesta sessão.”; não há botão equivalente para abrir. A linha “atividade aberta × ausente” compara os resultados disponíveis, não duas atividades abertas.

| Estado | Tema | 1.5.3 · Porte · Diff | Janela Δ>0 | Janela Δ>64 | Caixa Δ>0 |
| --- | --- | --- | ---: | ---: | --- |
| Lista | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-lista.png) · [porte](prova-r4-11-windows/porte-claro-historico-lista.png) · [diff](prova-r4-11-windows/diff-claro-historico-lista.png) | 25.581 (2,1497%) | 7.487 | [57,8,1383,791) |
| Lista | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-lista.png) · [porte](prova-r4-11-windows/porte-escuro-historico-lista.png) · [diff](prova-r4-11-windows/diff-escuro-historico-lista.png) | 29.329 (2,4646%) | 6.987 | [57,8,1383,791) |
| Conversa aberta | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-aberto.png) · [porte](prova-r4-11-windows/porte-claro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-claro-historico-aberto.png) | 5.109 (0,4293%) | 3.744 | [57,8,1383,791) |
| Conversa aberta | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-aberto.png) · [porte](prova-r4-11-windows/porte-escuro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-escuro-historico-aberto.png) | 5.107 (0,4292%) | 4.127 | [57,8,1383,791) |
| Atividade aberta × ausente | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-atividade.png) · [porte](prova-r4-11-windows/porte-claro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-claro-historico-atividade-ausente.png) | 7.912 (0,6649%) | 6.210 | [57,8,1400,850) |
| Atividade aberta × ausente | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-atividade.png) · [porte](prova-r4-11-windows/porte-escuro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-escuro-historico-atividade-ausente.png) | 9.685 (0,8139%) | 6.570 | [57,8,1400,850) |
| Lateral após tentativa de atividade | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-lateral.png) · [porte](prova-r4-11-windows/porte-claro-historico-lateral.png) · [diff](prova-r4-11-windows/diff-claro-historico-lateral.png) | 4.952 (0,4161%) | 3.686 | [57,8,1383,791) |
| Lateral após tentativa de atividade | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-lateral.png) · [porte](prova-r4-11-windows/porte-escuro-historico-lateral.png) · [diff](prova-r4-11-windows/diff-escuro-historico-lateral.png) | 4.951 (0,4161%) | 4.046 | [57,8,1383,791) |

### Causa da atividade ausente no Windows

1. **1.5.3 usa a sessão ativa como caminho absoluto.** `desk/src/boot-host.mts:260` captura `live.session` como `conversationId`; `desk/activity-host.cjs:167,190` encaminha a lista à loja. `desk/activity-store.cjs:169–184` usa `path.isAbsolute`, `path.resolve` e `path.relative` do Windows, preserva a raiz do drive e produz a chave portátil `rel:conversations/claude-…json`. `activity-store.cjs:349–393,427–442` usa essa chave para encontrar o índice e ler a atividade/documento. A semente de atividade foi gravada pelo próprio `createActivityStore().publish()` da tag; a loja 1.5.3 leu o item v1 e o HTML **diretamente do runtime capturado do porte**, sem regravar o índice. Os leitores da própria tag também aceitaram o descritor Claude (três mensagens), o índice/descritor lateral (duas falas; campo em disco `claude`) e, na raiz original, o arquivo nativo do lateral (`desk/src/agents/conversations.cjs:177`; `desk/sidechat-store.cjs:104–112,165–196`). A cópia legada do porte conserva no lateral os caminhos de uma raiz de origem distinta, como numa migração.
2. **O porte perde a barra após a letra do drive.** A conversa aberta em leitura registra `legado:<rel>` (`summa-nativo/tauri/casca-real/shim-boot.mjs:6719,6762`); esse token alimenta o escopo da atividade (`shim-boot.mjs:5030–5032`). Desde `74eda511`, a loja consulta a pasta original por conversa em vez de fundir atividades na lista genérica. Ao resolver `legado:<rel>` para `<casca>/<rel>` (`casca-real/cartao-atividades-shim.mjs:659–677`), `resolverCaminhoAtividade` separa `C:` como prefixo, descarta o primeiro segmento vazio e concatena os segmentos **sem** recolocar a barra (`:615–628`). Assim `C:\\…` vira `C:…`; `identidadePortatilAtividade` já não o reconhece como absoluto e retorna `id:C:…` em vez de `rel:conversations/…` (`:630–648`). A chave aponta para outra pasta e a varredura também rejeita o índice presente, pois `portableId` tem de igualar a chave (`:682–687,744–771`). A lista fica vazia (`:945–950,1070–1076`); o slot mostra “Atividade não encontrada nesta sessão.” (`casca-real/src/activity.mjs:219–256`). Uma leitura explícita do item dá `MISSING` (`cartao-atividades-shim.mjs:797–806`), a mesma condição do `ActivityStoreError` registrado pela prova de gravação de estado.
3. **Controles da causa.** No WebView2, com a sessão Claude em leitura e a mensagem de ausência visível, o IPC Rust de leitura (`src-tauri/src/atividade_loja.rs:107–109,193–195`) devolveu o índice da pasta `79675f83448fbe38d36cb910` com a chave `rel:conversations/claude-…json` e o item v1 da chamada `opencode-mcp:call-fracoes-r4`; na mesma sessão, `desk.activityList()` devolveu `items: []`. Uma sonda do módulo real do porte, ligada aos bytes do runtime capturado, reproduziu `items: []` e `MISSING` com a raiz Windows: consultou uma pasta diferente, leu o índice correto durante a varredura, mas não o aceitou. Trocando **só** o formato de raiz fornecido ao módulo para `/synthetic-control`, com os mesmos bytes, o mesmo token e o mesmo módulo, a lista devolveu o item v1 e a leitura devolveu “Atividade antiga: 1/2 = 2/4”. Isso descarta ausência ou formato inválido da semente e confirma a perda da raiz do drive como causa neste caso. Não houve correção de produto.

## Checagens e lacunas

- Build MSVC no ambiente do VS, `npm run tauri -- build --debug --no-bundle`: `Finished dev profile [unoptimized + debuginfo] target(s) in 3m 24s`; executável produzido e inicializado com WebView2 159.0.4402.72. A tentativa de acesso CDP por porta não abriu; a inicialização por si só não é evidência de paridade.
- `node --test tests/isolamento-captura.test.mjs tests/casca-atividades-legado-lugar.test.mjs tests/casca-atividades-legado-lugar-adocao.test.mjs`: `tests 20`, `pass 20`, `fail 0`. O Windows emitiu `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps para identificar o opencode serve pela base`; a sobrevivência do processo não foi verificada por esse diagnóstico.
- `scripts/provar-atividade-legado-153.mjs`: não passou (`ActivityStoreError: atividade ou versão não encontrada.`).
- `node --test tests/casca-leitor-conversas.test.mjs`: `tests 12`, `pass 12`, `fail 0`. Esse teste não substitui a abertura no WebView2.
- 34 imagens PNG de 1400×850, incluindo 12 mapas de diferenças. Fora do ensaio: outros níveis de zoom, DPI diferente de 96, outros PDFs, motores/sessões além do caso Claude, lateral destacado, retomada/envio, edição e persistência da atividade ponta a ponta no porte. O controle de `line-height` foi executado no claro; o residual original e o estilo computado foram medidos nos dois temas. Nenhum item foi marcado como fechado.
