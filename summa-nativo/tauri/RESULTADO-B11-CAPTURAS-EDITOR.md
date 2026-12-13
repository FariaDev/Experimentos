# RESULTADO B.11 — Capturas do editor (abrir → anotar → salvar)

> **Repreparo 2 — 12/12/2026 (sobre `d6a2642`):** este texto é o da
> prep `9580dab` (sobre `e74e13e`), transplantado sem recaptura para a
> branch `t3/b11-capturas-editor-reprep2` (pick `c727249` sobre
> `d6a2642`); o `casca.html` foi restaurado da base nova e regenerado
> por `scripts/gerar-shim-casca.mjs` (união conferida: base nova +
> sonda `sel-vazia`). Números frescos das suítes, mapa de commits e
> limites herdados estão em
> `RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md`. As contagens de suíte
> mais abaixo são as da época da prep.

Base: `e5f1fae` (branch `t3/b11-capturas-editor`). Fatia de capturas da
revisão do editor P0/P1/P2: pares visuais 1.5.3 isolada × porte Tauri,
claro e escuro, mesmo tamanho de janela, para o fluxo que o P0/P1
destravou (abrir o PDF sintético e anotar logo em seguida).

## Veredito, em linguagem simples

- **O par principal está completo e igual.** Nos dois temas, a fiel e o
  porte abriram o mesmo PDF sintético, anotaram o mesmo trecho com a
  mesma observação, salvaram — e a anotação voltou ao reabrir depois de
  matar o processo. As 20 fotos medem 2382×1526 (janela de 1191×763
  lógicos nos dois lados). Conferi foto a foto: sem pasta pessoal, sem
  janela estranha.
- **Item 2 (erro visível sem modelo de tinta): sem foto, com prova.**
  A fiel recusa do mesmo jeito que o porte (`reason: "no-model"`,
  sonda fresca abaixo), mas o texto do erro só aparece na tela de
  Configurações; fotografar os dois lados exigiria navegar essa tela
  nos dois apps no meio de outra sessão GUI na mesma máquina. Registrado
  como limite nomeado, não como par.
- **Item 3 (homônimos no chat): sem foto, com prova de teste.** Não há
  gesto de arrastar arquivo do Finder confiável neste harness, e a
  janela do Finder mostraria pasta pessoal. A correção (fila FIFO) já
  está provada pelas regressões da P2 no boot real.

## Item 1 — o par (20 fotos, 2382×1526)

Fluxo em cada lado: painel vazio → botão Abrir → PDF sintético aberto
→ selecionar a linha "Capitulo 1 Fundamentos - pagina fisica" →
⌘⇧N → digitar "rever o teorema desta pagina" → Salvar anotação →
matar o processo → reabrir e ver a anotação na lista.

Nota de honestidade: "anotar com tinta" aqui é a anotação digitada do
leitor (seleção + observação em `pdf-notes.json`), o fluxo dos achados
P0/P1/P2. O desenho à mão livre (Ambitus) segue recusando sem modelo
nos dois lados — é o item 2.

| Estado | Fiel claro | Porte claro | Fiel escuro | Porte escuro |
|---|---|---|---|---|
| vazia | `153-claro-vazia.png` | `tauri-claro-vazia.png` | `153-escuro-vazia.png` | `tauri-escuro-vazia.png` |
| aberta | `153-claro-aberta.png` | `tauri-claro-aberta.png` | `153-escuro-aberta.png` | `tauri-escuro-aberta.png` |
| tinta-dialogo | `153-claro-tinta-dialogo.png` | `tauri-claro-tinta-dialogo.png` | `153-escuro-tinta-dialogo.png` | `tauri-escuro-tinta-dialogo.png` |
| tinta-salva | `153-claro-tinta-salva.png` | `tauri-claro-tinta-salva.png` | `153-escuro-tinta-salva.png` | `tauri-escuro-tinta-salva.png` |
| tinta-reaberta | `153-claro-tinta-reaberta.png` | `tauri-claro-tinta-reaberta.png` | `153-escuro-tinta-reaberta.png` | `tauri-escuro-tinta-reaberta.png` |

