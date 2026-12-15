# Recaptura isolada — config-pastas, paleta, comparador (15/12/2026)

Branch `t3/recaptura-isolada`, base `8548111` (fase-1 com `fix-pastas-2`,
`fix-paleta-2` e `comparador-erro-raio-2` mesclados). Recaptura estrutural
pareada fiel 1.5.3 × porte Tauri, estado travado, semente sintética pt-BR
"Estudo (B.1)", nos dois temas. **Nenhum `[x]` marcado aqui** — `PARIDADE.md`
e `ESTADO.md` intocados, como manda o pedido; a decisão é da orquestradora.

## Progresso

- 15/12/2026 — leitura do pedido, de `regras-comuns.md`, de
  `summa-nativo/REGRAS.md` e dos harnesses (`capturar-153-b6/g4/b7`,
  `provar-tauri-b6/b7/g4`, `estrutural.mjs`, `estrutural-comparar.mjs`,
  `estrutural-do-log.mjs`, `isolamento-captura.mjs`).
- 15/12/2026 — bundle: os `.app` em cache (08:46) eram anteriores aos merges
  `208d43d` (09:38) e `8548111` (10:07); reconstruído pela trava
  (`scripts/build-macos-assinado.sh` → `comum/pesado.sh`, 11:03), copiado
  para base própria (nunca `/Applications`):
  `~/Library/Caches/summa-nativo/casca-recaptura-prova/SummaTauriB6.app` e
  `SummaTauriB7.app`, binário md5
  `426f210eb3e690b8f085d4dfa300e871` (26.732.240 bytes).
- 15/12/2026 — config-pastas (G4): fiel `capturar-153-b6` + porte
  `provar-tauri-g4 config pastas`, claro e escuro, com
  `SUMMA_NATIVO_CAPTURA_FIXTURE=0` no porte (costura de `fix-pastas-2`).
- 15/12/2026 — paleta (⌘K): fiel `capturar-153-g4 paleta` + porte
  `provar-tauri-g4 paleta`, claro e escuro.
- 15/12/2026 — comparador: checkbox do Plano (fiel `capturar-153-b7` +
  porte `provar-tauri-b7 plano`), spinner do Backup (diálogo de Backup dos
  dois lados, `capturar-153-g4 backup` + `provar-tauri-g4 backup`),
  alça do textarea (porte `provar-tauri-b7 editorpar` + textarea
  Observações do Plano dos dois lados), perfis de pixels e recortes.
- 15/12/2026 — gates: `npm run check` ok (331 arquivos),
  `npm run verify:fidelidade` ok (673), testes adjacentes 23/23
  (`casca-estrutural` + `casca-fix-pastas-fixture`). Limpeza e commit abaixo.

## Método

- Todo lançamento por `lancarAppIsolado`/`ambienteIsolado` de
  `scripts/isolamento-captura.mjs` (bases temporárias próprias, matéria
  sintética conferida antes de cada foto). Nenhum dado real tocado.
- Despejos: fiel via CDP (`ESTRUTURA_SAIDA`, fonte extraída do shim);
  porte pela sonda `estrutura` (`SUMMA_NATIVO_LADO_PROVA=estrutura`,
  `ggb-kept/sonda-estrutura.kept.json` decodificado por
  `estrutural-do-log.mjs`). Locale pt-BR conferido nos dois lados
  (os decodificadores recusam despejo ≠ pt).
- Comparação: `capturas-recaptura-isolada/comparar-recaptura.mjs` (novo,
  só artefato desta fatia) — recorte por lado com o prefixo removido,
  reusando `filtrarEscopo`/`normalizarColecao`/`compararEstruturas` de
  `scripts/estrutural.mjs`; bases isoladas normalizadas nos dois lados.
  Os prefixos vão no cabeçalho de cada relatório `.txt`. O comparador
  cheio (página inteira) também é contado em cada relatório.
- Janelas travadas em 1191×763 no par de Configurações
  (`janela-limites.json` na semente da fiel, mecanismo F1; o porte copia a
  semente com `B6_SEED_ORIGEM`). Sem isso o primeiro par claro saiu com
  viewport 1172×720 (fiel) × 1190×731 (porte) e 98 CAIXA de geometria de
  janela — descartado e recapturado com a trava.
- Artefatos em `summa-nativo/tauri/capturas-recaptura-isolada/`: dumps
  fiel/porte (JSON compacto), relatórios estruturais `.txt`, PNGs
  claro/escuro de cada par, recortes de checkbox/alça ampliados,
  `comparador-perfis*.txt` e `resumo.json`.

## Veredito por escopo

### config-pastas (G4) — fixture zerou o que era da fixture

Recorte `body>dialog:nth-of-type(8)>form:nth-of-type(1)` (formulário de
Configurações), fiel × porte:

| tema | TEXTO | ATTR | ESTILO | FALTA | SOBRA | ERROVISIVEL | CAIXA | avisos |
|---|---|---|---|---|---|---|---|---|
| claro | 0 | 0 | 0 | 0 | 0 | 0 | 66 | 0 |
| escuro | 0 | 0 | 0 | 0 | 0 | 0 | 66 | 0 |

