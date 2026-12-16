# RESULTADO — Tela inteira do tutor (fatia tutor-real-tela-inteira)

Item 3 da PARIDADE (segue `[~]`, aguarda Duet). Recaptura completa da tela do
tutor — painel lateral, conversa principal e estado desligado, nos dois temas —
com diagnóstico e correção das diferenças corrigíveis fora de `casca-real/src`.
Branch `t3/tutor-real-tela-inteira`, base `a91b4f4`. Sem push.

## Método

- Fiel 1.5.3 **somente leitura** (`f1-ref153-base/ref153`, symlink temporário em
  `casca-b11f5-prova/ref153`, removido na limpeza) **×** porte Tauri (cópia
  própria do bundle assinado, nunca `/Applications`), viewport travado
  **1190×763** nos dois lados e temas, locale de despejo `pt-BR` exigido
  (recusa se `!= pt*`).
- Isolamento total nos dois lados (`scripts/isolamento-captura.mjs`): HOME,
  runtime, WebKit storage e serve do fake mortos ao fim de cada corrida;
  nenhum dado real do Lucas tocado (sementes sintéticas `"Estudo (B.1)"`).
- Fake determinístico único (`testes-fakes/fake-opencode.mjs`) com
  `FAKE_OPENCODE_REPLY` = [`resposta-markdown.md`](capturas-tutor-real-tela-inteira/resposta-markdown.md)
  (título, negrito, KaTeX inline `$f(x)=x^2$` e bloco `$$\lim…$$`, lista,
  código inline e cercado) — a mesma resposta nos dois motores, via ambiente
  repassado ao serve pelos dois hosts.
- Harnesses novos desta fatia: `scripts/capturar-153-tutorreal.mjs` (fiel, via
  CDP) e `scripts/provar-tauri-tutorreal.mjs` (porte). O despejo do porte sai
  na **mesma execução** do turno (sondas novas `ladoestrutura`/
  `mesaestrutura`, shim + whitelist Rust): sem o relançamento sobre o runtime
  liquidado que na G3 restaurava rascunho/foco do composer. Blur e rolagem ao
  fundo travados dos dois lados antes do despejo (mesmo gesto).
- Rodadas em primeiro plano; builds só por `comum/pesado.sh` (direto ou via
  `build-macos-assinado.sh`, que embrulha a trava). O bundle do alvo
  compartilhado foi sobrescrito às 22:58 por build da fatia vizinha
  (`atualizador-local`, sem os modos novos — sintoma: dispatch `modo=""`);
  reconstruí o meu e copiei para `SummaTutorRealMinha.app`, imune a novas
  sobrescritas.

## Estados, temas, viewports e linhas

Três estados × dois temas × dois lados = 12 pares antes + 12 depois (PNG +
despejo estrutural em `capturas-tutor-real-tela-inteira/{antes,depois}`):

| Estado | Conteúdo travado | Linhas fiel→porte (antes) | Linhas fiel→porte (depois) |
| --- | --- | --- | --- |
| `lado` | lateral aberto, 1 turno liquidado, selo OpenCode, composer vazio | 346→352 | 345→352 |
| `mesa` | conversa principal, 1 turno liquidado, chip, composer vazio | 316→318 | 318→318 |
| `desligado` | sem binário (PATH sem opencode, HOME isolado): convite “O tutor está desligado”, composer-hint, chip desligado | 147→153 | 147→149 |

Escopos de comparação (o restante da janela é fundo de semente, ver Lacunas):
`lado` = `body>main:nth-of-type(1)>section:nth-of-type(2)`;
`mesa`/`desligado` = `body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)`.

## Antes × depois (falhas no escopo)

