# RESULTADO — paridade estrutural OpenCode (opencode-paridade-estrutural)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`,
branch `t3/opencode-paridade-estrutural`, base `3d483afa7c16dfb3e0f3587d3f217abfe132829c`.
Prova local no Mac (rede + login em cópia isolada; nada de CI). Nenhum segredo
neste arquivo nem nos artefatos: só ids de provedor/modelo, caminhos de
captura, contagens e metadados. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`DEVIN.md` e os dados reais não foram editados.

## Escopo e estados travados

Seis pares fiel 1.5.3 (Electron) × porte Tauri, nos dois temas, com escopo por
tela/painel (a mesma semente sintética pt-BR, bounds 1100×700, viewport de
conteúdo `body` [0,0,1100,668] nos dois lados, PNGs 2200×1400 retina):

| Estado | Escopo estrutural | Como foi travado |
|---|---|---|
| chip | `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(7)` | chip do composer com o modelo grátis selecionado (`Muse Ember 1.1 Free`), popover fechado, ponteiro fora da janela |
| provedores | `body>dialog:nth-of-type(8)>form:nth-of-type(1)>div:nth-of-type(1)>section:nth-of-type(6)>div:nth-of-type(3)` | Configurações › Pastas e programas, lista de provedores da seção "Entrar com uma conta" (ChatGPT/OpenAI e Grok/xAI conectados) |
| modelos | `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(7)>div:nth-of-type(8)` | popover do chip aberto (`#model-pop`), busca vazia, lista do catálogo estável; recorte visível = caixa do popover [728,92,360,451] |

Cada execução do porte e da fiel passa por `scripts/isolamento-captura.mjs`
(base temporária, HOME/TMP isolados, XDG apontando só para a cópia do login;
nunca os reais) e pelo `scripts/estrutural.mjs`/`comparar-opencode-estrutural.mjs`
(texto/attrs/estilo exatos, caixa com tolerância de 1 px, `<BASE>` normalizado).
Fiel e porte usaram a mesma cópia XDG (`.../copia-N3SFGT/fiel`), para não
comparar catálogos/caches diferentes; o ponteiro do SO foi movido para (5,5)
antes dos despejos para eliminar `:hover`.

### Connect / catálogo observado

- Fiel, claro e escuro (`fiel-{claro,escuro}-connect.json`,
  `fiel-{claro,escuro}-modelos.json`): **126 modelos em 4 provedores** —
  `opencode-go` 32, `openai` 81, `meta` 6, `xai` 7; `gratisNaLista: false`;
  nenhum modelo do provedor `opencode` (Zen) no connect filtrado, como na
  fiel 1.5.3.
- `GET` de provedores da fiel (`fiel-{claro,escuro}-provedores-api.json`):
  `openai=connected`, `xai=connected`; demais conectados listados em `others`
  (claude-agent, meta, opencode-go, etc.) e centenas `off`.
