# RESULTADO — dossiê plano-lacunas (item 7: Plano de estudo, revisões agendadas)

19/12/2026. Análise read-only na worktree `/Volumes/Hd 1tb/summa-slices/plano-lacunas-dossie`,
branch `t3/plano-lacunas-dossie`, base `c0b4dfdb` (`c0b4dfdbb81f4dc931a4704bf870c16e9f22b83b`).
Sem código/ramos/PARIDADE/ESTADO/scripts/app/captura; docs-only (só este relatório); sem `Co-Authored-By`.
Caminhos relativos a `summa-nativo/`; arquivos só do ramo prefixados `t3/plano-lacunas:`.

## Resumo

- `t3/plano-lacunas` (local, sem `remotes/origin/t3/plano-lacunas`) está em `a119bfc2`, merge-base
  `5787f815`, 5 commits à frente / 665 atrás (um dos 5 é merge da fase-1 já no HEAD: `d9864d71`).
- Todo o código que o ramo trazia **já está no HEAD**, via ramos já ancestrais de `c0b4dfdb`:
  `plano-fechar` (`8060ca54`/`c8fe534a`), `plano-checkbox` (`0e83d37f`), `plano-inteiro` (`d5d937bc`),
  `plano-recaptura` (`a2a8adeb`), `plano-residuos` (`352e2797`), `plano-pdfs-autorizados` (`2eb2c9dc`).
- `t3/plano-residuos` e `t3/plano-pdfs-autorizados` são **ancestrais** do HEAD (integrados: Lote A
  `a03c3d41`, `fase-1/ESTADO.md:5667`; `27f7c3ab`; testes `tauri/tests/casca-plano-residuos.test.mjs` e
  `tauri/tests/casca-plano-pdfs-autorizados.test.mjs`): nada pendente deles.
- O que sobra único no ramo `plano-lacunas`: 3 relatórios, sonda `planolacunas` (Rust/shim/casca),
  2 scripts de harness e 322 arquivos de capturas (190 png, 80 json, 52 txt; +410.184 linhas), além do
  teste da sonda (`t3/plano-lacunas:tauri/tests/casca-plano-lacunas.test.mjs:337`). Não-captura:
  12 arquivos, +3078/−127.
- **Conclusão:** o ramo está superseded no código; suas capturas são de 16/12 (anteriores ao
  `plano-fechar` de 19/12) e não fecham o item com estado travado atual.

## Tabela — contém × já no HEAD × ainda falta × custo

| Bloco do ramo `t3/plano-lacunas` (commits `606df54e`+`0ba8a8ba`) | Já no HEAD? | Ainda falta / custo |
|---|---|---|
| Checkbox Backup 13 px, `regrasCheckboxMedida` compartilhada, `:focus-visible`/`:hover`/`:disabled` das duas checkboxes, gate `plataformaUsaCorrecoesWebKit` | **Sim** — `tauri/casca-real/shim-boot.mjs:2049-2080,2164-2176,5397,5400`; testes `tauri/tests/casca-plano-fechar.test.mjs:234,247,298`; `plano-fechar` merged (`fase-1/ESTADO.md:5980`) | Nada de código (custo 0). Falta só captura/aceite dos estados (ver abaixo). |
| Plano vazio puro / sem semente B.7 (preset `plano-congelado-vazio` sem notas; porte não repõe plano) | **Sim** — `tauri/scripts/estado-travado/nucleo.mjs:197-202,572-577`; `tauri/RESULTADO-PLANO-FECHAR.md:11,68`; telas `plano-estudo`/`plano-vazio`/`revisoes` em `tauri/scripts/par-telas/index.mjs:62-64`; `plano-recaptura` merged (`fase-1/ESTADO.md:5995`) | Captura Lote 2 (2 temas) + revisão do Duet — dono orquestradora; custo baixo (runner já existe). |
| `sanitizeStudyPlan` com `allowed` (PDFs autorizados) | **Sim** — `plano-pdfs-autorizados` ancestral (`2eb2c9dc`/`27f7c3ab`); `tauri/tests/casca-plano-pdfs-autorizados.test.mjs` 4/4; `tauri/RESULTADO-PLANO-FECHAR.md:9` | Nada (custo 0). |
| Sonda `planolacunas` + whitelist Rust + despacho no shim + `casca.html` gerado + teste | **Não** — ramo: `t3/plano-lacunas:tauri/src-tauri/src/janela.rs:72`, `t3/plano-lacunas:tauri/casca-real/shim-boot.mjs:8182-8257`, `t3/plano-lacunas:tauri/casca.html` (16×), `t3/plano-lacunas:tauri/tests/casca-plano-lacunas.test.mjs:337`; HEAD: `tauri/src-tauri/src/janela.rs:43-84` (`MODOS_PROVA` sem `planolacunas`) | Harness-only, substituído por `estado-travado`/`par-telas`; custo alto p/ ganho nulo (conflito allowlist/Rust/casca, cargo test, infra de item único) → descartar. |
| `capturar-par-plano-lacunas.mjs` (666 l.) + `medir-plano-lacunas.mjs` (546) + `capturas-plano-lacunas/` (322 arq, +410k linhas) | **Não** — `t3/plano-lacunas:tauri/RESULTADO-PLANO-LACUNAS.md:80-113` (12 cenas + vazio), `:424-435` | Stale (16/12, antes do `plano-fechar` 19/12 e do harness estado-travado/relógio congelado); forçavam `disabled`/`checked`/foco por DOM no probe do porte (`t3/plano-lacunas:tauri/RESULTADO-PLANO-LACUNAS.md:121-163`); não fecham `[~]` → descartar/arquivar. |
| 3 relatórios únicos (`tauri/RESULTADO-PLANO-LACUNAS.md` 456 l., `tauri/RESULTADO-PLANO-SEMENTE.md` 118 l., `tauri/RESULTADO-INVENTARIO-SEMENTES-HARNESS.md` 416 l.) | **Não** (ausentes do HEAD); PARIDADE cita `RESULTADO-PLANO-SEMENTE.md` em `fase-1/PARIDADE.md:56,216,470,778,1704,1737,1928` e `fase-1/ESTADO.md:5554` | Refs quebradas no HEAD; valor documental/medições; copiar só os 2 últimos em fatia docs-only é barato (sem código). |