| Par | Antes | Depois | O que saiu |
| --- | --- | --- | --- |
| lado claro | 138 | 146 | ver Lacunas (rolagem + KaTeX) |
| lado escuro | 79 | 78 | −1 (borda alpha) |
| mesa claro | 84 | 95 | −5 rótulo; +rodapé/altura (Lacunas) |
| mesa escuro | 84 | 87 | idem |
| desligado claro | 27 | **2** | rótulo 4, Conferir 14, “Vai junto” 4 |
| desligado escuro | 27 | **2** | idem |

Janela cheia (depois, sem escopo): lado 289/108, mesa 119/111, desligado 26/26 —
o excedente é fundo de semente (plano “agora”, selo do Caderno, livros do
virgem), fora da tela do tutor.

## Causas, correções, arquivos e linhas

1. **Instrumentação (sondas combinadas).** Novos modos `ladoestrutura` e
   `mesaestrutura` (turno real + despejo na mesma execução, helper único
   `despejarEGravarEstrutura`/`esperarQuiescenciaSonda`, sonda de um turno da
   mesa `sondarProvaMesaUma`, rolagem travada `rolarConversasAoFundo`):
   [`shim-boot.mjs:5582`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/shim-boot.mjs:5582),
   [`shim-boot.mjs:5645`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/shim-boot.mjs:5645),
   dispatch em `shim-boot.mjs:7191`. Whitelist Rust:
   [`janela.rs:47`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/src-tauri/src/janela.rs:47)
   (+ teste em `lib.rs`). O laço de envio do lateral parou de depender só do
   `ocupado` (turno rápido do fake liquida entre sondagens de 200 ms — medidos
   12 turnos empilhados): para também por mensagens pintadas
   ([`shim-boot.mjs:6634`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/shim-boot.mjs:6634));
   o da mesa prova o envio pelo campo esvaziado.
2. **Rótulo da sessão (mesa + desligado).** Sementes com `started` travado
   igual nos dois lados (15/12/2026 12:00 BRT) e rótulo só-data no porte:
   `Sessão de 15/12, 12:00` idêntico (a hora é normalizada pelo comparador).
   No desligado, o porte nascia `Sessão` vazio porque `dadosIniciais`
   zerava a lista com o tutor off, enquanto a fiel lista a loja de conversas:
   correção de produto `popularSessoesDesligado` (boot desligado lê
   `tutor-sessoes.json`) em
   [`shim-boot.mjs:4741`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/shim-boot.mjs:4741),
   aplicada nos três caminhos de init.
3. **Conferir no desligado.** A fiel nasce indisponível sem tutor ligado
   (não há quem receba a captura); o porte usava só a captura do SO.
   `captureAvailable` agora exige tutor ligado nos 5 pontos de emissão:
   [`config-metodos.mjs:291`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/config-metodos.mjs:291)
   (+ `dadosIniciais`, evento do init, `aoMudarLink`, `getConfig` no shim).
   `windowCaptureAvailable` intacto. O teste B.10 que esperava o contrário
   foi atualizado com esta medição.
4. **Rodapé “Vai junto” no desligado.** Era semente: o porte semeava título
   de estudo sempre; a fiel desligada tem o campo vazio. Semente desligada do
   porte agora sem título (harness) — a linha some dos dois lados.

Testes novos/vermelho→verde: `tests/casca-tutor-tela-inteira.test.mjs`
(sondas, helper único, whitelist, laços, rolagem) e teste de boot desligado em
`tests/casca-r12-followup.test.mjs` (sessões da loja + Conferir indisponível).
Guardas de whitelist atualizadas nos 8 arquivos que travam a lista de modos.

## Testes e gates reais (depois)

- Adjacentes: **184/184** (tutor, bolhas, b8, b11, tela-inteira, r12, tear,
  retomada, altura-linha, matérias, shim, estudo, estrutural, guardas) +
  34/34 guardas de whitelist + 29/29 (b10, menus-conferir, conferir).
