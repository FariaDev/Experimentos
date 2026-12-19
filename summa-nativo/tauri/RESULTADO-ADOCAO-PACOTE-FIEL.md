# RESULTADO — adoção de pacote importado fiel à 1.5.3 (`adocao-pacote-fiel`)
## Correção da revisão do Duet (18/12)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/adocao-pacote-fiel`, branch
`t3/adocao-pacote-fiel`, base `91b65083`. Pedido
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-adocao-pacote-fiel-correcao.md` + `comum-regras.md`
(relatório curto, sem diff; `CARGO_TARGET_DIR=orq5/target-agentes`;
`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`). Sem subagentes, sem abrir o app/captura,
sem dados reais, sem `npm install`, sem `pkill/killall/kill` por nome; `casca-real/src` intocado;
`casca.html` regenerado 2× pelo gerador oficial (2ª passagem: `gerar-shim-casca: shim inalterado`).

Implementação: `533b1154537f75a0f20bf710d6be140bb628bca9` (correção + testes + prova +
casca.html; o relatório é commit posterior `[skip ci]`). CI do push na branch: run
`50378878446` — `success`, headSha `533b1154537f75a0f20bf710d6be140bb628bca9` —
https://github.com/FariaDev/Experimentos/actions/runs/50378878446 — `checagem rápida`
(windows/macos/linux), `confirmar SHA`, `dois monitores Linux`, `notificacao Linux` e
`instaladores` (macos/linux/windows) todos verdes.

## 1. Revisão do Duet (18/12)

### 1.1 Ledger/banco não copiados
Grep em todos os arquivos do diff `91b65083..HEAD` da fatia (13 arquivos) e nos módulos da
adoção (`casca-real/adocao-pacote.mjs`, `anexos-conversa.mjs`, `config-metodos.mjs`, Rust
`adocao.rs`, `adocao_testes.rs`, `anexos_conversa.rs`, `config.rs`): 0 ocorrências de
`opencode-servers.json` e `opencode.db`. O host Rust grava só caminhos fechados:
`casca_adocao_gravar_loja` em `estudo/review.json`, `estudo/pdf-notes.json`, `bookmarks.json`,
`resume.json` (`LOJAS`); `casca_adocao_criar_conversa`/`casca_conversa_gravar` em
`conversations/<claude|opencode>-<uuid>.json`; `casca_conversa_anexo_gravar` em
`conversations/attachments/<engine>-<uuid>/<sha256>.<ext>`; `casca_config_gravar` em
`config.json`; `casca_gravar_estado` em `estado.json`. Nenhum copia ledger ou banco.

### 1.2 Extras crus do config.json (ajuste em Rust)
`casca_config_gravar` (`src-tauri/src/config.rs:529-642`) lê o `config.json` cru do disco e
mescla por cima do normalizado recebido (`mesclar_extras_config`), espelho de
`writeConfigPreservingExtras` (`desk/config-write.cjs:13-33`): extras no topo, em `desk`, em
`desk.panels[i]` por índice e em `courses[i]` por `id` (mapa de id, última ocorrência vence,
como o `Map` fiel). Cru ausente/não-objeto grava o normalizado como antes; formato atual
preservado. O ajuste fica em Rust (no comando que `adotarCursoImportado` chama,
`config-metodos.mjs:854-864`) e é espelhado no invoke falso dos testes
(`tests/apoio-adocao-pacote.mjs`). Testes: Rust
`config::testes::config_gravar_preserva_extras_crus_como_write_config_preserving_extras`; shim
`tests/casca-adocao-pacote-fiel.test.mjs:400` (topo, `desk`, `desk.panels[0/1]` e `courses[i]`
por id); prova `extras-crus-config` compara o `config.json` final com a 1.5.3 real.

### 1.3 Imagens de conversa externalizadas como a 1.5.3
`casca-real/adocao-pacote.mjs:176-209` segue a sequência fiel de `adoptPackage`
(`adopt-package.cjs:53-64`) → `createNativeConversation` → `updateNativeConversation`
(`conversations.cjs:338,366`) → `attachments.storeMessages`/`externalizeMessages`
(`conversation-attachments.cjs:68-177`): publica o descritor vazio via
`casca_adocao_criar_conversa`, normaliza (`normalizarMensagensLegadas`), externaliza cada
`type:'image'` com `data` base64 via `externalizarMensagensDaConversa`/`casca_conversa_anexo_gravar`
para `conversations/attachments/<claude|opencode>-<uuid>/<sha256>.<ext>` (extensão por mime,
`bin` se desconhecido) e grava o descritor final via `casca_conversa_gravar`; a mensagem guarda
`{type:'image', attachment, mimeType, source?, bytes}` sem `data`. Rollback: na 1.5.3 o `catch`
de `adopt-package.cjs:67-70` remove só os descritores criados (`created`), deixando a pasta de
anexos órfã em falha; o porte desfaz a conversa criada via `remover_conversa`/`desfazer`,
apagando descritor + anexos (rollback coerente). A prova confirma os dois comportamentos em
`conversa-fora-da-pasta` e `falha-ao-gravar-config`. Provas: `sucesso` com mensagem de imagem
base64 (bytes, sha256, extensão `.png`, caminho
`conversations/attachments/claude-<uuid>/<sha256>.png` e referência da mensagem iguais à
1.5.3); `store-ja-com-outras-materias` (anexos iguais). Testes de shim:
`tests/casca-adocao-pacote-fiel.test.mjs:441,469` (vermelho antes, verde depois).

### 1.4 Allowlist (poda mantida, prova)
Allowlist da base `91b65083` sobre o código novo: exit 1 — `scripts/guarda-sementes-allowlist.json:
entrada órfã casca-real/shim-boot.mjs backupPreguicoso (não há semente correspondente fora do
módulo); remova ou corrija.` Com a poda atual: exit 0 — `guarda-sementes: ok — nenhuma semente
fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s)
na allowlist conferem; 148 declarações no módulo travado.` Nenhuma entrada nova.

## 2. Provas e gates

- Vermelho (código sem a correção, `node --test tests/casca-adocao-pacote-fiel.test.mjs`):
  `tests 10 / pass 7 / fail 3` — `extra desconhecido no topo preservado` (actual `undefined`,
  expected `{versao: 7, chaves: ['a','b']}`); `a mensagem guarda a referência do anexo, sem data
  inline` (actual `{type:'image', data:'UE5HLVNJTlRFVElDTy1BRE9DQU8tSU1BR0VN', ...}`, esperado
  `attachment: 0cc27a...png, bytes: 27, sem data`); `a adoção externalizou o anexo antes da
  config` (actual `false`).
- Verde depois: `tests 10 / pass 10 / fail 0`.
- `node scripts/provar-adocao-pacote-153.mjs <desk 1.5.3>`:
  `provar-adocao-pacote-153: 9 caso(s) ok contra a 1.5.3 real (desk)` — sucesso (4 lojas + 2
  conversas + config + courseStates + anexos iguais), store-ja-com-outras-materias,
  resume-xopp-fora-das-raizes, link-simbolico, json-invalido, conversa-fora-da-pasta,
  falha-ao-gravar-config, id-repetido, extras-crus-config.
- `npm run check`: `sintaxe ok em 590 arquivos`; `guarda-sementes: ok ... 57 entrada(s) na
  allowlist conferem`.
- `npm test`: 1829 testes, 1826 pass, 0 fail, 3 skipped.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com `desk/src` v1.5.3.
- `npm run test:tear`: `200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: ok.
- `cargo test --lib --offline` via `../comum/pesado.sh` com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` e
  `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`: `454 passed; 0 failed;
  1 ignored` (inclui o teste novo de extras do config).

Citações 1.5.3: `desk/config-write.cjs:13-33`; `desk/src/study-data/adopt-package.cjs:22-72`;
`desk/src/agents/conversations.cjs:338,366`; `desk/src/agents/conversation-attachments.cjs:68-177`;
`desk/main.cjs:280-285`; `desk/src/locales/pt-BR.json:988-990`.

## 3. Lacunas restantes

- Rollback: o porte limpa os anexos criados em falha; a 1.5.3 deixa anexos órfãos (só remove
  descritores). Divergência intencional documentada acima.
- `resume.xopp` fora das raízes continua filtrado pelo `conjuntoXopp` na leitura do payload do
  porte (no `resume.json` gravado preserva o interno como na 1.5.3).
- Layout dos stores do porte preservado (`estudo/review.json`, `estudo/pdf-notes.json`,
  `bookmarks.json`/`resume.json` na raiz, `estado.json`), diferente do `runtime/review.json` da
  1.5.3.
