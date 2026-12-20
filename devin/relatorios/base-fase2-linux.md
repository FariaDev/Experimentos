# Base da fase 2 — Linux

**Estado:** parcial; roteiro publicado, medições comparativas em andamento. Esta fatia mede Linux; Windows e macOS ficam em outras sessões. Não altera o app nem a lista de paridade.

## Ambiente

- Uma VM x86_64: Intel Xeon (4 vCPUs), 15,6 GiB de RAM, sem swap; Ubuntu 22.04.5 LTS, kernel 6.8.0-1060-aws.
- Xvfb 21.1.4, tela virtual 1920 × 1080 × 24 a 96 DPI, KWin 5.24.7 e D-Bus de sessão. Janela solicitada de 1600 × 1020, tema claro, pt-BR.
- Referência: Summa 1.5.3, Electron 45.6.10, AppImage x86_64 oficial baixada somente para leitura do release `v1.5.3`. SHA-256: `a67a3f8e2a69ea26ab814449eff15c17c7716a452fc6180f5105790d8222ba71`. A extração evita medir montagem/descompactação da AppImage a cada abertura.
- Porte: base `fd7790e5a38ffacbb1bd07a22828a9bff5834b37` de `summa-nativo/fase-1`, build `npx tauri build --no-bundle` em perfil release, Tauri 2.13.0. SHA-256 do executável: `4b6dfaa030963545c9da9079cd51d885af8fa2616bb2bc357051d42a6c641caf`. WebKitGTK/WebKitWebDriver 2.50.4, GTK 3.24.33 e tauri-driver 2.2.0. Node 22.24.0, npm 10.9.9 e Cargo 1.100.0.

## Método

- **Abertura:** instante imediatamente anterior ao `exec` até as marcas `summa:interactive` (renderizador concluiu o boot de Mesa) e `summa:first-paint` (dois quadros depois), no relógio de época. O WebDriver e o CDP consultam marcas já registradas; o tempo de estabelecimento da sessão de automação não define a chegada. O roteiro exige a matéria sintética ativa, compositor visível, DPR 1 e a mesma geometria de viewport nas amostras.
- **Frio:** perfil isolado novo e `vmtouch` verificando zero páginas residentes dos arquivos do pacote extraído ou do binário Tauri. Não é boot frio da VM: bibliotecas do sistema e caches de disco fora dos artefatos não são descartados. **Morno:** reabre o mesmo perfil depois do fechamento normal, logo após o frio, sem expulsar páginas. A ordem dos pares alterna entre os apps. Entre as navegações há pelo menos 200 ms e o alvo deve estar habilitado antes de cronometrar.
- **Memória:** nas aberturas mornas, soma de RSS/PSS de `/proc/<pid>/smaps_rollup` da árvore do processo principal, incluindo subprocessos do renderizador, GPU/utilitários, rede e os crash handlers identificados pelo perfil; exclui Xvfb, KWin, D-Bus e drivers. Primeira amostra a 5 s da marca de pintura; segunda após visitar as superfícies e voltar à Mesa, novamente com 5 s de repouso. RSS soma páginas compartilhadas mais de uma vez; PSS rateia.
- **Troca:** mesmo JavaScript no renderer, via CDP (Electron) ou WebDriver (Tauri). O relógio começa antes de `click()` no controle da interface e termina no quadro após o primeiro em que o painel esperado está visível/pronto segundo a sonda DOM. Não inclui transporte do driver, movimento de mouse ou composição física do monitor. Em Ajustes e no seletor de matéria compacto, a abertura do menu antecede o clique cronometrado.
- **Dados:** perfil novo por par, `HOME`, XDG e runtime isolados com o helper de captura do repositório; matéria e nota sintéticas, sem PDFs de curso ou credenciais. OpenCode de teste nos dois lados, sem solicitações a modelos. O roteiro visita Mesa, Caderno, Livros, Livre, Plano, Ajustes e a superfície do GeoGebra (barra da aba visível, não a conclusão da carga do applet). Não usa capturas visuais para aferir desempenho.
- **Estatística:** mediana usual; p90 por posto mais próximo (`ceil(0,9 × N)`), sem interpolação.

## Como repetir

Na raiz do repositório, disponibilize Node 22+, `xvfb-run`, `dbus-run-session`, `kwin_x11`, `wmctrl`, `vmtouch`, `tauri-driver` e `WebKitWebDriver` no PATH. Use diretórios novos, fora do repositório, para artefatos e saída:

```sh
gh release download v1.5.3 -R FariaDev/summa -p 'Summa-1.5.3-x86_64.AppImage'
chmod +x Summa-1.5.3-x86_64.AppImage
./Summa-1.5.3-x86_64.AppImage --appimage-extract
# No repo:
(cd summa-nativo/tauri && npm ci && npx tauri build --no-bundle)
sync -d summa-nativo/tauri/src-tauri/target/release/summa-nativo-tauri
devin/benchmark-linux/rodar-xvfb.sh "$APPIMAGE_EXTRAIDA/AppRun" \
  summa-nativo/tauri/src-tauri/target/release/summa-nativo-tauri "$SAIDA" 10
node devin/benchmark-linux/resumir.mjs "$SAIDA/amostras.jsonl"
```

## Resultados e lacunas

Sem comparação publicada ainda. As primeiras execuções de depuração não integram a amostra: rodaram junto à compilação e foram usadas exclusivamente para conferir isolamento, automação e fechamento normal.
