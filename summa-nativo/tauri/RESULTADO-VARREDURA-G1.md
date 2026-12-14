# Resultado — Varredura estrutural G1 (mesa, curso, estatísticas)

Recaptura com estado travado dos 6 pares (fiel × porte, claro e
escuro), despejo estrutural dos dois lados e leitura das duas fotos
de cada par. Este documento só captura, compara e propõe: nenhuma
correção de produto foi implementada; merges e vereditos finais são
da orquestradora.

## Mapa tela → veredito proposto

| par | veredito proposto | estrutural (recorte publicado) | quadro inteiro |
|---|---|---|---|
| mesa-claro | [~] travado no recorte do Caderno | 12 CAIXA | 60 falhas |
| mesa-escuro | [~] travado no recorte do Caderno | 12 CAIXA | 60 falhas |
| curso-claro | [~] travado no recorte do Caderno | 12 CAIXA | 59 falhas |
| curso-escuro | [~] travado no recorte do Caderno | 12 CAIXA | 60 falhas |
| estatisticas-claro | [~] travado no diálogo | 7 CAIXA | 229 falhas* |
| estatisticas-escuro | [~] travado no diálogo | 9 (7 CAIXA + tooltip) | 230 falhas* |

\* Quadro inteiro de estatísticas inclui o fundo inteiro atrás do
diálogo e o índice `dialog:nth-of-type` divergente (17 na fiel, 16 no
porte) — ver "Limites".

Nenhum par é "só antialias": em todos, a lista de diferenças visíveis
abaixo é não-vazia. Pixel foi só segunda camada (AE sobre as fotos
reduzidas 1400×891: mesa 2,80%/0,73%, curso 2,69%/0,62%,
estatísticas 9,55%/2,08% de pixels diferentes — inclui a barra de
título clara nos pares claros) e não sustenta nenhum veredito.

## Inventário da área (código da fiel, ref153)

Rotas e estados alcançáveis nas três telas:

- **Abas do cabeçalho** (`src/header-tabs.mjs`, `src/header.css`):
  matéria do curso (`curso-b1`), `mesa-free` ("Livre"), "+" (nova
  aba), revisão ("Caderno N", com `title` localizado
  `tabs.review.title.*` em `src/locales/pt-BR.json`), GeoGebra,
  Livros (`/livros`), botão Plano (`Plano · agora: <tarefa>`, de
  `src/study-plan-view.mjs`), Estudar, Buscar (⌘K) e engrenagem
  (⌘,). O título da janela é "Summa — <matéria>".
