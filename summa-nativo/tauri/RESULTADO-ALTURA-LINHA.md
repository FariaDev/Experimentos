# Altura de linha (line-height normal) Chromium × WebKit — altura-linha

Branch `t3/altura-linha`, base `5ce4d9a`. Escopo: Matérias, Próximos
(mesa/curso), Leitor (estante) e Estatísticas, nos dois temas, com
capturas isoladas dos dois lados (`lancarAppIsolado`/
`executarAppIsoladoSincrono` de `scripts/isolamento-captura.mjs`,
semente sintética, pt-BR, relógio congelado). Correção só no shim
(`casca-real/shim-boot.mjs`, override escopado e idempotente com log
`REAL`; `casca.html` pelo gerador; nunca `casca-real/src`). Fora:
Abas/Recursos, legendas de Leitores, balões do tutor, cartão
"Adicionar livro", cores do campo arXiv, tooltip/marcador das
Estatísticas.

## Progresso

- 2026-12-14T21:26-03:00 — Absorção do fix de Matérias (`3b0a7a6` de
  `t3/fix-materias-2px`, base antiga `19e4a07`): cherry-pick integral
  impossível (a branch divergiu em ~160 arquivos desde então), então
  absorvidos só os 4 arquivos da fatia sobre a base `5ce4d9a`:
  `aplicarEstiloMateriasLineHeight` em `shim-boot.mjs` (logo após o
  spinner, mesma posição do original e chamada no boot junto aos
  demais overrides), teste `casca-materias-2px.test.mjs` e
  `casca.html` regenerado (CSP `sha256-UltUCMZ5…`). Vermelho antes
  (2 falhas: override ausente no shim e na casca), verde depois
  (3/3). O `RESULTADO-FIX-MATERIAS-2PX.md` original fica na branch
  de origem; a revalidação isolada de Matérias nos dois temas segue
  nesta fatia após o rebuild.
- Carga/disco na absorção: `uptime` load 3,70 (< 8); `df -k /`
  28.929.072 KiB livres (≥ 28.311.896 KiB exigidos).

## Por tela

## Medição da causa (despejos travados da varredura + CSS vendorizado)

Rects do despejo são `Math.round` do `getBoundingClientRect`
(`shim-boot.mjs:4688`). Sem `line-height` declarado nas regras
medidas, o `normal` difere por motor — intervalos compatíveis com
os rects dos dois lados nos despejos travados
(`fase-1/galeria-paridade/*-estrutural.txt`, claro; escuro com os
mesmos números):

| fonte | fiel (Chromium) | porte (WebKit) | valor fixado |
|---|---|---|---|
| 11px | linha 15px (∈[14,5;15,5)) | 14px | 14,6px |
| 12px | 16px | 15px | 16px |
| 14px | ~18,5px (2 linhas = 37) | ~18px (36) | 18,5px |
| 15px | 20px | 19px | 20px |
| 13px | 17px | 17px (igual — sem regra) | — |
| 18px | 24px | 23px | 24px (Matérias) |

Em cada tela o delta nasce nos line-boxes e se propaga por
margens/gaps iguais dos dois lados (conferido elemento a
elemento nos despejos):

- **Próximos (mesa/curso)**: `.review-group-title` (h4, 12px,
  h32→31) e `.review-row-meta` (vencimento, 12px, h16→15) em
  `review-notebook.css`, sem line-height; o título da revisão
  (13px) mede 17px dos dois lados. 1px × (2 títulos + 2 botões)
  = grupo dh −4; zero CAIXA restante esperado.
- **Leitor (estante)**: `.livros-card h2` (14px, 37→36 em 2
  linhas), `.livros-meta` e `.livros-card-rodape` (12px, 16→15)
  e `.livros-achados` (11px, dt/dd 15→14) e `.livros-arxiv label`
  (12px, 16→15) em `livros-estante.css`, sem line-height; cartão
  dh −4 (corpo −3 + rodapé −1). O dy +2 do formulário vem do
  cartão "Adicionar livro" (dh +2, outra causa — fora): a altura
  do rótulo volta, o dy fica registrado como dessa outra fatia.
- **Estatísticas**: no estilo embutido de `study-stats.mjs`,
  `.study-stats-head h2` (15px, 20→19), `.study-stats-support`,
  `.study-stats-timer p`, `.study-stats-courses th:first-child`
  (12px; a linha da tabela é a 1ª coluna) e
  `.study-stats-usage summary` (12px, 16→15; o chevron desce
  junto) — apoio +1, tabela +1 e uso do tutor +1 somam os 3px do
  diálogo (607→604) e o dy=2 da seção e do chevron. O `p` do
  timer entra só pela linha; a forma do marcador (raio) e o
  tooltip do × ficam fora, registrados.

## Regras aplicadas (só no shim, com log REAL)

