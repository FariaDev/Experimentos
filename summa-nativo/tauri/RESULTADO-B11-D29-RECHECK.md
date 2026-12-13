# RESULTADO B.11 — Recheck da D29 (componentes reais do Sobre/atualizador)

> **Repreparo 2 (12/12/2026):** este arquivo entrou por transplante dos 5 commits
> da prep (`t3/b11-d29-rebase-prep` @ `fdcf676`, sobre a base antiga `caa6f4f`)
> para a mainline `d6a2642`, sem mudar nenhuma caixa do PARIDADE nem o
> comportamento da fatia. Mapa, conflitos e números reais do repreparo em
> `RESULTADO-B11-D29-REPREP2.md`; os números de suíte citados abaixo são os da
> base da prep.

Recheck de código e teste da fatia D29 (`RESULTADO-B11-UPDATER-COMPONENTES.md`,
DECISÃOs D29.1–D29.8), item a item contra a fiel 1.5.3 em
`/tmp/summa-nativo-ref` (somente leitura) e contra o porte em
`summa-nativo/tauri/`. Base: `5238c81` (`t3/b11-updater-componentes-d29`);
esta fatia abre `t3/b11-d29-recheck-r2` a partir dela, sem tocar a branch
original. Nenhum app lançado: a prova é coletor puro + `shim-boot` inteiro
sobre fakes nomeados (pt-BR e en) e os helpers Rust sobre fixture loopback.

**Veredito:** 17 pontos conferidos — 15 **CONFORME**, 2 **CORRIGIDO** com
teste de regressão (costura que rejeita derrubava o painel; `tag_name` da
API de reserva sem o `v` inicial era rejeitado a mais). 3 divergências
registradas como DECISÃO do recheck (retry único da API, plist binário,
dedup de GETs). Endpoint/chave/default-on seguem `[~]` do Lucas (D29.7):
nada inventado, nenhuma feature ligada. Suíte: `npm test` 476/476,
`check` 212 arquivos, `verify:fidelidade` 673, `cargo test` 132+1.

## Tabela fiel × porte

