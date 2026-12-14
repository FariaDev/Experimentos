# Prova de campo — leitores de tela (B.11, item 13)

## Linux — Orca

Resultado pendente.

## macOS — VoiceOver

Resultado pendente.

## Windows — NVDA

Resultado pendente.

## Roteiro: VoiceOver e NVDA

1. Baixe o artefato `summa-nativo-tauri-macos` ou `summa-nativo-tauri-windows`
   do [CI verde 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
   (commit `fc31f1b`, mesmo código do HEAD `bfbe5e8`, que acrescentou
   documentação e capturas). Use `gh run download 49198085940 --repo
   FariaDev/Experimentos --name summa-nativo-tauri-<so> --dir artifacts`
   ou peça a transferência do artefato se a VM não tiver acesso ao Actions.
   Instale o `.app` do DMG em Aplicativos no macOS; no Windows, instale
   pelo NSIS (`.exe`) ou MSI, sem usar um build `--no-bundle`.
2. Obtenha a fiel **somente leitura** de `FariaDev/summa`, tag
   `v1.5.3` (`4ff6c306`): `git -C <clone-summa> archive -o fiel.zip
   v1.5.3 desk`. Extraia o ZIP num diretório de trabalho fora do clone.
   Na cópia de `desk`, rode `npm ci --ignore-scripts` e
   `node node_modules/electron/install.js`. Não abra o app por atalho
   sem o isolamento abaixo.
3. Lance uma versão/tema por vez, com a mesma matéria sintética
   (`Curso sintético B9`), idioma pt-BR e janela lógica de 1100 × 700.
   No Windows, a partir de `summa-nativo/tauri`:

   ```powershell
   node scripts/prova-barra-janela.mjs fiel claro "C:\caminho\fiel\desk"
   node scripts/prova-barra-janela.mjs porte claro "C:\caminho\instalado\summa-nativo-tauri.exe"
   ```

   No macOS, a partir de `summa-nativo/tauri/scripts`, use a mesma
   semente e o mesmo lançador isolado, trocando na entrada padrão a
   guarda de plataforma e o caminho do executável Electron (sem editar
   o script no repositório):

   ```sh
   lancar() {
     sed -e '/^if (!windows && process.platform/d' \
         -e "s/'dist', windows ? 'electron.exe' : 'electron'/'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron'/" \
         prova-barra-janela.mjs | node --input-type=module - "$@"
   }
   lancar fiel claro "/caminho/fiel/desk"
   lancar porte claro "/Applications/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri"
   ```

   Repita cada comando com `escuro`. O lançador usa
   `scripts/isolamento-captura.mjs` para separar HOME, runtime e
   perfil da webview (e passa `--user-data-dir` ao Electron). Antes de
   capturar, confira no título da janela do PID lançado que aparece
   `Curso sintético B9`. Se o marcador não estiver presente, pare.
4. Ative VoiceOver (`⌘F5`; abra o **Painel de Legendas** no Utilitário
   VoiceOver → Visuais) ou NVDA (menu NVDA → Ferramentas →
   **Visualizador de Fala**). Use o mesmo leitor, idioma e verbosidade
   em cada par. Percorra na janela principal o título, abas, Busca,
   controles do leitor e do tutor, inclusive o compositor e, no
   Windows, menu/minimizar/maximizar/fechar da barra (não encerre o
   app antes dos demais casos). Abra **Chat lateral**, solte-o pelo
   controle próprio e percorra título, ações e compositor da janela
   solta. Volte à principal, abra o modal **Configurações**, percorra
   seus controles, confirme a contenção do foco e o retorno ao fechar.
   Use tanto a navegação por elemento do leitor quanto Tab/Shift+Tab
   para os controles acionáveis. Não use uma árvore AX como substituto
   do leitor real.
5. Guarde o que foi efetivamente anunciado (rótulo, papel, estado e
   sequência) e capturas ou gravação com o painel/visualizador na tela.
   Compare a navegação dos dois apps em cada tema. Registre SO/versão,
   leitor/versão, commit/run, instalador e evidência sem dados reais.
   Para qualquer área muda, nome errado, diferença de ordem ou
   bloqueio, indique app, tema, superfície, passo e leitor usado.
