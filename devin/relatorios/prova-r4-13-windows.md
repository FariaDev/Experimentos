# Rodada 4 — tarefa 13 — Windows

**Estado: parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). Referência: release Windows `v1.5.3` de FariaDev/summa, somente leitura. VM Windows Server 2022.

| Critério | Evidência desta rodada |
| --- | --- |
| L1148 — Configurações inteiras, nos dois temas, com o mesmo tamanho de janela | 10 pares por tema nas seis seções, com rolagem até o fim nas quatro seções longas. Nenhum par pixel-idêntico. Legenda clássica Win32 do porte medida; falta medida DOM da rolagem clássica do porte. Amostra de navegação com NVDA executada. |
| L1148 — Salvar provedores pela interface | OpenAI, nos dois temas: ambos gravaram a chave sintética no armazenamento do fake persistente e mostraram “Conectado” após reiniciar. Com o fake original, em memória, só a 1.5.3 manteve “Conectado” logo após a submissão no claro; não é prova de perda com o OpenCode real. |
| L1177 — Todos os atalhos da 1.5.3, incluindo Shift e Alt, conflito e persistência no editor | Cinco pares por tema para Guia e editor. Remapeamento acionou Configurações após reinício nos dois apps e temas. Menu pareado nos dois temas. Tabelas no claro e no escuro, com sondas em PDFs carregados, Tutor ocupado, captura global, nove matérias e ABNT2; catálogo completo não comprovado. |

Consulta inicial: `summa-nativo/fase-1/{ESTADO,PARIDADE,DEVIN}.md`, resumos das três rodadas, provas anteriores de paridade visual e atalhos Windows. O plano `orq5/plano-reabertos-20-12.md` não está no topo testado. As provas anteriores não substituem a recaptura neste SHA. Nenhum item de paridade foi alterado.

## Ambiente e medidas

NSIS oficial `Summa-Setup-1.5.3.exe`, SHA-256 `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`; pacote declara `1.5.3`, Electron `45.6.1`. Perfis independentes por tema via `isolamento-captura.mjs`; marcador “Estudo sintético R4-13” conferido antes de cada captura, sem material real e com Tutor desligado. Janela em primeiro plano confirmada por `GetForegroundWindow`, recorte DWM em `(48,49)` com tamanho externo de **1200×820 px**, viewport **1198×819 CSS px** e DPR 1.

[Capturas, mapas de diferença e metadados da referência](prova-r4-13-windows/). O porte Tauri debug registrou o mesmo frame de 1200×820 e viewport de 1198×819 via UI Automation nos dois temas. Na 1.5.3, a área de conteúdo rolável mede 755 CSS px de altura; Leitores, Recursos, Aparência e Pastas mostram barra clássica de 10 CSS px. Os conteúdos medem 898, 876, 1057 e 798 CSS px, com deslocamentos finais de 143, 121, 302 e 43 px, respectivamente, iguais nos dois temas. A rolagem no porte foi até os extremos com a roda física; não foi coletada a geometria DOM equivalente.

### Barra de título clássica no porte

Com `SUMMA_SYSTEM_TITLEBAR=1`, o log dos dois temas confirmou `[casca-barra] modo=system (barra do SO mantida)` (`summa-nativo/tauri/src-tauri/src/barra_titulo.rs:114–116,253–255`). Mesmo frame DWM `(48,49)–(1248,869)`, 1200×820 px @1×. `GetTitleBarInfo` retornou `(71,57)–(1247,80)`: **23 px** para o retângulo acessível da legenda. O cliente começa em `(49,80)`, a **31 px** do topo do frame, com viewport **1198×788 px** em [claro](prova-r4-13-windows/porte-claro-classic-titlebar.png) e [escuro](prova-r4-13-windows/porte-escuro-classic-titlebar.png). No [overlay padrão claro](prova-r4-13-windows/porte-claro-titlebar.png) o cliente começa em `(49,49)` e mede **1198×819 px**. Estes 31 px adicionais de faixa fora do cliente não são largura de barra de rolagem; os pares de Configurações acima foram capturados no overlay padrão.

### Amostra com NVDA

