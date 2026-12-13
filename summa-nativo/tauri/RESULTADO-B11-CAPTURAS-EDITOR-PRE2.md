# B.11 capturas editor pré-merge 2 — reprep2 sobre 5e22d1c

Pré-mescla 2 da fatia capturas-editor reprep2 (par visual
abrir→anotar→salvar fiel × porte nos dois temas, 2382×1526, sonda
`sel-vazia` no `leitor-sel`) sobre o tip atual da fase 1, `5e22d1c`
(MARCO Editor P2), pronta para a suíte de merge da orquestradora.
Branch `t3/b11-capturas-editor-pre2`, worktree
`/Volumes/Hd 1tb/summa-slices/capturas-editor-pre2`. Este arquivo
registra só este pré-merge; a fatia em si está em
`RESULTADO-B11-CAPTURAS-EDITOR.md` e o repreparo em
`RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md` (transplantados junto pelo
merge). **Sem push, sem fast-forward.** Nenhum `cargo` rodado, o
`target-tauri` compartilhado não usado, nenhum app aberto em prova,
nenhum harness de captura re-executado. `summa-nativo/fase-1/ESTADO.md`
intocado (fora do merge). Diferença para o pré-merge 1 (`144fc97`
sobre `dccd53c`): a base agora já traz mesclados Editor P1 e Editor
P2, então o `PARIDADE.md` conflitou de verdade (no pré-merge 1 foi
auto-merge); a resolução em união sem duplicar está no mapa abaixo.

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a2642` (merge de capturas-followup na mainline) |
| Lado base | `5e22d1c` — tip da fase 1 (MARCO Editor P2, merge `8dbc1fa`; inclui Editor P1, D29, P2-fixes, Ambitus, Menus P2) |
| Lado mesclado | `099bfec` — capturas editor reprep2 sobre `d6a2642` (pick `c727249` de `9580dab` + RESULTADO do repreparo); blob de trabalho idêntico ao do pré-merge anterior `144fc97` |
| Merge | `git merge --no-ff 099bfec` sobre `5e22d1c`, sem push, sem fast-forward — merge commit `c6bfb11` (pais `5e22d1c` + `099bfec`), 27 arquivos |

Nada foi pulado por contenção na base nova: `5e22d1c` não contém
`capturas-prova-b11editor/`, nem os dois roteiros `b11editor`, nem a
sonda `sel-vazia` no shim nem no `casca.html`. A fatia inteira era
necessária e entrou.

## Conflitos e resolução em união

1. **`casca.html` (conflito real):** nunca editado à mão. Restaurada
   a versão da base (`git checkout --ours`, byte-idêntica a
   `5e22d1c`) e regenerado das fontes mescladas:
   `node scripts/gerar-shim-casca.mjs` → CSP
   `sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=` →
   `sha256-0Z0yUiRW+0h4BOMTWsCN9u7nWmz/bhgNa0GoPog95S8=` (3
   ocorrências). Segunda corrida: `shim inalterado
   (sha256-0Z0yUiRW+0h4BOMTWsCN9u7nWmz/bhgNa0GoPog95S8=)`
   (idempotente). União provada pelo diff do regenerado contra
   `5e22d1c` (25 inserções, 1 remoção: só o bloco `sel-vazia`
   embutido e a linha do CSP mudam; `casca-real/src/` intocado) e
   por `grep -c sel-vazia casca.html` = 1 no arquivo final.
2. **`casca-real/shim-boot.mjs` (auto-merge, união conferida nos
   dois sentidos):** diff contra `5e22d1c` é só `+24` linhas: a
   fase `sel-vazia` dentro do `leitor-sel` (espera só o botão
   `Abrir`, 60 s), zero remoções. Conferência por conjunto de
   linhas (base `d6a2642` → cada lado → mesclado): linhas
   adicionadas pelo lado base ausentes no mesclado = 0; linhas
   adicionadas pelo lado fatia ausentes no mesclado = 0;
   `sel-vazia` ×1, `vazia-ok` ×1 no mesclado. O blob de trabalho
   da fatia é o mesmo do pré-merge anterior (`144fc97`).
3. **`PARIDADE.md` (conflito real, 4 hunks → união sem duplicar):**
   logo após a nota `editor P0`, os dois lados traziam notas P1/P2:
   a mainline, as do repreparo 2 do Editor P1/P2 já mescladas; a
   fatia, as da prep mais a nota `capturas editor`. Resolução por
   hunk: (1) título da P1 — fica o da mainline (`Nota editor P1
   repreparo 2 (2026-12-12, sobre d6a2642; ...)`); (2) frase do
   `no-model` — fica a da mainline (`recusar o ligar ... (status
   desligado com reason: null, fiel)`); (3) bloco `Nota editor P1
   recheck R2 repreparo 2` — fica (só existia na mainline); (4)
   bloco `Nota capturas editor (B.11, sem caixa própria)` — entra
   o da fatia (17 linhas, só existia na reprep2). O bloco da nota
   P2 era idêntico dos dois lados: uma cópia. Conferência por
   conjunto de linhas: adicionadas base→mainline ausentes no
   mesclado = 0; base→fatia ausentes = 2 (exatamente o título da
   P1 e a frase do `no-model` da prep, substituídos pelas versões
   da mainline, mais precisas — nada de conteúdo perdido; é a
   deduplicação pedida no limite do REPREP2 "Deduplicar notas
   ressuscitadas, se Editor P1/P2 mesclar antes"). Cada nota
   aparece exatamente 1× no mesclado. Nenhuma linha com caixa
   (`[x]`/`[~]`/`[ ]`) tocada: as 54 linhas de caixa são
   byte-idênticas entre `5e22d1c` e o mesclado (e a reprep2 também
   não as tocava desde a base comum).
4. **Demais arquivos (entrada limpa, sem contraparte na base):**
   20 PNGs em `capturas-prova-b11editor/` (conferidos com `sips`
   nesta worktree: 20× 2382×1526),
   `scripts/capturar-153-b11editor.mjs`,
   `scripts/provar-tauri-b11editor.mjs`,
   `RESULTADO-B11-CAPTURAS-EDITOR.md` e
   `RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md` — transplantados
   byte a byte da reprep2 (diff contra `099bfec` vazio nos cinco
   alvos), sem recaptura e sem rodar os harnesses. Arquivos fora
   da fatia intocados: a reprep2 não os toca desde a base comum
   `d6a2642`, e `ESTADO.md` ficou fora do merge (hash inalterado).

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree, todas
exit 0, nenhuma falha a isolar:

- `npm ci`: exit 0 (0 vulnerabilities; aviso de install-scripts do
  `fsevents` sem efeito nas provas).
- `npm test` completo: **655 pass / 0 fail** (655 tests, 8 suites,
  0 cancelled, 0 skipped), exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **268 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**,
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: CSP
  `sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=` →
  `sha256-0Z0yUiRW+0h4BOMTWsCN9u7nWmz/bhgNa0GoPog95S8=`
  (3 ocorrências); segunda corrida `shim inalterado`.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa; o `target-tauri`
  compartilhado não foi usado. Nenhum número de cargo é afirmado
  para esta árvore. A fatia não toca Rust (só sonda JS no shim,
  `casca.html` regenerado, scripts e PNGs); o risco residual é o
  da árvore já mergeada na base, não desta fatia.
- **test:janela/test:atualizador pendentes para a suíte do merge**
  — não rodados neste pré-merge por instrução expressa; nenhum
  número deles é afirmado para esta árvore.
- **Sem recaptura neste pré-merge:** o par foi fotografado na prep
  (árvore `e5f1fae`/`e74e13e`) e transplantado byte a byte pela
  reprep2 e por este merge; os harnesses
  `capturar-153-b11editor` / `provar-tauri-b11editor` não foram
  re-executados sobre `5e22d1c`. Rodá-los de novo é trabalho de
  captura novo, não deste transplante.

## Limites herdados da reprep (ver REPREP2, sem mudança)

Do `RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md` transplantado pelo
merge, seção "Limites herdados da prep", sem mudança: diálogo
nativo só na fiel (porte pela costura `SUMMA_NATIVO_CASCA_ESCOLHA`,
diálogo nativo do porte provado na B.6); "tinta" = observação
digitada, não traço à mão livre; item `no-model` sem foto, com
prova de verbo; homônimos do chat sem foto, com prova de teste;
capturas sob sessão GUI paralela no mesmo Mac (travas de pílula e
ciclos de arrasto); sem recaptura no transplante.
