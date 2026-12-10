# Resultado — memória retida pós-rolagem (Fase 1, Etapa A.1)

Método: [../medidas/METODO.md](../medidas/METODO.md). Antes:
[RESULTADO-MEDICAO.md](RESULTADO-MEDICAO.md) (fase 0). Amostras brutas da
remedição em `../medidas/resultados/tauri-fase1-memoria.json`. Dia: 10/dez,
mesmo Mac (8 núcleos, AC), mesmo PDF sintético de 1000 páginas.

## Veredito

A retenção morava, em ordem: **(1) superfícies gráficas dos canvases
retidos** dentro do teto legal de 12 (≈47,5 Mpx a DPR 2 — o teto de
contagem não limitava bytes), **(2) heap do WebContent/JSC inflado pelo
churn** de 1000 renders com camada de texto (descartado/não descartado
pelos levers abaixo). Os caches internos do pdf.js (operadores/fontes)
foram medidos e **não** são o dono neste documento: `page.cleanup()` ao
descarte moveu 2 MB. O platô pós-rolagem **não decai** (plano de +2 s a
+48 s): é retenção de superfícies vivas nos canvases mantidos + heap em
patamar, não lixo aguardando GC.

Correção aplicada em `src/leitor.js`: orçamento de pixels retidos
(20 Mpx, banda incluída), zeramento do backing do canvas ao descartar e
guarda de geração por elemento anti-render-atrasado — o padrão do
`releasePageCanvas`/`evictPages` da Summa, com o orçamento apertado
(ver "Correção"). **Pós-rolagem caiu de 638,1 para 537,8 MB (−100,3 MB,
−15,7%, n=7, faixas quase disjuntas)**, com partida e rolagem intactas.

## Método desta etapa

- Diagnóstico: sonda própria (`footprint` completo por PID + breakdown
  por categoria do WebContent) no binário da fase 0 e em variantes com
  toggles por env num build diagnóstico descartável (removido depois).
  Cada variante: 1 corrida de rolagem completa + checkpoints em
  +2 s/+12 s (base e texto-off repetidas). n pequeno de propósito: o
  sinal por categoria é determinístico (ver abaixo); a manchete é a
  remedição n=7.
- Remedição oficial: sessão principal de 7 rodadas pela trava
  (`comum/pesado.sh node medidas/medir.mjs --alvo tauri --exe <…/Summa
  Nativo Tauri.app> --runs 7 --saida
  medidas/resultados/tauri-fase1-memoria.json`): **7 válidas,
  0 inválidas**, `cargaVariou: false`, carga de 1 min 2,66–3,78 por
  rodada. Sonda idle `--sem-rolar --runs 3 --aquecimentos 1` (mesmo
  desenho da fase 0; saída temporária em `/tmp/`): 3 válidas + 1
  excluída por `cargaAlta` (7,36). Disco livre: 26 GB na abertura.
  Tudo partida morna com aquecimento, como na fase 0.

## Diagnóstico: quando sobe, onde mora

Série temporal (sonda no binário da fase 0, 1 corrida): o footprint do
WebContent sai de ~534 MB a 0,4 s da rolagem, explode para **1,4–2,0 GB
no meio da rolagem** (RSS só 207–422 MB) e colapsa para ~595 MB ao fim,
**plano de +2 s a +48 s** (660–665 MB no total, sem decaimento). Ou
seja: o pico do meio é transitório de superfícies em churn (liberado ao
parar); a retenção é o platô.

Breakdown do `footprint` do WebContent (dirty, MB), idle assentado
(+15 s sem rolar) × pós-rolagem da fase 0 (+12 s, mediana de 2 corridas
base: `base1`/`base2`):

| Categoria | Idle | Pós (fase 0) | Δ |
|---|---|---|---|
| Graphics (superfícies) | 89 | **310** (310 nas 3 corridas) | **+221** |
| WebKit Malloc (heap JSC+malloc) | 213 | 214–228 | +1…+15 |
| Resto | ~14 | ~14 | ~0 |
| **Headline WebContent** | **316** | **538–553** | **+222…+237** |

