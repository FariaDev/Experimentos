# Capturas multiplataforma — capturar, comparar, ler o %

Roteiro para o porte ser medido lado a lado (fiel × porte) em
macOS, Windows e Linux: a **captura** de GUI segue como cada sistema
consegue fotografar a própria janela; a **medição** dos PNGs é um
comando Node único, igual nos três sistemas. Pré-requisito:
Node ≥ 22 (`node --version`) e `npm ci` em `summa-nativo/tauri/`
(instala `pixelmatch` + `pngjs`, JS puro, sem binário nativo).

## Auditoria: o que era só-macOS

Conferido por grep em `summa-nativo/tauri/scripts/` e
`summa-nativo/tauri/testes-janela/` nesta fatia.

### (a) Camada de captura de GUI — só-macOS, fica no Mac

Fotografar/dirigir a janela de outro app exige API do próprio
sistema; não há equivalente único nos três sistemas nestes scripts:

- Swift + CoreGraphics/AppKit/Accessibility: `scripts/janela.swift`
  e `scripts/janelas.swift` (`CGWindowListCopyWindowInfo`),
  `scripts/gestos.swift` (`CGEvent`), `scripts/ativar-app.swift`
  (`NSWorkspace`), `scripts/achar-pilula.swift`,
  `scripts/ax-arvore.swift` (árvore AX, exige acessibilidade/TCC),
  `testes-janela/pixel.swift` (ImageIO).
- `screencapture -l/-R/-o`: 41 arquivos em `scripts/` +
  `testes-janela/executar.mjs`, incluído o caminho absoluto
  `/usr/sbin/screencapture` (`capturar-153-b11sel.mjs`,
  `provar-tauri-b11sel.mjs`, `provar-tauri-b11f11.mjs`).
- `osascript`/`System Events`: `capturar-153-b11f7.mjs` (tentativa
  AX), `provar-tauri-b11f5.mjs` e `provar-tauri-b11f8.mjs`
  (`set frontmost`).
- `/usr/bin/ditto` (`capturar-153-b11-blob.mjs`,
  `capturar-153-b11f11.mjs`), `/usr/bin/pgrep`
  (`capturar-153-b11sel.mjs`), caminhos
  `~/Library/Caches/summa-nativo/...` e bundle
  `target-tauri/release/bundle/macos/*.app` nos `capturar-*.mjs` /
  `provar-tauri-*.mjs`; `scripts/capturar.sh` (swift + screencapture)
  e `testes-janela/executar.mjs` (binário `.app` macOS por padrão).

Em Windows/Linux o Devin produz os mesmos PNGs com a ferramenta de
captura do sistema dele (documentando o comando usado) — a medição
abaixo não depende de como o PNG foi feito.

### (b) Camada de medição/comparação — agora multiplataforma

Antes desta fatia:

- `scripts/comparar-export-geogebra.py` e
  `scripts/analisar-export-geogebra.py`: Python + ImageMagick
  (`magick identify`, `-background white -flatten`, `rgb:-`).
  Portáteis em princípio, mas o binário `magick` não é garantido
  nos três SOs. Seguem no repo para a análise funda do GeoGebra
  (borda de glifo, fileiras do painel); o % básico não precisa
  mais deles.
- `sips`: nenhum script de medição chamava `sips` (conferido por
  grep); ele aparecia só como leitura manual de dimensões nos
  `RESULTADO-*.md`. Substituída pela linha de saída do comparador
  (todo par imprime `WxH`; comparar um PNG consigo mesmo imprime
  o tamanho com 0%).
- `testes-janela/pixel.swift`: mede luminância por região de PNG
  já capturado, mas em Swift/ImageIO — só-macOS na prática.

Agora: `scripts/comparar-capturas.mjs` (Node + `pixelmatch` +
`pngjs` de `package.json`) mede % de pixels diferentes, caixa
envolvente e heatmap opcional em qualquer SO. `sips`,
`screencapture` e Swift não participam da medição.

## Comando exato por sistema operacional

Os comandos são os mesmos nos três; só muda o terminal. A partir
de `summa-nativo/tauri/`:

```sh
# macOS (Terminal) e Linux (shell qualquer) — bash/zsh
node scripts/comparar-capturas.mjs fiel.png porte.png
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte
node scripts/comparar-capturas.mjs fiel.png porte.png --heatmap heatmap.png
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --json
```

```powershell
# Windows (PowerShell) — as mesmas linhas, sem trocar barras nem flags
node scripts/comparar-capturas.mjs fiel.png porte.png
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte
node scripts/comparar-capturas.mjs fiel.png porte.png --heatmap heatmap.png
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --json
```

- Par único: dois PNGs. Pasta: duas pastas; cada PNG casa pelo nome
  entre fiel e porte (sem recursão) e o total sai na última linha.
- `--limiar 0..1` (padrão `0.1`): distância de cor máxima para
  contar como igual (pixelmatch). `--incluir-aa`: conta também
  pixels de antialiasing, que o padrão exclui.
