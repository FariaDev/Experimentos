# Resultados — linha de base da Summa 1.5.3

Método: [METODO.md](METODO.md). Ferramenta: `medir.mjs` (+ `medir-summa.mjs`,
`medir-nucleo.mjs`, `medir-sessao.mjs`, `rodada-generica.mjs`; testes em
`medir.test.mjs`, 11/11 verdes; `tsc --checkJs` limpo com os tipos do `desk`).
Amostras brutas em `resultados/summa-1.5.3-oficial.json` (+ `.jsonl`) e
`resultados/summa-1.5.3.json`.

Máquina: Mac arm64, 8 núcleos, AC (tomada), `uptime` 8 dias no ar. O Mac é
compartilhado com as threads dos protótipos — a carga de fundo variou muito
durante a coleta (picos de 30–59 criados pelos builds dos outros agentes) e é
registrada por rodada nos JSONs. Toda rodada/sessão passou pela trava
`comum/pesado.sh` (carga de 1 min < 7 para começar, `nice 10`).

## A. Medição oficial (pedida pelo usuário)

`desk/tests/tempo-medicao.mjs` da tag v1.5.3, cópia em
`/tmp/summa-nativo-base/desk`, `npm ci` limpo, **7 rodadas**, janela escondida
(`DESK_TEST=1` via `deskEnv`), motor de tutor falso, PDFs sintéticos pequenos
(1 p.) e grande (80 pp.) gerados pelo próprio script. Cada rodada em
`mkdtemp` próprio: `HOME`, `LEARNING_DESK_RUNTIME` e XDG dentro do temporário;
`config.json` sintético com vault temporário. Nada tocou o `config.json`/vault
reais — prova: `stat` de `~/Library/Application Support/Summa` e
`Mesa de Estudos` idêntico antes/depois (mtime e tamanho).

Medianas de 7 rodadas (ms), com mín–máx. A rodada 1 é a "primeira morna"
depois do boot do script (cache fria do Electron/binário): ela é o máximo em
quase tudo e mostra o custo do frio — a mediana a absorve.

| Medida oficial | Mediana | Mín–máx | n | O que limita |
|---|---|---|---|---|
| `partida-externa` (lançamento do harness → interativa) | 1002 | 956–4492 | 7 | Sobe o Electron pelo driver do Playwright; a rodada 1 (4492) é dyld/cache frios |
| `partida` (main-boot → interactive) | 798 | 773–1199 | 7 | Subida sequencial do main (ver breakdown) |
| `pdf-pequeno-boot` (pedido no boot → 1ª página) | 133 | 123–329 | 7 | pdf.js carregar+parse (breakdown abaixo) |
| `pdf-grande` (80 pp., abrir pós-boot → 1ª página) | 39 | 26–437 | 7 | Quente: doc já decodificado em cache; rodada 1 = 437 (frio) |
| `curso-troca` | 66 | 59–70 | 7 | `loadCourse` + restauração de estado |
| `aba-troca` | 58 | 52–67 | 7 | Mesmo caminho, volta à matéria anterior |

Breakdown mediano da partida (ms): `main-boot→app-ready 216`,
`app-ready→window-created 83`, `window-created→renderer-loaded 331`,
`renderer-boot→init-data 70`, `init-data→interactive 125`. O gargalo é subir o
processo main e carregar o renderer (juntos ~547 dos 798) — trabalho sequencial
num núcleo (grafo de `require` do `main.cjs` + boot do renderer), coerente com
a hipótese do METODO.md. PDF pequeno: `bytes-ou-cache 12`, `pdfjs-ou-cache 32`,
`doc→layout 4`, `layout→renderizada 43` (medianas por etapa; não somam ao total
por serem de rodadas diferentes).

Veredito parcial: as medidas quentes repetem apertadas (curso/aba variam
~±10%); a dispersão vem toda da primeira rodada fria. Diferenças menores que
~200 ms na partida não são mensuráveis com este método sem mais rodadas.

## B. App publicado com a ferramenta comum