- **Caderno de revisão** (`src/review.mjs`, `src/review-notebook.css`,
  `src/review-grading.mjs`): cabeçalho "Caderno de revisão <matéria>"
  com abas Revisão/Notas (contadores) e fechar. Coluna principal:
  "Para hoje N de N" com barra de progresso; cartão da questão nos
  estados *sem tentativa* (só botões Tentar de novo / Pedir um
  parecido / Editar / Remover) e *com tentativa* ("O que você
  tentou" + resposta); bloco "Como foi?" com Errei/Difícil/Bom/Fácil
  e prazos calculados da agenda FSRS. Lista lateral: "Todos os
  itens N", grupos "Vence hoje" e "Próximos", rótulos de vencimento
  (amanhã, em N dias), item selecionado destacado.
- **Estatísticas de estudo** (`src/study/study-stats.mjs`, comando
  `study.stats` na paleta ⌘K): diálogo com períodos (7 dias, 30 dias,
  Tudo, Personalizado), seletor "Todas as matérias", resumo textual,
  linha do bloco vivo ("Contando agora · … neste bloco", Pausar,
  Encerrar bloco de estudo), gráfico de barras por dia da semana,
  tabela Matéria/Tempo/Blocos/Perguntas/Tentativas, nota de revisão
  do período, detalhes "Uso do tutor no período" e rodapé com
  "Apagar…".
- **Painel do tutor** (fundo das três telas, dono G3):
  `src/tutor/tutor-state.mjs` e `src/chat/chat.mjs` — estados
  desligado, automático, sem resposta; título da sessão e botão do
  chat lateral aparecem nas varreduras de mesa/curso e são listados
  como divergência de fundo, sem veredito aqui.

## Método por tela

Mesma semente sintética dos dois lados, janela 1100×700 dos dois
lados, locale pt-BR forçado dos dois lados (fiel: `LANG`/`LC_ALL`
pt_BR + `--lang=pt-BR`; porte: `-AppleLanguages (pt-BR)` + env),
tutor fake dos dois lados (fiel: `fake-opencode.mjs`; porte:
`SUMMA_NATIVO_TUTOR_FAKE=1`), tema e rota iguais. O despejo recusa
locale não-pt com erro nos dois lados (gancho da fiel lança;
`estrutural-do-log.mjs` sai com erro no porte). Bases próprias sob
`/Volumes/Hd 1tb/summa-slices/varredura-g1-mesa-base/` (cópia do
bundle `~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/`
e da semente virgem sintética da b7); nenhum dado real foi aberto.

- **mesa** (roteiros b7): a virgem foi ressemeada no dia da captura
  antes de cada corrida (vencimentos: derivada hoje, matriz amanhã,
  teorema hoje+3 → Revisão 1, "1 de 1"); campo `estudo/` copiado
  para a fiel. Despejo: sonda `SUMMA_NATIVO_LADO_PROVA=estrutura`
  (porte) e gancho CDP `ESTRUTURA_SAIDA` (fiel). Recorte publicado:
  `ESTRUTURA_ESCOPO=body>main:nth-of-type(1)>section:nth-of-type(2)`
  (a seção do Caderno); o fundo (aside do tutor) diverge por
  mecânica de sessão do tutor fake e fica fora do recorte.
- **curso** (roteiros b11f3): semente relativa a hoje gerada nos
  dois roteiros (teorema ontem, derivada hoje, matriz amanhã, série
  hoje+3 → Revisão 2, "1 de 2"); porte semeado mínimo (só `livros/`
  vem da virgem) e Notas/`pdf-notes.json` gerados pelo porte são
  copiados para a fiel. Mesmo recorte da mesa.
- **estatísticas** (roteiro b7, cenário `estatisticas`): semente
  `study-stats.json` regenerada antes de cada corrida (buckets
  hoje−6…hoje−1 fixos: 40/15/60/20/45/30 min; hoje vazio). As duas
  fotos saíram com 3 h 30 min, "menos de 1 min neste bloco", barra
  seg "`<1`" e dom 30 — relógio travado abaixo de 1 min. Recorte
  publicado: o diálogo (com renormalização declarada do índice —
  ver Limites).

Comando de comparação (exemplo mesa-claro), sempre
`scripts/estrutural-comparar.mjs <fiel.json> <porte.json> <saida.txt> <baseFiel> <basePorte>`
com `ESTRUTURA_ESCOPO` nos recortes. Os JSONs crus ficaram na base
(`estrutural-{tela}-{tema}-{lado}.json`); só os `.txt` recortados
foram publicados na galeria.

## Diffs estruturais (resumo)

Relatórios publicados em `summa-nativo/fase-1/galeria-paridade/`:

- `mesa-claro-estrutural.txt`, `mesa-escuro-estrutural.txt` —
  12 falhas cada, todas CAIXA nas linhas "Próximos" da lista do
  Caderno (matriz e teorema): linhas de 51 px na fiel × 50 px no
  porte, textos de vencimento com 16 px × 15 px de altura, e o
  contêiner do grupo 4 px mais baixo no porte (deslocamentos
  acumulados de 2–3 px).
- `curso-claro-estrutural.txt`, `curso-escuro-estrutural.txt` —
  as mesmas 12 CAIXA (linhas matriz e série, mesmos valores).
- `estatisticas-claro-estrutural.txt` — 7 CAIXA no diálogo:
  diálogo 3 px mais baixo no porte (607 × 604), tabela 56 × 54,
  seção de rodapé 2 px acima e chevron 2 px acima.
- `estatisticas-escuro-estrutural.txt` — as 7 CAIXA acima + 2 de
  tooltip: botão × com `title="Fechar"` só no porte e uma `div`
  "Fechar" presente só na fiel.

Quadro inteiro (não publicado; contagens dos relatórios completos):
mesa/curso 59–60 falhas = 12 CAIXA do Caderno + 1 ATTR de `title` na
aba Caderno (3 dos 4 pares; some em curso-claro) + 47 no aside do
tutor (30 CAIXA em cascata a partir do cabeçalho da sessão,
1 TEXTO + 2 ATTR do título da sessão, 7 ESTILO do botão do chat
lateral, 1 ESTILO de `::placeholder-color` do composer e 1 ESTILO
de cor oklab com diferença de arredondamento). Estatísticas no
quadro inteiro: 229/230 pelo índice do diálogo e pelo fundo.

## Diferenças visíveis por par (leitura das duas fotos)

### mesa-claro
1. Barra de título escura na fiel × clara no porte (cromo nativo,
   fora do DOM).
2. Cabeçalho da sessão: "Sessão de 14/12, 04:29" na fiel ×
   "Conversa 1" no porte (chevron deslocado junto).
3. Botão do chat lateral no cabeçalho da sessão: sem fundo na fiel
   × com fundo cinza (estado "aberto") no porte.
4. Placeholder "Pergunte…" quase preto na fiel (rgb(22)) × cinza
   rgb(169) no porte.
5. Linhas "Próximos" da lista 1–4 px mais compactas no porte.
6. Caixa do composer cerca de 6 px mais alta no porte.

### mesa-escuro
Idem mesa-claro, exceto a barra de título, escura nos dois lados.
Placeholder: rgb(244) na fiel × rgb(169) no porte.

### curso-claro
As mesmas 6 diferenças de mesa-claro. O resto está igual,
incluindo título da janela sem "— p. 1", Plano com "agora", Notas 2
e tutor automático nos dois lados.

### curso-escuro
As mesmas diferenças de mesa-escuro (barra de título escura nos
dois lados).

### estatisticas-claro
1. Marcador do "Contando agora": quadrado pequeno na fiel ×
   redondo no porte (o despejo não mede `border-radius`).
2. Botão × com anel de foco/borda só no porte; na fiel aparece só o
   ×, sem anel nem tooltip nesta corrida.
3. Diálogo 3 px mais baixo no porte (tabela e rodapé deslocados
   1–3 px).
4. Barra de título escura na fiel × clara no porte (fora do DOM).
Textos, cores das barras, números (seg "`<1`", dom 30, demais
40/15/60/20/45), tabela e rodapé iguais.

### estatisticas-escuro
1. Marcador quadrado na fiel × redondo no porte (idem).
2. Tooltip "Fechar" visível na fiel (caixinha branca sobre o
   seletor) × ausente no porte, apesar de o × ter foco nos dois.
3. Diálogo 3 px mais baixo no porte (idem).
Barras e textos iguais; barra de título escura nos dois lados.

## Correções propostas (não implementadas)

Para a orquestradora distribuir; nenhuma foi feita nesta fatia.

1. **Linhas "Próximos" 1 px mais baixas no porte** (mesa e curso,
   os dois temas): investigar a métrica de linha dos spans de
   vencimento (`review-notebook.css`): altura 16 × 15 com a mesma
   fonte declarada sugere arredondamento de line-height entre
   Chromium e WebKit; fixar altura de linha explícita na linha da
   lista deve fechar as 12 CAIXA dos dois recortes.
2. **Diálogo de estatísticas 3 px mais baixo** (os dois temas):
   mesma família de arredondamento (tabela 56 × 54); aplicar a
   mesma investigação à tabela/seções de `study-stats`.
3. **Marcador "Contando agora" quadrado × redondo**: o marcador
   sai redondo no WebKit e quadrado no Chromium com o mesmo CSS —
   conferir o `border-radius` do ponto em `study-stats` e fixar
   forma explícita nos dois engines. O despejo atual não mede
   raio; a foto é a única evidência.
4. **Placeholder do composer `summa-composer`** (fundo mesa/curso,
   dono G3): o override do shim para rgb(117) cobre `input`/
   `textarea`, mas o placeholder do composer customizado sai com o
   padrão do engine (rgb(22)/rgb(244) na fiel, rgb(169) no porte).
   Estender a regra ao elemento do composer com a cor da fiel.
5. **Fundo do tutor** (dono G3, fora dos recortes): título da
   sessão fake "Conversa 1" × "Sessão de dd/MM, HH:mm" da fiel;
   botão do chat lateral nascendo com estado/fundo "aberto" no
   porte; `title` da aba Caderno presente só na fiel em 3 dos 4
   pares (provável dependência de hover/foco na montagem).
6. **Barra de título clara nos pares claros** (cromo nativo, já
   listado no índice): fiel escura × porte clara só em tema claro.

## Edições de harness feitas (só scripts de captura/prova)

Nenhum código de produto foi tocado. Quatro roteiros:

- `scripts/capturar-153-b7.mjs`: locale pt-BR (`--lang=pt-BR` +
  env) e tutor fake na fiel; gancho opt-in `ESTRUTURA_SAIDA`
  (com `%TELA%` por arquivo e `ESTRUTURA_TELA`) que despeja pela
  mesma fonte do shim via CDP e lança erro se locale ≠ pt;
  cópia de Notas corrigida para `<curso>/Notas/*.md`.
- `scripts/provar-tauri-b7.mjs`: com `SUMMA_NATIVO_LADO_PROVA=
  estrutura`, repassa a sonda, liga o tutor fake, força
  `-AppleLanguages (pt-BR)` e espera o "fim" da sonda no
  `desk.log` antes de derrubar; cenário de estatísticas alterna
  Livros↔Caderno durante a espera para a sonda despejar com o
  diálogo aberto (ver Limites).
- `scripts/capturar-153-b11f3.mjs`: base externa por
  `B11F3_BASE`/`SUMMA153_REF_DESK`; locale pt-BR e tutor fake na
  fiel; `bounds` 1100×700, `studyPlan` ("agora") e
  `releaseNotesSeen` na semente (sem isto o Plano saía seco e o
  diálogo de Novidades cobria o par escuro); Notas e `pdf-notes`
  do porte copiados para a fiel; gancho `ESTRUTURA_SAIDA` análogo.
- `scripts/provar-tauri-b11f3.mjs`: base externa e virgem por env;
  semente mínima do curso (config/estado/janela próprios, só
  `livros/` da virgem — a cópia integral arrastava estado de
  outras provas); PDF de partida só no cenário importar (ele
  vazava "— p. 1" e "Vai junto…" no par de curso); sonda de
  estrutura com espera do "fim" e locale/tutor como na b7.

Ressemeadura datada (fora do repo, na base): script local que
regera vencimentos e `study-stats.json` relativos a hoje antes de
cada corrida de mesa/estatísticas.

## Limites encontrados

- **Disputa de foco entre grupos em paralelo.** Os quatro grupos
  da varredura capturam ao mesmo tempo na mesma máquina e mesma
  geometria de janela (40,50,1100×700); o `gestos.swift` posta
  eventos HID para o app em primeiro plano, então cliques
  cruzavam entre janelas. Mitigação usada: sequências num gesto
  só, `activate` entre ciclos e repetição com validação por texto
  do despejo (a foto e o despejo de cada arquivo publicado foram
  conferidos como da mesma tela). Algumas primeiras tentativas
  foram descartadas por esse desencontro.
- **Momento da sonda no porte (estatísticas).** A sonda despeja
  quando o DOM aquieta (mínimo de 10 s da sondagem): com a espera
  pura de 21 s do cenário original, ela despejava a tela do Plano
  (268 linhas) antes do ⌘K. A alternância de abas durante a
  espera mantém o DOM acordado até o diálogo abrir (345 linhas
  no porte, com o diálogo, contra 358/359 na fiel).
- **Índice do diálogo.** O diálogo de estatísticas é o
  `dialog:nth-of-type(17)` na fiel e `(16)` no porte (um diálogo
  a menos no DOM do porte). Para o recorte publicado, os caminhos
  do despejo do porte foram renormalizados 16→17 só no arquivo
  temporário da comparação; o relatório declara o caminho no
  cabeçalho (`…-porte-renorm.json`). Sem a renormalização, o
  comparador contaria falta/sobra em todas as linhas do diálogo.
- **Tooltip/foco no ×** variou entre corridas da fiel (com e sem
  tooltip "Fechar" e anel de foco), então esse item é estado de
  foco/hover do instante, não diferença estável de produto —
  exceto o par escuro, onde o despejo confirma a divergência de
  `title` e da `div` de tooltip.
- **`border-radius` não é despejado**: a forma do marcador do
  "Contando agora" só aparece na foto.
- Os `*-diff.png` da galeria não foram regenerados (seguem os do
  par antigo); as fotos novas estão reduzidas a 1400×891.
- Não foi verificado: clique em "Como foi?" (avaliação), troca de
  aba para Notas, períodos 30 dias/Tudo/Personalizado, "Pausar" e
  "Apagar…" — fora do escopo desta fatia.

## Suítes rodadas nesta worktree

- `npm run check` — sintaxe ok em 294 arquivos.
- `npm test` — 715 testes, 715 passam, 0 falhas (8 suítes).
  Dependências instaladas só nesta worktree (`npm ci` com cache
  `.npm-cache` local).

