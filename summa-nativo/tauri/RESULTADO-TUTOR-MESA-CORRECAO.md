# RESULTADO — Mesa do tutor: hora/copiar e bolha do usuário (fatia tutor-mesa-correcao)

Item 3 da PARIDADE (segue `[~]`, aguarda Duet). Correção das lacunas da mesa
registradas em `tutor-real-tela-inteira` (`cf55a00`, ainda não mesclada):
hora e botão copiar ausentes no porte e bolha do usuário +92 px.
Branch `t3/tutor-mesa-correcao`, base `4a78d51`. Sem push.

## Veredito em uma linha

**Nenhuma das três lacunas era de produto.** Hora, copiar, clipboard e
geometria da bolha já eram 1:1 no DOM do porte; eram diferenças de *estado
de captura* (hover/foco e aprendizado do `content-visibility`), que esta
fatia trava de forma determinística nos dois motores. Depois do
travamento: **0 falhas de CAIXA/TEXTO/ATTR/FALTA/SOBRA nos itens
corrigidos (hora, copiar, bolha) nos dois temas**; o residual do escopo
(79/tema, idêntico antes/depois) é só KaTeX/código/serializações de motor,
com as 89 caixas de bloco iguais (prova abaixo).

> **Decisão do Duet (16/12 04:21 e 05:25 BRT), vale sobre o texto desta fatia:**
> os 79 ESTILO/CAIXA por tema de KaTeX/código e o bloco `pre` (borda
> superior 1 px acima, `const` 45→47 px) **não são diferença aceita** nem
> veredito de motor. O item 3 segue `[~]`, dono porte/orquestradora;
> próximo passo: comparar nos dois motores a fonte monoespaçada resolvida,
> o `line-height` e o padding do `pre` (e a métrica dos glifos KaTeX), e
> corrigir no shim o que for de produto.

## Método

- Fiel 1.5.3 **somente leitura** (`f1-ref153-base/ref153`; symlink temporário
  em `~/Library/Caches/summa-nativo/casca-b11f5-prova/ref153`, removido na
  limpeza; corridas “depois” via `SUMMA_TUTORMESA_FONTE` direto) **×** porte
  Tauri (cópia própria `SummaTauriTutorMesa.app` em
  `casca-tutormesa-prova`, nunca `/Applications`), viewport travado
  **1190×763**, locale de despejo `pt-BR` exigido nos dois lados.
- Isolamento total (`scripts/isolamento-captura.mjs`): HOME, runtime, serve
  do fake mortos ao fim de cada corrida; semente sintética pt-BR
  `"Estudo (B.1)"`, bounds travados, `started` travado (15/12/2026 12:00
  BRT; rótulo “Sessão de 15/12, 12:00” idêntico).
- Fake determinístico único (`testes-fakes/fake-opencode.mjs`) com
  `FAKE_OPENCODE_REPLY` = [`resposta-markdown.md`](capturas-tutor-mesa-correcao/resposta-markdown.md)
  (a mesma da fatia anterior: título, negrito, KaTeX inline `$f(x)=x^2$` e
  bloco `$$\lim…$$`, lista, código inline e cercado).
- Harnesses novos: `scripts/capturar-153-tutormesa.mjs` (fiel, CDP) e
  `scripts/provar-tauri-tutormesa.mjs` (porte). O porte roda a sonda
  `mesacorrecao` do shim (turno real + despejo na mesma execução); a fiel
  espelha os gestos via CDP. Escopo de comparação: a seção da mesa
  (`aside>section`); o resto da janela é fundo de semente, como antes.
- **Antes** = travamento da fatia anterior (blur + rolagem ao fundo, sem
  hover). **Depois** = + bolha rola para a vista (render real como
  não-última) + volta ao fundo + **mouse real estacionado sobre a
  resposta** (fiel: `mouseMoved` CDP; porte: `moveabs` CGEvent do
  `gestos.swift`, sinalizado por sentinela no runtime). O `focus()`
  programático foi medido e **não** revela hora/copiar no WKWebView
  (opacity seguiu 0 com `foco=1` na corrida intermediária) — por isso o
  gesto é o mouse, o mesmo nos dois motores.
