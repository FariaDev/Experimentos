# Bolhas/selo do tutor lateral — tutor-bolhas-g3

Branch `t3/tutor-bolhas-g3`, base `edf60eb`. Escopo do pedido: zerar as
CAIXA de layout real das bolhas e do selo do chat lateral medidas na
varredura G3 (`RESULTADO-CLASSIFICA-CAIXA.md:110-125` e
`RESULTADO-VARREDURA-G3.md`): 55 falhas no par, 42 CAIXA por tema nos
dois temas — selo OpenCode 66→68 px, bolha do usuário h72→64, texto
dy=4, ações dy=8, resposta dy=8–14, painel dy até 22. Correção só no
shim (`casca-real/shim-boot.mjs`, fora de `casca-real/src`;
`casca.html` só pelo `scripts/gerar-shim-casca.mjs`). Nunca dados
reais: toda recaptura pelo isolamento de
`scripts/isolamento-captura.mjs`, semente sintética pt-BR, estado
travado, dois temas. Build só por `../comum/pesado.sh` via
`scripts/build-macos-assinado.sh`, `.app` nunca em `/Applications`.

## Progresso

- 2026-12-15T11:45-03:00 — Leitura da fiel (`f1-ref153-base/ref153`,
  só leitura; `tutor-chat.css`, `support-sidechat.css` e
  `sidechat-message-view.mjs` byte a byte iguais aos vendorizados em
  `casca-real/src`), dos despejos travados da galeria
  (`fase-1/galeria-paridade/tutor-*-estrutural.txt`) e do shim atual.
  Carga/disco: `uptime` load 2,12 (< 8); `df -k /` 58.594.424 KiB
  livres (≥ 28.311.896 KiB exigidos).
- 2026-12-15T11:50-03:00 — Teste novo vermelho (2 falhas: override
  ausente), build “antes” da árvore sem a correção pela trava
  (2m59s na primeira fatia irmã; aqui incremental), cópia do `.app`
  para pasta própria fora do repo e recaptura isolada do par nos
  dois temas com os harnesses da G3 (`capturar-153-b11f5.mjs` na
  fiel via CDP, `provar-tauri-b11f5.mjs` no porte + fase `estrutura`
  relançada sobre o runtime liquidado, bases `casa`/`casa-fiel` da
  varredura G3 sob `/Volumes/Hd 1tb/summa-slices/varredura-g3-tutor-base/`).
- 2026-12-15T12:00-03:00 — Causa medida (abaixo): as CAIXA verticais
  das bolhas são o aperto do modo compacto do store da WKWebView na
  captura da G3, não métrica de motor; hoje o porte nasce em Padrão
  e as bolhas coincidem sem regra. O shim corrige só o selo
  (compensação de avanço de glifo do WebKit). Verde no teste da
  fatia (3/3), adjacentes, `check` e `verify:fidelidade`; build
  “depois” e recaptura a seguir.

## Causa medida (fiel × vendorizado × despejos travados)

Os rects do despejo são `Math.round` do `getBoundingClientRect`
(`casca-real/shim-boot.mjs`, `despejarEstrutura`). Tokens em
`casca-real/style.css:138`: `--space-0:2px; --space-1:4px;
--space-2:6px; --space-3:8px; --space-4:10px; --space-5:12px;
--space-6:16px`. CSS vendorizado conferido contra a fiel: sem
divergência de byte nos três arquivos das bolhas.

### Bolhas: o delta vertical é o modo compacto, token a token

A regra Padrão da bolha do aluno é
`.message.user .body{padding:var(--space-4) var(--space-5)}`
(`src/tutor/tutor-chat.css:189-193`, 10px verticais) e
`.message p{margin:var(--space-1) 0 var(--space-3)}`
(`tutor-chat.css:199`, 4px/8px). O modo compacto vendorizado aperta
justamente essas regras (`src/settings/density.css:11-12`):
`body.dense .message p{margin:var(--space-0) 0 var(--space-2)}`
(2px/6px) e `body.dense .message.user .body{padding:var(--space-2)
var(--space-5)}` (6px verticais). Conferência com o despejo travado
da G3 (claro; escuro idêntico):

