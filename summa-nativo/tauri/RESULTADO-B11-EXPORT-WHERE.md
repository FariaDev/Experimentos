# RESULTADO B11 — export-where: pasta inicial do diálogo de exportar + mesa limpa

Fatia: corrigir a divergência nº 1 das capturas-porte no diálogo de
exportar (`exportChat`): o porte abria o save-dialog em `exported` e a
1.5.3 em `Summa`; as fotos do porte traziam sobras de semente na barra
da mesa. Base `582eb9a` (`summa-nativo/fase-1`), worktree
`export-where`, branch local `t3/export-where`.

## Papel fiel × porte

| Papel | Fiel (1.5.3, `/tmp/summa-nativo-ref`) | Porte (esta fatia) |
|---|---|---|
| Regra da pasta | `desk/chat-export-host.cjs:69`: `<vaultPath>/Summa` se o cofre existe (`fs.existsSync`), senão `<runtime>/exported` | `janela.rs:940` `pasta_sugerida_exportacao` espelha a regra; `janela.rs:985` chama com o `vaultPath` lido por `config.rs:79` `vault_path_do_dir` (do `config.json` isolado) |
| Gatilho no renderer | `window.desk.exportChat()` | `apoio-shim.mjs:742-766` `exportChat` (POST de garantia da sessão + GET de mensagens + `casca_exportar_chat` via `janela.rs:985`) |
| Nome do arquivo | `chat-export-host.cjs:66-68` (`Mesa — <curso> — <AAAA-MM-DD HH.MM>.md`) | mesmo formato no comando Rust (fatia B11-exportchat, `9f24987`) |
| Barra da mesa (selos) | mesa limpa: `Nenhum material`, sem plano-agora, sem selo de caderno | semente do harness `scripts/semente-mesa-limpa.mjs:40` via `semente-b11f3.mjs:66` (`sementeRevisaoFutura(30)`); sonda `shim-boot.mjs:4453` (`sondarProvaExportPend`) loga a barra (`shim-boot.mjs:4464-4467`) |

## Causas

1. **Pasta `exported`**: o porte sugeria sempre `<casca>/exported`. A
   fiel sugere `<vault>/Summa` quando o cofre existe — é a regra do
   `chat-export-host.cjs:69`, não um custom do harness.
2. **Sobras na barra da mesa**: a semente das capturas do porte
   ocupava as lojas com revisão vencida/para hoje e plano com tarefa
   aberta, o que renderiza selos (`estudo-shim.mjs` via import em
   `shim-boot.mjs:31`). A fiel nasce limpa porque o vault sintético
   dela não tem essas lojas ocupadas. Correção no harness, não no
   produto: `semente-mesa-limpa.mjs` ocupa o mínimo que renderiza
   limpo (plano só com tarefa já marcada; revisão com vencimento em
   +30 dias via `montarSementeRevisao`/`sementeRevisaoFutura` de
   `semente-b11f3.mjs:27,66`). O produto B.7 não mudou.
3. **Correção extra achada em prova** (mesmo caminho, irmã do
   `9f24987`): o `exportChat` do shim lia as mensagens por GET sem
   garantir a sessão no servidor; com o servidor reiniciado (ou o
   fake), o GET respondia 404 e o diálogo nunca abria. Agora há POST
   idempotente de `/api/session` antes do GET (`apoio-shim.mjs:756-760`),
   mesmo padrão de `sessaoCorrenteCompleta`. O merge reconcilia com
   a irmã.

## Testes (saídas reais desta fatia)

- `cargo test pasta_sugerida_exportacao_espelha_a_fiel` — ok
  (`janela.rs:1248`): cofre existente → `<vault>/Summa`; cofre
  ausente → `<casca>/exported`.
- `cargo test` (suíte completa via `pesado.sh`, log em
  `/tmp/export-where-cargo.log`): `147 passed; 0 failed; 1 ignored`.
