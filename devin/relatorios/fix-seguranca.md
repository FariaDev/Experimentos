# Rodada 4 — Inventário de segurança do porte Tauri

**Estado: parcial.** Inventário e regressão HTTP/OAuth verificados no Linux; faltam a conclusão do CI do código final e a prova de abertura no navegador em macOS e Windows.

Base do rebase: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). Porte após rebase: `24984e7b95f56bc20b578786c700329a046544c0`; código inventariado: `e3dd82d6007abb15144971a8a460651c22679cde`. Referência: `FariaDev/summa` tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`. `src-tauri/`, `casca-real/` e os HTMLs referem-se a `summa-nativo/tauri/` em Experimentos. Nenhum item de paridade foi fechado.

## Deltas e aperto proposto na rodada 3

Contexto histórico: as linhas desta seção são as da base anterior `a695f02ab0aeca994316248433b5597f954b23c0`. Para as linhas atuais, consulte o inventário abaixo.

| Superfície do porte (arquivo:linha) | Limite da fiel (arquivo:linha) | Aperto mínimo que preserva a função |
|---|---|---|
| `casca_abrir_log`: lê o log atual e o rotacionado, grava e abre o legível, a partir de raiz enviada por IPC (`src-tauri/src/desklog.rs:565–582`). A escrita normal do log já usa a raiz do host (`src-tauri/src/desklog.rs:345–358`). | `desk/update-host.cjs:423–429`: `open-log` sem argumento de caminho; fonte e destino são do host. | Derivar a pasta no Rust, manter formato e abertura no editor padrão. |
| `casca_abrir_caminho` e `casca_xournal_versao`: alvo do renderer; Linux executa o caminho na abertura, Windows/macOS delegam ao SO; consulta executa `--version` fora do macOS e lê plist no macOS (`src-tauri/src/desklog.rs:589–605`, `src-tauri/src/sobre.rs:257–276`). `casca_config_gravar` permite trocar executáveis sem a guarda do host, inclusive o caminho usado para detectar OpenCode (`src-tauri/src/config.rs:933–951`, `src-tauri/src/opencode_processo.rs:57–65,275–278`). | `desk/src/boot-ipc-host.mts:125–132,161–175`, `desk/components.cjs:68–89,163–167` e `desk/executable-host.cjs:31–65`: alvo resolvido pelo host; por campo, só vazio, salvo ou entregue pelo host. | Guardar escolha/detecção no host e tirar o caminho das operações de execução. Preservar a autodetecção Linux, o alvo salvo e o fallback macOS. |
| `ler_xopp` lê arquivo regular, sem extensão ou autorização; `casca_xopp_mtime` e `casca_xopp_canonico` consultam caminhos fora da guarda do shim; `casca_caderno_exportar` recebe executável, XML e anexos, com cópia em Rust sem revalidação de origem/destino (`src-tauri/src/estudo.rs:1206–1223,1249–1256,1294–1318`, `src-tauri/src/janela.rs:202–232`). | `desk/src/boot-ipc-host.mts:115–122`, `desk/course-state-host.cjs:217–234`, `desk/src/extensions/summa-mcp/notebook-tool.mjs:32–41,110–189`, `desk/passivity-host.cjs:18–23`: concessões da escolha e dos cadernos restaurados, autorização no executor e na consulta de mtime. | Vincular leitura/exportação ao caderno concedido no host, resolver executável no host e validar fundos/destino temporário. |
| `ler_pdf`, `casca_rotulos_get/save`, `casca_listar_pdfs`, `casca_curso_pdfs_listar`, `casca_caminho_real` e `casca_stat_simples` (`src-tauri/src/lib.rs:1191–1212,1381–1399`, `src-tauri/src/config.rs:1057–1077`, `src-tauri/src/estudo.rs:303–305,1173–1201`). `casca_chat_pdf_validar/conceder/autorizar/concedidos` recebem formatos/raiz do shim; não há conversão de um `File` real no limite dessa concessão (`src-tauri/src/chatpdf.rs:364–387`). | `desk/pdf-host.cjs:16–49,64–89`, `desk/src/boot-host.mts:247`, `desk/preload.cjs:352–359`, `desk/chat-pdf-host.cjs:102–110`: biblioteca, escolha e concessões no host; caminho de anexo obtido de `File` no preload. | Registrar concessões no host e substituir checagens genéricas por operações de finalidade específica; manter biblioteca, escolha nativa, anexos e drop. |
| `casca_midia_imagem_ler/abrir`, `casca_midia_historico_ler/gravar`, `casca_pending_ler`, `casca_tray_gravar`, `casca_fila_gravar`, `casca_retomada_ler/gravar/limpar` aceitam raiz do renderer; há validações de nome, formato e limites (`src-tauri/src/midia.rs:381–407`, `src-tauri/src/midia_registro.rs:122`, `src-tauri/src/pending.rs:609–658`, `src-tauri/src/retomada.rs:240–267`). `casca_tutor_perfil` aceita curso/cofre para consultar dois nomes de perfil (`src-tauri/src/tutor.rs:627–645,704–705`). | `desk/src/boot-host.mts:226`, `desk/prompt-images.cjs:24–38`, `desk/history-media-host.cjs:281`, `desk/study-records-host.cjs:46–77` e `desk/tutor-engine-host.cjs:221–223`: raízes e sessão do host. | Derivar raiz e escopo no host; manter os formatos, limites e a leitura/abertura prevista. |
| `casca_primeira_preparar` confia na guarda do shim para a criação de diretório (`src-tauri/src/config.rs:1164–1182`, `casca-real/config-metodos.mjs:677–687`). `casca_free_material_gravar/apagar` e `casca_curso_material_gravar/apagar` aceitam raízes para escrita/rollback (`src-tauri/src/livre.rs:122–169,258–299`). | `desk/first-run.cjs:123–150` só cria diretório escolhido/sugerido; `desk/free-host.cjs:53–100,113–129` deriva workspace e curso no host e usa escolha nativa na promoção. | Concessões no host para a primeira abertura; vincular material e rollback ao escopo corrente, sem alterar formatos. |
| `casca_abrir_pasta`, `casca_curso_pasta_abrir`, `casca_copia_listar/conferir/podar`, `casca_copia_status_ler/gravar`, `casca_copia_config_ler/gravar`, `casca_pacote_exportar/preparar/importar` aceitam caminhos/raízes (`src-tauri/src/janela.rs:1486–1498`, `src-tauri/src/estudo.rs:793–820`, `src-tauri/src/copia.rs:590–630,700–774`, `src-tauri/src/pacote.rs:667,1172,1406`). | `desk/pdf-host.cjs:25–34` deriva pasta da matéria; `desk/study-backup-host.cjs:9–29,53–61` restringe a pasta aos destinos escolhidos/configurados e a importação ao pacote escolhido. | Fazer o host conservar as escolhas e resolver o escopo; não eliminar destinos configurados ou restauração/importação. |
| `casca_abrir_externo` é usado tanto para links genéricos quanto por OAuth; aceitava HTTP, HTTPS e `mailto:` por prefixo e não confirma no host (`src-tauri/src/janela.rs:1139–1153`, `casca-real/config-metodos.mjs:770–786`, `casca-real/provedores-shim.mjs:495–504,565–574`). | Canal genérico HTTPS com confirmação nativa exceto destinos conhecidos (`desk/src/open-external-host.mts:20–43,71–105`); OAuth HTTP/HTTPS tem operação própria e URL retornada pelo provedor (`desk/src/opencode-providers-state.mjs:63–69,282–296`, `desk/opencode-providers-host.cjs:148–156,169–172`, `desk/main.cjs:368–370`); Obsidian é separado (`desk/course-notes-host.cjs:35–48`). | HTTPS no canal genérico, nenhum `mailto:`; preservar HTTP **somente** na abertura da tentativa OAuth validada pelo host. Levar confirmação ao handler em etapa própria. |
| `casca_copia_aplicar` e `instalar_atualizacao` não exigem uma confirmação nativa vinculada à operação final (`src-tauri/src/restauracao.rs:1372–1396`, `src-tauri/src/lib.rs:1996–2034`). | `desk/study-backup-host.cjs:30–49` e `desk/update-host.cjs:276–289,351–369` confirmam no host. | Confirmar no ato e no host; preservar a validação e a assinatura. Não é uma diferença de presença de assinatura. |
| `casca_tutor_http` recebe método, rota, corpo e prazo para o OpenCode de loopback; `casca_tutor_sse_abrir/fechar` são operações de transporte (`src-tauri/src/tutor.rs:276–292,442–491`). | `desk/preload.cjs:440–447`, `desk/src/agents/opencode-http.cjs:77–108`, `desk/src/agents/opencode-adapter.cjs:154,193–206,447–448,495`: canais de alto nível; adapter escolhe rotas. | Limitar rotas/operações no host conforme os contratos usados, sem retirar SSE, reconexões ou autenticação. Não é proxy a destino arbitrário. |
| `casca_atividade_doc_gravar` e os sete `casca_atividade_loja_*` expõem documento e loja por pasta/ID sem vínculo com conversa ativa; o protocolo serve os documentos gravados (`src-tauri/src/estudo.rs:914–947,1105–1150`, `src-tauri/src/atividade_loja.rs:193–233`). | `desk/preload.cjs:480–490`, `desk/activity-host.cjs:192`, `desk/activity-protocol.cjs:143–190`: operações de alto nível por atividade/escopo, em vez da loja crua. | Validar o escopo no host e manter a publicação, os estados por revisão e o iframe de atividade. |
| `core:event:allow-listen/unlisten` para principal/lateral; `core:window:allow-start-dragging/allow-internal-toggle-maximize` para principal Linux/Windows (`src-tauri/capabilities/default.json:5–12`, `src-tauri/capabilities/barra-titulo.json:5–10`). API global e comandos de app sem ACL própria (`src-tauri/tauri.conf.json:12–26`, `src-tauri/build.rs:1–3`, `src-tauri/src/lib.rs:2418–2619`). | `desk/preload.cjs:431–450,480–495,628`, `desk/main.cjs:105,181`, `desk/src/ipc-registrar.mts:56–84`, `desk/sidechat-window-host.cjs:118–150`: APIs por função, contexto isolado, sandbox e remetente principal por padrão. | Allowlist dos comandos por janela/função e inscrições específicas; manter arrasto, menu, SSE, atalho e a janela lateral. Sem prova de que frame remoto consegue invocar IPC. |
| CSP inicial ampla (`index.html:9`) antes de mover para a casca (`src/main.js:20–39`), que tem meta CSP própria (`casca.html:8`). GeoGebra online em iframe local da mesma origem, sem sandbox (`casca-real/ggb-quadro.mjs:91–94,225–263`, `public/ggb.html:21–108,153–154`). Não encontrei guarda nativa geral de popup, navegação ou permissões de página em `src-tauri/src/lib.rs:2184–2200` e `src-tauri/src/janela.rs:343–355`. | `desk/index.html:8`, `desk/main.cjs:181,204–209`, `desk/geogebra-host.cjs:113–127,144–155`, `desk/sidechat-window-host.cjs:145–150,181–195`, `desk/web-guards.cjs:12–25,59–72`, `desk/file-guard.cjs:135–153`: CSP, isolamento do GeoGebra, guardas de navegação/popup, permissões e `file:`. | Isolar o GeoGebra online e validar navegação/rede fora do documento; apertar CSP de entrada sem bloquear workers ou atividades. Ausência da guarda escrita não demonstra acesso a `file:` ou outra permissão por um WebView. |

O registro do porte contém 200 comandos na base (`src-tauri/src/lib.rs:2418–2619`). As duas capabilities não concedem fs, shell, opener, HTTP, emissão de eventos nem updater. `assetProtocol` não está habilitado em `src-tauri/tauri.conf.json:24–26`; `mesa-ggb` e `mesa-activity` são protocolos próprios registrados em `src-tauri/src/lib.rs:2195–2200`; equivalentes funcionais em `desk/main.cjs:68–69`, `desk/ggb-pack-protocol.cjs:54–84` e `desk/activity-protocol.cjs:143–190`. Abertura de pastas, lançamento do OpenCode, renderização Xournal++ e extração do pack também existem na fiel: o delta está em quem define o alvo e autoriza o pedido, não em usar um processo auxiliar. O overlay HTTP do atualizador aponta ao loopback de teste (`src-tauri/tauri.updater-teste.conf.json:2–9`), não é o overlay de distribuição.

### Outros limites de arquivos e transações verificados

| Porte | Fiel | Aperto proposto |
|---|---|---|
| `casca_pdf_soltado_validar` recebe caminho do WebView e valida PDF no Rust (`src-tauri/src/janela.rs:1503–1559`). | `desk/preload.cjs:348–352` extrai o caminho via `webUtils.getPathForFile`; `desk/pdf-host.cjs:42–59` valida e concede. | Registrar a concessão a partir do evento nativo e passar um identificador; manter drop e fluxo Livre. |
| `casca_copia_criar` recebe runtime, destino, externos e cursos (`src-tauri/src/copiacria.rs:298–329`); `casca_copia_atividade` e `casca_copia_guardar_destino` recebem runtime, e este último recebe também as raízes de exclusão (`src-tauri/src/copia.rs:634–694`). `casca_copia_preparar/cancelar/recuperar` recebem raízes/plano (`src-tauri/src/restauracao.rs:1017–1036,1675–1693`). | `desk/study-backup-host.cjs:9–29,35–44`: escolhas, runtime e cursos vêm do host, e nele se lê o plano. | Resolver fontes/destinos no host e operar por ID de plano emitido pelo host. Manter versões, prévia e recuperação. |
| `casca_livre_promover_preparar/commit/desfazer`, `casca_livre_material_copiar`, `casca_livre_promover_alvo/conferir/devolver` e `casca_livre_diario_abrir/marcar/restaurar/concluir`, `casca_livre_diarios_listar` dividem a transação em IPCs com pasta, plano ou raiz enviados pelo renderer (`src-tauri/src/promocao.rs:352–414,437–519`, `src-tauri/src/promocao_alvos.rs:31–72`, `src-tauri/src/promocao_diario.rs:96–149,181–196,218–242,288–315`). | `desk/free-host.cjs:90–129`: destino derivado do curso ou escolhido no painel, e o host dirige a transação. | Prender plano/diário ao destino concedido e ao ID emitido pelo host; manter rollback e recuperação. |
| `casca_adocao_ler_loja_pacote`, `casca_adocao_conversa_dentro` e `casca_adocao_ler_conversa_pacote` recebem a pasta de pacote no IPC mesmo com validações internas de loja e caminhos (`src-tauri/src/adocao.rs:258–280,365–385,428–439`). | `desk/study-backup-host.cjs:53–60` chama adoção com resultado da importação; `desk/main.cjs:280–287` vincula runtime; `desk/src/study-data/adopt-package.cjs:18–65` opera nesse resultado. | Usar a concessão de importação também na adoção, sem perder lojas ou conversas importadas. |

### Inventário dos comandos IPC — 202 registros

**Porte** aponta para a implementação e o registro em `generate_handler!`. **1.5.3** aponta para o canal ou a operação interna mais próxima; citar operação interna não significa que a fiel a exponha como IPC. **Sem equivalente** indica que não foi identificado o mesmo comando/operação diretamente exposto. O registro de um comando não demonstra que um iframe remoto possa chamá-lo.

| Comando | Porte | 1.5.3 | Delta e veredito |
|---|---|---|---|
| `config_inicial` | `src-tauri/src/lib.rs:1338`; registro `src-tauri/src/lib.rs:2419` | `desk/src/boot-ipc-host.mts:77` (`init`) | Bootstrap do protótipo; a fiel monta a sessão no main. |
| `ler_pdf` | `src-tauri/src/lib.rs:1381`; registro `src-tauri/src/lib.rs:2420` | `desk/pdf-host.cjs:81` (`read-pdf`) | Porte lê por caminho; a fiel autoriza biblioteca/concessões no host. |
| `emitir_evento` | `src-tauri/src/lib.rs:1563`; registro `src-tauri/src/lib.rs:2421` | sem equivalente | Telemetria do protótipo, sem emissão genérica na fiel. |
| `registrar_log` | `src-tauri/src/lib.rs:1581`; registro `src-tauri/src/lib.rs:2422` | `desk/src/boot-ipc-host.mts:89` (`desk-log`) | Log do protótipo; a fiel tem canal de log validado. |
| `verificar_atualizacao` | `src-tauri/src/lib.rs:1927`; registro `src-tauri/src/lib.rs:2423` | `desk/update-host.cjs:342` (`update-check`) | Tauri updater versus updater próprio. |
| `instalar_atualizacao` | `src-tauri/src/lib.rs:1997`; registro `src-tauri/src/lib.rs:2424` | `desk/update-host.cjs:349` (`update-apply`) | A fiel exige confirmação nativa vinculada à operação. |
| `reiniciar_atualizacao` | `src-tauri/src/lib.rs:2127`; registro `src-tauri/src/lib.rs:2425` | `desk/update-host.cjs:276` (`update-restart`) | Mecanismo de reinício próprio de cada host. |
| `atualizador_resultado` | `src-tauri/src/lib.rs:1900`; registro `src-tauri/src/lib.rs:2426` | `desk/update-host.cjs:412` (`update-result`) | Consulta de resultado com formatos distintos. |
| `atualizador_progresso` | `src-tauri/src/lib.rs:1912`; registro `src-tauri/src/lib.rs:2427` | `desk/update-host.cjs:251` (`update-progress-state`) | Consulta de progresso com formatos distintos. |
| `casca_fechar_janela` | `src-tauri/src/lib.rs:1033`; registro `src-tauri/src/lib.rs:2428` | `desk/main.cjs:181` | Fecho nativo na fiel, sem IPC equivalente identificado. |
| `casca_config` | `src-tauri/src/lib.rs:487`; registro `src-tauri/src/lib.rs:2429` | `desk/src/boot-ipc-host.mts:77` (`init`) | Config inicial da casca como operação separada do bootstrap. |
| `casca_gravar_estado` | `src-tauri/src/lib.rs:1296`; registro `src-tauri/src/lib.rs:2430` | `desk/desk-state-host.cjs:54` (`save-state`) | Porte desserializa estado da casca; fiel recebe patch no host. |
| `casca_abrir_pdf` | `src-tauri/src/lib.rs:1092`; registro `src-tauri/src/lib.rs:2431` | `desk/pdf-host.cjs:16` (`open-pdf`) | Seleção nativa de PDF; concessões são geridas separadamente. |
| `casca_arxiv_baixar` | `src-tauri/src/lib.rs:1500`; registro `src-tauri/src/lib.rs:2432` | `desk/preload.cjs:457` | Porte baixa por ID; a fiel expõe importação de alto nível. |
| `casca_rotulos_get` | `src-tauri/src/lib.rs:1191`; registro `src-tauri/src/lib.rs:2433` | `desk/pdf-host.cjs:64` (`pdf-page-labels-get`) | Lê offset por PDF; propósito equivalente. |
| `casca_rotulos_save` | `src-tauri/src/lib.rs:1203`; registro `src-tauri/src/lib.rs:2434` | `desk/pdf-host.cjs:68` (`pdf-page-labels-save`) | Persiste offset por PDF; propósito equivalente. |
| `casca_ggb_guardados_ler` | `src-tauri/src/ggb.rs:343`; registro `src-tauri/src/lib.rs:2435` | `desk/geogebra-host.cjs:474` | Porte lê por chave; a fiel expõe operações de quadro. |
| `casca_ggb_guardados_gravar` | `src-tauri/src/ggb.rs:355`; registro `src-tauri/src/lib.rs:2436` | `desk/geogebra-host.cjs:475` | Porte recebe chave/construção; persistência interna na fiel. |
| `casca_ggb_cache_ler` | `src-tauri/src/ggb_cache.rs:140`; registro `src-tauri/src/lib.rs:2437` | `desk/ggb-pack-protocol.cjs:54` | Porte lê cache por ID; a fiel serve o pack em sessão dedicada. |
| `casca_ggb_cache_gravar` | `src-tauri/src/ggb_cache.rs:146`; registro `src-tauri/src/lib.rs:2438` | sem equivalente | Gravação explícita do cache por ID. |
| `casca_ggb_cache_apagar` | `src-tauri/src/ggb_cache.rs:152`; registro `src-tauri/src/lib.rs:2439` | sem equivalente | Remoção explícita do cache por ID. |
| `casca_ggb_pack_instalar` | `src-tauri/src/ggb_pack.rs:477`; registro `src-tauri/src/lib.rs:2440` | `desk/geogebra-host.cjs:466` | Porte invoca instalação do pack; recuperação interna na fiel. |
| `casca_tutor_subir` | `src-tauri/src/tutor.rs:173`; registro `src-tauri/src/lib.rs:2441` | `desk/tutor-session-ipc.cjs:46` (`pi-connect`) | Sobe processo de loopback, em vez de conectar sessão. |
| `casca_tutor_parar` | `src-tauri/src/tutor.rs:179`; registro `src-tauri/src/lib.rs:2442` | `desk/tutor-session-ipc.cjs:163` (`pi-abort`) | Encerra a instância, em vez de só abortar o turno. |
| `casca_tutor_http` | `src-tauri/src/tutor.rs:544`; registro `src-tauri/src/lib.rs:2443` | `desk/tutor-prompt-host.cjs:64` (`pi-prompt`) | Porte delega método, rota, corpo e prazo de loopback; fiel usa operações de alto nível. |
| `casca_tutor_oauth_iniciar` | `src-tauri/src/tutor.rs:505`; registro `src-tauri/src/lib.rs:2444` | `desk/opencode-providers-host.cjs:283` (`opencode-provider-login-start`) | Início de tentativa mediado pelo host. |
| `casca_tutor_oauth_abrir` | `src-tauri/src/tutor.rs:536`; registro `src-tauri/src/lib.rs:2445` | `desk/opencode-providers-host.cjs:285` (`opencode-provider-login-open`) | Abre URL HTTP(S) da tentativa no host em ambos. |
| `casca_zen_ao_vivo` | `src-tauri/src/tutor.rs:480`; registro `src-tauri/src/lib.rs:2446` | `desk/opencode-host.cjs:307` (`opencode-status`) | Porte consulta Zen à parte; fiel agrega no status. |
| `casca_tutor_sse_abrir` | `src-tauri/src/tutor.rs:573`; registro `src-tauri/src/lib.rs:2447` | `desk/src/agents/opencode-http.cjs:77` | Transporte de eventos exposto só no porte. |
| `casca_tutor_sse_fechar` | `src-tauri/src/tutor.rs:592`; registro `src-tauri/src/lib.rs:2448` | `desk/src/agents/opencode-http.cjs:77` | Fechamento de transporte exposto só no porte. |
| `casca_tutor_perfil` | `src-tauri/src/tutor.rs:805`; registro `src-tauri/src/lib.rs:2449` | `desk/tutor-session-ipc.cjs:46` (`pi-connect`) | Porte recebe curso/pasta/cofre; fiel monta sessão no host. |
| `casca_tutor_pasta_conversa` | `src-tauri/src/tutor.rs:777`; registro `src-tauri/src/lib.rs:2450` | `desk/session-library-host.cjs:102` (`new-session`) | Preparação de pasta por ID exposta separadamente no porte. |
| `casca_tutor_pasta_tinta` | `src-tauri/src/tutor.rs:797`; registro `src-tauri/src/lib.rs:2451` | sem equivalente | Preparação isolada de pasta de tinta. |
| `casca_cadernos_limpar` | `src-tauri/src/cadernos.rs:360`; registro `src-tauri/src/lib.rs:2452` | sem equivalente | Limpeza de resíduos de cadernos por IPC próprio. |
| `casca_mesa_registro` | `src-tauri/src/mesa.rs:337`; registro `src-tauri/src/lib.rs:2453` | `desk/src/boot-host.mts:247` | Registro da ponte no porte; a fiel monta os serviços no main. |
| `casca_mesa_responder` | `src-tauri/src/mesa.rs:147`; registro `src-tauri/src/lib.rs:2454` | `desk/src/boot-host.mts:247` | Resposta crua da ponte não existe como IPC na fiel. |
| `casca_mesa_imprimir` | `src-tauri/src/impressao.rs:63`; registro `src-tauri/src/lib.rs:2455` | `desk/src/boot-host.mts:322` | Porte oferece impressão da Mesa; janela PDF fiel é interna. |
| `casca_capturar_listar` | `src-tauri/src/conferir.rs:275`; registro `src-tauri/src/lib.rs:2456` | `desk/conferir-host.cjs:155` (`capture-windows`) | Enumera janelas nativas para o Conferir. |
| `casca_capturar_janela` | `src-tauri/src/conferir.rs:295`; registro `src-tauri/src/lib.rs:2457` | `desk/conferir-host.cjs:156` (`capture-choose`) | Porte pede captura por janela; fiel passa pelo serviço de escolha. |
| `casca_conferir_global_obter` | `src-tauri/src/conferir.rs:865`; registro `src-tauri/src/lib.rs:2458` | `desk/conferir-global-shortcut.cjs:68` (`conferir-global-get`) | Consulta ao atalho nativo. |
| `casca_conferir_global_definir` | `src-tauri/src/conferir.rs:870`; registro `src-tauri/src/lib.rs:2459` | `desk/conferir-global-shortcut.cjs:69` (`conferir-global-set`) | Mudança do atalho nativo no host. |
| `casca_config_ler` | `src-tauri/src/config.rs:707`; registro `src-tauri/src/lib.rs:2460` | `desk/src/boot-ipc-host.mts:105` (`get-config`) | Lê configuração corrente do host. |
| `casca_config_gravar` | `src-tauri/src/config.rs:933`; registro `src-tauri/src/lib.rs:2461` | `desk/src/boot-ipc-host.mts:127` (`save-config`) | A fiel preserva alvos executáveis aprovados no host. |
| `casca_cursos_descobrir` | `src-tauri/src/config.rs:779`; registro `src-tauri/src/lib.rs:2462` | `desk/src/boot-ipc-host.mts:77` (`init`) | Descoberta de cursos exposta separadamente no porte. |
| `casca_bookmarks_ler` | `src-tauri/src/config.rs:960`; registro `src-tauri/src/lib.rs:2463` | `desk/course-state-host.cjs:197–198,262` | Leitura de marcadores explícita no porte; a fiel inclui no estado do curso. |
| `casca_bookmarks_gravar` | `src-tauri/src/config.rs:966`; registro `src-tauri/src/lib.rs:2464` | `desk/study-records-host.cjs:77` (`bookmarks-save`) | Fiel vincula gravação de marcadores à sessão ativa. |
| `casca_listar_pdfs` | `src-tauri/src/config.rs:1058`; registro `src-tauri/src/lib.rs:2465` | `desk/pdf-host.cjs:36` (`course-library`) | Porte recebe pasta; fiel deriva a pasta do curso. |
| `casca_primeira_resolver` | `src-tauri/src/config.rs:1160`; registro `src-tauri/src/lib.rs:2466` | `desk/first-run.cjs:151` (`first-run-resolve-drop`) | Porte recebe caminhos; preload fiel traduz arquivos arrastados. |
| `casca_primeira_preparar` | `src-tauri/src/config.rs:1181`; registro `src-tauri/src/lib.rs:2467` | `desk/first-run.cjs:150` (`first-run-prepare`) | Porte recebe pasta; fiel medeia a seleção no host. |
| `casca_primeira_defaults` | `src-tauri/src/config.rs:1211`; registro `src-tauri/src/lib.rs:2468` | `desk/first-run.cjs:138` (`first-run-defaults`) | Consulta defaults da primeira abertura. |
| `casca_opencode_detectado` | `src-tauri/src/config.rs:1232`; registro `src-tauri/src/lib.rs:2469` | `desk/update-host.cjs:400` (`components`) | Detecção do binário exposta separadamente. |
| `casca_titulo` | `src-tauri/src/janela.rs:910`; registro `src-tauri/src/lib.rs:2470` | `desk/main.cjs:181` | Porte expõe IPC de título; fiel define título na janela. |
| `casca_ggb_capturar_vista` | `src-tauri/src/janela.rs:934`; registro `src-tauri/src/lib.rs:2471` | `desk/geogebra-host.cjs:476` (`ggb-shot`) | Porte captura região da WebView; fiel captura a view dedicada. |
| `casca_phone_start` | `src-tauri/src/phone.rs:835`; registro `src-tauri/src/lib.rs:2472` | `desk/phone-host.cjs:264` | Abre ponte de celular em operação própria. |
| `casca_phone_stop` | `src-tauri/src/phone.rs:851`; registro `src-tauri/src/lib.rs:2473` | `desk/phone-host.cjs:265` | Encerra a ponte de celular. |
| `casca_phone_status` | `src-tauri/src/phone.rs:856`; registro `src-tauri/src/lib.rs:2474` | `desk/phone-host.cjs:266` | Consulta o estado da ponte de celular. |
| `casca_xopp_mtime` | `src-tauri/src/janela.rs:202`; registro `src-tauri/src/lib.rs:2475` | sem equivalente | Consulta metadado XOPP por caminho. |
| `casca_xopp_canonico` | `src-tauri/src/janela.rs:231`; registro `src-tauri/src/lib.rs:2476` | sem equivalente | Canonicalização XOPP por caminho. |
| `casca_lado_prova` | `src-tauri/src/janela.rs:37`; registro `src-tauri/src/lib.rs:2477` | `desk/src/boot-ipc-host.mts:84` (`test-mode`) | Diagnóstico de prova, não capacidade da versão distribuída. |
| `casca_relogio_prova` | `src-tauri/src/janela.rs:111`, `src-tauri/src/janela.rs:118`; registro `src-tauri/src/lib.rs:2478` | sem equivalente | Relógio de prova condicionado a feature. |
| `casca_storage_prova` | `src-tauri/src/janela.rs:146`; registro `src-tauri/src/lib.rs:2479` | sem equivalente | Diagnóstico de armazenamento de prova. |
| `casca_sidechat_sempre_topo` | `src-tauri/src/janela.rs:239`; registro `src-tauri/src/lib.rs:2480` | `desk/sidechat-window-host.cjs:235` (`sidechat-always-on-top`) | Controle específico da janela lateral. |
| `casca_sidechat_soltar` | `src-tauri/src/janela.rs:288`; registro `src-tauri/src/lib.rs:2481` | `desk/sidechat-window-host.cjs:181` | Porte cria por IPC; fiel admite popup nomeado sob guarda. |
| `casca_sidechat_focar_webview` | `src-tauri/src/janela.rs:393`; registro `src-tauri/src/lib.rs:2482` | `desk/sidechat-window-host.cjs:181` | Foco explícito por IPC; fiel medeia ciclo da janela. |
| `casca_sidechat_fechar` | `src-tauri/src/janela.rs:422`; registro `src-tauri/src/lib.rs:2483` | `desk/sidechat-window-host.cjs:181` | Fecho explícito por IPC; fiel medeia ciclo da janela. |
| `casca_zoom` | `src-tauri/src/janela.rs:1118`; registro `src-tauri/src/lib.rs:2484` | `desk/preload.cjs:324` | Fiel aplica zoom no preload; porte valida escala no Rust. |
| `casca_badge` | `src-tauri/src/janela.rs:1127`; registro `src-tauri/src/lib.rs:2485` | `desk/desk-notify-host.cjs:58` (`badge`) | Contador específico, não permissão geral de janela. |
| `casca_abrir_externo` | `src-tauri/src/janela.rs:1144`; registro `src-tauri/src/lib.rs:2486` | `desk/src/open-external-host.mts:89` | HTTPS em ambos; confirmação no renderer no porte, no host na fiel. |
| `casca_escolher` | `src-tauri/src/janela.rs:1244`; registro `src-tauri/src/lib.rs:2487` | `desk/src/boot-ipc-host.mts:109` (`pick-folder`) | Porte concentra diálogos; fiel separa pasta/XOPP/executável. |
| `casca_cofre_status` | `src-tauri/src/cofre.rs:480`; registro `src-tauri/src/lib.rs:2488` | `desk/opencode-host.cjs:307` (`opencode-status`) | Consulta própria ao cofre. |
| `casca_cofre_gravar` | `src-tauri/src/cofre.rs:494`; registro `src-tauri/src/lib.rs:2489` | `desk/opencode-host.cjs:312` (`opencode-key-save`) | Salva no cofre; não é escrita genérica de arquivo. |
| `casca_cofre_apagar` | `src-tauri/src/cofre.rs:503`; registro `src-tauri/src/lib.rs:2490` | `desk/opencode-host.cjs:314` (`opencode-key-remove`) | Remoção específica de credencial. |
| `casca_cofre_testar` | `src-tauri/src/cofre.rs:545`; registro `src-tauri/src/lib.rs:2491` | `desk/opencode-host.cjs:313` (`opencode-key-test`) | Teste específico de credencial. |
| `casca_auth_info` | `src-tauri/src/cofre.rs:661`; registro `src-tauri/src/lib.rs:2492` | `desk/opencode-host.cjs:307` (`opencode-status`) | Dados do arquivo auth expostos à parte no porte. |
| `casca_auth_usar` | `src-tauri/src/cofre.rs:718`; registro `src-tauri/src/lib.rs:2493` | `desk/opencode-host.cjs:315` (`opencode-auth-file-use`) | Opt-in ao arquivo auth do OpenCode. |
| `casca_confirmar` | `src-tauri/src/janela.rs:1276`; registro `src-tauri/src/lib.rs:2494` | `desk/src/confirm-native.mts:1` | Diálogo desacoplado no porte; fiel vincula confirmação às operações sensíveis no main. |
| `casca_exportar_chat` | `src-tauri/src/janela.rs:1414`; registro `src-tauri/src/lib.rs:2495` | `desk/chat-export-host.cjs:35` (`export-chat`) | Exportação com diálogo; formato/escopo próprios. |
| `casca_estudo_ler` | `src-tauri/src/estudo.rs:155`; registro `src-tauri/src/lib.rs:2496` | `desk/study-host.cjs:92` (`study-notes-read`) | Porte expõe loja por nome; fiel expõe operação de domínio. |
| `casca_estudo_gravar` | `src-tauri/src/estudo.rs:160`; registro `src-tauri/src/lib.rs:2497` | `desk/study-host.cjs:93` (`study-notes-save`) | Porte grava texto em loja nomeada; fiel expõe operação de domínio. |
| `casca_estudo_quarentenar` | `src-tauri/src/estudo.rs:199`; registro `src-tauri/src/lib.rs:2498` | sem equivalente | Quarentena de loja como IPC específico. |
| `casca_estudo_ocioso` | `src-tauri/src/lib.rs:632`; registro `src-tauri/src/lib.rs:2499` | `desk/main.cjs:301` | Porte expõe consulta; fiel decide heartbeat no host. |
| `casca_legado_listar` | `src-tauri/src/legado.rs:191`; registro `src-tauri/src/lib.rs:2500` | sem equivalente | Lista entradas relativas sob raiz legada. |
| `casca_legado_ler` | `src-tauri/src/legado.rs:197`; registro `src-tauri/src/lib.rs:2501` | sem equivalente | Lê texto relativo sob raiz legada. |
| `casca_legado_ler_base64` | `src-tauri/src/legado.rs:203`; registro `src-tauri/src/lib.rs:2502` | sem equivalente | Lê mídia relativa sob raiz legada. |
| `casca_conversa_ler` | `src-tauri/src/conversas.rs:145`; registro `src-tauri/src/lib.rs:2503` | `desk/session-library-host.cjs:96` (`library-chat-open`) | Porte lê registro por nome; fiel abre sessão por ID. |
| `casca_conversa_gravar` | `src-tauri/src/conversas.rs:152`; registro `src-tauri/src/lib.rs:2504` | `desk/tutor-prompt-host.cjs:64` (`pi-prompt`) | Porte grava registro por nome; fiel persiste a partir da operação de sessão. |
| `casca_conversa_turno_remover` | `src-tauri/src/conversas.rs:174`; registro `src-tauri/src/lib.rs:2505` | `desk/session-library-host.cjs:95` (`library-chat-update`) | Porte remove último turno por nome; fiel oferece alterações de sessão. |
| `casca_conversa_anexo_gravar` | `src-tauri/src/anexos_conversa.rs:114`; registro `src-tauri/src/lib.rs:2506` | `desk/src/boot-ipc-host.mts:98` (`chat-attach-pdf`) | Porte grava bytes de anexo; fiel oferece concessão de PDF, não escrita crua. |
| `casca_conversa_remover` | `src-tauri/src/anexos_conversa.rs:214`; registro `src-tauri/src/lib.rs:2507` | `desk/session-library-host.cjs:95` (`library-chat-update`) | Porte remove arquivos por nome; fiel opera sobre registros. |
| `casca_lateral_listar` | `src-tauri/src/lateral.rs:186`; registro `src-tauri/src/lib.rs:2508` | `desk/sidechat-host.cjs:124` (`conversation-list`) | Porte lista nomes em disco; fiel lista conversas do serviço. |
| `casca_lateral_ler` | `src-tauri/src/lateral.rs:192`; registro `src-tauri/src/lib.rs:2509` | `desk/sidechat-host.cjs:112` (`sidechat-read`) | Porte lê por nome; fiel usa chave de conversa. |
| `casca_lateral_gravar` | `src-tauri/src/lateral.rs:198`; registro `src-tauri/src/lib.rs:2510` | `desk/sidechat-host.cjs:116` (`sidechat-save`) | Porte grava registro serializado; fiel usa operação da conversa. |
| `casca_lateral_antiga_ler` | `src-tauri/src/lateral.rs:205`; registro `src-tauri/src/lib.rs:2511` | sem equivalente | Leitura explícita para migração. |
| `casca_lateral_antiga_remover` | `src-tauri/src/lateral.rs:211`; registro `src-tauri/src/lib.rs:2512` | sem equivalente | Remoção explícita para migração. |
| `casca_curso_pdfs_listar` | `src-tauri/src/estudo.rs:303`; registro `src-tauri/src/lib.rs:2513` | `desk/pdf-host.cjs:36` (`course-library`) | Porte recebe pasta; fiel deriva do curso. |
| `casca_free_material_gravar` | `src-tauri/src/livre.rs:122`; registro `src-tauri/src/lib.rs:2514` | `desk/free-host.cjs:53` (`free-save-material`) | Porte expõe gravação baixa; fiel valida sessão no host. |
| `casca_free_material_apagar` | `src-tauri/src/livre.rs:165`; registro `src-tauri/src/lib.rs:2515` | sem equivalente | Remoção de material via IPC próprio. |
| `casca_curso_material_gravar` | `src-tauri/src/livre.rs:258`; registro `src-tauri/src/lib.rs:2516` | `desk/free-host.cjs:82` (`course-save-material`) | Porte expõe gravação baixa; fiel resolve curso no host. |
| `casca_curso_material_apagar` | `src-tauri/src/livre.rs:285`; registro `src-tauri/src/lib.rs:2517` | sem equivalente | Remoção de material via IPC próprio. |
| `casca_material_gerar_pdf` | `src-tauri/src/material_pdf.rs:1518`; registro `src-tauri/src/lib.rs:2518` | `desk/material-preview-host.cjs:72` (`material-preview`) | Porte expõe geração; fiel monta prévia no host. |
| `casca_livre_promover_preparar` | `src-tauri/src/promocao.rs:352`; registro `src-tauri/src/lib.rs:2519` | `desk/free-promotion-host.cjs:75` | Porte expõe plano; fiel inicia no host. |
| `casca_livre_promover_commit` | `src-tauri/src/promocao.rs:437`; registro `src-tauri/src/lib.rs:2520` | `desk/free-promotion-host.cjs:141` | Porte recebe plano; fiel confirma no serviço. |
| `casca_livre_promover_desfazer` | `src-tauri/src/promocao.rs:478`; registro `src-tauri/src/lib.rs:2521` | `desk/free-promotion-host.cjs:151` | Porte expõe rollback; fiel executa dentro da transação. |
| `casca_livre_promover_alvo` | `src-tauri/src/promocao_alvos.rs:31`; registro `src-tauri/src/lib.rs:2522` | `desk/free-host.cjs:113` (`free-promote`) | Porte expõe seleção do alvo; fiel resolve no host. |
| `casca_livre_promover_conferir` | `src-tauri/src/promocao_alvos.rs:43`; registro `src-tauri/src/lib.rs:2523` | `desk/free-host.cjs:113` (`free-promote`) | Porte separa conferência; fiel a mantém na promoção. |
| `casca_livre_promover_devolver` | `src-tauri/src/promocao_alvos.rs:56`; registro `src-tauri/src/lib.rs:2524` | `desk/free-host.cjs:113` (`free-promote`) | Porte expõe compensação; fiel a mantém na transação. |
| `casca_livre_material_copiar` | `src-tauri/src/promocao.rs:506`; registro `src-tauri/src/lib.rs:2525` | `desk/free-host.cjs:113` (`free-promote`) | Cópia exposta à parte; fiel a mantém na promoção. |
| `casca_livre_diario_abrir` | `src-tauri/src/promocao_diario.rs:96`; registro `src-tauri/src/lib.rs:2526` | `desk/free-workspace-promotion.cjs:259` | Diário via IPC; recuperação fiel interna. |
| `casca_livre_diario_marcar` | `src-tauri/src/promocao_diario.rs:181`; registro `src-tauri/src/lib.rs:2527` | `desk/free-workspace-promotion.cjs:259` | Marcação da etapa via IPC; fiel acompanha no host. |
| `casca_livre_diario_restaurar` | `src-tauri/src/promocao_diario.rs:218`; registro `src-tauri/src/lib.rs:2528` | `desk/free-workspace-promotion.cjs:259` | Restauração via IPC; recuperação fiel interna. |
| `casca_livre_diario_concluir` | `src-tauri/src/promocao_diario.rs:288`; registro `src-tauri/src/lib.rs:2529` | `desk/free-workspace-promotion.cjs:259` | Conclusão via IPC; recuperação fiel interna. |
| `casca_livre_diarios_listar` | `src-tauri/src/promocao_diario.rs:299`; registro `src-tauri/src/lib.rs:2530` | `desk/free-boot-recovery.cjs:35` | Enumeração via IPC; recuperação fiel no arranque. |
| `casca_livro_ler` | `src-tauri/src/estudo.rs:417`; registro `src-tauri/src/lib.rs:2531` | `desk/livros-host.cjs:152` | Porte lê por ID/nome; fiel despacha operação de domínio. |
| `casca_livro_gravar` | `src-tauri/src/estudo.rs:422`; registro `src-tauri/src/lib.rs:2532` | `desk/livros-host.cjs:152` | Porte grava por ID/nome; fiel despacha operação de domínio. |
| `casca_livro_bak` | `src-tauri/src/estudo.rs:427`; registro `src-tauri/src/lib.rs:2533` | `desk/livros-host.cjs:152` | Porte expõe backup do registro; fiel não expõe operação crua. |
| `casca_livros_listar` | `src-tauri/src/estudo.rs:432`; registro `src-tauri/src/lib.rs:2534` | `desk/preload.cjs:455` (`livros-listar`) | Porte lista IDs em disco; fiel lista catálogo. |
| `casca_livro_referencia_existe` | `src-tauri/src/estudo.rs:452`; registro `src-tauri/src/lib.rs:2535` | `desk/livros-host.cjs:152` | Consulta de referência exposta separadamente no porte. |
| `casca_curso_notas_listar` | `src-tauri/src/estudo.rs:765`; registro `src-tauri/src/lib.rs:2536` | `desk/course-notes-host.cjs:24` (`course-notes-list`) | Listagem mediada pelo curso. |
| `casca_curso_notas_ler` | `src-tauri/src/estudo.rs:770`; registro `src-tauri/src/lib.rs:2537` | `desk/course-notes-host.cjs:25` (`course-notes-read`) | Leitura de nota relativa ao curso. |
| `casca_curso_notas_gravar` | `src-tauri/src/estudo.rs:775`; registro `src-tauri/src/lib.rs:2538` | `desk/course-notes-host.cjs:31` (`course-notes-write`) | Gravação de nota relativa ao curso. |
| `casca_curso_notas_criar` | `src-tauri/src/estudo.rs:894`; registro `src-tauri/src/lib.rs:2539` | `desk/course-notes-host.cjs:31` (`course-notes-write`) | Porte separa criação do serviço de gravação. |
| `casca_curso_revelar` | `src-tauri/src/estudo.rs:787`; registro `src-tauri/src/lib.rs:2540` | `desk/course-notes-host.cjs:35` (`course-notes-reveal`) | Revela nota resolvida pelo host. |
| `casca_curso_pasta_abrir` | `src-tauri/src/estudo.rs:814`; registro `src-tauri/src/lib.rs:2541` | `desk/pdf-host.cjs:28` (`course-reveal-folder`) | Porte recebe pasta; fiel resolve curso. |
| `casca_curso_obsidian` | `src-tauri/src/estudo.rs:824`; registro `src-tauri/src/lib.rs:2542` | `desk/course-notes-host.cjs:40` (`course-notes-obsidian`) | Detecta integração Obsidian. |
| `casca_curso_abrir_obsidian` | `src-tauri/src/estudo.rs:831`; registro `src-tauri/src/lib.rs:2543` | `desk/course-notes-host.cjs:46` | Operação de nota própria nos dois, fora de HTTPS genérico. |
| `casca_atividade_doc_gravar` | `src-tauri/src/estudo.rs:945`; registro `src-tauri/src/lib.rs:2544` | `desk/preload.cjs:490` (`activity-publish-preview`) | Porte recebe ID/versão/HTML; publicação fiel atada à atividade. |
| `casca_atividade_loja_ler_index` | `src-tauri/src/atividade_loja.rs:193`; registro `src-tauri/src/lib.rs:2545` | `desk/preload.cjs:480` (`activity-list`) | Porte lê índice bruto por pasta; fiel usa escopo. |
| `casca_atividade_loja_gravar_index` | `src-tauri/src/atividade_loja.rs:198`; registro `src-tauri/src/lib.rs:2546` | `desk/preload.cjs:490` (`activity-publish-preview`) | Porte grava índice bruto; fiel media publicação. |
| `casca_atividade_loja_ler_state` | `src-tauri/src/atividade_loja.rs:203`; registro `src-tauri/src/lib.rs:2547` | `desk/preload.cjs:488` (`activity-state-get`) | Porte lê loja bruta; fiel vincula à atividade. |
| `casca_atividade_loja_gravar_state` | `src-tauri/src/atividade_loja.rs:208`; registro `src-tauri/src/lib.rs:2548` | `desk/preload.cjs:489` (`activity-state-save`) | Porte grava loja bruta; fiel vincula à atividade. |
| `casca_atividade_loja_ler_doc` | `src-tauri/src/atividade_loja.rs:213`; registro `src-tauri/src/lib.rs:2549` | `desk/preload.cjs:487` (`activity-read`) | Porte lê por pasta/ID; fiel vincula à atividade. |
| `casca_atividade_loja_gravar_doc` | `src-tauri/src/atividade_loja.rs:222`; registro `src-tauri/src/lib.rs:2550` | `desk/preload.cjs:490` (`activity-publish-preview`) | Porte grava documento cru; fiel media publicação. |
| `casca_atividade_loja_listar_pastas` | `src-tauri/src/atividade_loja.rs:232`; registro `src-tauri/src/lib.rs:2551` | `desk/preload.cjs:481` (`activity-scope`) | Porte enumera pastas; fiel apura escopo no host. |
| `casca_pdf_resolver` | `src-tauri/src/estudo.rs:1042`; registro `src-tauri/src/lib.rs:2552` | `desk/pdf-host.cjs:81` (`read-pdf`) | Porte resolve candidatos; fiel vincula leitura à biblioteca/concessões. |
| `casca_chat_pdf_validar` | `src-tauri/src/chatpdf.rs:364`; registro `src-tauri/src/lib.rs:2553` | `desk/chat-pdf-host.cjs:102` | Validação separada no porte; fiel valida dentro da concessão. |
| `casca_chat_pdf_conceder` | `src-tauri/src/chatpdf.rs:369`; registro `src-tauri/src/lib.rs:2554` | `desk/src/boot-ipc-host.mts:98` (`chat-attach-pdf`) | Porte recebe caminho textual; fiel converte File no preload. |
| `casca_chat_pdf_autorizar` | `src-tauri/src/chatpdf.rs:378`; registro `src-tauri/src/lib.rs:2555` | `desk/pdf-host.cjs:81` | Consulta explícita; fiel resolve durante a leitura. |
| `casca_chat_pdf_concedidos` | `src-tauri/src/chatpdf.rs:387`; registro `src-tauri/src/lib.rs:2556` | `desk/chat-pdf-host.cjs:102` | Porte enumera concessões; fiel mantém no host. |
| `casca_caminho_real` | `src-tauri/src/estudo.rs:1173`; registro `src-tauri/src/lib.rs:2557` | sem equivalente | Canonicalização de caminho sem raiz. |
| `casca_stat_simples` | `src-tauri/src/estudo.rs:1189`; registro `src-tauri/src/lib.rs:2558` | sem equivalente | Metadados de caminho sem raiz. |
| `ler_xopp` | `src-tauri/src/estudo.rs:1206`; registro `src-tauri/src/lib.rs:2559` | sem equivalente | Leitura de bytes por caminho, não leitura de página autorizada. |
| `casca_caderno_exportar` | `src-tauri/src/estudo.rs:1249`; registro `src-tauri/src/lib.rs:2560` | `desk/src/extensions/summa-mcp/notebook-tool.mjs:110` | Porte recebe executável, XML e anexos; fiel resolve no executor. |
| `casca_menu_atualizar` | `src-tauri/src/menu.rs:711`; registro `src-tauri/src/lib.rs:2561` | `desk/desk-menu.cjs:109` (`set-keymap`) | Porte recebe menu/atalhos; fiel valida no preload antes do host. |
| `casca_menu_alt` | `src-tauri/src/menu.rs:294`; registro `src-tauri/src/lib.rs:2562` | sem equivalente | Tratamento de Alt na barra própria como IPC. |
| `casca_aparencia_janela` | `src-tauri/src/aparencia.rs:456`; registro `src-tauri/src/lib.rs:2563` | `desk/main.cjs:181` | Porte aplica aparência via IPC; fiel configura no host. |
| `casca_barra_modo` | `src-tauri/src/barra_titulo.rs:270`; registro `src-tauri/src/lib.rs:2564` | `desk/title-bar-host.cjs:60` | Modo de barra no host; sem consulta fiel separada. |
| `casca_barra_overlay` | `src-tauri/src/barra_titulo.rs:278`; registro `src-tauri/src/lib.rs:2565` | `desk/title-bar-host.cjs:60` (`title-bar-overlay`) | Configura overlay no host. |
| `casca_barra_menu` | `src-tauri/src/barra_titulo.rs:340`; registro `src-tauri/src/lib.rs:2566` | `desk/title-bar-host.cjs:66` (`title-bar-menu`) | Abre menu da barra no host. |
| `casca_janela_controle` | `src-tauri/src/barra_titulo.rs:369`; registro `src-tauri/src/lib.rs:2567` | `desk/main.cjs:181` | Porte tem IPC para a barra própria; fiel usa controles nativos. |
| `casca_notificar` | `src-tauri/src/notificacao.rs:503`; registro `src-tauri/src/lib.rs:2568` | `desk/desk-notify-host.cjs:51` (`notify`) | Notificação específica, não permissão geral de plugin. |
| `casca_desk_log` | `src-tauri/src/desklog.rs:346`; registro `src-tauri/src/lib.rs:2569` | `desk/src/boot-ipc-host.mts:89` (`desk-log`) | Entrada de log, não escrita genérica de arquivo. |
| `casca_abrir_log` | `src-tauri/src/desklog.rs:577`; registro `src-tauri/src/lib.rs:2570` | `desk/update-host.cjs:423` (`open-log`) | Ambos derivam raiz no host. |
| `casca_abrir_caminho` | `src-tauri/src/desklog.rs:595`; registro `src-tauri/src/lib.rs:2571` | `desk/src/boot-ipc-host.mts:162` (`open-xournal`) | Porte recebe caminho; fiel resolve alvo autorizado. |
| `casca_pending_ler` | `src-tauri/src/pending.rs:609`; registro `src-tauri/src/lib.rs:2572` | `desk/course-state-host.cjs:246` | Porte recebe raiz; fiel usa runtime e sessão do host. |
| `casca_tray_gravar` | `src-tauri/src/pending.rs:614`; registro `src-tauri/src/lib.rs:2573` | `desk/study-records-host.cjs:51` (`tray-save`) | Porte recebe raiz; fiel deriva do host. |
| `casca_fila_gravar` | `src-tauri/src/pending.rs:643`; registro `src-tauri/src/lib.rs:2574` | `desk/study-records-host.cjs:46` (`pending-save`) | Porte recebe raiz; fiel deriva do host. |
| `casca_retomada_ler` | `src-tauri/src/retomada.rs:240`; registro `src-tauri/src/lib.rs:2575` | `desk/course-state-host.cjs:179` | Porte recebe raiz; fiel deriva do host. |
| `casca_retomada_gravar` | `src-tauri/src/retomada.rs:245`; registro `src-tauri/src/lib.rs:2576` | `desk/study-records-host.cjs:64` (`end-day-save`) | Porte recebe raiz; fiel salva no fim do dia via host. |
| `casca_retomada_limpar` | `src-tauri/src/retomada.rs:262`; registro `src-tauri/src/lib.rs:2577` | `desk/study-records-host.cjs:71` (`resume-clear`) | Porte recebe raiz; fiel limpa na sessão do host. |
| `casca_pdf_soltado_validar` | `src-tauri/src/janela.rs:1556`; registro `src-tauri/src/lib.rs:2578` | `desk/pdf-host.cjs:42` (`open-dropped-pdf`) | Porte recebe caminho; fiel concede a partir de File no preload. |
| `casca_mini_modo` | `src-tauri/src/janela.rs:837`; registro `src-tauri/src/lib.rs:2579` | `desk/mini-mode-host.cjs:230` (`mini-mode`) | Operação de janela específica. |
| `casca_midia_imagem_ler` | `src-tauri/src/midia.rs:391`; registro `src-tauri/src/lib.rs:2580` | `desk/pdf-host.cjs:91` (`read-image`) | Porte recebe raiz/caminho; fiel mantém raiz no host. |
| `casca_midia_imagem_abrir` | `src-tauri/src/midia.rs:398`; registro `src-tauri/src/lib.rs:2581` | `desk/pdf-host.cjs:95` (`open-image`) | Porte recebe raiz/caminho; fiel mantém raiz no host. |
| `casca_midia_historico_ler` | `src-tauri/src/midia.rs:405`; registro `src-tauri/src/lib.rs:2582` | `desk/history-media-host.cjs:279–283` (`history-media-read`) | Porte recebe raiz/ID; fiel resolve recurso na sessão. |
| `casca_midia_historico_gravar` | `src-tauri/src/midia_registro.rs:122`; registro `src-tauri/src/lib.rs:2583` | `desk/history-media-host.cjs:109,129` | Porte expõe registro de mídia por raiz; a fiel registra as entradas da conversa no host. |
| `casca_abrir_pasta` | `src-tauri/src/janela.rs:1484`; registro `src-tauri/src/lib.rs:2584` | `desk/study-backup-host.cjs:61` (`backup-open-folder`) | Porte recebe caminho; fiel restringe aos destinos de cópia. |
| `casca_copia_listar` | `src-tauri/src/copia.rs:591`; registro `src-tauri/src/lib.rs:2585` | `desk/study-backup-host.cjs:18` (`backup-list`) | Porte recebe destino; fiel deriva no serviço. |
| `casca_copia_conferir` | `src-tauri/src/copia.rs:597`; registro `src-tauri/src/lib.rs:2586` | `desk/study-backup-host.cjs:27` (`backup-verify`) | Porte recebe destino/ID; fiel recebe ID e deriva destino. |
| `casca_copia_podar` | `src-tauri/src/copia.rs:619`; registro `src-tauri/src/lib.rs:2587` | `desk/study-backup-host.cjs:26` (`backup-run`) | Porte expõe poda por destino; fiel a mantém na manutenção. |
| `casca_copia_atividade` | `src-tauri/src/copia.rs:634`; registro `src-tauri/src/lib.rs:2588` | `desk/study-backup-host.cjs:51` (`backup-active-course`) | Porte calcula por runtime dado; fiel deriva escopo do curso. |
| `casca_copia_guardar_destino` | `src-tauri/src/copia.rs:670`; registro `src-tauri/src/lib.rs:2589` | `desk/study-backup-host.cjs:16` (`backup-pick-folder`) | Porte recebe runtime/raízes; fiel medeia seleção no host. |
| `casca_copia_status_ler` | `src-tauri/src/copia.rs:700`; registro `src-tauri/src/lib.rs:2590` | `desk/study-backup-host.cjs:17` (`backup-status`) | Porte lê por destino; fiel usa destino configurado. |
| `casca_copia_status_gravar` | `src-tauri/src/copia.rs:736`; registro `src-tauri/src/lib.rs:2591` | `desk/study-backup-host.cjs:26` (`backup-run`) | Porte recebe destino/patch; fiel mantém estado no serviço. |
| `casca_copia_config_ler` | `src-tauri/src/copia.rs:764`; registro `src-tauri/src/lib.rs:2592` | `desk/study-backup-host.cjs:17` (`backup-status`) | Porte recebe runtime; fiel agrega na consulta de estado. |
| `casca_copia_config_gravar` | `src-tauri/src/copia.rs:774`; registro `src-tauri/src/lib.rs:2593` | `desk/study-backup-host.cjs:19` (`backup-config`) | Porte recebe runtime/config; fiel resolve destino no host. |
| `casca_copia_criar` | `src-tauri/src/copiacria.rs:298`; registro `src-tauri/src/lib.rs:2594` | `desk/study-backup-host.cjs:26` (`backup-run`) | Porte recebe runtime, destino e fontes; fiel deriva escopo. |
| `casca_copia_preparar` | `src-tauri/src/restauracao.rs:1017`; registro `src-tauri/src/lib.rs:2595` | `desk/study-backup-host.cjs:28` (`backup-restore-preview`) | Porte recebe raízes; fiel mantém plano no host. |
| `casca_copia_aplicar` | `src-tauri/src/restauracao.rs:1373`; registro `src-tauri/src/lib.rs:2596` | `desk/study-backup-host.cjs:35` (`backup-restore-apply`) | Porte recebe raízes; fiel confirma no host e usa ID de plano. |
| `casca_copia_cancelar` | `src-tauri/src/restauracao.rs:1675`; registro `src-tauri/src/lib.rs:2597` | `desk/study-backup-host.cjs:29` (`backup-restore-cancel`) | Porte recebe runtime/ID; fiel só recebe ID. |
| `casca_copia_recuperar` | `src-tauri/src/restauracao.rs:1684`; registro `src-tauri/src/lib.rs:2598` | `desk/study-backup-host.cjs:35` | Porte expõe recuperação por runtime; fiel mantém restauração no serviço. |
| `casca_pacote_exportar` | `src-tauri/src/pacote.rs:1172`; registro `src-tauri/src/lib.rs:2599` | `desk/study-backup-host.cjs:54` (`share-export-course`) | Porte recebe raízes; fiel resolve fontes e medeia destino. |
| `casca_pacote_preparar` | `src-tauri/src/pacote.rs:667`; registro `src-tauri/src/lib.rs:2600` | `desk/study-backup-host.cjs:59` (`share-import-preview`) | Porte recebe caminhos; fiel medeia escolha do arquivo. |
| `casca_pacote_importar` | `src-tauri/src/pacote.rs:1406`; registro `src-tauri/src/lib.rs:2601` | `desk/study-backup-host.cjs:60` (`share-import-course`) | Porte recebe caminhos; fiel vincula à importação do host. |
| `casca_adocao_iniciar` | `src-tauri/src/adocao.rs:396`; registro `src-tauri/src/lib.rs:2602` | `desk/src/study-data/adopt-package.cjs:18` | Início exposto no porte; fiel adota dentro da importação. |
| `casca_adocao_ler_local` | `src-tauri/src/adocao.rs:403`; registro `src-tauri/src/lib.rs:2603` | `desk/src/study-data/adopt-package.cjs:22` | Porte lê loja nomeada; fiel deriva runtime no host. |
| `casca_adocao_gravar_loja` | `src-tauri/src/adocao.rs:408`; registro `src-tauri/src/lib.rs:2604` | `desk/src/study-data/adopt-package.cjs:33` | Gravação exposta no porte; fiel grava na adoção. |
| `casca_adocao_confirmar` | `src-tauri/src/adocao.rs:414`; registro `src-tauri/src/lib.rs:2605` | `desk/src/study-data/adopt-package.cjs:65` | Porte separa confirmação; fiel confirma na importação. |
| `casca_adocao_desfazer` | `src-tauri/src/adocao.rs:421`; registro `src-tauri/src/lib.rs:2606` | `desk/src/study-data/adopt-package.cjs:68` | Porte separa rollback; fiel recupera no host. |
| `casca_adocao_ler_loja_pacote` | `src-tauri/src/adocao.rs:428`; registro `src-tauri/src/lib.rs:2607` | `desk/src/study-data/adopt-package.cjs:42` | Porte recebe destino/nome; fiel usa resultado da importação. |
| `casca_adocao_conversa_dentro` | `src-tauri/src/adocao.rs:433`; registro `src-tauri/src/lib.rs:2608` | `desk/src/study-data/adopt-package.cjs:59` | Porte expõe teste de contenção; fiel percorre arquivos da importação. |
| `casca_adocao_ler_conversa_pacote` | `src-tauri/src/adocao.rs:438`; registro `src-tauri/src/lib.rs:2609` | `desk/src/study-data/adopt-package.cjs:59` | Porte recebe destino/arquivo; fiel lê na importação. |
| `casca_adocao_criar_conversa` | `src-tauri/src/adocao.rs:443`; registro `src-tauri/src/lib.rs:2610` | `desk/src/study-data/adopt-package.cjs:59` | Porte expõe criação crua; fiel materializa no host. |
| `casca_adocao_resolver_caminho` | `src-tauri/src/adocao.rs:449`; registro `src-tauri/src/lib.rs:2611` | sem equivalente | Resolução lexical exposta por IPC. |
| `casca_adocao_eh_absoluto` | `src-tauri/src/adocao.rs:454`; registro `src-tauri/src/lib.rs:2612` | sem equivalente | Consulta lexical exposta por IPC. |
| `casca_adocao_dentro_raizes` | `src-tauri/src/adocao.rs:459`; registro `src-tauri/src/lib.rs:2613` | sem equivalente | Consulta de contenção com raízes fornecidas. |
| `casca_ambitus_responder` | `src-tauri/src/ambitus.rs:342`; registro `src-tauri/src/lib.rs:2614` | `desk/ambitus-bridge-host.cjs:397–410` | Porte expõe resposta da ponte; fiel trata no host. |
| `casca_ambitus_identidade` | `src-tauri/src/ambitus.rs:360`; registro `src-tauri/src/lib.rs:2615` | `desk/preload.cjs:377` (`ambitus-ink-status`) | Porte recebe identidade por IPC; fiel a vincula ao host. |
| `casca_ambitus_pronto` | `src-tauri/src/ambitus.rs:369`; registro `src-tauri/src/lib.rs:2616` | `desk/ambitus-bridge-host.cjs:448–456` | Prontidão separada no porte; fiel hospeda ponte no main. |
| `casca_xournal_versao` | `src-tauri/src/sobre.rs:258`; registro `src-tauri/src/lib.rs:2617` | `desk/components.cjs:166` | Porte recebe alvo; fiel deriva alvo no host. |
| `casca_opencode_fatos` | `src-tauri/src/sobre.rs:284`; registro `src-tauri/src/lib.rs:2618` | `desk/update-host.cjs:400` (`components`) | Fatos expostos separadamente no porte. |
| `casca_xournal_ultima_pagina` | `src-tauri/src/sobre.rs:575`; registro `src-tauri/src/lib.rs:2619` | `desk/preload.cjs:538` (`notebook-page-read`) | Consulta última captura; fiel medeia leitura da página. |
| `casca_xournal_ultima_json` | `src-tauri/src/sobre.rs:581`; registro `src-tauri/src/lib.rs:2620` | `desk/ambitus-bridge-host.cjs:397–410` | Metadados expostos separadamente; fiel mantém no host. |

### Capabilities, permissões e escopos

| Item | Porte | 1.5.3 | Delta e veredito |
|---|---|---|---|
| Capability `default` | `src-tauri/capabilities/default.json:3` | `desk/preload.cjs:612–628`; `desk/sidechat-window-host.cjs:118–150` | Atribui somente escuta e cancelamento de escuta à principal e à lateral, sem filtro de nome na capability; a fiel expõe canais escolhidos. |
| Capability `barra-titulo` | `src-tauri/capabilities/barra-titulo.json:3–10` | `desk/main.cjs:181`; `desk/title-bar-host.cjs:60–73` | Só principal, só Linux/Windows; fiel combina controles nativos e eventos do host. |
| `core:event:allow-listen` | `src-tauri/capabilities/default.json:10` | `desk/preload.cjs:612–623` | Fiel não expõe listener genérico; o porte concede inscrição na API de eventos. |
| `core:event:allow-unlisten` | `src-tauri/capabilities/default.json:11` | `desk/preload.cjs:490–495` | No porte remove a própria inscrição via API; Electron oferece cancelamento de inscrições selecionadas. |
| `core:window:allow-start-dragging` | `src-tauri/capabilities/barra-titulo.json:8` | `desk/main.cjs:181`; `desk/src/title-bar.mjs:45` | Permissão específica de arrasto do porte para a barra própria; na fiel o comportamento é do chrome nativo. |
| `core:window:allow-internal-toggle-maximize` | `src-tauri/capabilities/barra-titulo.json:9` | `desk/main.cjs:181` | Permissão de maximizar da barra própria; sem canal genérico equivalente na fiel. |
| ACL dos comandos próprios | `src-tauri/build.rs:1–3`; `src-tauri/src/lib.rs:2418–2621` | `desk/src/ipc-registrar.mts:56–84` | Sem manifesto próprio de ACL de comandos no porte; a fiel verifica o remetente no registrar por padrão. As allowances do core não são uma ACL desses 202 comandos. |
| Injeção JS e bridge | `src-tauri/tauri.conf.json:13` | `desk/main.cjs:181`; `desk/preload.cjs:628` | API global do Tauri contra API nomeada do preload isolado. Não demonstra que subframes remotos tenham IPC. |
| Escopo da janela principal | `src-tauri/tauri.conf.json:14–23`; `src-tauri/capabilities/default.json:5–7`; `src-tauri/capabilities/barra-titulo.json:5–6` | `desk/main.cjs:181,204–209` | Principal recebe escuta e, em Linux/Windows, os controles da barra; a fiel cria a principal com sandbox/preload e guardas de sessão. |
| Escopo `mesa-sidechat` | `src-tauri/src/janela.rs:260,343–355`; `src-tauri/capabilities/default.json:5–7` | `desk/sidechat-window-host.cjs:118–150,181–195` | Lateral só recebe a capability de eventos; o ciclo da fiel é mediado pelo main, com popup nomeado e bloqueio de navegação. |
| Escopo `summa-mesa-impressao` | `src-tauri/src/impressao.rs:20,118` | `desk/src/boot-host.mts:320–323` | Janela auxiliar, fora das duas capabilities; a fiel cria janela PDF com preload próprio. |
| Escopo `summa-material-impressao` | `src-tauri/src/material_pdf.rs:13,997–1004,1478–1485` | `desk/src/boot-host.mts:294–309` | Janela auxiliar fora das duas capabilities; a fiel também isola a prévia e bloqueia popups/navegação. |
| Armazenamento WebView por perfil | `src-tauri/src/isolamento_webview.rs:64–78,103–134` | `desk/main.cjs:181`; `desk/geogebra-host.cjs:122` | Override por base sintética no porte; a fiel isola também GeoGebra em partição dedicada. Não é uma ACL de IPC. |
| Escopo `remote` de capabilities | `src-tauri/capabilities/default.json:1–13`; `src-tauri/capabilities/barra-titulo.json:1–11` | `desk/src/ipc-registrar.mts:56–84` | Nenhum `remote.urls` declarado; a regra de origem/remetente da fiel não é uma capability Tauri. |
| Plugins: filesystem, shell, opener, HTTP, updater e emissão de eventos do core | `src-tauri/capabilities/default.json:9–12`; `src-tauri/capabilities/barra-titulo.json:7–10` | `desk/preload.cjs:321–628` | Não concedidos pelas capabilities; operações Rust específicas continuam existentes. |
| Protocolo `mesa-ggb` | `src-tauri/src/lib.rs:2195–2197`; `src-tauri/src/ggb.rs:271` | `desk/main.cjs:68–69`; `desk/ggb-pack-protocol.cjs:54–84` | Serve página/pack, não filesystem genérico; a fiel instala o protocolo na sessão GeoGebra. |
| Protocolo `mesa-activity` | `src-tauri/src/lib.rs:2198–2200`; `src-tauri/src/estudo.rs:1107` | `desk/main.cjs:68–69,204`; `desk/activity-protocol.cjs:143–190` | Documentos por revisão; o registro é global no builder Tauri, em sessões escolhidas na fiel. |
| Protocolo de assets embutidos | `src-tauri/tauri.conf.json:8–10`; `src-tauri/src/lib.rs:2195–2200` | `desk/main.cjs:181`; `desk/file-guard.cjs:123–153` | O app serve o bundle local pelo WebView; Electron usa recursos `file:` com guarda de sessão. O devUrl HTTP é loopback de desenvolvimento, não abertura de navegador. |
| `assetProtocol` | `src-tauri/tauri.conf.json:24–26` | sem equivalente direto; `desk/file-guard.cjs:123–153` para `file:` | Não habilitado na configuração e sem escopo de filesystem declarado; não confundir com protocolos próprios ou com a autorização dentro de IPCs Rust. |
| CSP configurada no host | `src-tauri/tauri.conf.json:24–26` | `desk/index.html:8` | `csp: null` no host do porte; políticas efetivas dos documentos abaixo não equivalem a um cabeçalho global. |
| CSP do bootstrap | `index.html:9`; `src/main.js:20–39` | `desk/index.html:8` | Mais ampla até a troca de documento; fiel parte diretamente de uma CSP restritiva. |
| CSP da casca | `casca.html:8` | `desk/index.html:8` | Meta limita scripts, conexões, imagens, workers e frames; não cobre a página inicial nem substitui controles nativos. |
| CSP de geração de PDF | `material-print.html:9` | `desk/src/boot-host.mts:294–309` | Meta restritiva no documento de impressão; fiel isola a sessão de prévia e bloqueia permissões e navegação. |
| CSP da atividade | `casca-real/cartao-atividades-shim.mjs:378–392,421` | `desk/activity-protocol.cjs:143–190` | CSP do documento gerado no porte; a fiel serve o documento pelo protocolo de atividade. |
| Iframe da atividade | `casca-real/src/activity-frame.mjs:159–166,326,349` | `desk/src/activity-frame.mjs:159–166,326,349` | Mesmo iframe sandbox `allow-scripts`, sem `allow-same-origin`; guarda associa mensagem à atividade/revisão. |
| GeoGebra offline | `casca-real/ggb-quadro.mjs:91–94,225–263`; `public/ggb.html:20–42` | `desk/geogebra-host.cjs:113–127,144–155` | Origem própria via pack; fiel usa WebContentsView em sessão separada com filtro de rede. |
| GeoGebra online | `casca-real/ggb-quadro.mjs:91–94,225–263`; `public/ggb.html:27–108,154` | `desk/geogebra-host.cjs:113–127,144–155` | Iframe local da mesma origem sem sandbox e filtros no documento; fiel usa view/sessão isoladas. |
| Navegação e popups | `src-tauri/src/lib.rs:2184–2200`; `src-tauri/src/janela.rs:343–355`; `public/ggb.html:221–255` | `desk/main.cjs:204–209`; `desk/sidechat-window-host.cjs:145–150,181–195`; `desk/web-guards.cjs:59–72` | Não identificada guarda nativa geral equivalente no porte; a ponte do GeoGebra trata seu próprio documento. |
| Permissões de página | `src-tauri/tauri.conf.json:12–26`; `src-tauri/src/janela.rs:343–355` | `desk/main.cjs:206`; `desk/web-guards.cjs:12–25` | Fiel tem allowlist de Electron para `clipboard-sanitized-write`; não identificada configuração geral equivalente no porte. |
| Escopo de rede do atualizador | `src-tauri/tauri.updater.conf.json:1–11`; `src-tauri/tauri.updater-teste.conf.json:2–9` | `desk/update-host.cjs:331–349` | Overlay HTTP apenas de teste em loopback; não é link de navegador nem endpoint de distribuição. |

## Paridade de abertura de links externos

Busca na tag `v1.5.3`: `shell.openExternal`, `openExternalLink`, chamadas `openExternal` (inclusive opcionais), registro `open-external`, popups e navegação. A tabela separa as saídas ao navegador/ao SO; `shell.openPath` e `showItemInFolder`, downloads, redirecionamentos já no navegador, iframe interno e processos auxiliares não são uma chamada do app para abrir um link HTTP externo.

| Origem | 1.5.3 | Porte | HTTP não-TLS |
|---|---|---|---|
| Gate genérico do bridge | `desk/preload.cjs:584`; `desk/update-host.cjs:430–433`; `desk/src/open-external-host.mts:86–109` | `casca-real/config-metodos.mjs:770–786`; `src-tauri/src/janela.rs:1139–1151` | Ambos rejeitam texto que não comece por `https://`; nem mesmo o modo de teste da fiel contorna a verificação de esquema. |
| Conversas/Markdown e mensagens do Tutor | `desk/src/chat/message-links.mjs:38–61` → gate genérico | `casca-real/src/chat/message-links.mjs:38–61` → mesmo esquema no shim/Rust | HTTP não chega à abertura na fiel. |
| Links dentro de atividades | `desk/src/activity-frame.mjs:136–139` → gate genérico | `casca-real/src/activity-frame.mjs:136–139` → gate genérico | HTTP não chega à abertura na fiel. |
| Sobre/componentes/release | `desk/src/about-update.mjs:107,126`; `desk/src/open-external-host.mts:19–43,99–105` | `casca-real/src/about-update.mjs:107,126` → gate genérico | Os destinos conhecidos são HTTPS; uma URL dinâmica HTTP também é rejeitada. |
| Ajuda do OpenCode na primeira abertura, Go e console do provedor | `desk/src/setup/first-run.mjs:75`; `desk/src/release-notes-ui.mjs:17,79`; `desk/opencode-host.cjs:39,308` | Renderer vendored nos mesmos trechos; `casca-real/provedores-shim.mjs:434–436` para o console | Documentação e cadastro passam pelo gate genérico; o console usa URL fixa HTTPS pelo host. |
| GeoGebra, popup/link | `desk/geogebra-host.cjs:127`; `desk/web-guards.cjs:28–35,59–72` | `public/ggb.html:221–255`; `casca-real/shim-boot.mjs:3571–3590` | O guard da fiel só entrega HTTPS confirmado ao shell. O porte também recusa HTTP no applet. Navegação dentro do applet não é abertura externa. |
| Caderno → Obsidian/nota local | `desk/src/notebook-notes.mjs:168`; `desk/src/open-external-host.mts:86–88`; `desk/course-notes-host.cjs:35–48` | `casca-real/config-metodos.mjs:772–780`; `casca-real/estudo-shim.mjs:1876`; `src-tauri/src/estudo.rs:831` | `obsidian:` é separado; fallback local, não HTTP e não passa pelo gate HTTPS. |
| Diagnóstico → abrir formulário de issue | `desk/triage-host.cjs:48–53` | sem equivalente de host identificado no porte (interface vendored em `casca-real/src/triage.mjs:119`) | A fiel valida apenas o formulário HTTPS do repositório. A ausência desse host no porte não é regressão de bloqueio HTTP. Nenhuma issue foi aberta. |
| OAuth inicial e reabertura | `desk/opencode-providers-host.cjs:148–157,169–172,260–264` → `desk/main.cjs:340–341,368–370`; `desk/src/opencode-providers-state.mjs:63–69,282–296` | `casca-real/provedores-shim.mjs:495–505,565–575` → `src-tauri/src/tutor.rs:51–106,505–542` → `src-tauri/src/abrir_so.rs:11–47` | Única exceção HTTP externa na fiel. O porte mantém a URL HTTP(S) retornada pelo OpenCode no host, por instância/tentativa, fora do gate genérico; o renderer não fornece URL ao comando que a abre. |

