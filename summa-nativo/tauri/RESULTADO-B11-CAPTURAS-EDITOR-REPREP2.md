# RESULTADO-B11-CAPTURAS-EDITOR-REPREP2 — repreparo 2 das capturas do editor sobre d6a2642

Branch local `t3/b11-capturas-editor-reprep2` sobre `d6a2642` (merge
de capturas-followup na mainline `summa-nativo/fase-1`). **Sem push,
sem PR**: pronta para o merge da orquestradora, com a suíte completa
dela no merge. Nenhuma caixa do PARIDADE foi virada
(`[x]`/`[~]`/`[ ]` intocados — só notas datadas).
`summa-nativo/fase-1/ESTADO.md` intocado.

## O que é este repreparo

A prep anterior (`t3/b11-capturas-editor-rebase-prep` @ `9580dab`
sobre `e74e13e`) transplantou a fatia original
(`t3/b11-capturas-editor` @ `3105601` sobre `e5f1fae`): par visual
abrir→anotar→salvar fiel × porte nos dois temas (2382×1526), sonda
`sel-vazia` no `leitor-sel`, limites `no-model` e homônimos nomeados
— ver `RESULTADO-B11-CAPTURAS-EDITOR.md` (transplantado junto, com
nota de repreparo no topo). Este repreparo transplanta esse commit
sobre a base nova `d6a2642`, que já inclui o capturas-followup
(pares R1/R11/R8, correção preguiçosa do cartão e sondas
`fimpar/histpar/notaguard/notapar`).

**Sem recaptura** (regra da tarefa): os 20 PNGs vêm transplantados da
prep, byte a byte. Nenhum app foi aberto neste repreparo — a guarda
de isolamento (`isolamento-captura.mjs`) não foi acionada porque nada
foi capturado nem provado-via-porte; os roteiros novos
(`capturar-153-b11editor.mjs`, `provar-tauri-b11editor.mjs`) foram
transplantados sem rodar.

## Mapa prep → reprep2

| Prep (sobre `e74e13e`) | Reprep2 (sobre `d6a2642`) | Nota |
|---|---|---|
| `9580dab` par editorial completo (26 arquivos) | `c727249` | conflito só no `casca.html` (abaixo) |

**Nada foi pulado por contenção na base nova**: `d6a2642` não contém
`capturas-prova-b11editor/`, nem os dois roteiros `b11editor`, nem a
sonda `sel-vazia` (diff `e74e13e..d6a2642` sem esses caminhos;
`grep sel-vazia` no shim = 0 antes do pick). A fatia inteira era
necessária e transplantou.

Conferências de fidelidade do pick (tudo medido nesta worktree):

- PNGs e roteiros idênticos à prep: `git diff 9580dab c727249` vazio
  em `capturas-prova-b11editor/`, nos dois scripts `b11editor` e no
  `RESULTADO-B11-CAPTURAS-EDITOR.md` (antes da nota de repreparo).
- 20 PNGs medidos com `sips`: 20× pixelWidth 2382, 20× pixelHeight
  1526 — o mesmo tamanho da prep.
- `shim-boot.mjs` em `d6a2642..HEAD`: só as +24 linhas da sonda
  `sel-vazia` (`seletorSel` em `shim-boot.mjs:4075` após a mescla),
  zero remoções.
- `PARIDADE.md` em `d6a2642..HEAD`: só as notas P1/P2/capturas da
  fatia; nenhuma linha com caixa (`[x]`/`[~]`/`[ ]`) tocada.

## Conflitos e resolução (sempre preservando as duas pontas)

- **casca.html** (único conflito do pick): nunca resolvido à mão.
  Restaurei a versão da base nova (`git checkout --ours`, arquivo
  byte-idêntico a `d6a2642`) e regenerei das fontes mescladas:
  `cd summa-nativo/tauri && node scripts/gerar-shim-casca.mjs` →
  CSP `sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=` →
  `sha256-DvEkvjTJLicBiJBub5f54u8G3IZIGXbDqUH4ttvby+I=` (3
  ocorrências). Segunda corrida: `shim inalterado` (idempotente).
  União provada pelo diff do regenerado contra `d6a2642`: só o bloco
  `sel-vazia` (+24 linhas embutidas) e a linha do CSP mudam; as
  sondas da base nova seguem no `casca.html` final
  (`sondarProvaFimPar` ×2, `sondarProvaNotaPar` ×3, `nucleosAgora`
  ×3, `sel-vazia` ×1). Os módulos embutidos (`config-shim`,
  `pdf-grants-shim`, …) intactos — o diff não toca nenhum deles.
- **shim-boot.mjs**: mesclagem automática, conferida à mão. Lado da
  fatia: fase `sel-vazia` dentro do `leitor-sel` (espera só o botão
  `Abrir`, 60 s). Lado da base nova, preservado: resolução preguiçosa
  `nucleosAgora` em `gravarNotaCurso` (`shim-boot.mjs:2470`) e as
  sondas `sondarProvaFimPar`/`sondarProvaNotaPar`/`sondarProvaHistPar`
  com dispatch `fimpar/histpar/notaguard/notapar` (`shim-boot.mjs:4885`).
  Regiões disjuntas — nenhum contra-senso entre as duas pontas.
- **PARIDADE.md**: mesclagem automática, conferida à mão. As notas
  `editor P1` (achados 2–7), `editor P2` (achados 8–17) e
  `capturas editor` entraram logo após a nota P0 (que já estava na
  base); a nota de 12/12/2026 do capturas-followup da base nova (após
  a nota R11) ficou intacta. Na base `d6a2642` as notas P1/P2 ainda
  não existiam (`grep` conferiu) — aqui não há duplicata.