| medida | fiel (Padrão) | porte na G3 (compacto) | token |
|---|---|---|---|
| padding sup./inf. da bolha (p.y − corpo.y; corpo.h − p.h) | 10px | 6px | `space-4` × `space-2` (density.css:12) |
| altura da bolha do usuário | 44px (10+24+10) | 36px (6+24+6) | idem; p.h=24 nos dois (line-height 1,6 × 15px explícito) |
| vão p1→p2 da resposta | 32px (24+8) | 30px (24+6) | margem inferior do `p`: `space-3` × `space-2` (density.css:11) |
| corpo da resposta até as ações | 8px | 6px | colapso da margem inferior do último `p` com `margin-top:space-1` das ações: máx(8,4) × máx(6,4) |
| topo do corpo da resposta (artigo.y→corpo.y) | 4px | 2px | margem superior do 1º `p`: `space-1` × `space-0` (density.css:11) |
| vão entre mensagens | 10px nos dois | 10px nos dois | `#sidechat-messages .message{margin-bottom:var(--space-4)}` (`support-sidechat.css:56`) vence o dense por especificidade (ID) |

Quem decide Padrão × compacto é `localStorage['mesa.density']`
(`src/settings/density.mjs:32`: `densityValue` do núcleo —
`compacta` explícita aperta, qualquer outro valor inclusive
ausência é `padrao`). Na captura da G3 o porte lia `compacta` do
store persistente da WKWebView (a casa isolada da prova não tem
`Library/WebKit` — o store segue o bundle na casa real, não o
`HOME` redirecionado), enquanto a fiel partia de user-data-dir
temporário em Padrão. Recapturado hoje (2026-12-15) com o porte em
Padrão, **todas as CAIXA verticais das bolhas somem sem regra
nenhuma** (seção de recaptura): a causa não é padding/line-height
de motor, é estado de densidade divergente entre os dois lados do
par. Por isso o shim **não** fixa padding/margem das bolhas do
lateral: fazê-lo apagaria o modo compacto fiel (a fiel em
`compacta` aperta a bolha igualzinha — `density.css` é vendorizado
dos dois lados). A semeadura do default no boot é fatia própria
(`7b99e6c`, branch da densidade, **fora** desta base — conferido:
`git merge-base --is-ancestor 7b99e6c HEAD` = falso); o isolamento
do store da WKWebView nas capturas é outra frente. Registrado
como lacuna abaixo com o comando de reprodução.

### Selo: avanço de glifo do WebKit 0,25px mais largo

O selo é `.sidechat-engine{padding:0 var(--space-1);font-family:
var(--font-mono);font-size:var(--fs-sm);line-height:1,4}`
(`src/support-sidechat.css:33`), montado em
`src/sidechat/sidechat.mjs:86` (`#sidechat-engine`, texto
`OpenCode`, 8 glifos). Os despejos crus da G3 registram dos dois
lados a mesma fonte computada (`IBM Plex Mono`, 12px, peso 600) e
a mesma altura (17px = 1,4 × 12); só a largura difere: texto de
66−8=58px na fiel × 68−8=60px no porte. Avanço por glifo: 7,25px ×
7,5px — o WebKit arredonda o avanço ~0,25px para cima, o mesmo
desvio já medido e compensado no placeholder do arXiv
(`shim-boot.mjs`, `aplicarEstiloPlaceholderArxiv`:
`letter-spacing:-0,25px`). 8 glifos × 0,25px = 2px: o
`letter-spacing:-0,25px` repõe os 66px da fiel.

## Mudança (só no shim)