O Chocolatey instalou NVDA **2026.3**. No tema claro, abri Configurações pelo gesto remapeado, naveguei com Tab e Shift+Tab e entrei em Aparência e Pastas. Nos dois apps, UIA mediu a mesma sequência de foco para a amostra; a saída de fala do NVDA incluiu “Configurações, dialog”, “Seções das configurações, navigation landmark”, “Buscar, edit”, “Matérias, button, current page”, “Aparência e avisos, region”, “Pastas e programas, region” e “Pasta do vault / dados Escolher, edit”. Isso verifica anúncio e foco nessa sequência, não todos os controles nem o tema escuro.

## Comparação pixel a pixel

Cada imagem RGB tem 984.000 pixels. Um pixel conta como diferente se pelo menos um dos três canais difere. A tabela mostra a contagem e o percentual sobre o frame inteiro, incluindo a moldura, sem realinhamento nem limiar. Nos arquivos `diff-*`, pixels diferentes aparecem em vermelho sobre a referência escurecida. Nenhum destes pares é prova de identidade visual.

| Estado | Claro: pixels diferentes | Escuro: pixels diferentes |
| --- | ---: | ---: |
| Matérias | 10.110 (1,027439%) | 10.116 (1,028049%) |
| Leitores | 37.566 (3,817683%) | 37.586 (3,819715%) |
| Leitores, fim da rolagem | 37.654 (3,826626%) | 37.662 (3,827439%) |
| Abas | 23.228 (2,360569%) | 23.257 (2,363516%) |
| Recursos | 56.169 (5,708232%) | 56.244 (5,715854%) |
| Recursos, fim da rolagem | 65.160 (6,621951%) | 65.234 (6,629472%) |
| Aparência | 60.381 (6,136280%) | 60.367 (6,134858%) |
| Aparência, fim da rolagem | 54.426 (5,531098%) | 54.438 (5,532317%) |
| Pastas | 61.215 (6,221037%) | 61.259 (6,225508%) |
| Pastas, fim da rolagem | 59.627 (6,059654%) | 59.649 (6,061890%) |
| Guia | 41.582 (4,225813%) | 39.614 (4,025813%) |
| Editor | 134.752 (13,694309%) | 165.637 (16,833028%) |
| Editor, gravação | 162.246 (16,488415%) | 193.140 (19,628049%) |
| Editor, remapeamento com Shift+Alt | 147.526 (14,992480%) | 178.427 (18,132825%) |
| Editor, tentativa de conflito | 159.995 (16,259654%) | 192.498 (19,562805%) |

## Gravação de provedor pela interface

Em perfis separados dos pares de Configurações, habilitei o Tutor e usei o OpenCode falso do repositório com uma chave sintética. Nos dois apps, em Pastas, abri “Usar uma chave de API” do OpenAI, digitei a chave e enviei com Enter. Ambos registraram `GET /api/integration`, `POST /api/integration/openai/connect/key`, outro `GET /api/integration` e “login openai por chave: completo”. A [1.5.3 mostrou Conectado](prova-r4-13-windows/fiel-claro-provedor-conectado.png); o [porte mostrou Não conectado](prova-r4-13-windows/porte-claro-provedor-nao-conectado.png), e a espera por “Conectado” expirou.

**Causa no ensaio original.** Ambos os caminhos fazem POST e religam o Tutor após sucesso (porte: `summa-nativo/tauri/casca-real/provedores-shim.mjs:475–491`; referência: `desk/opencode-providers-host.cjs:161–181` no tag `v1.5.3`). O porte chama `casca_tutor_parar` em `casca-real/shim-boot.mjs:1073–1087`; `src-tauri/src/tutor.rs:102–119` limpa o servidor, acionando o encerramento do filho em `src-tauri/src/opencode_processo.rs:207–225`. A 1.5.3 chama `stopBridge` (`desk/tutor-relink.cjs:15–24`); ele libera a ponte (`desk/tutor-bridge-host.cjs:104–121`), mas `openCodeTutor.release` só esquece chamadas (`desk/opencode-tutor-host.cjs:277–282`), e `acquireAuth` reutiliza o servidor vivo (`desk/src/agents/opencode-serve-owner.cjs:371–388`). No ensaio, o fake iniciou uma vez na 1.5.3 e duas no porte. Seu POST só altera `connections` em memória, e o GET lê esse objeto (`summa-nativo/tauri/testes-fakes/fake-opencode.mjs:301,1023–1037`), por isso a segunda instância do porte não viu a conexão.

