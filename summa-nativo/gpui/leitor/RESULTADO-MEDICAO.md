# Resultado da medição — GPUI (leitor) vs Summa 1.5.3 e Tauri 2 (ferramenta comum)

Método: [../../medidas/METODO.md](../../medidas/METODO.md). Linhas de base:
[../../medidas/RESULTADOS.md](../../medidas/RESULTADOS.md) (Summa 1.5.3) e
[../../tauri/RESULTADO-MEDICAO.md](../../tauri/RESULTADO-MEDICAO.md) (Tauri).
Amostras brutas desta sessão em
`../../medidas/resultados/gpui.json` (commitado); a sonda idle complementar
ficou em `/tmp/gpui-sem-rolar.json` (temporária, não commitada), citada aqui
só pelos números do checkpoint parado.

Binário medido: o release do protótipo em
`~/Library/Caches/summa-nativo/target-gpui/release/leitor-demo`
(26.290.288 bytes). Ele estava com mtime das 19:17:33, **anterior** ao commit
`27774a1` (19:22:24), então foi refeito pela trava antes de medir
(`cargo build --release` recompilou só a crate do leitor sobre as deps já
cacheadas, 5,25 s; mtime novo 19:23:54, mesmo tamanho em bytes).

Comando (o do contrato, conferido no cabeçalho de `medir.mjs`):

```sh
summa-nativo/comum/pesado.sh node summa-nativo/medidas/medir.mjs \
  --alvo gpui \
  --exe "$HOME/Library/Caches/summa-nativo/target-gpui/release/leitor-demo" \
  --runs 7 --saida summa-nativo/medidas/resultados/gpui.json
```

PDF sintético de 1000 páginas já existente em `/tmp/summa-nativo-1000.pdf`
(não regenerado). Sessão pela trava pesada: **1 aquecimento + 7 medidas,
0 inválidas**, `cargaVariou: false`. Janela visível (spawn direto do
binário), AC, 8 núcleos. Nenhuma rodada invalidou por
sem-primeira-pintura/sem-primeira-página nos 12 lançamentos das duas
sessões: a ativação no lançamento bastou (não há chamada explícita de
ativação no `main.rs` — vem do `open_window` do gpui-kit; o fato observado
é que a pintura chegou em todas: medidas em 156–179 ms, aquecimentos em
209 ms e 986 ms, este logo após o rebuild).

Máquina durante a sessão (registrado por rodada no JSON): carga de 1 min
entre 2,52 e 3,36 na abertura (fundo moderado; `topCpuForaDoAlvo` típico:
WindowServer ~40–47% e Google Drive ~35–44%). Disco livre na abertura:
29,0 GB. Nada disto é partida fria (sem `purge`, ver METODO.md): é partida
morna, com aquecimento descartado (pintura 986 ms, página 3009 ms na 1ª
subida logo após o build). A primeira morna medida não foi outlier na
pintura (170 ms).

## Tabela lado a lado (ferramenta comum, medianas salvo nota)

Memória em MB decimal (KB/1000) e tempo em ms, como nos RESULTADOS das
bases. GPUI: sessão principal de 7 rodadas (19:24:49–19:30:03); o "parado"
vem da sonda `--sem-rolar` (ver artefato abaixo).

