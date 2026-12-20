# Base da fase 2 no Windows — rodada 2

**Parcial.** Faltam o roteiro completo com Livre, a memória ao fim desse
roteiro e a comparação pareada. Nenhuma alteração no produto nem em PARIDADE.md.

Base do porte: `6384810d4ce092569d96d52cf860602cc15726dd`
(`summa-nativo/fase-1`). Referência: instalador oficial Windows de
[Summa 1.5.3](https://github.com/FariaDev/summa/releases/tag/v1.5.3), com
SHA-256 `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`.
Windows Server 2022 build 20348, 8 vCPU, Node 24.22.2,
WebView2 Evergreen 159.0.4402.72.

Reutilizei o [coletor da primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/base-fase2-windows/devin/relatorios/base-fase2-windows.md):
área cliente 1280 × 800, DPR 1, perfis novos com matéria sintética e tutor
fake. A sonda cronometra a mudança estável dos pixels em primeiro plano e
confirma o destino pela aba selecionada; confirmação só por DOM não é
uma amostra visual. A memória é a soma de Working Set Private da árvore
de processos, 10 segundos depois do roteiro, com Ajustes aberto.

## Pilotos

- Electron via CDP: um piloto passou pelas verificações de Mesa → Livros e
  Livros → Caderno, mas `Runtime.evaluate` expirou em Caderno → Livre.
  A rodada não foi aceita. Em outro, Livros ficou selecionada no DOM mas
  133 capturas não registraram nenhuma mudança de pixels (fração máxima
  0,00000), e o quadro de `PrintWindow` mostrou só a moldura. O piloto por
  UI Automation não expôs o estado de seleção da Mesa.
- Tauri: o primeiro comando de build foi chamado antes de o MSVC/SDK estar
  pronto e tentou usar o `link.exe` do Git. O build release sem bundle,
  sem assinatura, foi retomado com MSVC e SDK no ambiente do VS.