- Popover de modelos: **94 opções** em ambos os lados e temas (128 linhas
  visíveis no recorte da caixa do popover, 1009 linhas no escopo total do
  painel; 1160 linhas no dump fiel × 1161 no porte, diferença de 1 linha fora
  do escopo). Selecionado o grátis **`opencode/muse-ember-1.1-free`** ("Muse
  Ember 1.1 Free", `OpenCode Zen`, `Sem informação de privacidade`), com
  `Recentes` presente, aviso "Pode ter saído do plano gratuito" presente
  (`maybeLeft`) e `Haiku 5.5` com contexto **`1 mi · visão · raciocínio`** nos
  dois lados/temas.
- O catálogo vivo tem variação de aquecimento: nesta fatia a fiel foi
  capturada em 07:03/07:23 com 126 modelos/4 provedores; uma tentativa de
  recaptura às 08:50 viu o platô 92 modelos/6 provedores e o chip
  "Tutor sem resposta" sob contenção (não substituiu as capturas boas).

## Antes × depois por estado e tema

Os arquivos `*-antes.txt` são o histórico da passagem anterior (03:12, escopo
largo/semente antiga; não têm o mesmo recorte do comparador atual). Os
relatórios `*-estrutural.txt` e `resumo.json` são a medição final.

| Estado / tema | Antes (falhas; CAIXA) | Depois escopo total (falhas; CAIXA) | Depois recorte visível (falhas; CAIXA) | Veredito |
|---|---|---|---|---|
| chip / claro | 12; 4 CAIXA (12 = ESTILO 5, CAIXA 4, ATTR 1, TEXTO 1, SOBRA 1) | 1 ESTILO; **0 CAIXA** | 1 ESTILO; **0 CAIXA** | motor (oklab) |
| chip / escuro | 12; 4 CAIXA (mesma composição) | 1 ESTILO; **0 CAIXA** | 1 ESTILO; **0 CAIXA** | motor (oklab) |
| provedores / claro | 137; 87 CAIXA (ESTILO 23, CAIXA 87, ATTR 7, TEXTO 6, FALTA 6, SOBRA 8) | **0 falhas; 0 CAIXA** | **0 falhas; 0 CAIXA** | fechado |
| provedores / escuro | 137; 87 CAIXA (mesma composição) | **0 falhas; 0 CAIXA** | **0 falhas; 0 CAIXA** | fechado |
| modelos / claro | 1474; 445 CAIXA (ESTILO 71, CAIXA 445, ATTR 166, TEXTO 114, FALTA 350, SOBRA 328) | 730 (ESTILO 94 + CAIXA 636); 636 CAIXA | 7 ESTILO; **0 CAIXA** | 0 CAIXA visível; residual de motor fora da vista |
| modelos / escuro | 1474; 445 CAIXA (mesma composição) | 730 (ESTILO 94 + CAIXA 636); 636 CAIXA | 7 ESTILO; **0 CAIXA** | 0 CAIXA visível; residual de motor fora da vista |

Totais do comparador (`resumo.json`): **6 pares**; no recorte visível/escopado
**16 falhas (todas ESTILO de motor) e 0 CAIXA > 1 px**; no escopo total dos
painéis, 1462 falhas e 1272 CAIXA, todas concentradas em 636 CAIXA por tema
de linhas **fora da caixa visível** do popover de modelos (causa medida na
seção Residual). Não há TEXTO, ATTR, FALTA, SOBRA ou ERROVISIVEL nos 6 pares
finais; as únicas diferenças são ESTILO de motor e o recorte offscreen acima.

Linhas por par (fiel × porte): chip 40×40 (151×152 no dump total), provedores
47×47 (250×251), modelos 1009×1009 (1160×1161; 128×128 no recorte visível; 94
opções role=option dos dois lados). Viewports iguais nos dois lados/temas.

## Causas raízes corrigidas (arquivos e linhas)

1. **Contexto do Haiku 5.5 (100 mil × 1 mi) — config pessoal em `providers`
   plural.** O `opencode.jsonc` pessoal tem
   `providers.claude-agent.models.haiku.limit.context=100000`; o sanitizador
   da fiel ignora `providers` (plural), mas o Rust entregava o config global
   inteiro ao OpenCode, que lia a chave e reduzia o Haiku 5.5 para 100 mil.
   - `src-tauri/src/opencode_config.rs:118-188`: separa
     `config_pessoal_isolado` (só `provider`/catálogo/conexão/modelo, sem
     `providers` plural) de `config_do_servidor` (schema + trava de
     permissões), grava `runtime/opencode-config/opencode.json` e passa
     `OPENCODE_CONFIG_DIR` (só permissões) + `OPENCODE_CONFIG_CONTENT` com o
     pessoal sanitizado; fallback inline se a escrita falhar.
   - `src-tauri/src/opencode_processo.rs:251-254`: calcula `runtime` uma vez e
     passa a `configurar(&mut comando, dir, &runtime)`.
   - Teste `opencode_config::testes::config_pessoal_ignora_providers_em_plural_como_a_fiel`
     (`opencode_config.rs:209-216`). Resultado observado no par final: Haiku
     5.5 `1 mi` nos dois temas/lados.

2. **Seção Recentes ausente (modelos) — estado do seletor não devolvia
   recentes/favoritos.** O renderer guarda o snapshot no `save`; o host fiel o
   devolve no `state` a cada connect/settings. Sem isso
   `loadModelRecents(undefined)` zerava a lista e a seção Recentes não
   renderizava.
   - `casca-real/shim-boot.mjs:1130-1142` (`estadoTutor`): devolve
     `modelRecents`, `modelFavorites`, `modelDefault` e `modelLast`.
   - Teste `recentes e favoritos do seletor voltam no estado do connect/settings
     seguintes` (`tests/casca-tutor.test.mjs:551-568`).

3. **Aviso "Pode ter saído do plano gratuito" ausente — lista ao vivo do Zen.**
   O aviso `freeModels.maybeLeft` depende da conferência da lista pública do
   Zen (`refreshLive` fiel), que o porte não fazia.
   - `src-tauri/src/tutor.rs:264-293`: `ZEN_MODELS_URL =
     "https://opencode.ai/inference/v1/models"`, `ids_zen_do_corpo` (ids não
     vazios, números viram string, vazio/inválido vira `None`) e comando
     assíncrono `casca_zen_ao_vivo` (timeout 4 s, status ≠ 200 ou falha de
     rede vira `None`, como a fiel).
   - `src-tauri/src/lib.rs:1747`: registra `tutor::casca_zen_ao_vivo`.
   - `casca-real/shim-boot.mjs:690-720, 1042, 1054, 5403`: guarda
     `idsZenAoVivoTutor`, chama `atualizarZenAoVivoTutor()` no boot,
     `esperarZenAoVivoTutor(1500)` ao ler o catálogo e passa `idsAoVivo` em
     `anotarModelos` (inclusive na retomada legada em 5077).
   - Testes: Rust `tutor::test_tutor::ids_zen_ao_vivo_le_a_lista_e_recusa_vazia_ou_invalida`
     (`tutor.rs:548-558`) e JS `o seletor anota "pode ter saído do plano
     gratuito" com a lista ao vivo do Zen conferida no boot`
     (`tests/casca-tutor.test.mjs:638-664`). O caso JS foi executado vermelho
     antes da correção (a falha mostrou o `tail` sem `\uE000freeModels.maybeLeft`)
     e verde depois; o teste Rust e a asserção de cauda
     (`tests/casca-tutor.test.mjs:92-97`) cobrem o comportamento.

4. **Placeholder do `summa-composer` (169 × tinta 22/244).** O host
   `summa-composer` não tem regra fiel para o pseudo `::placeholder`; no
   Chromium herdava a tinta (`22/244`) e no WebKit pintava o padrão 169.
   - `casca-real/shim-boot.mjs:1451`: `summa-composer::placeholder{color:inherit}`
     ao lado do override já existente de `input::placeholder`.
   - `tests/casca-estrutural.test.mjs:131`: asserção do novo trecho.

5. **Harness/estado travado.** `casca-real/shim-boot.mjs:5619-5669`: a sonda
   espera `sondaSinal: "pronto"` na loja de sessões e a saída de "Chamando o
   tutor" (teto 240 s) antes de despejar; sem isso despejava no connecting.
   `scripts/provar-tauri-opencode-estrutural.mjs` semeia a mesma semente da
   fiel (vaultPath, pasta/workspace, painel, `modelRecents`, seleção) e usa
   `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'` (fiel não tem o helper de captura
   disponível; sem isso a dica de provedores divergia em 48 CAIXA na tentativa
   anterior). `scripts/capturar-153-opencode-estrutural.mjs` afasta o
   ponteiro e seleciona o grátis do Zen por "Sem informação de privacidade".
   `scripts/ax-pressionar.swift` auxilia os gestos AX do porte.

## Custo zero e isolamento

- Modelo grátis selecionado nos dois lados/temas:
  **`opencode/muse-ember-1.1-free`** ("Muse Ember 1.1 Free", provedor Zen).
  O exemplo citado no pedido (`opencode-go/muse-ember-1.1-free`) saiu do
  catálogo vivo durante a fatia; a regra permite outro `*-free` do catálogo
  fiel. Prova via `GET /api/model` em `opencode serve` isolado na cópia
  (`capturas-opencode-paridade-estrutural/custo-zero-zen.json`, sha256
  `faf8584a4e10dd87b4ec21f52c694916c02091f1b76fb5ae0723abbe5a45647a`):
  `cost: {input: 0, output: 0, cache: {read: 0, write: 0}}`, `custoZero: true`.
  O arquivo histórico `custo-zero.json` de `opencode-go/muse-ember-1.1-free`
  (sha256 `71a59c81aa557d2435f09cbaa5adaa456e2e70d217fba06371c9cbfb605cc942`,
  da cópia anterior) permanece como registro, mas o `resumo.json` usa o prova
  atual `custo-zero-zen.json`. Nenhum prompt foi enviado antes dessas provas.
- Cópia isolada usada por fiel e porte:
  `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural-copia-N3SFGT`
  (4,3 GB, com `fiel/`, `porte/`, `master/` e `meta/Summa.app`; binário final
  `md5 7b7591abd3eb8a4b781036c6f0c57e54`). Build do app pela trava
  `scripts/build-macos-assinado.sh`; nunca em `/Applications`.
  **Cópia apagada ao fim** — conferência abaixo.
- Auth real conferido só por `stat`, sem abrir conteúdo:
  **2316 bytes, mtime_ns 1789229617905086667**. Serves do Lucas
  (PIDs 27840/76726/90596) intocados; nenhum app/serve da fatia ficou vivo.
  Dois serves órfãos de capturas antigas da própria fatia (16846/19838, cwd
  `/private/tmp/opencode-paridade-chip-escuro/...`) foram encerrados.
- Tentativa de recaptura da fiel às 08:50 foi interrompida e limpa (Electron e
  serve da base encerrados; base temporária `iso11-fiel-claro` e saída
  temporária removidas) sem tocar os artefatos bons.

## Gates executados

- `node --test tests/casca-tutor.test.mjs` — **22/22 pass, 0 fail**.
- `node --test tests/casca-estrutural.test.mjs` — **19/19 pass, 0 fail**.
- `node --test tests/casca-tutor.test.mjs tests/casca-estrutural.test.mjs` —
  **41/41 pass, 0 fail**.
- `npm run check` — **sintaxe ok em 342 arquivos**.
- `npm run verify:fidelidade` — **ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)**.
- `../comum/pesado.sh cargo test --release --manifest-path src-tauri/Cargo.toml --lib`
  (CARGO_HOME e CARGO_TARGET_DIR compartilhados, offline) — **347 passed, 0
  failed, 1 ignored**, incluindo `opencode_config::testes::config_pessoal_ignora_providers_em_plural_como_a_fiel`,
  `tutor::test_tutor::ids_zen_ao_vivo_le_a_lista_e_recusa_vazia_ou_invalida`
  e os testes de `opencode_processo`.
