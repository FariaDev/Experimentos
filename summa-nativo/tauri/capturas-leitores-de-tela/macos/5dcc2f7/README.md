# Reprova macOS — foco no chat lateral solto

**Resultado: o compositor solto não recebeu foco inicial em nenhuma das
quatro tentativas por teclado.** O restante da navegação continuou possível.

- macOS 26.6.2 (25G83), arm64; VoiceOver 10 (993), Samantha (en-US),
  verbosidade alta e Painel de Legendas ativo.
- Porte 0.1.0 de [CI 49203912248](https://github.com/FariaDev/Experimentos/actions/runs/49203912248),
  commit `5dcc2f7fc013b4fb227b6620c74670a20ad4b681`, artefato
  `summa-nativo-tauri-macos` (16714286199). Instalei o `.app` do
  ZIP validado contra o digest do run:
  `296ba96815596aadcda4ea74df2477dab24e99dd1255635c6ad5889406746d6f`.
  SHA-256 do DMG do mesmo artefato:
  `ed6d0b1f44e191fcf4a6bbbf65d7d8abef4801ac9ba61a4e4ecda36b27ad48b2`.
  `codesign --verify --deep --strict` aceitou o bundle ad hoc.
- Mesmo `Curso sintético B9`, pt-BR, sem PDF real, com uma base isolada
  nova por tema, pelo launcher do roteiro adaptado ao macOS.

## Soltar, trazer de volta e soltar de novo

Por teclado: foco em **Chat lateral** e VO+Espaço → **Mais opções do
chat lateral** e VO+Espaço → interação com o menu por VO+Shift+↓ →
**Soltar em outra janela** e VO+Espaço → **VO+F4 antes de Tab**.
Depois de percorrer os primeiros controles, acionei **Trazer de volta à
Mesa**, confirmei a janela principal por VO+F2 e repeti o mesmo caminho.

| Tema | Antes de Tab, 1ª soltura | Antes de Tab, 2ª soltura |
| --- | --- | --- |
| Claro | `Chat lateral web content has keyboard focus` · [painel](claro-detach-1.png) | mesma frase · [painel](claro-detach-2.png) |
| Escuro | `Chat lateral web content has keyboard focus` · [painel](escuro-detach-1.png) | mesma frase · [painel](escuro-detach-2.png) |

A consulta de foco do macOS devolveu a raiz `AXWebArea` nas quatro
solturas, sem ID DOM (e com `AXFocused=0` no próprio objeto). O esperado,
como na [fiel v1.5.3](../README.md), era **Mensagem no chat lateral**
com papel `text entry area`. O compositor com esse nome apareceu
depois, no percurso de Tab. Já **Trazer de volta à Mesa** colocou o foco
no compositor acoplado, conforme VO+F4 no retorno, nos dois temas.

## Estado e paradas de Tab

- **Pop-ups:** `Configurações menu pop up button` segue sem `collapsed`
  nos dois temas, assim como seletor da matéria, Plano, Estudar e Sessão.
  O macOS devolveu `AXRole=AXPopUpButton`, `AXHasPopup=1` e
  `AXExpanded=0` nas consultas diretas desses controles fechados.
  Para **Configurações** (`settings-trigger`), contudo, o WKWebView
  **não lista** `AXExpanded` em `AXUIElementCopyAttributeNames`.
  O [Accessibility Inspector](inspector-configuracoes.png) mostra
  `WebAccessibilityObjectWrapper` e não tem linha ao filtrar
  `Expanded`. Na [fiel escura](fiel-escuro-configuracoes.txt),
  o Chromium lista `AXExpanded`, retorna `0` para o botão fechado
  e o VoiceOver diz `collapsed` para o mesmo botão.
  **Mais opções do chat lateral** (`sidechat-more`) devolveu
  `AXExpanded=0` também com o menu visivelmente aberto, ainda com
  foco no botão. O retorno `0` da consulta direta não prova que
  o atributo esteja anunciado nem que acompanhe o estado real.
  A diferença entre webviews já existe na API AX, antes da fala;
  a prova não determina a regra interna usada pelo VoiceOver.
- **Principal, `Expandir calculadora` → `Pular para o tutor`:**
  um Tab sem frase nova, `AXWebArea` (descrição **Summa — Curso
  sintético B9**, sem subpapel/ID DOM).
- **Lateral solta, `Anexar` → `Chat lateral novo`:** um Tab sem
  frase nova, `AXWebArea` (descrição **Chat lateral**, sem
  subpapel/ID DOM).
- **Modal, `Salvar` → `Buscar`:** dois Tabs sem frase nova:
  `AXWebArea` da principal, depois `AXGroup` / `AXApplicationDialog`,
  descrição **Configurações**, ID DOM `settings-dialog`.
  Shift+Tab percorreu as mesmas paradas em ordem inversa.

Os objetos nas paradas, repetidas nos dois temas, vieram da consulta
nativa `AXFocusedUIElement`, separada das frases do VoiceOver. São
objetos da hierarquia de acessibilidade do webview, não apenas
posições de seu cursor virtual; a prova não determina qual código
causa a troca de foco.

**Registros:** VoiceOver [claro](claro.txt) / [escuro](escuro.txt);
atributos AX [claro](claro-ax.txt) / [escuro](escuro-ax.txt).
A numeração dos gestos é local a cada bloco: `a` VO+Espaço, `d`
VO+Shift+↓, `r` VO+→, `w` VO+F2, `f` VO+F4, `t` Tab, `b`
Shift+Tab, `q` ⌘, e `e` Escape.
O caminho local da pasta sintética foi substituído por
`[pasta sintética]` nos registros.

## Suítes locais no checkout 5dcc2f7

`npm run test:janela` usou o binário do bundle instalado e o PDF
sintético gerado pelo harness. Na primeira execução, **9/10**:
`casca-livre` aguardou 60 s sem a linha
`SUMMA_CASCA REAL desk.livre.boot`. O log do app registrou que
o fake não anunciou a subida, e o caminho padrão embutido
no bundle apontava para o checkout do runner do GitHub, ausente
no Mac. Reexecutei a suíte com `SUMMA_NATIVO_FAKE_OPENCODE`
apontando para `testes-fakes/fake-opencode.mjs` do checkout local,
sem alterar a suíte ou o bundle: **10 passaram, 0 falharam**, exit 0.

```text
10/10 casos passaram em 49.8 s
```

Para `npm run test:atualizador`,
gerei um par descartável protegido por senha, usei a chave
pública num overlay local (sem editar o checkout) e compilei
os dois bundles com `--features atualizador-teste` pela trava
de builds. Não usei a chave de produção. Removi o runtime
iOS 27.0 ocioso com `xcrun simctl runtime delete` e mantive o
iOS 26.5. As duas builds começaram acima do mínimo de 25 GiB
do roteiro. A suíte terminou com **3 passaram, 0 falharam**, exit 0.

```text
PASS atualiza-0.1.1 (4.1s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 16123 → 16150), plist 0.1.1, GETs tar=1
PASS sem-versao-nova (2.0s) — latest 0.1.0 = atual: sem download, app utilizável
PASS assinatura-invalida (2.0s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
RESULTADO: 3/3 PASS
```
