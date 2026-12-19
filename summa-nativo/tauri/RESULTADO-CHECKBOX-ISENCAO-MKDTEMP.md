# RESULTADO — checkbox-isencao-mkdtemp: decisão 4 (não isentada) e cofre determinístico

Data 2026-12-19. Worktree `t3/checkbox-isencao-mkdtemp`, base `dc8e17ef` (`origin/t3/lote-j-docs-harness`).
Sem subagentes, sem app/captura, sem dados reais. Nada em `casca-real/`, `casca.html`, `src-tauri/`,
allowlist, `MODULO.txt`, workflow, `PARIDADE.md`/`ESTADO.md`; sem tolerância nova. Só
`scripts/estado-travado/nucleo.mjs` (harness), `tests/*.test.mjs` e este relatório.

## Tarefa A (decisão 4) — NÃO isentado: a premissa não se sustenta nos estados capturados

O guarda do pedido foi cumprido antes de escrever: nos artefatos de
`/Volumes/Hd 1tb/summa-slices/orq5/capturas-lote-1-artefatos/capturas-prova-altura-linha/`, o nó
exato do checkbox estilizado pelo shim (`#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]`,
`casca-real/shim-boot.mjs:2048`; os três inputs das linhas do Backup em
`casca-real/src/backup-panel.mjs:248,520,539`) diverge em **mais que `appearance`**:

| artefato / nó | propriedades divergentes (além de `font-family`, que o comparador normaliza) |
|---|---|
| `backup-previa-claro` `#mesa-bkp-remap` (marcada) | `appearance` auto×none; `background-color` rgb(255,255,255)×rgb(48,48,48); `border-top-color` rgb(22,22,22)×rgba(0,0,0,0); `border-top-width` 0×1px; `border-top-style` none×solid; 4× `border-*-radius` 0×2px |
| `backup-previa-escuro` `#mesa-bkp-remap` (marcada) | idem, `background-color` rgb(22,22,22)×rgb(230,230,230); `border-top-color` rgb(244,244,244)×rgba(0,0,0,0) |
| `backup-compartilhar-claro` `#mesa-bkp-conv` (desmarcada) | `appearance` auto×none; `border-top-color` rgb(22,22,22)×rgb(118,118,118); `border-top-width` 0×1px; `border-top-style` none×solid; 4× `border-*-radius` 0×2.5px (fundo igual) |
| `backup-compartilhar-escuro` `#mesa-bkp-conv` (desmarcada) | idem + `background-color` rgb(22,22,22)×rgb(59,59,59) |

São as 9/9 ESTILO do checkbox em `backup-previa` e as 8/9 de `backup-compartilhar`
(`backup-previa-*-estrutural.txt:33-41`; `backup-compartilhar-claro-estrutural.txt:8-15` e
`backup-compartilhar-escuro-estrutural.txt:8-16`), todas por
construção: o shim pinta com `appearance:none;border;border-radius;background`
(`casca-real/shim-boot.mjs:2055-2065`, aplicado em `:2166-2176`) o que a 1.5.3 pinta no UA
(`appearance:auto`, sem borda/raio no computado). Isentar **só** `appearance` deixaria 8 (claro)
ou 9 (escuro) ESTILO reprovando e não mudaria nenhum veredito de tela.

**Decisão:** como o pedido manda (“se divergir outra além de `appearance`, NÃO isente: relate”),
nenhuma isenção foi criada. **Lista exata do que passou a ser isento: vazia.** O comparador
(`scripts/estrutural.mjs:290-370`) segue sem exceção de propriedade; a isenção existente continua
só a do corte Git (`backup.mjs:26-29`). O alias `-webkit-appearance` nem entra: o despejo mede
apenas `appearance` (`propriedades` do despejo compacto).

## Tarefa B (decisão 7) — cofre com pasta final determinística no harness

`montarEstadoTravado` (semente única dos dois lados) passa a gravar `vaultPath` em
`<base isolada>/runtime/cofre-sintetico-do-par` para `materias-cofre` e `opencode-host`
(`nucleo.mjs:75,1059-1062`), criando a pasta (`:1070`). A base continua **única e isolada por
lado** (`criarBaseIsolada` → `mkdtempSync` em `scripts/isolamento-captura.mjs:183`); só a pasta
final do cofre é fixa.

