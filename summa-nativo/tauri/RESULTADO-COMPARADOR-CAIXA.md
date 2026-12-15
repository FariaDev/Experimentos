# Comparador-caixa — zerar as 21 CAIXA do Backup e o resíduo da alça (15/12/2026)

Branch `t3/comparador-caixa`, base `ceb6e1e` (com `recaptura-isolada`
mesclada). Correção só no shim (`casca-real/shim-boot.mjs`, fora de
`src`; `casca.html` pelo gerador). `PARIDADE.md`/`ESTADO.md` intocados,
como manda o pedido. **Nenhum `[x]` marcado aqui.**

## Progresso

- 15/12/2026 — leitura do pedido (decisão Duet 13:21), de
  `regras-comuns.md`, de `summa-nativo/REGRAS.md` e dos artefatos da
  recaptura (`backup-{claro,escuro}-estrutural.txt`, dumps
  `fiel/porte-backup-*`, `comparador-perfis*.txt`, crops da alça).
- 15/12/2026 — causa do Backup medida nos despejos (abaixo); perfil
  nativo da alça fiel (`perfil-alca.py`) nos PNGs do Plano.
- 15/12/2026 — shim: `aplicarEstiloBackupGeometria` (novo) e alça
  refeita em `aplicarEstiloAlcaTextarea`; casca regenerada; teste
  estrutural verde (19/19).
- 15/12/2026 — bundle pela trava (`build-macos-assinado.sh` →
  `comum/pesado.sh`, cópia própria em
  `casca-comparador-caixa-prova/`, md5
  `9cf822f9bd8748ad295414148197a4f3`). Recaptura v1 (claro): altura
  zerada, largura seguiu 315 (`flex-basis` não bastou) → v2 com teto
  303px e novo bundle (mesmo md5 acima é o do v2).
- 15/12/2026 — recaptura isolada final: Backup claro/escuro com
  **0 falhas no recorte**; alça perfilada nos dois temas (Plano e
  editorpar); gates verdes; limpeza e commit abaixo.

## Causa das 21 CAIXA (Backup, por tema)

Duas causas medidas elemento a elemento nos despejos travados:

1. **Altura −2 (e dy +1 por recentralização).** O rótulo "Pasta de
   backup" (`.mesa-bkp-field>span`, 12px, sem `line-height`) e o
   `strong` do quadro de status (12px, `.mesa-bkp-status strong`)
   medem 16px de linha na fiel e 15px no WebKit — o mesmo `normal`
   de 12px já tabelado na fatia altura-linha (fiel 16 × porte 15).
   Os dois line-boxes encurtam a seção (411×409), o corpo
   (443×441), o form (548×546) e o diálogo (550×548); o dy +1 do
   diálogo é o arredondamento da centralização (janela 731px).
2. **Largura +12 da coluna de conteúdo (315×303).** A fileira da
   pasta é `input flex:1; min-width:180px` + gap 8 + botão 115 =
   303 na fiel (input no piso de 180). No porte o input mede 192px
   na largura máxima da fileira com o contêiner indefinido
   (coluna dimensionada pelo conteúdo, não pelo diálogo de 720px):
   192+8+115 = 315, e todos os itens esticados da coluna herdam
   os +12. Fixar `flex-basis:180px` no input **não bastou** —
   recaptura clara v1 seguiu com input 192/coluna 315 (o WebKit
   mede o input pela largura intrínseca nesse dimensionamento).
   O teto é a largura medida na fiel: 303px na seção de Backup.

O resto do diálogo já estava igual: `h2` 15px mede 20×19 (dentro
da tolerância de 1px do comparador, e o cabeçalho tem altura
fixa), campos 24/30/10 sem setas nos dois lados.

## Mudança (só shim, escopada)

- `aplicarEstiloBackupGeometria` (id `shim-backup-geometria`):
  `.mesa-bkp-sec[data-bkp-sec="backup"] .mesa-bkp-field>span{line-height:16px}`,
  idem para `.mesa-bkp-status strong` (16px = linha medida na
  fiel para 12px) e
  `.mesa-bkp-sec[data-bkp-sec="backup"]{max-width:303px}`.
  As seções Restaurar/Compartilhar ficam fora.
- `aplicarEstiloAlcaTextarea` refeita: cada traço vira uma faixa
  de 1px `linear-gradient(135deg, …)` recortada na própria caixa
  (7,5×7,5 e 4×4), ambas recuadas 1,5px da direita/inferior do
  `::-webkit-resizer`, na cor `var(--border-strong)`. Sem
  `repeating-linear-gradient`. `resize:none` segue sem pseudo.

## Números antes × depois

### Backup (recorte `body>dialog:nth-of-type(16)`, fiel 1.5.3 × porte)

| tema | antes CAIXA | antes outras | depois (todas as classes) |
|---|---|---|---|
| claro | 21 | 0 | **0 falhas** (CAIXA 0, avisos 0) |
| escuro | 21 | 0 | **0 falhas** (CAIXA 0, avisos 0) |

