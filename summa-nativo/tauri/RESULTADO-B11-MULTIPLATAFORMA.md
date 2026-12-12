# RESULTADO B.11 — Capturas multiplataforma (camada de medição Node)

Objetivo: o roteiro de capturas lado a lado fiel×porte e as
medições de diferença rodarem em Windows e Linux além do macOS,
para o Devin só executar e comparar. Base `723f05f`, branch
`t3/capturas-multiplataforma`. Nenhum código de produto tocado
(`src-tauri/`, `casca-real/src` intactos); nenhum build pesado
(`pesado.sh` não acionado, sem push).

## Auditoria (grep em `scripts/` + `testes-janela/`)

- (a) **Captura de GUI, só-macOS (fica, documentado):** Swift
  CoreGraphics/AppKit/Accessibility (`janela.swift`, `janelas.swift`,
  `gestos.swift`, `ativar-app.swift`, `achar-pilula.swift`,
  `ax-arvore.swift`, `testes-janela/pixel.swift`); `screencapture
  -l/-R` em 41 arquivos (incl. `/usr/sbin/screencapture` em
  `capturar-153-b11sel.mjs`, `provar-tauri-b11sel.mjs`,
  `provar-tauri-b11f11.mjs`); `osascript` System Events
  (`capturar-153-b11f7.mjs`, `provar-tauri-b11f5.mjs:184`,
  `provar-tauri-b11f8.mjs:199`); `/usr/bin/ditto`
  (`capturar-153-b11-blob.mjs:40`, `capturar-153-b11f11.mjs:53`);
  `/usr/bin/pgrep` (`capturar-153-b11sel.mjs:226`); caminhos
  `~/Library/Caches/summa-nativo/...` e `bundle/macos/*.app` nos
  `capturar-*.mjs`/`provar-tauri-*.mjs`; `capturar.sh`;
  `testes-janela/executar.mjs`.
- (b) **Medição, agora multiplataforma:** antes,
  `comparar-export-geogebra.py`/`analisar-export-geogebra.py`
  (Python + ImageMagick `magick`, não garantido nos 3 SOs) e
  `sips` só manual nos RESULTADOs (nenhum script de medição o
  chamava — grep vazio). Agora, um comando Node:
  `scripts/comparar-capturas.mjs` (pixelmatch 8.0.0 + pngjs
  7.0.0, devDependencies novas — o projeto não tinha `sharp`/
  `pixelmatch`/`pngjs`). Detalhe completo e fluxo do Devin em
  `CAPTURAS-MULTIPLATAFORMA.md`.

## Entregas

- Commit `c288e82`: comparador Node (par de PNGs ou pastas
  fiel/porte; % de diferentes, bbox inclusiva, `--limiar`,
  `--incluir-aa`, `--heatmap`, `--json`; erros nomeados
  `ERRO_TAMANHOS_DIFERENTES`, `ERRO_ARQUIVO_SEM_PAR` etc.),
  gerador `scripts/gerar-fixtures-capturas.mjs`, fixtures
  determinísticas em `fixtures-capturas/` (sem `~/Library/Caches`)
  e `tests/comparar-capturas.test.mjs`.
- Segundo commit desta branch: passo **Comparador de capturas
  (fixtures nos três SOs)** em
  `.github/workflows/summa-nativo-tauri-builds.yml`, doc
  `CAPTURAS-MULTIPLATAFORMA.md` e este resultado.

## Prova (saídas reais nesta máquina)

Pares sobre as fixtures (comandos a partir de `summa-nativo/tauri/`):

