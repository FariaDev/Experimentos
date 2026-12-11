# ESTADO — summa-nativo fase 1 (retomada rápida)

Atualizado em 2026-12-10 ~21:25 BRT pelo orquestrador. Um contexto novo
retoma só por este arquivo + `PARIDADE.md` nesta pasta + `REGRAS.md`.

## Onde estamos

- Branch `summa-nativo/fase-1` em worktree
  `/Users/would/.t3/worktrees/Experimentos/summa-nativo-fase-0-f2f4770ccba88315`.
  Repo FariaDev/Experimentos (privado), tudo sob `summa-nativo/`.
  Commits com trailer `Co-Authored-By: Claude Opus 5.5`. Sem push.
- Fase 0 fechada: recomendação do Duet = Tauri 2 (GPUI vira caminho
  nativo de longo prazo; Rune não adotar agora).
- Etapa A fechada e mesclada: A.1 memória (638,1 → 537,8 MB pós-rolagem),
  A.2 harness de janela 8/8 (driver bloqueado no macOS provado),
  A.3 instaladores (macOS assinado/verificado; Win/Linux só CI),
  A.4 atualizador local 3/3 (chave privada de teste fora do git,
  verificado por grep no histórico: 0 hits).
- Etapa B em curso, porte 1:1 (ver PARIDADE.md):
  - B.1 casca/boot MESCLADA (`1fd767b`+`2f71616`, merge `57066eb`):
    renderer real 1.5.3 boota no Tauri com `SUMMA_NATIVO_CASCA=1`,
    shim `window.desk` mínimo (resto stub nomeado logado).
  - B.2 leitor PDF real SOBRE A CASCA: MESCLADA (3c8f9f5+ff149dc+ab24f25,
    merge b8779f1): abrir/salto 700→710/busca/rolagem/zoom/seleção iguais
    à 1.5.3 lado a lado; 10 DECISÃOs nomeadas no RESULTADO-B2.md.
  - B.3 chat/tutor sobre a casca: a lançar (connect + providers/status
    reais + um turno em streaming; resolve a DECISÃO B.2 nº 5).

## Subagente ativo

- B.3 (tutor/chat): task `2fe84d44-d56a-4d41-83ea-61af6eb1b3a9`,
  worktree `/Users/would/.t3/worktrees/Experimentos/t3-06c264cc-a24a7b662a4d3835`,
  branch `t3/06c264cc`, a partir de `deefde6`. Escopo: connect +
  providers/status reais no formato, um turno em streaming
  determinístico isolado (sem provider real), capturas lado a lado,
  regressão zero, RESULTADO-B3.md.

## Próximos passos (Etapa B, na ordem do inventário)

1. Recolher B.2, verificar, mesclar, MARCO com saídas reais.
2. Partes seguintes pelo inventário de RESULTADO-B1.md: chat/OpenCode
   (53 hosts), GeoGebra real + offline, Conferir, config/i18n/telas de
   config + setup, Livros/estudo/revisão, resto (atividades etc.),
   fechando com atualizador/instaladores de produção. Cada parte:
   MARCO + capturas 1.5.3 × Tauri claro/escuro + itens do PARIDADE.md.
3. Parar antes de levar o porte para FariaDev/summa (isso é Lucas /
   orquestrador da Summa, depois).

## Decisões do Duet/Lucas vigentes

- Fase 1 aprovada pelo Lucas: Etapa A (riscos) depois Etapa B (porte).
- Porte 1:1 à 1.5.3 (00:20 UTC): sem redesenho nem corte; diferença
  inevitável = `DECISÃO PARA O DUET:` antes de aceitar. Checklist em
  PARIDADE.md; cada MARCO marca itens com capturas lado a lado.
- Só subagentes Ember 1.1 (`muse-ember-1.1`, effort max, worktree).
  Max 7 agentes no Mac contando a Summa. Disco ≥ 25 GB livres!;
  build pesado só pela trava `comum/pesado.sh` (CARGO_TARGET_DIR
  compartilhado por framework em ~/Library/Caches/summa-nativo/).
  Nenhum agente novo depois de 16/12 04:59 BRT sem o Lucas.
- Protocolo: MARCO por entrega com saída real de teste/build, medição
  com mesma ferramenta/base e commits. `DECISÃO PARA O DUET:` quando
  precisar; reversível pode seguir após a leitura do Duet + 10 min
  marcando "seguida sem resposta"; irreversível espera. Leituras do
  Duet de 2 em 2 h (:21 das horas pares UTC).
- Contexto (00:20 UTC): manter este ESTADO.md sempre atualizado.
  Compactação do Muse: a chave EXISTE — `context_compaction` com
  `soft_threshold`/`hard_threshold` como FRAÇÃO do limite (provado no
  validador `muse config validate`: 0.4/0.45 válidos e
  user_overridable; 400000 recusado no mesmo campo). Em contexto de
  1M, 0.4 ≈ 400k. A escrita em `~/.config/muse/settings.json` foi
  RECUSADA pela ferramenta de edição (caminho fora da worktree) e o
  fallback via shell não é autorizado neste modo de aprovação — logo
  NÃO configurado ainda. Snippet: `"context_compaction":
  {"soft_threshold": 0.4, "hard_threshold": 0.45}` no settings.json
  do usuário (vale na próxima partida do Muse, threads novas
  inclusas). Contexto desta thread: já auto-compactou uma vez.

## Fatos operacionais

- Summa só leitura: cópia da tag v1.5.3 em `/tmp/summa-nativo-ref`
  (nunca editar/buildar lá). Nunca tocar `~/Developer/summa`,
  FariaDev/summa, vault/config reais; PDFs só sintéticos.
- Armadilhas medidas: (1) `ELECTRON_RUN_AS_NODE=1` vazado do ambiente
  das sessões faz o binário Electron rodar como Node puro — desliga
  para lançar a 1.5.3 (`env -u ELECTRON_RUN_AS_NODE`). (2) O binário
  do target compartilhado é sobrescrito por build de outra worktree:
  quem prova deve copiar o binário ou reconstruir pela trava logo
  antes (DECISÃO B.2 nº 10). (3) A Summa.app instalada é a 1.5.2; a
  fonte 1.5.3 executável é a cópia de `desk` isolada ou a de
  `/tmp/summa-nativo-base`.
- Medição comum: `medidas/medir.mjs` (SUMMA_NATIVO_MEDIR=1 emite
  primeira_pintura/primeira_pagina_pdf/rolagem_fim; SUMMA_NATIVO_TEMA;
  SUMMA_NATIVO_CASCA=1 boota a casca real B.1+).
- Testes do app: `npm test`, `cargo test`, `npm run test:janela` (8/8),
  `npm run test:atualizador` (3/3, chave em
  ~/Library/Caches/summa-nativo/atualizador-teste-chaves/, modo 600).
- Disco anda em 27–29 GB livres; snapshots locais saem com
  `tmutil thinlocalsnapshots / 999999999999 4` (só o orquestrador).
