# Base para a fase 2 — macOS (Electron v1.5.3 vs porte Tauri)

Medição comparativa de **tempo de abertura**, **memória usada** (`footprint` físico e RSS) e **tempo de troca de tela** entre o Summa Electron **v1.5.3** (referência somente leitura) e o porte **Tauri** (`summa-nativo/fase-1`), na mesma máquina macOS, com dados sintéticos e sem nenhuma mudança de código.

**Status da tarefa:** entregue (macOS). Nenhuma regra de paridade foi alterada e nenhum item do `PARIDADE.md` foi fechado.

---

## Resumo executivo

| Métrica | Electron v1.5.3 (mediana) | Porte Tauri (mediana) | Diferença (Tauri vs 1.5.3) | Amostras |
|---|---:|---:|---:|---:|
| Abertura: `spawn` -> primeira pintura | 892 ms | 2135 ms | +1243 ms (+139,3% / 2,39x) | n = 7 |
| Abertura: `spawn` -> 1ª página PDF | 947 ms | 2144 ms | +1197 ms (+126,4% / 2,26x) | n = 7 |
| Memória ociosa (10 s) — `footprint` | 239,8 MB | 187,7 MB | -52,1 MB (-21,7%) | n = 7 |
| Memória ociosa (10 s) — RSS | 593,4 MB | 353,0 MB | -240,4 MB (-40,5%) | n = 7 |
| Memória pós-trocas (após 3 ciclos) — `footprint` | 434,8 MB | 364,2 MB | -70,6 MB (-16,2%) | n = 7 |
| Memória pós-trocas (após 3 ciclos) — RSS | 954,3 MB | 642,5 MB | -311,9 MB (-32,7%) | n = 7 |
| Troca de aba: Estudo -> Caderno | 22,0 ms | 29,2 ms | +7,3 ms (+33,0%) | n = 21 |
| Troca de aba: Caderno -> Livros | 27,6 ms | 20,2 ms | -7,4 ms (-26,7%) | n = 21 |
| Troca de aba: Livros -> GeoGebra | 37,0 ms | 43,2 ms | +6,2 ms (+16,9%) | n = 21 |
| Troca de aba: GeoGebra -> Caderno | 18,3 ms | 22,6 ms | +4,4 ms (+23,8%) | n = 21 |
| Troca de aba: Caderno -> Estudo (Medida A) | 43,8 ms | 29,1 ms | -14,7 ms (-33,6%) | n = 21 |
| Troca de matéria: Medida A -> Medida B (PDF 20 p.) | 87,2 ms | 117,4 ms | +30,2 ms (+34,6%) | n = 21 |
| Troca de matéria: Medida B -> Medida A | 77,1 ms | 110,0 ms | +32,9 ms (+42,7%) | n = 21 |

Leitura direta dos números:
- **Memória:** o porte Tauri usa **21,7% menos `footprint` físico** em repouso (187,7 MB vs 239,8 MB) e **16,2% menos `footprint`** após percorrer todas as abas e alternar entre matérias com PDF de 20 páginas (364,2 MB vs 434,8 MB). A economia vem sobretudo do processo principal (`tauri-main` 35,0 MB vs `electron-main` 99,0 MB) e da GPU (`WebKit.GPU` 13,0 MB vs `electron-gpu` 27,0 MB), parcialmente compensada pelo processo de conteúdo (`WebKit.WebContent` 135,0 MB vs `electron-renderer` 106,0 MB).
- **Abertura:** o porte Tauri leva **2,39x mais tempo** até a primeira pintura (2135 ms vs 892 ms) e **2,26x mais tempo** até a primeira página de PDF (2144 ms vs 947 ms).
- **Troca de tela:** nas trocas de aba simples, os dois ficam na casa de 18–44 ms (Tauri mais rápido em `Caderno -> Livros`, `Caderno -> Estudo` e na primeira montagem fria de `Estudo -> Caderno`: 52,3 ms vs 101,2 ms; Electron mais rápido em `Livros -> GeoGebra` e `GeoGebra -> Caderno`). Nas trocas de matéria com recarga de PDFs (`Curso A <-> B`), o Electron foi ~30–33 ms mais rápido (77–87 ms vs 110–117 ms).

