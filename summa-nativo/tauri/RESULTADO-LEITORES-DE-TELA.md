# Prova de campo — leitores de tela (B.11, item 13)

## Linux — Orca

**[~] Não há paridade completa com Orca.** Ubuntu 22.04.5 LTS (amd64),
Plasma/KWin 5.24.7, X11/TigerVNC, Orca 42.0, AT-SPI 2.44.0,
Speech Dispatcher 0.11.1 e WebKitGTK 2.50.4. Porte instalado pelo
`.deb` do [CI 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
(`fc31f1b`, sem diferença de código para `bfbe5e8`);
SHA-256 `2049c1e356418582dbc4de32eeec30df506bc88efbc6baa2e5152eba27700f68`.
Fiel `v1.5.3` (`4ff6c306`, Electron 45.6.1), executada de uma cópia
somente leitura. As quatro combinações usaram o mesmo curso sintético,
pt-BR, 1100 × 700 na principal, sem PDF carregado.

| Superfície | Fiel 1.5.3 | Porte Tauri | Evidência (claro / escuro) |
| --- | --- | --- | --- |
| Principal | Orca passou por título/abas, Busca, leitor, tutor e compositor. | Anunciou título, Menu da Summa, matéria, Plano, Estudar e Buscar ações. Ao avançar por Tab de Buscar ações a Configurações, houve foco na tela, mas o anúncio faltou e os Tabs seguintes só ecoaram a tecla. Isso ocorreu nos dois temas. Em percurso reverso separado, o Orca anunciou controles do tutor e da calculadora. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-principal.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-principal.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-principal.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-principal.png); [foco sem anúncio](capturas-prova-leitores/linux/porte-claro-foco-configuracoes.png). |
| Lateral solta | Título, ações e compositor anunciados nos dois temas. | Título final “Chat lateral” (antes, “Tauri App frame”), ações e compositor anunciados no escuro. No claro, o percurso falou o título, “Chat lateral novo” e “Mais opções”, sem completar o restante depois de 18 Tabs. Em relação à fiel, “Mensagem no chat lateral” foi anunciada como `embedded`, não `entry`. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-lateral.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-lateral.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-lateral.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-lateral.png). |
| Modal Configurações | Título, Busca, seções, campos e ações anunciados. | Título e sequência de rótulos correspondem; ambos os temas passaram de Salvar novamente para Buscar sem sair do modal e Escape fechou. O Orca chamou Buscar, Nome da matéria e Pasta dos PDFs de `embedded`, em vez de `entry`. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-modal.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-modal.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-modal.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-modal.png). |
| Barra própria | “Menu da Summa” foi anunciado; não ouvi os três botões de janela no ciclo de Tab/Shift+Tab comparado. | “Menu da Summa” foi anunciado ao avançar. Shift+Tab no início do ciclo anunciou “Fechar” → “Maximizar ou restaurar” → “Minimizar”; Tab percorreu na ordem inversa. Os três nomes aparecem nos dois temas. Não acionei os botões de janela nesta prova. | [Transcrição](capturas-prova-leitores/linux/orca-fala.txt), seções `barra` e `principal`. |

O [eco de fala do Orca](capturas-prova-leitores/linux/orca-fala.txt)
preserva horário e sequência de `SPEECH OUTPUT`, contagens de envios
ao Speech Dispatcher e os erros AT-SPI pertinentes; omite os ecos de
tecla e o caminho temporário da semente. As capturas mostram o estado
da janela, não a fala. Usei o Orca de fato no display, com
`Orca+KP_Enter`, `B`/Shift+B, Tab/Shift+Tab e Escape conforme a superfície.

**Diagnóstico e próximo passo (dono: Devin, porte Linux).**
O controle GTK nativo falou e a fiel completou os percursos na mesma
sessão Plasma. Um WebKitGTK independente com botões `aria-haspopup`
também anunciou Busca, Configurações e o botão seguinte. No porte,
o problema aparece após o foco em Configurações no percurso de
teclado; o log do Orca mostra `getTextAtOffset` na inferência de rótulo
do script WebKitGtk e `atspi_error: Did not receive a reply`. Abrir
Configurações diretamente com o ponteiro, em novo lançamento, falou
o gatilho e permitiu percorrer o modal. Isso não isola se a origem é
WebKitGTK, Orca ou a interação com a casca; não apliquei um contorno
sem causa verificada. Repetir o percurso de teclado com Orca/WebKitGTK
atuais em GNOME e reduzir o caso usando o mesmo DOM/estado de foco,
sem desativar a acessibilidade. GNOME/Wayland, AT adicional e áudio
gravado não foram verificados.

Para reproduzir no Plasma/X11, instalar `orca at-spi2-core
speech-dispatcher speech-dispatcher-espeak-ng`, herdar o D-Bus e o
`DISPLAY` do desktop e exportar `XAUTHORITY` antes de isolar HOME.
Executar `gsettings set org.gnome.desktop.interface toolkit-accessibility true`,
iniciar `orca --debug-file=/caminho/orca.debug` nessa sessão, e de
`summa-nativo/tauri` executar:

```sh
node scripts/prova-barra-janela.mjs fiel claro /caminho/fiel/desk
node scripts/prova-barra-janela.mjs porte claro /usr/bin/summa-nativo-tauri
```

Fechar entre corridas e repetir com `escuro`. Confirmar “Curso
sintético B9” no título antes de capturar. Usar os gestos do roteiro
abaixo e filtrar `SPEECH OUTPUT` e `SPEECH DISPATCHER: Speaking` do
log, não apenas eventos da árvore AT-SPI.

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
   `scripts/isolamento-captura.mjs` para separar HOME e runtime;
   passa `--user-data-dir` ao Electron e isola o WebView2. Para
   WKWebView, use conta de teste limpa: nem todo estado do sistema
   segue HOME. Antes de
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
