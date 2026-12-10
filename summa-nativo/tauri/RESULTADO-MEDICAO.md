# Resultado da medição — Tauri 2 vs Summa 1.5.3 (ferramenta comum)

Método: [../medidas/METODO.md](../medidas/METODO.md). Linha de base:
[../medidas/RESULTADOS.md](../medidas/RESULTADOS.md) (Summa 1.5.3, ferramenta
comum). Amostras brutas desta sessão em `../medidas/resultados/tauri.json`.

Binário medido: o `.app` release do protótipo, sem recompilar nada:
`~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app`
(executável `summa-nativo-tauri` de 15.132.112 bytes, 10/dez 17:48 — o binário
final, já com o fix de ancoragem do "ir para a página" descrito no README).

Comando (o do contrato, conferido no cabeçalho de `medir.mjs` — flags exatas,
`--exe` aceita o `.app` e resolve o `CFBundleExecutable`):

```sh
summa-nativo/comum/pesado.sh node summa-nativo/medidas/medir.mjs \
  --alvo tauri \
  --exe "$HOME/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app" \
  --runs 7 --saida summa-nativo/medidas/resultados/tauri.json
```

PDF sintético de 1000 páginas já existente em `/tmp/summa-nativo-1000.pdf`
(não regenerado). Sessão pela trava pesada: **1 aquecimento + 7 medidas,
0 inválidas**, `cargaVariou: false`. Janela visível (o `spawn` direto do
binário, como na preliminar e na sessão comum da Summa), AC, 8 núcleos.

Máquina durante a sessão (registrado por rodada no JSON): carga de 1 min entre
3,35 e 5,11 na abertura das rodadas (fundo moderado; `topCpuForaDoAlvo` da
rodada 1: Google Drive 34,5% e WindowServer 32,0%). Disco livre na abertura da
sessão: 35,0 GB. Nada disto é partida fria (sem `purge`, ver METODO.md): é
partida morna, com aquecimento descartado (pintura 718 ms, página 811 ms na
1ª subida). A primeira morna medida não foi outlier (441/541 ms).

## Tabela lado a lado (ferramenta comum, medianas de 7 salvo nota)

Memória em MB decimal (KB/1000) e tempo em ms, como no RESULTADOS.md da base.

| Medida | Tauri 2 | Summa 1.5.3 | O que limita (evidência) |
|---|---|---|---|
| `spawn` → 1ª pintura | **443 ms** [435–458], n=7 | 1133 ms [1112–1247], n=7 | Tauri: subir o binário Rust + 1ª carga do WKWebView. Summa: Electron + boot sequencial main→renderer (breakdown oficial). Faixas não se sobrepõem |
| `spawn` → 1ª página do PDF de 1000 pp. | **543 ms** [536–559], n=7 | 1171 ms [1148–1285], n=7 | idem + parse/render da página 1 (worker do pdf.js nos dois) |
| pintura → 1ª página (por rodada) | 101 ms [100–101] | 36 ms [25–50] | Não é o mesmo caminho interno: no Tauri a pintura sai antes de abrir o PDF; na Summa, `first-paint` sai depois do `interactive`. Os relógios de spawn são comparáveis; este delta intermediário, não |
| Memória parado (idle) — footprint* | **249,0 MB** [246,8–250,1], n=3 | 455,9 MB [448,7–459,9], n=7 | Baseline do runtime. Tauri por PID: WebContent 184–188 MB + processo Rust 41 MB + 2 XPC ~20 MB. Summa: 3 processos Chromium |
| Memória parado (idle) — RSS (série, não manchete)* | 437,2 MB [393,8–452,0], n=3 | 768,4 MB [763,5–772,0], n=7 | RSS superconta compartilhado; incluído só para cruzar com a preliminar (abaixo) |
| Memória pós-rolagem — footprint | **638,1 MB** [616,5–653,5], n=7 | 804,9 MB [789,5–821,3], n=7 | Retenção pós-passada; dono é o WebContent aqui e o renderer na Summa (por PID nos dois JSONs) |
| Retenção pós-rolagem (pós − parado, footprint) | +389,2 MB (mediana pos − mediana idle*) | +351,1 MB [329,6–368,5] (por rodada) | Cache retido do pdf.js/WebKit. O teto de 12 canvases do leitor não segura esta parte — ver por PID abaixo |
| Rolagem do PDF inteiro | 36,1 s [36,07–36,24], n=7 | 69,8 s [68,8–70,5], n=7 | **Drivers diferentes** (ver ressalva 2): duração não é comparável como velocidade do app |
| CPU somada na rolagem | **28,7 s** [28,4–29,5] = 79,7% [78,6–81,5] | 74,1 s [72,9–75,4] = 106,1% [105,8–106,9] | Rasterização das páginas. Tauri espera cada tela pintar; Summa pode cancelar renders na passada rápida — a CPU dela é piso, e mesmo assim é 2,6× a do Tauri |
| Memória pós-rolagem — RSS | 528,7 MB [499,7–641,7], n=7 | 1035,3 MB [1025,6–1067,7], n=7 | Série RSS (não manchete), para cruzar com a preliminar |