---

## Ambiente e builds medidos

| Item | Valor |
|---|---|
| Sistema operacional | macOS 26.6.2 (Build `25G83`) |
| Hardware | Apple M4 Pro (Virtual), 12 vCPUs, 16 GiB RAM |
| Node.js | `v24.21.0` |
| Rust / Cargo | `rustc 1.99.0` (`b940084d7`) |
| Electron (v1.5.3) | `45.6.1` |
| Referência Electron | `FariaDev/summa` tag `v1.5.3` (commit `c9f15cf8`, cópia somente leitura em diretório temporário) |
| Porte Tauri | `FariaDev/Experimentos` base `summa-nativo/fase-1` (commit `fd7790e5`), build release (`Summa.app`) sem alteração de código |
| Janela | 1100 x 700 px (`x=40, y=50`), tema claro, sem rede externa |

---

## Metodologia

Seguindo `summa-nativo/medidas/METODO.md`:

1. **Dados sintéticos e isolamento total:** cada execução cria diretórios temporários isolados (`HOME`, `TMPDIR`, `runtime` e `userData`) com 2 matérias sintéticas (`MedidaA` com 2 PDFs de 1 página e `MedidaB` com 1 PDF de 20 páginas gerado em memória), `releaseNotesSeen: "1.5.3"`, e `fake-opencode` para não depender de rede nem de processos externos reais.
2. **Intercalação e aquecimento:** em ambas as fases foi executada **1 rodada de aquecimento** por alvo (descartada) seguida de **7 rodadas medidas intercaladas** (rodadas ímpares: Tauri -> Electron; rodadas pares: Electron -> Tauri) para diluir variações de carga da VM.
3. **Fase A (abertura + memória ociosa):**
   - **Abertura:** tempo medido do `spawn` do binário até os marcadores `summa:first-paint` (`primeira_pintura`) e `summa:pdf-page-rendered` (`primeira_pagina_pdf`). No Tauri, via ponte `SUMMA_NATIVO_MEDIR=1`; no Electron v1.5.3, via instrumentação externa somente-leitura no `preload` da cópia em `/tmp` expondo os mesmos eventos `summa:first-paint` e `summa:pdf-page-rendered`.
   - **Memória ociosa:** após 10 s de estabilização depois do carregamento da 1ª página PDF, soma da árvore completa de processos do app (`footprint` físico via `/usr/bin/footprint` como métrica principal; RSS via `ps` como métrica secundária). No Tauri, inclui o processo principal + `com.apple.WebKit.GPU`, `com.apple.WebKit.Networking` e `com.apple.WebKit.WebContent` atribuídos à execução.
4. **Fase B (troca de tela + memória pós-trocas):**
   - Ferramenta nativa em Swift usando cliques reais de mouse (`CGEvent`) sobre os controles da árvore de acessibilidade do macOS (`AXUIElement`) e medição até o estado de destino assentar (`AXSelected=1` nas abas; título/seletor do PDF atualizado nas trocas de matéria).
   - No Electron v1.5.3, a Fase B usa `--force-renderer-accessibility` exclusivamente para expor os mesmos controles AX que o WebKit/Tauri já expõe nativamente (a Fase A rodou sem essa flag).
   - Cada uma das 7 rodadas executa **3 ciclos completos** das 7 transições (total de **21 amostras válidas** por transição e por alvo; taxa de sucesso 147/147 em ambos).
   - 2 s após o 3º ciclo, coleta-se o checkpoint de **memória pós-trocas** (`footprint` e RSS).

---

## Fase A — Tempo de abertura (n = 7 rodadas intercaladas)

| Métrica | Alvo | Mediana | Média | p25 – p75 | Mín – Máx |
|---|---|---:|---:|---:|---:|
| `spawn` -> primeira pintura | Electron v1.5.3 | **892 ms** | 893,6 ms | 851,0 – 953,5 ms | 770 – 984 ms |
| `spawn` -> primeira pintura | Porte Tauri | **2135 ms** | 2128,9 ms | 2023,5 – 2206,0 ms | 1998 – 2310 ms |
| `spawn` -> 1ª página PDF | Electron v1.5.3 | **947 ms** | 944,0 ms | 940,5 – 993,5 ms | 774 – 1019 ms |
| `spawn` -> 1ª página PDF | Porte Tauri | **2144 ms** | 2137,3 ms | 2032,0 – 2214,5 ms | 2005 – 2319 ms |

