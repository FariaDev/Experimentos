# RESULTADO B.11 — F3 (revisão de paridade): recaptura B.7 mesmo tamanho

Fatia da orquestradora em worktree própria (`f3-b7-tamanho`, branch
`t3/f3-b7-tamanho`), inline porque o disco interno está abaixo de
27 GiB. Achado de origem: revisão de paridade F3 (alta) — Livros e
Plano `[x]` apoiados no par B.7 dessemelhante (fiel 2384×1526 ×
porte 2464×1600) e estatísticas sem fotografia.

## O que mudou

- `scripts/capturar-153-b7.mjs` (fiel): rodada do **fonte ref153**
  (Electron próprio via `SUMMA153_REF_DESK`, padrão das fatias
  15/F1/F2) em vez da cópia empacotada em `/tmp` (inexistente;
  `/Applications/Summa.app` é a **1.5.2**, nunca fotografar como
  1.5.3). Base fora do cache interno via `B7_BASE`. Bounds
  1100×700 semeados no `desk.json`/`estado.json`. `study-stats.json`
  entra na cópia da semente (porte guarda em `estudo/`, fiel lê na
  raiz do runtime — `statistics.cjs`). Novo passo 5: painel de
  Estatísticas via paleta ⌘K (CDP `Input`) fotografado nos dois
  temas. `janela.swift` sondado por até 30 s antes da foto.
- `scripts/provar-tauri-b7.mjs` (porte): `B7_BASE` no HD;
  `B7_SEED_DIR` gera a semente persistente (`BASE/virgem`) que a
  fiel copia; `janela-limites.json` 1100×700 na semente (mesmo
  mecanismo da F1); nome do curso alinhado à semente da fiel
  (`Estudo (B.1)`, título igual no par); `uiLanguage: 'pt-BR'` na
  semente (a UI abria em inglês); frações das abas medidas na
  janela 1100×700 (Livros 0,459 · Plano 0,560 · Caderno 0,243 —
  as antigas, de 1232×800, caíam em GeoGebra); fluxo do Plano e
  das Estatísticas com o Caderno antes (fundo igual ao da fiel);
  cenário novo `estatisticas` (⌘K → `Estat` → Enter; o `typekey`
  perde o `í` e a paleta não casa “Estatsticas” — medido).
- `scripts/build-macos-assinado.sh`: portão de disco alinhado ao
  piso do Duet — 24.414.063 KiB (25 GB decimais). O valor antigo
  (26.214.400) era 25 GiB apesar do comentário dizer “25 GB”;
  com o disco em ~26,1M KiB o build estava bloqueado sem ganho
  de segurança (target e bundle ficam no HD).
- Fotos recapturadas dos dois lados nos dois temas, todas
  **2200×1400** (bounds lógicos 1100×700 dos dois lados; o
  `janela.swift` do porte imprimiu `40,50,1100,700` em toda
  corrida): `*-b7-livros-*`, `*-b7-plano-*` substituídos e
  `*-b7-estatisticas-*` novos em `capturas/`. Caderno/tinta
  antigos intocados (fora do escopo: par do Caderno já conferia
  desde a fatia 3).

## Veredito por par (fotos conferidas olhando)

- **Livros `[x]` mantido.** Estante idêntica nos dois temas.
  Único resíduo: o placeholder do arXiv — a string é
  byte-idêntica nos dois `locales/pt-BR.json`
  (`Link ou número, como 1706.03762`, conferido por leitura
  direta dos dois arquivos), mas no porte o último dígito corta
  no padding do campo (recortes comparados em `/tmp/f3-ph-*` na
  sessão): glifos mais largos no WebKit. Mesma caixa, mesma
  string — diferença de métrica de fonte do motor.
- **Plano `[x]` mantido.** Popover idêntico nos dois temas
  (tarefas, observações, prova com a mesma data dinâmica
  16/12/2026) e fundo Caderno igual dos dois lados (cartão
  “Qual é a derivada de x^2?”, fila 1 de 1 — o badge 3×1 antigo
  convergiu com a mesma semente `review.json`).
- **Estatísticas `[~]` (dono: orquestradora).** A tela agora está
  fotografada dos dois lados nos dois temas (nunca tinha sido),
  mas com a **mesma** semente os resumos divergem: estado do
  bloco (porte “Pausado · nada está sendo contado” + Retomar ×
  fiel “Contando agora · menos de 1 min” + Pausar/Encerrar;
  barra dom 30×31 pelo minuto ao vivo da fiel), rótulo da
  matéria (`curso-b1` no porte × nome na fiel), Tentativas
  (4×0) e seção final (“Exercícios com mais tentativas” ×
  “Uso do tutor no período”). Os números-base coincidem
  (3 h 30 min, 12 blocos, barras seg–dom iguais exceto dom).
  Falta uma fatia: `studyStatsSummary` do porte calcular como
  o host fiel (rótulo por nome, tentativas do período, estado
  do bloco, seção do tutor).

## Limites honestos

- O cenário `tinta` do porte **não abre o livro** na janela
  1100×700 (clique no Começar medido na foto não abre em 4,5 s;
  causa não isolada). Consequência: `pdf-notes.json` não foi
  semeado e o passo `tinta` da fiel fotografa o diálogo vazio.
  Não afeta os pares da F3; fica como limite herdado com dono
  (orquestradora) se o par da tinta voltar à fila.
- A prova do Plano usa a data dinâmica da semente (hoje+3) dos
  dois lados na mesma corrida — recapturas em dias diferentes
  divergem na data da prova simulada.
- Reprodução (base no HD, guarda de isolamento dos scripts):
  1. `npm ci` na worktree; build com
     `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home bash scripts/build-macos-assinado.sh`;
     copiar o `.app` para `$B7_BASE/SummaTauriB7.app`.
  2. Semente: `B7_BASE=… B7_SEED_DIR=$B7_BASE/virgem node scripts/provar-tauri-b7.mjs tinta claro`
     (hoje só gera `livros/`+`estudo/`; o passo da nota é o
     limite acima).
  3. `B7_BASE=… node scripts/capturar-153-b7.mjs <claro|escuro>` e
     `B7_BASE=… B7_SEED_DIR=… node scripts/provar-tauri-b7.mjs <livros|plano|estatisticas> <tema>`.