| Ponto | Fiel 1.5.3 (`/tmp/summa-nativo-ref`) | Porte (`summa-nativo/tauri/`) | Estado | Teste que prova |
|---|---|---|---|---|
| Ordem das linhas | `core/dialogsview.bend:843-844` (`componentIds` = opencode, node, xournal); `desk/components.cjs:178` monta por essa ordem | `casca-real/atualizador-componentes-shim.mjs:268` (mesma lista fixa) | CONFORME | `D29: ordem do núcleo e linhas conhecidas em pt-BR` |
| Mesa fora das linhas | `desk/components.cjs:127` monta `byId.mesa` e `:178` filtra por `componentIds` (a Mesa é calculada e filtrada fora dos dois lados do contrato) | `atualizador-componentes-shim.mjs:183-268`: nem computa a Mesa (D29.6); linhas idênticas | CONFORME | `D29: ordem do núcleo...` e `D29: desk.components pelo shim-boot...` (ids sem `mesa`) |
| Consumo no `#about-dialog` | `desk/src/about-update.mjs:156-159` (`desk.components({manual})`, `?.rows \|\| []`, toast só no manual), `:192` pinta "Verificando…" antes; `desk/src/dialogs.mjs:244-258` desenha; `desk/index.html:666` (`#about-dialog`), `:684` (`#component-rows`) | Renderer byte a byte (`verify:fidelidade` 673); `desk.components` em `casca-real/shim-boot.mjs:2885` → fábrica `atualizador-componentes-shim.mjs:287`; `casca.html` regerado contém o diálogo | CONFORME | `D29: desk.components pelo shim-boot devolve as linhas do bundle (sem Node do sistema)` |
| OpenCode: fato do PATH + `--version` | `desk/update-host.cjs:400-404` (fato injetado `opencodeFacts`); `desk/src/agents/opencode-version.cjs:104` (`--version` síncrono, 3000 ms, teto 4096) | `src-tauri/src/sobre.rs:135` (`casca_opencode_fatos`: `config.rs:368` `opencode_no_caminho` + `--version` 3000 ms, teto 4096, `spawn_blocking`) | CONFORME | `D29: OpenCode pela versão injetada — 2.x em dia, 1.x avisa o corte nos dois idiomas` + shim-boot (bundle) |
| OpenCode: corte 2.x vira `warn` | `desk/components.cjs:136-145` (major `< 2` → warn com `component.opencodeTooOld`; sem versão → `unknown` + hint só sem fato) | `atualizador-componentes-shim.mjs:196-207` (mesma montagem) | CONFORME | idem (2.x ok, 1.x warn pt/en, `2.0.0` corte exato, achado-sem-leitura sem hint) |
| Node no bundle: sem linha (#148) | `desk/components.cjs:150` (só mede com `systemNode`); `desk/update-host.cjs:69` (`usesSystemNode`, instalador = falso) e `:402-403` passa ao `collect` | `systemNode: false` na fábrica (`casca-real/shim-boot.mjs:2509`); ramo do Node em `atualizador-componentes-shim.mjs:211-227` não executa | CONFORME | `D29: sem Node do sistema (bundle, #148) a linha some e nada mede node` (contador prova 0 medições) |
| `usesSystemNode: false` nos três payloads | `desk/update-host.cjs:69` define; o renderer lê `S.usesSystemNode` (`about-update.mjs:192`) | `casca-real/shim-boot.mjs:425` (payload de fallback do `init`), `shim-boot.mjs:2635` (`getConfig`), `casca-real/config-metodos.mjs:241` (`init`) | CONFORME | `D29: os payloads declaram o bundle sem Node do sistema...` prova `init`+`getConfig` pelo fio; o fallback `:425` foi conferido por leitura (mesmo literal) |
| Node em modo-código (ramo fiel) | `desk/components.cjs:51-58` (`node --version`, 5000 ms, sem resposta = embutido); corte em `core/dialogsview.bend:868-882` | `atualizador-componentes-shim.mjs:161` (`estadoNodeComponente`, corte 22.19) + textos `component.nodeTooOld`/`hint.nodeEmbedded` | CONFORME | `D29: Node medido pela costura do sistema e o corte 22.19 do núcleo` (pt/en, sistema/embutido, 22.18 warn × 22.19 ok) |
| Xournal++: alvo da config | `desk/components.cjs:68-70` (`xournalPath` ou `/Applications/Xournal++.app` no darwin) | `atualizador-componentes-shim.mjs:77` (idem); config lida por `casca_config_ler` em `shim-boot.mjs:2050` (falha → `''`) | CONFORME | `D29: sem alvo do Xournal++ a dica nomeia a config, nos dois idiomas, e nada roda` + utilitários (alvo) |
| Xournal++: instalada (plist/`--version`) | `desk/components.cjs:74-93` (darwin: PlistBuddy/plutil 5000 ms; fora: `<alvo> --version` 8000 ms) | `src-tauri/src/sobre.rs:109` (`casca_xournal_versao`: plist direto no macOS; `--version` 8000 ms fora dele) | CONFORME (residual na DECISÃO R2) | Rust `plist_le_a_versao_curta`, `plist_sem_chave_ou_sem_string_devolve_vazio`, `alvo_app_so_anexa_quando_falta`, novos `versao_xournal_sem_alvo_devolve_vazio`, `rodar_versao_com_prazo_*`; JS `D29: Xournal++ manual compara...` |
| Xournal++: última sob clique ou cache 24 h | `desk/components.cjs:167` (manual busca; sem clique vale o cache); `desk/updater-check.cjs:257-271` (`xournalLatest`); `desk/updater-core.cjs:21` (TTL 24 h), `:81-83` (`fresh`) | `atualizador-componentes-shim.mjs:120` (`ultimaVersaoXournalConhecida`) + `:251-257` (mesma regra manual/cache); cache `{version, at}` em `localStorage` (`shim-boot.mjs:2490-2512`, D29.5) | CONFORME | `D29: sem clique, a última conhecida... vem do cache sem rede`, `D29: o xournalLatest direto respeita o cache fresco de 24 h...`, `D29: verificar agora busca a última...` |
| Redirect da página: origem/repo/tag | `desk/updater-check.cjs:129-138` (`releaseFromRedirect`), `:114-125` (`redirectTarget`), `:88-95` (tag) | `src-tauri/src/sobre.rs:223` (só 3xx+`Location`) + `atualizador-componentes-shim.mjs:90-105` (mesma origem `github.com`, prefixo do repo, tag única) | CONFORME | `D29: Xournal++ manual com a página fora cai para a API; tag inválida não vira versão` (fork nunca vira versão) + Rust `ultima_pagina_e_json_da_fixture_local` |
| Reserva da API: `tag_name` | `desk/updater-check.cjs:264-267` (tira o `v`, `semverParse` com `v` opcional em `updater-core.cjs:42-45`) | `atualizador-componentes-shim.mjs:130-134` (`versaoDaTagApi`) + `:144` — **antes** reusava a tag estrita da página e rejeitava `tag_name` sem `v` | **CORRIGIDO** | Novo `D29: a reserva da API aceita tag_name sem o v inicial, como o semverParse fiel` (falhou antes da correção, passa depois; prerelease segue rejeitado no teste-irmão) |
| Costura que rejeita não derruba o painel | `desk/components.cjs:74-93` (`xournalVersion` com try/catch → `''`), `:51-58` (`systemNodeVersion` → embutido) | `atualizador-componentes-shim.mjs:242-250` (leitor do Xournal++) e `:215-224` (medidor do Node) — **antes** o `await` cru propagava e o `rows` nunca chegava (painel preso em "Verificando…") | **CORRIGIDO** | Novos `D29: leitor do Xournal++ que rejeita vira desconhecida sem derrubar o painel` e `D29: medidor do Node que rejeita cai no embutido rotulado, sem derrubar o painel` (falharam antes, passam depois) |
| Textos e estados do produtor (pt/en) | `desk/src/locales/{pt-BR,en}.json` (`component.*`); `desk/components.cjs:96-104` (`rowState`); textos de estado do núcleo `core/dialogsview.bend:846-859` (renderer, intacto) | `atualizador-componentes-shim.mjs:14-39` (tabelas + `mensagemComponente`), `:153` (`estadoLinhaComponente`), `:161` (`estadoNodeComponente`) — 16/16 textos conferidos por script contra os locales 1.5.3 | CONFORME | `D29: ordem do núcleo... em pt-BR`, `D29: os mesmos fatos em en-US...`, `D29: utilitários fiéis...` (inclusive `CompOffline`) |
| Endpoint/chave/default-on (D29.7) | — (o atualizador assinado da Mesa é outro fluxo; esta fatia não o toca) | `src-tauri/tauri.updater.conf.json` (`.invalid` + pubkey `SUBSTITUIR-PELA-CHAVE-DE-PRODUCAO`); feature `atualizador` opt-in em `src-tauri/Cargo.toml:21` (sem `default`); sem feature, `src-tauri/src/lib.rs:936-943` recusa nomeado | CONFORME (nada inventado) | Sem teste novo: config conferida por leitura + decode da pubkey; o fluxo ligado segue provado pela A.4/B.10 fora desta fatia |
| Casca gerada e renderer intacto | — | `scripts/gerar-shim-casca.mjs:65` (módulo em `MODULOS_EMBUTIDOS`), `:90` (regex); `casca.html` regerado pelo gerador (só o módulo do atualizador + hashes CSP); `casca-real/src/` byte-intocado (`git status` limpo no caminho; diff `9abf5e2..5238c81` vazio) | CONFORME | `npm run verify:fidelidade` (673) + `npm run check` (212) |

Observação registrada (sem correção): se o `invoke` de
`casca_opencode_fatos` falhar, o porte degrada para "não instalado"
(`atualizador-componentes-shim.mjs:291-293`), enquanto na fiel uma exceção
do fato se propagaria ao `collect`. O comando Rust não retorna erro
estrutural (só `encontrado`/`versao`), então a divergência é só no
caminho impossível de erro interno — degradação silenciosa aqui é a
leitura honesta ("nunca inventa versão"), alinhada à regra do dono.

## Correções desta fatia (testes falharam antes, passam depois)

1. **Costura que rejeita derrubava o painel.** No porte vindo da base, o
   `await lerVersaoXournal` (`atualizador-componentes-shim.mjs:223` na
   base) e o `await lerVersaoNodeSistema` propagavam rejeição para fora
   de `coletarComponentes`: um `invoke` falho em `casca_xournal_versao`
   apagava as três linhas (o consumidor fiel só apaga com toast no
   manual — ver `about-update.mjs:156-159`). A fiel nunca lança nessas
   costuras (`xournalVersion` → `''`; `systemNodeVersion` → embutido).
   Correção mínima: `try/catch` nas duas costuras do coletor puro
   (`:215-224` e `:242-250`), espelhando os fallbacks fiéis. *Visível:
   sim, só no caminho de falha interna (antes: painel preso).*
2. **`tag_name` sem `v` era rejeitado a mais.** A reserva da API reusava
   `versaoDaTag` (exige `vX.Y.Z`, regra da página em
   `releaseFromRedirect`); na fiel, o caminho da API aceita o semver
   estrito com `v` opcional (`updater-check.cjs:264-267` +
   `updater-core.cjs:42-45`). Correção mínima: `versaoDaTagApi`
   (`atualizador-componentes-shim.mjs:130-134`) aceita com/sem `v` e
   devolve só os dígitos; passo de página intacto. O GitHub real manda
   `vX.Y.Z`, então o impacto prático é nulo — a correção fecha a
   divergência de contrato. *Visível: não.*

## DECISÃOs do recheck (registradas, não implementadas)

- **R1 — Retry único da reserva da API não portado.** A fiel tenta a API
  de novo uma vez em falha transitória (rede, `408/429/502/503/504` ou
  `Retry-After` ≤ 3 s) em `desk/updater-check.cjs:30-49`; o porte faz um
  GET só (`src-tauri/src/sobre.rs:195-218`, via `:229`). Portar fiel
  exige ler `Retry-After` em segundos **e** em formato de data HTTP —
  meio-porte (só segundos, atraso fixo) divergiria no limite de taxa.
  Impacto: clique manual com falha transitória cai em "não dá para
  conferir daqui" até o próximo clique. *Visível: sim, só sob falha de
  rede transitória no clique. Dono: próxima fatia do atualizador.*
- **R2 — Plist binário do Xournal++ não lido.** A fiel lê via
  PlistBuddy/plutil (`desk/components.cjs:82-86`), que aceitam plist
  binário; o porte lê o XML como texto (`sobre.rs:25`, `:117-119`) e
  devolve vazio no resto. Corrigir de verdade pede um parser de plist
  (dependência nova) — grande para a fatia. O `.app` distribuído traz
  plist XML, então o caso é o config exótico. *Visível: não no caso
  normal.*
- **R3 — Dedup de GETs concorrentes não portado.** A fiel divide uma
  única resposta entre pedidos simultâneos da mesma URL
  (`desk/updater-check.cjs:150-155`); o porte repete o GET. Dois cliques
  rápidos = dois GETs públicos, mesmo resultado. *Visível: não.*

## Provas (saídas reais)

Comandos rodados em `summa-nativo/tauri/` (servidor de saída completo em
arquivo; `EXIT=` lido do arquivo ao fim de cada um):

- `npm ci` → `EXIT=0` (dependências da worktree; sem elas o import do
  `shim-boot` nem carrega — a falha isolada pré-instalação foi só
  `ERR_MODULE_NOT_FOUND` de `@tauri-apps/api`, não da fatia).
- Base (`5238c81`) isolada: `node --test tests/casca-b11-updater-componentes.test.mjs`
  → 14 pass / 0 fail, `EXIT=0`.
- Testes novos **antes** da correção: os 3 testes de regressão falharam
  (`exit=1`; o do Xournal++ com a rejeição vazando em
  `atualizador-componentes-shim.mjs:223` da base).
- Depois da correção: mesmo arquivo → **17 pass / 0 fail**, `EXIT=0`
  (14 anteriores intactos + 3 novos; fakes nomeados
  `criarLeitorVersaoXournalQueFalha` e `criarMedidorNodeSistemaQueFalha`,
  pt-BR e en cobertos nos rótulos/dicas).
- `node scripts/gerar-shim-casca.mjs` → `EXIT=0` (troca o hash CSP do
  módulo em 3 ocorrências; união de módulos preservada).
- `npm test` → **476 pass / 0 fail** (473 da base + 3 novos), `EXIT=0`.
- `npm run check` → sintaxe ok em 212 arquivos, `EXIT=0`.
- `npm run verify:fidelidade` → 673 arquivos conferem com `desk/src`
  v1.5.3, `EXIT=0`.
- `cargo test` (pela trava `comum/pesado.sh`, `CARGO_TARGET_DIR`
  compartilhado, `src-tauri/`) → **132 passed, 0 failed, 1 ignored**
  (129 da base + 3 novos de `sobre`: `versao_xournal_sem_alvo_devolve_vazio`,
  `rodar_versao_com_prazo_spawn_que_falha_devolve_vazio`,
  `rodar_versao_com_prazo_le_a_saida_aparada`), `EXIT=0`.
- Textos: script comparou as 16 chaves `component.*` do produtor
  (8 pt-BR + 8 en) contra os locales da fiel — 16/16 iguais.

## Não-verificado

- Par visual do Sobre (claro/escuro × pt/en) com as linhas reais: nenhuma
  GUI aberta nesta fatia (D29.8 segue valendo; dono é a fatia de
  capturas).
- Windows/Linux: alvo, plist e `--version` fora do macOS seguem
  verificação final; `platform: 'darwin'` fixo na fiação
  (`shim-boot.mjs:2509`) é convenção documentada da fatia D29.
- Rede real do GitHub (redirect/JSON verdadeiros): só fixture loopback
  do Rust e fakes do JS, como na fatia D29.
- O payload de fallback `usesSystemNode` (`shim-boot.mjs:425`) é
  conferido por leitura; o caminho público `init`/`getConfig` tem teste.