Relatórios em `capturas-comparador-caixa/backup-{claro,escuro}-estrutural.txt`
(dumps cheios e PNGs dos dois lados na mesma pasta). Intermediário
v1 (só line-height + `flex-basis`): claro com 17 CAIXA (só a
largura) — foi a prova de que a base flexível não bastava.
Fora do recorte, o comparador cheio segue com as falhas
pré-existentes de fundo (2835, mesmo padrão das fatias
anteriores) — fora do escopo.

### Alça do textarea (perfil de pixels nativo, `alca-perfis.txt`)

Soma = dx+dy em px de dispositivo (PNG 2200×1400, 2 por px CSS)
do canto interno; zona de 2px da borda excluída da medição.

| lado | bandas de soma (dev px) | leitura |
|---|---|---|
| fiel plano claro | 13–15 e 20–22 | dois traços de 1px |
| fiel plano escuro | 11–13 e 18–20 | dois traços de 1px |
| porte antes (recaptura) | listra contínua até o canto, envelope 5–38 (editorpar); blob no canto + traço único de soma ~19–22 com artefato a 33–36 (editorpar, este perfil) | resíduo |
| porte depois plano (2 temas) | **12–14 e 19–21** | a ≤1 dev px (0,5px CSS) das duas fiéis |
| porte depois editorpar escuro | 13–15 e 20–22 | igual à fiel clara |
| porte depois editorpar claro | 15–17 e 22–24 (canto manual ±2px pela borda dupla do foco) | dois traços curtos |

Comprimentos (extensão em dx): fiel 3–11 e 3–18 dev px; porte
depois 4–11 e 4–18 — mesmos 4 e 7,5px CSS de vão. Cor do traço
no porte depois: cinza 141 (claro) / 138 (escuro) =
`--border-strong` nos dois temas. Recortes antes×depois em
`crop-alca-*.png` (Plano fiel/porte/antes nos dois temas +
editorpar), PNGs lidos: depois, dois traços curtos recuados;
antes, listra até o canto com blob.

### Não-regressões conferidas nas fotos desta recaptura

- Checkbox do Plano marcada quadrada no porte
  (`porte-plano-claro.png`, lida) — override intocado.
- Campos 24/30/10 do Backup sem setas nos dois lados (foto do
  porte lida; estrutural do diálogo com 0 falhas) — spinner
  intocado. `appearance:auto` sem override novo, como decidido.

## Gates (saídas reais)

- `node --test tests/casca-estrutural.test.mjs tests/casca-config.test.mjs tests/casca-shim.test.mjs tests/casca-shim-bloco.test.mjs tests/guardas-ci.test.mjs tests/casca-b11-r3-backup.test.mjs tests/casca-materias-2px.test.mjs`
  → **94 pass, 0 fail**. O teste da alça foi atualizado (sem
  `repeating-linear-gradient`; caixas 7,5/4 e recuo 1,5px) e um
  teste novo guarda a geometria do Backup escopada.
- `npm run check` → `check: sintaxe ok em 333 arquivos.`
- `npm run verify:fidelidade` →
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3`
- Builds só por `comum/pesado.sh` (via `build-macos-assinado.sh`),
  `.app` copiado para base própria, nunca `/Applications`. Todo
  lançamento pelos harnesses com `isolamento-captura.mjs`, semente
  sintética pt-BR, nenhum dado real.

## Lacunas declaradas

- **Tooltip "Fechar" é corrida de timing do harness, não do
  produto**: o despejo da fiel via CDP disputa com o atraso do
  tooltip de hover; nesta recaptura a fiel escura precisou de 3
  tentativas e a clara de 2 para o tooltip aparecer dos dois
  lados (no mesmo rect 909,72). Nas tentativas sem ele, o
  recorte saía com 1 SOBRA-NO-PORTE desse div — registrado aqui,
  não é divergência de geometria.
- O teto de 303px vale para a seção de Backup no estado
  capturado; um texto longo futuro no quadro de status (erro de
  backup) expandiria a coluna na fiel e aqui quebraria linha —
  estado não capturado nesta fatia.
- Seções Restaurar/Compartilhar do mesmo diálogo não foram
  medidas (fora do escopo; a regra não as toca).
- Editorpar claro: canto lido manualmente com ±2px de incerteza
  (borda dupla do foco) — as bandas absolutas têm esse desvio;
  a forma (dois traços) está no recorte.
- Suíte completa roda no CI, como nas demais fatias: aqui só
  testes da fatia/adjacentes, `check` e fidelidade.
- Hash do commit: vai no relatório de entrega da orquestradora
  (não cabe dentro do próprio commit). Sem push, sem trailer.
- Limpeza: base própria removida na entrega
  (`casca-comparador-caixa-prova/`) e os três `iso-provar-tauri-g4-*`
  nomeados nos logs desta fatia; nenhum app desta fatia ficou
  vivo (os de outras threads não foram tocados).
- Disco no fim: `df -k /` = 53.658.120 KiB livres
  (≥ 28.311.896 KiB exigidos).
