# Rodada 4 · Parte B · tarefa 13 · macOS

**Parcial.** Este relatório cobre somente as linhas 1148 e 1177 de
`summa-nativo/fase-1/PARIDADE.md` no macOS. Não altera a lista de
paridade nem o aplicativo.

## Ambiente

- macOS 26.6.2 (25G83), arm64. Base do porte:
  `bb477babf9840b037f56a7297fe3ec84dd073d02`.
- Referência: fonte da tag `v1.5.3`
  (`4ff6c30692485c715875035b96467270b3e2a683`) exportado para uma
  cópia de trabalho, sem alteração no repositório Summa; Electron
  45.6.1, a versão do lockfile da tag.
- Porte: `npm ci` e `npm run tauri build -- --debug --bundles app`;
  execução pelo binário dentro do bundle `Summa.app`.
- Perfis separados via `isolamento-captura.mjs`, com flag
  `--user-data-dir` no Electron, HOME/TMPDIR isolados e
  `SUMMA_NATIVO_CASCA_DIR` isolado no porte. O curso/PDF é sintético;
  a guarda conferiu o marcador `Estudo (B.9)` na árvore AX antes
  da primeira captura. Preset B.9 para o curso/PDF, sem a semente
  de atalhos B.7, sem credenciais reais.
- Janela externa pedida: 1100×700 pontos; interface pt-BR, tema do
  app explícito. Preferência de rolagem do macOS: Sempre
  (`AppleShowScrollBars=Always`).

## Linha 1148 — configurações

**Diverge; prova parcial.** Os dez estados abaixo foram capturados nos dois
temas. Acessibilidade aparece na captura do fim de Aparência; a árvore AX
foi usada para validar o estado, não como substituto de VoiceOver. Não foi
feito reteste com leitor de tela, nem teste de persistência de todos os
controles. O [Leitores claro do porte](prova-r4-13-macos-capturas/porte-leitores-claro.png)
é captura nova desta base, não uma derivação do dump histórico. O
`orq3/recaptura-config-head-9358a8a/` citado em PARIDADE não está
versionado nesta base; nenhum texto de PARIDADE foi alterado.

Na aba Pastas e programas, o botão «Usar uma chave de API» abriu o campo
de senha de ChatGPT, que recebeu uma chave inventada por digitação, seguida
de Enter. Nos quatro perfis o mesmo fake OpenCode da tag recebeu
**1 POST `/api/integration/openai/connect/key`**, seguido de
`GET /api/integration`. Nos dois temas a 1.5.3 mostrou **Conectado**
e escondeu os botões de autenticação na linha. O porte manteve
**Não conectado** e os botões, apesar da confirmação «Pronto. O tutor já
pode usar esta conta.» No porte escuro, [Conferir de novo](prova-r4-13-macos-capturas/porte-provedor-reconsulta-escuro.png)
gerou outro GET sem corrigir a indicação. Isso comprova a submissão pela
interface e a divergência de estado visível, não a gravação no serviço
real nem persistência após reiniciar o fake. Não houve teste com Grok,
OAuth, outros serviços ou a chave separada do Zen/cofre do sistema.

**Geometria:** cada janela de Ajustes mediu 1100×700 pt / 1100×700 px
(@1×), incluindo a barra nativa, sem recorte, reescala, alinhamento ou
máscara. Em Aparência e Pastas no topo, (y=85) a partir da janela:
o indicador da barra desenhado ocupou (x=1092–1097) (6 px) na 1.5.3
e (x=1090–1096) (7 px) no porte, nos dois temas; limiar de 20 no canal
vermelho contra a cor adjacente em (x=1083). É a largura rasterizada
do indicador, **não** a reserva CSS da barra. Não se mediu o caso
cruzado de viewport interno Δvp=±1, nem se inferiu igualdade de caixas
a partir do tamanho externo.

**Pixels:** cada célula abaixo mostra pixels RGBA diferentes / pixels
com diferença ≥32 em qualquer canal (de 770.000 por par), sem tolerância
para antialiasing. As [medidas completas](prova-r4-13-macos-capturas/medidas.json)
incluem diferença máxima e média absoluta por canal. Arquivos:
`fiel-<estado>-<tema>.png`, `porte-<estado>-<tema>.png`,
`diff-<estado>-<tema>.png` (diferença absoluta ×4, saturada).

| Estado | Claro | Escuro |
| --- | ---: | ---: |
| Matérias | 11.218 / 6.691 | 11.501 / 6.464 |
| Leitores | 28.548 / 19.697 | 28.959 / 21.595 |
| Abas | 21.687 / 7.937 | 22.093 / 13.490 |
| Recursos | 38.973 / 17.013 | 39.531 / 27.273 |
| Aparência, topo | 30.954 / 8.192 | 31.494 / 17.259 |
| Aparência, fim | 29.678 / 10.374 | 30.387 / 17.958 |
| Pastas, topo | 46.322 / 23.013 | 46.644 / 32.633 |
| Pastas, fim | 44.843 / 22.736 | 45.346 / 31.740 |
| Provedor, formulário | 56.479 / 28.519 | 56.881 / 38.547 |
| Provedor, confirmação | 45.668 / 23.381 | 46.149 / 32.314 |

Essas contagens incluem diferenças nas barras, em textos e controles
(como em Pastas e no provedor), rasterização e prefixos temporários da
semente. Não foram reduzidas a uma máscara de glifos; não demonstram
paridade visual.

## Linha 1177 — atalhos

**Parcial.** Os pares do Guia e do editor mostram os atalhos exibidos,
mas não demonstram a execução de todos eles. O editor abriu por
`⌘/` → «Personalizar atalhos»; ao tentar gravar `⌘/` em Configurações,
os dois apps indicaram o conflito com o Guia. A combinação física
`⌃⌥⇧J` foi capturada como tal nos dois temas, substituiu a entrada
nativa de Configurações e abriu a tela ao ser pressionada fora do
editor. Os JSONs de menu registram o caractere e os modificadores
reportados pela API AX, antes e após o remapeamento; não são uma
enumeração inferida do código.

No menu original, a fiel expôs `Recarregar` (`⌘R`),
`Tela cheia` (máscara AX 24) e `Minimize` (`⌘M`). O porte expôs
também outra entrada `Tela cheia` com máscara AX 4 e `Close Window`
(`⌘W`), que não aparecem como entradas equivalentes no menu da fiel.
A presença no menu não prova que o gesto seja consumido pelo app.
O título da primeira coluna do menu é `Electron` na execução da tag
pelo binário de desenvolvimento; não se atribui essa diferença ao
produto empacotado.