Referência interna do Electron v1.5.3 (`summa:main-boot` interno):
- `main-boot -> interactive`: mediana **695 ms** (p25–p75: 688,0 – 723,5 ms; mín–máx: 660 – 864 ms).
- `main-boot -> first-paint`: mediana **823 ms** (p25–p75: 775,0 – 877,5 ms; mín–máx: 702 – 906 ms).

---

## Fase A e B — Memória usada (`footprint` físico e RSS, n = 7)

### Totais da árvore de processos

| Checkpoint | Métrica | Alvo | Mediana | Média | p25 – p75 | Mín – Máx |
|---|---|---|---:|---:|---:|---:|
| Ocioso (10 s pós-PDF) | `footprint` | Electron v1.5.3 | **239,8 MB** | 238,0 MB | 235,4 – 239,9 MB | 233,8 – 241,8 MB |
| Ocioso (10 s pós-PDF) | `footprint` | Porte Tauri | **187,7 MB** | 188,2 MB | 187,1 – 189,6 MB | 185,8 – 190,7 MB |
| Ocioso (10 s pós-PDF) | RSS | Electron v1.5.3 | **593,4 MB** | 592,4 MB | 589,9 – 595,2 MB | 586,5 – 596,4 MB |
| Ocioso (10 s pós-PDF) | RSS | Porte Tauri | **353,0 MB** | 354,4 MB | 352,7 – 355,1 MB | 352,3 – 360,2 MB |
| Pós-trocas (após 3 ciclos) | `footprint` | Electron v1.5.3 | **434,8 MB** | 436,6 MB | 433,9 – 438,4 MB | 432,8 – 444,4 MB |
| Pós-trocas (após 3 ciclos) | `footprint` | Porte Tauri | **364,2 MB** | 362,8 MB | 356,7 – 367,3 MB | 355,0 – 372,0 MB |
| Pós-trocas (após 3 ciclos) | RSS | Electron v1.5.3 | **954,3 MB** | 956,1 MB | 954,1 – 958,7 MB | 951,5 – 961,3 MB |
| Pós-trocas (após 3 ciclos) | RSS | Porte Tauri | **642,5 MB** | 642,1 MB | 638,7 – 645,4 MB | 634,8 – 649,6 MB |

### Quebra por processo no estado ocioso (mediana, n = 7)

| Alvo | Processo | `footprint` mediana (mín – máx) | RSS mediana (mín – máx) |
|---|---|---:|---:|
| Porte Tauri (4 proc.) | `tauri-main` | 35,0 MB (34,0 – 35,0) | 113,1 MB (113,1 – 113,5) |
| Porte Tauri | `WebKit.GPU` | 13,0 MB (13,0 – 13,0) | 37,8 MB (37,3 – 38,0) |
| Porte Tauri | `WebKit.Networking` | 5,7 MB (5,5 – 5,8) | 22,8 MB (22,5 – 23,1) |
| Porte Tauri | `WebKit.WebContent` | 135,0 MB (132,0 – 137,0) | 179,3 MB (178,6 – 186,6) |
| Electron v1.5.3 (4 proc.) | `electron-main` | 99,0 MB (98,0 – 100,0) | 250,6 MB (249,7 – 251,3) |
| Electron v1.5.3 | `electron-gpu` | 27,0 MB (27,0 – 28,0) | 85,0 MB (83,9 – 87,2) |
| Electron v1.5.3 | `electron-utility` | 6,8 MB (6,8 – 6,9) | 47,3 MB (47,3 – 47,3) |
| Electron v1.5.3 | `electron-renderer` | 106,0 MB (101,0 – 108,0) | 210,6 MB (205,1 – 212,5) |

---

## Fase B — Tempo para trocar de tela (n = 21 por transição; 7 rodadas x 3 ciclos)

### Consolidado (todos os ciclos, n = 21)

