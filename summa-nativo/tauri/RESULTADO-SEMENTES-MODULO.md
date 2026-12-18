# RESULTADO — lotes A–D juntos e divisão do módulo travado (sementes-modulo)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/sementes-modulo`, branch
`t3/sementes-modulo`, base `t3/guarda-sementes-ci` `d615d6d2`. Sem build, sem
abrir app/fiel, sem recaptura; `ESTADO.md`, `PARIDADE.md`, `casca-real/` e
`package.json`/lock intocados; `node_modules` é symlink (nunca rodei
`npm install/ci`); sem push, sem stash, sem subagentes, sem trailer.

## 1. Merges e conflitos

- **`origin/t3/divida-sementes-c` → merge `2d1bbe44`**
  - Conflito em `scripts/semente-estado-travado.mjs` (HEAD = lotes A+B, 792
    linhas; C = base `04f5b62e` + bloco próprio de 395 linhas). Resolvido
    mantendo os dois lados sem reordenar nem editar os existentes: arquivo do
    HEAD + bloco `/* ---- Lote C` do lado C no fim (1187 linhas). Nenhum nome
    repetido (`grep` de declarações duplicadas vazio; `node --check` ok).
  - `scripts/guarda-sementes-allowlist.json` auto-mesclado pelo git ficou na
    interseção dos dois lados: 92 (A+B) ∩ 101 (C) = **81 entradas**
    (conferido por script; só remoções).
  - Testes dos lotes + guarda + estrutural: `tests 70 / pass 70 / fail 0`;
    `npm run check`: `check: sintaxe ok em 406 arquivos.` e
    `guarda-sementes: ok — ...; 81 entrada(s) na allowlist conferem; 130 declarações no módulo travado.`
- **`origin/t3/divida-sementes-d` → merge `c23b9f05`**
  - Conflitos em `scripts/semente-estado-travado.mjs` e
    `scripts/guarda-sementes-allowlist.json`.
  - Módulo: arquivo do HEAD (A+B+C, 1187 linhas) + bloco `/* ---- Lote D` do
    lado D no fim; imports do topo unidos (`copyFileSync` do A + `symlinkSync`
    e `DESCRITOR_TUTOR`/`SESSAO_TUTOR` do D). Resultado: 1457 linhas, nenhum
    nome repetido, `node --check` ok.
  - Allowlist: interseção 81 (HEAD) ∩ 101 (D) = **70 entradas** (só remoções).
  - Testes dos lotes A–D + guarda + estrutural: `tests 79 / pass 79 / fail 0`;
    `npm run check`: `check: sintaxe ok em 407 arquivos.` e
    `guarda-sementes: ok — ...; 70 entrada(s) na allowlist conferem; 142 declarações no módulo travado.`

## 2. Divisão do módulo (arquivo → linhas)

Diretório único `scripts/estado-travado/`, todos os arquivos abaixo de 500
linhas (só mudança de imports relativos e exportação dos helpers internos
usados pelos presets; nenhum preset reescrito):

| Arquivo | Linhas | Conteúdo |
|---|---:|---|
| `scripts/estado-travado/nucleo.mjs` | 347 | API, constantes, sementes congeladas, `hashEstadoDados`, projeção fiel/porte, `montarEstadoTravado`, `conferirEstadoTravado`, `metadadoDoPar` e helpers internos (`exigirOpcao`, `rotuloDe`, `gravarJson`, `UUID_SESSAO_SINTETICA`, `MARCADOR_PADRAO`) |
| `scripts/estado-travado/presets-estudo.mjs` | 154 | presets legados de estudo (lote A): B.1/B.5/B.6/B.7/B.8/B.9/G4 |
| `scripts/estado-travado/presets-pares-b11.mjs` | 296 | presets legados dos pares B.11 (lote B): attach, exportwhere, openimage, r3par, d2d3, b11d23phone |
| `scripts/estado-travado/presets-b11-captura.mjs` | 399 | presets legados B.11 (lote C): f14, f15, f16, f19, follow, pend, r2 |
| `scripts/estado-travado/presets-roteiros.mjs` | 272 | presets legados de roteiros (lote D): editor, porte, Ambitus GUI, cópia B.7, CDP, fatia janela, nota Markdown, pdf-escala, MediaBox n.37 |
| `scripts/estado-travado/MODULO.txt` | 9 | lista explícita versionada dos 5 arquivos acima (única fonte do lugar permitido) |
| `scripts/semente-estado-travado.mjs` | 17 | ponto de entrada: só reexporta a API pública (núcleo explícito + `export *` dos 4 arquivos de preset) |

**Decisão do ponto de entrada:** mantive `scripts/semente-estado-travado.mjs`
como reexportação (não migrei/apaguei): há **46 scripts** de captura/prova e
**8 testes** importando `./semente-estado-travado.mjs` / a API do módulo;
migrar todos aumentaria o diff sem ganho de comportamento. O arquivo agora
tem 17 linhas, nenhuma declaração de semente, e o teste estrutural
`casca-estrutural.test.mjs` (que lia o texto do módulo para conferir
`uiLanguage: 'pt-BR'` na semente B.6) passou a ler
`scripts/estado-travado/presets-estudo.mjs`; a asserção/regex ficou igual.