- `node scripts/gerar-shim-casca.mjs` 3× — shim inalterado
  `sha256-UDqV1waxZALuESbzG9lMv9v3sDGJLJSNBtH4HTYsZiw=`; `casca.html` 3× com
  sha256 `a972ce8c4daed36cd5747553346d30ed9d4358813d1256f2d53eaa2b9f847762`.
- `node capturas-opencode-paridade-estrutural/comparar-opencode-estrutural.mjs`
  — 6 pares; totais e relatórios acima.
- Varredura de segredos nos arquivos/diff da fatia (padrões conhecidos de
  chave de API, chave privada, JWT, Bearer/Basic, sem imprimir valores):
  **0 segredos reais**; os únicos hits do regex foram texto de código
  (`desk-status`, `desk-open-...`, `desk-conversation-changed`, comentários)
  e nenhum token/login em `capturas-opencode-paridade-estrutural/`.

## Evidências sanitizadas (pasta `capturas-opencode-paridade-estrutural/`)

- Despejos: `fiel-{claro,escuro}-{chip,provedores,modelos-estrutural}.json`,
  `porte-{claro,escuro}-{chip,provedores,modelos}.json`.
- Fotos: `fiel-{claro,escuro}-{chip,provedores,modelos}.png`,
  `porte-{claro,escuro}-{chip,provedores,modelos}.png` (2200×1400).