| Transição | Electron v1.5.3 med (p25–p75 / mín–máx) | Porte Tauri med (p25–p75 / mín–máx) | Delta (Tauri - 1.5.3) |
|---|---:|---:|---:|
| `Estudo -> Caderno` | **22,0 ms** (19,5–95,1 / 15,0–105,1) | **29,2 ms** (16,6–48,7 / 10,4–62,3) | +7,3 ms |
| `Caderno -> Livros` | **27,6 ms** (22,5–29,5 / 17,7–35,7) | **20,2 ms** (16,5–23,1 / 14,8–38,6) | -7,4 ms |
| `Livros -> GeoGebra` | **37,0 ms** (32,5–39,6 / 28,2–46,5) | **43,2 ms** (36,9–71,9 / 16,5–83,9) | +6,2 ms |
| `GeoGebra -> Caderno` | **18,3 ms** (15,5–24,4 / 11,3–32,6) | **22,6 ms** (13,4–28,9 / 10,0–48,1) | +4,4 ms |
| `Caderno -> Estudo (Medida A)` | **43,8 ms** (22,2–48,7 / 19,4–53,9) | **29,1 ms** (26,2–30,8 / 21,3–147,5) | -14,7 ms |
| `Curso (Medida A -> Medida B)` | **87,2 ms** (81,4–89,8 / 73,1–126,9) | **117,4 ms** (109,1–130,5 / 99,6–149,1) | +30,2 ms |
| `Curso (Medida B -> Medida A)` | **77,1 ms** (75,5–78,4 / 68,0–91,1) | **110,0 ms** (105,5–114,1 / 99,3–213,9) | +32,9 ms |

### Separação 1ª visita (fria, n = 7) vs visitas seguintes (quentes, n = 14)

| Transição | Electron fria / quente (mediana) | Tauri fria / quente (mediana) |
|---|---:|---:|
| `Estudo -> Caderno` | 101,2 ms / 20,1 ms | 52,3 ms / 22,6 ms |
| `Caderno -> Livros` | 27,4 ms / 28,2 ms | 20,4 ms / 19,3 ms |
| `Livros -> GeoGebra` | 39,0 ms / 36,3 ms | 43,2 ms / 53,5 ms |
| `GeoGebra -> Caderno` | 22,7 ms / 18,3 ms | 28,9 ms / 21,3 ms |
| `Caderno -> Estudo (Medida A)` | 43,8 ms / 36,9 ms | 33,1 ms / 27,4 ms |
| `Curso (Medida A -> Medida B)` | 89,8 ms / 84,4 ms | 133,2 ms / 111,0 ms |
| `Curso (Medida B -> Medida A)` | 77,5 ms / 77,0 ms | 108,6 ms / 110,3 ms |

Destaque: a distribuição bimodal em `Estudo -> Caderno` no Electron (p75 = 95,1 ms) vem da primeira montagem fria da aba Caderno (101,2 ms); nas visitas quentes, ambos convergem para ~20–23 ms.

---

## Limitações, ressalvas e o que ficou aberto

- **Cache quente de disco:** não foi executado `sudo purge` entre rodadas (conforme previsto em `summa-nativo/medidas/METODO.md`); os tempos de abertura representam abertura com cache quente do sistema operacional.
- **VM compartilhada:** os testes rodaram em VM macOS compartilhada; o efeito de ruído foi mitigado com 1 aquecimento + 7 rodadas intercaladas e apresentação de mediana + p25–p75.
- **Ponto final da troca de tela via AX:** a medição de troca mede do clique `CGEvent` até o estado selecionado/título assentar na árvore de acessibilidade macOS (não captura latência adicional de rasterização de compositor após o estado AX mudar). Na Fase B, o Electron usou `--force-renderer-accessibility` para expor os controles AX de forma equivalente ao WebKit/Tauri.
- **Escopo restrito ao macOS:** medições de Linux e Windows pertencem a outras sessões dedicadas; `devin/relatorios/RESUMO.md` será consolidado pela orquestradora ao final.
- **Nenhuma mudança de código:** o repositório `FariaDev/summa` não foi alterado; a branch `summa-nativo/fase-1` não foi tocada; nenhum PR, issue ou comentário foi criado.
