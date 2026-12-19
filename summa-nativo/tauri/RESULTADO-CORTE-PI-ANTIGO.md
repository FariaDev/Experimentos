# RESULTADO — Corte #1: Pi antigo (sessões `.jsonl` legadas)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/corte-pi-antigo`, branch
`t3/corte-pi-antigo`, base `7a621fbe`. Sem build, sem app/fiel, sem captura, sem dados reais,
sem subagentes, sem `npm install`; `casca-real/src/` não editado (fidelidade 673); `casca.html`
só pelo gerador (2×). Commits sem `Co-Authored-By`.

## Decisão

Decisão do Lucas (Duet 18/12), candidato #1 de `orq5/candidatos-corte.md`: cortar do porte o
**Pi antigo** — leitura/listagem/retomada/handoff de sessões legadas em `.jsonl` (`ENGINE_PI`,
rótulo `Pi (antigo)` / `engine.legacyPi`, `legacyHistory`, `leitor-legado` e compat em
`conversations`/`session-handoff`/`free-session`/`chat-export`/`course-state`). Nada de dados
do usuário é apagado ou alterado: os `.jsonl` ficam intocados no disco e só deixam de ser
lidos/listados/retomados/handoffados; o rótulo `Pi (antigo)` não aparece. Claude/OpenCode
legados ficam como estão (somente leitura e retomada `opencode`).

Fontes 1.5.3 (só leitura em `~/Developer/summa/desk`): `src/agents/conversations.cjs:51,396-402,435`
(`ENGINE_PI`, fallback `conversationEngine`/`startedFromPiPath`), `src/course-conversations.mjs:106,120`
(`engine.legacyPi` → "Pi (antigo)"), `free-session-host.cjs:31,65` (`usableNativePath`/freeEngine),
`session-handoff-host.cjs:66-222` (`legacyHistory`/digest de `.jsonl`), `src/main.mjs:280`
(`connectOpenedConversation`/`legacyContinue`), `chat-export-host.cjs:37-42` (export lia o JSONL).

## Ficha do corte (o que saiu do porte)

