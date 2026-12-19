# RESULTADO — checkbox-isencao-mkdtemp: isenção restrita do checkbox + cofre determinístico

Data 2026-12-19. Worktree `t3/checkbox-isencao-mkdtemp`, base `dc8e17ef`; segundo commit sobre `d2d823bb`
+ atualização da Tarefa A (Duet 19/12 14:2x). Sem subagentes, sem app/captura, sem dados reais.
Nada em `casca-real/`, `casca.html`, `src-tauri/`, allowlist, `MODULO.txt`, workflow,
`PARIDADE.md`/`ESTADO.md`; sem tolerância nova. Só `scripts/estrutural.mjs`,
`scripts/estado-travado/nucleo.mjs`, `tests/*.test.mjs` e este relatório.

## Tarefa A (Duet 14:2x) — isenção restrita, `border-*-color` fica reprovando

A frase "isente SOMENTE `appearance`" foi substituída. O comparador
(`scripts/estrutural.mjs`) agora isenta **só** o checkbox do Backup que a folha
`#shim-checkbox-backup` estiliza e **só** estas propriedades:

- `appearance`;
- `background-color` (o "background" da lista literal);
- `color`;
- `border-{top,right,bottom,left}-width`;
- `border-{top,right,bottom,left}-style`;
- os 4 `border-{top,bottom}-{left,right}-radius`.