- `aplicarEstiloTutorBolhas` em `casca-real/shim-boot.mjs` (após
  `aplicarEstiloEstatisticasLineHeight`, chamada no boot junto aos
  demais overrides de estilo): style idempotente
  `shim-tutor-bolhas` com a regra única e escopada
  `#sidechat .sidechat-engine{letter-spacing:-0.25px}` e log
  `REAL tutorBolhas`. Nenhuma regra global; outras telas
  intocadas.
- `casca.html` regenerado só pelo `scripts/gerar-shim-casca.mjs`
  (CSP `sha256-e4/Dxfg…`, 3 ocorrências).
- `casca-real/src` intocado (`verify:fidelidade` confere 673
  arquivos byte a byte contra a fiel).

## Testes

- Novo `tests/casca-tutor-bolhas.test.mjs` (padrão da fatia
  altura-linha): vermelho antes (2 falhas — override ausente no
  shim e na casca; o guarda do vendorizado já passava) e verde
  depois (3/3). O teste também recusa pins de
  `#sidechat-messages`: sem a decisão registrada, um pin futuro de
  padding/margem voltaria a apagar o compacto fiel sem ninguém
  notar.
- Adjacentes na fatia: `casca-tutor`, `casca-tutor-b8`,
  `casca-tutor-b11`, `casca-estrutural`, `guardas-ci`,
  `casca-retomada-sidechat-legado`, `casca-altura-linha`,
  `casca-materias-2px`, `tear-tutor` — 96 pass, 0 fail.
- `npm run check`: sintaxe ok em 332 arquivos.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu).

## Recaptura isolada (antes × depois)

Método (o mesmo par da varredura G3): fiel por
`scripts/capturar-153-b11f5.mjs lado <tema>` com `ESTRUTURA_SAIDA`
(CDP sobre a fonte `despejarEstrutura` do shim, locale pt-BR
recusado se divergente) e porte por
`scripts/provar-tauri-b11f5.mjs lado <tema>` sobre cópia própria do
bundle (`SUMMA_B11F5_APP`, nunca `/Applications`), com a fase
`SUMMA_NATIVO_LADO_PROVA=estrutura` relançada sobre o runtime
liquidado (`SUMMA_B11F5_RUNTIME_ORIGEM`), despejo decodificado por
`scripts/estrutural-do-log.mjs` das construções guardadas e
comparação por `scripts/estrutural-comparar.mjs` com recorte de
escopo à subárvore do painel lateral
(`body>main…>section:nth-of-type(2)`, prefixo comum dos relatórios
da G3). Bases `casa`/`casa-fiel` da varredura sob
`/Volumes/Hd 1tb/summa-slices/varredura-g3-tutor-base/` reusadas
como estavam (semente sintética `Cálculo ILucas`, fake OpenCode de
`testes-fakes/`, janela 1190×763, mesmo turno `o que é limite?`
liquidado dos dois lados). Artefatos em
`capturas-tutor-bolhas/antes/` e `capturas-tutor-bolhas/depois/`
(despjos JSON, relatórios estruturais e PNGs fiel/porte por tema).

### Antes

| referência | claro | escuro |
|---|---|---|
| Varredura G3 travada (galeria, 14/12) | 55 falhas (42 CAIXA) | 55 falhas (42 CAIXA, mesmos deltas) |
| Recaptura de hoje, base `edf60eb` sem a correção | 3 falhas: 1 CAIXA (selo 66×68), 1 ESTILO e 1 SOBRA (abaixo) | 3 falhas idênticas (selo 66×68) |

Ou seja: das 42 CAIXA por tema da G3, 41 eram o estado compacto
do store naquela captura e hoje não se reproduzem (porte em
Padrão); a CAIXA do selo (68×17 × 66×17, mesmo `[494,56]`) se
reproduz nos dois temas. As outras 2 falhas de hoje são as
conhecidas fora do escopo das bolhas: `ESTILO` de
`border-top-color` do textarea do composer no despejo relançado
(fiel transparente × porte rgb(22)/rgb(244) por tema — estado de
foco da fase de despejo, o mesmo artefato de relaunch já
declarado motor na G3 para o botão enviar/rascunho; nas fotos da
fase 1 os dois lados estão vazios) e `SOBRA-NO-PORTE` do rodapé
`leitura-teste.pdf p. 1` (semente: fiel sem material aberto ×
porte com o livro do virgem — motor por semente, G3).