- Clipboard provado com sentinela: `pbcopy` de um marcador antes do clique;
  depois, clique (real na fiel, `el.click()` no porte) e `pbpaste` lido
  com o app ainda vivo. Builds só por `comum/pesado.sh` (direto ou via
  `build-macos-assinado.sh`), em primeiro plano no mesmo turno.

## Diagnóstico (fontes/linhas da fiel 1.5.3)

Renderer (fiel `desk/src`, espelhado byte a byte em `casca-real/src`,
conferido por `verify:fidelidade`):

- Hora/copy no template: `src/generated/talkview.core.js:383`
  (`$messageActions`: botão `msg-copy` “Copiar” quando `canCopy`, sempre
  `true` em `message()`; `src/chat/chat-message-view.mjs:92`).
- Hora: `src/chat/chat-message-view.mjs:39` (`setMessageTime`),
  `:54` (`paintMessageTime` injeta `span.message-time` em
  `.message-actions`), `:30` (`clockText` via `Intl.DateTimeFormat`).
- Fecho do stream: `src/chat/chat-events.mjs:152` (`time` do
  `message.timestamp`, com fallback `Date.now()`), `:167`/`:180`
  (`setMessageTime` na bolha liquidada), `:189` (`markLatestAnswer`).
- Host fiel: `src/agents/opencode-events.cjs:344` emite `message_end`
  com `timestamp: entry.startedAt || now()` e `...(model||{})`;
  `src/agents/history.cjs:85` (`modelFields`) deriva `model`/`modelName`.
  O tradutor do porte é 1:1: `casca-real/tutor-fake.mjs:412` emite o
  mesmo `timestamp: entrada.startedAt` e `camposModelo` (`:193`) replica
  `modelFields` (testes de comportamento abaixo).
- Visibilidade: `src/tutor/tutor-chat.css:174` (`.message-time{opacity:0}`,
  `:hover`/`:focus-within` → 1), `:175-180` (`.message-actions button`
  idem; `:184` só `.msg-review` da última resposta e `.msg-retry` sempre
  visíveis). O despejo estrutural filtra `opacity:0`
  (`casca-real/shim-boot.mjs` em `despejarEstrutura`:308 em tempo de
  execução local), então **sem hover/foco os dois lados escondem hora e
  copiar do despejo e da foto** — e o `svg` filho do botão (opacity
  própria 1) aparece como SOBRA órfão no porte quando a fiel está com
  hover físico (o caso `cf55a00`).
- Bolha: `src/tutor/tutor-chat.css:155`
  (`#messages>.message:not(:last-child){content-visibility:auto;contain-intrinsic-size:auto 160px}`),
  `:187-196` (`.message.user` flex; `.body` padding `space-4/space-5`).
  A bolha mede 68 px (44 do corpo + 24 das ações); o fallback de
  intrinsic-size é 160 px. **160 − 68 = 92 exatos**: na corrida
  `cf55a00` depois-claro o WebKit não tinha aprendido o tamanho real da
  bolha como não-última e mediu o fallback. Nas nossas 4 corridas
  “antes” a bolha mediu 68 nos dois lados — aprendizado não
  determinístico do WebKit, não fecho de stream no tradutor (a hipótese
  da fatia anterior não se confirmou: `message_end` chega com carimbo e
  o stream liquida igual, `tempo>0` nas sondas).

## Causas → correções (arquivos/linhas)

Não houve mudança de produto no renderer nem no tradutor — o DOM, o
clipboard e a geometria já eram 1:1 (provas nas sondas abaixo). A
correção é a **prova travada** (sonda no shim + whitelist Rust +
harnesses), que passa a medir o estado real da mesa:

