# B.11 — Fatia 7: par fiel da confirmação de importação (DECISÃO nº 12)

Branch `summa-nativo/fase-1`, base `b088e26` (merge da fatia 6). A fatia 3
fotografou a confirmação só no porte, porque o diálogo nativo do Electron
(`showOpenDialog`) não é dirigível por CDP. Esta fatia tentou, por outro
caminho, dirigir o painel nativo da 1.5.3 isolada até a tela de confirmação
pintar no renderer fiel — **e conseguiu, nos dois temas**.

## Veredito

| Tela | Evidência |
|---|---|
| Confirmação fiel clara | `capturas/153-b11f7-confirmacao-claro.png` |
| Confirmação fiel escura | `capturas/153-b11f7-confirmacao-escuro.png` |
| Confirmação do porte (fatia 3, revalidada) | `capturas/casca-b11f3-confirmacao-{claro,escuro}.png` |

O par está produzido. O item B7#2 do PARIDADE **segue `[~]`**: quem sai
dele é o julgamento da DECISÃO nº 12 pelo Duet, no MARCO do orquestrador.
Nada aqui fecha a decisão sozinho — esta fatia entrega a evidência que
faltava para ela ser julgada.

## O caminho que funcionou (corrida 7 claro; corrida 8 escuro, de primeira)

Script: `scripts/capturar-153-b11f7.mjs <claro|escuro>` (cópia isolada em
`~/Library/Caches/summa-nativo/casca-b11f7-prova/ref153` — ditto de
`/tmp/summa-nativo-ref/desk` + `npm ci` + `install.js` do Electron, HOME e
runtime próprios, `env -u ELECTRON_RUN_AS_NODE`; PDF sintético
`importado-teste.pdf` do `gerar-pdf-sintetico.mjs`, o mesmo da fatia 3).

1. CDP só até a estante: clique por coordenada real em "Adicionar livro"
   → `livrosImportar` → `showOpenDialog` no processo principal.
2. O painel aparece como janela própria do pid (bounds típicos
   `216,206,896x448`), listada por `scripts/janelas.swift` (novo; o
   `janela.swift` das fatias 5/6 só devolve a maior). Foto do painel com
   `screencapture -l <numero>`.
3. Foco no painel (clique por coordenada no rodapé vazio, à direita da
   barra lateral), `Cmd+Shift+G` abre a folha "Ir para a pasta" (janela
   própria, `434,258,460x345`), caminho completo do PDF **colado com
   Cmd+V** (clipboard do usuário salvo antes e restaurado depois — log
   registra os dois momentos).
4. Espera de 2,2 s (a folha anima; os bounds dela mudavam entre
   corridas), foto da tela, e mira por pixels: `scripts/achar-pilula.swift`
   (novo) lê a foto e imprime o centro da pílula escura da completion
   (`599 328` nas três corridas com mira — determinístico).
5. **Clique duplo por coordenada absoluta no centro da pílula**: navega
   a folha ao PDF e o seleciona no painel (folha some da lista de
   janelas: log `folha "Go to:" segue aberta após o clique duplo na
   pílula: false`).
6. Clique por coordenada no **Open** do painel
   (`dialogo.x+largura-70`, `dialogo.y+altura-30`; ex. `(1042, 624)`):
   o painel fecha (`diálogo nativo fechado por gesto: true`).
7. A importação fiel roda (cópia + `montarIndice` na janela escondida) e
   o renderer pinta o cartão de confirmação. Conferência dupla no log:
   DOM `.livros-montagem` com "Confirmar seções" e
   `livrosListar().pendente` =
   `{"id":"51e60b1f…","titulo":"importado-teste","secoes":[{Capitulo Um
   Fundamentos,p.1},{Secao Dois Aplicacoes,p.2},{Capitulo Tres
   Exercicios,p.3}],"marcadoresRecusados":false}` — idêntico nos dois
   temas, como manda o PDF determinístico.
8. Foto da janela (`janela.swift` + `screencapture -l`, padrão 5/6).

Saídas reais (cauda da corrida clara):

```text
pílula do destino na foto: {"x":599,"y":328} (folha {"numero":53808,"x":434,"y":258,"largura":460,"altura":345})
folha "Go to:" segue aberta após o clique duplo na pílula: false
painel segue aberto após Enter no caminho: true
clicando Abrir por coordenada absoluta em (1042, 624)
diálogo nativo fechado por gesto: true; janelas finais: [{numero 53794, …}]
livrosListar.pendente: {"id":"51e60b1f…","titulo":"importado-teste",…}
veredito fiel 1.5.3 b11f7 (claro): dialogoNativo=true confirmacao=true
```

## Caminhos que falharam antes (cada um com a sua foto/log)

