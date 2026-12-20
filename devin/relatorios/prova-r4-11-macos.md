# Rodada 4, tarefa 11 — macOS

**Dois leitores: parcial** — há pares e medições nos dois temas, a 1×, mas não identidade pixel a pixel. **Histórico: parcial** — há pares nos dois temas; a atividade legada é listada, mas não abre no porte.

- Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no início).
- As referências do pedido, linhas 257 e 265, são os itens **dois painéis de leitura** e **histórico legado**, nas linhas 263 e 272 desta base. O diálogo de PDF não faz parte desta tarefa.
- A tela do macOS retornou `1600 × 1200` pontos e `NSScreen.backingScaleFactor = 1.0`; a fotografia a 1× pode ser nativa, sem redimensionamento.
- `orq5/plano-reabertos-20-12.md` não existe nesta base. Nenhum item foi marcado como fechado.

## Linha 257 — dois leitores

macOS 26.6.2 arm64. Referência: DMG oficial [Summa 1.5.3](https://github.com/FariaDev/summa/releases/download/v1.5.3/Summa-1.5.3.dmg), SHA-256 `32b210c8669f87c0371c68bc35c0d60454b194f8222196fb6a13ea4b80dddd20`. Porte: bundle debug compilado na base acima. Janela inteira fotografada sem sombra por `screencapture -x -o -l`, 1100 × 700 pt **e** 1100 × 700 px; nenhuma emulação, escala de screenshot ou alinhamento posterior. Zoom dos PDFs semeado em 1, com o ajuste normal dos leitores à largura do painel. Os dois apps exibiram Enunciado e Formulário simultaneamente, ambos em 1/3.

| Caso | Tema | 1.5.3 | Porte | Diff | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Duas páginas iniciais 612 × 792 pt | Claro | [PNG](../provas/r4-11-macos/leitores-claro-fiel.png) | [PNG](../provas/r4-11-macos/leitores-claro-porte.png) | [diff](../provas/r4-11-macos/leitores-claro-diff.png) | 30.445 / 770.000 (3,9539%) |
| Duas páginas iniciais 612 × 792 pt | Escuro | [PNG](../provas/r4-11-macos/leitores-escuro-fiel.png) | [PNG](../provas/r4-11-macos/leitores-escuro-porte.png) | [diff](../provas/r4-11-macos/leitores-escuro-diff.png) | 30.451 / 770.000 (3,9547%) |
| Formulário: página 1 de 460 × 760 pt, demais 612 × 792 pt | Claro | [PNG](../provas/r4-11-macos/variavel-claro-fiel.png) | [PNG](../provas/r4-11-macos/variavel-claro-porte.png) | [diff](../provas/r4-11-macos/variavel-claro-diff.png) | 28.316 / 770.000 (3,6774%) |
| Formulário: página 1 de 460 × 760 pt, demais 612 × 792 pt | Escuro | [PNG](../provas/r4-11-macos/variavel-escuro-fiel.png) | [PNG](../provas/r4-11-macos/variavel-escuro-porte.png) | [diff](../provas/r4-11-macos/variavel-escuro-diff.png) | 28.334 / 770.000 (3,6797%) |

O AX mediu o primeiro painel em 355 × 624 pt nos dois apps e, no segundo, 354 × 624 na 1.5.3 contra 355 × 624 no porte. O título da primeira página do Formulário mede 149 × 15 pt em ambos no caso uniforme e 197 × 19 pt em ambos no variável. No caso variável, o início da página 2 aparece só no Enunciado, dos dois lados. Os diffs mostram resíduos sobre o texto dos PDFs, a interface e o compositor; a captura não demonstra que sejam apenas antialiasing, nem repete a seleção da linha “A matriz A e …” já aceita. Não foi ensaiada a passagem para a página 2 do PDF de tamanho variável.

## Linha 265 — histórico antigo

Cada lado recebeu os mesmos textos sintéticos em duas conversas OpenCode e num chat lateral, mais uma atividade criada com o `createActivityStore` da 1.5.3 na pasta original de `activities/`. O roteiro abre o quadro, o chat lateral e a lista de sessões por cliques nativos, e seleciona a sessão anterior na lista. Não verifica retomada de um turno com provedor real.

Mesma janela de 1100 × 700 pt/px a 1×, total de 770.000 pixels por par:

| Estado após o gesto | Tema | 1.5.3 | Porte | Diff | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Conversa principal | claro | [PNG](../provas/r4-11-macos/historico-principal-claro-fiel.png) | [PNG](../provas/r4-11-macos/historico-principal-claro-porte.png) | [diff](../provas/r4-11-macos/historico-principal-claro-diff.png) | 14.265 (1,8526%) |
| Conversa principal | escuro | [PNG](../provas/r4-11-macos/historico-principal-escuro-fiel.png) | [PNG](../provas/r4-11-macos/historico-principal-escuro-porte.png) | [diff](../provas/r4-11-macos/historico-principal-escuro-diff.png) | 14.277 (1,8542%) |
| Após clicar em Abrir no quadro | claro | [PNG](../provas/r4-11-macos/historico-atividade-claro-fiel.png) | [PNG](../provas/r4-11-macos/historico-atividade-claro-porte.png) | [diff](../provas/r4-11-macos/historico-atividade-claro-diff.png) | 18.659 (2,4232%) |
| Após clicar em Abrir no quadro | escuro | [PNG](../provas/r4-11-macos/historico-atividade-escuro-fiel.png) | [PNG](../provas/r4-11-macos/historico-atividade-escuro-porte.png) | [diff](../provas/r4-11-macos/historico-atividade-escuro-diff.png) | 18.670 (2,4247%) |
| Chat lateral | claro | [PNG](../provas/r4-11-macos/historico-lateral-claro-fiel.png) | [PNG](../provas/r4-11-macos/historico-lateral-claro-porte.png) | [diff](../provas/r4-11-macos/historico-lateral-claro-diff.png) | 18.958 (2,4621%) |
| Chat lateral | escuro | [PNG](../provas/r4-11-macos/historico-lateral-escuro-fiel.png) | [PNG](../provas/r4-11-macos/historico-lateral-escuro-porte.png) | [diff](../provas/r4-11-macos/historico-lateral-escuro-diff.png) | 18.952 (2,4613%) |
| Lista de sessões | claro | [PNG](../provas/r4-11-macos/historico-lista-claro-fiel.png) | [PNG](../provas/r4-11-macos/historico-lista-claro-porte.png) | [diff](../provas/r4-11-macos/historico-lista-claro-diff.png) | 39.208 (5,0919%) |
| Lista de sessões | escuro | [PNG](../provas/r4-11-macos/historico-lista-escuro-fiel.png) | [PNG](../provas/r4-11-macos/historico-lista-escuro-porte.png) | [diff](../provas/r4-11-macos/historico-lista-escuro-diff.png) | 36.298 (4,7140%) |
| Sessão anterior selecionada | claro | [PNG](../provas/r4-11-macos/historico-anterior-claro-fiel.png) | [PNG](../provas/r4-11-macos/historico-anterior-claro-porte.png) | [diff](../provas/r4-11-macos/historico-anterior-claro-diff.png) | 13.186 (1,7125%) |
| Sessão anterior selecionada | escuro | [PNG](../provas/r4-11-macos/historico-anterior-escuro-fiel.png) | [PNG](../provas/r4-11-macos/historico-anterior-escuro-porte.png) | [diff](../provas/r4-11-macos/historico-anterior-escuro-diff.png) | 13.182 (1,7119%) |

Nos dois temas, a 1.5.3 renderizou “Atividade sintética Orion”; o porte exibiu “A atividade demorou demais para carregar. Você pode tentar de novo.” após o mesmo clique. A comparação desse estado mede a divergência de comportamento, não dois quadros carregados. O quadro ou erro continua visível atrás do chat lateral e da lista, portanto os diffs desses estados também incluem parte dessa divergência.

O AX mediu a resposta principal em 250 × 19 pt, a lateral em 150 × 19 pt e a anterior em 160 × 19 pt nos dois apps. A caixa da lista mediu 560 × 218 pt na 1.5.3 e 560 × 220 pt no porte. Com esses dados não foi isolada a causa do timeout; não houve mudança no código do produto.

Redação para a **descrição da evidência**, sem mudar o estado de `PARIDADE.md`: o porte lista e lê conversas e laterais legados. Para atividades, desde `74eda511`, a loja traduz `legado:<rel>` para `<casca>/<rel>` e consulta a pasta de atividade original; não faz fusão de listas nem copia as atividades para uma segunda loja. Isso descreve a leitura da loja, não garante que o HTML da atividade monte no WebView.

## Reprodução

Na raiz de Experimentos, com macOS permitindo Acessibilidade e Gravação de Tela para o terminal de execução e com tela nativa a 1×. Mantenha a barra de aparência do sistema em Claro (os dois temas abaixo são os do app). Execute os aplicativos em série para não disputar o foco. `SUMMA_REPO` aponta para uma cópia somente leitura que contém a tag `v1.5.3`; o código dessa tag só serve para o gerador da atividade legada, o app fiel vem do DMG oficial.

```sh
(cd summa-nativo/tauri && npm ci && npm run tauri build -- --debug --bundles app)
WORK="$(mktemp -d)"
mkdir -p "$WORK/dmg"
curl -fL https://github.com/FariaDev/summa/releases/download/v1.5.3/Summa-1.5.3.dmg -o "$WORK/Summa.dmg"
hdiutil attach -nobrowse -readonly -mountpoint "$WORK/dmg" "$WORK/Summa.dmg"
git -C "$SUMMA_REPO" archive v1.5.3 desk | tar -x -C "$WORK"
npm --prefix "$WORK/desk" ci
export SUMMA153_REF_DESK="$WORK/desk"
export SUMMA153_BIN="$WORK/dmg/Summa.app/Contents/MacOS/Electron"
export SUMMA_PORTE_BIN="$PWD/summa-nativo/tauri/src-tauri/target/debug/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri"
export R4_OUT="$WORK/pngs"
export R4_AX_OUT="$WORK/ax"
mkdir -p "$R4_AX_OUT"
swift -e 'import AppKit; for s in NSScreen.screens { print(s.frame, s.backingScaleFactor) }'
for cenario in leitores variavel historico; do
  for tema in claro escuro; do
    for lado in fiel porte; do
      node devin/provas/r4-11-macos/capturar.mjs "$lado" "$tema" "$cenario" || exit 1
    done
  done
done
node devin/provas/r4-11-macos/comparar.mjs "$R4_OUT"
hdiutil detach "$WORK/dmg"
```

Cada lançamento passa por `isolamento-captura.mjs`, com perfil, runtime, HOME e TMPDIR próprios. O roteiro valida o marcador Orion na semente e no AX antes de fotografar. No histórico, usa apenas o fake OpenCode local e registra se o quadro carregou ou expirou. O comparador conta qualquer divergência RGBA, sem tolerância nem máscara; magenta indica um pixel diferente, cinza claro mantém o contexto dos pixels iguais.