As superfícies retidas são exatamente os canvases que o leitor mantém:
contador do diagnóstico no fim da rolagem: 14 páginas pintadas
(banda 3 + vizinhas + retidas), **47.483.352 px** a DPR 2
(3,39 Mpx/página × 4 B ≈ 12,9 MB crus/página). O gráfico sujo escala
com esses pixels a ~5 B/px (ver experimentos). No idle, só a banda
fica (10,2 Mpx) e o gráfico sujo é 89 MB.

## Experimentos (1 corrida cada, salvo nota; pós +12 s)

Build diagnóstico com flags `zero|cleanup|texto-off|dpr1|teto0|teto3|pix40`
(via `SUMMA_NATIVO_MEMDIAG`, removido no build final). Dirty MB do
WebContent; "total" é a soma da sessão (4 PIDs) no checkpoint +12 s.

| Variante | Px retidos | Graphics sujo | Malloc sujo | Total sessão | Rolagem |
|---|---|---|---|---|---|
| Idle (sem rolar) | ~10,2 M | 89 | 213 | 380 | — |
| Base fase 0 (×2) | 47,48 M | **310** (×3 corridas) | 214 / 228 | 619 / 635 | 36,1 s |
| `teto0` | 10,17 M | 126 | 319 | 536 | 35,4 s |
| `zero` | 47,48 M | 310 | 318 | 727 | 35,5 s |
| `cleanup` | 47,48 M | 310 | 212 | 620 | 36,3 s |
| `texto-off` (×2) | 47,48 M | 231 / 218 | **103 / 101** | 422 / 409 | 35,3 s |
| `dpr1` | 11,88 M | 105 | 325 | 527 | 35,7 s |
| `zero,cleanup,pix40` (paridade Summa) | 44,09 M | 297 | 306 | 702 | 35,5 s |
| `zero,cleanup,teto3` | 16,96 M | 179 | 318 | 593 | 35,6 s |
| **Final (orçamento 20 Mpx + zero + geração)** | ~20 M | **192** | 255 | **548** | 35,4 s |

Pico transitório no meio da rolagem (máx. dos checkpoints): base
2.086–2.185 MB; `zero` 1.624 MB; `teto0` 1.617 MB; **final 1.398 MB**.

Leitura por hipótese:

- **Canvases retidos: CONFIRMADO, é o dono do pós.** Não é vazamento
  além do teto — o teto de 12 é respeitado (14 pintadas = banda +
  retidas dentro do teto). O problema é que 12 canvases a DPR 2 são
  ~190 MB crus de superfície. `teto0` corta o gráfico sujo de
  310 → 126 MB; `dpr1` (mesmas 14 páginas a ¼ dos pixels) corta para
  105 MB. Superfícies ∝ pixels retidos, ~5 B/px sujo medido.
- **Zerar backing ao descartar (`zero`): NEUTRO NO PÓS, BOM NO MEIO.**
  Pós +12 s idêntico (310 MB gráficos; os descartados já são
  `reclaimable`, que não entram no headline — ficam ~2,1 GB mapeados
  reclaimable nas 4 variantes), mas o pico transitório do meio da
  rolagem cai ~25% (2,09 → 1,62 GB): a superfície descartada sai de
  dirty mais cedo. É o comportamento que a Summa já tinha
  (`releasePageCanvas`) e aqui ele só aparece no transitório porque o
  WKWebView devolve o resto ao kernel ao parar.
- **Caches pdf.js (`cleanup`): SEM EFEITO neste documento** (malloc
  212 vs 214 MB da base; gráfico idêntico). Faz sentido: o sintético
  tem 716 KB, ~40 ops/página e nenhuma imagem — os `operatorList`
  cacheados das 1000 páginas são dezenas de MB no máximo e o
  `page.cleanup()` (main + worker) não moveu a agulha. **Não aplicado**
  pela regra "confirme com evidência antes": custo de reparse ao
  revisitar sem benefício medido. Para PDF com imagens, o cache de
  imagens decodificadas do worker é outro dono possível — não medido
  aqui (sintético sem imagens), fica aberto abaixo.