- `aplicarEstiloMateriasLineHeight` (absorvida): `#settings-sec-materias .set-head h3{line-height:24px}#settings-sec-materias .cfg-course-head{line-height:16px}`.
- `aplicarEstiloProximosLineHeight`: `.review-group-title{line-height:16px}.review-row-meta{line-height:16px}`.
- `aplicarEstiloLeitorLineHeight`: `.livros-card h2{line-height:18.5px}.livros-meta{line-height:16px}.livros-achados{line-height:14.6px}.livros-card-rodape{line-height:16px}.livros-arxiv label{line-height:16px}`.
- `aplicarEstiloEstatisticasLineHeight`: `.study-stats-head h2{line-height:20px}.study-stats-support{line-height:16px}.study-stats-timer p{line-height:16px}.study-stats-courses th:first-child{line-height:16px}.study-stats-usage summary{line-height:16px}.study-stats-usage p{line-height:16px}`.

Vermelhos antes (Matérias 2 falhas; altura-linha 4 de 5) e
 verdes depois (8/8 nos dois arquivos; a asserção de contagem
 global de `16px` do teste absorvido virou contagem da regra
 completa das Matérias, porque o mesmo 16px medido agora vale
 nos outros três escopos).

## Recaptura isolada (antes/depois)

Build em primeiro plano pela trava (`build-macos-assinado.sh` →
`comum/pesado.sh`, 2m59s; a primeira tentativa morreu com o fim do
turno e foi refeita), `.app` copiado para bases próprias em `/tmp`.
Pares fiel×porte isolados (`lancarAppIsolado`, semente sintética,
pt-BR, dois temas) em `capturas-altura-linha/` (PNG fiel/porte,
despejos JSON e `<tela>-<tema>-estrutural.txt` de
`scripts/estrutural-comparar.mjs`; Estatísticas com escopo no
diálogo e renorm `dialog:nth-of-type(16)→(17)` no porte, como na
varredura). PNGs lidos: par do Leitor claro idêntico no corpo do
cartão; Matérias escura e Estatísticas claras do porte com as
linhas nos lugares.

| tela | antes (varredura travada) | depois (esta recaptura) |
|---|---|---|
| Matérias (config) | 7 CAIXA/tema | **0 CAIXA nos dois temas**; restam 3 ATTR do caminho elidido da semente mínima (mesmo delta único do slice absorvido) |
| Próximos mesa | 12 CAIXA/tema | **0 no grupo**; restam 8 de fundo do tutor (título da sessão, placeholder do composer, serialização `oklab`) |
| Próximos curso | 12 CAIXA/tema | **0 no grupo**; restam 7 idênticos aos da mesa |
| Leitor (estante) | 15 CAIXA/tema | **0 CAIXA**; restam só as cores do campo arXiv (ESTILO, fora) |
| Estatísticas | 7 CAIXA claro / 9 escuro | **0 CAIXA** (diálogo, tabela, seção e chevron com y/h iguais); restam 18 falhas de estado nos dois temas: a fiel acumulou "2 min" de estudo durante o fluxo de captura contra "menos de 1 min" do porte, o que muda textos e larguras de coluna da tabela — todas as caixas verticais coincidem |

## O que ficou de fora (registrado, sem regra)

- Abas/Recursos (+7px/linha), legendas de Leitores, balões do
  tutor, cartão "Adicionar livro" (o dy +2 restante do formulário
  do arXiv vem dele), cores/fundo do campo arXiv (restam no
  Leitor nos dois temas), paleta, pastas/provedores.
- Estatísticas: forma do marcador "Contando agora" (redondo no
  porte × quadrado na fiel — visível no PNG do porte, intacto) e
  tooltip/anel de foco do × (nesta recaptura o escuro não repetiu
  o ATTR/FALTA da varredura; sem regra aplicada).
- Fundo do tutor na mesa/curso ("Sessão de 14/12…" × "Conversa 1",
  placeholder do composer) e serialização `oklab` — donos
  próprios, inalterados.

## Lacunas

- Suíte completa não roda no Mac (fica para o CI, como nas demais
  fatias): aqui só os testes da fatia (8/8) e `npm run check`
  (sintaxe ok em 316 arquivos).
- Estatísticas sem par de relógio perfeito: a duração acumulada
  divergiu por mecânica do harness (fluxo fiel mais longo); a
  prova vertical (zero CAIXA) não depende disso.
- Disco em `/` caiu para 28.149.816 KiB ao fim (abaixo do piso de
  28.311.896 KiB) pelo cache de build compartilhado — nenhum
  build novo deve partir daí sem folga.

## Progresso (fecho)

- 2026-12-14T21:59-03:00 — Recapturas, comparações, leitura dos
  PNGs, `check` e testes da fatia concluídos; commit local a
  seguir.
