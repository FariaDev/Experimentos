# Base da fase 2 no Windows — rodada 2

**Parcial.** O perfil padrão do porte continua bloqueado na entrada da
Livre. Um piloto separado do porte, com outra grafia para a mesma pasta
isolada, completou o roteiro; sem comparação pareada com a 1.5.3.
Nenhuma alteração no produto nem em PARIDADE.md.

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
  UI Automation não expôs o estado de seleção da Mesa. Um teste adicional
  com captura CDP antes da sonda desenhou a Mesa, mas não resolveu a
  leitura da troca: 128 quadros, nenhuma mudança, Livros selecionada no DOM.
- Tauri: `npm ci` instalou 45 pacotes. `npm.cmd run tauri -- build --no-bundle`,
  com MSVC/SDK carregados pelo PowerShell de desenvolvedor do VS, concluiu o
  perfil **release** otimizado em 3m29s. Sem instalador nem assinatura.
- **Porte, perfil padrão:** a sonda rejeitou Caderno → Livre
  (`UI Automation tab is not selected: livre`), e
  [a captura da janela](../bench-windows/rodada-2-tauri-livre-bloqueada.png)
  mostra a Mesa ativa e o aviso “caminho nativo da sessão inválido”.
  O diretório isolado continha um descritor recém-criado para `mesa-free`.
  Na casca, `criarRegistro` aloca o descritor e passa seu caminho a
  `gravarRegistro`; o construtor usa o diretório recebido da configuração,
  e `caminhoNativoLivre` recusa caminhos por letra de unidade
  (aceita prefixo `/`, `free-session:` ou `tutor/`).
- **Ensaio separado do porte:** `BENCH_TAURI_CASCA_COM_RAIZ=1` envia
  ao porte a mesma pasta sintética com `/…` a partir da raiz do drive,
  sem letra de unidade e com barras normais. O coletor verifica que a
  grafia resolve para o runtime isolado tanto no diretório do coletor
  quanto no do binário; não muda a aplicação, o fake, a sonda, os
  limites de estabilidade nem as confirmações de destino. O piloto
  validou 14/14 trocas e leu **198,512 MiB** com Ajustes aberto;
  a série de dez rodadas está em coleta. Não representa a primeira
  entrada da Livre usando o perfil padrão.