| Arquivo | Saída |
|---|---|
| `casca-real/leitor-legado.mjs` | removidos `RE_PI_LEGADO`, `analisarConversaPi`; `analisarDescritorLateral` só aceita `claude`/`opencode` (lateral `pi`→null); `montarAtividadesLegadas` sem ramo pi; guarda `ehArquivoPiLegado` só para excluir. |
| `casca-real/leitor-host.mjs` | `varrerConversas` não lista/lê `conversations/pi-*.jsonl`; `abrirConversa` recusa token `.jsonl` (`Conversa legada inválida`); `listarLateral` ignora mapping/reescrita de mainSession `.jsonl` pi. |
| `casca-real/loja-sessoes.mjs` | removido `inicioDaSessaoPorCaminho`/fallback `engine:'pi'`; `infoDaSessao` devolve null fora de descritor; `listaDoCurso` só admite descritor nativo (corrente `.jsonl` fica fora); `origemSemPiAntigo` suprime `origin.engine='pi'` do payload público (sem rótulo de linhagem). |
| `casca-real/loja-lateral.mjs` | busca de laterais só `claude`/`opencode`. |
| `casca-real/loja-conversa.mjs` | `origin.engine='pi'` continua legível em descritor nativo antigo, mas `lcOrigemNovaValida` recusa criar/patchar novo origin pi (erro espera `claude|opencode`). |
| `casca-real/sidechat-shim.mjs` | descritor `engine:'pi'` do store antigo é ignorado sem migrar (arquivo antigo preservado); removidos ramo pi de `normalizarDescritorLateralLegado` e de `payloadPara` (mensagens sempre resolvidas pelo descritor nativo). |
| `casca-real/livre-metodos.mjs` | sessão Livre com `nativePath` `pi-*.jsonl` não entra em `indice()`, não vira ativa em `garantirAtivo()` e não abre por `registrarPorToken`; registro segue intacto no estado bruto. |
| `casca-real/busca-*.mjs` | removidos `PI_SESSION_RE`/`candidatosPi` (estado/Livre + `conversations/pi-*`), `parsePiLine`/`extrairPi`/ramo de sidechat pi, `case 'pi'` e resolução `engine:'pi'`; free-session com `nativePath` pi fora dos candidatos; `busca-extracao` não usa mais `casca_legado_ler` para pi. |
| `casca-real/backup-regras.mjs` / `backup-metodos-shim.mjs` | removidos `mensagensPiSessao`/`textoMensagemPi` e o ramo `engine==='pi'` de `transcricaoDeConversaPacote`; prévia de pacote filtra conversas `pi` (lista e contagem). |
| `casca-real/apoio-shim.mjs` / `biblioteca-shim.mjs` / `shim-boot.mjs` | engines só `claude`/`opencode` (sem fallback `pi`); `newSession({carryFrom})` ignora origem `.jsonl` pi (sem origin/handoff/transcript do JSONL; nem lê o arquivo); `conversations` do Livre/legado nunca emite `pi`. |
| `src-tauri/src/legado.rs` | `casca_legado_listar` omite `conversations/pi-<n>.jsonl`; `casca_legado_ler`/`ler_base64` recusam com erro nomeado ("Pi antigo (.jsonl) cortado…"); arquivo preservado. |
| `src-tauri/src/pacote.rs` | exportação não varre `runtime/pi-*.jsonl` (removido `dono_sessao`); prévia/importação só consideram conversas `claude`/`opencode` (`motor_conversa_pacote`/`eh_nome_pi_pacote`), sem conversão de JSONL pi para descritor claude; manifesto de 1.5.3 com pi continua abrindo e as demais conversas importam. |
| `summa-nativo/fase-1/PARIDADE.md` | novo bloco `fora: cortado pelo Lucas 18/12 — Pi antigo…` e nota no `[x]` da linha 228 (Pi saiu; Claude/OpenCode ficam); contagem inalterada **44 `[x]` / 13 `[~]` / 0 `[ ]`**. |

`casca-real/src/` intocável: `ENGINE_PI`, `engine.legacyPi` e `conversation-handoff` seguem
byte-idênticos à 1.5.3 e ficam inalcançáveis porque o shim/Rust nunca devolvem sessão/linhagem
`pi`. `src-tauri/src/conversas.rs`, `migracao_reescrita.rs` (`.jsonl` copiado byte a byte) e
`restauracao.rs` (`piPath` de config, fora do corte de sessões) não precisaram mudar.

## Prova de dados intocados

- `tests/casca-corte-pi-antigo.test.mjs`: FS virtual com `conversations/pi-1700000000000.jsonl`
  e lateral `engine:'pi'`; SHA-256 do `.jsonl` antes/depois igual e `legadoVirtual` inteiro
  byte a byte igual; nenhuma chamada `casca_legado_ler`/`casca_conversa_ler` ao `.jsonl`;
  `casca_legado_listar` ainda devolve o nome no fake e o JS o ignora.
- Teste Rust `legado::pi_antigo_nao_lista_nem_le_e_preserva_bytes` (disco temporário real):
  não lista, `ler`/`ler_base64` recusam nomeando Pi antigo, `fs::read` antes = depois.
- Testes Rust de `pacote.rs`: `exportar_conversas_ignora_pi_jsonl` (raiz e `conversations/pi`
  preservados), `importar_passos_pula_pi_sem_converter_nem_gravar` (sem diretório `pi`, sem
  conteúdo JSONL no descritor claude) e `motor_conversa_pacote_exclui_pi_antigo`.

## Vermelho → verde