## Lacunas de estado e cobertura (citações)

- `:focus-visible`, `:hover`, `:disabled` e checkbox 13 px do Backup: **código pronto e testado**
  (`tauri/casca-real/shim-boot.mjs:2057-2079,2164-2176`; `tauri/tests/casca-plano-fechar.test.mjs:234,247,298`),
  mas **sem captura aprovada no harness atual**: `plano-estudo` nasce com 3 tarefas todas `done:true`
  (`tauri/scripts/estado-travado/nucleo.mjs:197-202`; `tauri/scripts/par-telas/plano-estudo.mjs:9-27`) e
  `plano-vazio` é vazio puro (`tauri/scripts/par-telas/plano-vazio.mjs:9-25`); `tauri/scripts/capturar-par-tela.mjs:311`
  só manda `gestos` ao porte (sem eval DOM), então forçar `disabled`/foco/hover exigiria cenas/ops/sonda
  novos no `par-telas` — infra de item único (regra 2) → **lacuna nomeada, não lançar sozinho**.
- Plano vazio puro: código/preset/tela prontos (`tauri/scripts/estado-travado/nucleo.mjs:197-202`;
  `tauri/scripts/par-telas/plano-vazio.mjs:9-25`; `tauri/scripts/par-telas/index.mjs:62-64`), falta só a
  captura nos 2 temas e aceite (`tauri/RESULTADO-PLANO-FECHAR.md:68`).
- Recaptura `plano-estudo`/`revisoes` (2 temas) também pendente (`tauri/RESULTADO-PLANO-FECHAR.md:68`);
  `plano-recaptura` só entregou telas/validadores (`tauri/RESULTADO-PLANO-RECAPTURA.md:12-18,65-70`).