- **Camadas de texto: METADE DO MALLOC PÓS.** `texto-off` ×2 derruba o
  malloc sujo de ~220 para ~102 MB e o total da sessão de ~625 para
  ~415 MB. É churn: 1000 `TextLayer` + `getTextContent` criados e
  descartados deixam o heap JSC no patamar alto (high-water), que não
  decai em 48 s. Não é corrigível sem perder seleção/busca — a camada
  só existe nas páginas pintadas, como na Summa. Fica como custo
  inerente do desenho no WKWebView, registrado, não creditado à
  correção.
- **Ruído do malloc:** corridas "agressivas em descarte" (`teto0`,
  `zero`, `dpr1`, combos) mostram malloc 306–325 MB; família base
  212–228 MB. Sem padrão mecânico limpo (não reproduz por flag);
  tratado como variância de sessão/pressão — é por ela que a manchete
  é a mediana n=7, não as corridas únicas acima.

## Correção aplicada (`src/leitor.js`)

1. **Orçamento de pixels retidos**: banda e vizinhas contam primeiro;
   fora da banda, retém da mais perto para a mais longe enquanto
   `retidos ≤ 12 + banda` **e** `pixels ≤ 20 Mpx`
   (`ORCAMENTO_PIXELS_RETIDOS`). A forma é a da Summa
   (`PDF_MAX_RETAINED_PIXELS`); o valor não: 40 Mpx da Summa, medido,
   retém 44,09 Mpx aqui e economiza só ~13 MB de gráfico sujo
   (297 vs 310) — porque o teto de contagem a DPR 2 já fica perto dos
   40 Mpx. 20 Mpx ≈ 80 MB crus de superfície no teto e, no experimento
   `teto3` (16,96 Mpx medidos), não muda a rolagem (35,6 s vs 36,1 s).
2. **Zerar backing ao descartar** (`canvas.width/height = 0` antes de
   soltar o nó) + **cancelar a tarefa**: corta o pico transitório.
3. **Guarda de geração por elemento** (`_renderGen`, padrão Summa):
   descarte em voo não "ressuscita" página sem canvas nem instala
   camada atrasada; canvas não instalado é zerado no `finally`; o
   `tarefas.delete` só apaga a tarefa dona.

Não entrou: `page.cleanup()` (nil medido, acima), desligar texto
(feature), teto de DPR (fere nitidez; o orçamento já limita bytes).

## Remedição (mesma ferramenta e método da fase 0)

Medianas; MB decimal de footprint somado. Sessão principal n=7
(1 aquecimento: pós 534 MB — sem outlier de aquecimento) + sonda idle
n=3 válidas.

| Medida | Tauri fase 0 | **Tauri fase 1 (fix)** | Summa 1.5.3 |
|---|---|---|---|
| spawn → 1ª pintura | 443 ms [435–458] | **438 ms [435–459]** | 1133 ms |
| spawn → 1ª página | 543 ms [536–559] | **540 ms [534–561]** | 1171 ms |
| Rolagem 1000 pp. | 36,1 s [36,07–36,24] | **35,5 s [35,42–35,59]** | 69,8 s (driver dif.) |
| CPU na rolagem | 28,7 s [28,4–29,5] | **26,2 s [25,6–26,3]** | 74,1 s |
| Pós-rolagem footprint | 638,1 MB [616,5–653,5] | **537,8 MB [530,7–616,5]** | 804,9 MB [789,5–821,3] |
| Retenção (pós − idle¹) | +389,2 MB | **+157,0 / +294,0 MB²** | +351,1 MB |
| "Parado" da sessão principal³ | 1727,7 MB [1494,9–1954,1] | **1277,1 MB [1211,7–1385,8]** | 455,9 MB (idle real) |