- **Vermelho** (código base `7a621fbe`, teste novo já criado; `node --test
  tests/casca-corte-pi-antigo.test.mjs`): `tests 10 / pass 1 / fail 9` — falham leitor
  (`analisarConversaPi`/`RE_PI_LEGADO` ainda exportados), prévia pacote (`mensagensPiSessao`
  2 mensagens), `loja-sessoes` (`engine:'pi'`/lista), free-session (índice/ativa pi), shim boot
  (biblioteca com `["Livre Pi antiga","pi"]`), handoff (`origin.session` JSONL pi), lateral
  pi aberto, free Livre e busca (`hits kind ["pi","pi"]`). O único verde era o hash intacto.
- **Verde** (árvore final, mesmo arquivo + 11º caso de linhagem `origin.engine='pi'`):
  `tests 11 / pass 11 / fail 0`. Testes existentes ajustados sem afrouxar os demais:
  `casca-leitor-conversas` (12/12; pi recusado/sem linha, claude/opencode/atividade/anexo
  mantidos), `casca-pasta-por-conversa` (6/6; pi token recusado, retomada opencode igual),
  `casca-busca-conversa` (4/4; sem duplicata pi, `pi-*.jsonl` sem hit/leitura, índice 13/13),
  `casca-retomada-sidechat-legado` (7/7; pi notFound, claude somente leitura),
  `casca-tutor-lateral-erros-finais` (11/11; `engineChanged` com claude),
  `casca-b11-r2-biblioteca` (10/10; fallback opencode), `casca-b11-r3-backup` (12/12; prévia
  filtra pi, claude mantido).

## Gates

- `git diff --check`: ok. `git status` limpo na base e pós-commit.
- `npm run check`: `sintaxe ok em 625 arquivos`; `guarda-sementes: ok` (57 entradas, 149 no módulo).
- `npm test`: `tests 1898 / pass 1895 / fail 0 / skipped 3` (3 pulos pré-existentes).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3`.
- `npm run test:tear`: `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`.
- `cargo test --lib --offline` via `../comum/pesado.sh` (`CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`,
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`): `536 passed; 0 failed; 1 ignored`
  (inclui os 4 testes Rust novos de `legado::`/`pacote::`).
- Gerador `node scripts/gerar-shim-casca.mjs` 2×: 1ª `CSP sha256-… → sha256-DsPf…`; 2ª
  `gerar-shim-casca: shim inalterado (sha256-DsPfDRf+qqPPajfNBbpmW55nS0/lm5AY76UE4fYbmFM=)`.
- CI 3 SOs no `headSha` exato: lido após push e reportado na resposta final (não no relatório).

## Fora do escopo (preservado) e lacunas

- **Claude/OpenCode legados** seguem somente leitura (principal e laterais) e a retomada
  `opencode` estabelecida/não estabelecida segue verde; descritores nativos antigos com
  `origin.engine='pi'` continuam legíveis (linhagem sem rótulo), sem criar novo handoff pi.
- `piPath` de configuração/restauração (`restauracao.rs`) não é sessão `.jsonl` e não mudou;
  `casca-real/src` (catálogo `engine.legacyPi`, `conversations.cjs` etc.) não foi editado.
- Sem app/Mac suite/captura (pedido): o par visual e o CI de 3 SOs ficam com a orquestradora.
- Scripts de captura/paridade (`scripts/comparar-busca-153.mjs`, `capturar-153-*`,
  fixtures de semente) ainda semeiam `pi-*.jsonl` para comparar com a 1.5.3; não foram
  tocados neste corte (fora do pedido) — se a orquestradora comparar busca/capturas contra a
  fiel, o lado do porte deixa de exibir pi por decisão do Lucas.
- Pacote `.mesa-materia` de 1.5.3 com conversas `pi`: o arquivo é preservado e as conversas
  claude/opencode importam; as entradas `pi` são puladas silenciosamente (sem conversão,
  sem aviso próprio; a contagem da prévia reflete só as consideradas).
- `casca-real/src/sidechat/sidechat.mjs` ainda tem `engine==='pi'?'Tutor'` e
  `course-conversations.mjs` o mapa `engine.legacyPi`; inalcançáveis pelo shim, não editados
  por serem cópia vendorizada byte-fiel.