**Regressão encontrada e corrigida na rodada 4.** No fluxo inicial, `normalizeAttempt` da fiel trata o ID da resposta como texto opaco; só a reabertura aplica `ATTEMPT_RE`. A versão anterior do porte aplicava o filtro da reabertura já ao registrar a resposta e não abria HTTP para um ID sintético com ponto/espaço. Confirmei com os hosts JS da própria 1.5.3, usando `fetchImpl` e `openExternal` injetados (sem rede ou navegador): `v1.5.3: HTTP genérico rejeitado; OAuth inicial abriu; reabertura com ID fora do formato rejeitada.` O teste Rust `oauth_abre_http_no_inicio_com_id_opaco_retornado_pelo_provedor` antes falhou com `left: None`, `right: Some("http://example.test/oauth")`. O host agora normaliza o ID da resposta para a mesma chave do renderer e autoriza apenas a primeira abertura quando o ID não é elegível para reabrir; mantém a associação à resposta do provedor e o prazo de 15 minutos. O limite HTTPS para links genéricos não mudou.

**Veredito:** não foi identificado outro caminho na 1.5.3 que entregue HTTP ao navegador. O caso OAuth encontrado é coberto no host e o app continua bloqueando HTTP genérico. Isso não comprova a entrega nativa do navegador em cada SO nem uma equivalência de todas as políticas dos WebViews.

