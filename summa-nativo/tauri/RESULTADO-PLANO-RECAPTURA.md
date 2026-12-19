# RESULTADO — plano-recaptura (semente travada e telas do Plano/revisões sem B.7)

Branch `t3/plano-recaptura`, base `cce99d9e`, worktree `/Volumes/Hd 1tb/summa-slices/plano-recaptura`.
Nada foi capturado/aberto (a orquestradora roda); `casca-real/src`, `casca.html`, shim, Rust, allowlist,
`MODULO.txt`, guarda, critérios, tolerâncias e workflow intocados; PARIDADE segue `[~]`. Sem `Co-Authored-By`.
**SHA de código/CI:** `0dcfda25033b0ab6731bdf4f2e6231cf790f969e` — run [`50445195558`](https://github.com/FariaDev/Experimentos/actions/runs/50445195558)
(`summa-nativo-tauri-builds`), `headSha` = `0dcfda25033b0ab6731bdf4f2e6231cf790f969e`, `conclusion: success`,
9/9 jobs verdes (confirmar SHA, checagem rápida e testes linux/macos/windows, dois monitores Linux,
notificação Linux); sem Mac suite. Este relatório vai em commit próprio `[skip ci]`.

## O que cada tela é (1.5.3 + pares congelados existentes)
- `plano-estudo`: rota Caderno → Plano (fluxo de `capturar-par-plano-checkbox.mjs`/F3), popover `#study-plan-pop`
  dentro de `#study-plan-menu`: 3 tarefas **todas feitas** (`3 de 3`; sem pendente o gatilho mostra só `Plano`,
  sem `· agora`), notas, prova `Prova de cálculo` em +3 dias do instante (ofertas Montar plano/Pedir simulado/
  Rodada sem dicas) e o Caderno de revisão atrás (2 para hoje · 4 no Caderno).
- `plano-vazio`: `plano-congelado-vazio` + `recaptura` (estado vazio puro do `plano-fechar`): zero tarefas/notas/
  provas, convite `.study-plan-empty` "Escreva o que você vai estudar agora.", sem contagem nem prova.
- `revisoes`: Caderno de revisão aberto (aba `#review-tab`): `#review-bar` (título, matéria, `2 para hoje · 4 no
  Caderno`, abas Revisão/Notas, Fechar) + `#review-view` (`#review-today` "Para hoje" 1 de 2 com o cartão e
  "Como foi?"; `#review-list` "Todos os itens" 4 com "Vence hoje" e "Próximos" amanhã/em 3 dias).

## O que foi criado
- `scripts/estado-travado/nucleo.mjs` — opção semântica `recaptura: true` nos presets `plano-congelado` e
  `plano-congelado-vazio` (`:309-312`): `planoEstudoRecaptura(cena, instanteMs)` (`:117-123`; cena `vazio` =
  vazio puro; normal = `TAREFAS_PLANO_RECAPTURA` feitas, `NOTAS_PLANO_RECAPTURA`, prova `NOME_PROVA_RECAPTURA`
  em +3 dias locais), `sementeRevisaoRecaptura(instanteMs)` (`:125-129`; `PERGUNTAS_REVISAO_RECAPTURA` com due
  -1/0/+1/+3 -> 2 vencendo/4 no Caderno, sem `Caderno 1`) e stats congelados com prefixo `semente-estudo-`
  (`PREFIXO_STATS_RECAPTURA`, `montarStoreStatsCongelado/textoStoreStatsCongelado` com 2º parâmetro de prefixo
  default `semente-b7`, byte-idênticos sem `recaptura`; `escreverLojas` `:370`). O `study-stats.json` continua
  presente: sem ele o `show` do boot da fiel/porte cria a loja e o hash declarado quebraria. Presets sem a opção
  ficam iguais (teste). Reexportado em `scripts/semente-estado-travado.mjs`.
- `scripts/par-telas/plano-apoio.mjs` + `plano-estudo.mjs`, `plano-vazio.mjs`, `revisoes.mjs` e registro em
  `par-telas/index.mjs`: escopo `#study-plan-menu` nas duas do Plano; escopo próprio `#review-bar + #review-view`
  (container comum `body>main>section` em `:23-39`) na de revisões; fluxo CDP da fiel (`abrirCadernoFiel`,
  `abrirPlanoFiel`, `abrirPlanoVazioFiel`) e `porte.ops` num lançamento (clique Caderno `0.253,0.076` e texto
  "Plano" `0.526,0.076`, derivados dos retângulos reais do par congelado: `#review-tab [228,0,101,43]`, span
  "Plano" `[561,12,36,19]`, janela 1100×700 com barra de 32 px). Validadores conferem textos/aria/role exatos
  (`validarCabecalho`: selo 2 e gatilho só "Plano"; `validarSemMarcadoresB7`: `· agora`, `B.7`, `Simulado
  sintético`, tarefas/nota antigas, `review-count` "1"/"Caderno 1" e aria-label "— 1 item").
- `tests/plano-recaptura.test.mjs` (7 testes) e `tests/par-telas.test.mjs` (`ESPERADAS` +3).

## Vermelho → verde
- Vermelho antes da implementação (`node --test --test-reporter=spec tests/plano-recaptura.test.mjs`):
  `ℹ tests 7 ℹ pass 0 ℹ fail 7` — telas `plano-estudo`/`plano-vazio`/`revisoes` ausentes, `recaptura` inexistente
  (preset antigo mantinha `Simulado sintético B.7`/revisão antiga/`semente-b7-*`), validadores ausentes.
- Verde depois (`node --test --test-reporter=spec tests/plano-recaptura.test.mjs tests/par-telas.test.mjs`):
  `ℹ tests 14 ℹ pass 14 ℹ fail 0` — hash fiel×porte igual nos dois temas (hash de projeção não inclui tema, como
  nos demais presets; tema gravado em desk/estado), conferência ok no disco, pós-`show` ok nos dois lados, plano/
  revisões sem marcadores B.7, validadores aceitando o esperado e recusando ausências/B.7/Caderno 1.
- Conferência extra: os validadores `plano-estudo` e `revisoes` aceitam os despejos reais fiel 1.5.3 e porte do
  par congelado `orq5/par-plano-49971fd9` transformados para os textos da semente nova.

## Gates (saída exata)
- `git diff --check`: ok. `npm run check`: `check: sintaxe ok em 640 arquivos.`; `guarda-sementes: ok — nenhuma
  semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na
  allowlist conferem; 156 declarações no módulo travado.`
- `npm test`: `ℹ tests 1925 ℹ suites 9 ℹ pass 1922 ℹ fail 0 ℹ cancelled 0 ℹ skipped 3` (`duration_ms
  90993.490875`, exit 0). `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3`.
- `npm run test:tear`: `PASS test lateral-entrega ... 200/200 passed, 0 failed (2400 steps)`. Sem Rust/shim/
  `casca.html` (cargo test não se aplica); sem captura/Mac suite (por pedido).

## Comandos da orquestradora (em `summa-nativo/tauri`)
```
export SUMMA153_REF_DESK=<ref153>  # padrão: /Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio/debug>  # ou cópia no cache de prova
node scripts/capturar-par-tela.mjs plano-estudo claro
node scripts/capturar-par-tela.mjs plano-estudo escuro
node scripts/capturar-par-tela.mjs plano-vazio claro
node scripts/capturar-par-tela.mjs plano-vazio escuro
node scripts/capturar-par-tela.mjs revisoes claro
node scripts/capturar-par-tela.mjs revisoes escuro
```
Cada comando monta a mesma semente nos dois lados com `INSTANTE_CONGELADO_MS` (14/12/2026 15:00 UTC, tema do
CLI), congela o relógio do renderer pelo build de prova (gate intocado) e grava em
`capturas-prova-altura-linha/` `<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tela>-<tema>-estrutural.txt`
e `<tela>-<tema>-estado.json`.

## Diff do app (sem `casca.html`; stat do commit 0dcfda25)
```
 scripts/estado-travado/nucleo.mjs  | 48 ++++++++++++++++++-----
 scripts/par-telas/index.mjs        |  6 +++
 scripts/semente-estado-travado.mjs |  2 +
 scripts/par-telas/plano-apoio.mjs  | 282 ++++++++++++++++++++++++++ (novo)
 scripts/par-telas/plano-estudo.mjs |  30 +++++ (novo)
 scripts/par-telas/plano-vazio.mjs  |  28 ++++ (novo)
 scripts/par-telas/revisoes.mjs     |  26 ++++ (novo)
 tests/par-telas.test.mjs           |  2 +-
 tests/plano-recaptura.test.mjs     | 428 ++++++++++++++++++++++++++ (novo)
```
Trecho central (`nucleo.mjs`): `if (opcoes.recaptura === true) return {instanteMs, plano:
planoEstudoRecaptura(cena, instanteMs), review: sementeRevisaoRecaptura(instanteMs), stats: true, statsPrefixo:
PREFIXO_STATS_RECAPTURA};` e `if (ctx.stats) writeFileSync(..., textoStoreStatsCongelado(ctx.instanteMs,
ctx.statsPrefixo))`; `-= \`semente-b7-${i}\`` `+= \`${prefixoPrompt}-${i}\`` (default preservado).

## Citações 1.5.3 (arquivo:linha)
- `desk/src/study/study-plan.mjs:69` (`currentTaskId` = primeira não marcada -> sem pendente não há "agora");
  `:241-246` (`examOfferDays` 0..14; ofertas e "Rodada sem dicas" até 7 dias); `:267` (`sanitizeStudyPlan`
  intocado); `desk/src/study/study-plan-view.mjs:77-86` (`paintTrigger`: `plan.now` só com tarefa pendente),
  `:147-166` (`renderPop`: contagem `done de total`, `.study-plan-empty` em `:154`), `:170-180`/`:191-204`
  (Provas/Adicionar prova/ofertas).
- `desk/src/locales/pt-BR.json:3358-3391` (`plan.add`, `plan.empty`, `plan.count`, `plan.done`, `plan.exam.*`,
  `plan.notes`, `plan.now`, `plan.task`, `plan.title`, `plan.trigger`); `:2233-2234` (`review.countLine.*`),
  `:2285-2287` (`review.grades.title`, `review.group.due/later`), `:2363-2366` (`review.when.*`), `:3004-3006`
  (`tabs.review.title.*`).
- `desk/src/review.mjs:105-116` (`paint`: `reviewBar`/`reviewBoard`); `desk/src/study-data/review-schedule.cjs:243`
  (`nextLabel`), `:275-323` (`sync` sem regravar agenda em boot); `desk/src/generated/review.core.js:2297,2303`
  (`reviewBoard`/`reviewBar`); `desk/src/conversations-dividers.css:58-65` (selo do Caderno só com vencendo);
  `desk/src/generated/tabsview.core.js:415-431` (aria-label `Abrir o Caderno de revisão — N itens`).

## Lacunas / riscos
- Captura não rodada (por pedido): as frações dos cliques do porte vêm dos retângulos reais do par congelado
  (`[228,0,101,43]` e `[561,12,36,19]`, idênticos fiel×porte); se o WebKit medir outro retângulo, ajustar só
  `porte.ops` em `plano-estudo.mjs`/`plano-vazio.mjs`/`revisoes.mjs`.
- `plano-estudo` mantém tarefas todas marcadas (exigência "sem `Plano · agora`"): não há `.study-plan-row.now`;
  o estado desmarcado/estados de checkbox já têm par próprio (`plano-checkbox`/`plano-fechar`) e o comparador
  pode acusar os 27 ESTILO por construção (DECISÃO de pintura externa×interna do UA, já registrada).
- `revisoes` compara a `section` que contém `#review-bar` + `#review-view` (Caderno inteiro): eventual CAIXA/
  ESTILO de produto nessa seção será apontado pelo comparador para triagem; não mudei critérios.
- Só estado inicial congelado (nota/grau/edição de tarefa pós-gesto não cobertos; exigiriam pos-gesto).
- `sementeRevisaoRecaptura` usa `ref {name:'sintetico.pdf', page:2, path:''}` (oculta na UI, mesma forma do
  seed de revisão existente); referência visível exigiria PDF sintético autorizado no fixture.
- Curso segue `Estudo (B.1)` (marcador sintético exigido por `exigirMateriaSintetica`); matéria vista no
  Caderno é o próprio marcador. Sem flip no PARIDADE (`[~]` continua).