1. **Sonda `mesacorrecao`** em `casca-real/shim-boot.mjs`: helpers
   `esperarQuiescenciaSonda`/`despejarEGravarEstrutura`/
   `rolarConversasAoFundo` partilhados com a sonda `estrutura`;
   `registrarFatosRodapeMesa` (hora/copiar/latest/`_time`/opacidades/
   altura da bolha/rolagem lidos do DOM — distingue nó escondido de nó
   inexistente); `sondarTurnoMesaCorrecao` (turno pelo composer real);
   `travarBolhaEHoverMesa` (bolha na vista → fundo → espera o hover real
   via sentinela `sonda-mesa-hover`); `sondarCliqueCopiarMesa` (clique e
   estado pós-clique no log). Dispatch `modo === 'mesacorrecao'`.
2. **Whitelist Rust**: `"mesacorrecao"` em `lado_prova_de`
   (`src-tauri/src/janela.rs:47`) e na lista do teste em
   `src-tauri/src/lib.rs` (teste
   `lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam`); as
   **8 guardas JS** da lista (`casca-b11-{attachpar,exportwhere,fatia15,followpar,openimage,phone,r3pares}.test.mjs`
   e `casca-estrutural.test.mjs`) ganharam `( | "mesacorrecao")?`.
3. **Harnesses**: `scripts/capturar-153-tutormesa.mjs` (fiel: seed,
   turno CDP, fatos, travamento por env `TUTORMESA_TRAVADO`, despejo,
   clique real + `pbpaste`) e `scripts/provar-tauri-tutormesa.mjs`
   (porte: seed do virgem, sonda, `moveabs` + sentinela, foto,
   `pbpaste`, decodificação do despejo do `ggb-kept`).
   `casca.html` regenerado pelo gerador (hash abaixo).
4. Achado de harness: `execFile` com opção `input` **trava** no
   `pbcopy` (medido isolado, timeout 124) — sentinela passou a
   `spawn`+stdin com timeout nos dois scripts.

`casca-real/src` intocado (o `verify:fidelidade` segue 673/673).

## Vermelho → verde

`tests/casca-tutor-mesa-correcao.test.mjs` (8 testes), escrito antes da
sonda e rodado nas duas etapas:

- Etapa A (só a sonda sem travamento): **3 verdes** (comportamento do
  tradutor: timestamp do `message_end`, sem modelo inventado, modelo
  1:1 do `modelFields`) e **5 vermelhos** (dispatch, fatos do rodapé,
  travamento, whitelist, casca) — os 3 verdes já diziam que a hora
  nasce certa no porte.
- Etapa B (travamentos + hover): **8/8 verdes**, com o teste de
  travamento reescrito ao medir que `focus()` não revela no WKWebView
  (hover real no lugar; o motivo está no teste e no shim).

## Antes × depois (escopo da mesa, dois temas)

Linhas dos despejos: antes fiel 316 × porte 318 (hora+copiar escondidos
dos dois lados, `opacity:0` filtrado); depois fiel 318 × porte 320
(hora+botão visíveis nos dois: +span, +button na fiel; no porte o `svg`
órfão vira filho do botão e entram span+button).

| Par (escopo) | Antes | Depois | Itens corrigidos depois |
| --- | --- | --- | --- |
| mesa claro | 79 (30 CAIXA, 49 ESTILO, **0 FALTA/SOBRA/TEXTO/ATTR**) | 79 (30 CAIXA, 49 ESTILO, **0 FALTA/SOBRA/TEXTO/ATTR**) | **0** |
| mesa escuro | 79 (30 CAIXA, 49 ESTILO, **0 FALTA/SOBRA/TEXTO/ATTR**) | 79 (30 CAIXA, 49 ESTILO, **0 FALTA/SOBRA/TEXTO/ATTR**) | **0** |

(Decomposição idêntica nos dois temas e nos dois estados:
CAIXA 30 = KaTeX 24 + código 6, outras 0; ESTILO 49 = `display` MathML
41 + `font-size` 6 + `::placeholder-color` 1 + `oklab` 1.
Arquivo: `capturas-tutor-mesa-correcao/depois/decomposicao.txt`.)

