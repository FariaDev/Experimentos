# RESULTADO B.11 — capturas porte (exportChat + miniMode + quadro, base atual)

> **Repreparo 2 (12/12/2026):** este arquivo entrou por transplante dos 9
> commits da prep (`t3/b11-capturas-porte-rebase-prep` @ `b0994b1`, sobre a
> base antiga `e74e13e`; o adendo final `b0994b1` não foi transplantado,
> substituído pelo RESULTADO do repreparo) para a mainline `d6a2642`, sem
> mudar nenhuma caixa do PARIDADE nem o comportamento da fatia. Mapa,
> conflitos, conferência de blob dos PNGs e números reais do repreparo em
> `RESULTADO-B11-CAPTURAS-PORTE-REPREP2.md`; os números de suíte citados
> abaixo são os da base da fatia original.

Branch `t3/b11-capturas-porte-export-mini`, sobre a mainline com os
merges `833b533` (correção exportChat `9f24987`), `040914f` (R6
miniMode `47e31a9`) e `b471c21` (R9, você-125). Complementa a fatia
irmã `RESULTADO-B11-CAPTURAS-PENDENTES.md` (branch
`t3/summa-tauri-b11-capturas`, commit `19debf7`, ainda não mesclada),
que capturou os lados FIÉIS de export/mini/quadro e o par blob
completo; esta fatia captura os lados PORTE de export, mini e
quadro, nos dois temas, 2382×1526 (mini ligada 720×960).

Porte: bundle próprio construído desta base
(`Summa Nativo Tauri.app`, build assinado via `pesado.sh`, cópia em
`/tmp/summa-b11porte-prova/bundle-meu.app`), executado com
`SUMMA_NATIVO_CASCA_DIR` e HOME temporários em
`/tmp/summa-b11porte-prova/casca-<frente>-<tema>`. Janela lógica da
prova: 1191×763 (2382×1526 px @2x); mini ligada: 360×480 lógicos
(720×960 px @2x). Script desta fatia:
`scripts/provar-tauri-b11porte.mjs` (frentes `export`/`mini`/
`quadro` × temas `claro`/`escuro`), adaptado do
`provar-tauri-b11pend.mjs` da fatia irmã, sem cherry-pick. Toda foto
abaixo foi olhada antes de aceitar. Referências fiéis consultadas:
`/tmp/b11pend-faithful/` da fatia irmã (logs e PNGs), reolhadas lado
a lado com as do porte.

Pré-alinhamento da semente para pares do mesmo tamanho: limites
1191×763 via `summaNativo.setBounds`, `uiLanguage:'pt-BR'`, sessão de
estudo com `started` + `label` só-data alinhados ao instante da
captura fiel (export/quadro T1 = 12/12 05:57 BRT; mini T1 = 05:58).
O nome do arquivo exportado e o toast usam o relógio REAL nos dois
lados (porte: `07.40`/`07.42` BRT), divergência de relógio de prova,
não de produto — ver §2.

Antes de tudo: nada de dados reais foi fotografado. As duas fotos
contaminadas das primeiras rodadas foram apagadas na hora (ver
"Incidente" em §2); nenhum arquivo real chegou ao disco em nenhum
momento — as sessões de prova rodaram sempre com HOME e CASCA_DIR
temporários, com a guarda sintética dura descrita em §1.

## 1. Sondas e allowlist (infraestrutura de prova)

A allowlist `lado_prova_de` ganhou três nomes em
`src-tauri/src/janela.rs:43` — `exportpend`, `minipend`,
`quadropend` — junto aos modos existentes (linha 28 documenta os
nomes; função no mesmo arquivo). Reusar `exportpend`/`quadropend`
mantém o merge futuro da fatia irmã como união mecânica; `minipend`
é novo aqui (a fatia irmã ligou o mini pelo CDP do Electron fiel,
sem sonda nomeada no porte).

Teste Rust nomeado estendido em
`src-tauri/src/lib.rs:1532`
(`lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam`):
aceita os três nomes novos e segue rejeitando desconhecido
(`""`), sem env e com valor vazio. Prova: `cargo test` verde (§
Provas corridas).

