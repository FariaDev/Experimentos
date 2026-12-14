# Reteste macOS — VoiceOver no bundle `06a4869`

**O foco inicial no compositor não passou (0/4).** O reacoplamento
restaurou o foco (2/2), e o título foi **Chat lateral** (4/4).

## Ambiente e procedência

- macOS 26.6.2 (25G83), arm64, Apple M4 Pro virtual; VoiceOver 10 (993),
  iniciado com Cmd+F5. Interface do Summa em pt-BR.
- Bundle Tauri 0.1.0 do [run 49212555210](https://github.com/FariaDev/Experimentos/actions/runs/49212555210),
  branch `t3/leitores-de-tela`, commit `06a4869aee3f0dc35d59b8d4eeda91ad1f319b50`.
  Artefato `summa-nativo-tauri-macos` (ID `16716994066`), instalado a partir
  do `.app` do ZIP; `codesign --verify --deep --strict` aceitou o bundle.
- SHA-256 do ZIP (igual ao publicado pelo GitHub):
  `e18448e4d2e4debd0b491f0211f8c8052f6d07f687bf557a7a324db57201eade`.
  SHA-256 do DMG incluído:
  `6e034990c31e374aec1b7224db5dd339050db07edbbfdfa0515772ac6787dc9d`.
- Mesmo **Curso sintético B9**, sem PDF real, com runtime isolado por tema.
  Usei `scripts/prova-barra-janela.mjs` e `scripts/isolamento-captura.mjs`,
  ignorando em memória apenas a guarda de plataforma do lançador.

## Procedimento

Em cada tema, abri o Chat lateral pelo teclado e acionei **Mais opções do
chat lateral → Soltar em outra janela** com VO+Espaço. Pressionei
**VO+F4 antes de qualquer Tab na janela solta**, consultei
`AXFocusedUIElement` e conferi o título com VO+F2 e pela leitura nativa
do nome da janela. Acionei **Trazer de volta à Mesa** pelo teclado e
consultei o foco restaurado com VO+F4 e AX antes de voltar ao menu para
a segunda soltura.

Os arquivos `.txt` registram a fala real consultada por
`content of last phrase` do VoiceOver (`a`: VO+Espaço; `f`: VO+F4;
`w`: VO+F2; `t`/`b`: Tab/Shift+Tab).

## Resultado no bundle de CI

| Tema | Primeira soltura (VO+F4) | Após reacoplar (VO+F4) | Segunda soltura (VO+F4) | Evidência |
|---|---|---|---|---|
| Claro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `Chat lateral web content has keyboard focus` | [VoiceOver](claro.txt) · [AX](claro-ax.txt) · [captura 1](claro-detach-1.png) · [captura 2](claro-detach-2.png) |
| Escuro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `Chat lateral web content has keyboard focus` | [VoiceOver](escuro.txt) · [AX](escuro-ax.txt) · [captura 1](escuro-detach-1.png) · [captura 2](escuro-detach-2.png) |

A consulta nativa retornou `AXWebArea`, descrição `Chat lateral` e
sem ID DOM nas quatro solturas. Ao reacoplar, retornou à janela
`Summa — Curso sintético B9` e ao compositor `AXTextArea` com
`AXDOMIdentifier = sidechat-prompt` e `AXFocused = 1`. VO+F2 anunciou
`Chat lateral window` e o nome nativo foi `Chat lateral` nas quatro.

## Sonda no build local de depuração

Repeti a primeira e a segunda soltura nos dois temas no build local de
`06a4869`: `npm run tauri build -- --debug --bundles app --features tauri/devtools`.
Reapliquei localmente as duas sondas da rodada anterior
([base](../f063341-sonda/instrumentacao.patch) ·
[identidade](../f063341-sonda/instrumentacao-identidade.patch)),
sem alteração de fonte publicada. A coleta acompanhou ~5,2 s a partir
da inicialização de cada documento solto, sem Tab nesse intervalo.

| Tema / soltura | Pedido de foco nativo `ok` (ms após a marca de VO+Espaço) | Primeiro elemento ativo após `DOMContentLoaded` | Última amostra |
|---|---:|---|---|
| Claro / primeira | +439 | `BODY`, sem ID | `BODY` (+5359 ms) |
| Claro / segunda | +414 | `BODY`, sem ID | `BODY` (+5355 ms) |
| Escuro / primeira | +474 | `BODY`, sem ID | `BODY` (+5365 ms) |
| Escuro / segunda | +478 | `BODY`, sem ID | `BODY` (+5361 ms) |

- **AppKit e DOM:** nas 60 amostras AppKit, a janela era key e o
  primeiro respondente era o próprio WKWebView. Nas 207 amostras DOM,
  `document.hasFocus()` foi `true`. O elemento ativo começou
  indisponível antes do `DOMContentLoaded` e depois foi sempre `BODY`.
- **Eventos:** nas quatro séries, não houve evento observado de
  `focus`/`blur` da janela ou do compositor. Diferente da
  [sonda de `f063341`](../f063341-sonda/README.md), não observei
  o compositor receber foco, nem transitoriamente. Como a sonda de
  identidade só começa a acompanhar o ancestral quando o textarea
  recebe foco, esse log não permite concluir que o painel não foi movido.
- **VoiceOver/AX:** após a transição e ao fim da coleta, AX ainda
  retornou `AXWebArea`; VO+F4 não identificou o compositor na janela
  solta. A sonda confirma que o pedido nativo foi executado e que não
  houve foco DOM observado no compositor. Não mede por que o foco
  não chegou ao elemento.

Dados brutos: [linha do tempo clara](debug-claro-timeline.log) ·
[VO e AX claro](debug-claro-vo-ax.txt) ·
[linha do tempo escura](debug-escuro-timeline.log) ·
[VO e AX escuro](debug-escuro-vo-ax.txt).

## Suítes no macOS

`npm run test:janela` usou o binário do bundle de CI instalado e
o PDF sintético da rodada anterior. Defini `SUMMA_NATIVO_FAKE_OPENCODE`
para `testes-fakes/fake-opencode.mjs` do checkout de `06a4869`,
pois o caminho padrão do fake no bundle aponta para o runner.
**10 passaram, 0 falharam (exit 0).**

```text
10/10 casos passaram em 50.3 s; fotos em [pasta sintética]
```

Para `npm run test:atualizador`, gerei os pacotes 0.1.0 e 0.1.1
do mesmo commit com a feature `atualizador-teste` e uma chave
descartável, conforme
[RESULTADO-ATUALIZADOR.md §6](../../../RESULTADO-ATUALIZADOR.md).
As builds de teste não são o bundle de CI usado no VoiceOver.
Havia 30 GiB e 29 GiB disponíveis, respectivamente (mínimo de 25 GiB).
Nenhuma chave de produção foi usada.
**3 passaram, 0 falharam (exit 0).**

```text
PASS atualiza-0.1.1 (3.5s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 37211 → 37237), plist 0.1.1, GETs tar=1
PASS sem-versao-nova (2.0s) — latest 0.1.0 = atual: sem download, app utilizável
PASS assinatura-invalida (2.2s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
RESULTADO: 3/3 PASS
```