- O aviso "A captura de janela não está disponível neste computador —
  conecte o Ambitus para usar o Conferir." está igual nos dois lados
  (PNGs lidos nos dois temas); era 1 dos 3 TEXTO do par claro antigo.
- Provedores (ChatGPT/Grok "Não conectado" + "Entrar"): **texto igual
  nos dois lados nesta semente** — o TEXTO antigo "Entrar × Copiar"
  zerou sem stub novo (`provedores-shim.mjs` intocado; a fiel, sem serve
  nesta semente, anuncia o mesmo estado). Nenhuma divergência de provedores
  restou para registrar.
- Antes (galeria G4, escopo antigo menor): claro 87 falhas
  (CAIXA 46, FALTA 26, SOBRA 3, TEXTO 3, ESTILO 7, ATTR 2); escuro 83
  (CAIXA 45, FALTA 29, SOBRA 4, TEXTO 2, ESTILO 2, ATTR 1). Depois:
  só CAIXA residual (abaixo).
- CAIXA residual (66 nos dois temas, mesmo padrão): dx −1 uniforme
  (seção x=373 porte × 374 fiel) e dy acumulado −2 até −8 descendo a
  seção Pastas (altura da seção 816 × 824). `font-size` computado igual
  (ESTILO 0); é a deriva de `line-height: normal` entre motores nas
  linhas da seção — o despejo não lista `line-height`, e a fatia
  `altura-linha` só cobriu Matérias/Estatísticas. Fora do escopo da
  fixture; registrado, sem override novo nesta fatia de recaptura.
- Fora do recorte (fundo/mesa atrás do modal), o comparador cheio conta
  claro 3462 e escuro 3225 falhas pré-existentes (CAIXA/ESTILO de fundo),
  mesmo padrão das fatias anteriores — fora do escopo.

### paleta (⌘K) — seção Matérias e "Matéria: Livre" presentes, iguais

Recorte `body>div:nth-of-type(4)>div:nth-of-type(1)>div:nth-of-type(1)`
(container da paleta):

| tema | TEXTO | ATTR | ESTILO | FALTA | SOBRA | ERROVISIVEL | CAIXA | avisos |
|---|---|---|---|---|---|---|---|---|
| claro | 0 | 0 | 0 | 0 | 0 | 0 | 109 | 0 |
| escuro | 0 | 0 | 0 | 0 | 0 | 0 | 109 | 0 |

- Seção "Matérias" (`div:nth-of-type(36)`) e item "Matéria: Livre"
  (`div:nth-of-type(37)`) presentes nos dois lados e nos dois temas, no
  mesmo caminho — era o TEXTO `fiel="Matérias" porte="Layouts"` da
  galeria antiga (antes: claro 65 falhas com TEXTO 6/ESTILO 16/ATTR 3;
  escuro 87 com TEXTO 6/ESTILO 30/ATTR 6).
- Itens de captura "Conferir Xournal++" e "Escolher outra janela…"
  presentes e desabilitados dos dois lados, com o mesmo texto
  "A captura de janela não está disponível neste computador." (PNGs
  lidos) — a dependência da fixture medida, sem divergência.
- CAIXA residual (109): largura da paleta 533 × 535 (viewport do porte
  2 px menor) e dy −1/−2 acumulado nas linhas; texto idêntico.

### comparador/cantos — provas isoladas pedidas

- **Checkbox do Plano** (marcada e desmarcadas, dois temas):
  `fiel-plano-{claro,escuro}.png` × `porte-plano-{claro,escuro}.png`
  lidos — caixa quadrada de 14 px nos dois estados e nos dois temas.
  Perfil (`comparador-perfis-v3.txt`): arco da marcada com recuo da
  1ª linha fiel 3 dev px × porte 4 dev px (0,5 px CSS de diferença);
  recortes `crop-checkbox-*.png` guardados. Custo computado já
  registrado na fatia comparador: `appearance: none` no porte × `auto`
  na fiel nessas linhas (mecanismo do override; não re-medido aqui
  porque o par Plano não tem despejo estrutural pareado — o harness da
  fiel B.7 só despeja livros/tinta).
- **Spinner do Backup**: foto depois do diálogo de Backup nos dois
  temas e dos dois lados (`fiel-backup-*.png` × `porte-backup-*.png`,
  lidas) — campos 24/30/10 **sem setas nos dois lados**. Estrutural do
  diálogo (`body>dialog:nth-of-type(16)`): 0 TEXTO/ATTR/ESTILO/FALTA/
  SOBRA e 21 CAIXA nos dois temas (dy ±1/−2; largura do conteúdo
  315 × 303). Campo "p." da anotação sem setas no porte
  (`porte-editorpar-{claro,escuro}.png`, lidas) — mesmo mecanismo.
  A limitação declarada na fatia antiga (foto depois do Backup) está
  fechada por esta recaptura.