Sondas em `casca-real/shim-boot.mjs`: `sondaExportPend` (linha
4139) clica o item `/export/i` do menu ⋯ `#chat-more` e registra o
toast; `sondaMiniPend` (linha 4171) clica o item real
`#chat-mini-menu` do ⋯ e volta por `#mini-back`, esperando a foto
externa entre ligar e desligar; `sondaQuadroPend` publica a peça
via `executarPedidoMesa piece-publish`, clica o botão do cartão
`/abrir no quadro/i` (caminho real) com fallback documentado em §4.
As três começam pela guarda sintética dura: lê
`guarda sintetica visivel=sim|NÃO` conferindo a matéria sintética
`Estudo (B.1)` visível no DOM — sem ela marcada `sim`, a sonda
aborta sem clicar nada. `casca.html` regenerado via
`node scripts/gerar-shim-casca.mjs`, mantida a união de módulos
embutidos (config-shim, pdf-grants-shim, link-confirm-shim,
mini-shim, phone-shim, menu-alt-shim, quadro-abrir-shim).

Dispatch confirmado no `desk.log` de cada frente: linhas
`sondaExportPend`/`sondaMiniPend`/`sondaQuadroPend` com guarda
`sim` em todas as rodadas aceitas.

## 2. exportChat — lado porte

Fotos (olhadas uma a uma):
`capturas-prova-b11porte/tauri-claro-export-dialogo.png` e
`tauri-claro-export-toast.png`; idem `escuro`. O diálogo é o
`NSSavePanel` nativo do Tauri (`blocking_save_file`, caminho
primário — a costura `SUMMA_NATIVO_CASCA_ESCOLHA` não foi usada);
o clique Save foi por fração de tela (0,605/0,577) com retorno
(Return) de apoio.

Arquivo gravado no vault sintético, nos dois temas:
`exported/Mesa — Estudo (B.1) — 2026-12-12 07.40.md` (claro) e
`... — 2026-12-12 07.42.md` (escuro), 65 bytes cada. Cabeça do
arquivo (claro):

```
# Summa — Estudo (B.1)
Exportado em 2026-12-12T10:40:33.201Z
```

(escuro: `2026-12-12T10:42:42.468Z`.) Toast visível no canto nas
fotos `-toast`: nome do arquivo salvo, nos dois temas.

Par fiel×porte do mesmo tamanho (diálogo lado a lado com o fiel da
fatia irmã): o painel é idêntico nos dois temas, EXCETO a pasta
sugerida no campo Where: porte `exported`, fiel `Summa`. É
divergência de produto (o painel nativo do porte sugere a pasta de
destino do vault sintético; o fiel sugere `Summa`), não de
relógio nem de semente. Há ainda duas sobras de semente na barra
superior da mesa do porte nas fotos de export (selo `Caderno 1` e
chip `Plano · agora: Fazer o exercício 1.2 (f(3))`), ausentes nas
fotos fiel e nas fotos porte de Livre/mini/quadro — são resíduo da
semente da prova (sessão `started`/rótulo), não do fluxo de export.

Nome do arquivo e timestamp: relógio real nos dois lados (porte
07.40/07.42 BRT × fiel 05.57 BRT da fatia irmã) — divergência de
relógio de prova, registrada, sem peso de par.

Incidente (registrado, sem dano): a primeira foto do diálogo no
tema claro veio sobreposta pelo diálogo de crash do macOS
("Summa Nativo Tauri quit unexpectedly") de uma instância anterior
morta; a foto foi apagada e a captura refeita limpa — o script
passou a dispensar esse diálogo antes da foto (clique em Ignore,
ponto inerte confirmado nos dois temas). A primeira tentativa do
tema escuro clicou o campo Tags por engano, abrindo o dropdown em
vez de salvar: foto apagada, arquivo nenhum gravado nessa rodada,
e a captura refeita limpa. Nenhuma foto ou arquivo contaminado
sobreviveu; nada real foi tocado (HOME/CASCA_DIR temporários nas
duas rodadas).

DECISÃO nº 1 (export/diálogo): visível NÃO idêntico — diverge só
na pasta Where (`exported` porte × `Summa` fiel), mais as duas
sobras de semente na barra da mesa; arquivo e toast conferem nos
dois temas.

## 3. miniMode (R6) — lado porte

Fotos (olhadas uma a uma): `tauri-claro-mini-ligada.png` e
`tauri-claro-mini-desligada.png` (720×960 a ligada; 2382×1526 a
desligada), idem `escuro`. A sonda ligou pelo item real
`#chat-mini-menu` do menu ⋯ e voltou por `#mini-back`, espelhando
exatamente o caminho CDP do fiel; a janela encolheu para
360×480 lógicos na ligada e voltou ao tamanho cheio na desligada.