## Correções e regressões da rodada 3

1. **`360fea3e` — abrir log.** A raiz da leitura e escrita era controlada pelo parâmetro IPC em `src-tauri/src/desklog.rs:565–582` na base. Agora o comando sem argumentos chama `crate::dir_casca()` (`desklog.rs:577`); o shim manda `{}` (`casca-real/config-metodos.mjs:826–829`) e a casca foi regenerada. A versão legível e a abertura no editor continuam. Antes, `node --test tests/casca-b9.test.mjs` retornou `not ok 1 - openLog chama casca_abrir_log sem informar uma pasta ao host`: esperava `{}`, recebeu `dirCasca: '/tmp/casca-teste-b9'`. Depois: `# tests 11`, `# pass 11`, `# fail 0`. Cargo aprovou `abrir_log_nao_recebe_raiz_e_grava_so_na_pasta_do_log` e `gravar_log_legivel_em_pasta_vazia_e_com_destino_invalido`.
2. **`e56da1a4` — links externos.** A validação de esquema genérica e o OAuth compartilhavam o mesmo IPC permissivo (`src-tauri/src/janela.rs:1139–1153` na base). O prefixo genérico agora é exatamente `https://`, sensível a maiúsculas como na fiel (`janela.rs:1139–1151`, `casca-real/config-metodos.mjs:770–786`). Para não retirar o OAuth HTTP da 1.5.3, a abertura/reabertura de OAuth usa o ID de uma tentativa retornada pelo OpenCode, nunca uma URL fornecida pelo renderer. O host forma a requisição de início e guarda a URL HTTP(S) por tentativa e instância do processo, com validade de 15 min (`src-tauri/src/tutor.rs:43–85,483–520`, `src-tauri/src/lib.rs:2444–2445`, `casca-real/provedores-shim.mjs:495–505,565–575`, `casca-real/shim-boot.mjs:3636–3640`). A casca foi regenerada; a segunda geração informou `shim inalterado`.

   Antes, `cargo test --locked --lib externo_generico_recusa_esquemas_que_a_fiel_nao_abre` falhou com `esquemas extras: ["http://example.test/", "mailto:aluno@example.test"]` e `test result: FAILED. 0 passed; 1 failed`. Depois, `cargo test --locked --lib externo` retornou `6 passed; 0 failed`. O teste Rust de OAuth retornou `1 passed; 0 failed`, cobrindo HTTP, HTTPS, tentativa ausente/expirada e URL inválida. A suíte Node focada (`casca-logs-provedores`, `casca-b11-r7-linkconfirm` e `casca-b9`) retornou `# tests 52`, `# pass 52`, `# fail 0`; inclui abrir e reabrir OAuth HTTP pelo ID.