- Relatórios: `{chip,provedores,modelos}-{claro,escuro}-estrutural.txt` (atuais)
  e `*-antes.txt` (histórico da passagem anterior); `resumo.json`.
- Provas de catálogo/estado: `fiel-{claro,escuro}-connect.json`,
  `fiel-{claro,escuro}-modelos.json`, `fiel-{claro,escuro}-provedores-api.json`,
  `meta-fiel-{claro,escuro}.json`, `meta-porte-{claro,escuro}-{chip,provedores,modelos}.json`,
  `custo-zero-zen.json`, `custo-zero.json`.
- Scripts: `capturar-153-opencode-estrutural.mjs`,
  `provar-tauri-opencode-estrutural.mjs`, `ax-pressionar.swift`,
  `comparar-opencode-estrutural.mjs`; logs em `logs/`.
- Os `meta-*.json` guardam só caminhos das bases isoladas (já apagadas com a
  cópia); não contêm credenciais.

## Residual medido e DECISÕES

1. **CAIXA offscreen do popover de modelos — 636 por tema (1272 no total).**
   Fora da caixa visível [728,92,360,451] do popover, os 6 itens do grupo Zen
   com nota de duas linhas aparecem no despejo fiel (Chromium) com altura real
   de 64 px, enquanto no porte (WebKit) só a linha visível selecionada tem 64
   e as 6 fora da vista ficam com a altura intrínseca de 48 px
   (`36 px` de conteúdo + `12 px` de padding): 6 × 16 = 96 px acumulados,
   gerando `dy` de -98 a -100 em cabeçalhos/linhas/ícones do resto do grupo.
   Fonte: `.model-row[data-row]{content-visibility:auto;contain-intrinsic-size:auto 36px}`
   em `casca-real/src/model-picker.css:120` e a nota com
   `display:-webkit-box;-webkit-line-clamp:2` em `casca-real/src/model-picker.css:142`
   (arquivo imutável nesta fatia). No recorte visível, **0 CAIXA** nos dois
   temas. **DECISÃO:** registrar residual de medição de motor fora da vista
   (WebKit não materializa o layout das linhas com `content-visibility:auto`
   que o Chromium materializa no despejo); não alterar `casca-real/src` nem
   mascarar com número mágico no shim. Se o Duet exigir 0 CAIXA também para
   offscreen, é preciso fatia autorizada para mexer nessa regra do renderer
   (ou medir só o recorte visível, como já é o critério da foto).