| Medida | GPUI (leitor) | Tauri 2 | Summa 1.5.3 | O que limita (evidência) |
|---|---|---|---|---|
| `spawn` → 1ª pintura | **160 ms** [156–173], n=7 | 443 ms [435–458], n=7 | 1133 ms [1112–1247], n=7 | GPUI: subir o binário único de 26 MB + 1ª janela. Um só processo (por PID nos dois checkpoints). Faixas disjuntas |
| `spawn` → 1ª página do PDF de 1000 pp. | 2180 ms [645–2223], n=7 (bimodal, ver abaixo) | 543 ms [536–559], n=7 | 1171 ms [1148–1285], n=7 | Serialização raster × extração de texto sob o mesmo `Mutex` (hayro não é `Sync`): a extração das 1000 pp. (~2 s) vence a corrida em 5/7 rodadas; quando o raster vence, a página sai em 354–645 ms |
| pintura → 1ª página (por rodada) | 2019 ms [475–2053] | 101 ms [100–101] | 36 ms [25–50] | Não é o mesmo caminho interno (ressalva do Tauri vale aqui também): no GPUI, pintura→página é a corrida raster×extração |
| Memória parado (idle) — footprint* | 331,8 MB [330,8–331,8], n=3 | 249,0 MB [246,8–250,1], n=3 | 455,9 MB [448,7–459,9], n=7 | Dono único (1 PID) nos três checkpoints da sonda. Índice de texto retido (2,3M glifos) + doc + runtime GPUI — sem decomposição por subsistema (hipótese do README, não medida aqui) |
| Memória parado (idle) — RSS (série, não manchete)* | 374,3 MB [373,4–374,4], n=3 | 437,2 MB [393,8–452,0], n=3 | 768,4 MB [763,5–772,0], n=7 | RSS superconta compartilhado (WebKit/Electron); no GPUI é o mesmo processo do footprint |
| Memória pós-rolagem — footprint | **517,1 MB** [516,1–520,2], n=7 | 638,1 MB [616,5–653,5], n=7 | 804,9 MB [789,5–821,3], n=7 | Retenção pós-passada. Dono único aqui; WebContent no Tauri, renderer na Summa (por PID) |
| Retenção pós-rolagem (pós − idle, footprint) | +185,3 MB (mediana pós − mediana idle*) | +389,2 MB (mediana pos − mediana idle*) | +351,1 MB [329,6–368,5] (por rodada) | Teto de 8 rasterizadas do leitor (~16 MB cada a 1700×2400 BGRA) + pool de texturas do GPUI + arenas do hayro que não devolvem memória ao sistema. Nas amostras, o RSS salta de 374 para ~559 MB já <1 s após o início da rolagem e fica no patamar |
| Rolagem do PDF inteiro | 31,8 s [31,6–33,0], n=7 | 36,1 s [36,07–36,24], n=7 | 69,8 s [68,8–70,5], n=7 | **Drivers diferentes para a Summa** (ver ressalva 2): duração não é comparável como velocidade. GPUI e Tauri usam o mesmo driver do contrato (1 tela/16 ms esperando a tela pintar) e ficam perto do piso contratual de ~28 s (1760 passos × 16 ms) |
| CPU somada na rolagem | **13,1 s** [13,0–14,6] = 41,3% [41,0–44,2] | 28,7 s [28,4–29,5] = 79,7% | 74,1 s [72,9–75,4] = 106,1% | Rasterização sob demanda num núcleo parcial: a parede é dominada pelas pausas de 16 ms do contrato, não por CPU. A CPU é a medida de velocidade comparável entre drivers |
| Memória pós-rolagem — RSS | 560,0 MB [558,5–562,2], n=7 | 528,7 MB [499,7–641,7], n=7 | 1035,3 MB [1025,6–1067,7], n=7 | Série RSS (não manchete), para cruzar com a preliminar (abaixo) |

\* O "parado" do GPUI **não** veio da sessão principal de 7 rodadas — ver
"Artefato do checkpoint parado" abaixo. Veio de uma sonda complementar com
a mesma ferramenta (`--sem-rolar --runs 3 --aquecimentos 1`, saída em
`/tmp/gpui-sem-rolar.json`): 3 válidas, 0 inválidas, nenhuma excluída por
carga alta (cargas 2,91–3,27). A sonda confirma a partida da sessão
principal (pintura: mediana 178 ms, faixa 177–179; página: mediana
2218 ms), e o footprint idle foi idêntico nas 3 medidas e no aquecimento
(330,8–331,8 MB).

### A primeira página é bimodal (não é ruído de carga)

As 10 rodadas medidas das duas sessões se agrupam: 7 saíram a
2147–2234 ms (pintura→página ~2,0 s), 2 saíram a 354 e 645 ms
(pintura→página 176 e 475 ms) e 1 a 1227 ms. É a corrida raster × extração
de texto sob o `Mutex` do motor, já descrita na preliminar do README:
quem chega primeiro ao `Mutex` muda por execução. A mediana (2180 ms) é
o número honesto para o comportamento típico **hoje**, mas ela esconde
que o caminho rápido existe e é competitivo (354 ms < Tauri 543 ms).
Sem separar raster de extração (ou indexar fora do caminho da 1ª página),
a mediana não baixa.

## Artefato do checkpoint parado (ler antes de citar o "parado" da sessão principal)

Na sessão de 7 rodadas com `SUMMA_NATIVO_ROLAR=1`, o checkpoint "parado"
registrou footprint de **523,3 MB** [522,2–531,5] e RSS de 559,9 MB —
praticamente o pós-rolagem (517,1/560,0 MB; retenção "pós − parado" de
−6,1 MB). Isto **não** é memória idle:

