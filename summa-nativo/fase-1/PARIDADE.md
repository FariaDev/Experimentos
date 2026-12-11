# PARIDADE — checklist 1:1 Summa 1.5.3 × porte Tauri (Etapa B)

Regra do Lucas (via Duet, 00:20 UTC): o porte é fiel à 1.5.3 em UI/UX e
features — mesmas telas, layout, atalhos, fluxos, textos, temas e
comportamento. Nada de redesenho, simplificação ou feature cortada.
Cada MARCO da Etapa B marca os itens que fecha aqui, com capturas lado a
lado 1.5.3 × Tauri nos dois temas. Qualquer diferença inevitável vira
`DECISÃO PARA O DUET:` antes de ser aceita — nunca corte silencioso.

Legenda: `[x]` feito e provado · `[~]` parcial ou stub nomeado ·
`[ ]` pendente. A coluna "Parte" aponta a etapa B dona do item, segundo o
inventário de hosts em `tauri/RESULTADO-B1.md` (boot/casca 15, PDF 12,
chat/OpenCode 53, GeoGebra 5, Conferir 2, config/i18n 9, atualizador 18,
resto 58).

## Casca, janela e boot (B.1)

- [x] Janela com abas de matéria (Livre, Estudo, Caderno, GeoGebra,
  Livros, Plano), menus Estudar/Buscar e engrenagem de config.
- [x] Boot do renderer real até a mesa pintada, sem a fatia (com
  `SUMMA_NATIVO_CASCA=1`); fatia intacta sem a variável.
- [x] Leitores vazios ("Nenhum material" / "Solte um PDF aqui") com
  botões Abrir/Pasta/Pedir ao tutor.
- [x] Coluna do tutor desligado com composer e faixa "Formulário & apoio".
- [x] Calculadora na faixa inferior (Bend calcview).
- [x] Tema claro e escuro idênticos (mesma árvore, `light-dark()`).
- [x] Idioma pt-BR do boot (catálogo antes da pintura, sem chave crua).
- [ ] Setup de primeira abertura FUNCIONAL — pendente, parte dona:
  config/i18n. Na B.1 o diálogo foi visto pintando, mas o fluxo está
  stubado (curso sintético pula o setup). Stub temporário vale; corte
  definitivo só via `DECISÃO PARA O DUET:`.
- [~] Título e barra de janela do SO: 1.5.3 mostra "Summa — <matéria>"
  com barra escura própria; Tauri mostra "Summa Nativo (Tauri) —
  protótipo" com a barra do sistema — parte config (nome/geometria).
- [~] Novidades por versão: stub por estado (`releaseNotesSeen` semeado).
- [~] Menu nativo do SO e atalhos (⌘K etc.): ouvintes registrados, nunca
  disparam (stub logado) — parte boot/casca final.
- [ ] Geometria de janela do SO igual à 1.5.3 (posição/tamanho/múltiplos
  monitores; hoje conf da fatia 1280×800).

## Leitor de PDF (B.2 em diante)

- [x] Fatia fase 0/A.1: PDF sintético 1000 pp., numeração impressa,
  salto impressa 700 → física 710, busca com contador Bend, orçamento
  de memória 20 Mpx (leitor próprio da fatia, não o da casca real).
- [x] Leitor real da casca (B.2): abrir material, primeira página
  (`pdf-page-rendered`), rolagem/virtualização idênticas.
- [x] Salto para a impressa 700 → física 710 e busca `quaterniao` no
  leitor real, nos dois temas, lado a lado com a 1.5.3
  (`par-pdf700-*`, `par-busca-*`). Teto de varredura de 400 pp. herdado
  sem mudança = paridade (busca "1/2" nos dois lados; DECISÃO B.2 nº 9).
- [~] Zoom (menu provado a 120%; Ctrl+roda/atalhos não gestuados),
  seleção de texto provada ("Citar" existe; enviar ao tutor é a parte
  de chat), página escura/girar/sumário presentes no menu sem exercício
  completo. Anotações em tinta: stub nomeado (DECISÃO B.2 nº 4).
- [~] Abrir pelo diálogo: `openPDF` devolve o material configurado,
  sem diálogo nativo de arquivo (DECISÃO B.2 nº 1).
- [ ] Drop de PDF na janela ("Solte um PDF aqui" real): stub nomeado,
  WKWebView não expõe caminho de `File` (DECISÃO B.2 nº 3).
- [x] Dois painéis de leitura simultâneos como na 1.5.3 (B.2).

## Chat do tutor e OpenCode (parte chat)