- 7 itens `[x]`→`[~]` por semente B.7 (Menu/R5MENU, Seleção/tinta, Sidechat b11f5/8/10, Aba Livros
  B7#2, B7a, B9#8 fullscreen): recaptura sem semente listada em
  `t3/plano-lacunas:tauri/RESULTADO-PLANO-SEMENTE.md:107-116`; dono em voo `recaptura-sem-b7-restantes`
  (`fase-1/ESTADO.md:6074`), `capturas-pendentes-dossie` ativo.
- Resíduos já registrados (`t3/plano-lacunas:tauri/RESULTADO-PLANO-LACUNAS.md:279-345`,
  `tauri/RESULTADO-PLANO-FECHAR.md:69-70`): 27 ESTILO computados da checkbox por construção (pintura
  externa×interna UA), +1 ESTILO em `backup-desabilitado` claro, 1–2 níveis no `:disabled` claro
  translúcido (0 pixel forte), 7 CAIXA + 1 TEXTO pré-existentes do Backup/Compartilhar, acentos
  não-grafite e `win32` só por teste comportamental; `cargo test` da whitelist não rodou na fatia
  (`t3/plano-lacunas:tauri/RESULTADO-PLANO-LACUNAS.md:343-345`).

## Opções e custo/esforço

- **A — integrar/rebasar `t3/plano-lacunas`:** custo alto e ganho nulo. 665 commits atrás; conflitos
  em `tauri/casca-real/shim-boot.mjs` (HEAD já tem o mesmo `regrasCheckboxMedida` e evoluiu),
  `tauri/casca.html` (regenerar 2×), `tauri/tests/casca-plano-{checkbox,estrutural,webkit-controls}`
  (já alterados) e Rust (`tauri/src-tauri/src/janela.rs:43-84` virou `MODOS_PROVA`; entrada em allowlist
  exige DECISÃO e `cargo test`); ainda traria 410k linhas de capturas antigas + sonda de item único
  sem fechar o item. **Não recomendada.**
- **B — refazer fatia curta só do que falta:** B1 docs-only barato (trazer `RESULTADO-PLANO-SEMENTE.md`
  + `RESULTADO-INVENTARIO-SEMENTES-HARNESS.md` do ramo ou sumário equivalente para sanear as 7 refs do
  PARIDADE/ESTADO; sem código de app); B2 captura Lote 2 `plano-estudo`/`plano-vazio`/`revisoes` × 2
  temas pelo runner existente, custo baixo (orquestradora); estados focus/hover/disabled + Backup 13 px
  exigem nova cena/ops/sonda no `par-telas`, custo médio/alto e regra 2 (parar antes de lançar).
- **C — descartar/arquivar o ramo e manter lacuna nomeada com dono:** custo baixo/zero código; manter
  `t3/plano-lacunas` local sem delete/force (opcional tarball externo só com OK); item 7 segue `[~]`
  (`fase-1/PARIDADE.md:843,848`) com as lacunas acima nomeadas e dono orquestradora/Duet.

## DECISÃO PARA O DUET

- **Recomendação única: (C) descartar/arquivar o ramo `t3/plano-lacunas` (não integrar/rebasar, não
  apagar sem OK) e manter o item 7 `[~]` com lacunas nomeadas**, aceitando apenas o complemento
  docs-only B1 (importar os 2 relatórios únicos para corrigir refs) e a captura Lote 2 da orquestradora
  pelas telas já existentes (`tauri/scripts/par-telas/index.mjs:62-64`), sem código/allowlist/sonda novos.
- **Não lançar sozinho:** rebase/merge de `t3/plano-lacunas`; sonda `planolacunas`/entrada em
  `MODOS_PROVA` (`tauri/src-tauri/src/janela.rs:43-84`) ou qualquer mudança de allowlist/Rust;
  harness/probe exclusivo para os estados do Plano (focus/hover/disabled/Backup 13 px); delete/force-push
  do ramo; flip do item 7 (`fase-1/PARIDADE.md:843`) sem captura aprovada e OK do Duet.
- **Dependências:** telas `plano-estudo`/`plano-vazio`/`revisoes` e preset `plano-congelado-vazio` já no
  HEAD (`tauri/scripts/par-telas/index.mjs:62-64`, `tauri/scripts/estado-travado/nucleo.mjs:197-202,572-577`);
  `plano-recaptura` mesclado (`fase-1/ESTADO.md:5995`); recaptura sem semente em andamento
  (`fase-1/ESTADO.md:6074`); Lote 2 de capturas + `capturas-pendentes-dossie`.
- **Arquivos/commits relevantes:** ramo `t3/plano-lacunas` `606df54e` (shim+tests+sonda+harness),
  `a65a61aa` (SEMENTE), `0ba8a8ba` (teste MODOS_PROVA), `a119bfc2` (inventário), `d9864d71` (merge
  fase-1), merge-base `5787f815`; HEAD `8060ca54`/`c8fe534a` (`plano-fechar`), `0e83d37f`
  (`plano-checkbox`), `d5d937bc` (`plano-inteiro`), `a2a8adeb` (`plano-recaptura`), `352e2797`
  (`plano-residuos`), `2eb2c9dc` (`plano-pdfs-autorizados`); `tauri/RESULTADO-PLANO-FECHAR.md:68-70`;
  `tauri/casca-real/shim-boot.mjs:2049-2080,2164-2176,5397,5400`;
  `tauri/tests/casca-plano-fechar.test.mjs:234,247,298,348`; `tauri/scripts/par-telas/index.mjs:62-64`;
  `fase-1/PARIDADE.md:843,848` (+ refs `:56,216,470,778,1704,1737,1928`).
