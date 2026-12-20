# Windows — diálogo de abertura de PDF

**Estado: parcial.** Rebase em `bb477bab` de `origin/summa-nativo/fase-1`
(anteriormente `a695f02ab0aeca994316248433b5597f954b23c0`; durante a espera do CI
`origin/summa-nativo/fase-1` avançou para `bbb7fc0b`, 8 commits sem código Rust).
Dados somente sintéticos.

## Referência 1.5.3 e evidência anterior

- A tag `FariaDev/summa:v1.5.3` resolve para `4ff6c306`. Em
  `desk/pdf-host.cjs:16–24`, Electron abre o diálogo nativo vinculado à
  janela, filtra arquivos PDF, devolve `null` no cancelamento e
  `{name, path}` para o arquivo escolhido. O leitor consome a resposta em
  `desk/src/pdf/pdf.mjs:335`.
- [Rodada 2, item 1](https://github.com/FariaDev/Experimentos/blob/devin/fechados-cedo-windows/devin/relatorios/fechados-cedo-windows.md#1-di%C3%A1logo-nativo-de-abrir-pdf):
  a 1.5.3 mostrou o diálogo Win32 `#32770` e abriu `sintetico.pdf` em
  ambos os temas; o porte encerrou com `0xC0000005` antes de exibir o
  diálogo, também sem isolamento do perfil.
- [Rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md)
  observou a mesma exceção no seletor **de pasta**, um caminho distinto;
  esse fluxo não está no escopo desta correção.
- `PARIDADE.md:961–964` distingue o seletor real da costura
  `SUMMA_NATIVO_CASCA_ESCOLHA`. A costura não serve para reproduzir este crash.

## Rastreio no porte

`summa-nativo/tauri/casca-real/shim-boot.mjs:5667–5673` invoca
`casca_abrir_pdf` (`src-tauri/src/lib.rs:1092–1102`), que aguarda
`janela::casca_escolher` (`src-tauri/src/janela.rs:1246–1258`).
Sem a costura, o ramo PDF usa `blocking_pick_file`
(`src-tauri/src/janela.rs:1217`). A origem da exceção ainda não está
confirmada: o uso de um seletor bloqueante, por si só, não prova a causa.

## Verificação

`npm.cmd install` no Windows: 45 pacotes adicionados; 0 vulnerabilidades.

- Referência executada também nesta VM: checkout da tag `v1.5.3` com
  Electron 45.6.1, matéria sintética e perfil separado. Clicar em `Open`
  abriu o seletor nativo do processo; selecionar `sintetico.pdf` mudou
  o título da janela para `Summa — Curso Sintético Notas — p. 1`.
- Suíte Node na base, Windows: `tests 2251`, `pass 2235`, `fail 0`,
  `skipped 16`. `npm.cmd run check`: sintaxe OK em 731 arquivos;
  guarda de sementes OK. `npm.cmd run test:parity`: 3 verificadores OK.
- O `tauri-plugin-dialog` 2.9.0 recomenda a API bloqueante em contextos
  assíncronos e despacha o seletor de arquivo por `run_on_main_thread`
  para `rfd::AsyncFileDialog`; no Windows, o rfd 0.18 executa o seletor
  COM em outro thread. Isso é evidência contra atribuir a exceção ao
  uso de `async` + `blocking_pick_file` sem uma pilha nativa.

## Tentativa de reprodução no Windows

No Windows Server 2022 com WebView2 `159.0.4402.72`, o binário debug
da base, sem alterações no porte, abriu o seletor nativo com o filtro
PDF nos temas claro e escuro. Em ambos, escolher o PDF sintético
carregou a página 1 de 3. No escuro, cancelei primeiro e voltei a
abrir o seletor, sem que o processo encerrasse. O log registrou
`[casca] abrir_pdf via=dialogo-nativo`, seguido de
`[casca-dialogo] tipo=pdf via=nativo caminho=<cancelado>` no
cancelamento e de `desk.readPDF` na seleção. No claro, fechar pela
janela depois da leitura terminou com `app exit: 0 null 0x0`.
Não houve evento de falha do binário (IDs 1000/1001 no log Application)
nem dump WER nesta tentativa.

A rodada 2 usou WebView2 `131.0.2903.86`; o `Cargo.lock` é o mesmo
entre a base daquela rodada e a desta. A diferença de runtime não
estabelece a causa: não foi possível repetir o teste com a versão
antiga nem obter a pilha nativa daquela falha. O teste local passa
pelo mesmo caminho bloqueante descrito acima. Sem reproduzir a
exceção, não foi feita uma troca especulativa do seletor nem foi
demonstrado um teste de regressão vermelho/verde. O próximo passo é
repetir a prova no ambiente da rodada 2 com um dump capturado no
momento da exceção. A rodada adicional abaixo reproduziu a exceção
sem precisar da versão antiga do runtime.

## Reprodução adicional: release instalado por NSIS

A rodada 2 acionava **Abrir** no leitor vazio de uma matéria em build
debug, nos dois temas, com perfil sintético e também sem isolamento.
O crash precedia a escolha de arquivo; não há relato de caminho longo,
Unicode, de rede, nem de cancelamento. A rodada 1 relata passos de
seletor **de pasta** e de primeira abertura, não de seletor de PDF.

Nesta VM, `npm.cmd run tauri -- build --bundles nsis` gerou
`Summa_0.1.0_x64-setup.exe (10.85 MiB)`; instalação silenciosa
terminou com código 0. No **release instalado**, com matéria
sintética já cadastrada, clicar em **Open** no leitor de PDF vazio
reproduziu **2/2** com WebView2 Evergreen local `159.0.4402.72`,
sem a janela do seletor e sem escolher arquivo:

```text
[casca] abrir_pdf via=dialogo-nativo
app exit: 3221225477 null 0xc0000005
```

WER LocalDumps foi configurado com `DumpType=2`; o WER desta VM tem
`Disabled=1` e o serviço está desabilitado. Não apareceram eventos
Application 1000/1001 do binário. ProcDump conectado ao segundo
processo capturou um dump completo de 185454589 bytes:
`Unhandled: C0000005.ACCESS_VIOLATION`. O registro da exceção marca
tentativa de executar endereço nulo (`ExceptionInformation = 8, 0`).
O dump não foi publicado.

No debug, **Livros → Add book** abriu o seletor Win32; cancelar
retornou ao catálogo e selecionar o PDF chegou à confirmação de seções.
O runtime Fixed Version 131 não foi localizado: a página oficial
oferecia 155–159. O instalador Evergreen 131 encontrado não é um
pacote Fixed Version; não substituí o runtime do sistema.

As duas falhas da suíte Rust também impediram a validação serial
(`--test-threads=1`): o teste OpenCode repetiu o mesmo erro de CIM
(`test result: FAILED. 0 passed; 1 failed`) e o GeoGebra não
terminou dentro de 45 s. Não foi demostrado que sejam falhas de carga.

## Pilha simbolizada e contraprova

Com os PDBs da Microsoft e o PDB do próprio release, o dump mostra
`rfd::…::pick_file_async` → `rfd::…::init_com<…pick_file::run>` →
`comdlg32!CFileOpenSave::Show` → inicialização da barra de navegação
(`explorerframe!CBreadcrumbBar::RefreshImagelist`) → restauração do
cache de ícones (`shell32!IconCacheRestore`) →
`windows_storage!kfapi::CFolderCache::GetPath` → destrutor de
`ATL::CComPtrBase<IAggregateFolderGroupProvider>`. O slot de
`Release` da vtable lido no dump é zero, assim como o RIP na
exceção. Isso localiza a falha imediata no Windows Storage antes de
qualquer seleção, mas não explica por que o slot está zerado.

A entrada do porte é `src-tauri/src/lib.rs:1092` →
`src-tauri/src/janela.rs:1246` → `janela.rs:1217`. A hipótese de
execução do diálogo bloqueante na thread principal não bate com o
dump: `blocking_pick_file` do plugin 2.9.0 chama o mesmo
`pick_file` não bloqueante e só espera a resposta pelo canal.
No Windows, `rfd` 0.18 executa o seletor na thread criada por
`async_thread`; é essa pilha que aparece no dump. Remover a espera
bloqueante do comando, por si só, não troca a thread nem o backend
onde ocorreu a exceção. Não foi demonstrado que a espera contribua
indiretamente para a falha.

No mesmo release instalado, sem mudança de código:

| Entrada | Debug | Release NSIS |
| --- | --- | --- |
| Mesa, leitor vazio, **Open** | Cancelou e abriu o PDF sintético | Duas falhas iniciais; em nova execução cancelou e abriu o mesmo tipo de PDF na página 1 |
| Livros, **Add book** | Cancelou e chegou à confirmação de seções | Uma falha antes de mostrar o seletor, com `0xc0000005`; seleção e cancelamento não verificados |
| Livre, abertura de PDF | Não verificado | Tentativa de mudar de aba não chegou ao seletor |
| Chat, anexo / referências | Não verificado | Anexo acionado, mas sem confirmação de abertura do seletor |

Mesa e Livros chamam `casca_abrir_pdf`. Livre e a rota de fallback
do anexo chamam `casca_escolher` com `tipo: 'pdf'`
(`casca-real/shim-boot.mjs:2842` e `:559`); o seletor HTML de
referências do tutor é distinto. Ajustes não oferece um seletor de PDF
via `casca_escolher`. Uma nova consulta ao Event Viewer retornou
`Eventos Application Summa: 0`.

Inventário das esperas nativas encontradas no Rust:

- `janela.rs:1217–1232`: PDF, Xournal++, pasta, criação de pasta,
  executável, Markdown e pacote de matéria esperam dentro do comando
  async `casca_escolher`.
- `janela.rs:1416,1457`: exportação de chat espera em
  `blocking_save_file` dentro do comando async.
- `lib.rs:276,2360`: aviso de erro de migração usa
  `blocking_show` durante o `setup`, antes de sair do processo.
  Não é o caminho de PDF.
- `janela.rs:1322–1359`: confirmação usa `AsyncMessageDialog` em
  Windows/macOS; usa `MessageDialog` síncrono no `spawn_blocking`
  em Linux porque o resultado de cancelamento do backend GTK difere.

**Veredito: parcial.** Há reprodução e dump simbolizado, mas não há
uma causa corrigível no porte demonstrada, teste vermelho/verde ou
correção validada. O experimento abaixo compara a STA da janela
com a STA da thread do `rfd` em processos novos.

## A/B: thread da janela contra a thread de diálogo

O `tauri-plugin-dialog` 2.9.0 (`src/lib.rs:85,693` e
`src/desktop.rs:142`) posta a preparação na thread principal,
aguarda o future em outra thread, e o `rfd` 0.18 inicia uma nova
`std::thread` para o seletor, não um worker Tokio
(`src/backend/win_cid/file_dialog.rs:14–28,62–64`). Antes de
`Show`, nessa thread, chama
`CoInitializeEx(COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE)`;
se a inicialização falhar (inclusive se COM já estiver em MTA),
retorna antes de criar ou exibir o diálogo
(`src/backend/win_cid/utils.rs:16–33`). O dump da base chega a
`CFileOpenSave::Show`, depois dessa guarda. Portanto a hipótese
de MTA pré-configurada impedindo a inicialização STA não explica
essa ocorrência.

Na 1.5.3, `desk/main.cjs:2,231` registra a ponte no processo
principal, e `desk/pdf-host.cjs:16–22` chama
`dialog.showOpenDialog(win(), …)` com filtro PDF. O despacho sai
do processo principal, mas **o seletor do Electron não roda na
thread principal**: a versão em `desk/package-lock.json:3805–3806`
é 45.6.1; no código dessa versão,
[`file_dialog_win.cc:157–180,217–229`](https://github.com/electron/electron/blob/v45.6.1/shell/browser/ui/file_dialog_win.cc#L157)
chama `Show(parent_window)` em uma
[`CreateCOMSTATaskRunner` dedicada](https://github.com/electron/electron/blob/v45.6.1/shell/browser/ui/win/dialog_thread.cc#L11-L20)
e [devolve o resultado à UI](https://github.com/electron/electron/blob/v45.6.1/shell/browser/ui/win/dialog_thread.h#L19-L46).

No Windows Server 2022 (20348.5622) e WebView2 `159.0.4402.72`,
comparei dois releases NSIS instalados. A variante experimental
substituiu apenas o seletor PDF no Windows em `janela.rs:1255`:
`run_on_main_thread` executou `rfd::FileDialog::pick_file()`
síncrono com o mesmo filtro, título opcional e sem janela pai,
como na base. Não usei `blocking_pick_file` dentro do callback,
pois ele voltaria a postar na thread que estaria esperando pela
resposta. A troca testa a thread, não o efeito de adicionar pai.

Com PowerShell/UI Automation, 20 processos novos por braço,
cada um com seu perfil e PDF sintéticos, acionaram **Open** no
leitor vazio. Em **20/20** de cada braço o log confirmou
`[casca] abrir_pdf via=dialogo-nativo`. A automação tentou
cancelar quando encontrou o botão, sem escolher arquivo; não
afirmo cancelamento bem-sucedido nas tentativas sem resposta.
Para a variante a busca de **Cancel** foi restringida à classe
Win32 `#32770`, depois de a base ter sido executada; essa etapa
vem após o acionamento de **Open** em ambos os braços.

| Resultado | Base | Thread da janela |
| --- | ---: | ---: |
| `exit-0xc0000005` | 14 | 5 |
| `exit-0xc000041d` | 3 | 12 |
| `cancel-no-result` (processo ainda vivo ao fim da observação) | 3 | 3 |
| Total de encerramentos espontâneos | **17/20** | **17/20** |

Os logs de tentativa ficaram locais, em
`%USERPROFILE%\summa-dialogo-ab-{base,main-sta}.log` e nos
`*.out`/`*.err` numerados. O build da variante informou
`Finished 1 bundle at:` e `Summa_0.1.0_x64-setup.exe (10.87 MiB)`;
o instalador retornou `install exit: 0`.

**Resultado:** mudar para a thread da janela não eliminou o
`0xc0000005` e não reduziu o total de encerramentos. Não há
dump dos `0xc000041d` nem da variante para afirmar que todos
tenham a mesma causa interna. Retirei a variante; a condição
para implementar a correção, o teste vermelho/verde, a captura
e a nova rodada de suítes não foi atendida. A causa imediata
segue localizada no dump da base, não em uma linha comprovadamente
defeituosa do porte. Para separar efeito de parentagem de efeito
do ambiente, o próximo passo útil é comparar com e sem HWND pai
na mesma STA dedicada e capturar um dump para cada código de saída.

## Parâmetros do seletor antes do A/B com HWND pai

| Parâmetro | Porte | Summa 1.5.3 |
| --- | --- | --- |
| Diretório | Mesa e Livros não passam diretório nem chamam `canonicalize`: `src-tauri/src/lib.rs:1092–1104`, `src-tauri/src/janela.rs:1204–1217`. O builder 2.9.0 inicia com `starting_directory: None` (`src/lib.rs:426–437`, repasse em `src/desktop.rs:85–103`). O Shell escolhe sua pasta; o diretório inicial efetivo não foi observado nos crashes. | `desk/pdf-host.cjs:18`, `desk/livros-host.cjs:113` e `desk/free-host.cjs:41` não fornecem `defaultPath`; o Electron 45.6.1 escolhe Downloads se existir ou Home, e usa `SetDefaultFolder` se o caminho for absoluto (`shell/common/electron_paths.cc:119–130`; `shell/browser/ui/file_dialog_win.cc:79–88,100–110,150–152`). |
| Filtro e quantidade | Um arquivo, filtro `PDF (*.pdf)` (`janela.rs:1217`). | Um arquivo e o mesmo filtro nos três handlers acima. Electron também ajusta tipo e extensão padrão (`file_dialog_win.cc:118–147`). |
| Título e nome | Sem título e sem nome inicial em Mesa/Livros; o comando preserva título não vazio vindo de Livre (`janela.rs:1212–1216`; `casca-real/shim-boot.mjs:2841–2842`). | Título omitido em Mesa/Livros, traduzido em Livre. O backend passa nome vazio quando o caminho padrão é um diretório (`file_dialog_win.cc:100–113`). |
| Janela pai | Nenhum HWND explícito (`janela.rs:1211–1217`). | Os três handlers passam `win()`; Electron passa o HWND a `Show` (`file_dialog_win.cc:91–98,179–181,227–229`). |

O caso sem `set_directory` é a própria base. As outras duas formas
de argumento testam um diretório local sintético existente, com e
sem o prefixo verbatim vindo de `canonicalize`. Para unidade local,
o `rfd` 0.18 já remove o prefixo `\\?\` antes de
`SHCreateItemFromParsingName` (`src/backend/win_cid/file_dialog/dialog_ffi.rs:237–262`);
assim o texto entregue ao Shell é igual nos dois braços com caminho.
Isso não testa UNC verbatim, que não aparece nos parâmetros da base.

### Resultados: HWND, diretório e executável isolado

Mesmo Windows e WebView2 do A/B anterior. A automação UIA abriu
o leitor vazio em 20 processos novos por braço, cada um com dados
sintéticos. A base era o NSIS original; os outros três modos
vieram de um único build experimental NSIS (10,87 MiB, instalação
com código 0), alterando só o parâmetro listado. No modo com pai,
`set_parent` recebeu a janela principal com HWND válido, mantendo
o seletor na thread STA do `rfd`; o repasse até `Show` está em
`tauri-plugin-dialog/src/desktop.rs:100–102` e
`rfd/src/backend/win_cid/file_dialog/dialog_ffi.rs:129–132,165–175`.
Os logs confirmaram 20/20 chamadas do seletor em cada braço do
porte e 20/20 chamadas da configuração experimental quando ativa.

| Braço | `0xc0000005` | `0xc000041d` | `0xc0000374` | Total de encerramentos espontâneos | Demais resultados |
| --- | ---: | ---: | ---: | ---: | --- |
| Base: sem diretório nem pai | 7 | 9 | 0 | 16/20 | 4 sem confirmação de cancelamento |
| HWND pai, sem diretório | 7 | 7 | 1 | 15/20 | 5 sem confirmação do seletor via UIA |
| Diretório sintético local verbatim, sem pai | 15 | 0 | 0 | 15/20 | 5 sem confirmação de cancelamento |
| Mesmo tipo de diretório sem prefixo, sem pai | 12 | 0 | 1 | 13/20 | 7 sem confirmação de cancelamento |
| Binário Rust isolado | 0 | 0 | 0 | 0/20 | 20 cancelamentos confirmados |

O binário isolado usa o mesmo `rfd = 0.18.0` e a mesma feature
Windows `common-controls-v6`. Executou `rfd::FileDialog::new()
.add_filter("PDF", &["pdf"]).pick_file()` numa nova
`std::thread`, como faz internamente a variante async do
`rfd`. Sem Tauri ou WebView2, a UIA encontrou o diálogo Win32 e
o fechamento por `WM_CLOSE` resultou em `result: None` e saída
0 em 20/20. Isso contraria a hipótese de que os argumentos
explícitos do seletor bastem para reproduzir a queda. Não distingue
estado do processo, ambiente/sessão do Shell ou diferenças de
agendamento entre o porte e o binário isolado. A primeira rodada
do binário isolado também não caiu (0/20), mas o cancelamento por
UIA não retornou resultado; a tabela usa a rodada conclusiva.

### Dumps das duas saídas

Rodada separada da base com ProcDump (`-ma -e -t`): cinco
saídas `0xc000041d`, uma `0xc0000005` e quatro execuções sem
confirmação de cancelamento em dez tentativas. Dumps completos
e logs permaneceram locais (`%USERPROFILE%\summa-dialogo-ab-round3-*`).

- Tentativa 1: ProcDump registrou `Exception: C0000005.ACCESS_VIOLATION`
  seguida de `Unhandled: C000041D`. O dump mostra
  `ExceptionCode: c000041d` e
  `windows_storage!kfapi::CFolderCache::GetPath+0x1f4` abaixo de
  `guard_dispatch_icall_nop`, durante criação da vista de pasta,
  com `comdlg32!CFileOpenSave::Show+0xa41` na pilha.
- Tentativa 4: `ExceptionCode: c0000005 (Access violation)`;
  `Attempt to read from address 000000000000001a` em
  `windows_storage!kfapi::CFolderCache::GetPath+0x1a1`, na
  inicialização da barra de navegação do seletor. É uma leitura
  inválida, distinta da execução de endereço nulo do primeiro dump,
  mas passa pelo mesmo cache de pastas conhecidas.

**Veredito: parcial.** Nenhuma variante do porte zerou as quedas,
então retirei o código experimental. O zero do binário isolado
não é uma correção validada para o porte. O ponto de entrada segue
`src-tauri/src/janela.rs:1217`; os dumps localizam a falha imediata
no cache do Shell, sem identificar uma linha do porte que provoque
a corrupção. A saída `0xc0000374` não teve dump nesta rodada.
Não houve teste vermelho/verde, nova suíte ou captura pós-correção.
O próximo teste útil é usar a mesma sonda de `rfd` com uma aplicação
Tauri mínima, antes e depois de criar a WebView2, na mesma sessão
Windows, sem alterar simultaneamente os argumentos.

## Bisseção do arranque e correção da dupla liberação

O teste usa o release instalado pelo NSIS no mesmo Windows e
perfis sintéticos novos por execução. A leitura do código não
encontrou mutação concorrente de `HOME`, `USERPROFILE`, `APPDATA`
ou `LOCALAPPDATA` no processo do porte: `isolamento-captura.mjs:253,287–289`
monta o ambiente do filho antes de lançá-lo. O `set_var` de
`isolamento_webview.rs:116` é Linux-only, antes do build do app.
As outras mutações do porte encontradas são de teste. No Tauri
2.13.0, `app.rs:2576–2584` só define
`WEBVIEW2_BROWSER_EXECUTABLE_FOLDER` para o runtime fixo; o
instalador testado usa `downloadBootstrapper` (`tauri.conf.json:42–44`).

O `CoInitializeEx` de `abrir_so.rs:175–185` pertence à abertura
ou revelação explícita no Explorer, não ao seletor de PDF; os
backends Wry 0.58.2 (`webview2/mod.rs:127`), Tao 0.38.0
(`window.rs:1464–1486`) e rfd usam STA nos respectivos caminhos.
`dirs-sys` 0.5.0 (`src/lib.rs:150–169`) usa
`SHGetKnownFolderPath` por trás do resolvedor desktop do Tauri,
por exemplo nos defaults da primeira execução (`config.rs:1218–1220`);
essa chamada vem do assistente, que não é aberto no perfil semeado.
Isso não exclui chamadas internas do Shell ou WebView2.

| Grupo omitido/sonda | Quedas | Detalhe |
| --- | ---: | --- |
| Limpeza de órfãos OpenCode | 3/4 | 3 × `0xc000041d` |
| Ambitus | 2/4 | 1 × `0xc0000005`, 1 × `0xc000041d` |
| Monitores e ciclo de estudo | 3/4 | 2 × `0xc0000005`, 1 × `0xc000041d` |
| Identificador do perfil WebView2 | 4/4 | 3 × `0xc0000005`, 1 × `0xc000041d` |
| Plugin e setup de notificações | 0/4 | Diálogo encontrado; cancelamento não confirmado |
| Todos os grupos acima | 0/4 | Diálogo encontrado; cancelamento não confirmado |
| rfd antes de construir Tauri/WebView2 | 0/4 | 4 cancelamentos confirmados |
| Tauri mínimo com WebView2, sem o setup do porte | 0/4 | 4 cancelamentos confirmados |

A sonda pós-WebView2 roda no callback de setup, após o Tauri
criar a janela da configuração (`tauri-2.13.0/src/app.rs:2890–2901`).
Não foram desligados grupos inexistentes no cenário: atualização
de boot requer `SUMMA_NATIVO_ATUALIZADOR=1` (`lib.rs:519`,
`shim-boot.mjs:5636`); a migração retorna com `SUMMA_NATIVO_CASCA_DIR`
(`lib.rs:229–232`); o tutor era fake; `ggb::diretorio_do_pack`
só resolve o caminho no boot (`ggb.rs:42–47`), sem iniciar o
cache de material. Os listeners de monitores/ciclo de estudo
foram testados como um grupo; não há uma variante sem todos
os listeners do renderer.

No A/B de 20 execuções, a base caiu **16/20** (10 ×
`0xc0000005`, 6 × `0xc000041d`); sem o plugin e o setup de
notificações, **0/20**. Nos demais processos desse A/B, o
diálogo foi encontrado, mas a automação com o botão Cancel não
confirmou o retorno. Esse braço é só diagnóstico: desligar
notificações não é a correção.

No release NSIS corrigido foram **0/20 quedas, 20/20
cancelamentos confirmados** (`bis-fixed 20 cancel-ok` encerrou a
matriz). O log confirmou a gravação do atalho em 20/20 na
base e em 20/20 no corrigido. No corrigido a automação enviou
`WM_CLOSE` ao mesmo seletor nativo em vez de acionar o botão
Cancel por UI Automation, e aguardou `<cancelado>` no log.
Essa alteração só ocorre após o seletor abrir, não no caminho
em que as quedas da base foram observadas.

Na verificação visual do release corrigido, a Mesa abriu o
seletor nativo com filtro PDF, aceitou `sintetico.pdf` e
renderizou a página 1/3. Capturas locais:
`C:/Users/Administrator/screenshots/summa-pdf-fix-picker.png`
e `C:/Users/Administrator/screenshots/summa-pdf-fix-opened.png`.

### Causa e paridade

No release instalado, `lib.rs:2377` chama
`notificacao::instalar_foco` → `garantir_atalho_iniciar` →
`garantir_um_atalho` → `gravar_atalho`
(`notificacao.rs:220–265,338–379,454–456`). A semente não
contém o atalho do usuário e o log confirma `atalho Iniciar garantido`
no boot da base. O executável em `target/debug` ou `target/release`
pula a gravação (`notificacao.rs:204–208,235–238`).

Na base, `gravar_atalho` alocava o buffer com `CoTaskMemAlloc`,
entregava o buffer a um `PROPVARIANT` do tipo `VT_LPWSTR`
e chamava `CoTaskMemFree` manualmente em `notificacao.rs:374`.
O `Drop` do `PROPVARIANT` em windows-rs 0.62.2
(`src/extensions/Win32/System/StructuredStorage.rs:32–36`)
chama `PropVariantClear`, que libera o mesmo buffer. A dupla
liberação acontece no arranque; os dumps anteriores mostram
onde o heap corrompido se manifesta, não a pilha da liberação.
A correção remove a liberação manual e mantém a atualização,
o AUMID e o plugin de notificações.

Na Summa 1.5.3 (`desk/main.cjs:172`,
`desk/windows-shortcut.cjs:63–76`), o boot também garante
o atalho e só grava se necessário, mas delega ao Electron
(`shell.writeShortcutLink`), sem administrar o buffer no JS.
O comportamento de abrir PDFs continua o de
`desk/pdf-host.cjs:16–22` nessa tag.

### Testes

O teste de propriedade do buffer em
`tests/instalador-windows-aumid.test.mjs` foi executado antes
da correção:

```text
ℹ pass 0
ℹ fail 1
AssertionError [ERR_ASSERTION]: PROPVARIANT do windows-rs já libera o buffer VT_LPWSTR no Drop
```

No Windows, `npm.cmd test` após a correção:

```text
ℹ tests 2252
ℹ pass 2236
ℹ fail 0
ℹ skipped 16
```

`cargo test --locked --lib notificacao::`:

```text
test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 544 filtered out; finished in 0.01s
```

A mudança de produção está em uma função compilada somente para
Windows. Linux/macOS não foram executados.

**Veredito desta etapa: corrigido e validado no release NSIS
do Windows.** A suíte Rust completa não foi repetida após o
ajuste; abaixo constam os resultados anteriores da base.

## Suíte Rust na base

`cargo test --locked` no Windows compilou e iniciou os 552 testes,
mas não terminou. Saída relevante:

```text
test opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho ... FAILED
test ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so has been running for over 60 seconds
error: test failed, to rerun pass `--lib`
```

Interrompi a suíte quando o teste do cache GeoGebra ainda não havia
terminado. O teste de OpenCode, repetido isoladamente, falhou em
`src-tauri/src/opencode_orfaos_integracao_testes.rs:154` com
`a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
Ambos são resultados da base sem correção e estão fora do escopo desta
tarefa. `npm.cmd run test:proof` informou `bend não encontrado; provas ignoradas`;
as provas Bend não foram verificadas. Não houve alteração de código
compartilhado nem execução em macOS ou Linux.

## Rodada 4 — rebase e suítes completas (Windows local + CI nos 3 SOs)

### Rebase e revisão do diff

- Rebase limpo (10/10 commits, sem conflitos) sobre `origin/summa-nativo/fase-1`
  em `bb477bab`, publicado como `5ff86a7e` em `devin/fix-dialogo-pdf`.
- Diff de código restrito a 2 arquivos em `summa-nativo/tauri/`:
  - `src-tauri/src/notificacao.rs`: remove `CoTaskMemFree(Some(copia))` na
    função `#[cfg(target_os = "windows")] fn gravar_atalho` (confirmado por
    busca no crate que não há outros usos de `PROPVARIANT`).
  - `tests/instalador-windows-aumid.test.mjs`: teste de regressão da posse do
    buffer do `PROPVARIANT`.

### Suíte Node completa no Windows (local, pós-rebase `5ff86a7e`)

- `npm.cmd ci`: 45 pacotes, 0 vulnerabilidades.
- `npm.cmd run verify:fidelidade`: OK — 673 arquivos conferem com `desk/src` v1.5.3.
- `npm.cmd run check`: OK — sintaxe em 731 arquivos e `guarda-sementes` OK.
- `npm.cmd run test:parity`: OK — 3 verificadores (`cores`, `find`, `worklog`).
- `npm.cmd test`: **2253 testes, 2237 pass, 0 fail, 16 skipped** (`78,1 s`).
- `npm.cmd run test:tear`: não executado localmente (`bun` ausente na VM Windows).
- `npm.cmd run test:proof`: `bend não encontrado; provas ignoradas` localmente.

### Suíte Rust no Windows (local, pós-rebase `5ff86a7e`, `rustc 1.100.1` + MSVC 2022)

Executada com `HOME`/`APPDATA`/`LOCALAPPDATA`/`USERPROFILE` isolados em pasta
temporária (após `npm.cmd run build` gerar `dist/`):

- `cargo test --locked` (debug, suíte completa de 552 testes): **550/552
  passaram** (incluindo todos os testes de `notificacao::`). Repetiram-se os
  mesmos 2 problemas pré-existentes da base nesta VM Windows Server 2022
  (Build 20348), sem relação com `notificacao.rs`:
  1. `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`
     — falha mesmo isolado (`src/opencode_orfaos_integracao_testes.rs:154`:
     `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`).
  2. `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so`
     — trava acima de 60 s mesmo isolado ao abrir `con.b64` (dispositivo de
     console `CON` no Win32 do Windows Server 2022).
- `cargo test --locked --release --features tauri/custom-protocol` pulando esses
  2 testes da base: **550 passed, 0 failed, 2 ignored, 2 filtered out** (`7,79 s`).

### CI nos 3 SOs (`summa-nativo-tauri-builds`, run `50653066443` em `5ff86a7e`)

- **6/9 jobs concluídos com sucesso:**
  - `confirmar SHA já verificado em t3/*` (`success`)
  - `dois monitores Linux (Xvfb + RandR)` (`success`)
  - `notificacao Linux (dbus-monitor)` (`success`)
  - `checagem rápida (windows)` — `npm run check` + `npm test` (`success`)
  - `checagem rápida (linux)` — `npm run check` + `npm test` (`success`)
  - `checagem rápida (macos)` — `npm run check` + `npm test` (`success`)
- **3/9 jobs ainda na fila do GitHub Actions ao fechar a sessão** (fila cheia
  pelos runs paralelos da rodada 4): `testes (macos)`, `testes (windows)` e
  `testes (linux)` — responsáveis por `cargo test --locked --release --features tauri/custom-protocol`
  completo (552/552), `test:tear`, `test:proof`, `migracao-pasta-e2e` e
  `pdf-escala` nos 3 sistemas.

### O que falta para marcar `pronta`

1. Aguardar a conclusão verde de `testes (macos)`, `testes (windows)` e
   `testes (linux)` no run [`50653066443`](https://github.com/FariaDev/Experimentos/actions/runs/50653066443)
   (validando os 552/552 testes Rust, `test:tear` e `test:proof` nos 3 SOs,
   inclusive os 2 testes da base bloqueados apenas na VM Windows Server 2022).
2. Antes de mesclar, rebase final sobre o topo atual de `origin/summa-nativo/fase-1`
   (avançou para `bbb7fc0b` durante a fila do CI, com 8 commits sem código Rust).