| # | Caminho | O que aconteceu (evidência) |
|---|---|---|
| 1 | Clique direto no Open, sem selecionar arquivo | O Open nasce desabilitado; o clique (no lugar certo, `(1034, 627)`) não faz nada. Foto do painel com Open cinza. |
| 2 | `type` unicode do caminho na folha | O texto não chega ao campo nativo (a folha fecha sem navegar; painel cai em Recents). Mesma limitação registrada na B.10 para o WKWebView. |
| 3 | Colar + Enter / Tab+Enter / Seta+Enter na folha | A folha persiste aberta com o destino destacado (fotos `apos-enter` de cada corrida, idênticas à `apos-digitar`). Na corrida do Tab, a foto pegou janelas do Finder na frente (sessão do usuário na tela; foto descartada na limpeza por mostrar janelas do usuário). |
| 4 | Cliques chutados na pílula (1× e 2×, por fração dos bounds) | Caíam no campo de texto (foto `apos-destino`: cursor no campo, folha aberta). Os bounds da janela da folha incluem área invisível acima do branco e variavam com a animação (y 258–307, h 247–345 entre corridas). |
| 5 | Clique único mirado por pixels na pílula | Acerta e ativa a completion (pílula rola na foto), mas não navega. O clique duplo no mesmo ponto é o que navega (passo 5 acima). |
| 6 | Árvore AX via osascript/System Events (com o painel aberto, em todas as corridas) | Bloqueado por TCC, saída exata do log: `AX/System Events BLOQUEADO: 48:92: execution error: Not authorized to send Apple events to System Events. (-1743)` |

O `gestos.swift` ganhou as setas `down`/`up` no op `key` (aditivo;
usadas na corrida 5). Nenhuma instrumentação no renderer copiado: a
cópia isolada é ditto byte-fiel de `/tmp/summa-nativo-ref/desk` (o diff
contra a referência não foi refeito porque nada na cópia foi editado —
só `npm ci`/`install.js` adicionaram `node_modules`).

## O que cada foto mostra

- **`153-b11f7-confirmacao-claro/escuro.png`** (conferidas olhando):
  estante vazia da 1.5.3 com o cartão de montagem no lugar do livro —
  título `importado-teste`, "Sem marcadores no PDF. Usar estas seções
  sugeridas pelos títulos?", as três seções (`Capitulo Um Fundamentos ·
  p. 1`, `Secao Dois Aplicacoes · p. 2`, `Capitulo Tres Exercicios ·
  p. 3`) e os botões **Confirmar seções** / **Cancelar**; à direita o
  cartão tracejado "Adicionar livro" (desabilitado durante a montagem,
  como no código) e o bloco "Paper do arXiv". Mesmo texto e mesmos
  botões do par do porte da fatia 3.
**Revisão pós-orquestrador — fotos do diálogo apagadas.** As fotos do
painel nativo mostravam a pasta Downloads real do usuário (nomes e
miniaturas de documentos reais), o que viola a regra da fatia de
capturar só com dados sintéticos; as duas foram apagadas do repo. A
recaptura foi tentada no modo `dialogo` do script (navegar o
NSOpenPanel, antes da foto, para uma pasta contendo só o PDF sintético
`pasta-dialogo-b11f7/`): em duas tentativas reais do painel, a folha
"Ir para a pasta" com caminho de pasta não confirmou por nenhum gesto —
o clique duplo no centro da completion só ativa o breadcrumb, e clique
no segmento final em negrito (3 tentativas com remira por pixels),
Enter, Seta+Enter e Escape mantiveram a folha aberta sobre a pasta
lembrada (log: `folha "Go to:" fechou antes da foto do diálogo: false`;
nenhuma foto foi escrita para entrega nesse estado). O par da
confirmação segue sendo a evidência central e não foi tocado.

## Lado do porte (revalidação sem recaptura)

`git diff fdfe526..HEAD -- casca-real/livros-shim.mjs
casca-real/nucleos-casca.mjs` é **vazio**: os dois arquivos que
implementam o diálogo do porte não mudaram desde a fatia 3, e as fotos
`casca-b11f3-confirmacao-{claro,escuro}.png` foram revistas olhando
nesta fatia (cartão idêntico: mesmo título, mesmas três seções, mesmos
botões). Por isso não houve recaptura do porte nem
`provar-tauri-b11f7.mjs`: o estado não mudou. (As fatias 5/6 tocaram
`shim-boot.mjs` e arquivos de outras telas — não a superfície Livros.)

## Limites honestos

- **Assimetria de semente**: o par fiel foi tirado com a estante vazia;
  o par do porte da fatia 3 tinha um livro pré-semeado ("Cálculo
  sintético") à esquerda do cartão. O cartão em si é comparável; a
  moldura (presença do outro cartão e o deslocamento dele) não é
  pixel-idêntica por causa da semente, não por divergência de tela.
- **Mira calibrada nesta máquina**: o centro da pílula (`599, 328`) e os
  offsets do Open saem dos bounds reais das janelas a cada corrida, mas
  a pílula é localizada por pixels sobre a foto da própria corrida —
  deve portar para outra geometria; o clique duplo depende do tempo de
  animação da folha (2,2 s de espera embutidos).
- **A tela é compartilhada**: gestos por coordenada exigem o painel na
  tela atual; o script suprime gestos se o painel sair da tela
  (outra sessão/espaço na frente) e registra no log. A corrida 4 do
  claro pegou a sessão do usuário na frente (ver caminho 3).
- O clipboard do usuário é tocado durante a colagem (salvo e restaurado
  no mesmo script; se o processo morrer entre os dois, a restauração
  não roda — risco registrado, aceito pela fatia).

## Estado da DECISÃO nº 12

**Evidência produzida; julgamento pendente do Duet.** O par fiel da
confirmação de importação/indexação existe nos dois temas, dirigido por
gestos reais sobre o diálogo nativo (não por CDP nem por atalho de
processo), com o rastro completo dos caminhos que falharam acima. Se o
Duet julgar a nº 12 com este par, o B7#2 sai de `[~]` no MARCO do
orquestrador; esta fatia não mexe no veredito.