**Contraprova com persistência habilitada no fixture:** sem modificar os apps, usei perfis novos e um wrapper externo do mesmo fake. Ao aceitar o POST, o fake gravou atomicamente a credencial sintética e seu estado no `synthetic-provider-config.json` do perfil; cada novo processo do fake leu as conexões desse arquivo usando `FAKE_OPENCODE_SEED` (`fake-opencode.mjs:1208–1218,1314`). Após uma única submissão por Enter em cada app, ambos mostraram “Conectado”. Fechei e relancei os apps; sem redigitar, [a 1.5.3](prova-r4-13-windows/fiel-claro-provedor-persistido.png) e [o porte](prova-r4-13-windows/porte-claro-provedor-persistido.png) voltaram a mostrar “Conectado”. Cada log ficou com 1 POST de chave e 3 GETs de integração; no total iniciaram duas instâncias do fake na referência e três no porte. O arquivo separado de cada perfil continha o mesmo valor sintético submetido; extrato redigido:

```json
{
  "connections": {
    "openai": [
      {"type": "credential", "id": "cred_openai_key", "label": "API key", "method": "key"}
    ]
  },
  "syntheticKey": "[REDACTED]"
}
```

No escuro, repeti a submissão por Enter em perfis novos: ambos mostraram “Conectado” e voltaram ao mesmo estado após reiniciar, sem redigitar. Também aqui cada perfil persistiu a chave sintética conferida (redigida no extrato acima), com 1 POST e 3 GETs de integração por app, duas instâncias do fake na 1.5.3 e três no porte.

| Estado “Conectado” após reinício | 1.5.3 | Porte | Pixels RGB diferentes (1200×820) |
|---|---|---|---:|
| Claro | [Captura](prova-r4-13-windows/fiel-claro-provedor-persistido.png) | [Captura](prova-r4-13-windows/porte-claro-provedor-persistido.png) | 55.311 (5,621%) |
| Escuro | [Captura](prova-r4-13-windows/fiel-escuro-provedor-persistido.png) | [Captura](prova-r4-13-windows/porte-escuro-provedor-persistido.png) | 113.944 (11,580%) |

Isso demonstra que os dois apps enviam a chave e recuperam o status após reiniciar quando o servidor persiste a conexão. O arquivo é do fixture, não o `config.json` do Summa nem o armazenamento de credenciais do OpenCode de produção; esse armazenamento e os demais provedores não foram provados neste ensaio.

## Atalhos

Gestos físicos (`SendInput`) nos dois apps e temas abriram Configurações com Ctrl+, e o Guia com Ctrl+/. No editor, foi digitado Ctrl+Alt+Shift+Y para Configurações e tentado Ctrl+K na mesma ação para exercitar conflito com “Buscar ações”. Após fechar e relançar o porte escuro no mesmo perfil, Ctrl+Alt+Shift+Y [abriu Configurações](prova-r4-13-windows/porte-escuro-remap-restart.png), confirmado pelo elemento `settings-title` via UI Automation. Na primeira tentativa equivalente na 1.5.3 escura, o combo não abriu Configurações, embora Ctrl+, ainda abrisse. Não foi possível repetir com a gravação confirmada imediatamente antes de fechar o app; não é uma prova conclusiva de falha de persistência na referência. Há uma captura isolada após pressionar Alt no porte escuro; não constitui prova pareada de menu. O inventário de gestos do relatório anterior de Windows não substitui a execução integral nesta rodada, incluindo as variantes de Shift, Alt/AltGr e os atalhos dependentes do foco em leitor, chat ou menu.

**Repetição controlada:** na [1.5.3 escura](prova-r4-13-windows/fiel-escuro-remap-record.png) e no [porte claro](prova-r4-13-windows/porte-claro-remap-record.png), o editor anunciou “Configurações agora é Ctrl+Alt+Shift+Y”. O gesto abriu Configurações antes de sair. Fechei cada processo, reabri o mesmo perfil isolado, confirmei que Configurações não estava aberto e pressionei só Ctrl+Alt+Shift+Y. O elemento `settings-title` apareceu na [1.5.3 escura](prova-r4-13-windows/fiel-escuro-remap-restart.png) e no [porte claro](prova-r4-13-windows/porte-claro-remap-restart.png). A repetição com gravação confirmada supera a tentativa inconclusiva anterior na referência escura.

