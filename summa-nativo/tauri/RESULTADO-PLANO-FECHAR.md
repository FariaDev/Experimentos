# RESULTADO — plano-fechar (lacunas de código do Plano, 19/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/plano-fechar`, branch `t3/plano-fechar`, base `09bfefcfec30636123b12fd9fb5d4e49a4f59031`.
`casca-real/src`/CSS vendorizado e Rust intocados; sem subagentes, app aberto, captura ou sonda nova (reusa `estado-travado`).
Commits sem `Co-Authored-By`; sha final e run do CI na resposta da entrega.

## O que fechou

1. **`sanitizeStudyPlan` com `allowed` (itens 1/3): já estava no base** desde o merge de `plano-pdfs-autorizados` (`2eb2c9dc`; `27f7c3ab` é ancestral do HEAD). `shim-boot.mjs:5579` chama `normalizarEstadoAoGravar(antesDoSave, estado, {allowed})` com `allowed = pdfsAutorizadosLeitor()` (`:3559`, `Set` exato do leitor: biblioteca + avulsos/painéis via `concessoesLeitor`); `estado-shim.mjs:441` faz `sanitizeStudyPlan(recebido.studyPlan, {allowed: permitidos})` (ausente mantém o atual; leitura do disco e `abrirRodada` seguem sem `allowed`, como `desk-state-sanitize.cjs:86`/`no-hints-host.cjs:34`). Prova existente `tests/casca-plano-pdfs-autorizados.test.mjs` 4/4 verde (vermelho original 1 pass/3 fail em `RESULTADO-PLANO-PDFS-AUTORIZADOS.md`): PDF da biblioteca e PDF concedido pelo diálogo ficam; PDF nunca autorizado perde o link (`pdf:'', page:0`, tarefa fica); PDF só em `value.pdfs` não autoriza. Nada reimplementado; `sanitizeStudyPlan` segue em `casca-real/src/study/study-plan.mjs:267` (fiel, reutilizável) e Host OpenCode não foi tocado.
2. **Checkbox do Backup 13 px + estados Plano/Backup** — `casca-real/shim-boot.mjs`: `regrasCheckboxMedida(seletor, caixa, marca)` compartilhada e os dois aplicadores recebem `plataforma` com gate `plataformaUsaCorrecoesWebKit(plataformaAtual())` (win32/WebView2 sem override; darwin/linux injetam, idempotentes). Backup: caixa 13×13 (`CAIXA_CHECKBOX_BACKUP`), raios 2,5/2 px, interior `light-dark(rgb(255,255,255),rgb(59,59,59))` (não `--raised` #393939), marca poligonal de 6 vértices escalada 13/14 (`MARCA_CHECKBOX_BACKUP`; fora o L 3×7 rotacionado e #262626). Estados nas duas: `:focus-visible` `outline:none` + anel quadrado `::before` (`lado+6px`, `left/top:-4px`, `border:2px solid var(--ring)`, `border-radius:0`); `:hover:not(:checked):not(:disabled)` borda 79/172; `:checked:hover:not(:disabled)` fundo 20/255; `:disabled:not(:checked)` borda `rgba(191,191,191,0.7)`/98 e fundo `rgba(245,245,245,0.7)`/#3B3B3B; `:disabled:checked` 209/117 sem borda e `::after` 237/#3B3B3B. `casca.html` só pelo gerador (`node scripts/gerar-shim-casca.mjs` 2×: 1ª CSP `sha256-ZAbefvc4…` → `sha256-dg5LEJWI…`, 3 ocorrências; 2ª `shim inalterado (sha256-dg5LEJWIcSAUq36d9QscmnM2bRrVttb5NhSiunFfq+s=)`; sha256 `9e3dce40122e288676f1f6fbd69b212d6141568c98d99a84e2853cada7c05005`).
3. **Estado vazio puro**: o porte já não repõe plano sintético — `60ffc58b` (`opencode-catalogo`, ancestral) removeu `semearPlanoSeVazio`/`planoSemeado`, `shim-boot.mjs:642-658` (`dadosIniciais`) deixa `sanitizeStudyPlan(estado.studyPlan)` vazio e `enriquecerB7` não injeta plano. O preset `plano-congelado-vazio` (`scripts/estado-travado/nucleo.mjs:85`) agora nasce vazio puro (`{tasks:[], notes:'', exams:[], examDismissedOn:''}`; a nota sintética era workaround do semeio removido, DECISÃO B.7 nº 8), pronto para a captura da orquestradora sem ferramenta nova.

## Citações 1.5.3:linha

- `desk/desk-state-host.cjs:42`: `studyPlan: value?.studyPlan===undefined ? live.state.studyPlan : sanitizeStudyPlan(value.studyPlan,{allowed})`.
- `desk/src/study/study-plan.mjs:267,298-307`: `sanitizeStudyPlan(value,{allowed}={})`; `linked = pdf !== '' && (!allowed || allowed.has(pdf))`; sem vínculo `pdf:''`, `page:0` (tarefa fica).
- `desk/src/boot-host.mts:132-133` + `desk/pdf-grants.cjs:57-107`: `allowed` do leitor (biblioteca + abertos/concedidos), não o `value.pdfs`.
- `desk/src/study/study-plan.css:32,26`: checkbox do Plano 14 px nativa (`accent-color:var(--accent-fill)`, sem `appearance:none`); `.study-plan-empty`.
- `desk/src/backup-panel-style.mjs:41-42`, `desk/src/study/study-tools.css:51`, `desk/src/dialogs.css:26`: checkbox do Backup 13 px nativa (`accent-color:var(--primary…)`; diálogo `var(--accent-fill)`).
- `desk/src/study/study-plan-view.mjs:154`: sem tarefas o popover pinta `.study-plan-empty` (`t('plan.empty')`).
- `desk/desk-state-sanitize.cjs:86`: `studyPlan:sanitizeStudyPlan(source.studyPlan)` (vazio continua vazio, sem semeio).

## Vermelho → verde (saídas reais)

`tests/casca-plano-fechar.test.mjs` (novo, 4 testes comportamentais: DOM falso no shim real + preset `estado-travado`) contra o shim/preset da base:

```
✖ gate de motor: win32 não injeta os overrides das checkboxes; darwin/linux injetam e são idempotentes
✖ checkbox do Backup: caixa 13px, raios 2,5/2,0px, interior #3B3B3B e marca poligonal medida (não o L antigo)
  AssertionError: interior desmarcado com branco/#3B3B3B medidos (não o --raised #393939)
  + 'var(--raised)'  - 'light-dark(rgb(255,255,255),rgb(59,59,59))'
✖ estados :focus-visible/:hover/:disabled das checkboxes do Plano e do Backup com os valores medidos
  AssertionError: aplicarEstiloCheckboxPlano: sem outline arredondado do WebKit; o anel quadrado é desenhado no ::before
  + '2px solid var(--accent-fill)'  - 'none'
✖ estado vazio puro: preset plano-congelado-vazio nasce sem tarefas e sem notas (sem a nota de workaround da semente B.7)
  + notes: 'Notas sintéticas do plano vazio.'  - notes: ''
ℹ tests 4  ℹ pass 0  ℹ fail 4
```

Verde (`node --test --test-reporter=spec tests/casca-plano-fechar.test.mjs tests/casca-plano-checkbox.test.mjs tests/casca-webkit-controls.test.mjs tests/casca-estrutural.test.mjs tests/casca-plano-pdfs-autorizados.test.mjs tests/casca-plano-residuos.test.mjs tests/casca-sem-semente-porte.test.mjs tests/semente-estado-travado.test.mjs`): `ℹ tests 60  ℹ pass 60  ℹ fail 0`. Contratos antigos ajustados ao shim novo sem afrouxar geometria (`casca-plano-checkbox`, `casca-webkit-controls`, `casca-estrutural`).
Gates em `summa-nativo/tauri`: `git diff --check` ok; `npm run check` → `check: sintaxe ok em 625 arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 149 declarações no módulo travado.`; `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`; `npm run test:tear` → `PASS test lateral-entrega ... 200/200 passed`; `bash -c 'npm test'` → `ℹ tests 1892  ℹ suites 9  ℹ pass 1889  ℹ fail 0  ℹ skipped 3` (rc=0). Sem mudança em Rust: `cargo test` não rodou.

## Diff do app (sem `casca.html`; stat + núcleo)

`shim-boot.mjs` (+117/…: helper `regrasCheckboxMedida`, constantes seletor/caixa/marca, gate `plataformaUsaCorrecoesWebKit`, chamadas com `plataformaAtual()`); `scripts/estado-travado/nucleo.mjs` (1 linha: `vazio` sem notas); 3 testes existentes ajustados; `tests/casca-plano-fechar.test.mjs` novo; `RESULTADO-PLANO-FECHAR.md` novo. Trechos centrais:

```diff
-import {aplicarCorrecoesPreMonoWebKit} from './pre-mono-shim.mjs';
+import {aplicarCorrecoesPreMonoWebKit, plataformaUsaCorrecoesWebKit} from './pre-mono-shim.mjs';
+const SEL_CHECKBOX_PLANO = '.study-plan-row>input[type=checkbox]';
+const SEL_CHECKBOX_BACKUP = '#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]';
+const CAIXA_CHECKBOX_BACKUP = 'width:13px;height:13px;min-width:0;min-height:0;padding:0;box-sizing:border-box;flex:none;margin:0;';
+const MARCA_CHECKBOX_PLANO = 'polygon(2.03px 7.83px,...)';
+const MARCA_CHECKBOX_BACKUP = 'polygon(1.88px 7.27px,...)';
+function regrasCheckboxMedida(seletor, caixa, marca) { /* base+checked+::after+focus+hover+disabled */ }
+function aplicarEstiloCheckboxPlano(plataforma) { if (!plataformaUsaCorrecoesWebKit(plataforma)) return false; ... }
+function aplicarEstiloCheckboxBackup(plataforma) { if (!plataformaUsaCorrecoesWebKit(plataforma)) return false; ... }
-      aplicarEstiloCheckboxPlano();
+      aplicarEstiloCheckboxPlano(plataformaAtual());
-      aplicarEstiloCheckboxBackup();
+      aplicarEstiloCheckboxBackup(plataformaAtual());
-  if (cena === 'vazio') return {tasks: [], notes: 'Notas sintéticas do plano vazio.', ...};
+  if (cena === 'vazio') return {tasks: [], notes: '', ...};
```

## Lacunas / o que fica para a captura e revisão

- Recaptura (orquestradora, dois temas, estado travado) das checkboxes do Plano/Backup nos estados normal/marcada/focus/hover/desabilitado e do Plano vazio puro com `plano-congelado-vazio` já ajustado; pares finais do Plano e revisão do Duet seguem com a orquestradora (este pedido não fecha a caixa `[~]`).
- Não portados de `t3/plano-lacunas` (fora do pedido): sonda `planolacunas`, whitelist Rust, `capturar-par-plano-lacunas.mjs`, `medir-plano-lacunas.mjs`, `capturas-plano-lacunas/`.
- Resíduos já registrados naquela branch: 27 ESTILO computados da checkbox por construção (pintura externa × interna do UA), +1 ESTILO no `backup-desabilitado` claro (`background-color` em `:disabled`), 1–2 níveis no `:disabled` claro translúcido (0 pixel forte); acentos não-grafite e `win32` só provados por teste comportamental (sem Windows real). `casca-real/src` intocado (fidelidade 673).
