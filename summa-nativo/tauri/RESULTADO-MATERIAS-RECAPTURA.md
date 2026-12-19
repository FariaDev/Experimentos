# Resultado — materias-recaptura: semente/estado travado e tela da lista de matérias com a matéria descoberta no cofre

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/materias-recaptura`, branch `t3/materias-recaptura`, base `cce99d9e`. Pedido `/Volumes/Hd 1tb/summa-slices/orq5/pedido-materias-recaptura.md` + `comum-regras.md`; item 3 de `orq5/plano-14-abertos.md` (PARIDADE L1079). Sem subagentes, sem abrir app, sem captura, sem dados reais, sem `npm install`. `casca-real/src`, app/shim (`casca-real/*.mjs`), Rust, `casca.html`, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias, prazos e workflow intocados. PARIDADE/ESTADO intocados: o item segue `[~]` (nada flipado).

**Sha da implementação/topo do código:** `bc36abf58f11ad52e3f4ee0a82e8fe296c5e3d26` (commits `10141c93` semente+projeção+fixture, `852ef7a1` par-telas, `bc36abf5` testes). **CI:** run `50446231122` — `conclusion: success` — `headSha` conferido `bc36abf58f11ad52e3f4ee0a82e8fe296c5e3d26` (push em `t3/materias-recaptura`; `summa-nativo-tauri-builds` 9/9 jobs verdes: checagem rápida ×3 SOs, testes ×3 SOs, notificação Linux, dois monitores Linux, confirmar SHA). O relatório é commit próprio no topo (o CI do topo é conferido na resposta).

## O que foi criado (citações da 1.5.3; cópia em `casca-real/src`, byte-idêntica)

1. **Semente travada `materias-cofre`** em `scripts/estado-travado/nucleo.mjs` (novo nome em `NOMES_ESTADO_TRAVADO`; constantes `COFRE_PASTA_MATERIA='Physics I'`, `COFRE_ROTULO_MATERIA='Física I'`, `COFRE_ESTADO_MATERIA='---\ncourse: Physics I\n---\n'`):
   - **matéria cadastrada** no config (`curso-b1`, `Estudo (B.1)`, path `<base>/curso-b1` igual nos dois lados pela opção da tela `pastaCurso`) + **pasta nova no cofre** `<vaultPath>/Courses/Physics I/_state.md` **sem cadastro** no config (`config.courses` só tem `curso-b1`). Espelha `desk/courses.cjs:5` (`DEFAULT_LABELS`), `:25-30` (`isCourseFolder`), `:40-51` (`discoverCourses`) e `:147-173` (`mergeCourses`): a 1.5.3 lista a pasta nova pelo `_state.md`; o porte descobre pelo Rust `casca_cursos_descobrir` + `descobrirCursosConfig`/`cursosVisiveisConfig` com o `vaultPath` do config.
   - `escreverConfigPorte` passou a gravar `vaultPath: ctx.vaultPath ?? ''` (antes fixo `''`); só a semente nova define `vaultPath` = raiz isolada nos dois lados (o fiel já usava a raiz por padrão). `escreverCofreDaMateria` grava só `Courses/Physics I/_state.md` dentro da raiz isolada.
   - **tema** pelos dois lados (`light`/`dark`); **instante congelado coerente** (`instanteMs` → `started` da conversa/sessão nos dois lados; `INSTANTE_CONGELADO_MS`).
   - **sem B.7**: plano vazio puro `planoCongelado('vazio')` (`{tasks:[], notes:'', exams:[], examDismissedOn:''}`) → o gatilho fica "Plano", sem "· agora" (`desk/src/study/study-plan-view.mjs:77-86`); **sem revisão** (`review.json`/`review-schedule.json` ausentes) → `#review-count` = "0", sem selo "Caderno 1" (`desk/src/generated/tabsview.core.js:430-431`); sem `study-stats.json`.
2. **Projeção `cofre` no hash** (`scripts/estado-travado-projecao.mjs` `projetarCofreCursos(config)`; ligada em `projetarFiel`/`projetarPorte` no núcleo): lista ordenada das pastas de `<vaultPath>/Courses` com `_state.md` → `[{id, estado:{caminho:'_state.md', sha256}}]`; sem `vaultPath`/`Courses` → `null` (estados antigos ficam com `cofre: null` e o mesmo hash fiel×porte). Mudar um byte do `_state.md` muda o hash e reprova `conferirEstadoTravado`. `fixtures-capturas/estado-fixture-ci.json` regenerado pelo gerador oficial (`node scripts/gerar-estado-fixtures-ci.mjs`; hash do `mesa-limpa` `a6d790d0…` → `17317ca2…`, como em `676e451e`).
3. **Tela `materias-cofre`** (`scripts/par-telas/materias-cofre.mjs`, registrada em `scripts/par-telas/index.mjs`): escopo `#course-tabs` — "a lista de matérias" da barra (`role=tablist aria-label="Matérias"`; `conversations-dividers.css:81`, `provas-bend/tabsview.bend:238`; `desk/src/header-tabs.mjs:87-93`, `desk/course-state-host.cjs:140-141`, `desk/src/main.mjs:541,782`, `desk/src/boot-host.mts:124,127`). `fiel`: espera as abas `Física I` (descoberta, rótulo padrão) e `Estudo (B.1)` e `#review-count` = 0; `porte`: `ops: []` (nasce na lista, sem gesto); `validar`: exige tablist "Matérias", as duas abas e `#review-count` "0", recusando ausência/selo `Caderno 1` nomeando recebido/esperado. `opcoesEstado: {pastaCurso:'curso-b1'}`. Nenhuma sonda/ferramenta nova: o runner existente `scripts/capturar-par-tela.mjs` já serve.

## Prova vermelho → verde

- Vermelho (base `cce99d9e`, testes novos antes da correção): `node --test tests/materias-cofre-estado.test.mjs tests/par-telas.test.mjs` → `tests 12 / pass 6 / fail 6`:
  `✖ semente materias-cofre: constantes do módulo e preset registrado — AssertionError: constante da pasta nova do cofre`;
  `✖ semente materias-cofre: cadastrada + pasta nova com _state.md sem cadastro…`;
  `✖ estado/hash: alterar o _state.md da pasta descoberta muda o hash…`;
  `✖ tela materias-cofre: registrada no runner com escopo #course-tabs… — AssertionError: tela materias-cofre ausente em scripts/par-telas/index.mjs; esperado definição registrada`;
  `✖ validador materias-cofre: aceita a lista com a descoberta… — AssertionError: tela materias-cofre ausente`;
  `✖ definicoes: cada tela esperada tem estado travado… (ESPERADAS × NOMES_TELAS)`.
- Verde (depois): mesmo comando → `tests 12 / pass 12 / fail 0` (exit 0).

## Gates (na worktree, em `summa-nativo/tauri`)

- `npm run check`: `check: sintaxe ok em 637 arquivos.` e `guarda-sementes: ok — … 57 entrada(s) na allowlist conferem; 155 declarações no módulo travado.`
- `npm test`: `tests 1923 / suites 9 / pass 1920 / fail 0 / skipped 3` (exit 0). Antes da regeneração do fixture, 2 falhas em `tests/fixtures-ci-estado.test.mjs` (hash pinado do `mesa-limpa`, mudou pela projeção `cofre`); regenerado pelo gerador oficial e verde.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `PASS test lateral-entrega … 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0. Sem captura/Mac suite (um `suite-mac.sh` de outra fatia foi aguardado antes dos gates).

## Diff do app (sem `casca.html`)

Vazio: nenhum arquivo de `casca-real/` (inclui `casca-real/src`), `src-tauri/` ou `casca.html` mudou. Arquivos tocados (só scripts de semente/roteiro, fixture e testes):
`scripts/estado-travado/nucleo.mjs`, `scripts/estado-travado-projecao.mjs`, `scripts/par-telas/index.mjs`, `scripts/par-telas/materias-cofre.mjs` (novo), `fixtures-capturas/estado-fixture-ci.json` (hash regenerado), `tests/par-telas.test.mjs`, `tests/materias-cofre-estado.test.mjs` (novo).

## Comandos para a orquestradora (em `summa-nativo/tauri`)

```
node scripts/capturar-par-tela.mjs materias-cofre claro
node scripts/capturar-par-tela.mjs materias-cofre escuro
```

`SUMMA_PORTE_BIN` aponta o bundle novo (ou a cópia de prova no cache; build de prova com `prova-relogio` via suite-mac quando precisar do relógio renderer — este par usa o `SUMMA_NATIVO_RELOGIO_PROVA` que o runner já injeta); a fiel vem de `SUMMA153_REF_DESK` (padrão `…/f1-ref153-base/ref153`). Saída em `capturas-prova-altura-linha/` (`materias-cofre-{claro,escuro}-{fiel,porte}.json/png`, `…-estado.json`, `…-estrutural.txt`); o par confere o mesmo hash e a projeção `cofre`.

## Lacunas / observações

- **Captura e revisão do Duet ficam com a orquestradora**: nada foi aberto nem fotografado; o item da PARIDADE continua `[~]`.
- **Configurações → Matérias não virou tela**: o formulário do fiel encurta os `.cfg-path` por largura no abrir (`settings/path-fields.mjs` `fitPathDisplay`/`paintPathField` via evento `toggle` de `settings/settings.mjs:268-271`) e o valor encurtado exibe os caracteres aleatórios da base isolada (`…XXXXXX/runtime/…`), tornando o despejo instável entre fiel e porte; a lista de matérias da barra (`#course-tabs`, sem caminhos) é o par entregue e cobre a matéria descoberta.
- **`#course-tabs` a 1100×700**: com 2 abas de matéria o total medido fica abaixo da nav (referência do dump antigo: 1 matéria = 482px de 889px), sem `tabs-compact`; se a orquestradora mudar a largura/tema, o comparador acusa qualquer compactação.
- **`_state.md` só tem o conteúdo mínimo sintético** (`---\ncourse: Physics I\n---\n`): a descoberta só testa existência do arquivo (`desk/courses.cjs:50`); `source_roots` não entra nesta tela.
- A tela não depende de `Date.now()` do renderer (plano vazio e revisão 0); o relógio congelado da semente está nos `started` da conversa/sessão.