```text
$ node scripts/comparar-capturas.mjs fixtures-capturas/iguais-a.png fixtures-capturas/iguais-b.png
A=fixtures-capturas/iguais-a.png B=fixtures-capturas/iguais-b.png 10x10 total=100
diferentes=0 (0.000%) identicos=100 (100.000%) bbox=nenhuma
limiar=0.1 incluir-aa=false

$ node scripts/comparar-capturas.mjs fixtures-capturas/dif-a.png fixtures-capturas/dif-b.png --heatmap heatmap-fixture.png
A=fixtures-capturas/dif-a.png B=fixtures-capturas/dif-b.png 10x10 total=100
diferentes=4 (4.000%) identicos=96 (96.000%) bbox=3,2..4,3 (2x2)
limiar=0.1 incluir-aa=false
heatmap=heatmap-fixture.png

$ node scripts/comparar-capturas.mjs fixtures-capturas/dif-a.png fixtures-capturas/tamanho-menor.png
ERRO_TAMANHOS_DIFERENTES: fixtures-capturas/dif-a.png 10x10 != fixtures-capturas/tamanho-menor.png 5x5; esperado mesmo tamanho nos dois lados
(saída 1)
```

Modo pastas (fiel/porte sintéticos com `claro.png` idêntico e
`escuro.png` com o bloco 2×2): `TOTAL pastas: diferentes=4
(2.000%) total=200`; PNG só de um lado →
`ERRO_ARQUIVO_SEM_PAR: so-fiel.png só em ...` (saída 1).

Teste novo e portões:

```text
$ node --test tests/comparar-capturas.test.mjs
ℹ tests 8
ℹ pass 8
ℹ fail 0

$ npm run check
check: sintaxe ok em 186 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

`npm test` completo ao fim (saída colada):

```text
✔ fidelidade: arquivo sumido e arquivo extra saem 1 nomeando ambos (133.050916ms)
✔ provas: escape @unsafe reprova mesmo sem bend (121.673292ms)
✔ provas: artefato carregado sem fonte vendored reprova (114.1365ms)
✔ provas: bend ausente pula com 0, como o proof.mjs fiel (116.8175ms)
✔ provas: REQUIRE_BEND=1 reprova quando o bend falta (exigência do CI) (117.944834ms)
✔ provas: bend verde sai 0 e bend vermelho atravessa o status (453.642417ms)
✔ provas: PROVAS_TOLERAR_FALHA=1 tolera bend vermelho só com a variável (uso local; CI não usa mais) (186.25325ms)
✔ provas: BEND_BIN em .ts roda via BUN_BIN (invólucro do CI) (175.921459ms)
✔ provas: workflow aplica o patch do bend e exige REQUIRE_BEND nos três SOs (83.832084ms)
✔ sintaxe: .mjs limpo e .cjs com return no topo saem 0 (237.361542ms)
✔ sintaxe: erro de parse sai 1 e nomeia o arquivo (239.049209ms)
✔ #146: web_search no resumo reconstruído igual ao vivo (3.796917ms)
✔ #146: mcp__mesa__buscar_material no resumo reconstruído igual ao vivo (0.630833ms)
✔ #146: web_fetch no resumo reconstruído igual ao vivo (0.511958ms)
ℹ tests 357
ℹ suites 4
ℹ pass 357
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12628.853667
```

YAML do workflow conferido com o parser da máquina
(`yaml ok`). O passo de CI novo foi simulado localmente com os
mesmos três comandos do workflow (iguais 0%, dif 4% com heatmap,
teste 8/8); o verde nos três SOs é o run terminal pós-merge,
conferido pelo orquestrador — sem push nesta fatia, por regra.

## Limites e limpeza

- Captura de GUI segue só-macOS (camada a); em Win/Linux o PNG
  vem da ferramenta do sistema. Os % novos (pixelmatch, AA
  excluído por padrão) não são comparáveis aos dos scripts
  Python antigos (todo delta > 0, AA incluído).
- `node_modules/` e `dist/` criados nesta worktree foram
  apagados ao fim; `heatmap-fixture.png` da simulação local
  também. Árvore limpa no último commit.
- Disco interno ao fim: 26.664.816 KiB livres (`df -k /`),
  acima do piso de 26.214.400 KiB.
- Trava `pesado.sh`: não acionada por esta fatia (nenhum build);
  no fechamento estava ocupada por build alheio vivo (pid 17803,
  `tauri build` do atualizador de teste, iniciado 23:31) — nenhum
  processo meu rodando.
