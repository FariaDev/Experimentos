# Resultado — xournal-Bp (B': sonda de credencial; PARADA em (A))

- Data: 19/12/2026 (America/Sao_Paulo). Worktree `/Volumes/Hd 1tb/summa-slices/xournal-Bp`, branch `t3/xournal-Bp`, base `7d55a25d022189bdf4ffd451d18848ffdf9c28c2`.
- Pedido: `orq5/pedido-xournal-Bp.md` + `comum-regras.md`. B' liberado pelo Duet 08:2x: sonda na cópia isolada, **modelo grátis + imagem**, nunca copiar `opencode.db`, token nunca em repo/log/CI; se a credencial for recusada, **parar em (A)** e pedir o login do Lucas. Xournal não foi cortado; app/shim/Rust/`casca.html`/allowlist/critérios/workflow/PARIDADE não foram tocados; nada escrito em `~/Developer/summa`.
- **Veredito: RECUSADO** — o provedor `opencode` respondeu ao turno mínimo com `Free usage limit reached. Connect a provider or subscribe to OpenCode Go to keep going, or switch models.` (mesma resposta em dois modelos grátis). Sem login/assinatura do Lucas, o caminho grátis não completa o turno; **o e2e real não foi executado** e a fatia para em (A).

## 1. Sonda de credencial (cópia isolada aprovada)

- Comando (novo harness): `node scripts/sondar-credencial-xournal.mjs --saida <fora-do-repo>`. Ele cria uma cópia temporária **fora do repo** com **só** `auth.json` + `opencode.json`/`opencode.jsonc` (16 KB; `semBancoInicial: true`; nenhum `opencode.db` real copiado), sobe um `opencode serve` efêmero com HOME/TMPDIR/XDG só da cópia, lê `GET /api/model`, escolhe **grátis custo-zero com imagem** (`scripts/modelo-gratis-ao-vivo.mjs`) do provedor `opencode` (não toca no `opencode-go`, que recusou credencial em 16/12) e envia um turno mínimo com a foto sintética `capturas-xournal-b1/fiel-claro-xournal.png` (token `7429`).
- Catálogo `/api/model` da cópia (7 grátis+imagem, o mesmo conjunto de 16/12): `opencode-go/subq-savant-1.4-free`, `opencode/deepseek-v4.1-flash-free`, `opencode/hy4-flash-free`, `opencode/mimo-v2.6-flash-free`, `opencode/muse-ember-1.1-free`, `opencode/nemotron-3.5-super-vl-free`, `opencode/subq-savant-1.4-free`. O `opencode-go` ficou fora por regra da sonda (caminho da credencial recusada).
- Turno 1 (`opencode/deepseek-v4.1-flash-free`): `POST /api/session` 200, `POST /session/<ses>/model` **204**, `POST /prompt` **200** (com `files:[{type:'file',mime:'image/png',uri:dataURL}]`), SSE `session.step.failed` + `session.execution.failed`, sem texto de assistente e **sem o token**; erro do provedor: `Free usage limit reached…`.
- Turno 2 (`opencode/nemotron-3.5-super-vl-free`, o VL que funcionou em 16/12): mesma sequência e **mesma recusa**; nenhum dos dois chegou a processar a imagem. Nenhum modelo pago foi escolhido; custo zero só na seleção, nenhuma resposta faturada.
- Evidência sanitizada (sem token/credencial/data URL): `orq5/xournal-Bp-artefatos/repo-script/sonda-credencial.json` e `.txt`; logs dos dois primeiros turnos em `orq5/xournal-Bp-artefatos/sonda-credencial-{deepseek,nemotron}.{json,txt,log}`. O JSON registra `veredito: recusado`, `custoZero: true`, `imagem: true`, `bancoDaCopiaBytes: 4096` e `limpeza: ok`.

## 2. Isolamento e limpeza (dados reais intactos)

- A cópia nasceu em `mkdtemp` fora do repo, com `auth.json`/config em modo 600; o serve criou o **próprio** banco (4.096 B) dentro dela — não é o banco real (1,5 GB), que nunca foi copiado nem lido. A cópia foi **apagada** ao fim (`rm -rf` só no prefixo `xournal-Bp-sonda-`; `[ -e ]` falso e nenhuma `xournal-Bp-copia*` restante).
- `auth.json` real conferido só por `stat`: **2.316 B**, `mtime` `1789229617` (igual ao registro de 16/12); só as chaves `openai`/`opencode-go` foram lidas (sem valores). `~/.config/opencode` não foi escrito. Os `opencode serve` do Lucas (PIDs `27840`, `90596`, `lstart` de 7/12) seguem vivos e intocados.
- Encerramento só dos PIDs lançados pela sonda (`86017`, `89661`, `95660` e o serve do script): `SIGTERM` → espera → `SIGKILL`; `encerrarOpencodeServeDaBaseSincrono` + `exigirSemServeSobrevivente` confirmaram `limpeza: ok`. Sem `pkill`/`killall`/`pgrep`; nenhuma base/cópia sobrou. Disco: `/Volumes/Hd 1tb` 266.446.136 KiB livres antes → 266.432.856 KiB depois (libera só o que a própria prova usou).
- Nenhum token, credencial, conteúdo de `auth.json` ou `opencode.db` foi para repo/log/CI; o teste de sanitização cobre `Bearer`/`Basic`/`sk-`/hex longo/data URL.

## 3. Por que não houve e2e (A)

- O pedido manda parar em (A) se a credencial for recusada; a recusa veio do **limite do plano grátis** (`Free usage limit reached`), não de credencial inválida. Mesmo assim o caminho B' (grátis+imagem, custo zero) **não fecha turno**; sem login/assinatura não há como provar a resposta com a imagem.
- Não rodei `provar-fiel-xournal-e2e.mjs --copia …` nem `provar-tauri-xournal-e2e.mjs --binario …` (fiel e porte, claro/escuro), não construí o porte e não abri app/Xournal++. O item 14 da PARIDADE segue `[~]`; Xournal não foi cortado. `--modelo` explícito continua pronto nos dois scripts para a retomada.