A mesma repetição também passou na [1.5.3 clara](prova-r4-13-windows/fiel-claro-remap-restart.png), com [confirmação da gravação](prova-r4-13-windows/fiel-claro-remap-record.png).

### Menu nativo

Sem semente B.7, no frame de 1200×820: apertar e soltar Alt abriu o menu da 1.5.3, mas o porte não exibiu o popup ancorado. O botão do menu abriu o popup nos dois apps; ambos mostraram Summa, Editar, Estudar, Visualizar e Ajuda. A referência mostrou um menu arredondado e com linhas mais altas; o porte mostrou um retângulo mais largo e compacto. O raster inclui o relógio variável da sessão; os números não isolam o menu.

**Achado Windows — Alt sozinho:** a 1.5.3 instala `watchLoneAlt` em `desk/src/title-bar.mjs:75–80,131–148`, chama o IPC em `desk/preload.cjs:392` e pede `Menu.popup` em `desk/title-bar-host.cjs:66–73`. O porte também tem `watchLoneAlt` em `summa-nativo/tauri/casca-real/src/title-bar.mjs:75–80,131–148`; sua ponte chama `casca_barra_menu` em `casca-real/config-metodos.mjs:809–823`, que pede `popup_menu_at` em `src-tauri/src/barra_titulo.rs:340–357` (caminho que funcionou pelo botão). As capturas demonstram a divergência do gesto, não se a perda ocorreu na entrega do evento Alt ao WebView2 ou depois do listener.

| Gesto | Claro | Escuro |
| --- | --- | --- |
| Alt | [1.5.3](prova-r4-13-windows/fiel-claro-menu-alt.png) × [porte](prova-r4-13-windows/porte-claro-menu-alt.png): 17.434 pixels diferentes | [1.5.3](prova-r4-13-windows/fiel-escuro-menu-alt.png) × [porte](prova-r4-13-windows/porte-escuro-menu-alt.png): 32.888 |
| Botão Menu | [1.5.3](prova-r4-13-windows/fiel-claro-menu-button.png) × [porte](prova-r4-13-windows/porte-claro-menu-button.png): 30.193 | [1.5.3](prova-r4-13-windows/fiel-escuro-menu-button.png) × [porte](prova-r4-13-windows/porte-escuro-menu-button.png): 33.841 |

### Sondas do catálogo Windows