- O contrato faz o app rolar sozinho logo depois da 1ª página. A
  ferramenta aguarda 10 s (+3 s de folga) para o checkpoint — ou seja, o
  checkpoint cai a **13 s do início de uma rolagem de 31,8 s**.
- Nas amostras da série (rodada típica), o RSS já está em 558,7 MB a
  0,88 s após a página e em 558,4 MB aos 13 s — o patamar de pós-rolagem
  é atingido menos de 1 s depois que a rolagem começa (subida das
  texturas das primeiras telas + retenção do pool), não é idle.
- O idle de verdade (sonda `--sem-rolar`, app parado 13 s após a página,
  sem rolar) é 331,8 MB de footprint / 374,3 MB de RSS, com dispersão
  ≤0,3%.

A retenção do GPUI (+185,3 MB) é pós − idle de verdade, com o idle da
sonda. É o mesmo artefato documentado na medição do Tauri; com rolagem
de ~32 s ele é menos visível que lá (o "parado" não estoura o pós), mas
é igualmente inválido como idle.

## Preliminar (sonda própria do README) × ferramenta comum

A preliminar (3 execuções por modo, RSS somado por `ps`, "parado" 3 s
após a página no modo sem rolar) e esta sessão concordam em tudo, menos
na duração da rolagem:

| Número | Preliminar | Comum (esta sessão) | Leitura |
|---|---|---|---|
| spawn→pintura | 164 ms (159–1044), n=3 | 160 ms (156–173), n=7 | Concordam. O 1044 da preliminar é a 1ª execução pós-build; o aquecimento descartado desta sessão mediu 986 ms — o mesmo frio |
| spawn→1ª página | 2202 ms (973–3062), n=3; modo rolagem 2263 ms (2154–3116) | 2180 ms (645–2223), n=7; sonda 2218 ms (354–2234), n=3 | Medianas concordam (<1%). Faixa larga nos dois = a mesma corrida raster×extração (bimodalidade acima) |
| spawn→`rolagem_fim` | 76,5 s (75,0–101,9), n=3 | página→fim 31,8 s (31,6–33,0), n=7 (≈34,0 s desde o spawn) | **Divergem 2,3×.** Mesmo driver de contrato nos dois. A preliminar rodou sob builds concorrentes dos outros agentes (o README declara a carga compartilhada); esta sessão, com carga 2,5–3,4 e sem builds. Aqui a rolagem gastou só 13,1 s de CPU em 31,8 s de parede (41%): não é CPU-bound, é o piso de 16 ms/passo (~28 s) + espera curta de raster — sob contenção, essa espera infla. Hipótese consistente; a preliminar não registrou carga nem CPU por rodada para confirmar |
| Mem. parado (RSS) | 365 MB (364,8–365,7), n=3, idle a 3 s | 374,3 MB, n=3, idle a 13 s (sonda) | Concordam (±2,5%); instantes diferentes do checkpoint |
| Mem. pós-rolagem (RSS) | 549 MB (547,7–579,9), n=3 | 560,0 MB (558,5–562,2), n=7 | Concordam (±2%) |

Diferenças de método que explicam o resto: a preliminar somou RSS por
`ps`; a comum usa footprint somado como manchete (aqui, um único PID —
RSS e footprint diferem só pelo que o macOS conta como compartilhado) e
roda sob `nice 10` da trava. A preliminar mediu o binário pré-commit do
mesmo código; esta sessão mediu pós-rebuild do `27774a1`, mesmo tamanho
(26.290.288 bytes). Janela visível nos dois casos.

## Tamanhos

| Artefato | GPUI | Tauri 2 | Summa 1.5.3 |
|---|---|---|---|
| Binário principal | 26.290.288 bytes (solto, sem `.app`) | 15.132.112 bytes (dentro do `.app`) | 51.920 bytes (stub; o grosso está em `Frameworks`) |
| `.app` (`du -sk`×1024) | — (não há pacote) | 15.200.256 bytes | 333.328.384 bytes |
| Instalador `.dmg` | — (não há) | 6.606.111 bytes | 169.017.470 bytes |

O binário do GPUI é 7,9% do `.app` da Summa (12,7× menor), mas 1,7× o
`.app` **inteiro** do Tauri: o GPUI embute o runtime no binário estático,
enquanto o Tauri usa o WebKit do sistema. A comparação de instalado
exige empacotar o GPUI em `.app` (não feito nesta fase); o que está
medido é o executável.