- `--heatmap saida.png`: só com par único. `--json`: saída legível
  por máquina (um objeto; em modo pastas, `pares[]` + totais).

Exemplo com as fixtures do repo (diferença conhecida):

```text
$ node scripts/comparar-capturas.mjs fixtures-capturas/dif-a.png fixtures-capturas/dif-b.png
A=fixtures-capturas/dif-a.png B=fixtures-capturas/dif-b.png 10x10 total=100
diferentes=4 (4.000%) identicos=96 (96.000%) bbox=3,2..4,3 (2x2)
limiar=0.1 incluir-aa=false
```

## Como ler o %

- `diferentes=N (P%)`: N pixels contados como diferentes pelo
  pixelmatch com o limiar dado, sobre o total de pixels. É o
  número para comparar fiel × porte.
- `bbox=x0,y0..x1,y1 (WxH)`: menor retângulo inclusivo que cobre
  todos os pixels diferentes; `bbox=nenhuma` quando `P = 0%`.
  Bbox grande/espalhada sugere deslocamento de layout; bbox só
  sobre texto/traço sugere diferença de rasterização (confirme
  no heatmap: vermelho = delta > 32, magenta = delta 1..32 sobre
  a imagem fiel esmaecida).
- Método: pixelmatch v8 (distância OKLab HyAB, limiar padrão
  0.1, AA excluído salvo `--incluir-aa`); PNG decodificado por
  `pngjs`. Os % novos **não** são comparáveis aos dos scripts
  Python antigos (aqueles contavam todo delta > 0, incluindo AA).
- Erros nomeados no stderr, saída 1 (o valor recebido e o formato
  esperado vêm na mesma linha):

| código | significado |
|---|---|
| `ERRO_TAMANHOS_DIFERENTES` | PNGs de tamanhos distintos — não comparáveis; iguale janela/escala e recapture |
| `ERRO_ARQUIVO_SEM_PAR` | PNG de um lado sem nome igual no outro |
| `ERRO_SEM_PNGS` | nenhuma pasta tem PNG |
| `ERRO_ARQUIVO_NAO_ACHADO` | caminho inexistente |
| `ERRO_PNG_INVALIDO` | arquivo não é PNG válido |
| `ERRO_TIPOS_DIFERENTES` | um lado arquivo, outro pasta |
| `ERRO_HEATMAP_PASTAS` | `--heatmap` com duas pastas |
| `ERRO_USO` | argumentos/limiar fora do formato |

## Fluxo do Devin (capturar → comparar → ler o %)

1. **Capturar** fiel e porte nos dois temas (claro/escuro), com a
   mesma janela lógica e a mesma escala nos dois lados, em PNG.
   Gravar com **nomes iguais** nas duas pastas, ex.:
   `capturas-fiel/leitor-claro.png`, `capturas-porte/leitor-claro.png`.
   Se um par sair de tamanhos diferentes, o comparador reprova com
   `ERRO_TAMANHOS_DIFERENTES` — corrija a captura, não o número.
2. **Comparar** com o comando de pastas acima (acrescente `--json`
   se for colar em relatório estruturado).
3. **Ler o %**: `0,000%` = idêntico sob o limiar; por arquivo, a
   bbox diz onde a diferença mora. Par com % alto ou bbox cobrindo
   a tela inteira = deslocamento real para investigar; gere o
   heatmap desse par (`--heatmap`) e anexe à entrega.
4. **Reportar**: cole a saída do comparador (texto ou JSON) no
   relatório, com o comando de captura usado em cada SO.

No Linux e no Windows a captura é da ferramenta do sistema; no
macOS os scripts atuais (`capturar-*.mjs`, `provar-tauri-*.mjs`,
`testes-janela/`) seguem valendo — todos só-macOS pela camada (a).

## Prova desta camada

- Fixtures determinísticas em `fixtures-capturas/` (geradas por
  `scripts/gerar-fixtures-capturas.mjs`, sem `~/Library/Caches`).
- Teste: `tests/comparar-capturas.test.mjs` (iguais = 0%,
  conhecida = 4% com bbox, tamanho diferente = erro nomeado,
  pastas, heatmap, gerador) — roda no `npm test` e no passo
  **Comparador de capturas (fixtures nos três SOs)** do workflow
  `.github/workflows/summa-nativo-tauri-builds.yml`, nos três SOs.

## Limites honestos

- O comparador **não captura tela**: ele só mede PNGs prontos.
- Tamanhos diferentes são erro, nunca comparação parcial.
- Com o limiar padrão, diferença de cor mínima (ex.: 1 unidade)
  pode contar como igual; para o exato, use
  `--limiar 0 --incluir-aa` e declare isso no relatório.
- Modo pastas não é recursivo e casa por nome exato do arquivo.
- Imagens com alpha: a contagem é a do pixelmatch sobre os
  canais RGBA; só o heatmap achata sobre branco.