## Verificação da rodada 4

Linux, com Node 22.24.0, Bun 1.4.2, Bend pinado no `9e8d7b79` e WebKitGTK 4.1:

| Comando | Saída |
|---|---|
| `npm test` | `# tests 2253`; `# pass 2248`; `# fail 0`; `# cancelled 0`; `# skipped 5`. |
| `npm run check` | `check: sintaxe ok em 731 arquivos.`; `guarda-sementes: ok` (57 entradas na allowlist, 205 declarações). |
| `npm run verify:fidelidade` | `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run test:parity` | `test:parity: 3 verificadores de paridade ok.` |
| `REQUIRE_BEND=1 npm run test:proof` | `ALL PROOFS CHECK`; `test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).` |
| `npm run test:tear` | `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)` |
| `cargo test --locked` | `test tutor::test_tutor::oauth_abre_http_no_inicio_com_id_opaco_retornado_pelo_provedor ... ok`; `test result: ok. 582 passed; 0 failed; 2 ignored; 0 measured; 0 filtered out` (lib; main e doctests com 0 testes). |

A primeira execução Rust não herdou o Node do nvm: `574 passed; 7 failed`, com falhas ao iniciar o OpenCode falso. Bend/Bun também estavam instalados, fora do PATH inicial; a primeira execução de provas pulou o Bend e o tear não encontrou o Bun. Depois de carregar a toolchain, os resultados válidos são os da tabela.