\* O "parado" do Tauri **não** veio da sessão principal de 7 rodadas — ver
"Artefato do checkpoint parado" abaixo. Veio de uma sonda complementar com a
mesma ferramenta (`--sem-rolar --runs 3 --aquecimentos 1`, saída em
`/tmp/tauri-sem-rolar.json`, fora do repo): 3 válidas, 2 rodadas excluídas por
`cargaAlta` (carga 9,53 e 8,31 na abertura — pico da outra thread durante a
sonda; o footprint delas foi idêntico ao das válidas). A sonda confirma a
partida da sessão principal (página: mediana 541 ms, faixa 539–552).

## Artefato do checkpoint parado (ler antes de citar o "parado" da sessão principal)

Na sessão de 7 rodadas, o checkpoint "parado" registrou footprint de
**1727,7 MB** [1494,9–1954,1] — maior que o pós-rolagem (638,1 MB). Isto **não**
é memória parado Idle e não deve entrar em nenhuma comparação:

- O contrato genérico faz o app rolar sozinho com `SUMMA_NATIVO_ROLAR=1`
  (`main.js`: rola logo depois de abrir o PDF). A ferramenta aguarda 10 s
  (+3 s de folga) após a 1ª página para o checkpoint — ou seja, o checkpoint
  cai a **13 s do início de uma rolagem de 36 s**, com ~11 s dos ~29 s de CPU
  de rolagem já gastos (amostras RSS/CPU do JSON, rodada a rodada).
- No adaptador da Summa o checkpoint parado vem **antes** de a ferramenta
  dirigir a rolagem por CDP — por isso o "parado" dela é idle de verdade.
- Por PID: o WebContent marca 1,40–1,86 GB de footprint nesse instante e cai
  para 545–565 MB ao fim da rolagem +2 s, enquanto o RSS dele sobe
  (~325 → ~352 MB). É memória transitória de renderização durante a passada,
  liberada no fim — não retenção. A causa interna (o que o `footprint` conta
  ali: superfícies/canvas em voo, páginas comprimidas) não foi isolada aqui;
  o que está provado é o dono (WebContent), o instante (meio da rolagem) e a
  liberação (pós-rolagem).

A retenção do Tauri (+389 MB) é pós − idle de verdade, com o idle da sonda.
Mesmo com `MAX_CANVASES_RETIDOS = 12` no leitor, o WebContent vai de
~186 MB (idle) a ~558 MB (pós): a retenção mora nos caches internos do
pdf.js/WebKit (operadores, fontes, texto), não nos canvases — hipótese, pois
não houve heap snapshot; o dono por PID está medido.

## Preliminar (sonda própria) × ferramenta comum: onde concordam e onde divergem

A preliminar do README (`scripts/medir-preliminar.sh`: 3 partidas + 1 rolagem,
RSS somado, "parado" 2 s após a página) e esta sessão concordam na ordem de
grandeza de tudo e divergem em pontos explicáveis pelo método:

| Número | Preliminar | Comum (esta sessão) | Leitura |
|---|---|---|---|
| spawn→pintura | 423 ms (417–430), n=3 | 443 ms (435–458), n=7 | Concordam (±5%). Comum roda sob `nice 10` da trava (herdado pelo app via spawn) e com outra carga de fundo |
| spawn→1ª página | 530 ms (523–535), n=3 | 543 ms (536–559), n=7 | Concordam (±2,5%). pintura→página ≈100 ms nos dois |
| rolagem (`página`→`rolagem_fim`) | 34,4 s, n=1 | 36,1 s [36,07–36,24], n=7 | Concordam (±5%); preliminar era 1 rodada sob carga 8,8–12,5 |
| Mem. pós-rolagem (RSS) | 523 MB, n=1 (imediato ao fim) | 528,7 MB, n=7 (+2 s) | Concordância forte (<2%) |
| Mem. parado (RSS) | 372 MB (347–424), n=3, idle a 2 s | 437,2 MB (sonda idle a 13 s); 509,2 MB na sessão principal (meio da rolagem) | **Divergem pelo instante do checkpoint**, não pelo app: a 2 s o WebContent ainda não assentou; a 13 s parado de verdade já assentou noutro patamar; a 13 s rolando, é transitório de render |
| Mem. parado (footprint) | não mediu (1 sonda: app 119 MB RSS × 37 MB footprint dirty; WebContent 275 MB RSS) | idle 249,0 MB; meio da rolagem 1727,7 MB (artefato, acima) | RSS soma páginas compartilhadas por processo; footprint é a conta do Monitor de Atividade. A ordem da sonda preliminar é coerente com o idle medido aqui |

