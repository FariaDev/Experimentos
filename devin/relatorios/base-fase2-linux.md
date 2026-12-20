# Base da fase 2 — Linux

**Estado:** entregue para Linux/X11. Foram 10 pares de aberturas por app (fria e morna), 40 amostras de memória e 200 trocas de tela ao todo. Esta fatia não altera o app nem a lista de paridade; Windows e macOS ficam em outras sessões.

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

Dados: [amostras individuais](../benchmark-linux/amostras.jsonl) e [resumo gerado](../benchmark-linux/resumo.json). Todas as 40 partidas reportaram viewport de 1600 × 1020, DPR 1; todas as 20 frias reportaram zero páginas residentes nos artefatos antes do lançamento. As 20 mornas encontraram páginas residentes. As execuções de depuração (compilação concorrente ou geometria desigual) não entraram na amostra.

### Abertura — mediana / p90, em ms

| Condição e marco | Electron 1.5.3 | Tauri |
|---|---:|---:|
| Fria, Mesa interativa | 1.588,6 / 1.846,2 | 1.423,2 / 1.765,6 |
| Fria, primeira pintura | 1.622,3 / 1.879,1 | 1.842,2 / 2.138,6 |
| Morna, Mesa interativa | 1.116,0 / 1.220,4 | 1.114,2 / 1.667,5 |
| Morna, primeira pintura | 1.152,9 / 1.257,4 | 1.228,8 / 1.925,5 |

O porte chegou à marca interativa fria cerca de 10% mais cedo na mediana, mas chegou à marca de pintura fria cerca de 14% mais tarde. As medianas mornas até a marca interativa ficaram praticamente empatadas, com p90 maior no porte. As duas marcas medem etapas diferentes; a marca “primeira pintura” é a sonda de dois quadros do app, não uma medição física da saída de vídeo.

### Memória agregada — mediana / p90, em MiB

| Estado e métrica | Electron 1.5.3 | Tauri |
|---|---:|---:|
| Mesa ociosa, RSS | 818,8 / 822,5 | 681,7 / 699,4 |
| Mesa ociosa, PSS | 419,2 / 421,8 | 438,5 / 456,5 |
| Após visitar as telas, RSS | 1.064,2 / 1.065,4 | 960,8 / 972,1 |
| Após visitar as telas, PSS | 559,9 / 562,3 | 713,7 / 718,5 |

O porte somou menos RSS nos dois pontos, mas usou cerca de 5% mais PSS na Mesa e 27% mais PSS após o roteiro. A soma de RSS, sozinha, apontaria na direção oposta à da memória proporcional.

### Troca de tela — mediana / p90, em ms

| Transição | Electron 1.5.3 | Tauri |
|---|---:|---:|
| Mesa → Caderno | 46,0 / 55,9 | 127,5 / 155,0 |
| Caderno → Livros | 14,2 / 22,6 | 305,5 / 440,0 |
| Livros → Livre | 182,0 / 210,4 | 257,0 / 341,0 |
| Livre → Mesa | 86,9 / 102,8 | 177,5 / 226,0 |
| Mesa → Plano | 16,8 / 31,8 | 55,5 / 97,0 |
| Plano → Mesa | 14,2 / 25,1 | 31,5 / 45,0 |
| Mesa → Ajustes | 44,0 / 60,8 | 125,0 / 166,0 |
| Ajustes → Mesa | 21,2 / 30,0 | 81,0 / 96,0 |
| Mesa → GeoGebra | 14,3 / 16,4 | 48,5 / 106,0 |
| GeoGebra → Mesa | 153,7 / 156,7 | 554,5 / 818,0 |

O porte teve mediana maior nas dez transições amostradas. Os maiores desvios absolutos foram no retorno do GeoGebra (aprox. +401 ms) e na ida do Caderno para Livros (+291 ms). São diferenças observadas no roteiro; o benchmark não identifica a causa.

### O que fica aberto

- Não mede Wayland, GPU física, dados volumosos, PDFs, tutor real, animação completa ou a carga do applet GeoGebra. Mede o roteiro acima, não todas as permutações possíveis de abas. Não houve captura visual; a validação da tela foi feita no DOM.
- O frio é somente dos arquivos distribuídos, não de todo o SO: o pacote Electron inclui Chromium, enquanto as bibliotecas do WebKitGTK são do sistema e não foram expurgadas. Também não mede a montagem da AppImage ou um instalador Tauri.
- Resultados de uma VM e 10 amostras por grupo: baseline para repetir nas mesmas condições, não teto de desempenho nem validação de paridade.