### Depois

Build “depois” em primeiro plano pela trava
(`scripts/build-macos-assinado.sh` → `comum/pesado.sh`, exit 0 às
12:28), `.app` copiado para pasta própria e recaptura do porte nos
dois temas pelo mesmo par da seção anterior. A fiel do “depois” é a
recaptura de hoje do “antes” (mesma `ref153`, mesma semente travada;
a fiel não muda com esta fatia) — reusada e declarada, como o
pedido permite. Fotos do porte lidas nos dois temas: painel
lateral na mesma posição, bolha e resposta nas mesmas linhas, selo
`OpenCode` com a largura da fiel (claro com o rascunho restaurado
na caixa nesta corrida da fase 1 — o artefato de relaunch abaixo;
escuro vazio nos dois lados).

| tema | antes (hoje) | depois |
|---|---|---|
| claro | 3 falhas (1 CAIXA do selo 66×68) | **13 falhas, 0 CAIXA** |
| escuro | 3 falhas (1 CAIXA do selo 66×68) | **2 falhas, 0 CAIXA** |

O selo mede `[494,56,66,17]` dos dois lados nos dois temas
(antes: 68×17 no porte). As falhas restantes do “depois” são as
já declaradas fora do escopo das bolhas: no escuro, o `ESTILO`
`border-top-color` do textarea e a `SOBRA` do rodapé; no claro,
estas mais `ATTR value` do textarea e os 10 `ESTILO` do botão
enviar aceso — o rascunho restaurado pelo relançamento da fase de
despejo nesta corrida (na corrida do “antes” ele não voltou, com 3
falhas no claro: o artefato varia com o estado do relaunch, como
na G3; nas fotos da fase 1 dos dois lados vazios da G3 os dois
botões estavam apagados). Nenhuma falha restante é de caixa:
bolhas e selo zerados nos dois temas.

## Lacunas

- **Densidade do store nas capturas**: se o store real da
  WKWebView voltar a ter `mesa.density=compacta`, o porte nasce
  compacto nas provas e as bolhas do lateral divergem da fiel em
  Padrão exatamente pelos tokens da tabela acima — em qualquer
  tema. Donos: a fatia da densidade default (`7b99e6c`, fora desta
  base) e o isolamento do store. Reprodução do estado da G3:
  gravar `compacta` na chave `mesa.density` do store do bundle
  (`dev.fariaexperiments.summa-nativo-tauri`) e relançar o par
  `lado claro` acima; com os dois lados na mesma densidade o par
  volta a coincidir (o compacto é fiel dos dois lados).
- **Composer do despejo relançado**: o `ESTILO border-top-color`
  do textarea persiste nos dois temas (artefato de foco da fase
  `estrutura`); as fotos da fase 1, com a caixa vazia nos dois
  lados, são a evidência visual. Sem regra de produto nesta
  fatia (escopo era bolhas/selo).
- **Rodapé `leitura-teste.pdf p. 1`**: diferença de semente entre
  os harnesses (fiel sem material), já classificada motor na G3.
- Suíte completa não roda no Mac (fica para o CI, como nas demais
  fatias): aqui só os testes da fatia e adjacentes acima, além de
  `check` e `verify:fidelidade`.
- Disco em `/` ao fim: 56.946.320 KiB livres (58,3 GB), acima do
  piso de 28.311.896 KiB do pedido (conferido antes de cada build).

## Progresso (fecho)

- 2026-12-15T12:31-03:00 — Recaptura “depois” nos dois temas
  concluída (0 CAIXA no painel nos dois temas), fotos lidas,
  `check`/`verify:fidelidade` refeitos sobre a árvore final,
  apps/serves desta fatia encerrados e bases próprias removidas;
  commit local a seguir.