- `npm test` (`/tmp/export-where-npmtest.log`): `tests 525, pass 525,
  fail 0` — inclui `tests/casca-b11-exportwhere.test.mjs` (3 testes:
  guarda de matéria sintética da sonda, dispatch `exportpend`,
  semente de mesa limpa) e a allowlist atualizada em
  `tests/casca-b11-fatia15.test.mjs`.
- `npm run check`: `sintaxe ok em 227 arquivos`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu)`.
- `casca.html` regenerado por `node scripts/gerar-shim-casca.mjs`
  (CSP final `sha256-z/PWv3uhCDmtIuVYai1muxGohCbl/F7YBUV9Mz6g8js=`);
  `casca-real/src/` intocado (diff vazio conferido).

## Fotos do par (2382×1526, conferidas olhando)

Em `capturas-prova-b11exportwhere/`:

- `153-claro-export-dialogo.png` / `153-escuro-export-dialogo.png`
  (fiel): `Where: Summa`, mesa limpa.
- `153-claro-export-toast.png` / `153-escuro-export-toast.png`
  (fiel): toast `Sessão exportada: Mesa — Estudo (B.1) — … .md`,
  mesa limpa.
- `tauri-claro-export-dialogo.png` / `tauri-escuro-export-dialogo.png`
  (porte): `Where: Summa`, mesa limpa. Log da prova:
  `pasta sugerida=<vault-sintetico>/Summa` nos dois temas.
- `tauri-claro-export-toast.png` / `tauri-escuro-export-toast.png`
  (porte): toast `Sessão exportada: Mesa — Estudo (B.1) — 2026-12-12
  10.52.md`, arquivo gravado em `vault/Summa`, barra da mesa limpa
  (`planoAgora="" cadernoSelo="0" seloVisivel=não` na sonda).

Scripts de captura: `scripts/capturar-153-exportwhere.mjs` (fiel) e
`scripts/provar-tauri-exportwhere.mjs` (porte), ambos com o
isolamento obrigatório de `scripts/isolamento-captura.mjs`
(`--user-data-dir` temporário, HOME/TMPDIR temporários, vault
sintético; a sonda aborta se a matéria sintética `Estudo (B.1)` não
aparecer). Nenhum contato com dado real do Lucas.

## Limites honestos

- **Faixa do Dock nas fotos de diálogo do porte**: o painel nativo do
  Tauri é janela separada e o tiro `-l` o perde; a foto de diálogo do
  porte usa retângulo em pontos (sai 2382×1526 exatos, medido), com a
  faixa do Dock na borda esquerda. As fotos de toast do porte e todas
  as da fiel são enquadramento exato de janela.
- **Minuto do cabeçalho da sessão**: a fiel recria a sessão legada com
  `started` = agora (foto: `09:41`); o porte usa o rótulo semeado
  (`05:57`). É relógio de prova, não produto — o requisito desta fatia
  (pasta inicial e barra da mesa iguais) está igual nos dois lados.
- **Colisão mecânica no merge**: a sonda `exportpend` e a correção do
  POST no `exportChat` sobrepõem as branches irmãs (`9f24987`,
  capturas-porte); reconciliar por união na mesclagem.
- `exportChat` segue `[~]` no PARIDADE (só nota datada abaixo); a
  caixa vira `[x]` no merge, por decisão do orquestrador.

## Nota pós-merge (12/12, orquestrador)

A faixa do Dock nas fotos `tauri-*-export-dialogo.png` é enquadramento
de captura: o painel nativo do Tauri é janela separada e o tiro por
retângulo (2382×1526, igual nos dois lados) inclui a borda esquerda do
desktop. Recortando só a janela do diálogo, o conteúdo é o mesmo nos
dois lados e temas: campo Save As com o nome da mesa, Tags vazio,
`Where: Summa`, botões Cancel/Save. Conferido olhando as quatro fotos
de diálogo (12/12).
