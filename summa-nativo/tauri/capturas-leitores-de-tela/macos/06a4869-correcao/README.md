# Foco inicial do chat lateral solto — correção local de 06a4869

macOS 26.6.2 (25G83), arm64, VoiceOver 10 (993), Samantha en-US.
Checkout da base `06a4869aee3f0dc35d59b8d4eeda91ad1f319b50`,
curso sintético B9 e isolamento do roteiro. A soltura usa
VO+Espaço no item «Soltar em outra janela». Nenhum Tab é enviado
entre a ativação do item e as consultas VO+F4/AX do foco inicial.

## O que impedia o foco

Na [sonda de controle](baseline-timeline.log) da primeira soltura clara
na base intacta (salvo a instrumentação), o textarea já existia e
estava conectado e habilitado quando `focus()` foi chamado, mas
`offsetParent` era `null`. O foco nativo já havia retornado sucesso:
AppKit tinha a janela-chave e o WKWebView como primeiro respondente;
`document.hasFocus()` era verdadeiro. A chamada a `focus()` não
mudou `activeElement` de `BODY` e não emitiu `focus` no textarea.
Na mudança seguinte, o campo já tinha `offsetParent`, mas a
restauração não rodou: o textarea nunca havia sido o último elemento
focado. [VoiceOver e AX de controle](baseline-claro-vo-ax.txt) não
identificaram foco no compositor.

O shim antes começava a pintura e o pedido de foco assim que encontrava
o textarea, ainda durante a montagem. O renderer fiel ainda pode
recolocar o painel no apoio nessa fase (a janela Tauri não é o
`window.open` que ele reconhece como solto). Só mudar a ordem das
esperas de boot permitiu focar, mas a restauração ainda precisou rodar
em três das quatro solturas locais, por causa de outro movimento durante
o layout de abertura. A correção inicia a rotina depois das esperas
existentes da sessão/painel, pinta, e usa um `ResizeObserver` de
uma única execução para esperar o layout do painel. Confirma a pintura
e a posição em `document.body` antes de pedir foco à WebView e ao
textarea, na ordem da versão Electron v1.5.3. A restauração
condicional via MutationObserver permanece para movimentos posteriores.
Não há temporizador novo nem alteração no renderer vendorizado ou no Rust.

## Sonda da correção

Build local: `npm run tauri build -- --debug --bundles app --features tauri/devtools`.
Sonda AppKit/DOM local baseada na [sonda anterior](https://github.com/FariaDev/Experimentos/tree/162e2b058eabc622a16d65913ecd4a48461a6737/summa-nativo/tauri/capturas-leitores-de-tela/macos/f063341-sonda);
`call:before` registra `isConnected`, `disabled`, `offsetParent` e,
na correção, o pai do painel. `layout` é a entrega do observador;
`call:after` registra o elemento ativo;
`move.restore` registra a decisão do caminho de restauração.
`prompt.connected` no log também corresponde a `isConnected`.
Os logs vêm do build instrumentado, não do código publicado.

- Claro: [linha do tempo](fix-claro-timeline.log) · [VoiceOver/AX](fix-claro-vo-ax.txt)
- Escuro: [linha do tempo](fix-escuro-timeline.log) · [VoiceOver/AX](fix-escuro-vo-ax.txt)

Tempos em ms desde a inicialização do documento instrumentado:

| Tema / soltura | Último movimento observado, de volta ao `BODY` | Layout | Primeira chamada a `focus()` |
|---|---:|---:|---:|
| Claro / primeira | +784 | +784 | +789 |
| Claro / segunda | +489 | +489 | +494 |
| Escuro / primeira | +501 | +501 | +505 |
| Escuro / segunda | +497 | +497 | +513 |

Em todos os casos o painel passou pelo `#support-body` e a pintura o
recolocou no corpo antes do foco. Na chamada o textarea estava
conectado, habilitado e com `offsetParent=sidechat-composer`.
O elemento ativo passou de `BODY` para `TEXTAREA#sidechat-prompt`;
permaneceu ali pelos ~5,2 s da coleta. Não houve outro movimento do
painel nem execução da restauração nas quatro séries finais.
Depois da transição, a AX consultada antes de Tab identificou o
textarea focado nos quatro casos. A captura da primeira fala em debug
variou: três séries registraram o nome do compositor e a primeira
clara registrou apenas a dica de área de texto, seguida da posição do
cursor de inserção. Repeti apenas a primeira soltura clara no mesmo
build, enviando VO+F4 após a transição da janela, ainda sem Tab:
a fala foi `Mensagem no chat lateral text entry area has keyboard focus`
([captura complementar](debug-claro-vo-f4.txt)).
O título `Chat lateral` foi lido nas quatro
solturas, e ao reacoplar VO+F4 identificou o compositor nos dois temas.

## Bundle local otimizado, sem sonda

`npm run tauri build -- --bundles app`. Após a transição da janela, o
primeiro VO+F4 após cada soltura, ainda sem Tab, anunciou
`Mensagem no chat lateral text entry area has keyboard focus` nos
quatro casos (primeira soltura e nova soltura, claro e escuro).
A AX retornou o `AXTextArea` focado (`sidechat-prompt`) e o título
nativo foi `Chat lateral` nas quatro. Depois de reacoplar, o foco
voltou ao mesmo compositor na Mesa nos dois temas.

- Claro: [VoiceOver](release-claro.txt) · [AX](release-claro-ax.txt)
- Escuro: [VoiceOver](release-escuro.txt) · [AX](release-escuro-ax.txt)

## Suítes

`npm test` em `summa-nativo/tauri` (exit 0):

```text
✔ a lateral foca após montar o painel na sessão e preserva o foco após movê-lo
ℹ tests 706
ℹ pass 705
ℹ fail 0
ℹ skipped 1
```

O caso pulado foi o comparativo B16, que exige a cópia fiel em
uma pasta padrão não presente neste ambiente. O teste acima verifica
que a montagem não dispara foco antes do layout, que a pintura
recoloca o painel antes do foco e que movimentos posteriores só
restauram o foco quando o compositor o tinha antes.

`npm run test:janela` no bundle otimizado, com PDF sintético e
`SUMMA_NATIVO_FAKE_OPENCODE` apontando para o fixture do checkout
(exit 0):

```text
10/10 casos passaram em 50.1 s; fotos em [pasta sintética]
```
