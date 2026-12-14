# Reteste macOS — VoiceOver no bundle `8047e43`

**O foco inicial no compositor não passou (0/4).** Os dois testes de
reacoplamento devolveram o foco ao compositor (2/2), e as quatro
janelas soltas tiveram o título **Chat lateral** (4/4).

## Ambiente e procedência

- macOS 26.6.2 (25G83), arm64, Apple M4 Pro virtual; VoiceOver 10 (993),
  iniciado com Cmd+F5. Interface do Summa em pt-BR.
- Bundle Tauri 0.1.0 do [run 49206698509](https://github.com/FariaDev/Experimentos/actions/runs/49206698509),
  branch `t3/leitores-de-tela`, commit `8047e4368f98d5143be7fc3df0ffc26c7c2b2899`.
  Artefato `summa-nativo-tauri-macos` (ID `16715536285`), instalado a partir
  do `.app` do ZIP; `codesign --verify --deep --strict` aceitou o bundle.
- SHA-256 do ZIP (igual ao publicado pelo GitHub):
  `879d307010f986d2bddce5c9f284e34fbc75728594a47368cda2a5e78ac619d2`.
  SHA-256 do DMG incluído:
  `f345da4cb36421ac7fc0196f271a0c317eccf9274dda2caf823b59eb2b2e2e40`.
- Repeti o cenário **Curso sintético B9**, sem PDF real, com um runtime
  isolado por tema. Usei `scripts/prova-barra-janela.mjs` e
  `scripts/isolamento-captura.mjs`, ignorando em memória apenas a guarda
  de plataforma do lançador, sem modificar arquivos do checkout.

## Procedimento e resultado

Em cada tema, abri o Chat lateral pelo teclado e acionei **Mais opções do
chat lateral → Soltar em outra janela** com VO+Espaço. Pressionei
**VO+F4 antes de qualquer Tab na janela solta**, consultei
`AXFocusedUIElement` e conferi o título da janela com VO+F2. Depois
alcancei **Trazer de volta à Mesa** pelo teclado e acionei o botão.
Consultei o foco restaurado com VO+F4 e AX antes de navegar de volta ao
menu para a segunda soltura.

| Tema | Primeira soltura | Reacoplamento | Segunda soltura | Evidência |
|---|---|---|---|---|
| Claro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `Chat lateral web content has keyboard focus` | [VoiceOver](claro.txt) · [AX](claro-ax.txt) · [captura 1](claro-detach-1.png) · [captura 2](claro-detach-2.png) |
| Escuro | `Chat lateral web content has keyboard focus` | `Mensagem no chat lateral text entry area has keyboard focus` | `Chat lateral web content has keyboard focus` | [VoiceOver](escuro.txt) · [AX](escuro-ax.txt) · [captura 1](escuro-detach-1.png) · [captura 2](escuro-detach-2.png) |

- **Soltura:** a consulta nativa retornou `AXWebArea`, com descrição
  `Chat lateral` e sem ID no DOM, não a `AXTextArea` esperada
  (`sidechat-prompt`). A consulta mais tarde, ainda sem Tab na segunda
  soltura em tema claro, retornou o mesmo resultado. Isso demonstra o
  foco observado pelo VoiceOver e pela API AX, não a causa no DOM.
- **Reacoplamento:** a janela voltou a ser `Summa — Curso sintético B9` e a
  consulta retornou `AXTextArea`, ID `sidechat-prompt`, `AXFocused = 1`.
- **Título:** VO+F2 anunciou `Chat lateral window` nas quatro solturas.
  A leitura nativa do nome da janela também retornou exatamente
  `Chat lateral` nas duas solturas escuras e na segunda soltura clara.

Os arquivos `.txt` registram a fala real consultada via
`content of last phrase` do VoiceOver (`a`: VO+Espaço; `f`: VO+F4;
`w`: VO+F2; `t`/`b`: Tab/Shift+Tab). As imagens mostram a janela
solta; as transcrições registram o que foi anunciado.

## Suítes de teste no macOS

- **`npm run test:janela`: 10 passaram, 0 falharam (exit 0).**
  Usei o binário do bundle instalado e o mesmo PDF sintético do reteste
  anterior. Como o caminho padrão do fake no bundle do CI aponta para
  o checkout do runner, defini `SUMMA_NATIVO_FAKE_OPENCODE` para
  `testes-fakes/fake-opencode.mjs` do checkout local de `8047e43`.

```text
10/10 casos passaram em 51.1 s; fotos em [pasta sintética]
```

- **`npm run test:atualizador`: 3 passaram, 0 falharam (exit 0).**
  Usei os pacotes 0.1.0 e 0.1.1 gerados do mesmo commit com a feature
  `atualizador-teste` e uma chave descartável, conforme
  [RESULTADO-ATUALIZADOR.md §6](../../../RESULTADO-ATUALIZADOR.md).
  Essas builds de teste não são o bundle de CI usado no VoiceOver.
  Havia 33 GiB disponíveis antes de cada build, acima do mínimo de
  25 GiB. Nenhuma chave de produção foi usada.

```text
PASS atualiza-0.1.1 (4.0s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 21101 → 21126), plist 0.1.1, GETs tar=1
PASS sem-versao-nova (2.0s) — latest 0.1.0 = atual: sem download, app utilizável
PASS assinatura-invalida (2.0s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
RESULTADO: 3/3 PASS
```