Par fiel×porte (ligada, nos dois temas): pixel-idêntico ao fiel
da fatia irmã (`/tmp/b11pend-faithful/chat-*-mini-ligada.png`) —
mesma matéria, mesma barra, mesmo tamanho 720×960. Desligada:
mesma tela cheia nos dois lados, `Estudo (B.1)` de volta — a
volta do mini restaurada.

DECISÃO nº 2 (mini ligada): visível SIM idêntico, nos dois temas,
mesmo tamanho. (A caixa da geometria no PARIDADE segue `[~]` por
outros restos — 2 monitores, Win/Linux — não por esta foto.)

## 4. quadro — lado porte

Fotos (olhadas uma a uma): `tauri-claro-quadro.png` e
`tauri-escuro-quadro.png`, 2382×1526, peça `Estudo (B.1)` aberta na
aba do quadro da sessão Livre, nos dois temas — pixel-idênticas
ao fiel da fatia irmã (`/tmp/b11pend-faithful/chat-*-quadro.png`).

Caminho da sonda: publicação via executor não renderiza cartão no
bate-papo, então o clique no botão `/abrir no quadro/i` do cartão
não existia; a sonda caiu para o fallback documentado: host direto
`window.desk.quadroOpenFromCourse(id)`, seleção da sessão nova no
menu `#session-title` (alinha o escopo do host, causa-raiz do
quadro vazio intermitente: o primeiro fetch `activityList` filtra
pelo escopo do host `sessaoB7()` e o renderer cacheia por conversa)
e clique na aba Livre. Com o escopo alinhado ANTES de entrar na
Livre, as duas fotos saíram de primeira.

Limite honesto: o caminho REAL de produção (botão do cartão →
`switchCourse(FREE, {load: () => desk.quadroOpenFromCourse})`)
não foi exercitado na GUI do porte nesta fatia — o cartão não
renderiza a partir de peça publicada pelo executor. O fallback
prova a abertura da peça na aba do quadro (host + aba Livre), não
a ordem `load=host` do caminho real. Se o caminho real enfrenta a
mesma armadilha de escopo/cache em uso real é NÃO confirmado
(análise estática sugere que a ordem `load=host` o evita).

DECISÃO nº 3 (quadro): visível SIM idêntico ao fiel nos dois
temas, pelo caminho fallback da sonda; caminho real do cartão NÃO
exercitado (limite acima).

## Provas corridas

Saídas reais desta fatia (arquivos em `/tmp/b11porte-*.log`):

- `npm test` — exit 0: `pass 466`, `fail 0` (12,5 s).
- `npm run check` — exit 0: `check: sintaxe ok em 213 arquivos.`
- `npm run verify:fidelidade` — exit 0: `verify:fidelidade: ok —
  673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `cargo test` (via `pesado.sh`, `CARGO_TARGET_DIR` compartilhado)
  — exit 0: `125 passed; 0 failed; 1 ignored` (inclui o teste
  `lado_prova_...` estendido de §1).

## Limites honestos

- DECISÃO nº 1 (export/diálogo): NÃO idêntico — pasta Where
  diverge (`exported` × `Summa`); arquivo gravado e toast conferem
  nos dois temas; duas sobras de semente na barra da mesa do porte
  nas fotos de export.
- DECISÃO nº 2 (mini ligada): SIM idêntico ao fiel nos dois temas.
- DECISÃO nº 3 (quadro): SIM idêntico ao fiel nos dois temas pelo
  fallback da sonda; caminho real do cartão NÃO exercitado na GUI
  do porte; armadilha escopo/cache contornada alinhando o escopo
  do host antes da aba Livre.
- Relógio: nome de arquivo/timestamp usam relógio real (porte
  07.40/07.42 BRT); o instante da sessão foi alinhado ao fiel,
  mas o minuto do arquivo não — divergência de prova, não de
  produto.
- Duas fotos contaminadas das primeiras rodadas foram apagadas
  (diálogo de crash do macOS sobre o painel; dropdown Tags aberto
  por clique errado) — registro em §2. Nenhum dado real foi
  fotografado ou tocado em nenhum momento.
- DECISÃO nº 4 (allowlist): resolvida nesta fatia — `exportpend`,
  `minipend` e `quadropend` aceitos por `lado_prova_de`
  (`src-tauri/src/janela.rs:43`), com teste nomeado; desconhecido
  segue rejeitado (`""`).