- [x] Fatia: streaming markdown + KaTeX inline/bloco nos dois temas.
- [~] Tutor real sobre a casca: ligar/desligar, sessão, streaming (B.3:
  `connect`/`prompt` reais sobre o fake determinístico nos dois lados;
  sessão única sem histórico e sem ligar/desligar manual — ver
  `tauri/RESULTADO-B3.md`).
- [~] Host OpenCode (processo, providers/modelos, cancelamento) (B.3:
  transporte HTTP/SSE loopback no Rust + tradução no shim; providers e
  status nos formatos reais, sem cofre de chave; cancelamento pelo
  interrupt implementado, sem exercício em GUI).
- [x] Streaming ao vivo, markdown, KaTeX inline/bloco, estado da
  conexão sem o erro `r.models` e coluna do tutor (sessão, chip,
  "pensando", Parar) iguais à 1.5.3 nos pares `par-b3-*` (B.3).
- [ ] Compactação da conversa (automática fora; manual stub —
  DECISÃO B.3 nº 10), cartões de revisão/study cards, análise de imagem.
- [ ] Anexos, citações de PDF, peças/perguntas ao tutor.
- [ ] Biblioteca de conversas, retomar, exportar conversa.
- [ ] Modo livre e modelos gratuitos (free-*).
- [ ] Sidechat e passividade (detecção de inatividade).

## GeoGebra (parte GeoGebra)

- [x] Fatia: Suíte web no WKWebView (iframe) nos dois temas.
- [~] Quadro real da casca com os mesmos comandos e atalhos. Comandos
  provados na B.4 (aba, construir A/B/reta pela API, snapshot, restore);
  atalhos de menu (`CmdOrCtrl+Shift+G`, `onMenuGeogebra`) sem produtor.
- [~] PB offline `mesa-ggb://` e snapshot/figuras (mesmo regime da 1.5.3).
  Offline e snapshot provados na B.4 nos dois modos; figuras via
  `ggbShot` fiadas pela ponte de canvas, não provadas em WKWebView real.

## Conferir (parte Conferir)

- [~] Capturar a janela do Xournal++ e conferir (hosts conferir-*).
  Captura ScreenCaptureKit em Rust e anexação à bandeja provadas ao
  vivo na B.5 nos dois temas e apps (botão fixo, popover, ⌘⇧C na
  janela e global, escolha em Configurações); envio a provedor real
  não exercitado (transporte com imagem provado contra o fake na B.3).

## Livros, estudo e revisão (parte resto/estudo)

- [ ] Aba Livros: estante, leitura, índice de exercícios/figuras.
- [ ] Plano de estudo, revisões agendadas, estatísticas.
- [ ] Atividades e peças (activity-*), cards de estudo.
- [ ] Caderno e anotações de curso.

## Configuração, i18n, temas e atalhos (parte config)

- [x] Boot pt-BR e tema claro/escuro (recorte B.1).
- [~] `init`/`getConfig`/`save`/`settings` reais no shim, isolados em
  cache; o resto das chamadas é stub nomeado.
- [ ] Tela de configurações inteira (aparência, leitura, layout,
  acessibilidade, atalhos, provedores).
- [ ] Inglês completo (en.json) com troca de idioma em tela.
- [ ] Atalhos de teclado todos iguais aos da 1.5.3.
- [ ] Setup de primeira abertura funcional (criar matéria/curso).
- [ ] Acessibilidade: foco, leitores, contraste (o que a 1.5.3 tem).

## Atualizador e instaladores (parte final)

- [x] Atualizador Tauri em teste local 3/3 (A.4, atrás de feature;
  chave privada de teste fora do git).
- [x] Instalador macOS assinado e verificado (A.3; sem notarização).
- [ ] Substituir o atualizador próprio assinado da Summa pelo fluxo do
  Tauri em produção (decisão de arquitetura na parte final).
- [ ] Instaladores Windows/Linux verificados (hoje só workflow de CI
  pronto na A.3; cross bloqueado com prova).

## Decisões de diferença (preencher ao usar)

Nenhuma aceita ainda. Diferença inevitável entra aqui como
`DECISÃO PARA O DUET:` com a pergunta, antes de o item ser marcado.

## Prova visual da B.1 (2026-12-10, pelo orquestrador)

- `tauri/capturas/paridade-b1-claro.png` e `paridade-b1-escuro.png`:
  lado a lado 1.5.3 (Electron, HOME/runtime isolados, curso sintético,
  modal de novidades já visto) × casca Tauri B.1, nos dois temas.
  Mesma árvore, textos e temas nos itens `[x]` da casca acima.
- Diferenças visíveis no par, todas já marcadas como stub de parte
  dona: tutor desligado × chamando/automático (parte chat), botão
  Conferir ausente no Tauri (parte Conferir), título/barra de janela
  (parte config). Nenhuma é corte aceito.