¹ Pela conta da fase 0: mediana do pós (sessão principal) − mediana do
idle da sonda `--sem-rolar`.
² Ver bimodalidade do idle abaixo: +157,0 MB com a mediana da sonda
fase 1 (380,8 MB); **+294,0 MB contra o estado baixo do idle**
(243,8 MB, o mesmo estado que a fase 0 sorteou nas 3 rodadas).
A queda material robusta é a do pós direto: **−100,3 MB (−15,7%)**,
ordem de grandeza acima do piso de ruído de ~5% — e se repete na
retenção nas duas leituras (−232 MB / −95 MB).
³ Artefato conhecido (checkpoint de 10 s cai no meio da rolagem
automática): não é idle. A queda de −450 MB nele é o efeito do
zeramento no pico transitório, coerente com a sonda ("Pico
transitório" acima).

**Achado de método — idle bimodal.** As rodadas da sonda idle da fase 1
(o mesmo binário, código de idle intocado pelo fix) alternam o
WebContent entre **186 MB e 325 MB** em rodadas consecutivas
(totais 243,8 / 380,8 MB; aquecimento 289 MB no meio). A sonda da fase 0
tirou 3× o estado baixo (249,0 MB [246,8–250,1] apertado) — por isso a
retenção "+389 MB" da fase 0 carrega a escolha do estado. Quem repetir
deve usar n maior de idle e reportar os dois estados; o pós-rolagem
não mostra bimodalidade tão limpa (531–617 MB nas 7 rodadas).

## Provas de que a fatia segue de pé

- Rolagem automática completa nas 7 rodadas da sessão oficial
  (`rolagem_fim` nas 7; 35,5 s) e nas sondas.
- Salto impressa 700 = física 710 e busca 1 de 3 recapturados nos dois
  temas e conferidos olhando: `capturas/leitor-700-claro.png`,
  `capturas/leitor-700-escuro.png` (barra "física 710 de 1000 ·
  impressa 700"), `capturas/busca-claro.png`,
  `capturas/busca-escuro.png` (contador "1 de 3", física 13).
  Comportamento visível não mudou; as fotos foram refeitas porque o
  leitor mudou.
- `npm test` 13/13 (calço + ponte do Bend); `node --check` limpo no
  leitor. Build release refeito pela trava; o `.app` medido é o
  final, sem flags de diagnóstico (a env de diagnóstico saiu do Rust
  e do JS).

## O que continua aberto

- **Malloc/heap pós-churn (~100 MB sobre o idle)**: criar/descartar
  1000 camadas de texto deixa o heap JSC no patamar. Sem API de GC no
  WKWebView; é o custo do desenho (a Summa no Chromium retém análogo).
  Atacar exigiria reduzir churn (ex.: camada só na viewport estrita —
  a banda já é ±1/+2; ganho não medido, não tentado).
- **Idle bimodal do método** (acima): 186 ↔ 325 MB no WebContent entre
  rodadas. Mecanismo não isolado (provável devolução de páginas do heap
  ao SO sob pressão variável); contamina qualquer retenção calculada
  por diferença de medianas entre sessões.
- **`reclaimable` gráfico ~2,1 GB pós-rolagem**: superfícies
  descartadas seguem mapeadas como reclaimable (não entram no
  footprint; o kernel purga sob pressão — cai para ~370 MB em ~45 s na
  sonda da fase 0). Zerar não desmapeia no WKWebView. Risco real é de
  pressão durante a rolagem, mitigado pelo zeramento no transitório.
- **PDF com imagens**: `page.cleanup()` foi nil no sintético sem
  imagens; o `globalImageCache` do worker pode reter imagens
  decodificadas por página em PDFs reais. Não medido (só o sintético
  é permitido); se a fatia crescer para PDFs reais, reavaliar.
- **Custo da repintura ao voltar** com orçamento menor: páginas além
  de ~20 Mpx retidos repintam ao revisitar. A rolagem automática
  (só para frente) não degrada; scroll-back interativo largo não foi
  cronometrado — é o preço trocado, assumido e limitado pela banda
  sempre pintada.