Pasta: `summa-nativo/tauri/capturas-prova-b11editor/`. Todas conferidas
com `sips`: 20× pixelWidth 2382, 20× pixelHeight 1526. Sementes iguais:
bounds `{x:69, y:49, width:1191, height:763}` em `desk.json`/`estado.json`
dos dois lados; curso `curso-b1` com matéria vazia; mesmo PDF sintético
(`gerarPdfComOutline`, 29652 bytes) e mesma observação.

SHA-256 das fotos do par completo:

```
901f1cb4934799313a37a59335c24d87f514a5576b86040b2e697e0f3c965bc2  153-claro-vazia.png
d9a9042c3a98cba7f07b7cfb18c70434df7903cbc10d32dae95de6c79c1a99d1  153-claro-aberta.png
b7a2a5a1d33c881e8aaffbcd3b605a956a9eb821b3a94d838ed6384e1939fac8  153-claro-tinta-dialogo.png
6c9bbaf6af6c14ed45334f0cc134474a02b42db109c28102dbcf396785b96377  153-claro-tinta-salva.png
dc96dbc65cfbac1fb7199f4b24b2b05d2995c3c6235f7d5bda171ee965882f48  153-claro-tinta-reaberta.png
4750e6985f18d899f31ce986007ffce7735aea483e4948e0891505f34f658b9c  153-escuro-vazia.png
5baa695963609bdc99e10a7ba367e99530aa73b630e87e09f47184dbf00b972e  153-escuro-aberta.png
88545df7523d7e6a0445f1a1ea5c19b8d7c2db74f8cd85e8171308f61a3de4f2  153-escuro-tinta-dialogo.png
036df77502dd693df629159e3eb568b23847a31f80dd299d2a68e6af333ec4e3  153-escuro-tinta-salva.png
4a52f632a6bb6c1518a847cbeb0665a096e953ab6a87c0ea211e4f5f6bca06ca  153-escuro-tinta-reaberta.png
7648f6941a40ec28b93cb0ecfa87ce6f3c835dca60c44ddf5de282a85438e050  tauri-claro-vazia.png
a00d049176d2777e3d3fdb242cf57b7d3b0e159185b5c9e2e7f2fbf158a220e8  tauri-claro-aberta.png
b1facf59636c5964472c0b2fb8a8825de05e36ececc2d2a00edb696873f2150d  tauri-claro-tinta-dialogo.png
0b1d3d90034ee5e742828a46b2fa09aef1544a50814dec23a63a5c40751dd1d2  tauri-claro-tinta-salva.png
7037a84d96d6d2951480a9efd3d7555e2847eadcef922dc1f1436ac428d93049  tauri-claro-tinta-reaberta.png
90ab05b142d626e2a4e104354923a907a28e1567355ec501fdfdd79f47c974b9  tauri-escuro-vazia.png
b4636dbc040729ef597ea0c363d7edaabfac3ae83405da8f55ce7c1002f36eae  tauri-escuro-aberta.png
636dceec731e3c85f68693437cd6654db49c248abadc92e46867d7212848287b  tauri-escuro-tinta-dialogo.png
224e62bb593c3c323d1ebcc709a18b9c6b0c88003a7c959854610e353d736b3d  tauri-escuro-tinta-salva.png
251557d59e26c7c9ec0a2e1aa1d929b683ab25791d6c748d2cffc3af71b470d0  tauri-escuro-tinta-reaberta.png
```

### Comandos reais das capturas (saídas em arquivo, exit code real)