## Veredito (com o piso de ruído do METODO.md)

Diferenças menores que ~5% são empate nesta régua. As diferenças abaixo
estão uma ordem de grandeza acima da dispersão das próprias sessões,
salvo onde indicado:

- **Partida até a pintura:** GPUI vence folgado. 160 × 443 ms do Tauri
  (0,36×) e × 1133 ms da Summa (0,14×), faixas disjuntas nas 7 rodadas.
- **Partida até a 1ª página:** GPUI **perde na mediana** — 2180 ms
  contra 543 ms do Tauri (4,0×) e 1171 ms da Summa (1,9×) — mas a
  distribuição é bimodal: quando o raster vence o `Mutex` (2/10
  lançamentos medidos), sai em 354–645 ms, competitivo com o Tauri.
  O limitador nomeado é a serialização raster×extração, não o motor de
  raster (2,09 ms/página isolado no bench do README). Corrigir isso é
  trabalho de desenho do protótipo, não de runtime.
- **Memória parado (idle):** GPUI fica no meio — 331,8 MB de footprint
  contra 249,0 MB do Tauri (1,33×) e 455,9 MB da Summa (0,73×), faixas
  disjuntas. Um processo só, mas o índice de texto de 1000 páginas e o
  runtime GPUI pesam mais que o baseline WKWebView do Tauri.
- **Memória pós-rolagem:** GPUI termina menor, 517,1 MB contra
  638,1 MB do Tauri (0,81×) e 804,9 MB da Summa (0,64×), faixas
  disjuntas — e reteve menos (+185 MB contra +389/+351 MB): parte do
  ganho é baseline menor (Summa), parte é reter menos (Tauri).
- **CPU de rolagem:** 13,1 s (41%) contra 28,7 s do Tauri (0,46×) e o
  piso de 74,1 s da Summa. O raster do hayro é o mais barato dos três
  por página varrida; a parede (31,8 s) é o piso do contrato, não do app.
- **Tamanho:** executável 26,3 MB — 12,7× menor que o `.app` da Summa,
  mas maior que o `.app` inteiro do Tauri (15,2 MB).

Ressalvas que não mudam o veredito:

1. **Sessões não intercaladas.** Summa (mais cedo no dia), Tauri
   (18:59–19:05) e GPUI (19:24–19:32) em horários distintos. As cargas
   registradas são semelhantes (1 min ~2,5–3,4 no GPUI, ~3–5 nos
   outros dois; `cargaVariou: false` nas três) e as diferenças são de
   2× ou mais onde o veredito afirma vencedor — viés de horário não
   explica o resultado, mas o desenho ideal do METODO.md (A/B/A/B) não
   foi feito.
2. **Rolagem com drivers diferentes.** GPUI/Tauri: o próprio app rola
   1 tela/16 ms esperando cada tela pintar (contrato). Summa
   (adaptador CDP): passada rápida sem esperar cada página — CPU dela
   é piso e duração é do driver. Memória pós-rolagem é comparável nos
   três desenhos.
3. **Checkpoint "parado" da sessão principal é artefato** (meio da
   rolagem, 523,3 MB) — o idle que vale é o da sonda `--sem-rolar`
   (331,8 MB, n=3). Quem repetir a medição do contrato genérico deve
   dirigir a rolagem pela ferramenta ou aceitar checkpoint parado
   inválido quando `SUMMA_NATIVO_ROLAR=1`.
4. **1ª página bimodal:** a mediana de 2180 ms carrega a corrida
   raster×extração; citar só a mediana sem a faixa [645–2223] e os
   casos 354/645 ms esconde o caminho rápido já existente.
5. Sem cache fria (sem `purge`): tudo aqui é partida morna. Um Mac,
   uma janela visível, um zoom, PDF sintético só de texto/vetor.

## Arquivos desta entrega

- `../../medidas/resultados/gpui.json` — amostras brutas da sessão comum
  (aquecimento + 7 rodadas, com carga, por PID e séries RSS/CPU).
- Sonda idle complementar em `/tmp/gpui-sem-rolar.json` (temporária, não
  commitada) — citada acima só pelos números do checkpoint parado.
- `RESULTADO-MEDICAO.md` — este arquivo.
- `README.md` — a seção de medição preliminar permanece como registro
  histórico; os números que valem são os desta medição comum.