2. **ESTILO de serialização/computed style — motor.**
   - 93 linhas `.model-row-note` por tema (6 visíveis) divergem só no
     `display` computado: fiel Chromium `flow-root`, porte WebKit
     `-webkit-box` (mesma regra CSS `display:-webkit-box` +
     `-webkit-line-clamp:2`; caixas de texto, quebras, alturas e larguras
     idênticas, CAIXA visível 0 nos dois temas). **DECISÃO:** diferença de
     serialização do valor computado do motor; não alterar.
   - 1 `background-color` por tema no chip (botão "Referências": oklab
     `0.309184 0.000014022 0.00000619888 / 0.11` ×
     `0.309186 0 0 / 0.11`; escuro `0.924934 ...` × `0.92494 ...`) e 1 na
     linha selecionada do popover (`0.374134 ...` × `0.374136 ...`; escuro
     `0.849313 ...` × `0.849315 ...`) — arredondamento de `color-mix`/oklab
     entre motores; píxeis da linha selecionada nos PNGs: `[222,222,222]`
     nos dois lados. **DECISÃO:** mesma cor, grafia numérica do motor;
     classificação de motor conforme `RESULTADO-CLASSIFICA-CAIXA.md` (categoria
     oklab).

3. **Título/sessão e cromo fora dos 3 escopos.** Os PNGs completos mostram
   diferenças que não pertencem aos painéis estruturais comparados: cromo da
   titlebar nativa (fiel claro `[253,253,253]` e escuro `[253,253,253]` ×
   porte `[45,45,45]` nos dois temas), título da sessão no cabeçalho da fiel
   "Sessão de 16/12, HH:MM" × porte "Conversa 1" (semente/harness), sufixo
   "Plano · agora: Fazer o ..." no cabeçalho do porte, e caminho do vault
   truncado de forma diferente no campo de Configurações (bases temporais
   diferentes). **DECISÃO:** fora do escopo dos 6 pares; não corrigir nesta
   fatia (não editar `casca-real/src`); registrar como lacuna para o Duet.