## 4. Harness novo (só prova, sem produto)

- `scripts/sondar-credencial-xournal.mjs`: sonda repetível, isolada, com veredito `aceito` (token na resposta) / `recusado` (falha/limite) / `inconclusivo`; saída sanitizada em JSON/TXT; códigos 0/3/1. Não toca app, shim, Rust, `casca.html`, allowlist, critérios ou workflow.
- `tests/xournal-bp-sonda-credencial.test.mjs` (5 testes): nunca copia o `opencode.db` real; escolhe grátis+imagem do provedor `opencode` e recusa o caminho `opencode-go`; veredito só com o token; sanitização; isolamento/limpeza pelo PID lançado.
- Referências de comportamento: o corpo do prompt com `files:[{type:'file',mime,uri}]` e o id `msg_…` seguem o medido no serve real (`casca-real/apoio-shim.mjs:363-378`, `:1488-1495`; `tests/casca-xournal-id-fio.test.mjs`); o modelo vai por `POST /session/<ses>/model` (`opencode-adapter-controls.mts:178-181`, citado em `shim-boot.mjs:963-965`), não no corpo do prompt (`opencode-adapter.cjs:396`); o SSE `/api/event` segue `casca-real/src/agents/opencode-http.cjs:11,101`.

## 5. Vermelho → verde

- **Vermelho** (teste antes do script): `node --test tests/xournal-bp-sonda-credencial.test.mjs` → `ERR_MODULE_NOT_FOUND` para `scripts/sondar-credencial-xournal.mjs`; `tests 1, pass 0, fail 1`.
- **Verde** (script implementado): `node --test tests/xournal-bp-sonda-credencial.test.mjs` → `tests 5, pass 5, fail 0`.
- Guardas que reprovaram a primeira versão do teste (e foram corrigidas no teste, não afrouxadas): `guardas-ci` lia `lancarAppIsolado(` como lançamento no próprio teste; `sem-pkill` lia as palavras proibidas no regex de asserção. Agora a varredura passa com o script e o teste versionados.

## 6. Gates (worktree, saídas reais; logs em `orq5/xournal-Bp-artefatos/gates/`)

- `git diff --check` e `git diff --cached --check`: `rc=0` (sem saída).
- `npm run check`: `rc=0` — `check: sintaxe ok em 683 arquivos.`; `guarda-sementes: ok — … 57 entrada(s) na allowlist conferem; 196 declarações no módulo travado.`
- `npm test`: `rc=0` — `tests 2038, suites 9, pass 2035, fail 0, cancelled 0, skipped 3, todo 0` (os 5 da sonda inclusos).
- `npm run verify:fidelidade`: `rc=0` — `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `rc=0` — `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`.
- Diff de produto: **vazio** (sem `casca.html`, `casca-real/src`, shim, Rust, workflow ou PARIDADE); só o script/teste e este relatório. Sem Mac suite e sem build (não pedidos; a fatia parou em (A)).

## 7. Comandos para a retomada (depois do login/assinatura do Lucas)

```sh
cd summa-nativo/tauri
node scripts/sondar-credencial-xournal.mjs --saida "/Volumes/Hd 1tb/summa-slices/orq5/xournal-Bp-artefatos/sonda-$(date +%s)"
# se veredito=aceito, e2e fiel e porte nos dois temas com o MESMO --modelo:
node scripts/provar-fiel-xournal-e2e.mjs --copia <copia> --saida <dir> --tema claro --modelo <provider/id>
node scripts/provar-fiel-xournal-e2e.mjs --copia <copia> --saida <dir> --tema escuro --modelo <provider/id>
node scripts/provar-tauri-xournal-e2e.mjs --binario <copia>/app/Summa.app/Contents/MacOS/summa-nativo-tauri \
  --copia <copia> --saida <dir> --tema claro --modelo <provider/id>
node scripts/provar-tauri-xournal-e2e.mjs --binario <copia>/app/Summa.app/Contents/MacOS/summa-nativo-tauri \
  --copia <copia> --saida <dir> --tema escuro --modelo <provider/id>
```

## 8. Lacunas

- **Bloqueio (A)**: o plano grátis do `opencode` está sem cota nesta máquina/conta (`Free usage limit reached`); o Lucas precisa conectar um provedor, assinar o OpenCode Go ou renovar o login. A sonda não testa o `opencode-go` (caminho da credencial recusada) por regra.
- A sonda prova que o **pedido com imagem é aceito** pelo serve (200) e que o provedor recusa **antes** de responder; não prova processamento de imagem nem o token (o turno falhou). O e2e real fiel×porte (dois temas, chip e resposta com `7429`) segue sem execução nesta fatia.
- Sem prova nativa nova (B1 já provou `#check`/chip com o helper no macOS); Windows/Linux seguem pela decisão pura e CI, não exercitados.
- Evidência grande/bruta fora do repo em `orq5/xournal-Bp-artefatos/`; o commit leva só código/teste/este relatório. Nada em PARIDADE/ESTADO; item 14 continua `[~]` até o aceite do Duet.

## 9. Commit e CI

- Commit do script+teste: `0780c839c6ea1153a64b055f2d7dd97268c7e8e6`. Este relatório vai no commit seguinte; ambos sem `Co-Authored-By`. O sha final e o run/CI 3 SOs no `headSha` são informados no fechamento pela orquestradora. Push normal, sem force, só na `t3/xournal-Bp`, após varredura de segredo no diff (0 ocorrências).