`.app` da release v1.5.3 em `/tmp/summa-nativo-base/Summa.app` (montado do
`.dmg`, **não instalado**), runtime temporário novo por rodada (config/vault
sintéticos; PDF sintético de 1000 páginas copiado para a matéria e restaurado
via `desk.json`), tutor falso pelo mesmo `fake-opencode.mjs` dos testes
oficiais. Marcas `summa:*` mapeadas para o contrato
(`summa:first-paint`→`primeira_pintura`; primeiro
`summa:pdf-page-rendered`→`primeira_pagina_pdf`; `rolagem_fim` sintético).
**7 rodadas medidas + 1 aquecimento, 0 inválidas**, carga de 1 min entre 2,8 e
4,8 durante a sessão (`cargaVariou: false`), AC, janela **visível** (ver
"Diferenças" abaixo). Amostras completas em `resultados/summa-1.5.3.json`.

| Medida (ferramenta comum) | Mediana | Mín–máx | n | O que limita |
|---|---|---|---|---|
| `t_spawn` → 1ª pintura (`summa:first-paint`) | 1133 ms | 1112–1247 | 7 | Subir Electron + boot main/renderer (breakdown oficial) |
| `t_spawn` → 1ª página do PDF de 1000 pp. | 1171 ms | 1148–1285 | 7 | idem + parse/layout inicial do doc |
| `main-boot` → `interactive` (interna, como o teto oficial) | 855 ms | 848–921 | 7 | Sequência main→renderer; ver diferenças |
| `main-boot` → 1ª página (interna) | 1020 ms | 1014–1070 | 7 | idem |
| Rolagem 1000 pp. (1 tela/16 ms dentro do renderer) | 69,8 s | 68,8–70,5 | 7 | Ritmo do driver + render do pdf.js (ver diferenças) |
| CPU somada na rolagem | 74,1 s (106% ≈ 1,06 núcleo) | 72,9–75,4 s | 7 | Render single-thread do pdf.js no renderer |
| Memória parado (10 s após a 1ª página) — footprint | 455,9 MB | 448,7–459,9 | 7 | Baseline Chromium/Electron (ver por-PID) |
| Memória parado — RSS (série, não manchete) | 768.352 KB | 763.456–772.048 | 7 | Superconta compartilhado |
| Memória pós-rolagem — footprint | 804,9 MB | 789,5–821,3 | 7 | Retenção de canvases/texto do pdf.js |
| Retenção pós-rolagem (pós − parado, footprint) | +349 MB | — | 7 | Cache de páginas renderizadas |

Footprint por PID na rodada 1 (KB), parado → pós-rolagem: processo principal
108.544 → 81.920; dois processos Chromium grandes 138.240 → 252.928 e
180.224 → 442.368 (o renderer com o pdf.js é a maior retenção: +262 MB);
utility 7.393 → 7.249; `serve` falso do tutor 21.504 → 22.528. Ou seja: a
memória parada é dominada pelo baseline de três processos Chromium; o
crescimento pós-rolagem é retenção de página no renderer. CPU de rolagem
≈106% sustentada nas 7 rodadas diz que o trabalho é essencialmente de um
núcleo (a thread do renderer) — paralelismo do pdf.js aqui é marginal.

Primeira morna (rodada 1) sem outlier: 1121/1171 ms — o binário já estava
quente das fumaças do desenvolvimento da ferramenta e o aquecimento absorveu
o resto. Nada desta sessão é partida fria (ver METODO.md).

### Diferenças entre a medição oficial (A) e a comum (B) — leia antes de comparar

1. **Janela visível (B) × escondida (A).** A escondida+screencast travou o
   CDP na rolagem (6/6 tentativas: `Runtime.evaluate` sem resposta em 10 s);
   a visível completou 7/7 e é a condição dos protótipos. Custo de composição
   real entra em B e não em A.
2. **Rolagem (B) não espera cada página pintar.** O laço dentro do renderer
   avança 1 tela/16 ms sem esperar `summa:pdf-page-rendered` por passo:
   esperar a marca mediu ~14 páginas/min (ritmo insustentável para 7 rodadas).
   Na passada rápida o pdf.js pode cancelar renders de páginas varridas —
   CPU de rolagem em B é **piso** do custo de renderizar as 1000 páginas.
   Duração da rolagem (69,8 s) é do driver, não a velocidade máxima do app.