O PDF.js emite `Warning: Cannot load "@napi-rs/canvas" package` no fixture de busca, que copia o PDF.js para fora da árvore de dependências (`tests/ajuda-busca-corpus-fiel.mjs:152–156`). O módulo carrega a partir do diretório do porte; o aviso do fixture não reprovou a suíte e esta rodada não valida renderização de PDFs.

CI do código final: [run 50653658717](https://github.com/FariaDev/Experimentos/actions/runs/50653658717), para `e3dd82d6`. Os harnesses `test:janela` e `test:atualizador` do `DEVIN.md` não foram executados no Linux: dependem respectivamente dos scripts Swift de captura/gestos e de bundles assinados `darwin-aarch64`. Não houve validação nativa no navegador no Linux, macOS ou Windows. Não foram executados testes de ataque.

### Reprodução pendente em macOS e Windows

Use Node 22, Bun 1.4.2 e Rust estável. Prepare um checkout Bend no commit `9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad` e aplique nele `git -C "<checkout-bend-9e8d7b79>" apply "<Experimentos>/summa-nativo/tauri/scripts/provas-bend/bend-windows-path.patch"`. Execute em Bash (Git Bash no Windows; troque `npm` por `npm.cmd` se o shim não funcionar). O [workflow](../../.github/workflows/summa-nativo-tauri-builds.yml) registra os pré-requisitos nativos e a configuração do perfil de testes do CI.

```bash
git fetch origin devin/fix-seguranca
git switch --detach FETCH_HEAD
cd summa-nativo/tauri
npm ci
npm test
npm run check
npm run verify:fidelidade
npm run test:parity
npm run test:tear
REQUIRE_BEND=1 BEND_BIN="<checkout-bend-9e8d7b79>/bend2/main.ts" npm run test:proof
npx tauri build --debug --no-bundle
(
  cd src-tauri
  unset SUMMA_NATIVO_CASCA_DIR
  export CARGO_HOME="${CARGO_HOME:-$HOME/.cargo}" RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.rustup}"
  HOST_DIR="$(mktemp -d)"
  if [ -n "${WINDIR:-}" ]; then HOST_DIR="$(cygpath -m "$HOST_DIR")"; fi
  export HOME="$HOST_DIR" USERPROFILE="$HOST_DIR"
  export APPDATA="$HOST_DIR/AppData/Roaming" LOCALAPPDATA="$HOST_DIR/AppData/Local"
  export XDG_CONFIG_HOME="$HOST_DIR/.config" XDG_DATA_HOME="$HOST_DIR/.local/share"
  cargo test --locked --release --features tauri/custom-protocol
)
```

Para a prova nativa, compare as duas janelas com dados e runtimes sintéticos, tanto WKWebView/macOS quanto WebView2/Windows:

1. Numa área de prova isolada, coloque lado a lado a 1.5.3 e o porte debug. Use `LEARNING_DESK_RUNTIME` e `SUMMA_NATIVO_CASCA_DIR` apontando a pastas sintéticas distintas; não use `DESK_TEST=1` para provar o navegador da fiel, pois nesse modo `desk/main.cjs:340–345` intercepta a abertura.
2. Use links em conteúdo sintético: `http://127.0.0.1:8765/generico` (não deve abrir nem enviar pedido) e um HTTPS sintético (deve abrir só após confirmar em Markdown/Tutor; Cancelar não deve abrir). Registre resultado da ação no navegador, não apenas sucesso do IPC. No Obsidian, confirme que abrir nota sintética ou seu fallback local segue separado, se o app estiver disponível.
3. Use os fakes `desk/tests/fake-opencode.mjs` e `testes-fakes/fake-opencode.mjs` em cópias externas acompanhadas de `fake-opencode-catalog.mjs`. No retorno sintético de OAuth troque a URL fixa HTTPS por `http://127.0.0.1:8765/oauth`, inicie o servidor de observação local com `python3 -m http.server 8765 --bind 127.0.0.1` (ou `py -m http.server 8765 --bind 127.0.0.1` no Windows) e mantenha a tentativa pendente com `FAKE_OPENCODE_OAUTH=pending`. No porte, use `SUMMA_NATIVO_TUTOR_FAKE=1` e o caminho do `.mjs` em `SUMMA_NATIVO_FAKE_OPENCODE`. Na fiel, aponte `LEARNING_DESK_OPENCODE` ao `.mjs` com permissão de execução no macOS (`chmod +x`), ou a um `.cmd` com `@node "%~dp0fake-opencode.mjs" %*` no Windows (`desk/src/win-cmd-spawn.cjs:48–62`). Em Provedores, inicie OAuth e use Reabrir. Com ID convencional, os dois cliques devem disparar `GET /oauth`; repita com o ID sintético `con.1 local` na resposta e confirme que só o início abre. Nenhuma conta, credencial ou endpoint real é necessária. Registre o SHA, o motor do WebView e os pedidos observados, sem dados pessoais.