O nome é longo (22 chars) de propósito: o campo de caminho da 1.5.3 encurta o meio
(`fitPathDisplay`, `casca-real/src/settings/path-fields.mjs:53-96`; `shortenPath` corta 36+18 em
`casca-real/src/link-confirm.mjs:19-22`). Com o sufixo aleatório do `mkdtemp` sempre dentro do
trecho escondido, o texto exibido por `#cfg-vault` fica igual nos dois lados; o caminho completo
dos `attrs` (`aria-label`/`title`) já era normalizado pela base (`estrutural.mjs:167-197`). Não
foi preciso o fallback de normalizar sufixo no comparador.

### Prova vermelho → verde (código sem a correção, `nucleo.mjs` restaurado ao base)

```
✖ semente cofre: vaultPath na pasta final determinística, longa, nos dois estados e lados
  AssertionError: constante exportada da pasta final determinística do cofre
    actual: undefined, expected: 'cofre-sintetico-do-par'
✖ semente materias-cofre: ... plano vazio e sem revisão nos dois temas
  AssertionError: fiel: vaultPath na pasta final determinística do cofre (sem o sufixo mkdtemp da base)
    actual: '…/T/materias-cofre-0YvW1G/fiel'
    expected: '…/T/materias-cofre-0YvW1G/fiel/cofre-sintetico-do-par'
✖ semente opencode-host conectados: ...
  AssertionError: fiel: vaultPath na pasta final determinística do cofre (sem o sufixo mkdtemp)
    actual: '…/T/opencode-host-conectado-K6TEMD/fiel'
    expected: '…/T/opencode-host-conectado-K6TEMD/fiel/cofre-sintetico-do-par'
tests 13 / pass 9 / fail 4
```

Com a correção: `tests 13 / pass 13 / fail 0` (mesmos três arquivos). O teste novo também prova
que `shortenPath` e `fitPathDisplay` (28/36/42/48 chars) dão o **mesmo** texto para os dois
`vaultPath` reais e que o par `#cfg-vault` compara limpo (`compararEstruturas` → `falhas: []`).

### Teste negativo

- Pasta final diferente (`.../cofre-sintetico-do-par` × `.../outro-cofre-sintetico`, mesmo
  sufixo de base): `ATTR` reprova em `aria-label`, `title` e `value`.
- Caminho fora da base conhecida (`/Users/would/Documents/cofre-sintetico-do-par`): `ATTR`
  reprova. O comparador não mascara caminho realmente diferente.

## Gates (`summa-nativo/tauri`)

- `npm run check` → `check: sintaxe ok em 691 arquivos.` + `guarda-sementes: ok — … 57 entrada(s) na allowlist conferem; 202 declarações no módulo travado.`
- `npm test` → `tests 2078 / suites 9 / pass 2075 / fail 0 / cancelled 0 / skipped 3 / todo 0` (exit 0).
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- `git diff --check` → exit 0.
- Diff do app (`casca-real/`, `casca.html`, `src-tauri/`): **vazio**. Só harness/testes/relatório.

## Diff (sem este relatório)

`scripts/estado-travado/nucleo.mjs` +15/−1 (constante `COFRE_PASTA_DETERMINISTICA`,
`vaultPathPadrao` para `materias-cofre`/`opencode-host` e `mkdirSync` da pasta);
`tests/materias-cofre-estado.test.mjs` +7/−3 (vaultPath e `Courses/` sob a pasta determinística);
`tests/opencode-host-conectado.test.mjs` +7 (vaultPath/pasta nos dois lados);
`tests/cofre-caminho-deterministico.test.mjs` novo (119 linhas: semente, encurtamento e negativos).

## Lacunas

- Tarefa A fica **sem correção** por decisão explícita do próprio pedido; se o Duet quiser o par
  de `backup-previa`/`backup-compartilhar` verde, o critério terá de tratar as 8/9 propriedades de
  pintura externa × UA (não só `appearance`) ou o shim terá de deixar de ser override CSS — nada
  disso foi feito aqui.
- O `details>code` de `backup-previa` (TEXTO truncado em 120 chars pelo despejo) continua com o
  sufixo do mkdtemp; é outra tela e outra classe (item 1 do `RESULTADO-CAPTURAS-LOTE-1.md`).
- O `#cfg-vault` está **fora** do escopo comparado de `opencode-provedores-conectado`
  (`#cfg-opencode-providers`), então a pasta determinística não altera o 0/0 já obtido; ela
  protege o texto caso o escopo inclua o campo. Se o campo algum dia exibir o caminho completo
  (janela larga o bastante para não encurtar), o sufixo do mkdtemp volta a aparecer — a captura
  atual (campo 336 px) encurta.