4. **Foco do campo de busca no PNG de modelos (artefato de harness).** A fiel
   foi capturada abrindo o popover por `.click()` programático (`event.detail
   === 0`), que foca a busca e pinta o anel de foco; o porte foi aberto por
   clique real (`detail === 1`), sem mover o foco para a busca. O despejo
   estrutural não mede outline/foco; as caixas e textos são iguais. O script
   `capturar-153-opencode-estrutural.mjs` ganhou `clicarComMouse` (CDP
   `Input.dispatchMouseEvent`) para alinhar o gesto em recaptura futura, mas
   a recaptura de 08:50 não foi concluída porque o catálogo vivo respondeu
   92/6 e o chip ficou "Tutor sem resposta" sob contenção; os artefatos finais
   são os de 07:03/07:23. **DECISÃO:** lacuna de harness conhecida, sem
   alteração de produto.

5. **Modelo grátis e custo zero:** `opencode-go/muse-ember-1.1-free` saiu do
   catálogo vivo no meio da fatia; selecionado `opencode/muse-ember-1.1-free`
   (Zen), custo zero re-provado em `custo-zero-zen.json`. **DECISÃO:** aceito
   pela regra do pedido ("outro *-free do catálogo fiel, com custo zero
   provado via /api/model"); o arquivo antigo fica como histórico.

6. **`casca.html`** só saiu do gerador; `casca-real/src` intocável; Rust
   relevante coberto pela suíte `--lib` pela trava (347 passed). `[~]` Item 4
   da PARIDADE (`Host OpenCode`) segue `[~]` até revisão/OK do Duet
   (`ESTADO.md`/`PARIDADE.md` não editados).

## Cópia apagada, auth e limpeza (provas)

- Cópia `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural-copia-N3SFGT`
  removida com `rm -rf`; conferência `ls -ld` após a remoção:
  `ls: /Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural-copia-N3SFGT: No such file or directory`.
- `~/.local/share/opencode/auth.json` (só `stat`, antes do commit):
  **2316 bytes, mtime_ns 1789229617905086667**.
- Processos da fatia: nenhum app `Summa.app`/Electron da fatia e nenhum
  `opencode serve` das bases isoladas vivos; os serves do Lucas
  (27840/76726/90596) e os demais processos do ambiente não foram tocados.
- Disco final: `/` com **34.291.016 KiB livres** (29% usados; piso
  28.311.896 KiB atendido); `/Volumes/Hd 1tb` com 247.573.420 KiB livres
  (75% usados).

## Commit

Commit de código, testes, scripts, capturas e provas (sem este documento):
`f0a981b203a49838d452e7a8c48a047b4881e095` (local, sem push, sem trailer).
Este documento entra em commit de fechamento próprio; hashes no `git log` da
branch.