Diferenças de método que explicam o resto: preliminar somava RSS do processo +
filhos diretos + WebKit novos; a comum usa footprint somado de todos os
processos (árvore por `ppid` + XPC WebKit atribuídos por PID novo), manchete
em footprint e RSS como série. A preliminar mediu o binário pré-fix de
ancoragem (o README declara que o fix não toca a partida); esta sessão mediu o
binário final das 17:48. Janela visível nos dois casos (spawn direto do
binário) — comparável à sessão comum da Summa, **não** à oficial escondida.

## Tamanhos

| Artefato | Tauri | Summa 1.5.3 |
|---|---|---|
| `.app` (`du -sk`×1024) | 15.200.256 bytes (14.844 KiB) | 333.328.384 bytes |
| Executável principal | 15.132.112 bytes | 51.920 bytes (stub; o grosso está em `Contents/Frameworks`) |
| `.dmg` | 6.606.111 bytes | 169.017.470 bytes |

O `.app` do Tauri é 4,6% do da Summa (21,9× menor) e o `.dmg` é 3,9% (25,6×
menor) — o runtime é o WebKit do sistema, não um Chromium embutido. O
`dmgBytes` do JSON da ferramenta ficou `null` (não passei `--dmg`); o tamanho
do `.dmg` foi conferido por `stat` no artefato da release.

## Veredito (com o piso de ruído do METODO.md)

Diferenças menores que ~5% são empate nesta régua; as diferenças abaixo estão
uma ordem de grandeza acima da dispersão das próprias sessões:

- **Partida:** Tauri vence folgado. Pintura 443 × 1133 ms (0,39×) e 1ª página
  543 × 1171 ms (0,46×), faixas disjuntas nas 7 rodadas dos dois lados.
- **Memória parado (idle):** Tauri vence, 249,0 × 455,9 MB de footprint
  (0,55×), faixas disjuntas — baseline do WKWebView contra três processos
  Chromium do Electron.
- **Memória pós-rolagem:** Tauri termina menor, 638,1 × 804,9 MB (0,79×), mas
  retém **mais** (+389 × +351 MB): o WebContent acumula ~370 MB de cache do
  pdf.js na passada completa, teto de canvases não obstante. O Tauri sai na
  frente no pós-rolagem porque partiu de um baseline menor, não porque reteve
  menos.
- **CPU de rolagem:** 28,7 s contra 74,1 s (0,39×), com o driver do Tauri
  esperando cada tela pintar e o da Summa podendo cancelar renders — a
  direção é robusta, a magnitude é aproximada (ressalva 2).
- **Tamanho:** 21,9× menor no `.app`, 25,6× menor no instalador.

Ressalvas que não mudam o veredito:

1. **Sessões não intercaladas.** A base da Summa foi coletada mais cedo no dia;
   esta, às 18:59–19:05. As cargas registradas são semelhantes (1 min ~3–5 nos
   dois casos, `cargaVariou: false` nas duas) e as diferenças são de 2× ou
   mais — viés de horário não explica o resultado, mas o desenho ideal do
   METODO.md (A/B/A/B) não foi feito.
2. **Rolagem com drivers diferentes.** Tauri: o próprio app rola 1 tela/16 ms
   esperando cada página pintar (contrato). Summa (adaptador CDP): volta
   rápida dentro do renderer sem esperar cada página — CPU dela é piso do
   custo por página e duração é do driver. Memória pós-rolagem (retenção) é
   comparável nos dois desenhos.
3. **Checkpoint "parado" da sessão principal é artefato** (meio da rolagem,
   1727,7 MB) — o número de idle que vale é o da sonda `--sem-rolar` (249,0 MB,
   n=3 válidas + 2 excluídas por carga alta). Quem repetir a medição do
   contrato genérico deve dirigir a rolagem pela ferramenta ou aceitar
   checkpoint parado inválido quando `SUMMA_NATIVO_ROLAR=1`.
4. Sem cache fria (sem `purge`): tudo aqui é partida morna. Um Mac, uma
   janela visível, um zoom, PDF sintético só de texto/vetor.

## Arquivos desta entrega

- `../medidas/resultados/tauri.json` — amostras brutas da sessão comum
  (aquecimento + 7 rodadas, com carga, por PID e séries RSS/CPU).
- Sonda idle complementar em `/tmp/tauri-sem-rolar.json` (temporária, não
  commitada) — citada acima só pelos números do checkpoint parado.
- `RESULTADO-MEDICAO.md` — este arquivo.
- `README.md` — seção de medição atualizada com o resumo e o ponteiro para cá.
