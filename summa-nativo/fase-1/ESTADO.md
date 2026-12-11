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
  - B.3 chat/tutor: MESCLADA (bdd3fed+106b500, merge 89aacbd): connect
    real nos formatos, turno streaming contra fake determinístico no
    protocolo opencode real, lado a lado igual, 17 DECISÃOs no
    RESULTADO-B3.md. Regressão do agente 32/32+7/7+8/8+3/3.
  - B.4 GeoGebra: MESCLADA (c647983 + capturas 6280b90, merge 66bc087):
    aba real web+offline mesa-ggb:// (pack 5.4.938.0, URL 1.5.3 da 404),
    comandos A/B/reta e snapshot/restore provados lado a lado; 9
    DECISÃOs no RESULTADO-B4.md. Regressão do agente 48/48+11/11+8/8+3/3.
  - B.5 Conferir: MESCLADA (0b5b627+8f593d6+0b576b9+884b708, merge
    b1fc0d8): botão/atalhos listam e capturam a janela real do
    Xournal++ via ScreenCaptureKit em Rust, anexam à bandeja com o
    mesmo toast, lado a lado claro/escuro; 9 DECISÃOs no
    RESULTADO-B5.md. Regressão do agente 58/58+13/13+8/8+3/3.
  - Correções do orquestrador pós-B.4: ponte do GeoGebra valida a
    fonte e usa origem-alvo explícita (f255a42); destinos das 36
    diferenças no PARIDADE.md (7d1f0d2); gerador do shim normaliza
    CRLF→LF (5dcb4ea, falha windows do CI run 48697844917).
  - Publicação (decisão do Lucas, opção A): repo FariaDev/Experimentos
    PÚBLICO, branch summa-nativo/fase-1 enviada (18ce93f). Gitleaks
    no delta pós-auditoria: 0 findings; chave do atualizador fora do
    git (0600 em ~/Library/Caches). CI run 48697844917: linux OK com
    artefato, windows FALHOU (CRLF do gerador), macos CANCELADO sem
    runner (2 s). Suíte do orquestrador no merge pré-B.5 e no merge
    b1fc0d8: npm 48/48→58/58, cargo 11/11→13/13, janela 8/8,
    atualizador 3/3.

## Subagente ativo

- B.8 resto do chat/hosts: MESCLADA (4bafc95+d90361f+9e8a649+
  bb4a280, merge 4349bde): SSE completo com reconexão, MCP mesa,
  anexos reais, sessões/biblioteca, retry com revert, compactação
  com resumo, steer com fila, onGgbOpen, cardDraft e preview;
  fecha destinos B.3 nº 2,4,5,6,7,8,9,10,11,12,13,17, B.4 nº 8 e
  B.7 nº 3/6; B.7 nº 4 vira DECISÃO B.8 nº 10 (dono chat/prova).
  Par escuro do setup virgem entregue (B.6 cobre claro, B.8 escuro).
  Agente e orquestrador no merge: 105/105, 31+1ignored, 8/8, 3/3.
- B.7 Livros/estudo/revisão: MESCLADA (263fb9b, merge db33a5b):
  Livros funcional (estante/leitura/índice), Plano/revisões/
  estatísticas, atividades e cards até a persistência, tinta real
  (fecha B.2 nº 4); 8 DECISÃOs no RESULTADO-B7.md. Agente e
  orquestrador no merge: 99/99, 25+1ignored, 8/8, 3/3.
- Revisão Duet 04:25 UTC cumprida: teste real do cofre rodado pelo
  orquestrador (1 passed, saída no MARCO da B.7); separador do
  GeoGebra de volta ao fiel split('\n') (0d80402) com correção em
  "Correções para depois"; lacunas de verificação com dono no
  PARIDADE (TCC→final, provedor real→chat/produção, traySave→boot
  final, chave pela tela→chat); DECISÃO das 20 diferenças enviada
  ao Duet (não-visíveis seguidas sem resposta).
- B.6 config/i18n/setup: MESCLADA (a8d53a4, merge 12626e3):
  Configurações inteira real sobre config.json isolado, setup virgem
  funcional dos dois lados, en completo pt→en→pt, diálogo nativo no
  Abrir PDF (fecha B.2 nº 1), título sincronizado (fecha B.2 nº 6 no
  título), cofre Keychain por FFI (fecha B.3 nº 14 no comando);
  9 DECISÃOs no RESULTADO-B6.md. Agente 79/79+18/1ignored+8/8+3/3;
  orquestrador no merge: 79/79, 18 passed+1 ignored, 8/8, 3/3.
- CI run 6 (48705639448): implementation windows/linux/macos SUCCESS
  com artefatos dos três SOs (15.227.316 / 102.788.187 / 16.175.696 B).
  Correções que fecharam o macOS: CRLF do gerador (5dcb4ea), rótulo
  macos-15 (de5d77c), export da identidade resolvida (5ba6c0f) e
  .dmg diagnóstico no regime ad-hoc (0a66015).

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
  Compactação do Muse: CONFIGURADA e verificada por mim em
  `~/.config/muse/settings.json` — `"context_compaction":
  {"soft_threshold": 0.4, "hard_threshold": 0.45}` (fração do limite;
  em 1M, soft ≈ 400k). Aplicada por agente irmão via prompt do Lucas;
  releitura confirma as chaves antigas intactas. Vale a partir da
  próxima partida do Muse (sessões/subagentes novos inclusos).
  Esta thread já auto-compactou uma vez antes da configuração.