Notas ajustadas para o repreparo (sem mudar caixa alguma):

- topo de `RESULTADO-B11-CAPTURAS-EDITOR.md`: bloco datado 12/12/2026
  marcando o transplante `9580dab` → `c727249` sobre `d6a2642`, a
  regeneração do `casca.html` e que as contagens de suíte do corpo
  são as da época da prep; o resto do texto (hashes das fotos,
  comandos, limites) intacto.
- fim da nota `capturas editor` no `PARIDADE.md`: frase datada de
  repreparo 2 (pick, sem recaptura, regeneração conferida, ponte
  para este RESULTADO). Nenhuma caixa tocada.

## Provas frescas (números reais desta worktree)

Rodado em `summa-nativo/tauri` desta fatia (saídas redirecionadas
para arquivo em `/tmp/capturas-editor-*.log`):

```
npm ci                     → exit=0
npm test                   → tests 592, pass 592, fail 0,
                             cancelled 0, skipped 0 (exit=0)
npm run verify:fidelidade  → ok — 673 arquivos conferem com
                             desk/src v1.5.3 (exit=0)
npm run check              → sintaxe ok em 253 arquivos (exit=0)
```

**Cargo — pendência registrada (sem número):** disparado só pela
trava, com a receita da tarefa (target compartilhado em
`~/Library/Caches/summa-nativo/target-tauri`) e saída em
`/tmp/capturas-editor-cargo-test.log`. A fila estava congestionada e
foi conferida por fora — dono da trava, linha de comando completa e
cwd do wrapper: `72233` (tauri build de outra fatia) → `11375`
(cargo test da editorp1) → meu wrapper `15314`. Às 20:41:56 o dono
da trava já era `15314` e o cargo filho estava vivo: o meu pesado
saiu da fila e começou a rodar. A sessão gerenciada que hospedava o
comando foi encerrada no fim do turno, porém, e o processo morreu
antes de produzir saída — o log ficou com 0 bytes e nenhum resumo
de testes foi entregue. Pela regra da tarefa, o cargo não foi
redisparado: fica a pendência nomeada, e a prova do cargo é a suíte
do merge. A fatia não toca Rust (só sonda JS no shim, `casca.html`
regenerado, scripts e PNGs); o risco residual é o da árvore já
mergeada na base, não desta fatia.

## Limites herdados da prep (valem iguais no repreparo)

Do `RESULTADO-B11-CAPTURAS-EDITOR.md` da prep, sem mudança:

- **Diálogo nativo só na fiel.** O porte abriu pela costura de prova
  `SUMMA_NATIVO_CASCA_ESCOLHA` (mesmo `openFile` interno); o diálogo
  nativo real do porte segue provado na B.6. A mira de pixels da
  folha "Go to:" é específica do Electron.
- **"Tinta" = observação digitada** (seleção + texto em
  `pdf-notes.json`), não traço à mão livre do Ambitus.
- **Item 2 (`no-model`) sem foto, com prova de verbo:** os dois lados
  recusam `ambitusInkSet({on:true})` com `reason:"no-model"`; o texto
  traduzido do erro só nasce na tela de Configurações — fotografar
  os dois lados seria uma campanha GUI própria. Limite nomeado.
- **Item 3 (homônimos do chat) sem foto, com prova de teste:** a
  correção FIFO da P2 está provada nas regressões do boot real; não
  há gesto de drop confiável no harness e o Finder vazaria pasta
  pessoal. Limite nomeado.
- **Capturas sob sessão GUI paralela** no mesmo Mac: as travas de
  pílula (`pilulaValida`, busca só no topo da folha) e os ciclos de
  arrasto nasceram de corridas reais com oclusão; os exits finais da
  prep foram 0 nos dois temas dos dois lados, mas a confiabilidade
  entre corridas depende dessas travas.
- **Sem recaptura neste repreparo:** o par foi fotografado na prep
  (árvore `e5f1fae`/`e74e13e`) e transplantado byte a byte. A sonda
  `sel-vazia` voltou a ser embutida no bundle desta árvore (prova:
  regeneração + suíte), mas os harnesses `capturar-153-b11editor` /
  `provar-tauri-b11editor` não foram re-executados sobre `d6a2642`;
  rodá-los de novo é trabalho de captura novo, não deste transplante.
- **Deduplicar notas ressuscitadas, se Editor P1/P2 mesclar antes:**
  este pick ressuscita no PARIDADE as notas `editor P1` e `editor
  P2`, que são as mesmas que as fatias Editor P1/P2 trarão quando
  mesclarem. Se uma delas mesclar antes desta branch, o merge final
  terá essas notas duplicadas (pick × fatia) e a orquestradora deve
  deduplicá-las (uma cópia só), sem apagar o conteúdo. Na base
  `d6a2642` elas não existem — a duplicata só nasce da ordem dos
  merges.

## Arquivos desta branch (sobre `d6a2642`)

- `c727249` (pick de `9580dab`): `shim-boot.mjs` (sonda `sel-vazia`,
  +24), `casca.html` (regenerado), dois scripts novos de captura,
  20 PNGs em `capturas-prova-b11editor/`, `RESULTADO-B11-CAPTURAS-EDITOR.md`,
  notas P1/P2/capturas no `PARIDADE.md` — 26 arquivos, como na prep.
- este commit: bloco de repreparo no `RESULTADO-B11-CAPTURAS-EDITOR.md`,
  frase de repreparo no PARIDADE e este
  `RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md`. Sem push.
