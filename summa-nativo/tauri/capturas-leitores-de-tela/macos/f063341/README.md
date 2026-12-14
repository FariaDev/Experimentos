# Reteste macOS — VoiceOver no bundle `f063341`

**O foco inicial no compositor não passou (0/4).** O reacoplamento
restaurou o foco nas duas verificações (2/2), e o título da janela
solta foi **Chat lateral** nas quatro (4/4).

## Ambiente e procedência

- macOS 26.6.2 (25G83), arm64, Apple M4 Pro virtual; VoiceOver 10 (993),
  iniciado com Cmd+F5. Interface do Summa em pt-BR.
- Bundle Tauri 0.1.0 do [run 49209354728](https://github.com/FariaDev/Experimentos/actions/runs/49209354728),
  branch `t3/leitores-de-tela`, commit `f063341c6f4ec281d947678225a2f52c69c0b1f6`.
  Artefato `summa-nativo-tauri-macos` (ID `16715658590`), instalado a partir
  do `.app` do ZIP. A verificação `codesign --verify --deep --strict`
  terminou com exit 0.
- SHA-256 do ZIP (igual ao publicado pelo GitHub):
  `6492e389cda061e8ab185faa75ed988cebf33214d995a957b532aab4a8a332cb`.
  SHA-256 do DMG incluído:
  `335abf786e0dca1dabf287dbcda06e889125b70f486bf1cdd6c44056c3866a2c`.
- Mesmo **Curso sintético B9**, sem PDF real, com runtime isolado por tema.
  Usei `scripts/prova-barra-janela.mjs` e `scripts/isolamento-captura.mjs`,
  ignorando em memória apenas a guarda de plataforma do lançador, sem
  modificar arquivos do checkout.

## Procedimento

Em cada tema, abri o Chat lateral pelo teclado e acionei **Mais opções do
chat lateral → Soltar em outra janela** com VO+Espaço. Pressionei
**VO+F4 antes de qualquer Tab na janela solta**, consultei
`AXFocusedUIElement` e conferi o título com VO+F2 e pela leitura nativa
do nome da janela. Acionei **Trazer de volta à Mesa** pelo teclado e
consultei o foco restaurado com VO+F4 e AX antes de voltar ao menu para
a segunda soltura.

## Resultado de acessibilidade

| Tema | Primeira soltura (VO+F4) | Após reacoplar (VO+F4) | Segunda soltura (VO+F4) | Evidência |
|---|---|---|---|---|
| Claro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `You are currently on web content. To enter the web area, press Control-Option-Shift-Down Arrow.` | [VoiceOver](claro.txt) · [AX](claro-ax.txt) · [captura 1](claro-detach-1.png) · [captura 2](claro-detach-2.png) |
| Escuro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `Chat lateral web content has keyboard focus` | [VoiceOver](escuro.txt) · [AX](escuro-ax.txt) · [captura 1](escuro-detach-1.png) · [captura 2](escuro-detach-2.png) |

- **Soltura:** a consulta nativa retornou `AXWebArea`, descrição
  `Chat lateral`, sem ID DOM, nas quatro solturas. O campo esperado
  era a `AXTextArea` com ID `sidechat-prompt`. Na segunda soltura
  clara só a dica de navegação ficou registrada no painel de legendas
  e na transcrição de VO+F4; o objeto AX ainda era a área web.
  Isso não determina o estado interno do foco no DOM nem a causa.
- **Reacoplamento:** a janela voltou a ser `Summa — Curso sintético B9`;
  a consulta nativa mostrou `AXTextArea`, ID `sidechat-prompt`,
  `AXFocused = 1`, nos dois temas.
- **Título:** VO+F2 anunciou `Chat lateral window`, e o nome nativo da
  janela foi exatamente `Chat lateral` em todas as quatro verificações.

A primeira abertura em tema escuro foi descartada antes da primeira
soltura: o seletor de janelas do VoiceOver interceptou a navegação.
Fechei o seletor e lancei uma sessão isolada nova para o registro acima.

Os arquivos `.txt` registram a fala real consultada por
`content of last phrase` do VoiceOver (`a`: VO+Espaço; `f`: VO+F4;
`w`: VO+F2; `t`/`b`: Tab/Shift+Tab). As imagens mostram a janela
solta e o painel de legendas do VoiceOver.

## Suítes de teste no macOS

`npm run test:janela` usou o binário do bundle instalado e o PDF
sintético da rodada anterior. Defini `SUMMA_NATIVO_FAKE_OPENCODE`
para `testes-fakes/fake-opencode.mjs` do checkout de `f063341`,
porque o caminho padrão do fake no bundle de CI aponta para o runner.
**10 passaram, 0 falharam (exit 0).**

```text
10/10 casos passaram em 50.7 s; fotos em [pasta sintética]
```

Para `npm run test:atualizador`, gerei os pacotes 0.1.0 e 0.1.1
do mesmo commit com a feature `atualizador-teste` e uma chave
descartável, conforme
[RESULTADO-ATUALIZADOR.md §6](../../../RESULTADO-ATUALIZADOR.md).
Essas builds de teste não são o bundle de CI usado no VoiceOver.
As duas builds começaram com 32 GiB disponíveis (mínimo de 25 GiB).
Nenhuma chave de produção foi usada.
**3 passaram, 0 falharam (exit 0).**

```text
PASS atualiza-0.1.1 (3.8s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 25253 → 25278), plist 0.1.1, GETs tar=1
PASS sem-versao-nova (2.0s) — latest 0.1.0 = atual: sem download, app utilizável
PASS assinatura-invalida (2.1s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
RESULTADO: 3/3 PASS
```