Números travados iguais nos dois lados e temas (sondas `travado` e
despejo): rolagem `scrollTop=161, scrollHeight=564, clientH=403`;
bolha do usuário `[812,-67,366,68]` fiel × porte; hora presente nos
dois (`horaOp=1`, `copiarOp=1`); clipboard 400 chars nos dois lados,
nos dois estados e temas (botão `msg-copy ok` + texto “copiado” +
`pbpaste` ≠ sentinela; foto depois mostra o toast “Mensagem copiada.”).

Janela cheia (depois, sem escopo): 103/tema (79 do escopo + 24 do fundo
de semente fora da mesa). Pixels (limiar 0.1, AA excluído): janela
cheia claro 0,73% / escuro 0,79% diferentes; recorte do painel da mesa
1,45% / 1,50% (inclui os dígitos do relógio real, diferentes por minuto
de corrida — o comparador estrutural normaliza a hora).

## Prova KaTeX/código (critério do Lucas: só bordas de glifo)

- **Caixas de bloco iguais**: as 89 caixas de `p`/`pre`/`ul`/`li`/`h2`
  do corpo da resposta (fora os internos MathML e os spans do código)
  batem dentro de 1 px fiel×porte nos dois temas — mesmos parágrafos,
  mesmas quebras, mesmo `pre` `[825,370,…,43]`.
- **A divergência mora dentro das caixas**: 24 CAIXA de glifos MathML
  (spans `mi/mo/mn/msup/mrow/munder` e a subárvore de anotação) e 6 de
  código (`code` 270→272 px de largura de conteúdo; token `const`
  45→47 px e sombras de +2 px nos tokens seguintes, mesma caixa `pre`).
- **Serializações de motor**: `display` computado do `<math>` e
  `font-size` fracionário dos sobrescritos, `::placeholder-color` do
  composer (fiel `rgb(22,22,22)` × porte `rgb(169,169,169)` com o
  placeholder visual cinza igual nas fotos) e resto de ponto flutuante
  do `oklab(…)` — mesmos valores pintados, outra serialização.
- Fotos pixel-quase-idênticas no painel (item acima). Pelos critérios
  do Lucas (“mesmas caixas de texto e quebras”): **só bordas de
  glifo** — DECISÃO motor, sem máscara de CSS (nenhum ajuste de layout
  muda a medição de glifo/MathML do WebKit, como na fatia anterior).

## Prova complementar (Duet 03:21): caixas de linha/texto, quebras e pixel diff

Script novo `scripts/analisar-tutormesa-katex-codigo.mjs` (roda só sobre
os despejos e PNGs já capturados em `capturas-tutor-mesa-correcao/depois/`,
sem abrir app; saída completa em
`capturas-tutor-mesa-correcao/analise-katex-codigo.json`):

`node scripts/analisar-tutormesa-katex-codigo.mjs` (ou `--json`)

Resultado idêntico nos dois temas (`claro` e `escuro`):

| Bloco | fiel × porte | Quebras de linha | Texto | Δ máx. caixa (x,y,w,h) | Δ máx. token (x,y,w,h) |
| --- | --- | --- | --- | --- | --- |
| KaTeX (6 inline + 1 bloco) | 7 × 7 | 1 linha por bloco nos dois (mesmas quebras) | igual nos 7 | `[0,1,0,1]` (largura idêntica) | `[1,1,0,1]` |
| Código inline (`quadrado(2)`, `4`) | 2 × 2 | 1 token cada | igual | `[0,1,0,1]` | `[0,1,0,1]` |
| Bloco de código (`pre`) | 1 × 1 | 2 linhas nos dois (`const quadrado…` / `quadrado(2); // 4`) | igual | `[0,0,2,1]` | `[2,0,2,1]` |

- KaTeX e código inline: todas as caixas de texto têm a **mesma largura**
  (Δw=0); x/y e altura variam no máximo 1 px.