- `npm run check`: sintaxe ok em 343 arquivos.
- `npm run verify:fidelidade`: 673 arquivos conferem com `desk/src` v1.5.3.
- Rust pela trava: `cargo test lado_prova` — 1 passed.
- Hash da casca 3× regenerada: `8b9dbc376c9f488685dd2c65bcebcd438617b795d8c4f167a0a54d13b4081e40`.
- Builds antes/depois pela trava concluídos (exit 0); nenhum `.app` em
  `/Applications`; nenhum serve iniciado por esta fatia vivo ao fim.

## Lacunas e DECISÃO (residual honesto)

Meta “0 falhas” **não** atingida nos pares com turno; o desligado ficou em
2/tema. Decomposição do residual depois (escopo):

- **KaTeX interno — DECISÃO motor** (71–74 linhas/par com turno): caixas dos
  spans de glifo do HTML e da subárvore MathML (anotação invisível recortada)
  e `display` computado do `<math>` divergem por motor, com as fotos
  pixel-idênticas (painel lateral: 2,07% de pixels >12 níveis, média 1,59 —
  mesmos glifos, mesmos parágrafos/quebras; as caixas de parágrafo coincidem).
  Pelos critérios do Lucas (“mesmas caixas de texto e quebras”): só bordas de
  glifo. Não se mascara com CSS: nenhum ajuste de layout muda a medição de
  glifo/MathML do WebKit.
- **Bloco de código — DECISÃO motor** (7 CAIXA/par): `const` 45→47 px e linha
  270→272 em Plex Mono 15px/600 nos dois; avanço quantizado por motor dentro da
  mesma caixa `pre`. `letter-spacing` mágico foi recusado (frágil).
- **Serializações — DECISÃO motor**: `::placeholder-color` do `summa-composer`
  (fiel `rgb(22,22,22)` × porte `rgb(169,169,169)`, placeholder visual cinza
  igual nas fotos), `oklab(…)` com resto de ponto flutuante e
  `rgba(22,22,22,0.99)` × `rgb(22,22,22)` (lado claro, antes).
- **Rolagem residual (lado claro depois) — DECISÃO motor**: mesmo com o
  travamento ao fundo, a subárvore rolada pousa com `dy` uniforme +2 no porte
  (fração de `scrollTop` por motor); tamanhos iguais, só o deslocamento.
  É o grosso do 138→146 da lateral clara (no antes a rolagem coincidiu).
- **Mesa: rodapé da resposta — LACUNA REAL (não é motor).** O porte não pinta
  a hora nem o botão copiar da última bolha do assistente (foto + despejo:
  FALTA 5 + SOBRA 3 por tema) e a bolha do usuário nasce 92 px mais alta
  (160 × 68, mesmos descendentes visíveis). O tradutor emite `message_end`
  com carimbo ([`tutor-fake.mjs:412`](/Volumes/Hd%201tb/summa-slices/tutor-real-tela-inteira/summa-nativo/tauri/casca-real/tutor-fake.mjs:412));
  a hipótese é o caminho `settleAssistantBlock`/`setMessageTime` do stream não
  pousar na bolha viva do porte. Não corrigi nesta fatia para não redesenhar o
  fecho do stream sem medição própria do caminho — fica para decisão do Duet
  (provável fatia própria no tradutor/`chat-events`).
- **Dropdown da sessão/chip clicado, copiar/citar/guardar clicando e paleta
  de captura**: fora dos estados travados desta fatia (o chip e o switcher
  aparecem fechados nos despejos). Fundo da janela (plano/livros do virgem)
  segue divergência de semente, como nas fatias anteriores.

## Hash local e disco

- `casca.html` sha256 (3×): `8b9dbc376c9f488685dd2c65bcebcd438617b795d8c4f167a0a54d13b4081e40`
- `df -k /` ao fim: 41952724 KiB livres (25% usado); bases próprias removidas
  (`casca-tutorreal-prova`, symlink `casca-b11f5-prova`), nenhum processo com
  cwd em `casca-tutorreal-prova` vivo.

Item 3 da PARIDADE **não** vira `[x]`: com o residual acima, segue `[~]`
aguardando o Duet.