## 3. Guarda da lista (`scripts/estado-travado/MODULO.txt`)

- `scripts/guarda-sementes.mjs` lê `scripts/estado-travado/MODULO.txt`
  (formato `scripts/estado-travado/<arquivo>`, uma linha por arquivo, `#`
  comentário, normaliza `\` → `/` e CRLF). Arquivos listados são o "módulo
  compartilhado"; o ponto de entrada legado `scripts/semente-estado-travado.mjs`
  continua aceito (exigência dos testes existentes da guarda, que põem uma
  semente nele; na árvore real ele só reexporta e tem 0 declarações).
- Falhas com recebido e esperado:
  - arquivo no diretório do módulo fora da lista →
    `scripts/estado-travado/<x>: arquivo no diretório do módulo fora da lista scripts/estado-travado/MODULO.txt; recebido ...; esperado um caminho listado em ... (acrescentar arquivo exige editar explicitamente a lista).`
  - listado em `MODULO.txt` mas ausente →
    `<caminho>: listado em ... mas ausente; recebido ausente; esperado arquivo existente em scripts/estado-travado/.`
  - linha fora do diretório/malformada ou duplicada → erro nomeando linha e
    formato esperado.
- Crescimento: arquivo novo no diretório sem editar `MODULO.txt` falha
  (teste dedicado); acrescentar a linha explicitamente na lista versionada
  passa (edição visível no diff). Remover arquivo e sua linha passa; a lista
  não é um teto que só encolhe, mas o diretório não cresce sem a lista (mesmo
  mecanismo de lista versionada como fonte única da referência da allowlist).
- Contagem de declarações do módulo travado continua sendo a soma dos arquivos
  listados (142 na árvore atual; 70 entradas na allowlist).

## 4. Vermelho / verde

- **Vermelho real** (cenário temporário com
  `scripts/estado-travado/presets-extra.mjs` fora de `MODULO.txt`):
  `node scripts/guarda-sementes.mjs <tmp>` → exit 1:
  `scripts/estado-travado/presets-extra.mjs: arquivo no diretório do módulo fora da lista scripts/estado-travado/MODULO.txt; recebido scripts/estado-travado/presets-extra.mjs; esperado um caminho listado em scripts/estado-travado/MODULO.txt (acrescentar arquivo exige editar explicitamente a lista).`
  rodapé `guarda-sementes: 0 semente(s) fora do módulo travado, 0 entrada(s) órfã(s), 1 erro(s) de allowlist/módulo.`
- **Verde real** (mesmo cenário após acrescentar a linha na lista):
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 0 entrada(s) na allowlist conferem; 1 declarações no módulo travado.` exit 0.
- **Testes novos da lista** em `tests/guarda-sementes.test.mjs` (4 novos,
  asserções antigas intocadas): arquivo fora da lista falha; remoção passa
  (com lista encolhendo) e listado ausente falha; crescimento sem editar a
  lista falha e com edição explícita passa; linha fora do diretório/duplicada
  falha. `node --test tests/guarda-sementes.test.mjs`:
  `tests 15 / pass 15 / fail 0`.

## 5. Gates (após a última edição)

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`, inclui os
  testes dos lotes A–D e da guarda sem mudar asserções):
  `tests 1098 / suites 9 / pass 1095 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 54318.433334`, exit 0.
- **`npm run check`**:
  `check: sintaxe ok em 412 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 70 entrada(s) na allowlist conferem; 142 declarações no módulo travado.`
  exit 0.
- **`npm run verify:fidelidade`**:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.

## 6. Contagem final da allowlist

**70 entradas** em `scripts/guarda-sementes-allowlist.json`, partindo das
112 originais e
removendo 10 (A) + 10 (B) + 11 (C) + 11 (D) = 42; todas conferem, 0 órfãs.
Referência `scripts/guarda-sementes-referencia.txt` não foi editada.

## 7. Lacunas

- Sem build, sem abrir app/fiel e sem recaptura (por pedido): a prova é de
  módulo + fixtures dos lotes + guarda + gates; os roteiros reais não foram
  exercitados contra Electron/Tauri.
- O ponto de entrada legado `scripts/semente-estado-travado.mjs` continua
  aceito pela guarda (exigência de teste existente); na árvore real só
  reexporta. Um arquivo com semente fora de `scripts/estado-travado/` fora da
  lista continua reprovando.
- Não há comparação de `MODULO.txt` contra `origin/summa-nativo/fase-1` como
  no teto da referência da allowlist (que só encolhe); aqui a lista pode
  crescer com edição explícita do arquivo versionado, e o crescimento do
  diretório sem essa edição falha. Se o Duet quiser também um teto contra a
  base para `MODULO.txt`, fica como ajuste posterior.
- O guarda segue estático/heurístico e fora de `tests/`/`casca-real/src` como
  antes; nada foi rodado em Windows/Linux neste ambiente (só macOS; CI cobre
  os três SOs no `npm test`).

## 8. Commits

- `2d1bbe44` — merge de `origin/t3/divida-sementes-c`.
- `c23b9f05` — merge de `origin/t3/divida-sementes-d`.
- `c0cf8b4c` — divisão do módulo em `scripts/estado-travado/` + lista
  `MODULO.txt` na guarda + testes novos.