- Bloco de código: linha 2 tem caixas idênticas (Δw=0, mesmo x); na
  linha 1 o token `const` mede 45 px na fiel × 47 px no porte (avanço de
  glifo do monoespaçado no WebKit), o que desloca os tokens seguintes em
  +2 px; as quebras (topos 370 e 394 nos dois) são as mesmas e nenhum
  token muda de linha.
- **Pixel diff** (pixelmatch threshold 0.1, AA excluído, DPR 2; região do
  markdown visível x 812..1178, y 84..429 CSS, abaixo do cabeçalho fixo):
  - claro: **4099** pixels diferentes — **3383 perto de tinta de glifo**
    (vizinhança de 2 px device = 1 px CSS) e **716 fora**;
  - escuro: **3993** pixels diferentes — **3277 perto de glifo** e
    **716 fora**;
  - os 716 pixels fora de glifo são **uma única linha horizontal de
    1 px CSS em y=358** (x 816..1173), a borda superior do `pre`: o bloco
    de código mede `[813,357,364,72]` na fiel × `[813,356,364,71]` no
    porte (deslocamento de 1 px já dentro da tolerância de CAIXA).
  - Ou seja: **fora essa borda de 1 px do `pre` (deslocamento de caixa,
    não de glifo), 100% do pixel diff do corpo da resposta é borda de
    glifo**; o diff NÃO é literalmente só-glifo se a borda de 1 px do
    `pre` contar — registrado honestamente para o Duet decidir.

### Par antes×depois no produto (mesmo gesto travado nos dois motores)

- Fiel (Electron 1.5.3 somente leitura, CDP):
  `TUTORMESA_TRAVADO=0 ESTRUTURA_SAIDA=... PROBE_SAIDA=... TUTORMESA_PNG=... node scripts/capturar-153-tutormesa.mjs claro` (idem `escuro`; antes)
  e a mesma linha com `TUTORMESA_TRAVADO=1` (depois).
  Em `travarMesa(cdp)`: `scrollIntoView` da bolha do usuário → pausa →
  `#messages.scrollTo(0,1e9)` → pausa → centro da última resposta
  (`r.x+r.width/2, r.y+r.height/2`) → `Input.dispatchMouseEvent
  {type:'mouseMoved'}` → pausa. Clique copiar real: `mouseMoved` +
  `mousePressed` + `mouseReleased` no `copiarCentro`; clipboard via
  `pbpaste` com sentinela prévia.
- Porte (Tauri, bundle próprio em `casca-tutormesa-prova`):
  `SUMMA_TUTORMESA_APP=... PROBE_SAIDA=... TUTORMESA_PNG=... node scripts/provar-tauri-tutormesa.mjs claro`
  (idem `escuro`).
  A sonda `mesacorrecao` anuncia `hover-pronto`; o harness espera a mesa
  assentar, calcula o centro do artigo (`viewport [812,1,366,460]` →
  `[995,231]`) e chama `swift scripts/gestos.swift <pid> moveabs
  <gx+995> <gy+28+231>` (CGEvent real) e grava a sentinela
  `sonda-mesa-hover.kept.json` que libera o despejo. Os 16 dumps/PNGs do
  par estão em `capturas-tutor-mesa-correcao/{antes,depois}/`
  (`{fiel,porte}-mesa-{claro,escuro}.{json,png}`,
  `probe-*.json`, `mesa-*-{escopo,cheio}.txt`); antes: fiel 316 × porte
  318 linhas, `horaOp=0 copiarOp=0 bolhaH=68`; depois: fiel 318 × porte
  320, `horaOp=1 copiarOp=1 bolhaH=68`, `pbpasteLen=400` nos dois lados.
  A bolha `[812,-67,366,68]` e a rolagem `scrollTop=161,
  scrollHeight=564, clientH=403` são iguais nos dois motores.

## Gates reais (rodada final)