**`border-*-color` NÃO foi isentado** — não está na lista literal do Duet ("appearance, background,
color, border-width, border-style e os 4 border-radius") e o pedido mandou não isentar por conta
própria. Ele continua `ESTILO`.

Identidade sem `class` (o despejo não guarda): `input` nos dois lados, mesmo `attrs.id` entre
`mesa-bkp-conv`/`mesa-bkp-remap`/`mesa-bkp-restore-config`
(`casca-real/src/backup-panel.mjs:248,520,539`) e um ancestral com `attrs.id`
`mesa-backup-panel` nos dois despejos. O seletor exato é
`#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]`
(`casca-real/shim-boot.mjs:2048`, aplicado em `:2166-2176`). Caixa, texto, atributo, pixel e
qualquer outro checkbox continuam reprovando.

### Quanto sobra só por causa do `border-*-color` (medido nos artefatos r1, sem captura)

Rodando `estrutural-comparar.mjs` sobre os despejos de
`/Volumes/Hd 1tb/summa-slices/orq5/capturas-lote-1-artefatos/capturas-prova-altura-linha/`
(estado r1 `valido=true`, escopo `body>dialog:nth-of-type(16)`):

| captura | falhas antes | falhas depois | ISENTO | falha restante no checkbox |
|---|---|---|---|---|
| `backup-previa-claro` | 41 | **33** | 8 | 1 `border-top-color` (`rgb(22,22,22)`×`rgba(0,0,0,0)`) |
| `backup-previa-escuro` | 41 | **33** | 8 | 1 `border-top-color` (`rgb(244,244,244)`×`rgba(0,0,0,0)`) |
| `backup-compartilhar-claro` | 8 | **1** | 7 | 1 `border-top-color` (`rgb(22,22,22)`×`rgb(118,118,118)`) |
| `backup-compartilhar-escuro` | 9 | **1** | 8 | 1 `border-top-color` (`rgb(244,244,244)`×`rgb(133,133,133)`) |

**Resposta à pergunta do Duet: restam exatamente 1 falha por par (4 no total: 2 em
`backup-previa`, 2 em `backup-compartilhar`), todas `border-top-color` do mesmo input.** Se o Duet
confirmar a isenção de `border-*-color`, `backup-compartilhar` fecha nos dois temas (0/0); em
`backup-previa` seguem 32 falhas que não são do checkbox (30 CAIXA da barra de rolagem 11×13 px +
1 TEXTO do `details>code` truncado em 120 chars + 1 ESTILO `oklab` do botão da prévia, achados 1
do `RESULTADO-CAPTURAS-LOTE-1.md`).

### Testes (`tests/estrutural-checkbox-backup-isencao.test.mjs`, 5 testes/9 casos negativos)

- Positivo por propriedade: cada uma das 15 propriedades da lista no input exato vira `ISENTO` e
  nenhuma falha.
- Positivo do nó real (`backup-previa`): 8 isenções e **exatamente 1 falha**, a `border-top-color`.
- Negativo por propriedade fora da lista: `border-top-color`, `border-right-color`, `font-family`,
  `font-size`, `font-weight`, `display`, `visibility`, `opacity`, `::placeholder-color` continuam
  `ESTILO` (as métricas usam caixa do pai diferente para a regra `METRICA` antiga não mascarar).
- Negativo de identidade: mesmo `appearance` em `#mesa-bkp-auto`, sem o ancestral
  `mesa-backup-panel`, tag `div`, id diferente entre os lados e id do shim em um lado só — todos
  continuam `ESTILO` e nenhum vira `ISENTO`.
- Negativo de caixa/texto/atributo: 2 px de caixa, texto diferente e `aria-label` diferente
  reprovam mesmo com `appearance` isento.
- Vermelho antes (comparador sem a isenção): `tests 5 / pass 2 / fail 3` — o nó real devolve as 9
  ESTILO e o teste de caixa/texto/atributo não acha `ISENTO`. Verde depois: `5/5`.

## Tarefa B (decisão 7) — cofre com pasta final determinística no harness

`montarEstadoTravado` grava `vaultPath` em `<base isolada>/runtime/cofre-sintetico-do-par` para
`materias-cofre` e `opencode-host` (`scripts/estado-travado/nucleo.mjs:75,1059-1062`, pasta criada
em `:1070`). A base continua **única e isolada por lado** (`criarBaseIsolada` → `mkdtempSync`,
`scripts/isolamento-captura.mjs:183`); só a pasta final do cofre é fixa.

O nome de 22 chars é proposital: o campo de caminho da 1.5.3 encurta o meio
(`fitPathDisplay`, `casca-real/src/settings/path-fields.mjs:53-96`; `shortenPath` 36+18 em
`casca-real/src/link-confirm.mjs:19-22`), então o sufixo aleatório do mkdtemp fica dentro do trecho
escondido e o texto de `#cfg-vault` fica igual nos dois lados. Não foi preciso o fallback de
normalizar sufixo no comparador.

**Vermelho** (só `nucleo.mjs` restaurado ao base) — `tests 13 / pass 9 / fail 4`:
```
✖ semente cofre: ... actual: undefined, expected: 'cofre-sintetico-do-par'
✖ semente materias-cofre: ... actual: '…/T/materias-cofre-0YvW1G/fiel'
    expected: '…/T/materias-cofre-0YvW1G/fiel/cofre-sintetico-do-par'
✖ semente opencode-host conectados: ... actual: '…/fiel', expected: '…/fiel/cofre-sintetico-do-par'
```
**Verde** com a correção: `tests 13 / pass 13 / fail 0` (`tests/cofre-caminho-deterministico.test.mjs`
prova `shortenPath`/`fitPathDisplay` iguais e `compararEstruturas → falhas: []`).

**Negativos:** pasta final diferente (`cofre-sintetico-do-par` × `outro-cofre-sintetico`) reprova
`ATTR` em `aria-label`/`title`/`value`; caminho fora da base conhecida (`/Users/would/Documents/...`)
também reprova.

## Gates (`summa-nativo/tauri`)

- `npm run check` → `check: sintaxe ok em 692 arquivos.` + `guarda-sementes: ok — … 57 entrada(s) na allowlist conferem; 202 declarações no módulo travado.`
- `npm test` → `tests 2083 / suites 9 / pass 2080 / fail 0 / cancelled 0 / skipped 3 / todo 0` (exit 0).
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check` → exit 0.
- Diff do app (`casca-real/`, `casca.html`, `src-tauri/`): **vazio**. Só comparador/harness/testes/relatório.

## Diff desta rodada (sem este relatório)

`scripts/estrutural.mjs` +53 (constantes/predicado de propriedade, `ehCheckboxBackupDoShim` e o
ramo `ISENTO` antes do `ESTILO`); `tests/estrutural-checkbox-backup-isencao.test.mjs` novo (209
linhas: positivos por propriedade, nó real com contagem de border-color, negativos por propriedade
fora da lista, identidade, caixa/texto/atributo). A Tarefa B (commit anterior `d2d823bb`) não mudou.

## Lacunas

- **`border-*-color` aguarda confirmação do Duet** (não isentado de propósito): 1 falha por par,
  4 no total. Sem ele, `backup-compartilhar` fecha 0/0; `backup-previa` continua vermelho pelos 32
  achados que não são do checkbox.
- O `details>code` de `backup-previa` (TEXTO truncado em 120 chars pelo despejo) e a barra de
  rolagem 11×13 px seguem como antes (itens 1 do `RESULTADO-CAPTURAS-LOTE-1.md`).
- O `#cfg-vault` está fora do escopo comparado de `opencode-provedores-conectado`
  (`#cfg-opencode-providers`), então a pasta determinística não altera o 0/0 já obtido; se o campo
  um dia exibir o caminho completo (largura suficiente para não encurtar), o sufixo do mkdtemp
  volta a aparecer — a captura atual (campo 336 px) encurta.