Enviei os gestos via `SendInput` para cada app em primeiro plano no tema claro. [Registros brutos da 1.5.3](prova-r4-13-windows/catalog-fiel-claro.json) e [do porte](prova-r4-13-windows/catalog-porte-claro.json): 42 sondas por app, com valores antes/depois de foco, janela, texto ou elemento UIA. Uma sonda inconclusiva não conta como paridade. A referência para o que ainda deve ser ensaiado é o catálogo de `desk/src/keys.mjs:20–67` e o [inventário Windows da rodada anterior](https://github.com/FariaDev/Experimentos/blob/devin/atalhos-windows/devin/relatorios/atalhos-windows.md), que também cita os contextos em que os handlers operam.

| Gesto e contexto | 1.5.3 | Porte |
| --- | --- | --- |
| Ctrl+, | Abriu Configurações | Abriu Configurações |
| Ctrl+/ | Abriu o Guia | Abriu o Guia |
| Ctrl+K | Focou o primeiro item da paleta | Mesmo foco |
| Ctrl+T | Abriu Configurações | Abriu Configurações |
| Ctrl+Shift+F | Abriu Busca de estudos, foco em `study-search-input` | Mesmo foco |
| Ctrl+Shift+N | Abriu Notas, foco em `study-note-note` | Mesmo foco |
| Ctrl+Shift+C (Mesa, sem app de escrita) | Foco permaneceu no composer; captura não provada | Foco em “Escolher outro programa…”; captura não provada |
| Ctrl+Shift+G (sem GeoGebra) | Sonda não detectou mudança de foco ou diálogo | Sonda não detectou mudança; começou em outro foco, não prova igualdade |
| Ctrl+Shift+M | Exterior Win32 1214×827 → 376×488 | 1214×827 → 376×488; origem 8 px mais à direita nesta sonda |
| Ctrl+Shift+E (Tutor desligado) | Sonda de retângulo externo e lista de campos não discriminou | Mesmo limite; sem conclusão sobre ampliação |
| Ctrl+\ | Composer passou de visível a oculto | Mesmo resultado |
| Ctrl+F (leitor sem PDF) | Foco em “Buscar em Enunciado” | Mesmo foco |
| Ctrl+F (composer) | Foco em `chat-find-input` | Mesmo foco |
| Ctrl+Shift+I (sem PDF) | Nenhum efeito relevante medido | Nenhum efeito relevante medido; inversão não testada |
| Ctrl+Shift+D | Sonda do retângulo falhou | Composer subiu 6 px, dimensões iguais |
| Ctrl+Tab | Título permaneceu “Estudo sintético R4-13” | Mesmo título; ordem completa não aferida |
| Ctrl+Shift+Tab | Título permaneceu “Estudo sintético R4-13” | Título mudou para “Livre” |
| Ctrl+1 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+2 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+3 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+4 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+5 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+6 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+7 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+8 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+9 | Título permaneceu “Estudo…” | Título permaneceu “Livre” |
| Ctrl+= | Sonda do retângulo falhou | Botão Menu ampliou de 28×29 a 34×34 |
| Ctrl++ | Sonda do retângulo falhou | Ampliou de 34×34 a 40×40 |
| Ctrl+- | Sonda do retângulo falhou | Reduziu de 40×40 a 34×34 |
| Ctrl+0 | Sonda do retângulo falhou | Voltou a 28×29 |
| Ctrl+Z (busca nos Ajustes) | `r4test` → `r4tes` | Igual |
| Ctrl+Y (busca nos Ajustes) | `r4tes` → `r4test` | Igual |
| Ctrl+X (seleção na busca) | Removeu a seleção | Igual |
| Ctrl+C (seleção na busca) | Ctrl+V subsequente reinseriu a seleção | Igual |
| Ctrl+V (fim da busca) | Duplicou `r4test` | Igual |
| Ctrl+A (busca) | Digitar `x` depois substituiu todo o campo | Igual |
| Shift+Tab no campo de busca dos Ajustes | Foco anterior em `settings-save` | Foco reportado em `RootWebArea` |
| Ctrl+R (Ajustes abertos) | Fechou Ajustes | Fechou Ajustes |
| F11 | Exterior Win32 1214×827 → 1600×1200 | Exterior não mudou |
| Shift+F10 | `GetMenu` não detectou menu anexo; popup não aferido | Mesmo limite |
| Tecla Menu | `GetMenu` não detectou menu anexo; popup não aferido | Mesmo limite |
| Alt | Abriu popup | Não abriu o popup equivalente; ver par acima |
| Alt+Shift | Foco registrado permaneceu no documento | Mesmo foco; mudança de layout do SO não aferida |
| Alt direito (tecla física equivalente; AltGr não comprovado em layout dedicado) | Foco permaneceu no documento | Foco passou a “Summa” |
| Alt+F4 | Fechou a janela sintética | Fechou a janela sintética |
| Alt+J, remapeado | Abriu Configurações no claro | Mesmo resultado |
| Alt+Shift+J, remapeado | Abriu Configurações no claro | Mesmo resultado |
| Ctrl+Shift+K, remapeado | Abriu Configurações no claro | Mesmo resultado |
| Esc durante gravação | Cancelou sem remover Ctrl+Shift+K | Mesmo resultado |
| Restaurar padrões no editor | Ctrl+Shift+K deixou de abrir Configurações; Ctrl+, voltou a abrir | Mesmo resultado |
| Ctrl+Alt+Shift+Y, remapeado | Abriu Ajustes depois do reinício nos dois temas | Mesmo resultado |
| Ctrl+K na gravação de Configurações | Captura do conflito no editor | Captura do conflito no editor |

**Sondas suplementares:** 21 gestos por app via teclas virtuais e inventário de abas via UIA ([1.5.3](prova-r4-13-windows/catalog-extra-fiel-claro.json), [porte](prova-r4-13-windows/catalog-extra-porte-claro.json)). Alt+F4 removeu o HWND nos dois apps. Nenhum popup Win32 da classe `#32768` foi encontrado após Shift+F10 ou Menu em ambos; essa sonda não detecta menus Chromium. Sem leitor PDF ativo, a sequência de zoom `Ctrl+=`, `Ctrl++`, `Ctrl+-`, `Ctrl+0` deixou o botão Menu em 28×29 px na referência e fez 28×29 → 34×34 → 40×40 → 34×34 → 28×29 no porte. Para Ctrl+Shift+E, o composer ficou com 346 px na referência e passou de 596 a 700 px no porte; a largura inicial não era pareada. Para Ctrl+Shift+D, a referência não variou o retângulo do composer na repetição e o porte o moveu 6 px para baixo (na primeira sonda, 6 px para cima).

Na repetição de remapeamento ([1.5.3](prova-r4-13-windows/catalog-remap-fiel-claro.json), [porte](prova-r4-13-windows/catalog-remap-porte-claro.json)), gravei cada variante separadamente e pressionei o gesto com o editor fechado. O resultado é a presença de `settings-title`; o texto de status não foi lido pela UIA. A persistência após reinício dessas três variantes individuais não foi medida (o ensaio de reinício acima é do Ctrl+Alt+Shift+Y).

Nas primeiras sondas de troca de abas, a UIA não mostrou as nove matérias como abas utilizáveis. Os títulos daquela sonda não provam que os atalhos numéricos falhem ou funcionem nesse contexto; a repetição com nove abas verificadas está abaixo. Ainda não houve reexecução completa dos gestos no chat lateral, GeoGebra aberto, seletor de modelos, Caderno, restauração individual do override, divisórias, paleta, menus/seletores, imagens, Livros, briefing de primeiro uso, rolagem e roteiro. Não foi demonstrado que esses ensaios sejam impossíveis nesta VM. Papéis exclusivos do macOS, como Cmd+Option+H, não são atalhos Windows. Nenhum resultado antigo foi contado como reexecução.

### Complemento: dois PDFs sintéticos, no claro e no escuro

Com os dois leitores abertos, usei PDFs de três páginas, com cinco ocorrências de “Exemplo” por página. Repeti os gestos enviados pelo Windows nos dois temas; os quatro registros são [1.5.3 claro](prova-r4-13-windows/context-fiel-claro.json), [porte claro](prova-r4-13-windows/context-porte-claro.json), [1.5.3 escuro](prova-r4-13-windows/context-fiel-escuro.json) e [porte escuro](prova-r4-13-windows/context-porte-escuro.json).

| Tecla | 1.5.3 claro / escuro | Porte claro / escuro |
|---|---|---|
| Ctrl+F — Enunciado | Foco em Buscar em Enunciado | Igual |
| Ctrl+F — Formulário | Foco em Buscar em Formulário & apoio | Igual |
| Enter — busca em cada leitor | `1/15` e depois `2/15` | Igual |
| Shift+Enter — busca em cada leitor | `2/15 → 1/15` | Igual |
| → — Enunciado e Formulário separadamente | Página 1 → 2 apenas no leitor focado | Igual |
| ← — Enunciado e Formulário separadamente | Página 2 → 1 apenas no leitor focado | Igual |
| Ctrl+Shift+I — ambos os leitores separadamente | Alterou o raster nos dois temas | Também alterou; contagens por leitor nos JSONs |
| Ctrl+= / Ctrl+- — ambos os leitores separadamente | Cada gesto alterou o raster nos dois temas | Também alterou; o raster não mede sozinho a geometria do zoom |

| Par com dois leitores | 1.5.3 | Porte | Pixels RGB diferentes (1200×820) |
|---|---|---|---:|
| Claro | [Captura](prova-r4-13-windows/fiel-claro-leitores.png) | [Captura](prova-r4-13-windows/porte-claro-leitores.png) | 9.961 (1,012%) |
| Escuro | [Captura](prova-r4-13-windows/fiel-escuro-leitores.png) | [Captura](prova-r4-13-windows/porte-escuro-leitores.png) | 9.958 (1,012%) |

### Repetição da tabela básica no escuro

42 IDs iguais aos da primeira tabela: [1.5.3](prova-r4-13-windows/catalog-fiel-escuro.json), [porte](prova-r4-13-windows/catalog-porte-escuro.json). Este ensaio partiu de perfis com PDFs e Tutor; alguns gestos encontraram foco ou diálogos diferentes. Não usei esses casos como prova de regressão ou equivalência. Onde a sonda inicial trazia “sem PDF”, os testes dedicados da seção anterior são a evidência para PDF realmente carregado.

| Tecla / contexto | 1.5.3 escuro | Porte escuro |
|---|---|---|
| Ctrl+, | Abriu Ajustes | Igual |
| Ctrl+/ | A sonda não encontrou o painel esperado | Igual; inconclusivo, a captura anterior mostra o Guia |
| Ctrl+K | Focou primeiro item da paleta | Permaneceu na busca de Ajustes (contexto diferente) |
| Ctrl+T | Abriu Ajustes | A sonda não registrou abertura |
| Ctrl+Shift+F | Busca de estudos | Permaneceu em Ajustes (contexto diferente) |
| Ctrl+Shift+N | Notas | Permaneceu em um diálogo (contexto diferente) |
| Ctrl+Shift+C na Mesa | Permaneceu no composer | Foco passou ao composer; ver captura global abaixo |
| Ctrl+Shift+G | Foco não mudou sem GeoGebra aberto | Igual |
| Ctrl+Shift+M | Janela foi a 376×488 | Igual; deslocada 8 px em x |
| Ctrl+Shift+E | Sonda de janela/campos sem mudança | Igual; não aferiu largura do composer |
| Ctrl+\ | Ocultou o composer | Igual |
| Ctrl+F no leitor | Foco em Buscar em Enunciado | Igual |
| Ctrl+F no Tutor | Foco em `chat-find-input` | Igual |
| Ctrl+Shift+I partindo do composer | Sonda de foco sem mudança | Igual; ver sonda visual dedicada |
| Ctrl+Shift+D | Composer subiu 6 px | Igual |
| Ctrl+Tab / Ctrl+Shift+Tab | Sufixo do título permaneceu `p. 1` | Igual; essa observação não identifica a matéria |
| Ctrl+1, +2, +3, +4, +5, +6, +7, +8, +9 | O sufixo foi `p. 1` antes e depois de cada dígito | Igual; ensaio separado de abas abaixo |
| Ctrl+= / Ctrl++ / Ctrl+- / Ctrl+0, sem leitor focado | Botão Menu seguiu em 28×29 | 28×29 → 34×34 → 40×40 → 34×34 → 28×29 |
| Ctrl+Z / Ctrl+Y na busca | `r4test → r4tes → r4test` | Igual |
| Ctrl+X | Apagou a seleção | Igual |
| Ctrl+C seguido de Ctrl+V | Duplicou `r4test` | Igual |
| Ctrl+A seguido de x | Substituiu a seleção | Igual |
| Shift+Tab na busca | Foco em `settings-save` | Foco em `RootWebArea` |
| Ctrl+R em Ajustes | Fechou Ajustes | Igual |
| F11 | Exterior passou a 1600×1200 | Exterior não mudou |
| Shift+F10 / Menu | Não detectou menu anexo (popup não aferido) | Igual |
| Alt+Shift | Foco não mudou | Igual |
| Alt direito sem layout confirmado | Foco não mudou | Igual; ver ABNT2 abaixo |

### Complemento: Tutor em streaming, captura global e AltGr

Nos quatro perfis novos, “stream longo R4” ativou o fluxo longo do fake (400 deltas a 100 ms, `testes-fakes/fake-opencode.mjs:681–708,1305`). Os registros da repetição são [1.5.3 claro](prova-r4-13-windows/followup-fiel-claro.json), [porte claro](prova-r4-13-windows/followup-porte-claro.json), [1.5.3 escuro](prova-r4-13-windows/followup-fiel-escuro.json) e [porte escuro](prova-r4-13-windows/followup-porte-escuro.json). Para a captura global, a janela em primeiro plano era um app sintético separado; não foi usado material de escrita real.

| Tecla | 1.5.3 claro / escuro | Porte claro / escuro |
|---|---|---|
| Enter — Tutor livre | Enviou prompt; apareceu Parar nos dois temas | Igual |
| Shift+Enter — resposta em curso | Inseriu quebra no rascunho, sem novo POST | Igual |
| Enter — resposta em curso | Mostrou “Na fila · 1”, sem novo POST imediato | Igual |
| Ctrl+Enter — resposta em curso | Novo POST; Tutor ainda ocupado após o gesto | Novo POST; Tutor voltou a livre e a fila ficou guardada |
| Esc — resposta em curso | Na sonda isolada, encerrou estado ocupado nos dois temas; com fila, o ensaio anterior mostrou aviso de fila guardada | Na sonda isolada, encerrou estado ocupado nos dois temas; preservação da fila sob Esc não aferida |
| Ctrl+Shift+C — janela sintética externa em primeiro plano | Summa recuperou o foco e mostrou prévia de `python.png` nos dois temas após ampliar a espera | Igual |
| AltGr+Q — pt-BR ABNT2 (`0416:00010416`) | Digitou `/` sem tirar foco do composer, nos dois temas, com HKL ativo verificado | Igual, após mudar o layout na janela com foco |

| Par com Tutor ocupado | 1.5.3 | Porte | Pixels RGB diferentes (1200×820) |
|---|---|---|---:|
| Claro | [Captura](prova-r4-13-windows/fiel-claro-tutor-ocupado.png) | [Captura](prova-r4-13-windows/porte-claro-tutor-ocupado.png) | 31.499 (3,201%) |
| Escuro | [Captura](prova-r4-13-windows/fiel-escuro-tutor-ocupado.png) | [Captura](prova-r4-13-windows/porte-escuro-tutor-ocupado.png) | 36.314 (3,690%) |

### Repetição controlada: nove matérias, AltGr, captura global e Esc

[1.5.3 claro](prova-r4-13-windows/final-fiel-claro.json), [porte claro](prova-r4-13-windows/final-porte-claro.json), [1.5.3 escuro](prova-r4-13-windows/final-fiel-escuro.json) e [porte escuro](prova-r4-13-windows/final-porte-escuro.json). Instalei `pt-BR` com `Set-WinUserLanguageList` e confirmei o TIP ABNT2 `0416:00010416` e o HKL ativo antes de enviar Alt direito + Q. Dei até 8 s à captura global e confirmei a prévia com o app sintético em primeiro plano antes do gesto. Em cada app, repeti Esc durante um novo fluxo longo, sem Ctrl+Enter antes, e confirmei que o botão Parar deixou de estar visível.

Para as nove matérias, a primeira sonda deixou as matérias no seletor compacto. Em 1600×960, encurtei os rótulos de 2 a 9 e desativei abas de ferramentas só no perfil sintético. A UIA confirmou as nove abas visíveis. A repetição dedicada leu o título antes e depois de cada gesto e testou Ctrl+1 a partir da matéria 9: [1.5.3 claro](prova-r4-13-windows/tabs-fiel-claro.json), [porte claro](prova-r4-13-windows/tabs-porte-claro.json), [1.5.3 escuro](prova-r4-13-windows/tabs-fiel-escuro.json), [porte escuro](prova-r4-13-windows/tabs-porte-escuro.json).

| Tecla | 1.5.3 claro / escuro | Porte claro / escuro |
|---|---|---|
| Ctrl+1 a partir da 9 | Matéria 1 | Igual |
| Ctrl+2 | Matéria 2 | Matéria 2 após o ensaio do Tutor; na repetição dedicada, permaneceu na matéria 1 |
| Ctrl+3 | Matéria 3 | Matéria 3 após o ensaio do Tutor; na repetição dedicada, permaneceu na matéria 1 |
| Ctrl+4 | Matéria 4 | Matéria 4 após o ensaio do Tutor; na repetição dedicada, permaneceu na matéria 1 |
| Ctrl+5 | Matéria 5 | Matéria 5 após o ensaio do Tutor; na repetição dedicada, título da matéria 3 no claro e da 2 no escuro |
| Ctrl+6 | Matéria 6 | Igual |
| Ctrl+7 | Matéria 7 | Igual |
| Ctrl+8 | Matéria 8 | Igual |
| Ctrl+9 | Matéria 9 | Igual |
| Ctrl+Tab a partir da 9 | Matéria 1 | Igual |
| Ctrl+Shift+Tab a partir da 1 | Matéria 9 na repetição dedicada; na primeira leitura do tema claro, o título ainda reportava matéria 1 | Matéria 9 em ambos os ensaios e temas |

A primeira sequência ocorreu depois do Tutor; a dedicada começou logo após abrir cada app. O porte chegou a todas as matérias na primeira sequência, mas o resultado de Ctrl+2 a Ctrl+5 não foi estável na repetição. A causa dessa diferença de leitura/navegação não foi isolada. Nenhum dos cenários solicitados nesta extensão foi bloqueado pela VM; persistem resultados instáveis e contextos do inventário ainda sem reexecução integral.

Nenhum código do aplicativo ou critério de paridade foi alterado.
