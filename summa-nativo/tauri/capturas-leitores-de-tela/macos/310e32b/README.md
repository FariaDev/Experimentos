# Rechecagem do VoiceOver no bundle CI de 310e32b

- **Ambiente:** macOS 26.6.2 (25G83), arm64; VoiceOver 10 (993), Samantha (en-US).
- **Fonte:** `310e32b9fe1f627e7fd25d89172d2cd0f7d510e3`, de `t3/leitores-de-tela`.
- **Bundle:** [CI 49216214846, tentativa 1](https://github.com/FariaDev/Experimentos/actions/runs/49216214846/attempts/1),
  artefato `summa-nativo-tauri-macos` (16719016842), versão 0.1.0.
  O ZIP servido por nightly.link corresponde ao digest do GitHub:
  `c03cc6a6427889a4969cbeaf57037fa77d56f0bc04b0c951b33115f0d8589c8d`.
  SHA-256 do DMG: `3b324be258c642a80a1712a0898ba1ef9551fc549951a891b0fa9d73bbf23a6b`.
  Instalei o `.app` do ZIP em Aplicativos: `codesign --verify --deep --strict`
  retornou `valid on disk` e `satisfies its Designated Requirement`.
- **Cenário:** Curso sintético B9 pelo roteiro de isolamento, sem PDF real.
  VO = Control+Option. Para soltar: Mais opções → Soltar em outra janela,
  ativado com VO+Espaço; após a transição da janela, VO+F4 antes de qualquer
  Tab. Reacoplei pelo botão Trazer de volta e repeti no mesmo processo.

## Chat lateral

| Tema | Primeira soltura · VO+F4 | Reacoplado · VO+F4 | Segunda soltura · VO+F4 |
|---|---|---|---|
| Claro | Mensagem no chat lateral text entry area has keyboard focus | Mesma fala | Mesma fala |
| Escuro | Mensagem no chat lateral text entry area has keyboard focus | Mesma fala | Mesma fala |

As seis consultas nativas retornaram `AXTextArea`, `AXDOMIdentifier =
sidechat-prompt` e `AXFocused = 1`. O título nativo foi exatamente
`Chat lateral` nas quatro solturas; no retorno a janela era
`Summa — Curso sintético B9`.

| Tema | Transcrição | AX | Capturas |
|---|---|---|---|
| Claro | [VoiceOver](claro.txt) | [AX](claro-ax.txt) | [1ª](claro-detach-1.png) · [2ª](claro-detach-2.png) |
| Escuro | [VoiceOver](escuro.txt) | [AX](escuro-ax.txt) | [1ª](escuro-detach-1.png) · [2ª](escuro-detach-2.png) |

## Janela principal e modal

Comparei a navegação por Tab com as transcrições do
[porte original](../README.md). Não apareceu nova parada de foco no
percurso verificado. As diferenças já registradas continuam:

- **Principal, ambos os temas:** seletor da matéria, Plano, Estudar,
  Configurações, Sessão e Mais opções do tutor continuam sem o
  anúncio `collapsed` na passagem. Depois de Expandir calculadora
  vem uma parada sem nova fala (`AXWebArea`); o próximo Tab volta
  a Pular para o tutor.
- **Variações no escuro:** Nova sessão foi falado como
  `collapsed button` em vez de `pop up button`; Anexar recebeu
  só a dica de botão no avanço, mas seu nome foi falado ao voltar
  com Shift+Tab, na mesma posição da ordem. O claro manteve os
  mesmos nomes e a mesma sequência da primeira rodada.
- **Configurações, ambos os temas:** abre como `web dialog` em
  Buscar, passa por Matérias, Leitores, Abas, Recursos da mesa,
  Aparência e avisos, Pastas e programas, os campos da matéria e
  ações, e termina em Cancelar e Salvar. Após Salvar, os dois Tabs
  sem nova fala focam `AXWebArea` e depois `AXGroup` /
  `AXApplicationDialog` (`settings-dialog`) antes de Buscar.
  Shift+Tab dá a ordem inversa; Escape devolve o foco a
  Mensagem para o tutor.

## Suítes

- `npm run test:janela` no bundle CI instalado, com PDF sintético
  e `SUMMA_NATIVO_FAKE_OPENCODE` apontando para o fixture local
  (exit 0):

  ```text
  10/10 casos passaram em 60.1 s; fotos em [pasta sintética]
  ```

- `npm run test:atualizador` com pacotes locais 0.1.0/0.1.1 de
  `310e32b`, pela trava `comum/pesado.sh` e com chave descartável
  de teste; havia 28 GiB disponíveis antes de cada build. Nenhuma
  chave de produção foi usada (exit 0):

  ```text
  PASS atualiza-0.1.1 (4.4s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 48903 → 48930), plist 0.1.1, GETs tar=1
  PASS sem-versao-nova (2.4s) — latest 0.1.0 = atual: sem download, app utilizável
  PASS assinatura-invalida (2.7s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
  RESULTADO: 3/3 PASS
  ```