3. **Relógios diferentes.** `partida` oficial = `main-boot→interactive`
   (mediana 798 ms, PDF de 1 p., janela escondida). O equivalente em B é
   855 ms (+7%): janela visível e PDF de 1000 pp. restaurado no boot são
   diferenças reais; há ainda uma diferença de ambiente *inferida, não
   provada*: na cópia oficial em `/tmp`, o fake do tutor sai na hora (o
   caminho quebraria o guarda `import.meta.url === argv[1]` por causa do
   symlink `/tmp`→`/private/tmp`), enquanto em B o fake funcional conecta
   (MCP em ~260 ms no `desk.log`) e trabalha durante o boot.
4. **`partida-externa` não é comparável entre A e B:** A sobe o Electron pelo
   driver do Playwright até `interactive` (mediana 1002 ms); B mede
   `spawn→first-paint` direto (1133 ms) — endpoints e caminhos de lançamento
   diferentes. O par interno (855 × 798) é a comparação honesta de partida.
5. **Elementos extras em B:** polling CDP de marcas a cada 100 ms (atraso de
   detecção registrado por evento, 97–139 ms na fumaça; não vicia durações,
   que usam os `epoch_ms` do app) e o laço de rolagem dentro do renderer
   (CPU desse laço é desprezível frente aos 74 s, mas não é zero).

Veredito da linha de base: partida interna ~0,8–0,9 s (quente), primeira
página de um PDF de 1000 pp. a ~1,0 s interno / ~1,2 s do spawn, memória
parado ~456 MB de footprint somado (5 processos), ~805 MB após rolar o
documento inteiro (+349 MB retidos, concentrados no renderer), rolagem
gastando ~1 núcleo contínuo. Dispersão quente é pequena (partida ±5%,
memória ±3%, CPU ±2%); o piso de ruído desta régua é ~5% — diferenças menores
que isso entre protótipos e Summa devem ser chamadas de empate.

## Tamanhos

| Artefato | Bytes |
|---|---|
| Instalador `Summa-1.5.3.dmg` | 169.017.470 |
| `.app` instalado (`du -sk`×1024) | 333.328.384 |
| Stub `Contents/MacOS/Electron` | 51.920 (o grosso está em `Contents/Frameworks`, Chromium) |

## Protótipos (GPUI/Tauri)

Não medidos nesta rodada: às 17:34–17:38 existiam artefatos nos `target/`
compartilhados (`Summa Nativo Tauri.app`, `chat-demo`), mas os agentes
continuavam construindo (mtimes recentes, carga 15–59 dos builds deles).
Medir um binário sendo substituído mediria o build errado. A ferramenta comum
está pronta para medi-los quando declararem pronto (mesmo comando, `--alvo
gpui|tauri`), preferencialmente com sessões intercaladas A/B/A/B.

## Isolamento de dados (prova)

`stat` antes/depois de cada sessão em
`~/Library/Application Support/Summa` e `Mesa de Estudos`: inalterados
(mtime/tamanho iguais) após a medição oficial; conferido de novo ao fim da
sessão comum. O runtime temporário de cada rodada é apagado ao fim dela.

## Arquivos desta entrega

- `METODO.md` — o método (relógios, frio/morna, checkpoints, limitadores).
- `medir.mjs` — entrada CLI; `medir-nucleo.mjs` — parte pura e amostragem;
  `rodada-generica.mjs` — rodada do contrato; `medir-summa.mjs` — adaptador
  CDP da Summa publicada; `medir-sessao.mjs` — sessão/CLI/tamanhos.
- `medir.test.mjs` — 11 testes (estatística, JSON do contrato, árvore de
  processos com tabela falsa nomeada, footprint, marcas `summa:*`, runtime
  temporário, executável do `.app`).
- `resultados/summa-1.5.3-oficial.json` (+`.jsonl`) — amostras da medição oficial.
- `resultados/summa-1.5.3.json` — amostras da ferramenta comum no `.app`.