```
# fiel (1.5.3 isolada por ditto de /tmp/summa-nativo-ref, HOME sintético)
EDITOR_DIAG=1 node scripts/capturar-153-b11editor.mjs claro   → exit=0
  ABERTA valor=".../app-claro/runtime/avulso/livro-outline.pdf" linha={"x":259,"y":145,"w":374,"h":21}
  REABERTA lista=["Observaçãop. 1livro-outline.pdfCapitulo 1 Fundamentos - pagina fisicarever o teorema desta paginaEditarRemover"]
EDITOR_DIAG=1 node scripts/capturar-153-b11editor.mjs escuro   → exit=0
  pílula (vez 1): {"x":570,"y":329} folha y=258
  ABERTA valor=".../app-escuro/runtime/avulso/livro-outline.pdf" ...

# porte (bundle refeito nesta fatia; abertura pela costura
# SUMMA_NATIVO_CASCA_ESCOLHA, ver limites)
node scripts/provar-tauri-b11editor.mjs claro                  → exit=0
  VAZIA abrir={"x":303,"y":524,"w":48,"h":32} seletor={"x":402,"y":64,"w":651,"h":28} paineis=2
  ABERTA linha={"x":259,"y":145,"w":374,"h":21} zoom=100% inner=1191x731
  CICLO 2: quote="Capitulo 1 Fundamentos - pagina fisica"
  LOJA contém a anotação: {... "note": "rever o teorema desta pagina" ...}
  REABERTA lista={"itens":["Observaçãop. 1...rever o teorema desta paginaEditarRemover"]}
node scripts/provar-tauri-b11editor.mjs escuro                 → exit=0
  (mesmas linhas; ABERTA/CICLO 2/REABERTA iguais)
```

Os retângulos da sonda são idênticos dos dois lados (botão Abrir
303,524 e linha 259,145) — o par nasce da mesma semente, não de mira
manual por foto.

### O que esta fatia mudou no harness (nada no produto)

- `scripts/capturar-153-b11editor.mjs` (novo): adaptação da receita da
  fatia 7 (`capturar-153-b11f7.mjs`). `abrirPeloDialogo` em
  `capturar-153-b11editor.mjs:373`: clique no botão Abrir da folha
  vazia → painel nativo → ⌘⇧G → caminho colado (⌘V) → pílula mirada
  por pixels. Duas travas medidas nesta máquina, com outra sessão GUI
  no mesmo Mac:
  - `pilulaValida` em `capturar-153-b11editor.mjs:400`: a pílula vale
    só a ~55–70 pt do topo da folha; a faixa escura mais forte da
    janela principal escura (dy≈410) era mira falsa determinística no
    tema escuro. Sem pílula válida, o caminho é recolocado (⌘A+⌘V)
    com o Electron trazido à frente, até 4 vezes.
  - `acharPilulaFoto` em `capturar-153-b11editor.mjs:355`: a busca por
    pixels ficou só no topo da folha (170 pt), não na altura inteira
    com área invisível — era lá que a janela escura atrás vencia.
  - O `cmd` do `gestos.swift` espera código virtual de tecla: ⌘A é
    `0`, não a letra `a` (a corrida 4 morreu nisso).
- `scripts/provar-tauri-b11editor.mjs` (novo): porte pela costura
  `SUMMA_NATIVO_CASCA_ESCOLHA` (o botão Abrir chama o mesmo
  `openFile` do item "Abrir PDF…"). Ciclos de tinta em
  `provar-tauri-b11editor.mjs:349`: um arrasto por ciclo, verificado
  pelo trecho do payload `tinta-dialogo`; repetir o arrasto às cegas
  degradou a seleção a 2 caracteres ("ca") numa rodada.
- `casca-real/shim-boot.mjs` (+24 linhas, sonda existente `leitor-sel`
  em `shim-boot.mjs:3635`): fase prévia `sel-vazia`
  (`shim-boot.mjs:3680`) publica o retângulo do seletor e do botão
  Abrir com o painel vazio, para o harness clicar nele. Espera só o
  botão `Abrir` em `shim-boot.mjs:3679` (60 s): o idioma salvo pode
  assentar depois do primeiro paint (o botão nasce "Open") e outro
  painel pode ter canvas antes — com o ramo do canvas, `abrir=null`
  voltava de forma intermitente.
- `casca.html` regenerado por `node scripts/gerar-shim-casca.mjs`
  (união de `MODULOS_EMBUTIDOS` mantida: config-shim e pdf-grants-shim
  seguem embutidos; só o sha256 do CSP mudou). `casca-real/src/`
  intocado.
- Semente de idioma alinhada só no harness, dos dois lados:
  fiel com `--lang=pt-BR` no spawn; porte com `uiLanguage: 'pt-BR'`
  no `estado.json` semeado (`provar-tauri-b11editor.mjs:72`) — sem
  isso o locale virgem do WKWebView (en nesta máquina) vencia e o par
  saía fiel pt-BR × porte en. O produto não muda; `language: 'pt-BR'`
  no `config.json` semeado ficou inerte (o shim lê o salvo do estado).