- Adjacentes: **72/72** (tutor, tutor-bolhas, tutor-b8, tutor-b11,
  tear-tutor, estrutural + os 8 novos da mesa) + **170/170** (8 guardas
  de whitelist, r12-followup e xournal, retomada legada e sidechat,
  altura-linha, matérias-2px, shim, shim-bloco, estudo, b10, conferir
  e menus-conferir/i18n).
- `npm run check`: sintaxe ok em 347 arquivos.
- `npm run verify:fidelidade`: 673 arquivos conferem com `desk/src`
  v1.5.3 (src intocado).
- Rust pela trava: `cargo test lado_prova` (em `src-tauri`) — 1 passed
  (`lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam`, exit 0).
- `node scripts/analisar-tutormesa-katex-codigo.mjs`: 7/7 KaTeX, 2/2 código inline, 1/1 `pre` (2 linhas), textos iguais e quebras iguais nos dois temas; pixel diff 3383/4099 (claro) e 3277/3993 (escuro) perto de glifo, 716 fora = borda superior de 1 px do `pre` (y=358).
- `casca.html` regenerado 3×: `9a54c95732a900afe321f3b75082a953265bf5d7d4bafb611f409d4d5bbc339d`.
- Builds antes/depois pela trava concluídos (exit 0); nenhum `.app` em
  `/Applications`; nenhum processo das bases próprias vivo ao fim
  (verificação na limpeza).

## Lacunas e DECISÃO (residual honesto)

- Meta “0 CAIXA > 1 px” atingida **para hora, copiar e bolha** nos dois
  temas. O restante do escopo (79/tema) é o residual de motor acima
  (KaTeX/código só-glifo provado por caixas de bloco + serializações),
  o mesmo da fatia `tutor-real-tela-inteira` — segue `[~]`, não vira
  `[x]`; o Duet decidiu (04:21) que não é aceite: ver a nota no topo.
- O aprendizado do `content-visibility` no WebKit é não determinístico
  por corrida (medido 160 uma vez em `cf55a00`, 68 nas nossas 8
  corridas com e sem o gesto de aprender). Se uma pessoa rolar rápido
  até o fim numa conversa longa, o WebKit pode reservar 160 px até a
  bolha renderizar na vista — a fiel (Blink) aprende no stream. Sem
  fix de produto nesta fatia: o CSS é o da fiel (src intocável) e o
  desvio é só de reserva fora da vista; fica registrado para decisão
  do Duet se/quando ele incomodar (ex.: override no shim).
- Hover/foco para revelar hora/copiar é o comportamento fiel nos dois
  motores (opacity 0 é o desenho); nada muda para a pessoa — o mouse
  dela já estaciona sobre a resposta ao ler.
- Esta base (`4a78d51`) **não** contém `cf55a00`: os helpers
  `esperarQuiescenciaSonda`/`despejarEGravarEstrutura`/
  `rolarConversasAoFundo` têm o mesmo nome nos dois branches (a sonda
  daqui chama `mesacorrecao`, a de lá `mesaestrutura`/`ladoestrutura`).
  No merge, o Duet deduplica os helpers e soma os modos na whitelist.
- Fundo da janela fora do escopo (plano/livros do virgem) segue
  divergência de semente, como nas fatias anteriores.

## Hash, disco e limpeza

- `casca.html` sha256 (3×): `9a54c95732a900afe321f3b75082a953265bf5d7d4bafb611f409d4d5bbc339d`
- Commit local da implementação: `ad1d875aee5806c7dcd194d5f88c793d21d9a08c`
  (este registro de hash entra no commit seguinte, de documentação).
- `df -k /` ao fim: 39664764 KiB livres (26% usado).
- Limpeza: bases próprias `casca-tutormesa-prova` e o symlink
  `casca-b11f5-prova/ref153` removidos; nenhum processo com essas
  bases vivo (conferência final no turno).

Item 3 da PARIDADE **não** vira `[x]`: segue `[~]` aguardando o Duet.