- **Alça do textarea**: recortes `crop-alca-*.png` + perfil
  (`comparador-perfis.txt`): na fiel são dois traços diagonais curtos
  recuados do canto (envelope medido 9–16 dev px = 4,5–8 px CSS de
  distância Manhattan do canto interno); no porte o redesenho em
  `::-webkit-resizer` pinta listras no canto (5–38 dev px) — o traço
  principal é contínuo e mais comprido que os dois traços da fiel,
  mas encosta no canto com a cor do token nos dois temas (claro:
  rgb(141) conferido). Resíduo fino registrado; sem ajuste novo
  (correção já mesclada em `comparador-erro-raio-2`).
- Residual conhecido dos controles `appearance:auto` (arco pintado
  ~1,5 px CSS maior no WebKit): sem override, como decidido; nada
  novo medido aqui além das fotos acima.

## Comandos (por par, nesta ordem)

Base própria: `B6_BASE=$HOME/Library/Caches/summa-nativo/casca-recaptura-prova`
(cópia do `.app` 11:03), `B7_BASE` idem.

```sh
# config-pastas (semente da fiel reutilizada pelo porte)
printf '{"x":40,"y":50,"width":1191,"height":763}\n' > $B6_BASE/runtime153-b6-<tema>-pt/janela-limites.json
B6_BASE=$B6_BASE ESTRUTURA_SAIDA=capturas-recaptura-isolada/fiel-config-pastas-<tema>-estrutura.json \
  node scripts/capturar-153-b6.mjs <tema> pt capturas-recaptura-isolada/fiel-config-pastas-<tema>.png Pastas
B6_BASE=$B6_BASE B6_SEED_ORIGEM=$B6_BASE/runtime153-b6-<tema>-pt SUMMA_NATIVO_LADO_PROVA=estrutura \
  node scripts/provar-tauri-g4.mjs config <tema> pastas
# paleta
B6_BASE=$B6_BASE ESTRUTURA_SAIDA=.../fiel-paleta-<tema>-estrutura.json \
  node scripts/capturar-153-g4.mjs <tema> paleta .../fiel-paleta-<tema>.png
B6_BASE=$B6_BASE B6_SEED_ORIGEM=$B6_BASE/runtime153-g4-<tema>-paleta SUMMA_NATIVO_LADO_PROVA=estrutura \
  node scripts/provar-tauri-g4.mjs paleta <tema>
# backup (spinner) — idem com `backup`
# plano/editorpar (porte): B7_BASE=$B6_BASE node scripts/provar-tauri-b7.mjs plano|editorpar <tema>
# plano (fiel): B7_BASE=$B6_BASE node scripts/capturar-153-b7.mjs <tema>
#   (exige a semente virgem/livros+estudo em $B7_BASE/virgem — copiada da
#    semente sintetica pre-existente de casca-b7-prova para a base propria)
# comparação: node capturas-recaptura-isolada/comparar-recaptura.mjs <fiel> <porte> <relatorio.txt> <baseFiel> <basePorte> <prefixoFiel> <prefixoPorte>
```

Semente sintética: matéria `Estudo (B.1)` / `curso-b1`, PDF sintético de
1000 páginas, `uiLanguage: pt-BR`, tema travado por par. Nenhum harness
de produto foi alterado; o único arquivo novo de código é o comparador
de artefato acima e os perfis em `/tmp` (registrados nos `.txt`).

## Gates e limpeza

- `npm run check` → `check: sintaxe ok em 331 arquivos.` (saída 0)
- `npm run verify:fidelidade` →
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3` (saída 0)
- `node --test tests/casca-estrutural.test.mjs tests/casca-fix-pastas-fixture.test.mjs`
  → 23 pass, 0 fail.
- Nenhum app/serve iniciado por esta fatia ficou vivo (os harnesses
  encerram o filho; os `opencode serve` da máquina são anteriores e não
  foram tocados). Bases temporárias desta fatia removidas na entrega
  (`iso-*` dos harnesses b6/b7/g4 de hoje e `casca-recaptura-prova`).
- Commit local na branch, sem push e sem trailer; o hash vai no
  relatório de entrega (não cabe dentro do próprio commit).
- Disco no fim: `df -k /` = 58.706.308 KiB livres (após a limpeza;
  ≥ 28.311.896 KiB exigidos).

## Lacunas declaradas

- CAIXA residual nos recortes (66/109/21): geometria de janela de 1–2 px
  e deriva de `line-height: normal` entre motores — computado igual nos
  campos despejados; fora do escopo das três correções recapturadas.
- Fundo (mesa atrás dos diálogos) segue divergindo no comparador cheio
  como antes; os vereditos acima são dos recortes declarados.
- Checkbox do Plano sem par estrutural (harness da fiel não despeja o
  Plano); prova por PNG + perfil de pixels + regra no shim.
- Alça do textarea redesenhada mais comprida que a da fiel (traço
  contínuo × dois traços curtos) — aproximação da correção mesclada,
  não igualdade de traço.
- Barra de título escura no porte × branca na fiel (cromo) aparece nas
  fotos do tema claro; fora do escopo desta recaptura.