## Item 2 — tinta sem modelo: limite nomeado (sem foto)

Sonda fresca na fiel isolada (`node /tmp/probe-nomodel.mjs`, exit=0):

```
status antes: {"enabled":false,"reason":null}
set on:true  : {"ok":false,"reason":"no-model"}
status depois: {"enabled":false,"reason":null}
erro na UI   : "(sem elemento)"
```

A fiel recusa `ambitusInkSet({on:true})` com `reason:"no-model"` e o
status não muda — o mesmo stub do porte (`RESULTADO-B11-EDITOR-P1.md:57`
registra a sonda original; `shim-boot.mjs:2774` no cotejo da P1). Os
dois lados recusam igual, então fotografar seria permitido pela regra
da fatia. Não fotografei porque: (1) a sonda achou nenhum elemento de
erro na UI com a tela principal — o texto traduzido do motivo só nasce
na tela de Configurações; (2) navegar Configurações e ligar o
interruptor de tinta nos dois apps, com mira HID reutilizável, é uma
campanha GUI própria sob contenção de outra sessão no mesmo Mac.
Limite nomeado; equivalência provada no verbo, não em foto.

## Item 3 — homônimos no chat: limite nomeado (sem foto)

O achado 14 (chat) foi corrigido na P2 com fila FIFO por nome e está
provado por regressões no boot real
(`RESULTADO-B11-EDITOR-P2.md:135`, testes pelo ouvinte sintético em
`RESULTADO-B11-EDITOR-P2.md:206`). A foto exigiria arrastar dois
`a.pdf` homônimos de pastas distintas do Finder sobre o chat dos dois
lados: não há gesto de drop de arquivo confiável no harness atual e a
janela do Finder vazaria pasta pessoal para a captura. Limite
nomeado; comportamento coberto por teste, não por par visual.

## Limites honestos desta fatia

- **Diálogo nativo só na fiel.** O porte abriu pela costura de prova
  `SUMMA_NATIVO_CASCA_ESCOLHA` (mesmo caminho `openFile` interno). O
  diálogo nativo real do porte está provado na fatia B.6; aqui não é
  repetido porque a mira de pixels da folha "Go to:" é específica do
  painel do Electron.
- **"Tinta" = observação digitada**, não traço à mão livre (item 2).
- Capturas sob sessão GUI paralela no mesmo Mac: as travas de pílula e
  os ciclos de arrasto acima nasceram de corridas reais com oclusão;
  os exits finais são 0 nos dois temas dos dois lados, mas a
  confiabilidade entre corridas depende dessas travas.
- Bundle do porte refeito nesta fatia só para embutir a sonda nova no
  `casca.html` (exit=0, `build-macos-assinado.sh` via trava interna do
  próprio script — wrapper externo do `pesado.sh` deadlockaria com a
  trava interna, medido e corrigido no caminho).

## Suítes (saídas reais, redirecionadas para arquivo)

```
npm test                 → tests 428, pass 428, fail 0 (exit=0)
npm run verify:fidelidade→ ok — 673 arquivos conferem com desk/src v1.5.3 (exit=0)
npm run check            → sintaxe ok em 203 arquivos (exit=0)
```

Rust não foi tocado nesta fatia (só shim JS da sonda, `casca.html`
regenerado e scripts de captura); `cargo` não rodou por isso. O build
do bundle via `tauri build` saiu exit=0.

## Arquivos desta fatia

- `summa-nativo/tauri/scripts/capturar-153-b11editor.mjs` (novo)
- `summa-nativo/tauri/scripts/provar-tauri-b11editor.mjs` (novo)
- `summa-nativo/tauri/scripts/gestos.bin` (binário local compilado do
  `gestos.swift` para rodar os harnesses; não versionado, como na base)
- `summa-nativo/tauri/casca-real/shim-boot.mjs` (sonda `sel-vazia`)
- `summa-nativo/tauri/casca.html` (regenerado)
- `summa-nativo/tauri/capturas-prova-b11editor/*.png` (20 fotos)
- `summa-nativo/fase-1/PARIDADE.md` (nota do par; sem mexer em caixas)
- este `RESULTADO-B11-CAPTURAS-EDITOR.md`
