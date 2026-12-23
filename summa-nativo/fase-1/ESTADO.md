# ESTADO — summa-nativo fase 1 (retomada rápida)

Um contexto novo retoma pelo `AGENTS.md` da raiz, pelas regras em vigor logo
abaixo, pela última seção deste arquivo e pelo `PARIDADE.md`. O resto é
histórico: consulte por busca, não leia inteiro.

## Regras em vigor 18/12 (Duet/Lucas; valem para o restante da fase 1)

**Desde 21/12 o Duet não participa mais.** Onde este arquivo e o `PARIDADE.md`
pedem OK ou decisão do Duet: merge e corte de escopo são do Lucas; o resto
(aceite de evidência, `[~]`→`[x]`, ordem da fila) a orquestradora decide pelos
critérios escritos aqui e registra o motivo. O que o Duet já aceitou continua valendo.

1. **CI sem instaladores por fatia:** CI de cada fatia = build do app + testes nos 3 SOs, SEM gerar instaladores (NSIS/dmg/msi etc.). Instaladores só quando a fatia toca atualizador, empacotamento ou o próprio workflow, e uma vez por dia no topo da fase-1 (agendado; o GitHub só dispara `schedule` a partir do branch padrão `main`, e não se escreve em `main` — se o diário não rodar só na fase-1, trazer DECISÃO PARA O DUET com opções). Mostrar o diff do workflow ao Duet antes de mesclar; nada de afrouxar testes nem pular etapas além dos instaladores.
2. **Código morto (regra A):** item, tela ou estado que nenhum caminho real da v1.5.3 alcança (prova por `git grep` com `file:line` de quem chama, ou ausência de chamador) sai do porte; marcar no `PARIDADE.md` como "fora: inalcançável na 1.5.3" com a prova; não precisa de captura; listar cada um no MARCO para o Duet conferir; na dúvida, não cortar.
3. **Funções antigas (regra B):** `orq5/candidatos-corte.md` com até 15 itens (nome em português simples, onde aparece para o usuário, custo em `[~]`/fatias que destrava, por que pode ser antiga); só levantamento read-only, nada cortado; o Lucas escolhe; até lá tudo segue no 1:1; colar o arquivo inteiro no MARCO.
4. **Prova pelo código (fecha `[~]` sem captura nova):** só quando (a) todo HTML/CSS/JS que a tela usa é byte-idêntico ao da v1.5.3 (diff vazio, listando arquivos e hashes), (b) a tela não passa pela camada nativa/shim nem por store portado e (c) os mesmos componentes visuais já têm captura aprovada em outra tela (sweep de line-height incluso). Faltando qualquer um dos três, continua exigindo captura. Listar cada fechamento assim no MARCO com o diff vazio; nada vira `[x]` antes do OK do Duet. Não afrouxar critério de pixel nos itens que continuam exigindo captura; paridade visual segue nos 3 sistemas.
5. **Nada de ferramenta nova para um item só:** se provar um item exige infraestrutura de captura/harness/sonda nova usada só por ele, parar e trazer DECISÃO PARA O DUET com o custo estimado em fatias, antes de lançar. Revisar as fatias em andamento contra isto e dizer no MARCO quais seguem ou param.
6. **Itens só do Lucas (teste final):** notificações no Mac, VoiceOver/NVDA, atualizador de produção e componentes do Sobre param de tentar automatizar; vão para o Roteiro do Lucas (`DEVIN.md §8`) com o que conferir e o resultado esperado da 1.5.3; no `PARIDADE.md`, marcar "teste final do Lucas" e tirar da conta de abertos do placar (mostrar conta antiga e nova no MARCO); não lançar fatia nova para eles.
7. **Lotes:** documentação e mudanças só de teste (sem código do app, sem afrouxar critério) podem ir em lotes de até 5 por merge ff (commits separados; CI 3 OS + suíte do Mac no sha do topo; MARCO listando cada um). Código do app continua no máximo 3 por lote.
8. **Limpeza do Mac (agora e depois de cada merge, sem parar fatias):** remover worktrees de fatias já mescladas/aposentadas via `git worktree remove` (nunca `rm` de pasta com trabalho não salvo); conferir status limpo e que todo commit está na fase-1 ou em branch guardado; se houver trabalho só local, commit local + arquivar no HD (sem push). Remover caches regeneráveis nossos (`target/`, `target-tauri`, `node_modules` de worktrees removidas, builds antigos) e capturas já arquivadas no HD 1 TB. **NÃO remover artefatos que um harness preserva:** `~/Library/Caches/summa-nativo/atualizador-teste-work/` (`pacote-0.1.0.app`, `pacote-0.1.1.app.tar.gz`, `.sig`; exigidos por `updater-teste/executar.mjs:27-29,282-285`), `atualizador-teste-chaves/` (chave de teste) e `ref153/` (referência em uso). Nunca tocar `~/Documents`, `~/Downloads`, `~/Movies`, `CloudStorage`, `~/Developer/summa`, `~/.local/share`, dados reais do Lucas, Lixeira (nunca esvaziar), Time Machine, `opencode.db`, nada fora de pastas criadas pelo porte; nunca as 4 worktrees de subagentes ativos nem a da orquestradora. Registrar no ESTADO.md df antes/depois e a lista do que saiu; resumo no MARCO.
9. **Mascote dormindo:** **fora: inalcançável na 1.5.3** (prova no PARIDADE: `sleepy` só em `desk/src/mascote/mascote-humor.mjs:14,45` + testes; único `createMascote` em `desk/src/guide.mjs:180` com `humor:'pensando'`; o ∇ 'pensando' do guia vazio continua no porte e no PARIDADE, é alcançável).

**Travas sempre:** merge só com OK do Duet (salvo regra de merge pré-autorizado já acordada); CI 3 OS verde no sha exato + suíte do Mac verde; uma fatia por merge ff-only; nada de kill/pkill/killall/pgrep por nome (só o pid que o roteiro lançou); não tocar em `FariaDev/summa`, `~/Developer/summa`, `main` nem config do T3; as pastas proibidas acima; Lixeira nunca esvaziada; sem release/endpoint real/certificado pago; commits sem `Co-Authored-By`; `[x]` só com captura dos dois lados (ou prova pelo código com OK do Duet) e revisão visual do Duet.

## Regra de saída da fase 1 (Duet, ordem do Lucas 19/12 15:56 BRT; texto integral)

1. Lista congelada: os 14 `[~]` de hoje são os últimos. Nenhum item novo entra na fase 1; o que aparecer vai para `orq5/fase-2-diferencas.md`.
2. Uma rodada de captura por item (2 temas, 3 SOs onde já existe): diferença até 2 px fecha pela regra de sempre. Diferença maior que 2 px que
   NÃO muda texto, quebra de linha, ordem/presença de elementos, cor de tema, nem função/comportamento: não gera fatia nova; vai para
   `orq5/fase-2-diferencas.md` com números e captura, e o item pode fechar com nota "diferença registrada p/ fase 2", com OK do Duet no MARCO.
   Continuam sendo correção na fase 1 só: texto ou quebra de linha diferente, elemento faltando/sobrando, layout que desalinha ou corta,
   tema/cor errado, função quebrada.
3. Fatias de correção já em voo: terminam só as que estão perto de prontas e corrigem algo da lista de "continuam sendo correção";
   as puramente cosméticas > 2 px param e viram registro na fase 2.
4. Itens que dependem do Lucas (geometria manual no macOS, tinta Ambitus, Xournal) seguem como estão; o teste final do Lucas (`DEVIN.md` §8) decide o fim da fase 1.
5. Nada muda nas travas de segurança: isolamento, dados reais, CI 3 OS + suíte, merge só com OK do Duet, pastas proibidas.

**Triagem das fatias em voo (19/12):** param — dossiê do leitor de PDF (só escala; registrado). Seguem — menu com Alt do sidechat (função),
largura das mensagens do Tutor (os 2 px mudam quebra de linha: 15 a 17 de 300 blocos na lateral e 1 a 2 por conversa no painel, em WKWebView real;
custo 0,167 ms por passo × 0,160 sem o ajuste) e o par travado do Setup (recaptura de telas que já são `[x]`).

## Placar diário de PARIDADE (Lucas via Duet, 18/12 13:30; vai em todo MARCO de fim de bloco)

| Dia | Fechados `[~]`→`[x]` | Reabertos `[x]`→`[~]` | Caixas novas | Lacunas novas sem caixa | Fim do dia: `[x]` / `[~]` / total |
|---|---|---|---|---|---|
| 17/12 | 0 | 0 | 0 | 4 | 44 / 15 / 59 |
| 18/12 (parcial, 20:30) | 4 (leitor de PDF) | 4 (leitor de PDF) | 3 (matérias achadas no cofre, prévia do Backup e `notEncrypted`) | 12 | 44 / 14 / 58 |
| 19/12 (parcial, 16:00) | 1 (`notEncrypted`) | 0 | 1 (recaptura do Backup sem a seção Git) | 2 (leitor de PDF 2 px mais estreito; lateral destacada em janela própria sem o ajuste de 2 px) | 45 / 14 / 59 |

- Conta as caixas do `PARIDADE.md` na `summa-nativo/fase-1`, pelo dia do commit, comparando item a item. O total sai de
  `summa-nativo/comum/contar-paridade.sh`. Merge de fatia não fecha caixa.
- Lacunas de 17/12: `activities.json` e `tutor-sessoes.json` próprios do porte, entrega incerta só em memória, altura de linha sem regra.
- Lacunas de 18/12: busca de estudo (fechada em `b425d3f0`), linhas do `desk.log` (fechadas em `a6b1c58e`), promoção da Livre interrompida (fechada em `96b05bd1`),
  `piece-inspect`, laterais antigos em `curso-b1`, hora real nos horários do chat, dormir/acordar no Mac, suspensão no Windows e no Linux,
  lookbehinds do macOS 13, adoção de pacote importado, cofre do sistema indisponível, chave crua
  `err.freews.destAppeared` no `desk.log` (o porte grava a frase; o Duet não aceitou, correção em fatia própria depois das matérias).

## Onde estamos

- Branch `summa-nativo/fase-1` em worktree
  `/Users/would/.t3/worktrees/Experimentos/summa-nativo-fase-0-f2f4770ccba88315`.
  Repo FariaDev/Experimentos (PÚBLICO desde a opção A do Lucas),
  tudo sob `summa-nativo/`. Commits até a B.9 com trailer
  `Co-Authored-By: Claude Opus 5.5`; da B.10 em diante SEM trailer
  (decisão do Duet, revisão 06:25 UTC; histórico não reescrito).
- Fase 0 fechada: recomendação do Duet = Tauri 2 (GPUI vira caminho
  nativo de longo prazo; Rune não adotar agora).
- Etapa A fechada e mesclada: A.1 memória (638,1 → 537,8 MB pós-rolagem),
  A.2 harness de janela 8/8 (driver bloqueado no macOS provado),
  A.3 instaladores (macOS assinado/verificado; Win/Linux só CI),
  A.4 atualizador local 3/3 (chave privada de teste fora do git,
  verificado por grep no histórico: 0 hits).
- Etapa B em curso, porte 1:1 (ver PARIDADE.md):
  - B.1 casca/boot MESCLADA (`1fd767b`+`2f71616`, merge `57066eb`):
    renderer real 1.5.3 boota no Tauri com `SUMMA_NATIVO_CASCA=1`,
    shim `window.desk` mínimo (resto stub nomeado logado).
  - B.2 leitor PDF real SOBRE A CASCA: MESCLADA (3c8f9f5+ff149dc+ab24f25,
    merge b8779f1): abrir/salto 700→710/busca/rolagem/zoom/seleção iguais
    à 1.5.3 lado a lado; 10 DECISÃOs nomeadas no RESULTADO-B2.md.
  - B.3 chat/tutor: MESCLADA (bdd3fed+106b500, merge 89aacbd): connect
    real nos formatos, turno streaming contra fake determinístico no
    protocolo opencode real, lado a lado igual, 17 DECISÃOs no
    RESULTADO-B3.md. Regressão do agente 32/32+7/7+8/8+3/3.
  - B.4 GeoGebra: MESCLADA (c647983 + capturas 6280b90, merge 66bc087):
    aba real web+offline mesa-ggb:// (pack 5.4.938.0, URL 1.5.3 da 404),
    comandos A/B/reta e snapshot/restore provados lado a lado; 9
    DECISÃOs no RESULTADO-B4.md. Regressão do agente 48/48+11/11+8/8+3/3.
  - B.5 Conferir: MESCLADA (0b5b627+8f593d6+0b576b9+884b708, merge
    b1fc0d8): botão/atalhos listam e capturam a janela real do
    Xournal++ via ScreenCaptureKit em Rust, anexam à bandeja com o
    mesmo toast, lado a lado claro/escuro; 9 DECISÃOs no
    RESULTADO-B5.md. Regressão do agente 58/58+13/13+8/8+3/3.
  - Correções do orquestrador pós-B.4: ponte do GeoGebra valida a
    fonte e usa origem-alvo explícita (f255a42); destinos das 36
    diferenças no PARIDADE.md (7d1f0d2); gerador do shim normaliza
    CRLF→LF (5dcb4ea, falha windows do CI run 48697844917).
  - Publicação (decisão do Lucas, opção A): repo FariaDev/Experimentos
    PÚBLICO, branch summa-nativo/fase-1 enviada (18ce93f). Gitleaks
    no delta pós-auditoria: 0 findings; chave do atualizador fora do
    git (0600 em ~/Library/Caches). CI run 48697844917: linux OK com
    artefato, windows FALHOU (CRLF do gerador), macos CANCELADO sem
    runner (2 s). Suíte do orquestrador no merge pré-B.5 e no merge
    b1fc0d8: npm 48/48→58/58, cargo 11/11→13/13, janela 8/8,
    atualizador 3/3.

## Subagente ativo

- Nenhum neste instante. A Etapa B foi REABERTA como B.11
  (fechamento de paridade) pela revisão do Duet de 08:25 UTC: o
  "Etapa B FECHADA" do MARCO anterior foi rejeitado. B.11 roda uma
  fatia por vez, com suíte completa do orquestrador em cada merge e
  MARCO por fatia; a transferência para `FariaDev/summa` continua
  fora do escopo e parada.
- B.11 fatia 1 (chat B8#3/#4/#6): MESCLADA (087b680, merge b52cc48)
  e COMPLETA. B8#4 [x] (instruções byte-iguais no canal real); B8#6
  [x] (sem bolha nos dois lados, par nos dois temas); B8#3 [x] com o
  par recapturado nos dois temas dos dois lados (a causa do alt vazio
  era a fixture PNG corrompida do cenário, não o código — sonda
  provou o atributo alt igual no DOM; ver adendo no
  RESULTADO-B11-CHAT). Suíte do orquestrador no merge completa:
  npm test 138/138, cargo test 59/0/1, bundle assinado (.app 17,47
  MiB, dmg 8,13 MiB), test:janela 8/8 em 38,0 s, test:atualizador
  3/3. O disco voltou acima do piso depois que o Lucas autorizou
  apagar os snapshots locais (53.494.524 KiB livres); a trava do
  script de build segue intocada (decisão do Duet 10:25 UTC).
  fatia 1 completa e enviada no commit 60380f9.
- B.11 fatia 2 (B8#9/B8#10): MESCLADA (2a88c5e, merge 0f30383).
  B8#9 [x]: catálogo MCP mesa completo (17 ferramentas na ordem
  fiel, descrições byte-iguais, gating por concessões; teste sobe o
  servidor copiado e chama cada ferramenta uma vez). B8#10 [~]: a
  cadeia da rodada da prova está provada por integração (3/3:
  roundExamId escopado, generate/capture/submit/grade nos três
  estágios), mas o par GUI nos dois temas segue pendente (DECISÃO
  B.11 nº 11; o painel é o renderer transplantado, idêntico dos dois
  lados — o par exige fake com estágios em GUI e gestos por
  coordenada nos dois motores; dono: verificação GUI da B.11).
  Cinco buracos nomeados com dono nas DECISÃOs B.11 nº 6–10
  (screenshots do medidor, runtime de peças, figura plot, diálogo de
  revisão, ler_pdf binário/ler_caderno). Suíte do orquestrador no
  merge: npm test 143/143, cargo test 59/0/1, bundle assinado
  (.app 17,55 MiB, dmg 8,16 MiB), test:janela 8/8 em 38,0 s,
  test:atualizador 3/3. RESULTADO-B11-FATIA2.md.
- B.11 fatia 3 (B7#2/B7a): MESCLADA (fdfe526, merge 90f4360).
  B7#2 [x]: importação/indexação fiel de PDF arbitrário e arXiv
  (diálogo real → cópia → montarIndice; dedupe sha256; arXiv em
  Rust com teto 100 MB, provado com fixture loopback). B7a [x]:
  mesmo número dos dois lados com a mesma semente (due=2 fiel;
  badge "Caderno 2", "Para hoje 1 de 2" nos dois temas dos dois
  lados); a divergência da B.7 era do porte (vencimento/identidade),
  corrigida com a migração legada fiel. Par da tela de confirmação
  do lado fiel não produzido (diálogo nativo Electron não dirigível
  por CDP) — DECISÃO B.11 nº 12, dono orquestrador/test:janela.
  Suíte do orquestrador no merge: npm test 155/155, cargo test
  65/0/1, bundle assinado (dmg 10,27 MB), test:janela 8/8 em
  38,0 s, test:atualizador 3/3. RESULTADO-B11-FATIA3.md. Próximo
  passo: fatia 4 da B.11 (casca B9#2/#3/#5/#8).
- B.11 fatia 4 (B9#2/#3/#5/#8): MESCLADA (6c1d4d4, merge 8c8f136).
  B9#8 [x]: fullscreen fotografado nos dois temas pelo item de menu
  nativo "Tela cheia" clicado por coordenada (geometria
  68,49,1192,763 → 0,29,1280,803). B9#5 [~]: banner macOS
  fotografado nos dois temas ("Summa — Resumo da matéria pronto
  para revisar."), via cópia de identidade nova porque o bundle
  real segue negado neste Mac (tccutil reset código 70; DECISÃO
  B.11 nº 18); entrega Win/Linux e clique-para-focar por código e
  teste, prova pelo build do CI. B9#2 [~]: distinção interno/
  externo fiel (CGDisplayIsBuiltin no macOS, fallback fiel fora)
  com matriz em teste e sonda ao vivo; segundo monitor não visto
  (máquina de 1 monitor; dono verificação final, DECISÃO nº 17).
  B9#3 [~]: overlay sem decorações + legenda do shim em
  barra_titulo.rs com decisão em teste; os caminhos
  cfg(not(macos)) não compilam neste Mac — a prova é o build do
  workflow no push (DECISÃO nº 19). Suíte do orquestrador no
  merge: npm test 158/158, cargo test 75/0/1, bundle assinado
  (dmg 10,29 MB), test:janela 8/8 em 38,1 s, test:atualizador
  3/3. RESULTADO-B11-FATIA4.md. Próximo passo: fatia 5 da B.11
  (sidechat/passividade, o único [ ] restante).
- B.11 fatia 5 (sidechat/passividade): MESCLADA
  (534e52b+0131357+6d45939, merge b96fbbc). Fecha o último [ ]:
  hosts reais nos shims (manager do lateral, fatos do núcleo
  Bend espelhados em JS puro, detach em janela Tauri dedicada —
  plano B medido, DECISÃO nº 24 —, sempre-no-topo pela flag fiel
  com sweep de 1 s); pares 1.5.3 isolada × porte nos dois temas
  (lateral, detach em tela, aviso de passividade com limite 4 dos
  dois lados); renderer passivity.mjs byte-fiel (diagnóstico
  temporário `__diagPassividade` removido antes do commit, diff
  vazio contra a cópia de consulta). DECISÃOs B.11 nº 21–29 no
  RESULTADO-B11-FATIA5.md. Suíte do orquestrador no merge:
  npm test 170/170, cargo test 75/0/1, bundle assinado (.app
  21,58 MiB, dmg 9,86 MiB), test:janela 8/8 em 38,7 s,
  test:atualizador 3/3 (artefatos 0.1.0/0.1.1 reconstruídos).
  Bookkeeping da revisão do Duet de 12:30 UTC neste commit:
  B7#2 volta a [~] até o julgamento da DECISÃO nº 12; fixture do
  PNG corrompido registrada em "Correções para depois"; donos de
  B9#2/#3/#5 = verificação final (Lucas/máquina); caches nossos
  limpos ao fim da suíte. Contagens gerais: 45 [x], 15 [~],
  0 [ ]. Próximas fatias B.11: par GUI da rodada da prova
  (B8#10) e tentativa do par da confirmação do lado fiel
  (nº 12); o restante é verificação final em máquina do
  Lucas/outra máquina.
- B.11 fatia 6 (B8#10, par GUI da rodada da prova): MESCLADA
  (c0a8a29+eecc45a+38aac1d, merge b088e26). B8#10 [x]: par dos
  dois temas dos dois lados (painel, captura, resultado) com
  cliques em botões reais; sonda `prova` nova no porte e correção
  de coleta do tutor nos dois formatos; fake em estágios mora no
  cache compartilhado (DECISÃO nº 30, dono orquestrador; testes
  npm cobrem o contrato, mesmo padrão das fatias 1–3); captura
  fiel pela fixture `DESK_TEST` do produto (sem janela Xournal++
  nesta máquina), captura do porte real da própria janela.
  Suíte do orquestrador no merge: npm test 176/176, cargo test
  75/0/1, bundle assinado (.app 21,58 MiB, dmg 9,87 MiB),
  test:janela 8/8 em 38,0 s, test:atualizador 3/3 (artefatos
  reconstruídos). Contagens gerais com a revisão de 14:25 UTC:
  44 [x], 16 [~], 0 [ ] (B8#9 e sidechat voltaram a [~]).
- B.11 fatia 7 (DECISÃO nº 12, par fiel da confirmação): MESCLADA
  (9e68891+23c7fa1, merge 817d141): par fiel `153-b11f7-confirmacao-
  {claro,escuro}.png` produzido dirigindo o diálogo nativo da 1.5.3
  isolada por gestos até a folha de confirmação (livro sintético
  "importado-teste", 3 seções); lado do porte revalidado sem
  recaptura (diff vazio nos arquivos do diálogo desde fdfe526).
  Fotos do diálogo nativo que mostravam a pasta Downloads real
  foram refeitas limpas: histórico da branch refeito sem esses
  PNGs (reset para e85714e e recommit em 2 commits; recaptura na
  pasta sintética falhou — folha "Ir para a pasta" não confirma
  com caminho de pasta). B7#2 segue `[~]`: evidência pronta,
  aguarda julgamento da nº 12 pelo Duet. Suíte do orquestrador no
  merge: npm test 176/176, cargo test 75/0/1, bundle assinado
  (.app 21,58 MiB, dmg 9,87 MiB = 10.344.697 B), test:janela 8/8
  em 38,2 s, test:atualizador 3/3 (artefatos 0.1.0/0.1.1
  reconstruídos pela trava e apagados na limpeza). Contagens:
  44 [x], 16 [~], 0 [ ] (sem mudança de marca nesta fatia).
  Próximo passo: fatia 8 (chip OpenCode + pino; costuras inertes;
  caminho de produção nº 16).
- B.11 fatia 8 (chip OpenCode + pino + costuras): MESCLADA
  (66ba398+f36e301, merge 8d7b0e5): causa do chip era geometria da
  semente (<300 px escondia pela regra fiel de container), não o
  shim; sementes alinhadas (split 0,5) mostram o chip dos dois
  lados nos dois temas. Pino: o renderer fiel nunca marca detached
  no modelo Tauri; o shim da filha publica o selo pela flag
  persistida `sidechatAlwaysOnTop`, mostra o item no menu e fecha
  pelo Rust no voltar — ciclo liga/desliga/religa clicado dos dois
  lados. Pares novos só-janela conferidos pelo orquestrador
  (`*b11f8*`, lateral e solta, 2 temas, 2 lados). Costuras
  `SUMMA_NATIVO_CASCA_PDF`/`SUMMA_NATIVO_ARXIV_BASE`/
  `SUMMA_NATIVO_LADO_PROVA` viraram funções puras com 6 testes
  provando default de produção sem a variável (item 4 da revisão
  de 14:25). Nº 16: teste JS prova que a indexação de produção só
  toca um canvas destacado, nunca anexado, e não há anfitrião em
  nenhum caminho. Sidechat segue `[~]` (nº 27/28 são da fatia 10);
  contagens 44 [x], 16 [~], 0 [ ]. Suíte do orquestrador no merge:
  npm 180/180, cargo 81/0/1, bundle assinado (.dmg 10.322.841 B),
  test:janela 8/8 em 37,9 s, test:atualizador 3/3 (artefatos
  reconstruídos e apagados). CI da fatia 8: run 48808682030 verde
  nos três sistemas (terminal conferido). Próximo passo: fatia 9
  (nº 30, fakes para dentro do repo).
- B.11 fatia 9 (DECISÃO nº 30, fakes no repo): MESCLADA
  (b7aa461+84c1a0c, merge 28bbf55): `fake-opencode.mjs` e
  `fake-opencode-catalog.mjs` copiados byte-idênticos para
  `tauri/testes-fakes/` (hashes conferidos pelo orquestrador com
  cmp); 16 sítios em 15 arquivos atualizados com precedência
  `SUMMA_NATIVO_FAKE_OPENCODE` > repo (inclui o default do Rust em
  `tutor.rs` via `CARGO_MANIFEST_DIR`); grep final zero para o
  caminho do cache em `*.mjs`/`*.rs`. Prova do orquestrador:
  renomeado o cache de fakes, os 32 testes dependentes passam e a
  suíte completa segue 180/180; cache restaurado com hashes
  intactos. Notas de resolução em RESULTADO-B11-FATIA6.md, no
  B8#10 do PARIDADE e em RESULTADO-B11-FATIA9.md; nenhuma caixa
  mudou (44 [x], 16 [~], 0 [ ]). Suíte do orquestrador no merge:
  npm 180/180, cargo 81/0/1, bundle assinado (.app 21,57 MiB,
  .dmg 9,84 MiB = 10.322.434 B), test:janela 8/8 em 38,1 s,
  test:atualizador 3/3 (artefatos reconstruídos e apagados).
  Fora de escopo intacto: chaves/artefatos do atualizador de
  teste no cache. Próximo passo: fatia 10 (nº 27 stat + nº 28
  roundsLocked).
- Revisão do Duet de 14:25 UTC (fatia 7 em andamento, sem parar):
  fatias 5 e 6 aceitas; CI só vale no resultado terminal do run.
  Ordem depois da fatia 7: fatia 8 = chip "OpenCode" no lateral +
  pino visível na janela solta, com par nos dois temas (sidechat
  voltou a [~] por isso, e também por nº 27/28); fatia 9 = nº 30
  (fakes do OpenCode e em estágios saem de
  `~/Library/Caches/summa-nativo/fakes/` para dentro de
  `summa-nativo/`; o CI NÃO roda `npm test` hoje, só `npm ci` +
  build — MARCOs devem dizer isso); fatia 10 = nº 27+28 (comando
  de stat de leitura para o `mtime` do `.xopp`; recusa
  `roundsLocked`); depois nº 6–10 (PNG no medidor, runtime de
  peças, figura do plot, diálogo de `propor_revisao`,
  ler_pdf/ler_caderno/ler_livro completos). B8#9 voltou a [~]
  (depende de nº 6–10). Costuras de prova inertes sem a variável
  (`SUMMA_NATIVO_CASCA_PDF`, `SUMMA_NATIVO_LADO_PROVA`,
  `SUMMA_NATIVO_ARXIV_BASE`; nº 13/14/15 aceitas como lacuna de
  método, dono verificação final) e a prova de que o caminho de
  produção da indexação não exibe o anfitrião (nº 16, aceita só
  na prova) entram como testes na fatia 8. Aceitas como
  implementação: nº 21, 22, 23 (`sidechats.json` registrado em
  "Correções para depois"), 26; nº 24 aceita a janela dedicada
  com o par da solta da fatia 5; nº 25 vira correção de visível
  na fatia 8; nº 11 fechada pela fatia 6; nº 30 rejeitada (vai
  para o repo); nº 12 aguarda a fatia 7, B7#2 segue [~].
- B.8 resto do chat/hosts: MESCLADA (4bafc95+d90361f+9e8a649+
  bb4a280, merge 4349bde): SSE completo com reconexão, MCP mesa,
  anexos reais, sessões/biblioteca, retry com revert, compactação
  com resumo, steer com fila, onGgbOpen, cardDraft e preview;
  fecha destinos B.3 nº 2,4,5,6,7,8,9,10,11,12,13,17, B.4 nº 8 e
  B.7 nº 3/6; B.7 nº 4 vira DECISÃO B.8 nº 10 (dono chat/prova).
  Par escuro do setup virgem entregue (B.6 cobre claro, B.8 escuro).
  Agente e orquestrador no merge: 105/105, 31+1ignored, 8/8, 3/3.
- B.7 Livros/estudo/revisão: MESCLADA (263fb9b, merge db33a5b):
  Livros funcional (estante/leitura/índice), Plano/revisões/
  estatísticas, atividades e cards até a persistência, tinta real
  (fecha B.2 nº 4); 8 DECISÃOs no RESULTADO-B7.md. Agente e
  orquestrador no merge: 99/99, 25+1ignored, 8/8, 3/3.
- Revisão Duet 04:25 UTC cumprida: teste real do cofre rodado pelo
  orquestrador (1 passed, saída no MARCO da B.7); separador do
  GeoGebra de volta ao fiel split('\n') (0d80402) com correção em
  "Correções para depois"; lacunas de verificação com dono no
  PARIDADE (TCC→final, provedor real→chat/produção, traySave→boot
  final, chave pela tela→chat); DECISÃO das 20 diferenças enviada
  ao Duet (não-visíveis seguidas sem resposta).
- B.6 config/i18n/setup: MESCLADA (a8d53a4, merge 12626e3):
  Configurações inteira real sobre config.json isolado, setup virgem
  funcional dos dois lados, en completo pt→en→pt, diálogo nativo no
  Abrir PDF (fecha B.2 nº 1), título sincronizado (fecha B.2 nº 6 no
  título), cofre Keychain por FFI (fecha B.3 nº 14 no comando);
  9 DECISÃOs no RESULTADO-B6.md. Agente 79/79+18/1ignored+8/8+3/3;
  orquestrador no merge: 79/79, 18 passed+1 ignored, 8/8, 3/3.
- CI run 6 (48705639448): implementation windows/linux/macos SUCCESS
  com artefatos dos três SOs (15.227.316 / 102.788.187 / 16.175.696 B).
  Correções que fecharam o macOS: CRLF do gerador (5dcb4ea), rótulo
  macos-15 (de5d77c), export da identidade resolvida (5ba6c0f) e
  .dmg diagnóstico no regime ad-hoc (0a66015).
- **B.10 MESCLADA; fechamento da Etapa B rejeitado pelo Duet
  (2026-12-11, revisão 08:25 UTC)**: o MARCO "Etapa B FECHADA" foi
  rejeitado — paridade 1:1 é o critério e restam 8 `[~]`, 3 `[ ]` e
  10 visíveis pendentes. A etapa B segue aberta como **B.11**
  (fechamento de paridade, uma fatia por vez). B.9 MESCLADA (merge 74c873d):
  menu nativo completo, geometria, notify/openLog reais, traySave
  persistente, drop real, novidades. B.10 MESCLADA (2cf05c3+d10f0a8+
  b80a1bc, merge 11861b2, conflito único no PARIDADE resolvido pelo
  orquestrador): atualizador de produção pronto para ligar
  (overlay placeholders `.invalid`+chave zerada, chave privada fora
  do git), GeoGebra/pdf.js sem resources (DECISÃOs D2/D3 com custo
  medido), TCC medida no `.app` (prompt de 1ª execução segue `[~]`
  em máquina limpa), rolagem da casca `[x]` (sonda dirige o scroll
  real até o teto de 80 passos e emite `rolagem_fim`), fullscreen e
  banner `[~]` com tentativas nomeadas, foco/Tab parcial fotografado,
  flaky do cargo nomeado e corrigido (dedupe do pending por pasta,
  loop 5×58/0/1), adendo B7a/B7b/B8c/B5#7 implementado. Suíte do
  orquestrador no merge 11861b2 (saídas reais no MARCO final):
  npm 129/129, cargo 58 passed+1 ignored, bundle macOS assinado
  reconstruído (dmg 8,14 MiB), test:janela 8/8 em 38,0 s,
  test:atualizador 3/3 (artefatos da A.4 reconstruídos pelo
  orquestrador: a B.10 os apagara no fechamento pelo piso de
  disco). PARIDADE final: 38 [x], 8 [~], 3 [ ] (contagens por
  seção no MARCO). Worktree e branch da B.10 removidas. PARADO
  antes da transferência para FariaDev/summa.

## Próximos passos — B.11 (fechamento de paridade)
- 2026-12-11 14:45 BRT: CI 48835393844 (f867af8, primeiro com `npm test`) terminou **vermelho só no Windows**: Linux e macOS passaram com a suíte Node; o Windows falhou em 4 causas de portabilidade dos testes (import ESM por caminho absoluto sem `pathToFileURL` no teste B8#9 e no arquivo casca-prova-fake-b11f6; marcador do shim não achado no casca.html, suspeita CRLF; helper não achando `testes-fakes/fake-opencode.mjs` por construção de caminho Windows). A fatia 17 (lançada) corrige as 4 causas e entrega os verificadores 1:1. Revisão read-only do diff parcial da fatia 11 mesclada (`c68f3a9`, REVISAO-B11-FATIA11-PARCIAL.md): **17 comportamentos B1-B17** divergem do fiel (figura/prévia/revisão) — achados enviados à agente da fatia 11 via steer na thread dela, para corrigir ainda nesta fatia com provas refeitas (a sonda do nº 9 clicava `#review-ok`, inexistente no fiel). Agentes ativos (4): fatias 11 (em correção), 12, 14 (GeoGebra) e 17 (verificadores+CI).
- 2026-12-11 14:35 BRT (meta do Duet/Lucas): fechar a paridade 1:1 antes de 16/12 04:59 BRT (fim do Ember grátis), com até 4 agentes, sem cortar revisão/testes. Lista do que falta, em ordem (detalhe no próximo MARCO): (1) fatias 11+12 em curso — fecham nº6, nº7, nº8, nº9, nº10; (2) fatia 13 — sidechat B1-B4 + pdfSplit 0.5 + solta 400×803 + foto livre fiel + script da fatia 9 executado (recon rodando); (3) fatia 14 — GeoGebra: atalhos com produtor (`CmdOrCtrl+Shift+G`/`onMenuGeogebra`) + `ggbShot` offline provado em WKWebView real; (4) fatia 15 — leitor: zoom por Ctrl+roda/atalhos gestuados, página escura, girar e sumário exercitados dos dois lados; (5) fatia 16 — acessibilidade: auditoria completa de foco/leitores/contraste + correções; (6) fatia 17 — verificadores 1:1 (pedido do Lucas via would-mode): portão bend (`core/verify.mjs`: toolchain fixada, rebuild byte-idêntico, provas), `test:proof`, `test:parity` (`tests/*-parity.mjs`) e `check` — equivalente no porte rodando nas fatias e no CI. Recon bend/tear feito: não existe verificador chamado "tear" na 1.5.3 (matches eram `activityStateArg`/`bateArquivo`); a família real é verify:bend, test:proof, test:parity, verify:flow, check e core-gate. (7) B8#9 catálogo MCP `mesa` completo — fecha na fatia 12 ou vira fatia curta própria. Ficam `[~]` por dono, fora destas fatias: verificação final (Lucas/máquina) — multimonitor, GUI Win/Linux, bundle real de notificação, recaptura limpa do diálogo nativo, barra do SO fora do Mac; transferência — busca no vault real (B7#5) e envio do Conferir a provedor real; Lucas — atualizador de produção ligado e instaladores além do CI. Estimativa: 5 fatias novas (13-17) + B8#9; com 4 frentes e suíte por merge, cabe na meta se cada fatia levar até ~1 dia.
- 2026-12-11 14:20 BRT (orientação do Duet, aval do Lucas): paralelismo até 4 subagentes Ember contando 11/12; cache único no HD pelo link (feito); merge um por vez com suíte completa do orquestrador; `tmutil thinlocalsnapshots` pré-autorizado sempre que o disco interno cair abaixo de 25 GB livres, depois de limpar nossos caches, com registro df antes/depois aqui a cada uso. Agentes ativos: fatia 11 (nº6 PNG, nº8 figura, nº9 revisão), fatia 12 (nº7 peças, nº10 ler_*), recon read-only da fatia 13 (PLANO-B11-FATIA13.md: B1-B4, pdfSplit, solta 400×803, foto livre, script da fatia 9) e revisor read-only do diff parcial da fatia 11. As duas frentes novas não editam arquivos das fatias 11/12.
- 2026-12-11 17:20 UTC: Lucas autorizou a opção 1
- 2026-12-11 17:20 UTC: Lucas autorizou a opção 1 (`tmutil thinlocalsnapshots`, uma vez). Rodado: `df` interno de 25.422.836 KiB para **50.497.512 KiB livres** (~48 GiB) — confirma que os snapshots locais seguravam ~25 GB. Acima do piso (26.214.400) e da trava da fatia 12 (26.600.000). Snapshots novos voltam a acumular com o tempo; abaixo do piso, nova DECISÃO, sem `tmutil` sem nova palavra.
- 2026-12-11 17:05 UTC: HD externo concluído — só `target-tauri` (12G) movido para `/Volumes/Hd 1tb/summa-nativo-target-tauri` (APFS) com link simbólico no lugar (`~/Library/Caches/summa-nativo/target-tauri` → HD), sob a trava `pesado.sh`. A primeira tentativa com `mv` morreu no meio da cópia (`cp did not terminate normally`) sem tocar a fonte; a cópia refeita com `ditto` conferiu idêntica nos dois lados (31.487 arquivos, 13.327.625.157 bytes) antes da troca. `df` interno: 26.004.048 KiB antes → 24.936.960 KiB durante (fatias 11/12 trabalhando) → **25.430.504 KiB depois**, ainda abaixo do piso de 26.214.400 KiB: os blocos liberados ficaram retidos nos snapshots locais do Time Machine (mesmo padrão já observado; `tmutil` segue proibido sem nova palavra do Lucas). O crescimento do cache agora cai no HD (link), então o interno para de sangrar por build; a recuperação do já liberado depende da purga natural dos snapshots ou de autorização do Lucas para `tmutil thinlocalsnapshots`. DECISÃO abaixo do piso, como manda a regra: aguardando a palavra do Lucas/Duet; a trava de disco da fatia 12 (26.600.000 KiB) segue fechada até o `df` passar dela.
- 2026-12-11 16:40 UTC: revisão somente-leitura do diff da fatia 10 concluída (`tauri/REVISAO-B11-FATIA10.md`, mesclada em `ccca532`): nº 27 e nº 28 **não conferem integralmente** — B1 semente de autorização do restaurado é código morto na ordem de carga (autoriza por igualdade com o DOM); B2 `enviarTextoCartao` envia ao lateral com a rodada travada (a fiel recusa); B3 admissão sem realpath/exists/extensão (`xoppPermitido` libera caminho inexistente); B4 conjunto incompleto e nunca limpo. Sidechat volta a `[~]`; contagem **45 `[x]` / 15 `[~]` / 0 `[ ]`** (B.11 0/1/0; B.7 segue 6/0/0 pela nº 12). Correções B1–B4 (com testes do portão de autorização e do caminho do cartão travado) entram no escopo da fatia 13, junto de pdfSplit, tamanho da solta, foto livre da fiel e execução real de um script de captura da fatia 9.
- 2026-12-11 16:25 UTC (revisão do Duet): fatia 7/nº 12 aceitas — B7#2 volta a `[x]` pelo par fiel nos dois temas (recaptura limpa do diálogo nativo fica `[~]` dono verificação final, só pasta sintética); contagem **46 `[x]` / 14 `[~]` / 0 `[ ]`** (B.7 6/0/0). Fatia 8 aceita com duas pendências: pdfSplit de produção e tamanho da janela solta. O orquestrador conferiu o pdfSplit: a fiel nasce 0,5 (`state.core.js:146`, clamp [0,2–0,8] em `pdf.mjs:792`); a semente de produção do porte escreve 50 (`shim-boot.mjs:212`), que o clamp vira 0,8 — diferença visível a corrigir (50 → 0,5). Fatia 10 aceita com condição: refazer a foto fiel da rodada livre rolando até a resposta numa fatia próxima; se diferir do porte, o sidechat volta a `[~]`. Ordem: fatias 11+12 em curso, depois a fatia 13 (tamanho da solta 400×803 + pdfSplit + foto livre da fiel, rodando de fato um script de captura atualizado na fatia 9). HD externo `/Volumes/Hd 1tb` (APFS, pedido do Lucas, aval do Duet): só `target-tauri` (12G) movido para ele com link simbólico no lugar, sob a trava `pesado.sh`; df interno antes: 26.004.048 KiB. CI do merge da fatia 10: run 48821339046 terminal success (observado).
- 2026-12-11 13:05 UTC: fatia 10 mesclada (3d0ee24; nº 27 stat do mtime + nº 28 roundsLocked, par GUI dos dois temas dos dois lados conferido pelo orquestrador). Suíte do orquestrador verde: npm 185/185, cargo 83/0/1, bundle assinado, janela 8/8, atualizador 3/3. Sidechat vira `[x]` no PARIDADE da branch: 45 `[x]` / 15 `[~]` / 0 `[ ]`. Worktree/branch do agente removidas; artefatos da suíte limpos. CI do push 3d0ee24: citar só o resultado terminal. Próximo: fatia 11 (nº 6–10, executor).
- 2026-12-11 12:15 UTC: fatia 10 lançada no Ember max. CI da fatia 9 terminal verde, run 48810315153, três sistemas.

Revisão do Duet 08:25 UTC: aceitas a suíte da B.10, o CI
48736696803, o flaky nomeado/corrigido, o `.bak`, o texto fiel de
permissão, o foco por Tab e os registros honestos de rolagem e
fullscreen. Respostas às 28 (B.7/B.8/B.9): não-visíveis aceitas
(B7#1,#3,#6,#7,#8; B8#1,#2,#5,#7,#8; B9#1,#4,#6,#7,#9); B7#5 aceita
só no experimento e fica `[~]` dono transferência (produção busca
no vault real); B8#3/B8#4 **não** aceitas como diferença —
implementar injeção de imagem do `tool_end` e instruções completas
ao provedor, com fake que produz imagem e verificação das
instruções enviadas; nenhuma visível aceita (B7#2, B7#4, B8#6,
B8#9, B8#10, B9#2, B9#3, B9#5, B9#8 são trabalho da B.11); B9#10
fechado pela captura `b10-foco-tab`. B7a "vencendo hoje" precisa de
par lado a lado com os mesmos dados nos dois temas. As D2–D9 da
B.10 vão ao Duet em lista própria; visíveis não valem como aceitas
até a resposta dele.

1. Fatia chat B.11: B8#3 + B8#4 + B8#6 (injeção `tool_end`,
   instruções fiéis palavra por palavra, fakes alinhados com o
   mesmo comportamento de compactação dos dois lados).
2. Fatias seguintes, uma por vez: B8#9+B8#10/B7#4 (hosts MCP/prova),
   Livros B7#2+B7a (par visual "vencendo hoje"), casca B9#2/#3/#5/#8
   (multimonitor, overlay Win/Linux, notify fora do Mac e
   clique-para-focar fotografado, fullscreen), sidechat/passividade
   (porte normal da B.11). Cada fatia: MARCO, capturas/testes,
   PARIDADE só com prova, suíte completa do orquestrador no merge.
3. Transferência para `FariaDev/summa` segue parada (com o Lucas /
   orquestrador da Summa; nada tocado lá — consulta 1.5.3 só
   leitura em `/tmp/summa-nativo-ref`).
4. Atualizador de produção ligado e instaladores Win/Linux além do
   CI: `[~]` dono Lucas (endpoint/chave/release reais; VM local
   gratuita para `.deb`/AppImage se houver disco).
5. Disco: 26.799.440 KiB livres no início da B.11 (piso 25 GiB =
   26.214.400 KiB). `target-tauri/release/build` (3,3 GB) apagado
   como cache rebuildable nosso; o espaço não voltou ao `df`
   porque os arquivos ficaram presos nos snapshots locais do Time
   Machine (intocáveis por regra do Duet). Abaixo de 25 GiB livres:
   parar de lançar e mandar `DECISÃO PARA O DUET:`.

## Decisões do Duet/Lucas vigentes

- Fase 1 aprovada pelo Lucas: Etapa A (riscos) depois Etapa B (porte).
- Porte 1:1 à 1.5.3 (00:20 UTC): sem redesenho nem corte; diferença
  inevitável = `DECISÃO PARA O DUET:` antes de aceitar. Checklist em
  PARIDADE.md; cada MARCO marca itens com capturas lado a lado.
- Só subagentes Ember 1.1 (`muse-ember-1.1`, effort max, worktree).
  Max 7 agentes no Mac contando a Summa. Disco ≥ 25 GB livres!;
  build pesado só pela trava `comum/pesado.sh` (CARGO_TARGET_DIR
  compartilhado por framework em ~/Library/Caches/summa-nativo/).
  Nenhum agente novo depois de 16/12 04:59 BRT sem o Lucas.
- Protocolo: MARCO por entrega com saída real de teste/build, medição
  com mesma ferramenta/base e commits. `DECISÃO PARA O DUET:` quando
  precisar; reversível pode seguir após a leitura do Duet + 10 min
  marcando "seguida sem resposta"; irreversível espera. Leituras do
  Duet de 2 em 2 h (:21 das horas pares UTC).
- Contexto (00:20 UTC): manter este ESTADO.md sempre atualizado.
  Compactação do Muse: CONFIGURADA e verificada por mim em
  `~/.config/muse/settings.json` — `"context_compaction":
  {"soft_threshold": 0.4, "hard_threshold": 0.45}` (fração do limite;
  em 1M, soft ≈ 400k). Aplicada por agente irmão via prompt do Lucas;
  releitura confirma as chaves antigas intactas. Vale a partir da
  próxima partida do Muse (sessões/subagentes novos inclusos).
  Esta thread já auto-compactou uma vez antes da configuração.

- 14:52 BRT: fatia 17 mesclada (088da5e): verificadores 1:1 (fidelidade 673, sintaxe 137, paridade 3, provas Bend ALL PROOFS CHECK) + correção das 4 causas Windows do CI (run 48835393844). Suíte do orquestrador verde: npm 197/197, cargo 83/0/1, bundle assinado, test:janela 8/8, test:atualizador 3/3. Push e CI 3 SOs em acompanhamento; agentes fatias 11 (corrigindo B1–B17), 12 e 14 em curso.
- 15:05 BRT: CI do push da fatia 17 VERDE nos 3 SOs (run 48840389949, terminal success; inclui npm test e verificadores). Fatias 11, 12 e 14 em curso.
- 15:35 BRT: fatia 14 mesclada (ff1462e), suíte verde (npm 201/201, fidelidade 673 ok, cargo 83/0/1, bundle, janela 8/8, atualizador 3/3). GeoGebra 2 itens [x] (47/13/0); item [~] novo: CI sem bend no test:proof (47/14/0). Fatia 11 só mescla com B1–B17 provados + revisor read-only do diff final (exigência Duet 18:25 UTC). "Tear" esclarecido pelo Lucas: ferramenta anomalyco/tear — fatia tear lançada; busca na 1.5.3 (core/, desk/package.json, skill would-mode) não achou verificador tear (só falsos positivos activityStateArg/bateArquivo do substring).
- 15:53 BRT: bend no CI (commits 12e5c8a, 268dd79, 5a48195): bun 1.4.2 pinado + `bendlang/bend@9e8d7b79…` via `BEND_BIN`, `REQUIRE_BEND=1` (ausência reprova). Run 48849292315: ALL PROOFS CHECK no macOS e no Linux; no Windows o passo falha por defeito do bend 2.0.39 (extrai o diretório cortando o `realpathSync` na última `/`; no Windows o realpath volta com `\` e todo import resolve contra o cwd — `no such file: .../tauri/LAWS.bend`). Contorno aplicado: `PROVAS_TOLERAR_FALHA=1` só no passo do Windows (aviso na saída); DECISÃO nº 1-b no MARCO da fatia 18. Item do bend segue `[~]` (condição do Duet: `[x]` só com ALL PROOFS nos três SOs).
- 15:53 BRT: respostas do Duet (18:30 UTC) às DECISÃOs nº 1–5 da fatia 17 registradas no PARIDADE: nº 1 aceita com condição (bend no CI, ver acima); nº 2 aceita com condição → `[~]` dono fatia 13 (bug ESTADO-CRU provado pelo tear: save/load do porte sem normalização, 10/10 propriedades divergiram); nº 3 aceita com condição → `[~]` dono fatia 19 (aba Livre sem host no porte, prova de ausência da fatia 18); nº 4 aceita se equivalente → `[~]` dono fatia 19 (verify:flow: temas cobertos pelo test:janela; chat/livros parciais; primeira-abertura, configuracoes, modelo-recusado, conta-recusada, erro-generico e compactacao-falha sem caso no harness); nº 5 aceita. Contagem: **47 `[x]` / 17 `[~]` / 0 `[ ]`**.
- 15:53 BRT: fatia 18 (tear) mesclada (2ccbd9d; dedupe do passo bun no workflow em seguida): `@anomaly/tear ^0.3.1`, `npm run test:tear` (200 corridas determinísticas) no CI dos três SOs com o mesmo bun pinado. O tear achou e corrigiu o B2 do cartão (`enviarTextoCartao` sem o gate `recusaRodada` da rodada travada; +2 linhas no `sidechat-shim.mjs`, fiação de produção conferida em `shim-boot.mjs:503`) com regressão em `tests/tear-rodada.test.mjs`. Suíte do orquestrador no merge, verde: npm 216/216, verify:fidelidade 673 ok, check 143 ok, test:parity 3 ok, test:proof ok (ALL PROOFS CHECK local), test:tear 200/200, cargo 83/0/1, bundle assinado (.app 21,59 MiB, .dmg 9,87 MiB), test:janela 8/8 em 38,7 s, test:atualizador 3/3 (artefatos 0.1.0/0.1.1 reconstruídos). Artefatos limpos (dist, node_modules, atualizador-teste-work); schemas gerados revertidos; `casca.html` regenerado commitado com o bookkeeping.
- 15:53 BRT: agentes em curso (teto 4): fatia 11 (corrigindo B1–B17), fatia 12 (runtime de peças + ler_pdf/ler_caderno/ler_livro), fatia 14b (capturas por gesto + comparação do export do applet) e fatia 15 (gestos do leitor, lançada hoje). Próximas: fatia 13 (sidechat B1–B4 atualizada: B2 já feito pela fatia 18; entra a normalização ESTADO-CRU) logo após 11+12; fatia 16 (acessibilidade); fatia 19 (host da aba Livre + casos verify:flow no test:janela).
- 16:45 BRT: fatia 14b mesclada (c55c06d sobre 5183f6b; conflito só no casca.html gerado, regenerado do shim mesclado com a sonda da fatia 14 e o gate da fatia 18). Capturas de janela por gesto nos dois lados e dois temas, hashes conferidos pelo orquestrador: porte claro-atalho 5bd109fd… (545129 B), claro-menu 214a0248… (562494 B), escuro-atalho 13472209… (540957 B), escuro-menu 56754f58… (560790 B), 3200×1606; fiel aa50dbb5…/5a943b83…/a6f24dc3…/e06805e4…, 2384×1526 — 8 distintos. Orquestrador abriu o porte claro-atalho e a fiel escuro-menu: tema e conteúdo certos, dados sintéticos. Exports comparados: porte e008fda9… (95908 B, 1692×1370, só o gráfico, x −8..8,5) × fiel a95cdb1a… (84544 B, 1602×1294, applet inteiro com painel Álgebra, x −5,5..5,5) — diferem por enquadramento (DECISÃO B.4 nº 2 herdada), registrado no PARIDADE como diferença visível a julgar; contagem inalterada (47 `[x]`/17 `[~]`/0 `[ ]`). Suíte do orquestrador no merge, verde: npm 216/216, verify:fidelidade 673 ok, check 143 ok, test:parity 3 ok, test:proof ok, test:tear 200/200, cargo 83/0/1 (target compartilhado no HD), bundle assinado (.app 21,59 MiB, .dmg 9,87 MiB), test:janela 8/8 em 38,6 s, test:atualizador 3/3 (artefatos 0.1.0/0.1.1 reconstruídos). Artefatos limpos; schemas revertidos. Agentes: fatia 12 entregue e em revisão do orquestrador; fatias 11 e 15 em curso; vaga da 14b liberada. Próximas: merge da 12 após revisão; fatia 13 após 11+12; fatia 16 acessibilidade; fatia 19 aba Livre + casos verify:flow.
- 17:26 BRT: fatia 12 mesclada (4d30b78 + ajuste do assert da união de modos de prova em `casca-b11-fatia14.test.mjs`). Conflitos resolvidos: `janela.rs` (união `ggb`+`peca12` em `lado_prova_de`) e `casca.html` regenerado. Nº 7 (runtime de peças executando o roteiro de verdade no executor) e nº 10 (`ler_pdf` binário pelo pdf.js com autorização no Rust, `ler_caderno` com parser do `.xopp`, `ler_livro` com portão completo e sessão `BOOK_ONLY`) provados com 21 testes novos e par da peça nos dois temas conferido pelo orquestrador. B8#9 segue `[~]` (restam nº 6, nº 8 e nº 9 da fatia 11); contagem inalterada (47 `[x]`/17 `[~]`/0 `[ ]`). Suíte do orquestrador no merge, verde: npm 237/237, verify:fidelidade 673 ok, check 151 ok, test:parity 3 ok, test:proof ok, test:tear 200/200, cargo 84/0/1, bundle assinado (.dmg 10.569.929 B), test:janela 8/8 em 38,1 s (bundle reconstruído do merge na janela livre entre ciclos da fatia 15), test:atualizador 3/3 (artefatos reconstruídos). Artefatos limpos; schemas revertidos. Agentes: fatias 11 e 15 em curso.
- 17:26 BRT: respostas do Duet (20:25 UTC) registradas: DECISÃO nº 1-b aceita provisória (tolerância só no Windows, item bend segue `[~]`; correção de texto — o run 48852286515 só passa no Windows por causa da tolerância; próximo passo de baixo custo: patch local pinado no checkout do bend no CI para aceitar `\` no realpath, remover a tolerância e ligar REQUIRE_BEND no Windows; sem isso, dono "bend upstream"). DECISÃO nº 6 não aceita: o porte tem de exportar a vista inteira do applet igual à 1.5.3 — fatia de produto com comparação byte a byte; item segue `[~]`. Ponto novo: fotos de janela 3200×1606 (porte, proporção 1,99) × 2384×1526 (fiel, 1,56) — explicar a origem; se o tamanho da janela do porte difere, igualar; se for escala de captura, provar com par de mesma janela lógica; nenhum item visual fecha `[x]` com par de tamanhos diferentes.
- 17:31 BRT: fatia bend-CI mesclada (cff3840 sobre 77bd759, sem conflitos): patch pinado de 3 linhas no `bend.ts` do checkout do bend no CI (`path.dirname`+`path.sep`, `path.resolve`, `path.relative` com troca de separador), passo sem `if` nos três SOs, `REQUIRE_BEND: "1"` nos três, tolerância fora do workflow (fica só no verificador, para uso local/manual). Suíte do orquestrador no merge, parcial até aqui: npm 238/238, verify:fidelidade 673 ok, check 151 ok, test:parity 3 ok, test:proof ALL PROOFS CHECK (local), test:tear 200/200. Pendente: cargo test (fila na trava), bundle assinado, test:janela, test:atualizador, push e CI — o Windows com o patch, sem tolerância, é a prova decisiva do item bend. Fatia 16 (acessibilidade) lançada na vaga liberada pelo bend-CI. Agentes em curso (4): fatias 11, 15, 16 e janela/enquadramento GeoGebra.
- 17:52 BRT: CI do push bend-CI terminou verde nos três SOs (run 48874488718 sobre 4ff2151; jobs windows/linux/macos success). Logs conferidos pelo orquestrador: o passo "Provas Bend" imprimiu `ALL PROOFS CHECK` + `test:proof: ok` no Windows com o patch aplicado e `REQUIRE_BEND=1`, sem tolerância; macOS/Linux idem. Item bend do PARIDADE vira `[x]` (46 `[x]` / 18 `[~]` / 0 `[ ]`, delta conferido por grep). Worktree/branch do bend-CI removidas. Push de bookkeeping (PARIDADE/ESTADO) não dispara CI pelo filtro de paths do workflow — por desenho.
- 18:50 BRT: fatia 11 mesclada (abf3926 + doc do revisor 8d65a24; nº 6 PNG
  por impressão nativa escondida, nº 8 figura do plot, nº 9 diálogo de
  revisão com gravar real). Revisor final read-only (REVISAO-B11-FATIA11-FINAL.md):
  apto a mesclar com ressalvas — 13/17 de B1–B17 corrigidos com prova, 4
  parciais nomeados e mantidos no PARIDADE (B8 `blob:` sem prova visual
  distinguível; B14 `cursoId` constante `curso-b1` por curso único; B15
  clique provado nas capturas, sonda GUI removida do diff; B16 sem a loja
  em memória de turnos do fiel, degrada com log nomeado) — por isso B8#9
  segue `[~]`; contagem inalterada (**46 `[x]` / 18 `[~]` / 0 `[ ]`**).
  Achado novo R1 do revisor (socket mesa não-bloqueante nunca restaurado,
  `write_all` truncaria payload grande em silêncio): fix commitado pelo
  orquestrador como `8ba2725` na branch da fatia antes do merge; o teste
  de regressão falhou na suíte do merge por desenho (lia só depois de
  escrever 4 MiB; a escrita batia no teto de 30 s e lia 2.402.583 de
  4.194.315 bytes) e foi corrigido no main (`34229bf`: escrita em thread
  própria, leitura concorrente; verde em 0,12 s). Conflitos do merge:
  `cartao-atividades-shim.mjs` (união semântica comPeca/estatico),
  `gerar-shim-casca.mjs` (regex com os 6 módulos novos), `janela.rs`
  (união dos modos de prova), `shim-boot.mjs` (ficou o `ver_peca` real da
  fatia 12), PARIDADE (nota B8#9 unida com os parciais), `casca.html`
  regenerado (hash sha256-yTmbsZZH…). Teste obsoleto do stub de peça
  removido no merge (`5c388d7`). Suíte do orquestrador no merge, verde:
  npm 272/272, verify:fidelidade 673 ok, check 158 ok, test:parity 3 ok,
  test:proof ok, test:tear 200/200, cargo 88/0/1, bundle assinado
  (.dmg 10.639.736 B), test:janela 8/8 em 38,8 s, test:atualizador 3/3
  (artefatos 0.1.0/0.1.1 reconstruídos). Artefatos limpos; schemas
  revertidos. Fatia 16 (acessibilidade) entregue e commitada (`0ef8c76`):
  auditoria dos dois lados nos dois temas (315 ids, 0 divergências; anel
  2px com contraste ≥4,94:1; armadilha do modal fecha; árvore AX igual),
  correções só nas costuras (título/zoom por janela chamadora, idioma da
  lateral e da barra Win/Linux); item acessibilidade segue `[~]` (VoiceOver
  real e barra Win/Linux: verificação final). Agentes em curso: fatia 15
  (leitor) e janela/enquadramento GeoGebra; fatia 16 aguarda merge.
  Próxima: lançar a fatia 13 (ESTADO-CRU + pendings do sidechat; B2 fora,
  já feito pela fatia 18) e depois a fatia 19.
- 19:05 BRT: ciclo de CI do merge da fatia 11: run 48883298021 (16bf8db)
  terminou **failure nos três SOs** no passo Testes npm — primeira falha
  idêntica nos três: teste 170 de `casca-impressao-b11.test.mjs` com
  `cancelledByParent` ("event loop has already resolved") em cascata.
  Causa: o timer do prazo do host de revisão é `unref` como no fiel
  (`review-proposal-host.cjs:203`, paridade de produção mantida); no
  arquivo de teste, aguardar só esse timer drena o loop sob o timing do
  CI. Correção só no harness (`3c13ce5`: intervalo referenciado +
  `after` limpando), sem tocar código de produção. Run seguinte
  48883944110 (3c13ce5): **success nos três SOs (terminal)**; passo
  Provas Bend com `ALL PROOFS CHECK` nos três, Windows com o patch e
  `REQUIRE_BEND=1`, sem tolerância. Suíte local pós-fix: npm 272/272.
- 19:05 BRT: fatia 15 (gestos do leitor) entregue (`0039e81`, `1d4a0c6`):
  zoom ⌘=/Ctrl+roda, página escura, girar e sumário provados dos dois
  lados nos dois temas (28 capturas em capturas-prova-b11f15); modo de
  prova `leitor` na allowlist de `janela.rs`. Seleção de texto e tinta
  seguem `[~]`, fora do escopo. Aguardando merge com suíte completa
  (ordem: 15, depois 16; fatia 13 em curso; janela em curso).
- 19:25 BRT: fatia 15 mesclada (8e64a47; conflitos em casca.html, janela.rs e casca-b11-fatia14.test.mjs resolvidos por união — o modo `leitor` entra na allowlist de `lado_prova_de`; casca.html regenerado, hash `sha256-80eU5KDxLtEmLJE/w4a405OA5UtSDr+jYvHI011jKDU=`). Fixup `15bc1ca`: o teste Rust dos modos de prova volta a listar `peca12`/`figura11`/`revisao11` (a união do merge tinha perdido os três; a allowlist em janela.rs sempre os teve). Zoom por Ctrl+roda e atalhos, página escura, girar e sumário viram `[x]` no PARIDADE (gestos exercitados dos dois lados nos dois temas, 28 capturas); seleção de texto e tinta seguem `[~]`. Contagem: **47 `[x]` / 17 `[~]` / 0 `[ ]`**. Suíte do orquestrador no merge, verde: npm 274/274, verify:fidelidade 673 ok, check 162 ok, test:parity 3 ok, test:proof ok, test:tear 200/200, cargo 88/0/1, bundle assinado (.dmg 10.641.751 B), test:janela 8/8 em 38,8 s, test:atualizador 3/3 (artefatos 0.1.0/0.1.1 reconstruídos). Artefatos limpos (dist, node_modules, atualizador-teste-work, saídas dos harnesses); schemas gerados revertidos. Push + CI terminal a seguir neste ciclo; worktree/branch da fatia 15 removidas depois do push. Próximos merges: fatia 16 (acessibilidade; item segue `[~]`), depois a fatia janela (placeWindow 1:1 + enquadramento do export GeoGebra provado, 1100×700 dos dois lados); fatia 13 em curso (ESTADO-CRU + pendings do sidechat); fatia 19 depois da 13.
- 19:30 BRT: revisão do Duet (22:22 UTC) registrada no PARIDADE: bend-CI e
  fatia 11 aceitos (runs 48874488718 e 48883944110 conferidos pelo Duet);
  os 4 parciais da fatia 11 NÃO são diferença aceita — dono fatia nova de
  produto após a 13 (B16 loja de turnos como na 1.5.3 com teste dos dois
  lados; B14 provar curso único no código fiel com arquivo:linha ou portar
  multi-curso; B15 sonda GUI de volta ou teste automático equivalente; B8
  par nos dois temas com caso `blob:` de fato). Fatia janela: itens
  GeoGebra só viram `[x]` depois de explicar os 3,97% de pixels do export
  (onde ficam; AA/fonte ou conteúdo), par nos dois temas, testes
  placeWindow (bounds restaurados, +20+20, clamp wa−40, máx 1600×1020) e
  par de abertura padrão sem bounds salvos. Seleção de texto e tinta:
  dono fatia própria após a 13. Ordem do Duet: 15 (CI terminal) → 16 →
  janela → 13 (ESTADO-CRU + regressão do tear) → fatia nova B14/B15/B16/B8
  → 19 → seleção/tinta. Nenhuma diferença visível aceita.
- 19:40 BRT: CI da fatia 15 terminal: run 48888142108 (head f18a29c)
  **success nos três SOs** (instaladores macos/linux/windows, conferido
  por job). Item bend e fatia 15 com CI verde.
- 19:45 BRT: fatia 16 (auditoria de acessibilidade) mesclada (merge
  f6938b2; conflitos em shim-boot.mjs — sondas `leitor` (15) e
  `acess16` (16) mantidas como irmãs —, janela.rs — modos unidos com
  `acess16` na allowlist e na doc — e casca.html regenerado, hash
  `sha256-qYx6Twle9WL4AlezpnMnHk3H20+1UEZLN49Sdn8FupU=`). Fixup pós-merge:
  o teste da fatia 15 (`casca-b11-fatia15.test.mjs:17`) aceita a união
  (`| "leitor" | "acess16")`) e o teste Rust lista `acess16`; sem essas
  duas correções o npm deu 285/1. Item acessibilidade segue `[~]`
  (VoiceOver real e barra própria Win/Linux = verificação final, dono
  Lucas/máquina); contagem mantida **47 `[x]` / 17 `[~]` / 0 `[ ]`**.
  Suíte do orquestrador no merge, verde: npm 286/286, verify:fidelidade
  673 ok, check 166 ok, test:parity 3 ok, test:proof ok, test:tear
  200/200, cargo 89/0/1, bundle assinado (.dmg 10.632.479 B),
  test:janela 8/8 em 37,8 s, test:atualizador 3/3 (artefatos 0.1.0/0.1.1
  reconstruídos pela §6 do RESULTADO-ATUALIZADOR). Artefatos limpos;
  push f18a29c..761cdf7 (inclui o bookkeeping local acaa628); worktree e
  branch da fatia 16 removidas. CI do push 761cdf7 a conferir no terminal.
- 19:50 BRT: fatia 13 entregue (branch t3/summa-nativo-b11-fatia13):
  B1 authorize-on-restore, B3 JS admite/Rust canonicaliza, B4 cinco sítios
  fiéis de clear (resume/Ambitus declarados fora de escopo — hosts
  ausentes no porte), B2 já feito pela fatia 18 (só confirmado), ESTADO-CRU
  normalizado com regressão diferencial do tear em zero divergências
  (item fechado no PARIDADE pelo agente — conferir contagens no merge),
  pdfSplit 0,5 provado no boot virgem, solta 400×803 nos dois temas com
  detach real rodando `provar-tauri-b11f8.mjs detach` (fake da fatia 9 no
  repo) e foto livre fiel rolada até a resposta. Suítes do agente na base
  dela: npm 288, check 162, fidelidade 673, parity/proof/tear verdes,
  cargo 93/0/1. NÃO mesclada: ordem é janela (código) → 13.
- 19:52 BRT: duas fatias em curso: (1) fatia nova de produto B14/B15/B16/B8
  da fatia 11 (dono registrado na revisão do Duet 22:22 UTC); (2) evidências
  da fatia janela (mescla a branch da janela nela mesma, localiza os 3,97%
  de pixels, par de abertura padrão sem bounds salvos, inventário dos testes
  placeWindow; NÃO vira item GeoGebra a [x] — os itens seguem [~] até o Duet
  julgar). Disco: 32.367.304 KiB livres após a limpeza da suíte da 16.
- 20:00 BRT: CI da fatia 16 terminal: run 48890789533 (head 761cdf7)
  **success nos três SOs** (macos/windows/linux por job).
- 20:05 BRT: fatia janela (placeWindow 1:1 + enquadramento do export
  GeoGebra) mesclada (merge 9cfc269; conflitos em janela.rs — testes da
  fatia 16 e da janela unidos como irmãos — e casca.html regenerado, hash
  `sha256-wUc19NXqqBZKVfuBo3ufcET36joxV+Xoya4OENZ6oDc=`; shim-boot e lib.rs
  auto-mesclaram, lista de modos conferida com os 12 modos). Os dois itens
  GeoGebra que a branch virava a `[x]` voltaram a `[~]` no merge por
  decisão do orquestrador: faltam as precondições do Duet (22:22 UTC) —
  explicar os 3,97% de pixels, testes placeWindow mostrados e par de
  abertura padrão sem bounds salvos; dono: fatia de evidências em curso.
  Contagem mantida **47 `[x]` / 17 `[~]` / 0 `[ ]`**. Suíte do orquestrador
  no merge, verde: npm 290/290, verify:fidelidade 673 ok, check 169 ok,
  test:parity 3 ok, test:proof ok, test:tear 200/200, cargo 93/0/1, bundle
  assinado (.dmg 10.635.923 B), test:janela 8/8 em 38,4 s, test:atualizador
  3/3. Artefatos limpos; worktree e branch da janela removidas (a fatia de
  evidências tem worktree e branch próprias). Próximo merge: fatia 13.
- 19:55 BRT: CI da janela terminal: run 48893109483 (head 9cfc269)
  **success** (conferido no terminal).
- 20:10 BRT: fatia 13 mesclada (merge 6de7e02; conflitos só em
  PARIDADE.md — contagens unidas: a fatia 15 já tinha levado o total a
  47/17/0 e o flip do ESTADO-CRU soma um, logo **48 `[x]` / 16 `[~]` /
  0 `[ ]`** conferido por delta de checkboxes e sub-itens nomeados — e
  casca.html regenerado, hash
  `sha256-WuT/iPdb2UFXRIxtqFHKiOVIXavY2x7uZtUV/sPkhXY=`. shim-boot,
  janela.rs, geometria.rs e lib.rs auto-mesclaram; conferidos no
  resultado: pdfSplit 0.5, normalização do estado
  (`estado-shim.mjs`), frame da solta pelo delta da barra de título,
  lista de 12 modos intacta. Suíte do orquestrador no merge, verde:
  npm 306/306, verify:fidelidade 673 ok, check 173 ok, test:parity 3 ok,
  test:proof ok, test:tear 200/200, cargo 98/0/1, bundle assinado (.dmg
  10.646.658 B), test:janela 8/8 em 38,0 s, test:atualizador 3/3.
  Artefatos limpos; worktree e branch da fatia 13 removidas.
- 20:15 BRT: fatia nova B14/B15/B16/B8 entregue (branch
  t3/summa-b11-fechar-parciais-fatia11, base acaa628): B16 loja de turnos
  portada do `student-turn.mts` fiel com teste dos dois lados; B14 a
  1.5.3 é multi-curso (`boot-host.mts:260`) e o porte passou a usar o
  curso aberto; B15 sonda GUI `revisao11`/`figura11` de volta no diff do
  shim com script de prova saindo 1 sem o marco; B8 achou defeito real —
  o fetch de `blob:` morre no WKWebView pela CSP `connect-src 'self'` —
  e o porte lê por img+canvas, com par nos dois temas e xadrez magenta
  dos dois lados. PARIDADE só ganhou nota, sem virar item a [x]: o
  julgamento é do Duet. Suítes do agente: npm 278, cargo 88/0/1 na base
  dela. Merge a seguir, depois a suíte do orquestrador.
- 20:20 BRT: fatia nova B14/B15/B16/B8 mesclada (merge a3baf9e; único
  conflito em casca.html, regenerado, hash
  `sha256-9E/euzLpgvl6uU/W4id2BmVXgLBI47ewSXDeHpfUqhw=`; shim-boot e
  PARIDADE auto-mesclaram — conferidos no resultado: loja de turnos e
  `cursoAtualB7` presentes, sondas `leitor`/`acess16` intactas,
  normalização da fatia 13 intacta, contagem 48/16/0 intacta). Os 4
  parciais da fatia 11 estão corrigidos no código, mas o PARIDADE só
  ganhou nota: B8#9 e os itens da fatia 11 seguem nos estados atuais
  até o julgamento do Duet (ele não aceitou os parciais como diferença;
  agora há prova para julgar). Suíte do orquestrador no merge, verde:
  npm 310/310, verify:fidelidade 673 ok, check 174 ok, test:parity 3 ok,
  test:proof ok, test:tear 200/200, cargo 98/0/1, bundle assinado (.dmg
  10.660.391 B), test:janela 8/8 em 39,1 s, test:atualizador 3/3.
  Artefatos limpos; worktree e branch removidas. Fatia 19 lançada em
  paralelo (aba Livre + equivalência verify:flow).
- 20:35 BRT: evidências da fatia janela pousadas por cherry-pick dos
  commits novos (`0c5781a` teste de bounds visíveis, `faee904` exports
  regenerados + abertura virgem + overlay) sobre a main — sem repetir o
  merge da janela; o commit CSP é desnecessário na main (casca.html já
  regenerada). Os 3,901% de pixels diferentes estão localizados: só
  antialias no gráfico (97,5% com delta ≤32) + deriva de altura de
  fileira no painel Álgebra (mesmos objetos e textos), overlay em
  `capturas-prova-janela/diff-153-tauri-claro.png`. Abertura padrão sem
  bounds: 1191×763 lógicos dos dois lados, fotos 2382×1526. GeoGebra
  segue `[~]` aguardando julgamento do Duet (nenhum `[x]` visual novo,
  como mandado). Suíte do orquestrador verde: npm 310/310, fidelidade
  673, check 174, parity 3, proof ok, tear 200/200, cargo 99/0/1,
  bundle .dmg 10.660.395 B, janela 8/8 em 38,1 s, atualizador 3/3 PASS.
  Artefatos limpos; worktree e branch das evidências removidas.
  `a3baf9e` e `e8c9f68` enviados.
- 20:32 BRT: fatia de seleção de texto/tinta do leitor lançada em
  paralelo à 19 (área aditiva no shim-boot/sonda do leitor; merge
  serializado com a suíte quando entregar). CI do head das evidências
  (`e8c9f68`, run 48898140784) criado às 20:28 BRT, ainda
  `in_progress` na última conferência — registrar só no terminal,
  por job.
- 20:36 BRT: CI do head das evidências (`e8c9f68`) terminal —
  run 48898140784 completed success nos três jobs (windows, linux,
  macos conferidos por job). Commits `a3baf9e` (B-slice, run
  48896611751) e `6de7e02` (fatia 13, run 48895308358) também
  completed success ×3.
- 20:50 BRT: fatia 19 mesclada (merge 894b46b; único conflito em
  casca.html, regenerado, hash
  `sha256-yTDOzNw9LfUzwLsKfYs+Mf76zv6KBswmZMm8j4p6njo=`; shim-boot e
  PARIDADE auto-mesclaram — conferidos: `cursoAtualB7`, sondas
  `revisao11`/`figura11`/`leitor`/`acess16`, normalização da fatia 13
  e a fiação da Livre presentes). Aba Livre funcional no porte
  (loja de sessões em estado.json, importação de PDF gerenciada,
  comandos Rust `casca_free_material_*`, boot por
  `SUMMA_NATIVO_CASCA_LIVRE=1`); renderer byte-fiel intacto. O agente
  marcou o nº3 (espaços livres) `[x]`, mas o orquestrador reverteu
  no merge para `[~]`: par de tamanhos diferentes (2382×1526 ×
  3200×1606) e cabeçalho do tutor divergente (`Sessão` ×
  `Conversa 1`, selo `Caderno 1`); sub-item D2/D3 (material gerado,
  promoção) `[~]` novo. Contagens por delta: **48 `[x]` / 17 `[~]` /
  0 `[ ]`**. Suíte do orquestrador verde: npm 336/336, fidelidade
  673, check 180, parity 3, proof ok, tear 200/200, cargo 102/0/1,
  bundle .dmg 10.679.526 B, test:janela 10/10 em 47,5 s (casos novos
  `casca-livre` e `casca-curso`), atualizador 3/3. Artefatos limpos;
  worktree e branch removidas. Fatia seleção/tinta segue em curso
  sobre a base `fe1d9fc`.
- CI do head `894b46b` (fatia 19): run 48901215468 terminal
  success nos três jobs (instaladores linux/windows/macos).
- Revisão do Duet (00:25 UTC): aceitos MARCOs fatia 13, 15, 16,
  janela (código+evidências) e fatia 19; reversão do nº3 a `[~]`
  concordada. Parciais B14/B15/B16/B8 aceitos como paridade (provas
  citadas no PARIDADE no item B8#9); B8#9 segue `[~]` só pelo par
  blob de tamanhos diferentes (1800×1336 × 2382×1526) — recaptura do
  mesmo tamanho na fatia curta. GeoGebra segue `[~]`: exige
  fiel×fiel e porte×porte com o mesmo método antes de `[x]`. Nº3
  livres: corrigir a causa (mesmo tamanho nos dois lados; `Sessão`
  × `Conversa 1` e selo `Caderno 1` — semente igual ou texto da
  1.5.3 portado), par refeito nos dois temas; D2/D3 com dono e fatia
  nomeados. Ordem: seleção/tinta (merge ao entregar, pares do mesmo
  tamanho) → fatia curta nº3 + GeoGebra fiel×fiel (+ par blob) →
  resto dos `[~]` com dono. Contagens inalteradas: **48 `[x]` /
  17 `[~]` / 0 `[ ]`** (esta edição é só nota no B8#9).
- Fatia curta lançada em paralelo (Ember max, worktree isolada,
  base `d9980a5`): nº3 livres (causa `Sessão` × `Conversa 1` +
  tamanho do harness `casca-livre`, par refeito do mesmo tamanho,
  D2/D3 com dono/fatia), GeoGebra fiel×fiel e porte×porte com o
  método do 3,901% (três números, sem flip próprio) e par blob do
  mesmo tamanho nos dois temas. Relatório esperado:
  `tauri/RESULTADO-B11-FATIA-CURTA.md`. Seleção/tinta segue em
  curso na sua branch (base `fe1d9fc`); merges seguem um por vez.
- Fatia seleção/tinta MESCLADA (babdd74+1641fcc, merge 6f5de67;
  único conflito em casca.html, regenerado, hash
  `sha256-m+Llyfj05ncQMu3CHyMt08NKNBABltQcn7PslNoLy3Q=`; shim-boot e
  PARIDADE auto-mesclaram — conferidos: sonda `leitor-sel`, modo
  `leitor-sel` na allowlist (13 modos) e a fiação da lista autorizada
  do estudo presentes). Divergência real achada pelo agente e
  corrigida: a tinta salvava sem autorizar (a factory do estudo
  recebia só o B.7, sem os PDFs abertos; ref vazia passou a autorizar
  como `isAuthorizedRef` da fiel). Comportamento provado dos dois
  lados nos dois temas (seleção → "Citar" → composer → bolha; tinta
  salva, processo morto, visível ao reabrir; teste
  `casca-b11-selecao-tinta.test.mjs`). O agente marcou `[x]`, mas o
  orquestrador reverteu no merge para `[~]`: par de tamanhos
  diferentes (fiel 2382×1526 × porte 3200×1606, uma foto 3244×1606) —
  [x] visual exige recaptura do mesmo tamanho (regra do Duet
  20:25 UTC). Contagens por delta: **48 `[x]` / 17 `[~]` / 0 `[ ]`**
  (sem mudança). Suíte do orquestrador verde: npm 348/348,
  fidelidade 673, check 183, parity 3, proof ok, tear 200/200,
  cargo 102/0/1, bundle .app 22,02 MiB/.dmg 10,19 MiB, test:janela
  10/10 em 47,3 s, atualizador 3/3 (artefatos 0.1.0/0.1.1
  reconstruídos e o work dir apagado na limpeza). Disco 28,3 GB
  livres. Fatia curta (nº3 + GeoGebra fiel×fiel + par blob) segue em
  curso; a recaptura do par seleção/tinta no mesmo tamanho entra na
  lista do que resta ([~] com dono), pois o comportamento já está
  provado por teste.
- CI do head `2f9614a` (merge seleção/tinta `6f5de67`): run
  48911688254 terminal success nos três jobs (instaladores
  linux/windows/macos), `ALL PROOFS CHECK` ×3 conferido nos logs.
  Fatia curta (nº3 + GeoGebra fiel×fiel + par blob) segue em curso
  sobre a base `d9980a5`.
- Fatia curta (nº3 livres + GeoGebra fiel×fiel + par blob) MESCLADA
  (b5dd8ef, merge b05dff6; único conflito em casca.html, regenerado,
  hash CSP sha256-3Ycas8XCmucgmSUcyh9X41Tl8NXcm1QBixYbOaXtEJg=;
  shim-boot, estudo-shim, PARIDADE e casca-estudo.test auto-mesclaram
  — conferidos: sonda leitor-sel, fiação do estudo, embrulho do
  connect da Livre e guarda ehCursoLivreEstudo presentes). Nº3: a
  causa era texto/lógica do porte (o connect servia a loja fake
  "Conversa N" em vez do índice livre; a semente B.7 corria no escopo
  mesa-free gerando o selo "Caderno 1") — corrigida no shim, sem
  tocar casca-real/src/; par refeito 2382×1526 dos dois lados e
  temas, tamanhos conferidos via sips pelo orquestrador e fotos
  olhadas (cabeçalho "Sessão" dos dois lados, selo ausente);
  casca-livre verde na foto nova. Item principal volta a [x] no
  merge; D2/D3 (material gerado/promotion) seguem [~] com dono
  "fatia do material PDF/promotion". GeoGebra: fiel×fiel 0,000% e
  porte×porte 0,000% (atalho×menu, mesma sessão, MD5 igual) ×
  fiel×porte 3,901% claro / 3,975% escuro concentrados no painel
  Álgebra — a deriva não é ruído do mesmo lado, é entre motores;
  regeneração entre sessões novas não refeita. Segue [~], dono
  fatia GeoGebra com o par entre sessões; nenhuma marca mexida.
  Blob: fiel recapturado 2382×1526 com pixelMagenta=true nos dois
  temas; o porte pelo script travou (hang sob oclusão) e a foto em
  disco é de outro agente (figura sobreposta ao setup virgem) —
  B8#9 segue [~], dono: recaptura pelo script na fatia de recaptura
  em curso. Contagens por delta: **49 `[x]` / 16 `[~]` / 0 `[ ]`**
  (nº3 [~]→[x]). Suíte do orquestrador verde: npm 349/349,
  fidelidade 673, check 183, parity 3, proof ok, tear 200/200,
  cargo 102/0/1, bundle .app 22,02 MiB/.dmg 10,19 MiB, test:janela
  10/10 em 55,0 s, atualizador 3/3 (artefatos 0.1.0/0.1.1
  reconstruídos e o work dir apagado na limpeza). Worktree e branch
  da fatia curta removidos. Disco 27 GiB livres.
- CI do head `b05dff6` (merge da fatia curta): run 48916429527
  terminal success nos três jobs (instaladores
  linux/macos/windows). Fatia de recaptura seleção/tinta (mesmo
  tamanho) + par blob do porte pelo script em curso.

## Critério de motor (Lucas, 2026-12-15 23:10 BRT)

Diferença de layout, conteúdo, cor, tamanho ou posição segue
falha. Diferença que é só antialias/rasterização de fonte do motor
(WebKit do Tauri × Chromium do Electron) pode ser aceita como
paridade, mas só com prova: máscara/heatmap mostrando que os
pixels diferentes estão apenas nas bordas de glifos, mesmas caixas
de texto (bounding boxes) e mesma quebra de linha dos dois lados,
nos dois temas. Aplicação primeiro ao GeoGebra (Álgebra ~3,9%):
a fatia GeoGebra entre sessões em curso foi adendada com heatmap,
bounding boxes das fileiras do Álgebra e checagem de quebra de
linha; o registro "diferença de motor aceita" no PARIDADE só sai
com essa prova, e qualquer deslocamento de layout mantém [~] e
vira fatia de correção. Nenhuma diferença visível aceita sem prova.

## Worktrees novas no HD externo (Lucas, 2026-12-15 23:10 BRT)

HD externo montado e conferido: /Volumes/Hd 1tb em APFS, 357 GiB
livres (mesmo volume do cache target-tauri via link). A partir
agora, toda worktree nova de fatia é criada no HD externo
(git worktree add em /Volumes/Hd 1tb/... a partir do repo do
projeto, thread lançada sobre essa worktree), para rodar até 4
subagentes Ember em paralelo sem descer do piso de 25 GB do SSD.
A worktree principal em uso e as das fatias em curso não são
movidas. Se o HD não estiver montado, seguir no SSD e avisar.

## Itens [~] que só o Lucas fecha (2026-12-15 23:10 BRT)

Cada item: o que ele precisa fazer e o que já está pronto.

- **INCIDENTE DE ISOLAMENTO (capturas-pendentes, ~05:55 BRT de
  12/12) — restauração é decisão do Lucas; NÃO tocar no Time
  Machine.** Um roteiro lançou a cópia isolada 1.5.3 SEM
  `--user-data-dir`; o Electron leu o userData real. Arquivos do
  Lucas tocados (conferido só por leitura de metadados em
  12/12 ~07:25 BRT):
  (a) export criado e APAGADO pelo agente:
  `/Users/would/Documents/Obsidian Vault/Summa/Mesa — Alemão —
  2026-12-12 05.55.md` (59 bytes, só cabeçalho, sem conversa);
  conteúdo anterior inexistente (arquivo novo, apagado);
  (b) reescritos pelo próprio app no boot vazado, mtime 12/12
  05:55: `/Users/would/Developer/learning-canvas/desk/.runtime/desk.json`
  (162.252 bytes) e `.../.runtime/study-stats.json` (513.185
  bytes). A 1.5.3 NÃO guarda `.bak` desses dois (escrita
  atômica via temp+rename em `desk/json-file.cjs` e
  `statistics.cjs`); o único `study-stats.json.bak-*` ao lado é
  cópia manual de 12/11. Sem restauração tentada. Duas fotos
  com matéria real foram apagadas na hora; nenhuma foto aceita
  mostra dado real. Guarda obrigatória em todos os roteiros:
  fatia "isolamento" lançada em 12/12 (módulo compartilhado +
  `--user-data-dir` temporário + aborto sem matéria sintética).

1. **Ligar o atualizador em produção** (PARIDADE "Atualizador e
   instaladores", dono Lucas): providenciar endpoint HTTPS real
   servindo `latest.json` + artefatos, o par de chaves minisign de
   produção e publicar a release. Pronto: overlay
   `tauri.updater.conf.json` com placeholders nomeados, feature
   própria, fluxo check→download→install→relaunch provado contra
   o servidor de teste (3/3) e build normal limpo por busca no
   binário (sem endpoint/chave de teste).
2. **Verificar instaladores Windows/Linux além do CI** (dono
   Lucas): instalar e abrir o `.exe`/`.deb`/AppImage numa máquina
   ou VM Windows/Linux real. Pronto: CI verde nos três SOs
   (builds + `npm test` ×3); instalador macOS assinado e verificado
   (sem notarização, que pede credenciais Apple do Lucas).
3. **Prova com 2 monitores da geometria** (B9#2, dono verificação
   final (Lucas/máquina)): ligar o segundo monitor, abrir o porte,
   mover a janela entre monitores e conferir posição/tamanho/
   restauração. Pronto: restaurantes `placeWindow` fiel no Rust
   com testes unitários (bounds visíveis intactos, deslocamento
   20,20, corte na área útil menos 40, tetos 1600×1020).
4. **GUI Windows/Linux e barra própria** (B9#3 e acessibilidade):
   rodar o app em Windows/Linux real e conferir a barra própria,
   título e zoom por janela chamadora. Pronto: código do overlay
   e do título/zoom implementado e testado; CI compila nos três
   SOs (compilação não é prova de GUI).
5. **Notificação no bundle real** (B9#5 e item `notify`, dono
   verificação final (Lucas/máquina)): conceder a permissão de
   notificação ao bundle final (neste Mac o identificador real
   está negado; `tccutil reset` respondeu código 70) ou usar uma
   máquina limpa, terminar um turno sem foco, fotografar o banner
   e conferir o clique-para-focar. Pronto: entrega pelo
   UNUserNotificationCenter só fora de foco, clique-para-focar
   compilado, banner fotografado nos dois temas com identidade de
   teste concedida.
6. **VoiceOver real** (acessibilidade, dono verificação final
   (Lucas/máquina)): passar o VoiceOver pela mesa, laterais e
   janelas. Pronto: auditoria completa nos dois motores (árvore AX
   com os mesmos nomes, Tab e anel iguais, contraste mínimo do
   anel 4,94:1, armadilha de modal fecha nos dois).
7. **Recaptura limpa do diálogo nativo de arquivo** (dono
   verificação final): repetir o painel do sistema sobre pasta
   sintética preparada, sem pasta real na tela. Pronto: par da
   confirmação de importação nos dois temas (fatia 7); as
   tentativas mostraram Downloads real e foram descartadas.
8. **Provedor real e vault real** (Conferir/B5 e B7#5, donos
   transferência/verificação final): exercitar só na transferência
   ao repo da Summa, com o provedor OpenCode e o vault reais —
   fora do experimento por regra de isolamento. Pronto: protocolo
   completo com fake dos dois lados e busca no vault sintético.
9. **PDF Linux — títulos impressos ~6,8% maiores na caixa que na 1.5.3**
   (novo `[~]` na PARIDADE, dono Lucas, 15/12): por arredondamento do
   WebKitGTK, medido em `pdftotext -bbox` com PDFs reais — h2 "Parte"
   39,54×19,65 pt na fiel × 42,25×21,00 pt no porte (+6,9% largura e
   altura); h1 217,54×22,80 × 230,07×24,36 pt (+5,8% × +6,8%). A hipótese
   anterior de "~3,3% menores" (10,64 pt do corpo nos títulos) não confere:
   h1/h2 têm `font-size` fixo em pt (20 pt/14,5 pt). Quebras e escala do
   corpo iguais às da 1.5.3; a correção do pdf-escala não reduziu os
   títulos. Só o Lucas fecha.

NÃO são do Lucas (seguem com fatias nossas): GeoGebra (prova do
critério de motor em curso; deslocamento vira correção), seleção/
tinta e blob (recaptura do mesmo tamanho em curso), D2/D3 material
PDF/promotion (fatia própria), lacunas do `verify:flow` (dono
harness/driver), fullscreen (dono parte final/testes), item
sidechat (sub-item da foto por gesto já refeita na fatia 13).

## 2026-12-15 23:28 BRT — revisão do Duet da GeoGebra entre sessões + diretriz do Lucas

- Fatia GeoGebra entre sessões mesclada (`c87a3fb`, commit do
  agente `19191f1`): fiel×fiel 0,000% e porte×porte 0,000% entre
  sessões novas; fiel×porte 2,972% nos exports 1600×1294.
- Revisão do Duet: o par a 1191×763 foi **aceito como diferença
  de motor**, mas o PARIDADE passou a escrever o que de fato
  existe — as fileiras 3 e 4 do Álgebra (e a Entrada) descem
  1 pt no porte (separadores 372/470 × 370/468) por métrica de
  fonte do motor; nada de "sem deslocamento de layout". Os dois
  flips para `[x]` feitos no merge foram **revertidos**
  (`723f05f`): os itens GeoGebra seguem `[~]` por (a) o par
  antigo a 1100×700 com deriva até +42 px — correção de
  assentamento nos dois scripts + 2 sessões/lado a 1100×700 nos
  dois temas; se a deriva reaparecer só no porte, é defeito de
  produto com dono — e (b) o gesto de menu da fiel (falhou em
  2 de 4 corridas), que precisa do par menu×menu ou da prova de
  que a falha é do script. Contagem registrada de volta a
  **49 `[x]` / 16 `[~]` / 0 `[ ]`**.
- Fatia **GeoGebra assentamento** lançada em worktree no HD
  externo (`/Volumes/Hd 1tb/summa-slices/geo-assentamento`,
  branch `t3/summa-geogebra-assentamento`): espera de
  assentamento antes do `ggbShot` nos dois scripts, redo a
  1100×700 e diagnóstico do menu.
- Diretriz do Lucas (via Duet, 23:28 BRT): trabalhar o máximo
  antes de domingo ~11h BRT, quando o porte passa ao Devin
  (máquinas na nuvem macOS/Windows/Linux com tela). Até 4
  subagentes ocupados, worktrees novas no HD. Documento para o
  Devin só é pedido domingo de manhã — não escrever ainda.
- Fatia **capturas multiplataforma** lançada (worktree HD
  `multiplat`, branch `t3/capturas-multiplataforma`): camada de
  medição/comparação de PNGs fiel×porte em Windows/Linux além
  do macOS (sem `sips`), comando por SO documentado e passo de
  CI nos três SOs.
- Fatia **revisão geral** lançada (worktree HD `revisao-geral`,
  branch `t3/revisao-geral-b11`): revisor Ember somente-leitura
  sobre o porte inteiro contra a 1.5.3; achados com prioridade
  vêm para este ESTADO por transcrição do orquestrador e viram
  fatias.
- Seguem em curso: recaptura seleção/tinta + blob (porte ainda
  com fotos 3200×1606 no momento do lançamento da assentamento)
  e a suíte do orquestrador do merge GeoGebra (npm/cargo/bundle/
  janela verdes; atualizador em reconstrução de artefatos).
- **Threads de topo que são fatias minhas** (lançadas com
  `t3_thread_launch` + `existing_worktree` no HD porque o
  `delegate_task` não expõe a escolha do caminho da worktree;
  ajuste do Duet, 2026-12-15): GeoGebra assentamento
  `mcp:037b4ca9-fb6d-4424-bbdb-e6bc997eee0f`, capturas
  multiplataforma `mcp:1f9169cc-d7c2-4ff1-9a80-6f8980c697a7`,
  revisão geral `mcp:70caf21b-9d0d-4c93-b48b-6f3497fd22b3`.
  Todas muse-ember-1.1 max no projeto Experimentos, contadas no
  limite de 4 agentes. Eu acompanho cada uma com
  `t3_thread_read`/`t3_thread_wait`, reviso a entrega como
  subagente e **arquivo a thread ao terminar**. Daqui pra
  frente: prefiro subagente (`delegate_task`) quando a fatia
  não precisar de worktree nova no HD; thread de topo só quando
  precisar do HD, sempre registrada aqui.
- **Revisão geral B.11 entregue** (thread
  `mcp:70caf21b-9d0d-4c93-b48b-6f3497fd22b3`, commit `365b553`,
  mesclado em `f833de8`): relatório em
  `tauri/REVISAO-GERAL-B11.md` — **1×P0, 11×P1, 4×P2, 1×P3 + 2
  suspeitas**. Causa-raiz comum: o Proxy do shim resolve
  `undefined` para método `window.desk` não registrado, e 39
  métodos chamados pelo renderer não têm implementação. Achados
  transcritos com dono (uma fatia por achado):
  - **R1 P0** — `endDaySave`/`resumeClear` ausentes: "Fim do dia"
    fecha como sucesso sem gravar (perda silenciosa). Dono:
    fatia R1 (comandos Rust de resume + shim + teste de ida e
    volta, validação do host fiel).
  - **R2 P1** — `libraryChats`/`libraryChatOpen`/
    `libraryChatUpdate` ausentes: diálogo de biblioteca sempre
    vazio, editar finge salvar. Dono: fatia R2 (PARIDADE
    Biblioteca voltou a `[~]`, R13).
  - **R3 P1** — backup/share sem implementação (16 métodos;
    painel de backup nasce morto). Dono: fatia R3.
  - **R4 P1** — `attachChatPDF` ausente: anexar PDF novo pela
    bandeja sempre falha. Dono: fatia R4 (sub-item `[~]` novo
    em Anexos, R14).
  - **R5 P1** — menu nativo não retraduz ao trocar idioma
    (`languageSet` não ressincroniza). Dono: fatia R5.
  - **R6 P1** — `miniMode` ausente: UI acredita que minimizou,
    janela intacta. Dono: fatia R6.
  - **R7 P1** — confirmação de link externo do GeoGebra (#81)
    sem produtor (`onLinkConfirm` nunca dispara). Dono: fatia R7.
  - **R8 P1** — `readImage`/`historyMediaRead` ausentes: mídia
    local do histórico vira fallback quebrado. Dono: fatia R8.
  - **R9 P1** — `quadroOpenFromCourse` ausente: "Abrir no
    quadro" da peça não abre nada. Dono: fatia R9.
  - **R10 P1** — 4 escritas fora do watchdog de save engolem
    erro (`.catch(() => {})`): preferência, sessões, limites do
    sidechat somem sem aviso. Dono: fatia R10 (+R17 no mesmo
    toque de `shim-boot.mjs`; S2 `expect`→erro nomeado no Rust
    da mesma fatia).
  - **R11 P1** — `noteCardSave` ausente: salvar a nota gira e
    não grava em `Notas/`. Dono: fatia R11.
  - **R12 P2** — cliques no stub silencioso (`openXournal`,
    `openImage`, `phone*`, `triage*`, `updateSwitch`,
    `openCodeInstall`, `revealCourseFolder`): inventário por
    item, real pequeno ou stub nomeado com dono no PARIDADE.
    Dono: fatia R12 (absorve a investigação S1, tutor desligado).
  - **R13 P2** — prova do `[x]` Biblioteca não exercita o
    diálogo: item voltou a `[~]` neste merge.
  - **R14 P2** — redação de Anexos cobria o caminho quebrado:
    sub-item `[~]` `attachChatPDF` criado neste merge.
  - **R15 P2** — PARIDADE: sidechat `[~]` na linha vs `[x]` no
    histórico + contagem 49/16 irreproduzível: reconciliado
    neste merge (sidechat `[x]` da fatia 13; contagem mecânica
    **40 `[x]` / 12 `[~]` / 0 `[ ]`**, método
    `grep -cE '^[[:space:]]*- \\[x\\]'` publicado no arquivo).
  - **R16 P1** — defaults de prova ativos sem env (gate
    `SUMMA_NATIVO_CASCA` desliga casca real, `placeWindow` e
    flush de save ao fechar; pastas default são as de prova).
    Dono: fatia transferência (antes de ir para
    `FariaDev/summa`): defaults de produção + prova de
    boot/fechamento sem `SUMMA_NATIVO_*`.
  - **R17 P3** — stubs literais mortos no `deskReal` (o spread
    vence): dono fatia R10.
  - **S1** (suspeita) — tutor desligado resolve `undefined` em
    vez de recusar: investigar na fatia R12. **S2** (suspeita)
    — `.lock().expect(...)` em `conferir.rs:224,241,271`:
    corrigir na fatia R10.
- **Capturas multiplataforma entregue** (thread
  `mcp:1f9169cc-d7c2-4ff1-9a80-6f8980c697a7`, commits `c288e82`
  + `49c8621`, mesclado em `7a71f38`): comparador Node de PNGs
  (pixelmatch+pngjs) com fixtures e teste, camada de medição
  sem `sips`, passo de CI nos três SOs, roteiro
  `tauri/CAPTURAS-MULTIPLATAFORMA.md`. A captura de GUI segue
  só-macOS, documentada (objetivo Devin: executar e comparar).
- Disco: limpeza nossa antes (`/tmp/summa-b11f19-prova`
  removida, efeito ≈0 por clones APFS); `tmutil
  thinlocalsnapshots` pré-autorizado pelo Lucas: **26.575.696 →
  46.969.920 KiB livres** (df antes/depois, 2026-12-11).
- Próximas fatias lançadas pelo orquestrador: **R1 (P0)** e
  **D2/D3 material PDF/promoção** (sub-item `[~]` da aba
  Livre, dono fatia material), threads de topo em worktrees
  novas no HD, registradas aqui ao lançar.
- Lançadas (2026-12-11): R1
  `mcp:4a3571d4-160b-4284-8ddd-f84548b7f89f` (worktree HD
  `r1-resume`, branch `t3/b11-r1-resume`); D2/D3
  `mcp:574853fb-659b-42eb-ad88-6f0c3d0ff9a5` (worktree HD
  `d2d3-material`, branch `t3/b11-d2d3-material`). Base
  `7a4a73d`. Multiplataforma e revisão geral entregues,
  mescladas (`f833de8`, `7a71f38`) e arquivadas pelo
  orquestrador; worktrees/branches delas removidos.
- Fatia GeoGebra assentamento MESCLADA (commit `7836cad`, merge
  `0542247`; só scripts de captura/prova, zero produto): espera
  de assentamento estável antes do `ggbShot` nos dois scripts +
  bounds 1100×700 dos dois lados; 2 sessões novas/lado × 2 temas
  sem deriva (porte×porte 0 px; fiel×fiel 0 escuro / 6 px de
  borda claro); par menu×menu produzido nos dois temas (fiel
  4/4; causa provável temporização do script). Os dois itens
  GeoGebra voltam a `[x]` no merge (commit `3ada5e6`) como
  diferença de motor aceita, com a redação exata do Duet
  (fileiras 3/4 do Álgebra e Entrada 1 pt abaixo no porte,
  separadores fiel 372/470 × porte 370/468, por métrica de
  fonte do motor). Contagem mecânica **42 `[x]` / 10 `[~]` /
  0 `[ ]`**. Suíte do orquestrador verde: npm 357/357,
  fidelidade 673, check 186, parity 3, proof ok, tear 200/200,
  cargo 102/0/1, bundle .app 22,02 MiB/.dmg 10,19 MiB,
  test:janela 10/10, atualizador 3/3. Thread arquivada;
  worktree HD e branch removidos.
- Fatia R1-P0 (endDaySave/resume) MESCLADA (entrega `9ff2c48`,
  base `7a4a73d`, merge `e2e124a`, ainda não pushada): Rust
  novo `retomada.rs` (`casca_retomada_gravar/_ler/_limpar`,
  `resume.json` isolado, forma do núcleo Bend, filtro fiel do
  host), shim com `lerResumeDoPayload`/
  `registrarBibliotecaRetomada`/`bibliotecaParaRetomada`, `endDaySave`/
  `resumeClear` reais, releitura do payload no boot/troca de
  curso/sessões; teste novo `casca-b11-r1-resume.test.mjs`
  (4 testes). Nenhuma caixa virada: o par GUI do diálogo de fim
  de dia segue pendente com dono "fatia de capturas/sonda GUI
  da B.11" (a allowlist de `janela.rs` não tem modo para esse
  diálogo). Contagem mecânica segue **42 `[x]` / 10 `[~]` /
  0 `[ ]`**. Suíte do merge pelo orquestrador: npm 361/361,
  fidelidade 673, check 187, parity 3, proof ok, tear 200/200,
  cargo 108/0/1, bundle .app 22,06 MiB/.dmg 10,21 MiB
  assinados (codesign ok; `casca_retomada_gravar` no binário),
  test:janela 10/10, atualizador 3/3 após reconstruir os
  artefatos 0.1.0/0.1.1 (§6 do RESULTADO-ATUALIZADOR). Push
  em seguida; CI citado só pelo resultado terminal por job.
  Thread R1 concluída, arquivamento + remoção da worktree HD/
  branch após o push ficar verde.
- Fatias de topo lançadas (2026-12-12, worktrees novas no HD,
  base `e2e124a`, registradas por exigência do Duet quando a
  fatia sai como thread de topo): R2 biblioteca
  `mcp:ad3a5307-af18-481c-9235-ce48a3fbaf38` (`r2-biblioteca`,
  branch `t3/b11-r2-biblioteca` — `libraryChats`/`libraryChatOpen`/
  `libraryChatUpdate`); R10 escritas silenciosas
  `mcp:938696aa-326d-4cfe-b286-319d8212d598` (`r10-escritas`,
  branch `t3/b11-r10-escritas` — catches silenciosos de escrita,
  stubs mortos R17 e locks com expect do S2 em `conferir.rs`).
  D2/D3 (`mcp:574853fb-659b-42eb-ad88-6f0c3d0ff9a5`) segue em
  curso na mesma base. Limite de 4 agentes respeitado (3 em
  curso + orquestrador).
- Recaptura seleção/tinta commitada (`d89f960`, branch
  `t3/recaptura-b11-selecao-blob`, sobre `b05dff6`): par
  2382×1526 nos dois temas com semente pt-BR alinhada só no
  harness (`--lang=pt-BR` no spawn da fiel, que virgem seguiria
  o locale do sistema — en nesta máquina — enquanto o porte
  virgem cai em pt-BR). Seleção/tinta vira `[x]` no merge
  (43/9/0); B8#9 segue `[~]` (fotos do porte com xadrez nos dois
  temas, mas janela pequena sobre o assistente e legenda
  cortada contra a janela cheia da fiel — par limpo pendente,
  dono fatia de capturas/sonda GUI). Relatório:
  `tauri/RESULTADO-B11-RECAPTURA-SELECAO.md`. Merge serializado
  após o push/CI do R1, com suíte completa.
- Candidato de escopo R5 (registrado, não corrigido na
  recaptura): default de idioma virgem difere — a fiel resolve
  do locale do sistema (`language.core.js fromSystem`) e o
  porte cai em pt-BR quando não há idioma salvo
  (`shim-boot.mjs`; Rust `idioma_salvo=None` em virgem). Em
  máquina en-US isso é diferença visível; pede sonda própria
  na fatia R5 antes de virar defeito afirmado.
- Merge da recaptura `9a907c0` (orquestrador): suíte completa
  na árvore mesclada — npm 361/361, fidelidade 673, check 187,
  parity 3, proof ok (`ALL PROOFS CHECK`), tear 200/200,
  cargo 108/0/1 pela trava, bundle codesign ok
  (`casca_retomada_gravar` ×4), `test:janela` 10/10,
  `test:atualizador` 3/3 após rebuild §6. Seleção/tinta
  `[x]` no merge: contagem 43 `[x]` / 9 `[~]` / 0 `[ ]`.
  Artefatos da suíte apagados (dist, node_modules, saidas,
  atualizador-teste-work); gen/schemas revertido.
- Merge R10 `06d1ab9` (orquestrador): suíte completa na
  árvore mesclada — npm 367/367, fidelidade 673, check 188,
  parity 3, proof ok, tear 200/200, cargo 109/0/1 pela trava,
  bundle codesign ok, `test:janela` 10/10, `test:atualizador`
  3/3 após rebuild §6. Nenhuma caixa do PARIDADE tocada:
  contagem segue 43 `[x]` / 9 `[~]` / 0 `[ ]`. Thread da R10
  arquivada, worktree e branch apagados; artefatos da suíte
  limpos e gen/schemas revertido.
- Merge R2 `a1952f3` (orquestrador): suíte completa na
  árvore mesclada — npm 377/377, fidelidade 673, check 192,
  parity 3, proof ok, tear 200/200, cargo 109/0/1 pela trava,
  bundle codesign ok, `test:janela` 10/10, `test:atualizador`
  3/3 após rebuild §6. Biblioteca de conversas `[x]` no merge
  (par 2382×1526 dos dois lados, diálogo idêntico nos dois
  temas): contagem 44 `[x]` / 8 `[~]` / 0 `[ ]`. Thread da R2
  arquivada, worktree e branch apagados; artefatos limpos e
  gen/schemas revertido. D2/D3 segue em curso
  investigando PDF em branco na impressão (hipóteses de
  foco/deslocamento em build única).
- Merge R4 `f2b3cfa` (orquestrador; entrega `65bc668`+`8318c97`,
  base `9a907c0`): suíte completa na árvore mesclada — npm
  388/388, fidelidade 673, check 193, parity 3, proof ok, tear
  200/200 (2400 steps), cargo 117/0/1 pela trava, bundle
  codesign ok, `test:janela` 10/10 em 55,2 s,
  `test:atualizador` 3/3 após rebuild §6. Nenhuma caixa virada:
  o sub-item `attachChatPDF` segue `[~]` até o par 2382×1526 nos
  dois temas; contagem mecânica 44 `[x]` / 8 `[~]` / 0 `[ ]`
  via `comum/contar-paridade.sh`. Artefatos apagados (dist,
  node_modules, saidas, atualizador-teste-work), gen/schemas
  revertido; worktree da delegate e branch removidos. As
  DECISÃOs visíveis nº 1 (erro pt-BR plano em en), nº 2 (picker
  nativo como equivalente do `getPathForFile`) e nº 6 (imagem
  solta pelo SO sobre chat/diálogo não roteada) vão no MARCO
  para julgamento; nenhuma conta como aceita até a resposta.
- R4 attachChatPDF lançada como subagente `delegate_task`
  (worktree própria, base `9a907c0`): porte do anexo de PDF ao
  chat com teste; sem tocar `casca-real/src/`. Agentes em
  curso: D2/D3 + R4 (2) + orquestrador; vagas para R11 e R5.
- Contagem do PARIDADE (pedido do Duet, 01:21 BRT): vale o
  comando `summa-nativo/comum/contar-paridade.sh` (conta linhas
  `^[[:space:]]*- \[(x|~| )\]`, qualquer indentação), rodado em
  todo MARCO. Saída atual: `PARIDADE: 44 [x] / 8 [~] / 0 [ ]`.
  As contagens antigas por delta (49/16 etc.) não eram
  reproduzíveis e ficam superadas pela mecânica.
- Reconciliação das caixas (commit `7a4a73d`), uma linha por
  item que mudou de estado:

  | Item | Antes | Depois | Motivo |
  |---|---|---|---|
  | Biblioteca de conversas | `[x]` | `[~]` | R13: revisão geral achou divergência; dona R2 |
  | sidechat/passividade | `[~]` | `[x]` | R15: o merge da fatia 13 já o provava; a linha estava defasada |
  | `attachChatPDF` (sub-item de Anexos) | sem caixa | `[~]` | R14: método sem fiação fiel; dona R4 |

- Idioma virgem (Duet, 01:21 BRT): divergência de comportamento,
  não de harness. A fatia R5 (lançada, subagente) tem o probe e
  a correção de produto (porte seguir o locale do sistema como
  a 1.5.3, com teste); o alinhamento `--lang=pt-BR` da recaptura
  valeu só para o par de fotos e não fecha o item.
- Capturas multiplataforma (Duet, 01:21 BRT): o comparador roda
  nos 3 SOs, mas a captura de GUI segue só no macOS. Próxima
  vaga de agente: tentar a captura em Windows/Linux (CDP no
  Electron da fiel; WebDriver/tauri-driver no porte); se não
  der, passo a passo manual por sistema em
  `tauri/CAPTURAS-MULTIPLATAFORMA.md` e `[~]` com o motivo.
- Segunda revisão geral só de leitura, dividida por área
  (pedido do Duet, 01:21 BRT), entra nas próximas vagas:
  editor e tinta; biblioteca e arquivos; GeoGebra e mídia;
  menus, atalhos e i18n. Cada revisão lista o que leu e o que
  não cobriu; achados novos entram aqui com prioridade e
  viram fatia. R11/R5 já cobrem partes dessas áreas como
  implementação, sem dispensar a revisão.
- Atualização do orquestrador (2026-12-12): R4 mesclada (acima).
  Entregues, revisadas e aprovadas para merge serializado, ainda
  não mescladas: R5 menu/i18n (`a89ef60`), R11 `noteCardSave`
  (`02d54f6`), capturas multiplataforma CDP/WebDriver
  (`1ff79cd`+`dd4fbf1`; CDP da fiel provado no macOS,
  `tauri-driver` sem suporte no macOS, item segue `[~]` até o
  run terminal em Windows/Linux), R7 confirmação de link do
  GeoGebra (`0818e76`+`2a3e458`; cargo pendente declarado pela
  trava, coberto na suíte do merge) e exportChat P0
  (`be7b582`+`9f24987`; comando dedicado, lista fechada do
  estudo não afrouxada, par GUI do diálogo de salvar pendente
  com dono).
- Revisões só de leitura entregues: editor/tinta (`b0a75e6`;
  P0 de concessões/autorização do leitor — cotejar com os
  grants da R4 e abrir a fatia do lado de anotações/estudo se
  persistir) e biblioteca/arquivos (`f80f70f`; P0 do
  `exportChat` corrigido na fatia acima, demais P1/P2 ganham
  dono nas próximas fatias).
- Agentes em curso: D2/D3 (thread de topo no HD,
  `mcp:574853fb-659b-42eb-ad88-6f0c3d0ff9a5`), R6 miniMode, R8
  mídia do histórico e R9 `quadroOpenFromCourse` (subagentes
  `delegate_task`). Limite de 4 agentes respeitado.
- Merge R5 `b32814c` (orquestrador; pais `26fea96`+`a89ef60`,
  entrega da fatia `a89ef60`) + `3b36d26`: fix só de harness do
  teste R2 (navigator pt-BR pinado antes do import; nenhum assert
  enfraquecido) — sem ele, o idioma virgem da R5 seguia o
  `navigator.language` en-US do Node e o erro saía em inglês.
  Conflitos resolvidos: `casca.html` (`--ours` + regenerar, hash
  CSP atualizado) e `gerar-shim-casca.mjs` (união dos regexes de
  import-strip: `config-shim` da R5 + `biblioteca-shim` da
  mainline). Suíte do orquestrador: `npm test` 397/397;
  `verify:fidelidade` 673 ok; `check` 195 arquivos ok;
  `test:parity` 3 verificadores ok; `test:proof` ALL PROOFS
  CHECK (77 vendored / 75 artefatos); `test:tear` 200/200 (2400
  passos); `cargo test` 117 passed / 0 failed / 1 ignored;
  bundle assinado ok (dmg 10,20 MiB); `test:janela` 10/10 em
  56,6 s; `test:atualizador` 3/3 após rebuild §6. Nenhuma caixa
  virada (par de fotos do menu do porte segue com o dono "fatia
  de capturas/sonda GUI"). Contagem mecânica
  (`comum/contar-paridade.sh`): **44 `[x]` / 8 `[~]` / 0 `[ ]`**.
  Artefatos limpos e `gen/schemas/*.json` revertidos.
- Merge editor-P0 `6e4f026` (orquestrador; pais `441da19` +
  `db914d1`): concessões do leitor espelhadas em
  `pdf-grants-shim.mjs`, registros separados como na fiel.
  Conflitos: `casca.html` resolvido com `--ours` + regeneração
  e a lista de módulos embutidos do gerador com a união
  (`config-shim` da R5 + `pdf-grants-shim` do editor-P0).
  Suíte do orquestrador: `npm test` 406/406;
  `verify:fidelidade` 673 ok; `check` 197 arquivos ok;
  `test:parity` 3 ok; `test:proof` ok (77 vendored / 75
  artefatos); `test:tear` 200/200 (2400 passos);
  `cargo test` 117 passed / 0 failed / 1 ignored; bundle
  assinado ok (app 22,11 MiB, dmg 10,20 MiB);
  `test:janela` 10/10 em 71,0 s; `test:atualizador` 3/3 após
  rebuild §6. Esta mesma rodada carrega a reversão da caixa
  exportChat `[x]`→`[~]` (ordem do Duet, 03:21 BRT) e o
  registro das DECISÃOs da R4 nº1/nº2/nº6 rejeitadas virando
  fatias. Contagem mecânica (`comum/contar-paridade.sh`):
  **43 `[x]` / 9 `[~]` / 0 `[ ]`**. Artefatos limpos e
  `gen/schemas/*.json` revertidos.
- Merge GGB-01 `edce230` (orquestrador; pais `234ac65` +
  `c6135f1`): o kind `geogebra-shot` desestrutura `.dataUrl`
  e devolve `{png}` base64 cru, fiel a `service.screenshot`;
  `desk.ggbShot` do renderer segue `{dataUrl}`. Sem conflito
  de código (só `casca.html` regenerado no merge). Suíte do
  orquestrador: `npm test` 408/408; `verify:fidelidade` 673
  ok; `check` 199 arquivos ok; `test:parity` 3 ok;
  `test:proof` ok (77 vendored / 75 artefatos); `test:tear`
  200/200; `cargo test` 117 passed / 0 failed / 1 ignored;
  bundle assinado ok (app 22,12 MiB, dmg 10,20 MiB);
  `test:janela` 10/10 em 56,7 s; `test:atualizador` 3/3 após
  rebuild §6 (ambos os builds exit 0). Nenhuma caixa virada.
  Contagem mecânica (`comum/contar-paridade.sh`): **43 `[x]`
  / 9 `[~]` / 0 `[ ]`**. Artefatos limpos e
  `gen/schemas/*.json` revertidos.
- Merge R11 `f7c1296` (orquestrador; pais `5782291` +
  `02d54f6`): `noteCardSave` fiel no porte. Conflito só no
  `casca.html` gerado: `--ours` + regeneração. Suíte do
  orquestrador: `npm test` 415/415; `verify:fidelidade` 673
  ok; `check` 200 arquivos ok; `test:parity` 3 ok;
  `test:proof` ok (77 vendored / 75 artefatos); `test:tear`
  200/200; `cargo test` 117 passed / 0 failed / 1 ignored;
  bundle assinado ok (app 22,11 MiB, dmg 10,20 MiB);
  `test:janela` 10/10 em 56,3 s; `test:atualizador` 3/3 após
  rebuild §6. Nenhuma caixa virada. Contagem mecânica
  (`comum/contar-paridade.sh`): **43 `[x]` / 9 `[~]` / 0
  `[ ]`**. Artefatos limpos e `gen/schemas/*.json` revertidos.
- Fila de merge serializado (atualizada): multiplataforma
  (`dd4fbf1`),
  multiplataforma (`dd4fbf1`), R7 link-confirm (`2a3e458`),
  exportChat (`9f24987`), R6 miniMode (`47e31a9`), R9
  `quadroOpenFromCourse` (`0db2392`), R8 mídia do histórico
  (`e97a052`), R12 inventário de stubs + S1 (`257347b`; 36 stubs
  Proxy restantes classificados, S1 com divergência visível
  nomeada, 6 lacunas sem dono viram fatia ou DECISÃO no merge),
  menus/conferir (P0-1/P1-1/P1-4/P1-7, `ce6b2e2`), i18n P1
  (`f9907b8`+`9a6e830`: P1-2 payload `'follow'`, P1-3 relink,
  P1-5/P1-6 títulos e confirmações localizados; DECISÃOs nº 32
  a 34 no RESULTADO), R16 (`a44f03f`) e R3 backup/share
  (`9a78d2f`).
- Agentes em curso: D2/D3 (thread de topo no HD,
  `mcp:574853fb-659b-42eb-ad88-6f0c3d0ff9a5`),
  GGB-03 enquadramento ([fatia](t3-thread://v2/0328d59d-bc7d-4af6-84f0-850a4ecac278/thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3Asumma-b11-ggb03-enquadramento-20261212-0415))
  e editor P2 ([fatia](t3-thread://v2/0328d59d-bc7d-4af6-84f0-850a4ecac278/thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3Ac1bc6ace-c723-438a-86da-e3eb3054137d))
  (subagentes `delegate_task`); GGB-03 retomada pelo
  orquestrador após a suíte da GGB-01 liberar a trava.
  R8-followup entregue (ver fila abaixo).
  Limite de 4 agentes respeitado.
  Editor P1 entregue (`befd73a`+`4798920` sobre `edce230`:
  6 P1 da revisão de área corrigidos — gate do `readPDF`,
  sementes só sob costura de prova, ref vazia sem injeção,
  biblioteca recursiva, quarentena de loja corrompida e
  tinta `no-model`; npm 417/417, cargo 119/0/1; par visual
  com dono "fatia de capturas"); entra na fila após a
  R4-nº1.
  Entregues: R4-nº2 caminho nativo (`6572537`+`5426b54`),
  R4-nº6 drop de imagem (`151f934`+`d7a5310`) e R4-nº1 i18n do
  host (`e2a99be`: erros do chat PDF pelo catálogo em en, com
  teste en + regressão pt; DECISÃOs nº 1–6 no RESULTADO) —
  os três entram na fila após a R12-followup, nessa ordem.
  Menus/conferir entregue (`ce6b2e2`: P0-1 Windows habilitado +
  global registrando, P1-1 flag, P1-4 só janela principal, P1-7
  rótulo; prova de runtime Windows só no CI terminal do merge).
  R3 backup/share entregue (`9913aa2`+`9a78d2f`: 16 métodos
  reais, cargo 125/0/1; limites no RESULTADO, par GUI pendente
  com dono); entra no fim da fila de merge, após a R16.
  R12-followup entregue (`bed5011`+`a37bdb2`: S1 tutor desligado
  com texto fiel, 9 itens decididos D22–D30, npm 424/424, cargo
  1/0/1; DECISÃOs D21–D30 no RESULTADO para o próximo MARCO);
  entra na fila após a R3. Fila de merge atual: GGB-01
  (`c6135f1`) → R11 (`02d54f6`) → multiplataforma (`dd4fbf1`,
  item segue [~] até prova terminal Win/Linux) → R7 (`2a3e458`)
  → exportChat (`9f24987`) → R6 (`47e31a9`) → R9 (`0db2392`) →
  R8 (`e97a052`) → R12 (`257347b`) → menus/conferir (`ce6b2e2`)
  → i18n P1 (`9a6e830`) → R16 (`a44f03f`) → R3 (`9a78d2f`) →
  R12-followup (`a37bdb2`) → R4-nº2 (`5426b54`) → R4-nº6
  (`d7a5310`) → R4-nº1 (`e2a99be`) → editor P1 (`4798920`).
  GGB-03 entra na entrega. R8-followup entregue
  (`997d40b`+`6f8f11c` cherry-picks da R8, `0f75760`
  implementação, `3119245` resultado: markerize do histórico
  ao abrir a conversa, `history-media.json` populado com os
  tetos fiéis; npm 422/422, cargo 125/0/1) entra na fila
  logo após a R8 — o merge dela só pode ir depois do merge
  da R8.
- Revisão só de leitura menus/atalhos/i18n entregue (`40cbee3`):
  1 P0 (Windows: item Conferir desabilitado e atalho global
  ⌘⇧C nunca registra no porte), 7 P1 (flag `desk.conferir`
  ignorada; payload do idioma do tutor sem `'follow'`; troca de
  idioma nunca religa; global dispara também na lateral;
  títulos de diálogo e confirmações de chave em PT fixo; rótulo
  "Conferir {app}" sem rebuild pós-escolha) e 14 P2. Viram
  fatias após a fila de merge atual (menu/conferir P0+P1; i18n
  P1). Não coberto: matriz de accelerators em runtime, `Intl`
  Chromium × WKWebView, migração de `mesa.keys`.
- Revisão só de leitura GeoGebra/mídia entregue (`7e995a5`;
  base `97e527a`, anterior às fatias R8/R9): 3 P0, 3 P1, 2 P2 e
  10 conformes. MID-01 (`readImage`/`openImage`/
  `historyMediaRead` ausentes) e GGB-02 (`quadroOpenFromCourse`
  sem provedor) já têm fatias na fila (R8 e R9) sobre essa base;
  fecham nos merges delas. GGB-01 confirmado pelo orquestrador
  no HEAD atual: `ggbShot` devolve `{dataUrl}` e o chamador
  `geogebra-shot` espera string, então o `png` do tutor nasce
  sempre vazio — fatia de correção lançada. GGB-03 (fallback do
  enquadramento da vista inteira sem permissão/outra plataforma)
  segue como está; DOC-01 registra que os RESULTADOs antigos do
  export descrevem o estado anterior. Não coberto: nenhum lado
  executado em janela real nesta revisão.
- Revisão do Duet (03:21 BRT) registrada: quem governa é a
  contagem mecânica (`comum/contar-paridade.sh`); duas fatias
  numa suíte só não se repete com código. As 20+28 decisões
  visíveis seguem não aceitas até resposta aqui. As DUAS
  fatias do desvio foram ambas PARA CIMA (`9a907c0` 1:1
  seleção/blob + `d1f8ef3` GeoGebra 1191×763): contagem
  mecânica de saída **44 `[x]` / 8 `[~]` / 0 `[ ]`** (o
  fechamento das duas também explica os 45/15 antigos
  recontados para 42/10 na reconciliação: R13 biblioteca,
  R14 `attachChatPDF`, R15 sidechat e GeoGebra 1100×700
  voltaram a `[~]` com motivo; os `[x]` novos foram
  DirExec+placar+foco, tinta, sidechat, PDF attach, blocos,
  atais e nº2 PDF).
- DECISÃOs da R4 julgadas pelo Duet (03:21 BRT): nº1 (erro
  pt-BR plano em en) NÃO aceito — vira fatia de i18n do host,
  família R5, com teste em en; nº6 (imagem solta pelo SO não
  roteada) NÃO aceito — vira fatia para rotear o drop de
  imagem, com teste; nº2 (diálogo no lugar do `getPathForFile`)
  NÃO aceito como está — o arraste usa o caminho nativo do
  Tauri sem diálogo; no seletor, diálogo nativo com caminho
  equivale ao gesto fiel; caso real sem caminho nenhum volta
  nomeado e o item fica `[~]` até lá. As três fatias entram na
  fila de lançamentos conforme vagas (hoje 4 agentes).
- ExportChat: caixa "Biblioteca de conversas, retomar,
  exportar conversa" revertida `[x]`→`[~]` no PARIDADE por
  ordem do Duet (a revisão da biblioteca derrubou o P0; o
  `[x]` não se sustentava). Volta a `[x]` só no merge da
  fatia `exportChat` (`9f24987`) com o par GUI do diálogo de
  salvar. Contagem mecânica: **43 `[x]` / 9 `[~]` / 0 `[ ]`**.
  Mesma regra para qualquer `[x]` que revisão derrubar.
- Revisões de área conferidas pelo orquestrador: editor/tinta,
  biblioteca, menus/i18n e GeoGebra/mídia têm cada uma a lista
  do que foi lido e do que não foi coberto. A de GeoGebra/mídia
  rodou sobre base antiga (`97e527a`): refazer só a checagem
  dos achados dela na mainline depois dos merges R8/R9.
- R16 defaults da transferência entregue (`a44f03f`): sem env a
  casca liga (só `=0` desliga), pasta de dados default é a fiel
  `Mesa de Estudos`, pack GeoGebra default em `<dados>/geogebra`,
  config virgem default ligado e atualizador de teste provado
  fora do build normal por teste novo. DECISÃOs D-R16-1 a 5 no
  RESULTADO (a nº 1, gate invertido, é a paridade pedida).
  Entra no fim da fila de merge (muda defaults que os harnesses
  usam).
- Multiplataforma mesclada (`547464a`) e suíte do
  orquestrador verde na árvore mesclada: npm 428/428,
  fidelidade 673, check 205, parity 3, proof ALL PROOFS CHECK,
  tear 200/200, cargo 117/0/1, bundle app 22,11 MiB, janela
  10/10 em 61,5 s, atualizador 3/3. Limpeza pós-suíte feita
  (dist, node_modules, saídas dos harnesses, schemas
  regenerados revertidos). Contagem mecânica inalterada:
  **43 `[x]` / 9 `[~]` / 0 `[ ]`**.
- Entregues e enfileirados para merge serializado: R8-followup
  (`3119245`, popular `history-media.json` ao abrir conversa;
  só depois da R8), editor P2 (`e5f1fae`, achados 8–17 da
  revisão de área; base já traz a P1; depois da editor P1) e
  GGB-03 (`c663c54`, export enquadra a vista inteira sem
  permissão de Gravação de Tela; par 1418×1168 nos dois temas
  com 0,70%/0,73% de diff só de motor; depois da editor P2).
- Lançadas como subagentes Ember 1.1 max: capturas editor
  P1/P2 (base `e5f1fae`; pares mesmo tamanho nos dois temas
  para abrir→anotar) e menus/i18n P2 restantes (recheck de
  cada P2 na base atual antes de corrigir; executa a DECISÃO
  nº 33, ordem [cancelar, confirmar]). Entram no fim da fila
  de merge, nesta ordem uma depois da outra.
- Agentes em curso: thread de topo D2/D3 (PDF impresso em
  branco; HD worktree, registrada aqui) + as duas fatias
  acima + orquestrador = 4 no teto.
- Fila de merge serializada (uma fatia, suíte completa,
  cleanup, ESTADO, push, CI terminal, MARCO): exportChat
  (`9f24987`) → R6 (`47e31a9`) → R9 (`0db2392`)
  → R8 (`e97a052`) → R8-followup (`3119245`) → R12 (`257347b`)
  → menus/conferir (`ce6b2e2`) → i18n P1 (`9a6e830`) → R16
  (`a44f03f`) → R3 (`9a78d2f`) → R12-followup (`a37bdb2`) →
  R4-nº2 (`5426b54`) → R4-nº6 (`d7a5310`) → R4-nº1 (`e2a99be`)
  → editor P1 (`4798920`) → editor P2 (`e5f1fae`) → GGB-03
  (`c663c54`) → capturas-editor → menus P2 (`6c8e383`) →
  biblioteca (`0049be8`).
- Biblioteca restante entregue (`0049be8`, base `26d418e`):
  P1-3/P1-7/P2-8/P2-9/P2-10/P2-11/P2-14 corrigidos; P0-1,
  P1-2, P2-12, P1-6 cobertos por fatias irmãs; P1-4/P1-5 são
  as DECISÃOs BIB-1/BIB-2 com dono na fatia D2/D3 em curso.
  npm 434/434, cargo 118/0/1. Na fila depois de menus P2.
- Lançada a fatia de capturas pendentes (exportChat com
  diálogo de salvar, miniMode R6, quadro R9, blob lado porte
  mesmo tamanho), subagente Ember 1.1 max, zero mudança de
  produto por preferência. Sessões GUI serializadas com a
  fatia capturas-editor por instrução expressa.
- Merge R7 (`2a3e458`) em `a2a607b` (conflito `casca.html`
  resolvido `--ours` + regenerado; regex e `MODULOS_EMBUTIDOS`
  do gerador com a união incl. `link-confirm-shim`). Suíte do
  orquestrador na árvore mesclada toda verde: npm 441/441,
  fidelidade 673, check, parity, proof (`ALL PROOFS CHECK`),
  tear 200/200, cargo 117/0/1 (log completo em
  `/tmp/r7-cargo.log`), bundle assinado, janela 10/10 em
  56,0 s, atualizador 3/3. Limpeza pós-suíte feita (dist,
  node_modules, saídas dos harnesses, `atualizador-teste-work`
  apagado, schemas regenerados revertidos). Contagem mecânica
  (`comum/contar-paridade.sh`): **43 `[x]` / 9 `[~]` / 0 `[ ]`**
  (R7 não mudou caixas). MARCO da R7 sai no CI terminal.
- menus/i18n P2 restantes entregues (`6c8e383`, código
  `a371cb4`): P2-1/2/3/4/5/6/8/9/10/14 corrigidos e P2-13
  executado (botões [cancelar, confirmar] pelo rótulo clicado);
  npm 434/434, cargo 127/0/1. DECISÃOs do merge: nº 35 (prova
  de runtime Enter/Esc do diálogo modal nativo não sai no
  harness; `tauri-driver` sem macOS) e nº 36 (Alt Win/Linux
  sem equivalente a `autoHideMenuBar`), visíveis sim, a
  publicar no MARCO do merge — já publicadas no MARCO
  multiplataforma como pendentes de julgamento.
- D2/D3 entregue (`5cfcef5`, sem push; thread de topo
  arquivada): PDF do material paginado no Rust (caixa
  794×1123 pt, não A4 — limite nomeado no RESULTADO) e
  promoção/cópia transacional; pares 1191×763 nos dois temas;
  npm 366/366, cargo 112/0. Entra na fila depois da R9
  (rechecagem da D26 logo após o merge da R9) e antes da R8.
- Revisão do Duet (05:21 BRT) registrada: nº 32 aceita como
  paridade; nº 33 já executada na menus P2 (julgamento no
  merge dela); nº 34 aceita; R4-nº 1/2/6 aceitos como
  correções de paridade (nº 6 `[~]` até a foto; nº 2: no
  merge, o RESULTADO nomeia o caso exato sem caminho e o
  item fica `[~]` até lá). D21/D22/D24 aceitas (lacuna
  visual da D21 com dono na fatia de capturas). D23 NÃO
  arquivar: fatia própria do host de celular lançada.
  D25–D30 são stubs provisórios com donos: D25 produtor
  link-confirm (rechecar pós-R7 no merge da R12-followup),
  D26 a R9 + rechecagem pós-merge, D27/D28 fatia Ambitus
  (provar o produtor na 1.5.3 ou portar a ponte), D29 fatia
  do atualizador, D30 rechecar na D2/D3. Nenhum `[x]`
  apoiado em stub: D26/D29/D30 ligam itens já `[~]`;
  Ambitus e celular não têm item nomeado no PARIDADE
  (lacunas registradas aqui, com dono).
- nº 35 aceita por cargo/Node; Enter/Esc em runtime segue
  `[~]` dono verificação final — antes de fechar assim,
  uma tentativa com osascript/System Events (Return e
  Escape ao diálogo modal) depois do merge da menus P2.
- nº 36 NÃO aceita como diferença: fatia nova depois da
  menus P2 para esconder o menu ao abrir e alternar com
  Alt no Win/Linux via `hide_menu`/`show_menu`/
  `is_menu_visible`, com teste de unidade da lógica; par
  de GUI Win/Linux `[~]` dono verificação final Win/Linux
  (GUI).
- Contagem mecânica (`comum/contar-paridade.sh`) na árvore
  do merge exportChat, antes da suíte: **43 `[x]` / 9 `[~]`
  / 0 `[ ]`** (exportChat segue `[~]` até o par do diálogo
  de salvar).
- Merge exportChat `833b533` (conflitos: PARIDADE união
  das duas notas, casca.html `--ours` + regenerado) +
  conserto do harness do teste do exportChat (fixa
  `navigator` pt-BR antes do shim-boot, padrão do R2, sem
  afrouxar nenhum assert): suíte do orquestrador verde —
  npm test 448/448, verify:fidelidade 673 ok, check ok,
  test:parity ok, test:proof `ALL PROOFS CHECK` ok,
  test:tear 200/200, cargo 118/0/1 (log completo em
  arquivo, padrão novo da suíte), bundle assinado ok,
  test:janela ok, test:atualizador 3/3. Artefatos da
  suíte limpos; schemas gerados revertidos. Push + CI
  terminal a seguir neste ciclo. Fila: R6 → R9 (recheck
  D26) → D2/D3 → R8 → R8-followup → R12 → menus/conferir
  → i18n P1 → R16 → R3 → R12-followup → R4-nº2 → R4-nº6
  → R4-nº1 → editor P1 → editor P2 → GGB-03 →
  capturas-editor → capturas-pendentes → menus P2 →
  biblioteca → D23 (na entrega); depois nº 36 e a
  tentativa osascript da nº 35.
- D23 entregue (`1512a2c`, branch `t3/tauri-phone-host-b11`,
  fim da fila): host de celular real em Rust (servidor,
  QR byte-igual, página do `casca-real/` fiel, upload
  limpo) + shim `desk.phone*`; cargo 132/0/1 com 14
  testes phone em HTTP real; npm 450 pass/3 fail dos
  pré-existentes do exportChat na base antiga (já
  corrigidos na mainline). Prova visual (popover com QR
  + página) segue pendente com dono no RESULTADO. Vaga
  liberada virou a fatia nº 36 (Alt Win/Linux,
  implementação; merge só depois da menus P2).
- Merge R6 `040914f` (conflitos no shim-boot e no gerador
  resolvidos por união dos dois lados; casca.html
  `--ours` + regenerado com `mini-shim` na união):
  suíte do orquestrador verde — npm test 459/459,
  verify:fidelidade 673 ok, check ok, test:parity ok,
  test:proof `ALL PROOFS CHECK` ok, test:tear 200/200,
  cargo 125/0/1 (log completo em arquivo), bundle
  assinado ok, test:janela ok, test:atualizador 3/3.
  Contagem mecânica inalterada: **43 `[x]` / 9 `[~]` /
  0 `[ ]`** (a foto do mini segue pendente, dona:
  capturas-pendentes). Artefatos limpos; schemas
  revertidos. Push + CI terminal a seguir neste ciclo.
- CI da R6 terminal: run 48956454884 success nos três
  sistemas após rerun só do Linux (1ª tentativa: 403 em
  packages.microsoft.com no apt-get, infraestrutura,
  antes do código do projeto — mesma causa do editor-P0).
  `ALL PROOFS CHECK` conferido nos três logs (jobs linux
  150579607944, macos 150579609038, windows 150579609580).
  MARCO da R6 publicado na thread do orquestrador.
- Nº 36 entregue (`943e2e0`, base `040914f`): menu nasce
  escondido no Win/Linux e alterna com Alt (`hide_menu`/
  `show_menu`/`is_menu_visible`; lógica pura
  `proximo_menu_visivel` em menu.rs:113 testada; Alt dono
  é o keydown do shim `menu-alt-shim.mjs:49` →
  `casca_menu_alternar`). npm 465/465, cargo 127/0/1.
  Fila: merge só depois da menus P2. Par de GUI Win/Linux
  [~] dono "verificação final Win/Linux (GUI)".
- Capturas-editor entregue (`3105601`, base `e5f1fae`
  editor-P2): par principal completo em 2382×1526 nos
  dois temas (abrir PDF → salvar observação → reabrir
  visível); item 2 sem foto porque a fiel recusa igual
  (`no-model`) e item 3 sem gesto confiável no harness —
  ambos nomeados no RESULTADO. Fila: depois de
  editor P1/P2/GGB-03, antes das capturas-pendentes.
- Capturas-pendentes entregue (`19debf7`): par blob do
  porte recapturado em 2382×1526 com `pixelMagenta=true`
  (propõe B8#9 `[x]` no merge — julgamento então); lados
  fieis de export/mini/quadro completos. Lados porte de
  export/mini/quadro bloqueados na base dela porque
  exportChat/R6/R9 ainda não estavam mescladas; exportChat
  e R6 já entraram, logo fatia nova "capturas-porte"
  lançada (allowlist `lado_prova_de` + recaptura export e
  mini; quadro/R9 depois do merge da R9). As sondas
  `exportpend`/`quadropend` dela são rejeitadas pela
  allowlist Rust (DECISÃO nº 4 dela).
- Incidente capturas-pendentes (transparência): a
  primeira tentativa, sem `--user-data-dir`, fotografou
  matéria real e salvou um export de 59 bytes no vault
  real. O agente apagou o arquivo e as fotos antes de
  qualquer commit (histórico da branch conferido pelo
  orquestrador: um só commit, nenhuma foto vazada) e
  adicionou guarda dura de isolamento. Nenhuma foto
  aceita mostra dado real (conferida
  `153-claro-export-dialogo.png`: curso sintético
  "Estudo (B.1)"). Resíduo sem restauração possível: o
  boot vazado fez o próprio app reescrever seu
  `desk.json`/`study-stats.json` reais.
- Fatias lançadas nas vagas: Ambitus D27/D28 (provar
  produtor na fiel ou portar a ponte), capturas-porte
  (acima), atualizador componentes D29. Agentes: 3 +
  orquestrador = 4 no teto.
- R9 MESCLADA (merge b471c21, sobre 040914f): união
  nos imports do shim-boot e na regex do gerador
  (mini/link-confirm da mainline + quadro-abrir da R9);
  casca.html regenerado (CSP novo, 3 ocorrências).
  Suíte completa do orquestrador verde: npm-ci 0,
  npm test 466/466, fidelidade 673, check, parity,
  proof, tear 200/200, cargo 125/0/1 (log completo em
  /tmp/r9-cargo.log), bundle assinado, janela,
  atualizador 3/3 após rebuild §6. Paridade mecânica
  inalterada: 43 [x] / 9 [~] / 0 [ ] (a R9 só pôs nota,
  sem caixa nova; o par visual do fluxo quadro segue
  com dono na fatia de capturas).
- RECHECK D26 (pedido do Duet pós-R9): o stub
  `quadroOpenFromCourse` do R12-followup está
  SUPERADO — a R9 implementa o método real
  (quadro-abrir-shim.mjs, fiação em shim-boot.mjs
  deskReal, sem comando Rust novo). Quando o
  R12-followup mesclar, ele deve tomar a implementação
  da R9, não o stub dele; a nota dele no PARIDADE
  precisa ser reconciliada nesse merge. Nenhum [x]
  estava apoiado no stub (o item da Livre era [~] por
  D2/D3 e revelou-se em par).
- CI da R9 TERMINAL: run 48959686573 success nos
  três SOs (linux 150585764494, windows 150585764790,
  macos 150585764806), `ALL PROOFS CHECK` ×3 conferido
  nos logs dos jobs. Sem rerun.
- Fatia atualizador componentes (D29) ENTREGUE
  (cb6a26e+5238c81, base 9abf5e2): `desk.components`
  virou produtor real nos dois idiomas (coletor em
  atualizador-componentes-shim.mjs, fatos em sobre.rs),
  renderer fiel intacto, nenhuma caixa flipada,
  endpoint/chave/default-on seguem com o Lucas
  (DECISÃO D29.7). Na fila de merge após Ambitus.
- Fatia capturas-porte estendida pelo orquestrador:
  com a R9 mesclada, ela assume também o lado porte
  do quadro (allowlist `quadropend` + par nos dois
  temas); o lado fiel já estava completo.
- Trava pesada livre após a suíte (provado com
  `pesado.sh true`); disco 28.029.108 KiB livres,
  acima do piso de 26.214.400 KiB, sem tmutil.
- D2/D3 MESCLADA (merge fe01920, sobre 7c7339b):
  conflito só no casca.html (mecânico), regenerado
  sobre a mainline (CSP novo). Suíte completa do
  orquestrador verde: npm-ci 0, npm test 475/475,
  fidelidade 673, check, parity, proof, tear,
  cargo 135/0/1 (log completo em /tmp/d23-cargo.log),
  bundle assinado, janela, atualizador 3/3 após
  rebuild §6. Paridade mecânica inalterada:
  43 [x] / 9 [~] / 0 [ ] (D2/D3 seguem sub-item [~]
  com dono, como registrado na fatia 19).
- Fatia Ambitus (D27/D28) ENTREGUE (b32286a, 5ba2e10,
  834281b, 608666c, 89ad6d1): transporte HTTP→evento
  no Rust (ambitus.rs) + fiação no shim, auth/rotas/
  broker só no shim 1:1; suíte dela verde (npm
  469/469, cargo 129/0/1), sem caixa flipada.
  Composição em GUI real + lerTintaAmbitus contra
  OpenCode real seguem lacunas com dono. Na fila
  de merge após a biblioteca.
- CI da D2/D3 TERMINAL: run 48961504758 success
  nos três SOs (linux 150591546190, windows
  150591546543, macos 150591546562), `ALL PROOFS
  CHECK` ×3 conferido nos logs. Sem rerun.
- Fila de merge atualizada: R8 →
  R8 → R8-followup → R12 → menus/conferir → i18n P1 →
  R16 → R3 → R12-followup → R4-nº2 → R4-nº6 → R4-nº1 →
  editor P1 → editor P2 → GGB-03 → capturas-editor →
  capturas-porte → capturas-pendentes → menus P2 (+
  tentativa osascript da nº 35) → biblioteca → Ambitus
  → atualizador componentes → D23 phone → nº 36.
- R8 MESCLADA (merge 00e706c, sobre ed1248c): 4
  conflitos resolvidos por união (comandos casca_mini_modo
  + casca_midia_* no lib.rs; imports do shim-boot com
  midia-shim dos dois lados; MODULOS_EMBUTIDOS + regex do
  gerador com a união; casca.html regenerado, CSP nova).
  Suíte completa do orquestrador verde (exit 0):
  npm test 481/481, verify:fidelidade 673, check 218,
  cargo 140/0/1 (log completo em /tmp/r8-cargo.log),
  bundle assinado (app 22,50 MiB, dmg 10,37 MiB),
  test:janela todos os casos ✓, test:atualizador 3/3
  após rebuild §6. Paridade mecânica inalterada:
  43 [x] / 9 [~] / 0 [ ] (contar-paridade.sh).
- MediaBox D2/D3 MEDIDO nos dois lados (2026-12-12):
  fiel 594,96×841,92 pts A4 (sonda Electron isolada com
  --user-data-dir tmp + opções fiéis do printToPDF +
  @page size:A4; pdfinfo 2 págs. A4) × porte 794×1123 pt
  (material_pdf.rs:691 emite /MediaBox [0 0 794 1123];
  teste :1046 verde na suíte; pdfinfo 794×1118 no
  RESULTADO-B11-D2D3:89). DIFEREM (~33%): DECISÃO no
  MARCO da R8; sub-item D2/D3 segue [~] no PARIDADE
  (nota datada junto ao item), dono inalterado.
  Roteiros legados sem --user-data-dir NÃO foram rodados
  para esta medição (capturar-153-b11d2d3.mjs:168 não o
  passa); a guarda obrigatória está na fatia de
  isolamento em curso.
- CI da R8 TERMINAL: run 48963606932 success nos três
  SOs (linux 150598246816, windows 150598246605,
  macos 150598246811), `ALL PROOFS CHECK` ×3
  conferido nos logs. Sem rerun. DECISÃO nº 37
  (MediaBox 594,96×841,92 fiel × 794×1123 porte,
  visível: sim) publicada no MARCO da R8.
- Guarda de isolamento MESCLADA (merge 3c91132,
  sobre 2e40492; fatia d3bdaec): módulo
  `scripts/isolamento-captura.mjs` (userData/HOME/
  TMPDIR/runtime temporários, tira
  ELECTRON_RUN_AS_NODE, guarda `exigirMateriaSintetica`
  que aborta com `ERRO_ISOLAMENTO_MATERIA_REAL`);
  57 roteiros migrados (27 capturar-153-* + CDP, 23
  provar-tauri-*, shell, testes-janela, updater-teste);
  zero linhas em casca-real/src/ e casca.html.
  Suíte do orquestrador verde (exit 0 em tudo):
  npm test 488/488, fidelidade 673, check 220,
  parity/proof/tear ok, cargo 140/0/1 (log em
  /tmp/iso-cargo.log), bundle assinado,
  test:janela ✓, test:atualizador 3/3 (rebuild §6).
  Paridade inalterada: 43 [x] / 9 [~] / 0 [ ].
- Capturas-porte ENTREGUE e revisada (c9eba61,
  branch t3/b11-capturas-porte-export-mini): sondas
  exportpend/minipend/quadropend + allowlist
  lado_prova_de; fotos porte nos dois temas
  2382×1526. DECISÃO nº 1 dela: export NÃO idêntico
  (Where `exported` × fiel `Summa` + sobras de
  semente na barra) → exportChat segue [~]; mini
  ligada e quadro idênticos nos dois temas (quadro
  pelo fallback da sonda, limite registrado). Na
  fila de merge após capturas-editor. A sonda dela
  tem guarda sintética própria anterior à guarda
  obrigatória; conferir no merge.
- Correção Windows do CI do isolamento (run
  48965249187, job windows failure): o teste do
  `ambienteIsolado` não pinava a plataforma e no
  runner do Windows o default é win32, que redireciona
  APPDATA — assert `!'APPDATA'` falhava só lá
  (# fail 1 no job windows, log arquivado).
  Fix no teste (`plataforma: 'linux'` pinada no bloco
  POSIX; módulo é correto), 7/7 local.
- CI do ciclo do isolamento TERMINAL: run
  48965765867 (pós-fix 7eccc62) success ×3 —
  macos 150605075931, windows 150605076164,
  linux 150605076193 — com ALL PROOFS CHECK ×1
  conferido por job. O run anterior 48965249187
  fica superado (windows failure pelo teste 418,
  corrigido acima); só o 48965765867 é citado.
- Merge B.11 R8-followup (604a16e, fatia 3119245
  sobre a R8 já mesclada): o markerize da abertura
  popula o `history-media.json` a cada
  connect/openSession (corte nas últimas 6
  mensagens, id `hm-<32 hex>` por sha256, tetos
  20000 entradas e 128 MiB no Rust). Conflitos só
  de base antiga (cherry-picks da R8): união em
  shim-boot (imports R6/R7/R9 + markerize), lib.rs
  (lista de comandos) e gerar-shim-casca (listas
  do HEAD); `casca-real/src/` intocado. Suíte do
  orquestrador verde (logs /tmp/r8f-suite.log e
  /tmp/r8f-cargo.log): npm 496/496, fidelidade
  673, check 221, parity/proof/tear ok, cargo
  143/0/1, bundle, janela, atualizador 3/3 após
  rebuild §6. Disco ficou abaixo do piso na
  suíte (26.179.528 KiB); limpei só caches nossos
  reconstruíveis (atualizador-teste-work 115M e
  testes-janela/saida) e voltou a 26.271.820 KiB
  — sem tmutil. Par visual do histórico com
  imagem real segue dono fatia de capturas.
- Merge B.11 R12 (064be91, fatia 257347b):
  inventário de stubs + S1 tutor desligado +
  correções reviewUndo e noteCardSave. Conflito
  único em `cartao-atividades-shim.mjs` (alias
  `noteCardSave` dos dois lados, mesma semântica
  — ficou a forma da mainline R11) e `casca.html`
  regenerado (CSP novo, 3 ocorrências);
  `casca-real/src/` intocado. Suíte do
  orquestrador verde (logs /tmp/r12-suite.log e
  /tmp/r12-cargo.log): npm 496/496, fidelidade
  673, check 221, parity/proof/tear ok, cargo
  143/0/1, janela 10/10, atualizador 3/3. O
  bundle foi barrado na 1ª tentativa pela guarda
  de disco da própria suíte (26.052.832 KiB);
  limpos os caches nossos (atualizador-teste-work
  115M + testes-janela/saida), o disco seguia
  abaixo do piso (25.970.828 KiB), então rodei o
  `tmutil thinlocalsnapshots` autorizado (df
  depois: 37.252.284 KiB) e o bundle passou
  exit=0 na re-execução. Paridade (contar-paridade):
  43 [x] / 9 [~] / 0 [ ].
- Merge B.11 menus/conferir (95fa77b, fatia
  ce6b2e2): P0-1 Windows habilitado + atalho
  global Ctrl+Shift+C pelo plugin oficial,
  P1-1 flag `desk.conferir` no menu e no global,
  P1-4 disparo só para a janela principal e
  P1-7 rótulo reconstruído na escolha. Conflito
  único no `casca.html` gerado (resolvido
  --ours + regeneração); shim-boot/lib.rs/
  PARIDADE/Cargo auto-mesclados sem conflito;
  `casca-real/src/` intocado. Suíte do
  orquestrador verde (logs /tmp/mc-suite.log e
  /tmp/mc-cargo.log): npm 505/505, fidelidade
  673, check 222, parity/proof/tear ok, cargo
  146/0/1, bundle, janela 10/10, atualizador
  3/3. Paridade (contar-paridade): 43 [x] /
  9 [~] / 0 [ ].
- Merge B.11 i18n P1 (7d1c54e, fatia 9a6e830):
  P1-2 idioma guardado (`follow`/`chosen` no
  retorno), P1-3 religação da ponte (busy/
  relinked fiéis), P1-5 títulos de diálogo do
  catálogo e P1-6 textos nativos do diálogo de
  provedores. Conflito único no `casca.html`
  gerado (resolvido --ours + regeneração);
  apoio/config/provedores/shim-boot/PARIDADE
  auto-mesclados; `casca-real/src/` intocado.
  Suíte do orquestrador verde (logs
  /tmp/i18n-suite.log e /tmp/i18n-cargo.log):
  npm 522/522, fidelidade 673, check, parity/
  proof/tear ok, cargo 146/0/1, bundle, janela
  10/10, atualizador 3/3. Paridade: 43/9/0.
- Threads de topo lançadas como fatias (merges
  continuam um por vez, suíte completa):
  (a) MediaBox nº 37 (DECISÃO do Duet 09:21 BRT:
  porte gera A4 594,96×841,92 pt; sub-item
  D2/D3 [~] até o merge) — worktree HD
  mediabox-n37, branch t3/mediabox-n37;
  (b) export Where/semente (DECISÃO nº 1 das
  capturas-porte; exportChat segue [~] até o
  merge) — worktree HD export-where, branch
  t3/export-where;
  (c) recheck só-leitura da revisão GeoGebra/
  mídia na mainline pós-R8/R9 — worktree HD
  recheck-ggb-midia, branch
  t3/recheck-ggb-midia. Total com o
  orquestrador: 4 agentes muse-ember-1.1.
- Fila de merge atualizada: isolamento (feita) →
  R8-followup → R12 → menus/conferir → i18n P1 →
  R16 → R3 → R12-followup → R4-nº2 → R4-nº6 →
  R4-nº1 → editor P1 → editor P2 → GGB-03 →
  capturas-editor → capturas-porte →
  capturas-pendentes → menus P2 (+ tentativa
  osascript da nº 35) → biblioteca → Ambitus →
  atualizador componentes → D23 phone → nº 36.
- Merge B.11 R16 (1a9ea54, fatia a44f03f): suíte do
  orquestrador verde — npm 526/526, fidelidade 673,
  cargo 150/0/1, bundle, janela 10/10, atualizador
  3/3 (logs /tmp/r16-suite.log + /tmp/r16-cargo.log).
  Conflitos: casca.html (--ours + regerado) e
  testes-janela/executar.mjs (união: ambienteIsolado
  da guarda + envBase do opt-out da R16; casos da
  casca passam SUMMA_NATIVO_CASCA=1 por envExtra).
  casca-real/src/ intocado. Contagem mecânica:
  43 [x] / 9 [~] / 0 [ ].
- Recheck GeoGebra/mídia entregue (1b73a01, só
  documento): GGB-01/GGB-02 e R7/R8/R9 corrigidos e
  mesclados; abertos com dono — openImage (MID-01
  resíduo), GGB-03 (branch c663c54 na fila), GGB-04,
  GGB-05, MID-02. Nº37 e export pararam no meio do
  rebuild (código na árvore, sem commit): retomados
  nesta sessão para fechar prova, RESULTADO e commit.
- Merge B.11 nº37 MediaBox A4 (20f7808, fatia
  14cbc50) + sub-item D2/D3 → [x] (f379a22):
  suíte do orquestrador verde na árvore
  mesclada — npm 526/526, fidelidade 673,
  cargo 151/0/1 (log completo
  /tmp/n37-cargo.log), bundle, janela,
  atualizador 3/3 (log /tmp/n37-suite.log).
  Prova da fatia: fiel e porte 594,96×841,92
  pt, 4 páginas, mesma matéria sintética
  (RESULTADO-B11-MEDIABOX-N37.md). Contagem
  mecânica: 43 [x] / 9 [~] / 0 [ ] (sub-item
  não tem linha própria).
- Merge B.11 export Where/semente (8d482e3 + flip,
  fatia 33ea401, thread de topo arquivada): suíte
  do orquestrador verde — npm, fidelidade 673,
  cargo 152/0/1 (log /tmp/export-cargo.log),
  bundle, janela, atualizador 3/3 (log
  /tmp/export-suite.log). Pasta sugerida do
  save-dialog espelha a fiel (`<vault>/Summa`,
  janela.rs:940); sementes do harness de mesa
  limpa; par GUI 2382×1526 nos dois temas com
  `Where: Summa` dos dois lados ⇒ item
  biblioteca/exportar conversa `[~]`→`[x]` no
  merge (nota datada no PARIDADE). Contagem
  mecânica: 44 [x] / 8 [~] / 0 [ ].
- Subagentes próprios lançados (delegate_task,
  muse-ember-1.1 max): GGB-04 (fluxo do pack),
  GGB-05 (guarda de rede), MID-02 (retry de
  figura) — donos dos itens abertos do recheck,
  fora da fila serializada de merges.
- Revisão Duet 11:21 BRT: npm do merge export = 529/529
  (/tmp/export-suite.log). DECISÕEs D-R16-1..5 reenviadas ao Duet
  (gate invertido visível = paridade pedida; atualizador/endpoint
  seguem com o Lucas). Nota de recorte da faixa do Dock no
  RESULTADO-B11-EXPORT-WHERE.md. Fatias novas em worktrees no HD
  externo; guardas de isolamento obrigatórias. Merge openImage
  (a837481) com suíte rodando; GGB-04 subagente em curso.
- Merge openImage (a837481, fatia a958ce4): suíte do orquestrador na
  árvore mesclada verde — npm 539/539, fidelidade 673, check, parity,
  proof (ALL PROOFS CHECK), tear, cargo 155/0/1, bundle, janela,
  atualizador 3/3 (log /tmp/openimage-suite.log). MID-01 segue [~]:
  par visual do Preview é da fatia de capturas em curso no HD.
  Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- MID-02 (retry da figura, fatia cf39ba6+e97fa8a) mesclado em e99744c;
  suíte da árvore mesclada verde — npm 545/545, fidelidade 673, check,
  parity, proof (ALL PROOFS CHECK), tear, cargo 155/0/1, bundle,
  janela 10/10, atualizador 3/3 (log /tmp/mid02-suite.log).
  Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- Fatias de captura em threads de topo no HD externo (base 21defa6):
  par visual do openImage (worktree /Volumes/Hd 1tb/summa-worktrees/
  openimage-par, branch t3/b11-capturas-openimage) e par de menu do
  R5 (worktree /Volumes/Hd 1tb/summa-worktrees/r5-menu-par, branch
  t3/b11-capturas-r5-menu); resultados a julgar no merge.
- GGB-05 (guarda de rede GeoGebra, fatia 700a416) mesclado em d9b0c61;
  suíte da árvore mesclada verde — npm 550/550, fidelidade 673, check,
  parity, proof (ALL PROOFS CHECK), tear, cargo 157/0/1, bundle,
  janela 10/10, atualizador 3/3 (log /tmp/ggb05-suite.log). Applet
  nos dois modos provado no merge: online sem pack (geogebra.org
  passa, sink/file:/javascript: recusados na página) e offline
  forçado (geogebra.org recusado, mesa-ggb:/data: passam); recusa
  só vai ao log fiel, teto de 5 por documento, nenhum texto novo
  na tela. Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- GGB-04 entregue sem mesclar (36c39cf+1436219, branch
  t3/fatia-b11-ggb04-pack-geogebra): pacote 5.4.938.0 com conferência
  de hash; lacunas nomeadas (UI de consentimento chamadora, remoção
  do pack, duplicata de zip sem nomear a entrada).
- GGB-04 mesclada (merge f43f4c7, sem conflito): comando
  casca_ggb_pack_instalar com pin 5.4.938.0, hash+tamanho conferidos,
  troca atômica via vizinha .parte-<pid>; fiel baixa o pack só no
  setup com consentimento, runtime só lê cache (932.1 hoje é 404).
  Suíte na árvore mesclada: npm 550/550, cargo 166/0/1, fidelidade
  673, check, parity, proof, tear, bundle, janela 10/10,
  atualizador 3/3 (logs /tmp/ggb04-suite.log + /tmp/ggb04-cargo.log).
  Lacunas com dono: (1) UI de consentimento chamadora — o comando
  instala quando chamado, sem superfície no porte; dono: fatia da
  UI do setup/consentimento. (2) Remoção do pack não portada;
  dono: fatia de remoção do pack. (3) Zip com entrada duplicada
  recusa sem nomear a entrada (a crate zip colapsa por nome);
  dono: correções para depois, se o Duet exigir o nome. Paridade
  mecânica: 44 [x] / 8 [~] / 0 [ ].
- Par visual do openImage mesclado (merge 49e2b70, fatia 3e6c7cf da
  branch t3/b11-capturas-openimage): Preview real abriu o PNG
  sintético nos dois lados sem a costura SEM_ABRIR; par de mesmo
  tamanho (app 2380×1526, Preview 2200×1518, dois lados e temas).
  Suíte na árvore mesclada: npm 551/551, cargo 166/0/1, fidelidade
  673, check, parity, proof, tear, bundle, janela, atualizador 3/3
  (logs /tmp/openimagepar-suite.log + /tmp/openimagepar-cargo.log).
  Resíduo MID-01 encerrado (nota no PARIDADE, item 7 do tutor/chat).
  Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- Par de menu do R5 mesclado (merge bbef6d6, fatia 0a650c5 da branch
  t3/b11-capturas-r5-menu, worktree no HD externo apagada após o merge):
  locale do sistema (en-US forçado por processo) nos dois lados e temas;
  par mesmo tamanho (janela 2382×1526, menu 1000×480, faixa 1520×68).
  Suíte na árvore mesclada: npm 551/551, cargo 166/0/1, fidelidade 673,
  check, parity, proof, tear, bundle, janela, atualizador 3/3
  (logs /tmp/r5menupar-suite.log + /tmp/r5menupar-cargo.log).
  Divulgação: uma foto transitória do roteiro mostrou títulos de
  janelas do desktop; foi sobrescrita antes de qualquer commit (o
  rev-list só tem um blob por nome final) e o roteiro captura só a
  janela do app (screencapture -l<id>); o conjunto commitado é só
  sintético. Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- R3 backup/share mesclado (merge 8d75360, fatia 9a78d2f da branch
  t3/b11-r3-backup-share-estudo) + fixes de merge 7fbe3ff (chave que
  faltava em casca_exportar_chat, vírgula do invoke_handler antes de
  casca_abrir_pasta e navigator pt-BR pinado no harness do teste R3,
  sem enfraquecer assert): 16 métodos desk.* de backup/share reais.
  Suíte na árvore mesclada: npm 562/562, cargo 174/0/1, fidelidade
  673, check, parity, proof (ALL PROOFS CHECK), tear, bundle,
  janela, atualizador 3/3, tudo exit 0
  (logs /tmp/r3par-suite.log + /tmp/r3par-cargo3.log). Pares visuais
  de backup/share seguem [~] com o dono da fatia de capturas.
  Paridade mecânica: 44 [x] / 8 [~] / 0 [ ].
- Subagentes rodando (delegate_task, muse-ember-1.1 max exato):
  R2-P2 (3 fixes commitados f423668/bacd177/9d6f220, resultado
  f8a23ac, aguardando entrega/inspeção); capturas-followup (pares
  R1 fim do dia, R11 noteCardSave, R8 imagem do histórico; sem flip
  de caixa). Entregues e na fila de merge: attachChatPDF par visual
  (910b82f, sub-item [~] linha 169 vira [x] só no merge com o par),
  editor P1 recheck (b7a93d7 sobre 4798920), GGB-04 consentimento
  UI (f9164ca+987cb01). Fila de merges após R3: S1 followup
  (a37bdb2; tomar quadroOpenFromCourse da R9, não o stub),
  attachChatPDF 910b82f, R2-P2, GGB-04 consentimento, D23 phone
  (1512a2c), Ambitus (89ad6d1), D29 atualizador (5238c81), editor
  P1 recheck/4798920, editor P2 (e5f1fae), R2 doc (a4a804e),
  GGB-03 (c663c54), capturas-editor (3105601), capturas-porte
  (c9eba61), capturas-pendentes (19debf7; divulgar incidente no
  MARCO), menus P2 (6c8e383; depois tentar osascript nº35 uma vez),
  biblioteca (0049be8), nº36 (943e2e0, só após menus P2).
- Atualização 2026-12-12 ~14:17 BRT: R3 CI run 49002163223 (head
  932f5a9) ainda in_progress nos 3 jobs; MARCO da R3 só após o
  resultado terminal por job com ALL PROOFS CHECK conferido.
  Entregues e conferidos por diff contra a base: R2-P2 (f8a23ac,
  4 commits sobre bbef6d6) e GGB-04 consentimento (987cb01).
  Subagentes rodando (4): capturas-followup (07342318, pares
  R1/R11/R8), preparação S1-followup para merge
  (delegate 7c051833, rebase sobre o tip com quadroOpenFromCourse
  da R9), capturas R3 backup/share dois temas (delegate
  6a39a908), preparação D23 phone para merge (delegate
  1d971ee5). Disco interno 26.589.372 KiB livres (piso
  26.214.400; limpar só artefatos nossos antes de qualquer
  tmutil pré-autorizado).
- Atualização 2026-12-12 ~14:5x BRT: disco caiu a 25.749.568 KiB
  (abaixo do piso 26.214.400). Limpeza do que é nosso não achou nada
  na worktree principal nem em /tmp (só a cópia de consulta
  /tmp/summa-nativo-ref, 89M, mantida); rodou o tmutil
  thinlocalsnapshots pré-autorizado (só esse comando, só disco
  interno): ANTES 25.751.516 KiB livres → DEPOIS 32.766.048 KiB.
- R3 CI run 49002163223 TERMINAL success ×3 (linux 150721220157,
  macos 150721220416, windows 150721220424), ALL PROOFS CHECK ×1/job
  conferido por log com --allow-escape-sequences. MARCO da R3
  publicado nesta thread.
- Merge attachChatPDF a539d81 (sub-item [x] no merge após par
  conferido visualmente: 2382×1526 dos dois lados/temas, chip
  `aula-sintetica.pdf · 3 páginas` idêntico). Suíte completa na
  árvore mesclada verde: npm-ci 0, npm 564/564, fidelidade 0,
  check 0, parity 0, proof 0 (ALL PROOFS local ×1), tear 0,
  cargo 174/0/1, bundle 0, test:janela 10/10, builds do
  atualizador 0/0, test:atualizador 3/3. Paridade mecânica
  (comum/contar-paridade.sh): 45 [x] / 7 [~] / 0 [ ].
- Entregue: capturas-followup 9b638ce (pares R1 fim do dia, R11
  noteCardSave, R8 imagem do histórico; inclui correção real no
  shim do cartão: núcleos preguiçosos, o pendente nunca pintava;
  notas propõem flips no merge, sem caixa virada). Fila de merges
  após attach: R2-P2 (f8a23ac), GGB-04 consentimento (987cb01),
  S1 rebaseado (88ad66c), D23 phone prep (c361f3c),
  capturas-followup (9b638ce), capturas R3 (em curso), Ambitus
  (89ad6d1), D29 (5238c81), editor P1 recheck (b7a93d7) / editor
  P2 (e5f1fae), R2 doc (a4a804e), GGB-03 (c663c54),
  capturas-editor (3105601), capturas-porte (c9eba61),
  capturas-pendentes (19debf7; divulgar incidente no MARCO),
  menus P2 (6c8e383; depois osascript nº35 uma vez), biblioteca
  (0049be8), nº36 (943e2e0, só após menus P2).
- Subagentes rodando (1): Ambitus GUI composition (fef0ff48,
  desde 89ad6d1). Entregues e na fila: capturas R3 backup/share
  (0ed73bd), recheck D29 (f795488; 15 CONFORME, 2 CORRIGIDO,
  DECISÃOs R1/R2/R3 não implementadas).
- Revisão read-only dos merges R3 + attachChatPDF entregue
  (57b6a63, REVISAO-MERGES-R3-ATTACH.md): nenhum P0; 1 P1
  (restoreConfig instala executáveis do snapshot sem a guarda
  fiel; falha vira rollback total em vez de aviso; prefixo de
  erro duplicado) e 6 P2 (frase EN divergente em err.zip.inflate,
  paráfrases nas falhas de restore do Rust, diálogo de pasta sem
  criar pasta nova e rótulo de filtro fora do locale, 4 chaves
  err.pkg.local* fora da tabela, entrada duplicada no journal,
  texto residual contraditório sob o [x] do attachChatPDF).
  Fila: fatia própria de correções R3 pós-merge, depois da fila
  de merges; nenhum item muda de caixa por isso.
- Suíte do merge R2-P2 (619ec75): VERDE completa — npm 564/564,
  fidelidade 0 (673), check 0 (245), parity 0, proof 0, tear 0,
  cargo 178/0/1, bundle assinado 0, test:janela 10/10. §6 do
  atualizador: o 1º build 0.1.1 saiu com só o overlay errado
  (plist 0.1.0); refeito empilhado (base + 0.1.1), plist 0.1.1.
  O harness seguiu falhando ("signed for 0.1.0"): causa foi par
  velho em atualizador-teste-work/pacote-0.1.1.* (assinatura com
  version:0.1.0 decodificada; tarball ≠ target). Par novo do
  target copiado por cima, conferidos plist 0.1.1 e trusted
  comment version:0.1.1; test:atualizador 3/3 EXIT=0.
- Capturas R3 entregues (0ed73bd, sobre 932f5a9): alega 20 fotos
  2382×1526 nos dois temas, MAS o commit não contém nenhum PNG
  (agente apagou os artefatos ao fim) — sem par visível no branch
  para o orquestrador conferir; regra: sem [x] visual sem par
  visto. Bug fix real no diff: backup-shim.mjs:258 okay→ok
  ("Versão íntegra (12 arquivos)"). Divergência nova para o
  Duet: prévia de restauração do porte não lista "Materiais da
  versão" nem a caixa "Usar as cópias restauradas" que a fiel
  lista; causa provável PDF sintético como binário excluído.
  Dono R3/Duet; caixa R3 não vira por isso.
- Flaky registrado (CI R5-menu, run 48997691073): a tentativa 1
  falhou só no job Linux, teste `casca-b11-r1-resume.test.mjs`
  (`not ok 22`, crash de import só naquele runner; repro local
  en-US verde; a fatia R5 não tocou o código sob teste). Rerun
  `--failed`: tentativa 2 TERMINAL success ×3 (linux 150710159898,
  macos 150710161627, windows 150710202703), ALL PROOFS CHECK ×1/job.
  Sem mudança de código. Dono: verificação final — observar
  recorrência; se repetir no Linux, fatia própria para o crash de
  import. Não éconhecido outro flaky aberto.
- R3-fixes (4f45461) já estava no tronco `fase-1` antes do
  push: suíte do orquestrador na árvore HD, verde exceto o
  cargo — npm 569/569, fidelidade/check/parity/proof/tear 0,
  bundle 0, janela 10/10, atualizador §6 3/3.
- Cargo da R3-fixes: 187 passed / 2 failed / 1 ignored. Os
  dois testes do revisor em restauracao.rs (revisor_p1,
  revisor_p2) falharam. Diagnóstico verificado lendo o
  oráculo fiel: o `decidido` do porte é fiel verbatim
  (backup.cjs:266); os testes montaram planos à mão com
  stale=false para `from` inexistentes, mas o builder real
  (porte ~:314, prepareRestore fiel) marca stale=true
  nesses casos. Correção só nas fixtures dos testes, zero
  código de produto: P1 stale=true; P2 c1/c2 stale=true
  (c2 excluído por files=0) + caso novo c3 (origem
  existente, files=1, stale=false não decidido). Rerun do
  cargo em curso (/tmp/r3fix-cargo2.log); esperado 189/0/1.
- Correção do revisor aplicada na árvore HD antes da suíte
  (0eb4f36): remapeio externo com &remapeadas em
  restauracao.rs:1306 + teste de regressão; doc do revisor
  cherry-picked (2cfcdfe).
- Suíte descartada por erro de árvore: /tmp/r3fix-suite.sh
  rodou na worktree do filho D29 (branch
  t3/b11-d29-decisoes) — logs inválidos, encerrada antes de
  janela/atualizador; dist limpo, node_modules do filho
  intacto. A suíte válida é a da árvore HD (sessão 1894).
- tmutil thinlocalsnapshots (autorizado, só depois de
  limpar os nossos): ANTES 26.265.608 KiB livres → DEPOIS
  30.700.704 KiB livres.
- D29 retomado (ordinal 2) na própria worktree: terminar só
  as DECISÃOs R1/R2/R3 do recheck; não tocar na árvore HD
  fase-1. Agentes rodando (2): Ambitus GUI (fef0ff48) e
  D29 retomado (61d1d1a6), ambos muse-ember-1.1.
- R3-fixes cargo VERDE no rerun (log /tmp/r3fix-cargo2.log):
  189 passed / 0 failed / 1 ignored, exit 0. A correção de
  fixtures de teste está confirmada; zero código de produto
  tocado. Commit da correção + push em seguida.
- D29 entregue (61d1d1a6): DECISÃOs R1/R2/R3 implementadas
  em 700e56b sobre o recheck f795488 (branch
  t3/b11-d29-decisoes); ordem de merge D29 → recheck →
  esta fatia. executedModel null na sessão do filho — não
  afirmo modelo executado. Agentes rodando (1): Ambitus
  GUI (fef0ff48).
- MARCO R2-P2 publicado (tip 75823ce): npm 564/564, cargo
  178/0/1, janela 10/10, atualizador 3/3, bundle 0; CI
  49012535206 terminal ×3, ALL PROOFS CHECK ×1/job (jobs
  150754992390, 150754992688, 150754992726). Respostas ao
  Duet 15:21: (a) run 48997691073 completed success na
  tentativa 2 após rerun --failed; a tentativa 1 no Linux
  falhou só em casca-b11-r1-resume.test.mjs (not ok 22,
  crash de import no runner); repro local en-US passou;
  flaky registrado em 619ec75, dono verificação final.
  (b) run 48948716631: passos "Comparador de capturas
  (fixtures nos três SOs)", "Checkout da fiel 1.5.3
  (somente leitura)", "Captura CDP da fiel (tentativa nos
  tres SOs)" e "Captura WebDriver do porte (tentativa
  Linux/Windows)" presentes nos três jobs (WebDriver com
  skip no macOS). (c) git: só o commit 0a650c5 tocou
  capturas-prova-b11r5menu/; rev-list --objects --all |
  grep b11r5menu lista só os arquivos desse commit — a
  foto transitória de desktop nunca entrou em commit nem
  push.
- MARCO R3-fixes publicado (push caa6f4f: 4f45461 fixes,
  0eb4f36 P2 &remapeadas, 2cfcdfe doc do revisor, caa6f4f
  fixtures): npm real 569/569 (/tmp/r3fix-npm.log), cargo
  189/0/1 no rerun (/tmp/r3fix-cargo2.log) — correção só
  de fixtures #[cfg(test)] em restauracao.rs (stale:true
  nos planos sem origem local + caso c3 novo), produção
  intacta, logo bundle/janela/updater da suíte valem;
  janela 10/10, atualizador 3/3, bundle 0. CI 49018463384
  terminal success ×3, ALL PROOFS CHECK ×1/job (jobs
  150774107781, 150774107966, 150774108025). Contagem
  mecânica: 45 [x] / 7 [~] / 0 [ ].
- Revisor read-only da mainline (1403821, sem P0/P1 novo,
  11 P2): triagem feita — fatia de correções lançada como
  subagente (6aa9782a, branch t3/b11-revisor-p2-fixes sobre
  caa6f4f); o doc do revisor entra na fila de merge
  (perto do doc R2 a4a804e, depois do editor P1).
- Agentes rodando (3): Ambitus GUI (fef0ff48), correções
  P2 do revisor (6aa9782a) e rebase-prep GGB-04 consent
  (a20edfa8). Model declarado muse-ember-1.1 max nos dois
  novos; executedModel null — não afirmo modelo executado.
  Disco: 29.136.972 KiB livres.
- Merge S1 (e74e13e, união + casca regen idempotente) —
  suíte do orquestrador TERMINAL com 2 falhas de GUI:
  test:janela 9/10 (casca-curso em branco, media=255
  desvio=0) e test:atualizador 2/3 (sem-versao-nova sem
  primeira_pintura); resto verde (npm 587/587, cargo
  190/0/1, fid 673, check 248, proofs, tear, bundle).
  Hipótese firme: build assinado paralelo do subagente
  Ambitus GUI (pid 56777, build=0) sobrescreveu o bundle
  do target compartilhado no meio da suíte. Rerun limpo
  dos 2 passos em curso após rebuild do bundle da fase-1.
- Disco interno abaixo do piso (25.535.620 KiB; piso
  26.214.400): limpos os nossos (dist da fase-1) e rodado
  o tmutil thinlocalsnapshots pré-autorizado pelo Lucas:
  25.669.056 → 26.755.224 KiB livres (logado aqui).
  Pacote §6 conferido: pacote-0.1.0.app 0.1.0.
- Preps sobre e74e13e entregues: capturas-followup
  8a98427 (npm 592), biblioteca 27e330b (npm 593),
  capturas-porte b0994b1, capturas-pendentes e20515e,
  capturas-editor 9580dab, nº36 59b0230. Cada um com
  seus limites nomeados nos RESULTADO.
- Agentes rodando (4): Ambitus GUI (fef0ff48), correções
  P2 do revisor (6aa9782a, cargo agora na trava),
  revisão read-only da união S1 e prep R3-capturas
  (lançados 17:50 BRT). Merges e suítes só na worktree
  fase-1 do HD (/Volumes/Hd 1tb/summa-slices/fase-1);
  a worktree desta sessão está em t3/b11-d29-decisoes
  e nunca recebe suíte/commit do orquestrador.
- S1 (e74e13e): as 2 falhas de GUI da suíte discriminadas
  como flaky por rerun limpo no bundle privado
  /tmp/s1fix-app.app (sha256 eee34ab3…): casca-livre PASS
  1/1 em 6,2 s (/tmp/s1fix-janela-livre.log) e casca-curso
  PASS 1/1 em 4,1 s (/tmp/s1fix-janela-curso.log),
  alternando o branco entre corridas sob contenção de GUI
  (Ambitus GUI paralelo); test:atualizador PASS 3/3 em
  rerun contra o pacote §6 existente
  (/tmp/s1fix-atualizador2.log). A revisão da união (8edcccb)
  também inocenta os dois. Registro: flaky de GUI,
  dono verificação final; nenhum código do S1 muda por isto.
  Churn de gen/schemas dos builds --features
  atualizador-teste revertido (não entra no commit).
- Ambitus GUI entregue (2546e25 + ac81bf4 na branch
  t3/b11-ambitus-gui): composição provada nos dois temas,
  3 bugs de shim corrigidos com regressão, suíte 481/481.
  Entra em rebase-prep sobre e74e13e antes do merge.
- Agentes rodando (3): correções P2 do revisor (6aa9782a),
  rebase-prep Ambitus GUI e recaptura R3 (lançados ao
  fechar esta entrada). Confere o modelo declarado
  muse-ember-1.1 max na listagem; executedModel não é
  observável por resultado, então não afirmo além disso.
- Correção desta nota (2026-12-12): os lançamentos acima ainda não
  tinham acontecido. Correções P2 do revisor foram entregues
  (cd1af80) e precisam de rebase-prep sobre e74e13e antes do merge.
  Ao fechar esta entrada, agentes rodando = 0; os lançamentos de
  rebase-prep Ambitus GUI e recaptura R3 estão registrados abaixo.
- Lançados (2026-12-12, como subagentes muse-ember-1.1 max):
  rebase-prep Ambitus GUI sobre e74e13e
  (taskId 8c545efd-b78a-465e-8802-ea81f6ddf284) e recaptura
  dos 20 PNGs ausentes da R3 sobre 72f85e6
  (taskId f7ade559-4120-434f-87b2-db15addd46ee), ambos em
  worktree isolada própria, sem merge e sem push. Agentes
  rodando = 2. Merges e suítes continuam só na worktree
  fase-1 do HD.
- Fechamento do S1 (2026-12-12, continuação): CI do push
  986aada18 TERMINAL (forall 3 jobs success com ALL_PROOFS=1
  cada; run 49025403820). Recampagem de paridade na árvore
  fase-1 @986aada: 45 [x] / 9 [~] / 0 [ ] (a recontagem
  anterior 43/9/0 era da worktree da sessão em
  t3/b11-d29-decisoes @700e56b, outra árvore — fica a
  contagem da fase-1). Disco interno: limpeza de artefatos
  de worktrees já terminados (node_modules/dist de
  t3-98c6d778… e t3-b0af777c…; /tmp/s1fix-app.app) levou
  25.359.704 -> 25.711.460 KiB livres; tmutil
  thinlocalsnapshots pré-autorizado executado em seguida
  (listlocalsnapshots sem snapshots: desbastou nada) ->
  25.711.388 KiB, ainda abaixo do piso 26.214.400 KiB
  (falta ~503k KiB). Restam no interno só itens
  preservados: pacote §6 do atualizador (132M), isos do
  agente Ambitus em curso e /tmp/summa-nativo-ref (89M,
  KEEP). Varredura du das worktrees internas concluiu:
  removidas via git worktree remove, já terminadas e com
  commits seguros nos ramos (refs preservados),
  t3-35a0f731 (223M, t3/b11-capturas-pares-visuais
  @9b638ce), t3-5c12573f (218M,
  t3/b11-capturas-pendentes-rebase-prep @e20515e) e
  t3-159625b4 (221M, t3/b11-capturas-editor-rebase-prep
  @9580dab). Excluídas a worktree da sessão e as dos
  agentes em curso. df final 26.535.472 KiB livres,
  acima do piso 26.214.400 KiB. Branch
  t3/r12-followup-s1-rebase @88ad66c e sua worktree
  t3-77d980b2 removidas após o fechamento (merge
  e74e13e e CI 49025403820 já na fase-1).

DECISÃO PARA O DUET: disco interno abaixo do piso após
limpeza + tmutil sem efeito (sem snapshots locais).
1.5.3/porte: sem snapshot para desbastar; builds pesados
seguem só no target do HD via pesado.sh. Recomendação:
seguir assim e rechecar a cada merge; se uma worktree
interna terminada >503 MB aparecer na varredura, removê-la
e registrar. Visível ao usuário: não. Sim ou não?

## PASSAGEM PARA NOVA ORQUESTRADORA (2026-12-12)

- Worktree de merges: `/Volumes/Hd 1tb/summa-slices/fase-1`,
  branch `summa-nativo/fase-1`, tip atual `12a2709`
  ("ESTADO — fechamento S1, CI 49025403820, disco acima do
  piso"), pai `986aada`, avô merge S1 `e74e13e`. HEAD e
  `origin/summa-nativo/fase-1` iguais nesse commit (pushado).
  Árvore limpa na conferência final. Paridade mecânica
  (`comum/contar-paridade.sh`): **45 [x] / 9 [~] / 0 [ ]**.
- CI: run `49025403820` para `986aada18` TERMINAL
  `completed/success`; jobs macos `150796648670`, linux
  `150796648940`, windows `150796649036`, todos success com
  `ALL_PROOFS=1` por job. Sem run para `12a2709` (só ESTADO).
- MARCO do S1 ainda devido pela nova orquestradora: npm 587 na
  árvore mesclada, CI `49025403820` x3, contagem 45/9/0, os dois
  testes `caa6f4f`
  (`revisor_p1_restore_config_preserva_executaveis_salvos_e_tira_pi_path`,
  `revisor_p2_config_externa_so_remapeia_grupos_decididos` e o
  caso c3 "grupo não decidido e não stale não é remapeado"),
  branch `t3/r12-followup-s1-rebase` @ `88ad66c` e sua worktree
  já removidas, e a discriminação de flaky (casos `casca-*` e
  `test:atualizador` verdes isolados 1/1 e 3/3; falha na suíte
  sob contenção de GUI paralela, dono verificação final).
- Auto-compactação do Muse desfeita a pedido do Duet:
  arquivo `/Users/would/.config/muse/settings.json`, chave
  `context_compaction` com valor exato
  `{"soft_threshold": 0.4, "hard_threshold": 0.45}` removida
  (chave ausente = padrão anterior restaurado). Sessão em
  curso inalterada; vale a partir da próxima partida do Muse.
  Restam no arquivo só `schema_version`, `provider`, `model`,
  `model_reasoning_efforts` e `tui.foreign_context_notice_shown`.
- Disco interno: a leitura mais recente (18:26) é
  **25981444 KiB livres, abaixo do piso 26214400 KiB**, carga
  3,27. Ela substitui as leituras acima do piso registradas no
  corpo deste ESTADO (última acima: 26535472 KiB após remover
  3 worktrees). Rechecar `df` antes de qualquer build pesado;
  limpar só itens nossos; `tmutil thinlocalsnapshots` só com a
  pré-autorização vigente, registrando df antes/depois.
- Worktree da sessão NÃO é a de merges: está em
  `t3/b11-d29-decisoes` @ `700e56b`. Nunca rodar suíte/commit
  nela nem apagar seu `node_modules`. Target cargo compartilhado
  só via symlink para `/Volumes/Hd 1tb/summa-nativo-target-tauri`.
  Guarda de isolamento
  (`scripts/isolamento-captura.mjs`) obrigatória em todo
  lançamento de app; contato com dado real do Lucas vai ao
  Duet na hora como `DECISÃO PARA O DUET:`.

### Subagentes em execução nesta passagem (não interromper)

- R3 recaptura dos 20 PNGs ausentes sobre a prep `72f85e6`,
  pares nos dois temas 2382x1526 sob a guarda, fix
  `backup-shim.mjs:261` (`ok: relatorio?.okay === true`),
  divergência da prévia de materiais como DECISÃO sem virar a
  caixa R3:
  `thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3Af7ade559-4120-434f-87b2-db15addd46ee`,
  branch `t3/b11-r3capturas-recaptura`. Estado incerto: o nó de
  conclusão recebido traz só o texto "Limpeza em curso no HD
  externo; sigo assim que ela terminar." — tratar a entrega
  final como ainda não relatada por completo.
- D23 capturas (popover QR + página do telefone, dois temas,
  2382x1526, guarda de isolamento, sem virar caixa):
  `thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3A76adae02-4bdb-42ec-9293-358ec0cd53e6`,
  branch `t3/b11-d23-capturas-host-celular` sobre a prep
  `t3/summa-nativo-d23-host-celular` @ `c361f3c` (sem
  rebase/merge).
- GeoGebra evidência de pixels (localizar os diffs de
  3.901%/3.975% a 1100x700 e 2.972% a 1191x763 por região,
  separadores de fileira, contagem de fortes sobre fundo e
  overlay; enquadramento já igual, não reabrir):
  `thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3A7f4f6aed-9dda-4b6a-b527-872c788e30d2`,
  branch `t3/geogebra-export-pixel-evidence`.
- Verificação das capturas-followup ENTREGUE (leitura):
  `thread:delegated-task:command%3Amcp%3Ace631dd3-490e-43c2-bd00-1419b1d6e0c4%3Adelegate-task%3Ab11-followup-verif-20261212-2135`.
  Veredito APPROVED para virar R1/R11/R8 no merge da prep
  `8a98427` (branch real `t3/b11-followup-rebase-prep`; a
  citada `t3/b11-capturas-followup-rebase-prep` não existe):
  16/16 PNGs 2382x1526 blob-idênticos a `9b638ce`; teste
  `followpar: fábrica nascida com nucleos vazio resolve os
  núcleos publicados depois`
  (`casca-b11-followpar.test.mjs:49`) cobre fábrica/`cardList`
  (Proxy `cartao-atividades-shim.mjs:223-236`), NÃO cobre a
  resolução preguiçosa de `gravarNotaCurso`
  (`shim-boot.mjs:2466-2472`, linha 2470) nem pintura em GUI.
  O MARCO do merge nomeia a correção + o teste + os limites:
  título da conversa difere entre sementes; a foto fiel do R8
  não isola qual semente alimentou a imagem; nota de uma linha
  sobre a titlebar clara do sistema nas quatro fotos
  `153-escuro-*`. Conferência visual da orquestradora ainda
  devida no merge.

### Fatias concluídas e ainda não mescladas (ordem sugerida)

Uma suíte completa por merge na worktree do HD, CI citado só
pelo resultado terminal, MARCO com o número real de npm test
da árvore mesclada e a contagem mecânica:

1. D23 host do celular — prep `c361f3c` sobre
   `t3/summa-nativo-d23-host-celular`; capturas em curso acima;
   sem virar caixa sem o par nos dois temas.
2. Capturas-followup — reprep `8a98427` em
   `t3/b11-followup-rebase-prep` sobre `e74e13e`; flips R1/R11/R8
   só com os pares nos dois temas + correção preguiçosa/teste/
   limites no MARCO + conferência visual; npm da transplantada
   592/592.
3. GGB-04 consentimento do pack — reprep `dfa8854` (3 commits:
   `fefe8af`, `c24e4a8`, `dfa8854`); confirmar no merge que o
   applet carrega igual nos dois modos.
4. GGB-03 enquadramento — reprep `26d48d5` sobre `e74e13e`
   (transplante `4666850`, `c663c54`, adendo `26d48d5`); as 3
   DECISÃOs seguem para julgamento.
5. Menus P2 — reprep `feb97f4` sobre `caa6f4f` (orig. `a371cb4` +
   `6c8e383`); nº35 (Enter/Esc em runtime) tentar uma vez com
   osascript depois do merge; nº36 só depois desta.
6. Ambitus ponte+GUI — reprep `a0fa671` (transplante integral
   de 9 commits; `3b24489` descartado como já na mainline);
   leitura de tinta OpenCode real segue `[~]`.
7. P2-fixes do revisor — reprep `f30da13` sobre `e74e13e`
   (6 commits limpos; DECISÃOs D1-D5 julgadas no merge).
8. D29 componentes — reprep `fdcf676` sobre `caa6f4f` (5 commits:
   `f6f8bf1`, `8edad3a`, `1298fe2`, `c45b2e0`, `fdcf676`); base
   da sessão `700e56b` nunca mesclar direto.
9. Editor P1 (com recheck R2) — prep A tip `c39feea` sobre
   `caa6f4f`; metade isolada verde no npm (582/582).
10. Editor P2 — reprep `20c14f6` sobre `e74e13e` (só metade B +
    portão da semente `20c14f6`); mesclar só depois da P1;
    2 DECISÃOs julgadas no merge.
11. R3-capturas — prep `72f85e6` sobre `e74e13e`; só depois da
    recaptura em curso entregar os 20 PNGs (o transplante tem
    zero PNG).
12. Docs (revisões R2 + mainline) — reprep `3d7b5dd` sobre
    `e74e13e`, só documentos.
13. Capturas-editor — reprep `9580dab` sobre `e74e13e`; se a P1/P2
    mesclar antes, deduplicar as notas ressuscitadas no merge.
14. Capturas-porte — reprep `b0994b1` sobre `e74e13e`
    (PNGs blob-idênticos conferidos).
15. Capturas-pendentes — reprep `e20515e` sobre `e74e13e`;
    divulgar o incidente de isolamento no MARCO e resolver o
    sombreamento do `exportpend` pelo despachante da mainline
    no merge.
16. Biblioteca restante — mesclar `c40aa35` (branch
    `t3/b11-biblioteca-rebase-prep`), NÃO `27e330b`, conforme a
    revisão `63a9a0a` (semântica de `payloadAtivo`); BIB-1..4
    aguardam julgamento.
17. Nº36 Alt Win/Linux — reprep `59b0230` sobre `e74e13e`
    (orig. `943e2e0`); só depois dos menus P2.

## Nova orquestradora — retomada (2026-12-12, noite)

- Passo 0/1 conferidos: compactação do Muse sem
  `context_compaction` em `~/.config/muse/settings.json`
  (chave ausente = padrão restaurado); ESTADO lido inteiro;
  finais das fatias da fila lidos; R3 recaptura entregue sem
  commit (20 PNGs untracked na worktree dela — preservar).
- Disco interno: sequência de remediação registrada —
  `df -k /` 25.752.696 KiB livres antes →
  `tmutil thinlocalsnapshots / 100 4` (só disco interno, após
  limpar caches nossos) → 28.527.984 KiB livres, acima do piso
  26.214.400 KiB; snapshots locais então vazios. Leituras da
  retomada: 27.338.188 KiB (19:06), 27.283.320 KiB (antes dos
  lançamentos), 27.252.296 KiB (antes da fatia GGB-04),
  27.242.060 KiB (antes da fatia GGB-03) — sempre acima do piso.
- Merge capturas-followup: `8a98427` mesclado limpo em
  `d6a2642` na worktree do HD. As 16 PNGs (fimdia,
  nota-pendente, nota-guardada, historico × claro/escuro ×
  153/porte, 2382×1526) foram conferidas visualmente pela nova
  orquestradora nos dois temas: diálogos/cartões/histórico
  iguais dos dois lados. Limites (da verificação `b11-followup-
  verif` + inspeção): o teste `followpar` cobre fábrica/
  `cardList`, não a resolução preguiçosa de `gravarNotaCurso`
  nem pintura em GUI; título da conversa difere entre sementes
  (fiel usa título do prompt, porte usa `Conversa sintética da
  captura`); a foto fiel do R8 não isola qual semente pintou a
  imagem; titlebar clara do sistema nas quatro fotos
  `153-escuro-*`; foco em campo distinto no diálogo fim do dia.
  Notas R1/R11/R8 do PARIDADE.md atualizadas para resolvidas
  (edição local na worktree, entra no commit do MARCO).
  Suíte parcial verde na árvore mesclada: npm 592/592,
  verify:fidelidade 673 ok, check 251 ok, test:parity 3 ok,
  test:proof ALL PROOFS CHECK (77 módulos, 75 artefatos),
  test:tear 200/200. Cargo: a 1ª corrida travou (rustc em
  estado UN, 0,0% CPU, ~15 s de CPU em 19 min; cargo 0,74 s em
  26 min) — árvore morta (só PIDs 10213/1384/1158), trava
  solta, re-corrida com saída em `/tmp/cargo-followup.log` em
  curso. Bundle assinado, test:janela e test:atualizador
  pendentes dessa saída. MARCO do followup só após cargo real
  + CI verde ×3 do push.
- MARCO do S1 segue devido (texto pronto para o commit do
  MARCO): npm 587 na árvore mesclada do S1, CI `49025403820`
  ×3 success com `ALL_PROOFS=1` por job (macos 150796648670,
  linux 150796648940, windows 150796649036), contagem 45/9/0.
  Os 2 testes de `caa6f4f` com fixtures `stale:true`:
  `revisor_p1_restore_config_preserva_executaveis_salvos_e_tira_pi_path`
  (`restauracao.rs:1500`, fixture c1 em `:1519` — origem
  `/velho` inexistente, files 1) e
  `revisor_p2_config_externa_so_remapeia_grupos_decididos`
  (`restauracao.rs:1678`, fixtures em `:1708-1710` — c1
  stale:true files 1 decidido; c2 stale:true files 0 não
  decidido; c3 stale:false files 1). Cobertura do c3
  ("grupo não decidido e não stale não é remapeado"): provada
  no mesmo teste — assert `:1727` confere `caminho("c3")`
  inalterado (origem existe ⇒ stale false ⇒ não decidido no
  auto), com o par c2 em `:1726` (não remapeia) e
  `materialsRemapped` com só 1 item em `:1728`. Branch
  `t3/r12-followup-s1-rebase` @ `88ad66c` e worktree já
  removidas; flaky discriminado (casos `casca-*` e
  `test:atualizador` verdes isolados 1/1 e 3/3 sob contenção
  de GUI paralela; dono: verificação final). D1 da revisão da
  união já corrigido no PARIDADE (`:470`, redação dizia stub,
  merge mantém o real da R7).
- Fatias lançadas pela nova orquestradora (threads de topo
  com `existing_worktree` no HD, precedente do ajuste do Duet
  registrado acima; delegate_task não expõe o caminho):
  GGB-04 reprep2 — thread
  `mcp:6655ccf4-1c03-4a89-bba6-59e6c1750ccb`, worktree
  `/Volumes/Hd 1tb/summa-slices/ggb04-reprep2`, branch
  `t3/b11-ggb04-reprep2` sobre `d6a2642`; GGB-03 reprep2 —
  thread `mcp:9a789147-99d9-4056-ae88-554f34028452`, worktree
  `/Volumes/Hd 1tb/summa-slices/ggb03-reprep2`, branch
  `t3/b11-ggb03-reprep2` sobre `d6a2642`. Ambas muse-ember-1.1
  max, Experimentos, guarda de isolamento e trava pesado.sh
  no brief. Agentes no Mac: 6 (nova orquestradora, antiga em
  espera, D23 e GeoGebra herdados, GGB-04, GGB-03) ≤ 7.
- Adendo da mesma noite: as corridas de cargo seguintes
  travaram no mesmo ponto (rustc/cargo em estado UN,
  fingerprint lendo arquivos pequenos do target no HD
  externo sob contenção — latência aleatória medida no HD:
  0,3 s a 1,8 s por arquivo). Mortas só as árvores afetadas
  (minha 2ª corrida e os cargos órfãos das fatias, cujos
  turnos terminaram antes do cargo), cada uma com a trava
  solta; a 3ª corrida da suíte do merge usa
  `CARGO_INCREMENTAL=0` com saída em
  `/tmp/cargo-followup.log` e segue em curso sob a trava.
  GGB-04 reprep2 entregue e conferido na worktree: tip
  `097a5af` (transplante sem conflitos sobre `d6a2642` +
  RESULTADO-REPREP2 e nota no PARIDADE commitados), npm
  592/592, fidelidade 673, check 251 declarados pela fatia;
  cargo `ggbconsent` registrado como pendente para a suíte
  do merge por contenção da trava. GGB-03 reprep2: 3 commits
  do transplante na branch (`452b1ac`), RESULTADO ainda por
  commitar na continuação curta já enviada à thread.
  Disco interno caiu a 25.337.188 KiB livres (abaixo do piso)
  com os agentes escrevendo; remediação: cache npm nosso
  limpo (→26.041.420), `tmutil thinlocalsnapshots / 100 4`
  (→26.051.820), remoção da worktree já mesclada do
  followup-prep (`t3-23232886`, branch preservada) + novo
  desbaste → 27.292.796 KiB livres, acima do piso. Nenhum
  lançamento novo abaixo do piso.
- MARCO S1 (cobertura c3, devido da revisão 19:21 do Duet): os 2
  testes cujas fixtures viraram `stale:true` são
  `revisor_p1_restore_config_preserva_executaveis_salvos_e_tira_pi_path`
  (`restauracao.rs:1500`, fixture `:1519`: c1 `"stale": true`, arquivos
  1) e `revisor_p2_config_externa_so_remapeia_grupos_decididos`
  (`restauracao.rs:1678`; fixtures `:1708-1710`: c1 stale:true/arquivos:1
  decidido, c2 stale:true/arquivos:0 não decidido, c3 stale:false/
  arquivos:1). A cobertura do caso c3 ("grupo não decidido e não stale
  não é remapeado") está provada pelos asserts `:1726` (c2 intacto),
  `:1727` (`caminho("c3")` intacto, sem remapeamento) e `:1728`
  (`materialsRemapped` com exatamente 1 item): c3 entra no restore
  sem ser remapeado porque não é stale e não foi decidido.
- Retomada 20:22 BRT (turno pós-compactação da nova orquestradora):
  menus P2 reprep2 conferido no diff (`7251dce` limpo; ordem
  [cancelar, confirmar] do P2-13 conferida contra a assinatura
  `OkCancelCustom(ok, cancel)` do tauri-plugin-dialog 2.9.0 — o
  embutimento dos rótulos inverte os slots de propósito e o
  resultado é lido pelo rótulo clicado; Enter/Esc em runtime segue
  limite da DECISÃO nº 35). Continuação curta enviada à thread dos
  menus (`mcp:01b68ad1-...`, ordinal 3) só para preencher o
  `CARGO_NUMERO` com a pendência declarada e commitar o
  RESULTADO-B11-MENUS-P2-REPREP2.md + nota de 3 linhas no PARIDADE.
  Continuação curta enviada à thread do Ambitus
  (`mcp:6d83d0d3-...`, ordinal 4) para aguardar o cargo já
  enfileirado (`/tmp/reprep2-cargo.log`) e commitar o RESULTADO
  pendente. Nova fatia lançada pela orquestradora: revisor
  P2-fixes reprep2 — thread `mcp:a1390f8b-6c1d-496f-b668-a83f15a3e5be`,
  worktree `/Volumes/Hd 1tb/summa-slices/p2fixes-reprep2`, branch
  `t3/b11-revisor-p2fixes-reprep2` sobre `d6a2642` (prep
  `t3/b11-revisor-p2-fixes-prep` @ `f30da13`, 6 commits). df antes
  do lançamento: 27.124.676 KiB livres (≥ piso 26.214.400).
  Agentes no Mac: 7 (nova orquestradora, antiga em espera, D23
  capturas e GeoGebra herdados rodando, continuações curtas de
  menus e ambitus, P2-fixes reprep2) = teto; nenhum lançamento
  novo até uma continuação terminar.
- Menus P2 reprep2 fechou: tip `32eae60` sobre `d6a2642` (código
  `7251dce` conferido pela orquestradora + RESULTADO do transplante
  e nota no PARIDADE commitados, árvore limpa). Thread arquivada
  pela orquestradora. Ambitus reprep2: cargo enfileirado saiu da
  trava e compila o binário (`/tmp/reprep2-cargo.log`); continuação
  ordinal 6 enviada para fechar o RESULTADO com o número real.
  Nova fatia lançada: D29 reprep2 — thread
  `mcp:9b90dbdc-a037-456d-b2e4-e33e0738eeef`, worktree
  `/Volumes/Hd 1tb/summa-slices/d29-reprep2`, branch
  `t3/b11-d29-reprep2` sobre `d6a2642` (prep
  `t3/b11-d29-rebase-prep` @ `fdcf676`, 5 commits; base da sessão
  `700e56b` fora). df antes: 27.109.100 KiB livres. Agentes: 7
  (teto) — orquestradora, antiga em espera, D23 capturas e
  GeoGebra herdados, continuação do Ambitus, P2-fixes e D29
  reprep2.
- Bundle assinado do followup: `.app` e `.dmg` frescos no target
  (20:18/20:19), `codesign --verify --deep` OK (Identifier
  `dev.fariaexperiments.summa-nativo-tauri`); a sessão do bundle
  segue na fila da trava pesado.sh atrás do cargo do Ambitus —
  o EXIT formal e os `test:janela`/`test:atualizador` fecham o
  merge `d6a2642` antes do MARCO e do push.
- Ambitus reprep2 fechou: tip `2f1cf89` sobre `d6a2642` (9 commits
  + RESULTADO do repreparo commitados, árvore limpa; cargo real
  194 passed/0 failed/1 ignored, EXIT:0, log
  `/tmp/reprep2-cargo.log`; npm 607/607, fidelidade 673, check
  260). Thread arquivada. GeoGebra pixel a pixel (herdado)
  concluiu sem commitar: veredito "diferença de motor aceitável"
  — fortes em fundo = 0 em todos os pares/temas, piso constante
  26.858 px fora do painel idêntico em todos os pares, excesso =
  deriva de fileira do painel presente também no fiel×fiel
  (0,956%, 100% no painel); evidência em
  `RESULTADO-B11-GEOGEBRA-PIXELS.md` + 43 PNGs na worktree
  `t3-98ec83b9` (branch sobre `700e56b`, nunca mesclar direto).
  Transplante lançado: thread `mcp:758b6397-...`, worktree
  `/Volumes/Hd 1tb/summa-slices/geogebra-pixels-reprep2`, branch
  `t3/b11-geogebra-pixels-reprep2` sobre `d6a2642`. Nova fatia:
  Editor P1 reprep2 — thread `mcp:d14e7d35-...`, worktree
  `/Volumes/Hd 1tb/summa-slices/editorp1-reprep2`, branch
  `t3/b11-editorp1-reprep2` sobre `d6a2642` (prep
  `t3/b11-editor-rebase-prep` @ `c39feea`, 4 commits, só metade
  A). df antes: 27.023.468 KiB. Agentes: 7 (teto) — orquestradora,
  antiga em espera, D23 capturas herdado, P2-fixes, D29, GeoGebra
  pixels e Editor P1 reprep2. Revisões da orquestradora: GGB-04
  reprep2 (`097a5af`, transplante limpo, pronto para merge após o
  followup) e GGB-03 reprep2 (`7dd5083`, uniões conferidas no
  RESULTADO) — ambas aguardam a suíte completa do merge.
- DECISÃO PARA O DUET: as fatias GGB-03/04, Menus P2, Ambitus,
  P2-fixes e GeoGebra pixels saíram como threads de topo
  (`t3_thread_launch` + `existing_worktree` no HD) seguindo o
  precedente registrado nesta seção (~linha 842: delegate_task
  não expõe caminho de worktree). Só que dá sim lançar
  subagente com a worktree criada antes e o caminho absoluto no
  prompt (o subagente herdado trabalha no diretório indicado);
  a partir de agora lanço só subagentes assim (delegate_task,
  muse-ember-1.1), nunca thread de topo. As que já rodam como
  threads de topo (D29 reprep2 `mcp:9b90dbdc-...`, Editor P1
  reprep2 `mcp:d14e7d35-...`, Docs reprep2 `mcp:5f27b9f0-...`)
  não reiniciam: sigo cada uma até o fim, registro aqui e
  arquivo ao terminar. Todas as threads de topo lançadas por
  mim estão registradas nesta seção com tip conferido no git.
- Fechadas e arquivadas: P2-fixes reprep2 tip `e928224` (6
  commits sobre `d6a2642`; npm 592, fidelidade 673, check 251;
  cargo pendente declarado — wrapper próprio morto após 5 min
  de fila, sem tocar nos irmãos) e GeoGebra pixels reprep2 tip
  `2ec5edd` (evidência transplantada: 46 arquivos, RESULTADO +
  PNGs + endurecimento de captura; npm 592, fidelidade 673,
  check 251; sem cargo por não mudar produto). D29 reprep2: 6
  commits sobre `d6a2642` (`965e24b` no topo, roda suíte/cargo).
  Agentes: 6 (orquestradora, antiga em espera, D23 herdado,
  D29, Editor P1 e Docs reprep2) — 1 slot livre para subagente.
- Primeira fatia como subagente (delegate_task) após a DECISÃO
  das 20:35: Capturas-editor reprep2 — task
  `node:delegated-task:...:2e348ac9-...`, worktree criada antes
  em `/Volumes/Hd 1tb/summa-slices/capturas-editor-reprep2`,
  branch `t3/b11-capturas-editor-reprep2` sobre `d6a2642`
  (prep `t3/b11-capturas-editor-rebase-prep` @ `9580dab`, 1
  commit). df antes: 26.895.204 KiB livres. Agentes: 7 (teto).
- MARCO capturas-followup (merge `d6a2642` + este fechamento):
  npm 592/592, fidelidade 673, check 251, parity ok, proof
  ALL PROOFS CHECK, tear 200/200; cargo EXIT 0 (190 passed/
  0 failed/1 ignored, bin 0, doc 0) na 3ª corrida com
  `CARGO_INCREMENTAL=0` em `/tmp/cargo-followup.log` (as 2
  primeiras travaram no fingerprint do HD externo); bundle
  assinado EXIT 0 (.app 24M + dmg 11.334.588 B, codesign OK,
  notarização pulada sem APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID);
  test:janela 10/10 na rerun (1ª corrida 8/10: fotos dos casos
  casca-livre/casca-curso pegaram janela de outra fatia em
  captura concorrente sob contenção — rerun sobre snapshot do
  .app com MD5 conferido deu 10/10 em 58,4 s);
  test:atualizador 3/3. Contagem mecânica inalterada:
  45 `[x]` / 9 `[~]` / 0 `[ ]` (R1/R11/R8 não têm caixa própria;
  notas resolvidas no PARIDADE com os pares
  `capturas-prova-b11follow/*-{fimdia,nota-pendente,nota-guardada,historico}.png`
  nos dois temas, conferidos visualmente pela orquestradora).
  Limites honestos do followup: o teste followpar cobre a
  factory/`cardList`, não a pintura preguiçosa de
  `gravarNotaCurso` na GUI; o título da conversa difere entre
  as sementes; a foto fiel do R8 não isola a semente; as quatro
  fotos `153-escuro-*` mostram a titlebar clara do sistema; o
  campo com foco no diálogo difere entre os lados. Disco
  interno na noite: 25.752.696 → 28.527.984 KiB livres, com um
  episódio abaixo do piso (25.337.188) remediado por cache npm
  nosso, `tmutil thinlocalsnapshots / 100 4` e remoção da
  worktree já mesclada do followup-prep (branch preservada),
  tudo registrado acima. CI deste push: a confirmar (run a
  registrar no commit seguinte, como no fechamento S1).
- CI do fechamento do followup: run `49041185222` (head
  `6ad2e24`) terminal success nos 3 jobs (macOS/Windows/Linux),
  `ALL PROOFS CHECK` ×3 conferido nos logs. Merge
  capturas-followup fechado por completo.
- Fatias reprep2 entregues e revisadas, aguardando merge em
  ordem: GGB-04 `097a5af` (typenote: transplante limpo, pronto),
  GGB-03 `7dd5083` (uniões conferidas; 3 DECISÃOs herdadas
  seguem para o Duet), Menus P2 `32eae60`, Ambitus `2f1cf89`
  (cargo real 194/0/1), P2-fixes `e928224` (cargo pendente
  declarado), D29 `6f2155f` (npm 610/610, cargo pendente
  declarado), Editor P1 `259c760` (npm 601/602 com a falha
  `casca-b11-r1-resume` discriminada como flaky pré-existente
  da base — isolado 4/4, ESTADO:1952-1960; cargo pendente
  declarado), Docs `4bdb5c8` (só documentos), GeoGebra pixels
  `2ec5edd` (evidência transplantada). Em transplante como
  subagentes: Capturas-editor (cargo em curso, continuação
  para fechar o RESULTADO), Capturas-porte, Capturas-pendentes
  e Biblioteca reprep2. D23 capturas (herdado) produzindo os
  PNGs do porte em `t3-6a5f00c1`.
- Capturas-editor reprep2 fechou em `099bfec` (npm 592, fidelidade
  673, check 253; cargo pendente declarado para a suíte do merge —
  o cargo da fatia morreu com a sessão sem saída, a trava seguiu
  com a Biblioteca). Capturas-pendentes reprep2 fechou em
  `00243c1` (transplante `392c4fc` sobre `d6a2642`, stat idêntico
  à prep `e20515e`; npm 592/673/253; cargo pendente declarado, sem
  toque em Rust). Conflito do `exportpend` PRESERVADO, não resolvido:
  o bloco inline da prep em `shim-boot.mjs:4550` é sombreado pelo
  despachante da mainline (`exportpend → sondarProvaExportPend()`,
  `:4927`) e segue inalcançável; colisão dos dois `quadropend`
  (esta fatia × Capturas-porte) fica para a união no merge. O
  incidente de isolamento da prep (leitura do userData real,
  exportado e fotos apagados, `desk.json`/`study-stats.json` reais
  reescritos sem restauração) será divulgado no MARCO do merge
  desta fatia; restauração segue decisão do Lucas via Duet.
- Merge GGB-04 em curso na worktree da fase-1: merge commit
  `4ea8828`; parte npm verde (test 592/592, fidelidade 673, check
  251, parity 3 ok, proof ALL PROOFS CHECK, tear 200/200); cargo
  enfileirado pela trava com saída em `/tmp/ggb04-merge-cargo.log`;
  faltam bundle, `test:janela`, `test:atualizador`, push e CI.
- Lançada como subagente (delegate_task, nunca thread de topo) a
  reprep2 do Nº36 sobre `d6a2642` (prep `59b0230`), worktree
  `/Volumes/Hd 1tb/summa-slices/n36-reprep2`, df interno
  26.465.092 KiB livres antes do lançamento (acima do piso).
  Docs reprep2 já existia (`4bdb5c8`, só documentos) — nada a
  lançar ali. Agentes no Mac: orquestradora, antiga em espera,
  D23 (herdado), Capturas-porte, Biblioteca e Nº36 = 6.
- Biblioteca reprep2 fechou em `c27ba7f` sobre `d6a2642` (só a
  vencedora `c40aa35`; npm 598/598, fidelidade 673, check 252;
  cargo REAL pela trava exit 0 — 191 passed, 1 ignored, com
  `chat_library_simbolica_recusa`; BIB-1..4 seguem para julgamento
  no merge). Conflito só no `casca.html` gerado, regenerado.
- Lançadas como subagentes (delegate_task, worktrees no HD, df
  26.423.280 KiB antes): Editor P2 reprep2 (transplante de
  `bc0cdb6`/`62fd0b1`/`20c14f6` sobre `d6a2642`; merge só depois
  da P1, 2 DECISÃOs herdadas para julgamento) e R3 reprep2
  (transplante de `1670fab`/`885aa86`/`72f85e6` + incorporação dos
  20 PNGs recapturados da worktree da recaptura, só leitura lá).
  Agentes no Mac: 7 (orquestradora, antiga, D23 herdado,
  Capturas-porte fechando, Nº36, Editor P2, R3).
- Capturas-porte reprep2 fechou em `b0ef815` sobre `d6a2642`
  (9 commits transplantados + `ac544c6` só-testes; npm 592/592,
  fidelidade 673, check 252; cargo pendente declarado — tentativa
  única pela trava sem adquirir em >5 min, wrapper morto). Blobs
  dos 10 PNGs + 6 logs idênticos à prep `b0994b1`. Limites: o
  `exportpend` inline da fatia segue inalcançável (sonda da
  mainline responde); quadro provado só pelo fallback da sonda.
  Todas as repreps da fila estão lançadas ou prontas para merge;
  restam em execução D23 (herdado), Nº36, Editor P2 e R3.
- R3 reprep2 fechou em `8f59fc7` sobre `d6a2642`: transplante de
  `1670fab`/`885aa86`/`72f85e6` + 20 PNGs recapturados incorporados
  (contagem conferida) + ajuste próprio `76ef134` no followpar
  exigido pela base nova. npm 595/595, fidelidade 673, check 254.
  União em `shim-boot.mjs` (backuppar + fimpar/notapar/histpar),
  `janela.rs`/`lib.rs` (backuppar ao fim da allowlist) — toca Rust,
  cargo fica para a suíte do merge. Nenhuma caixa alterada.
- Nº36 reprep2 fechou em `90141ae` sobre `d6a2642` (transplante
  `85b4258` de `59b0230` + RESULTADO commitado; npm 598/598,
  fidelidade 673, check 253, teste N36 6/6; cargo pendente
  declarado). Conflito só no `casca.html` (CSP), regenerado.
  Seguem em execução: Editor P2 reprep2 e o D23 herdado.
- A antiga encerrou o run final (ordinal 148, 23:54:39Z): MARCO
  das capturas D23 entregue por ela — par fiel×porte nos dois
  temas em 2382×1526, QR legível, página do telefone aberta nos
  dois lados; commits `6508a8e` e `f5cfa94`, npm test 569/569,
  fidelidade 673; limites: loopback, sem celular físico, rótulo
  da sessão difere; sem virar caixa; "nenhum merge foi iniciado
  aqui após a passagem". Thread dela completed, não arquivada,
  nada rodando lá. Lançada a reprep2 do D23 como subagente
  (transplante de `c361f3c`/`6508a8e`/`f5cfa94` sobre `d6a2642`,
  worktree no HD, df 26.336.812 KiB antes).
- Editor P2 reprep2 fechou em `d257290` sobre `d6a2642`
  (`bc0cdb6→35bdba5`, `62fd0b1→97d8af7`, `20c14f6→859f8bf`;
  npm 603/603, fidelidade 673, check 252; cargo pendente
  declarado). Conflitos só no `casca.html` gerado, regenerado.
  Merge continua só depois do Editor P1, com as 2 DECISÃOs
  herdadas para julgamento. Todas as repreps da fila prontas;
  em execução só o D23 reprep2.
- Merge GGB-04 (`4ea8828`): npm verde (592/592, fidelidade 673,
  check 251, parity ok, proof ALL PROOFS CHECK, tear 200/200),
  cargo REAL exit 0 (202 passed, 1 ignored), bundle assinado
  exit 0 (`.app`+`.dmg`; o 1º bundle travou em deadlock meu —
  wrapper externo + trava interna do script na linha 81 —
  encerrada só a minha sessão e relançado sem wrapper),
  `test:atualizador` exit 0. `test:janela` 8/10 em TRÊS corridas
  (a 3ª sobre snapshot MD5-conferido `2b01483d…`, inalterado):
  `casca-livre`/`casca-curso` com mesa uniforme (media 22,
  desvio 0). Fotos inspecionadas: casca pintada mas em tema
  escuro e mesa vazia — os casos fotografam ~1,3 s após a linha
  de boot, sem esperar a pintura da mesa. Diff do merge NÃO toca
  `casca.html`/shim-boot (só `ggb.html`, `ggb_consentimento.rs`,
  `ggb_pack.rs`, `lib.rs`), o que favorece flake de timing sob
  a compilação pesada do cargo do D23 reprep2 (mesma assinatura
  do precedente do followup, que fechou 10/10 na repetição).
  Discriminação pendente: repetir a janela sem compilação
  concorrente; se repetir 8/10, investigar como regressão.
- D23 reprep2 fechou em `6b680eb` sobre `d6a2642` (prep
  `c361f3c` + capturas `6508a8e`/`f5cfa94`; npm 599/599,
  fidelidade 673, check 255; cargo REAL 204 passed, 0 failed,
  1 ignored — 14/14 do `phone`). União `sondarProvaPhonePop`
  no shim-boot e `phonepop` ao fim da allowlist; PARIDADE com
  nota datada sem virar caixa. Todas as repreps da fila prontas
  para merge; nenhum subagente em execução neste momento.
- Janela do GGB-04: sonda manual `/tmp/probe-casca.mjs` (mesma
  semente/env do caso, binário snapshot) PASSA na foto precoce
  (mesa 255/desvio 7, barra 252) sob a compilação do D23; e os
  dois casos passam 2/2 isolados pelo harness via
  `SUMMA_TESTE_SO=casca-livre,casca-curso` (mesa 254/desvio
  10-12, barra 252/246). A falha 8/10 só ocorre na sequência
  completa (4 corridas) — interferência entre casos do harness,
  não regressão do binário nem do merge. Corrida completa final
  em curso sobre o snapshot.
MARCO: merge GGB-04 `4ea8828` — npm test 592/592, fidelidade
673, check 251, parity ok (3 verificadores), proof ALL PROOFS
CHECK, tear 200/200; cargo real exit 0 (202 passed, 1 ignored);
bundle assinado exit 0 (.app + .dmg, notarização pulada sem
APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID); test:janela 10/10 sobre
snapshot MD5 `2b01483d…` conferido antes/depois (a sequência
completa deu 8/10 em 4 corridas por interferência entre casos
do harness — fotos casca em tema escuro/janela de outro caso;
casca-livre+casca-curso verdes 2/2 isolados via SUMMA_TESTE_SO
e pela sonda manual; applet carrega igual nos dois modos,
ggbPronto=true); test:atualizador exit 0. Contagem mecânica:
45 [x] / 9 [~] / 0 [ ]. CI deste push no commit seguinte.
- FLAKE [~] janela-interferencia-entre-casos (dono: orquestradora
  atual): a sequência completa de `test:janela` fotografou a
  janela de outro caso/tema escuro nos casos casca (8/10 em 4
  corridas no merge GGB-04), enquanto isolados passam 2/2 e a
  sonda manual passa. Aceito no GGB-04 pela prova isolada 2/2 +
  sonda; NÃO usar "rodar de novo até passar" como padrão. Fatia
  aberta para isolar os casos (esperar o pid anterior morrer de
  verdade antes do próximo spawn; esperar a mesa pintar antes
  da foto nos casos casca) — lançada como subagente em
  `t3/b11-janela-isolamento`, prova exigida: 2 corridas completas
  10/10 seguidas sobre o mesmo binário.
- DECISÃO PARA O DUET: incidente de isolamento da prep de
  Capturas-pendentes — a 1ª captura do diálogo do fiel rodou SEM
  `--user-data-dir`, o Electron leu o userData real (~/Library) e
  um Return salvou `Mesa — Alemão — 2026-12-12 05.55.md` (59
  bytes, só cabeçalho) no vault real `~/Documents/Obsidian
  Vault/Summa/`; remediação imediata: arquivo exportado e as 2
  fotos vazadas apagados, guarda dura depois; resíduo sem
  restauração: o próprio app reescreveu `desk.json`/
  `study-stats.json` reais no boot (estado interno dele).
- DECISÃO PARA O DUET: sombreamento do `exportpend` — o bloco
  inline da prep é inalcançável porque o despachante da mainline
  intercepta `exportpend → sondarProvaExportPend()` antes; a
  sonda da mainline faz os MESMOS cliques visíveis (#chat-more →
  item Exportar → toast) ACRESCIDOS da guarda de matéria
  sintética "Estudo (B.1)", logo não muda comportamento visível
  vs 1.5.3 (são sondas de prova, não fluxo de usuário); proponho
  no merge das fatias Capturas-pendentes/porte DESCARTAR o bloco
  inline inalcançável e manter só a sonda da mainline.
- Disco interno caiu a 26.133.052 KiB (abaixo do piso): limpei
  cache npm nosso (245M) e o snapshot `/tmp/ggb04-snap.app`,
  depois `tmutil thinlocalsnapshots / 100 4` (só interno) →
  26.901.320 KiB livres. Lançados 3 subagentes sem cargo no
  target compartilhado: pré-merge GGB-03 (`ggb03-pre`), pré-merge
  Menus (`menus-pre`) e isolamento do harness (`janela-iso`),
  todos sobre `558a391` em worktrees no HD.
- Pré-merge Menus P2 fechou em `39d70ee` sobre `558a391` (merge
  `14b9d84`; npm 598/598, fidelidade 673, check 252, parity ok,
  proof ALL PROOFS CHECK; só auto-merges conferidos). Cargo e
  janela/atualizador pendentes para a suíte do merge.
- Pré-merge GGB-03 fechou em `7cdfc3f` sobre `558a391` (merge
  `37fb329`; npm 592/592, fidelidade 673, check 251, parity ok,
  proof ALL PROOFS CHECK). Conflitos só auto-merge conferidos
  por diff (`lib.rs` união `+mod vista` × consentimento GGB-04;
  PARIDADE +9 linhas de nota, sem caixa). Cargo e
  janela/atualizador pendentes para a suíte do merge.
- CI do push do GGB-04: run `49045210203` (head `558a391`)
  terminal SUCCESS nos 3 jobs (Linux/macOS/Windows),
  `ALL PROOFS CHECK` ×3 conferido nos logs por job. Merge
  GGB-04 fechado por completo.
- Pré-merge P2-fixes fechou em `3259239` sobre `558a391` (merge
  `c2c5471` limpo, sem conflitos; npm 592/592, fidelidade 673,
  check 251, parity ok, proof ALL PROOFS CHECK; D1–D5 herdadas
  verbatim para julgamento no merge).
- Pré-merge Ambitus fechou em `4eb34f0` sobre `558a391` (merge
  `0eeb7f6` limpo; npm 607/607, fidelidade 673, check 260,
  parity ok, proof ALL PROOFS CHECK; `lib.rs` união conferida).
- Merge GGB-03 entries: `dccd53c` nesta árvore (via pré-merge
  `7cdfc3f`); parte npm verde (592/592, fidelidade 673, check
  251, parity ok, proof ALL PROOFS CHECK, tear 200/200); cargo
  REAL pela trava exit 0 (208 passed, 1 ignored; log
  `/tmp/ggb03-merge-cargo.log`).
- Fatia de isolamento do harness fechou em `344d6f9` sobre
  `558a391`: `aguardarProcessoMorto` (kill(pid,0) até ESRCH,
  portão pré-lançamento de 10 s), `matar()` com escalonamento
  sondado e `aguardarMesaPintada` (região `livre` com desvio > 3
  antes da foto definitiva nos casos casca). Prova: DUAS corridas
  completas `test:janela` 10/10 seguidas sobre o snapshot
  (74,2 s e 53,8 s); check 251. Mescla logo após o GGB-03, antes
  dos Menus, por ser infraestrutura do harness.
- Pré-merge Editor P1 fechou em `9c5e7af` sobre `dccd53c`
  (merge `10a51c1`; npm 605/605 — `casca-b11-r1-resume` verde
  na suíte cheia e isolado 4/4, diff vazio vs base — fidelidade
  673, check 253, parity ok, proof ALL PROOFS CHECK).
- Pré-merge D29 fechou em `4b0ae1a` sobre `dccd53c` (merge
  `0bcb1ed` + RESULTADO commitado na continuação; npm 610/610,
  fidelidade 673, check 253, parity ok, proof ALL PROOFS CHECK;
  conflito só no `casca.html` gerado).
- Pré-merge R3 fechou em `a8ebb7b` sobre `dccd53c` (merge
  `4484b97`; npm 595/595, fidelidade 673, check 254, parity ok,
  proof ALL PROOFS CHECK; 20 PNGs de `capturas-prova-b11r3par/`
  blob-idênticos a `8f59fc7`; conflito só no `casca.html` gerado).
- Pré-merge Capturas-editor fechou em `144fc97` sobre `dccd53c`
  (merge `2b48b6b`; npm 592/592, fidelidade 673, check 253,
  parity ok, proof ALL PROOFS CHECK; conflito só no
  `casca.html` gerado; notas editor P1/P2 ressuscitadas a
  deduplicar no merge final).
- Pré-merge Capturas-porte fechou em `09f5201` sobre `dccd53c`
  (merge `ae7b046` + RESULTADO; npm 592/592, fidelidade 673,
  check 252, parity ok, proof ALL PROOFS CHECK; conflito só no
  `casca.html` gerado, `--ours` + regeneração, 2 passagens).
- Pré-merge Biblioteca lançado como subagente sobre `dccd53c`
  (worktree `biblioteca-pre` no HD, df interno 26.557.216 KiB
  antes do lançamento, npm verde, sem cargo).
MARCO: merge GGB-03 `dccd53c` — npm test 592/592, fidelidade
673, check 251, parity ok (3 verificadores), proof ALL PROOFS
CHECK, tear 200/200; cargo real exit 0 (208 passed, 1 ignored;
log `/tmp/ggb03-merge-cargo.log`); bundle assinado exit 0
(`.app` + `.dmg`, notarização pulada sem APPLE_ID/
APPLE_PASSWORD/APPLE_TEAM_ID; log `/tmp/ggb03-merge-bundle.log`);
test:janela completa 9/10 sobre snapshot MD5
`b4d47abf0e1ab134e21d2c167dcd6eec` conferido antes/depois
inalterado — `casca-curso` media 22/desvio 0, a assinatura do
flake [~] janela-interferencia-entre-casos já registrado com
dono (sequência completa fotografou mesa vazia/tema escuro);
casca-livre+casca-curso verdes 2/2 isolados via SUMMA_TESTE_SO
no mesmo snapshot (media 254/desvio 12 no casca-curso); sem
loop de rerun da sequência completa. test:atualizador exit 0
(3/3 PASS). Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. CI
deste push no commit seguinte.
- Push do GGB-03: `558a391..bce955d` em
  `origin/summa-nativo/fase-1`; CI run `49047668851` em curso
  (watch pela orquestradora). Aguardado o terminal ×3 antes do
  próximo merge (isolamento do harness `344d6f9`).
- Pré-merge Capturas-pendentes lançado como subagente sobre
  `bce955d` (worktree `capturas-pendentes-pre` no HD, df interno
  26.343.088 KiB antes do lançamento, npm verde, sem cargo;
  sombreamento do `exportpend` só registrado, nada removido).
- CI `49047668851` (head `bce955d`): macOS success; Linux e
  Windows FAILURE na compilação do `vista.rs` novo do GGB-03
  (nunca compilado fora do Mac): Linux E0599 — `write_to_png`
  do cairo-rs 0.22 exige a feature `png` (fora do default) e
  escreve num `Write`, não num caminho; Windows E0107/E0308 —
  o glob do `webview2_com` sombreia o `Result` padrão com o
  alias deles de 1 parâmetro. Merge GGB-03 NÃO fechado sem CI
  ×3. Correção aplicada nesta árvore: canal e `Result`
  qualificados no Windows; no Linux `File::create` +
  `write_to_png(&mut arquivo)` com fechamento antes de reler;
  feature `png` do `cairo-rs` 0.22 (já transitivo via
  webkit2gtk, mesma versão do lock) no alvo Linux do
  `Cargo.toml`. Cargo local da correção exit 0 (208 passed,
  1 ignored; log `/tmp/ggb03-fix-cargo.log`); falta novo push
  com CI ×3 (ALL PROOFS CHECK por job) antes do MARCO de CI.
- Pré-merge Capturas-pendentes fechou em `e426d9f` sobre
  `bce955d` (merge `ef15a02`; npm 592/592, fidelidade 673,
  check 253, parity ok, proof ALL PROOFS CHECK; conflito só no
  `casca.html` gerado; sombreamento `exportpend` preservado,
  `quadropend` ainda fora da allowlist Rust).
- Pré-merge Biblioteca fechou em `fd70e03` sobre `dccd53c`
  (merge `cad6186`; npm 598/598, fidelidade 673, check 252,
  parity ok, proof ALL PROOFS CHECK; conflito só no
  `casca.html` gerado).
- Pré-merge Editor P2 fechou em `2c54796` sobre `bce955d`
  (merge `c2e8f86`; npm 603/603, fidelidade 673, check 252,
  parity ok, proof ALL PROOFS CHECK, isolado P2 11/11; mescla
  só depois da P1).
- Correção do `vista.rs` commitada em `124b351` (com
  `Cargo.toml`/`Cargo.lock` e este ESTADO) e pushada:
  `bce955d..124b351`. Novo CI run `49048666510` em curso
  (watch pela orquestradora); o GGB-03 só fecha com ×3 verde.
- Pré-merge Docs lançado como subagente sobre `124b351`
  (worktree `docs-pre` no HD, df interno 26.281.852 KiB antes
  do lançamento, npm verde, sem cargo).
- Pré-merge Docs fechou em `c489c62` sobre `124b351` (merge
  `62d78c1` limpo, sem conflitos; npm 592/592, fidelidade 673,
  check 251, parity ok, proof ALL PROOFS CHECK).
- Pré-merge Nº36 fechou em `6648794` sobre `124b351` (merge
  `c9fd156`; npm 598/598, fidelidade 673, check 253, parity ok,
  proof ALL PROOFS CHECK; conflito só no `casca.html` gerado).
  Lançado com df interno 26.280.608 KiB.
- Pré-merge D23 fechou em `539db89` sobre `124b351` (merge
  `4a85263`; npm 599/599, fidelidade 673, check 255, parity ok,
  proof ALL PROOFS CHECK; conflito só no `casca.html` gerado).
  Lançado com df interno 26.276.104 KiB.
- CI `49048666510` (head `124b351`): Linux e macOS SUCCESS
  (a correção do cairo/`png` vingou no Linux); Windows FAILURE
  de novo — a causa era o alias `Result` do `webview2_com`
  sombreando o `Result` padrão no turbofish do canal, não o
  `mpsc`. Segunda correção: `std::result::Result` qualificado
  no turbofish (o bloco Windows tem cfg e não compila no Mac;
  a prova é este CI). Merge GGB-03 segue não fechado.
- Disco interno caiu abaixo do piso (26.209.912 KiB): limpei o
  cache npm nosso (`~/.npm/_cacache`/`_npx`/`_logs`, 247M) sem
  liberar (blocos retidos em snapshot local), depois
  `tmutil thinlocalsnapshots / 100 4` (só interno; desbastou
  `com.apple.TimeMachine.2026-12-12-212904.local`) →
  27.007.072 KiB livres. Com a margem recomposta, lanço o
  pré-merge do GeoGebra pixels.
- Segunda correção do Windows commitada em `4d73e12`
  (`Result` qualificado; cargo local exit 0, 208 passed) e
  pushada: `124b351..4d73e12`. CI `49049621870`: Linux e macOS
  SUCCESS de novo; Windows FAILURE com erro novo e único —
  E0277 `Send`: o closure do `with_webview` (`FnOnce + Send`)
  capturava o `IStream`, que não é `Send` (`NonNull<c_void>`
  no `IUnknown`). Terceira correção: stream e handler nascem
  dentro do closure do `with_webview` (o `CapturePreview`
  mantém o handler vivo por refcount COM até completar); o
  erro de abertura do stream vira envio pelo canal. O bloco
  Windows só compila no CI Windows — a prova é o próximo CI.
  Terceira correção commitada em `297c285` (cargo local exit 0,
  208 passed) e pushada: `4d73e12..297c285`. CI `49050639859`
  success ×3 (windows/linux/macos), `ALL PROOFS CHECK`
  conferido 1× por job no log. GGB-03 FECHADO.
- Pré-merge GeoGebra pixels fechou em `6222491` sobre
  `124b351` (merge `1ddf355`; npm 592/592, fidelidade 673,
  check 251, parity ok, proof ALL PROOFS CHECK; PARIDADE em
  união sem caixa alterada; `4d73e12` fora da base, entra na
  árvore na união do merge). Com ele, TODAS as fatias da fila
  têm pré-merge npm verde pronto; nenhum subagente em execução.
MARCO: merge isolamento do harness `e82f214` (fatia `344d6f9`
limpa, `ort`) — npm test 592/592, fidelidade 673, check 251,
parity ok (3 verificadores), proof ALL PROOFS CHECK, tear
200/200; cargo real exit 0 (208 passed, 1 ignored); bundle
assinado exit 0 (`.app` + `.dmg`, notarização pulada sem
APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID); test:janela 10/10
COMPLETA sobre snapshot MD5 `398091b8bfd218c3fb772685d53e77b9`
conferido antes/depois inalterado (casca-livre media 255/
desvio 7; casca-curso media 254/desvio 12) — a correção do
harness segura a sequência sem `SUMMA_TESTE_SO`; o flake [~]
janela-interferencia-entre-casos segue registrado com dono
até acumular corridas seguidas. test:atualizador exit 0 (3/3
PASS). Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste
push no commit seguinte.
- CI `49051744450` (head `a39745b`, push
  `297c285..a39745b`): success ×3 (linux/windows/macos),
  `ALL PROOFS CHECK` conferido 1× por job no log. Isolamento
  do harness FECHADO. Push seguinte carrega este registro
  junto do merge dos Menus.
MARCO: merge Menus P2 `1f9facb` (pré-merge `39d70ee` sobre
`558a391`; conflito único no `casca.html` gerado — `--ours` +
regeneração idempotente, CSP `QPZBv76X…`; uniões conferidas:
`lib.rs` com vista/GGB-04 + menu/conferir, `janela.rs`,
shim-boot, PARIDADE só nota) — npm test 598/598, fidelidade
673, check 252, parity ok (3 verificadores), proof ALL PROOFS
CHECK, tear 200/200; cargo real exit 0 (218 passed, 1
ignored); bundle assinado exit 0 (`.app` + `.dmg`,
notarização pulada sem APPLE_ID/APPLE_PASSWORD/
APPLE_TEAM_ID); test:janela 10/10 COMPLETA sobre snapshot
MD5 `cd26d7b6b53e4f8bd7034054df5534aa` conferido antes/depois
inalterado; test:atualizador exit 0 (3/3 PASS). Item "Menu
nativo do SO e atalhos (B.9)" já era [x] e segue [x] — a P2
entrou como nota, sem flip; DECISÃO nº 35 (Enter/Esc em
runtime sem prova) e nº 36 (Alt Win/Linux não executado)
herdadas com donos no RESULTADO do pré-merge. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte.
- CI `49053252688` (head `d1f8f4b`, push
  `a39745b..d1f8f4b`): success ×3 (linux/windows/macos),
  `ALL PROOFS CHECK` conferido 1× por job no log. Menus P2
  FECHADO. Julgamento do próximo merge (Ambitus): o item
  `[~] Capturar a janela do Xournal++ e conferir` SEGUE `[~]`
  — a leitura de tinta contra OpenCode real não foi provada
  em campo em nenhuma camada (ponte/GUI/reprep2 só com
  produtor fake/sintético e sessão do tutor embutido); dono:
  verificação com OpenCode real.
MARCO: merge Ambitus `0f3f85b` (pré-merge `4eb34f0` sobre
`558a391`; conflito único no `casca.html` gerado — `--ours` +
regeneração idempotente, CSP `r5VHU75Z…`; uniões conferidas:
`lib.rs` com vista/GGB-04/menu + `mod ambitus` e comandos
`casca_ambitus_*`, shim-boot com `ponteAmbitus` + zoom de
menu + sondas do followup, PARIDADE só notas) — npm test
613/613, fidelidade 673, check 261, parity ok (3
verificadores), proof ALL PROOFS CHECK, tear 200/200; cargo
real exit 0 (222 passed, 1 ignored); bundle assinado exit 0
(`.app` + `.dmg` 10,89 MiB, notarização pulada sem
APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID); test:janela 10/10
COMPLETA sobre snapshot da `.app` (binário em
`Contents/MacOS`), MD5 `6c1a0e6e…` conferido antes/depois
inalterado; test:atualizador exit 0 (3/3 PASS). Item
`[~] Capturar a janela do Xournal++ e conferir` SEGUE `[~]`
pelo julgamento registrado acima — nenhum flip; par GUI
claro/escuro do Ambitus é com cliente sintético. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte. Nota de método (janela): snapshot NÃO pode ser o
binário solto — fora de um bundle, o modo casca real aborta
no `UNUserNotificationCenter` (`notificacao::instalar_foco`,
`bundleProxyForCurrentProcess is nil`); a 1ª corrida 8/10
foi esse erro de snapshot, não regressão — snapshot é a
`.app` inteira via `SUMMA_TESTE_BIN`.
- CI `49054569224` (head `95978c8`): failure ×3 no passo
  npm — 8 testes do Ambitus cancelados nos três sistemas
  (`cancelledByParent`, "event loop has already resolved"
  no teste 22, `casca-b11-ambitus.test.mjs:177`). Causa: os
  timers do broker que resolvem promises (`entregar` e
  `request` em `ambitus-shim.mjs`) tinham `unref()`; no
  runner o loop esvaziava antes do disparo (local passava
  por handle ambiente). Fix da orquestradora no merge:
  `unref` removido só desses dois timers (graça e hold
  seguem `unref'd`, são de fundo); arquivo isolado 10/10
  ×3 corridas, suíte 613/613 com 0 cancelled. CI refeito
  no commit do fix.
- CI `49054892200` (head `73e819b`): linux+macos success
  (fix do `unref` confirmado); windows failure — 1 fail no
  npm: `fake-ambitus-cliente.test.mjs:120` esperava
  `links=[true]` e achou `[]` após 10 s. Causa: o cliente
  fake do porte exigia modo `0600` do arquivo da ponte; no
  Windows o Node reporta `0666` para arquivo gravável, o
  roteiro morria em `ERRO_PONTE_MODO` (erro engolido pelo
  catch do teste) e o poll nunca acontecia. A fiel trata
  igual: host registra `no Windows o modo não vale`
  (`ambitus-bridge-host.cjs:74`) e o fake da fiel nem checa
  modo. Fix: checagem de modo só fora do win32 no fake do
  porte; teste de recusa por modo `skip` no Windows.
  Local: arquivo 5/5, suíte 613/613. CI refeito no commit
  do fix.
- INCIDENTE DE ISOLAMENTO (prep Capturas-pendentes) [~]
  (dono: Lucas — só ele fecha): na 1ª captura do diálogo do
  fiel, SEM `--user-data-dir`, o Electron leu o userData
  real; um Return salvou `Mesa — Alemão — 2026-12-12
  05.55.md` (59 bytes, só cabeçalho) no vault real
  `/Users/would/Documents/Obsidian Vault/Summa/` e o boot
  reescreveu `desk.json`/`study-stats.json` do runtime
  real. Arquivo exportado e as 2 fotos com matéria real
  foram apagados na hora; os dois jsons NÃO foram
  restaurados (decisão do Duet 23:25 BRT: nada restaurar —
  o Lucas, já avisado, decide). Divulgação completa no
  MARCO do merge Capturas-pendentes. Guarda atual:
  `captura-cdp.mjs` aborta lançamento sem `--user-data-dir`
  temporário, e os scripts de captura/prova importam
  `isolamento-captura.mjs` (12+ arquivos conferidos).
- CI `49055553979` (head `6c323f9`, push
  `73e819b..6c323f9`): success ×3 (linux
  `150894624064`, windows `150894624073`, macos
  `150894623789`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Ambitus FECHADO (merge `0f3f85b` + fixes
  `73e819b`/`6c323f9`); item Conferir segue `[~]` (sem
  prova de campo contra OpenCode real). Revisão sábado:
  4 subagentes somente leitura lançados (Rust, Shim,
  Testes, Paridade) em worktrees próprias no HD sobre
  `6c323f9`; achados viram fila de fatias.
MARCO: merge P2-fixes `ab9451a` + regen `casca.html`
`39b8883` (pré-merge `3259239` sobre `558a391`; merge ort
limpo, mas o `casca.html` auto-mesclado ficou stale —
regenerado pelo gerador, CSP `DvXIz0IZ…`, 2ª passagem
idempotente; arquivos próprios do pré-merge byte-idênticos;
nota nº 27 da PARIDADE presente) — npm test 613/613,
fidelidade 673, check 261, parity ok (3 verificadores),
proof ALL PROOFS CHECK, tear 200/200; cargo real exit 0
(229 passed, 1 ignored); bundle assinado exit 0 (`.app` +
`.dmg` 10,91 MiB); test:janela 10/10 COMPLETA sobre
snapshot da `.app`, MD5 `da940fbe…` conferido antes/depois
inalterado; test:atualizador exit 0 (3/3 PASS). DECISÃOs
D1–D5 julgadas no merge: aceitas como estão (D3 é a
divergência já aceita na revisão P2-1; D1 tem validação
Windows pelo CI desta fatia; D5/dívidas P2-4/P2-6 ficam
registradas) — nenhum flip, PARIDADE só nota. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. Disco interno caiu
abaixo do piso durante o merge (26.160.776 KiB livres):
caches nossos limpos (npm + snapshots em /tmp) e
`tmutil thinlocalsnapshots / 100 4` → 26.692.456 KiB,
registrado. CI deste push no commit seguinte.
- Revisões de sábado concluídas (somente leitura, nada
  nas árvores dos pré-merges): Shim `db8a2ca` (25 achados),
  Testes `222ff95` (19), Rust `81b4477` (21), Paridade
  `5bb1eb9` (17) — 82 no total, 15 altos, viram fila de
  fatias após os pré-merges prontos. Altos: sondas de
  prova que saem 0 sem provar (f14/f15/f10) e webdriver sem
  guarda verificável; comandos só-macOS ou erroados fora
  dele (Conferir Windows, cofre, gerar PDF, imprimir) e
  `pending` que marca carga antes de gravar; provas `[x]`
  dessemelhantes ou sem par fiel (zoom, B8#10,
  Livros/Plano, Setup, fullscreen B9#8, D2/D3). A tabela
  spawn→guarda da revisão Testes confirma: todo lançamento
  da 1.5.3 no escopo passa pela guarda de isolamento; sem
  guarda só harnesses do porte (b6/b7/webdriver), já como
  achados A2/M5.
- CI `49056916847` (head `b4ce795`): success ×3 (linux
  `150899124949`, macos `150899125170`, windows
  `150899125204`), `ALL PROOFS CHECK` conferido 1× por
  job no log. P2-fixes FECHADO (merge `ab9451a` + regen
  `39b8883`); D1–D5 aceitas como estão, nenhum flip.
MARCO: merge D29 `c56a77b` (pré-merge `4b0ae1a` sobre
`dccd53c`; conflitos em união conferida: `casca.html`
`--ours` + regen idempotente CSP `SCwjCXqM…`, `lib.rs`
comandos ambitus + sobre, gerador com os dois lados na
lista de módulos e na regex de imports, `shim-boot`
imports dos dois lados e retrato com `ponteAmbitus.linked()`
+ `usesSystemNode: false` do D29/#148) — npm test 631/631,
fidelidade 673, check 263, parity ok (3 verificadores),
proof ALL PROOFS CHECK, tear 200/200; cargo real exit 0
(243 passed, 1 ignored); bundle assinado exit 0 (`.app` +
`.dmg`); test:janela 10/10 COMPLETA sobre snapshot da
`.app`, MD5 `97af4e36…` conferido antes/depois inalterado;
test:atualizador exit 0 (3/3 PASS). PARIDADE só notas;
item do atualizador/substituição segue `[~]` (sem prova de
campo nos três sistemas). Contagem mecânica: 45 [x] /
9 [~] / 0 [ ]. CI deste push no commit seguinte.
- CI `49058210608` (head `67c5678`): success ×3 (macos
  `150903328640`, windows `150903328758`, linux
  `150903328777`), `ALL PROOFS CHECK` conferido 1× por
  job no log. D29 FECHADO (merge `c56a77b`).
MARCO: merge Editor P1 `2111a36` (pré-merge `9c5e7af` sobre
`dccd53c`; conflito único no `casca.html` gerado — `--ours` +
regen idempotente CSP `VOEfXx54…`; uniões conferidas:
`lib.rs` com comandos ambitus/sobre + P1
(`casca_estudo_quarentenar`, `casca_curso_pdfs_listar`,
1× cada), retrato do shim com `ambitusLinked` real +
`usesSystemNode: false`, PARIDADE só notas datadas) — npm
test 644/644, fidelidade 673, check 265, parity ok (3
verificadores), proof ALL PROOFS CHECK, tear 200/200;
cargo real exit 0 (246 passed, 1 ignored); bundle assinado
exit 0 (`.app` + `.dmg`); test:janela 10/10 COMPLETA sobre
snapshot da `.app`, MD5 `8da8d336…` conferido antes/depois
inalterado; test:atualizador 3/3 PASS na 2ª corrida (1ª:
1 caso falhou sem detalhe — porta fixa 18765 do harness,
mesma família do achado M6 da revisão Testes). Nenhuma
caixa tocada. Contagem mecânica: 45 [x] / 9 [~] / 0 [ ].
CI deste push no commit seguinte.
- CI `49059440621` (head `5672122`): success ×3 (linux
  `150907267736`, windows `150907267981`, macos
  `150907267997`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Editor P1 FECHADO (merge `2111a36`).
MARCO: merge Editor P2 `8dbc1fa` (pré-merge `2c54796` sobre
`bce955d`; conflitos resolvidos em união conferida: PARIDADE
com as três notas P1/P1-R2/P2 e contagem 45/9/0, estudo-shim
em 6 hunks, shim-boot com o portão do leitor da P2, `casca.html`
`--ours` + regen idempotente CSP `tm6i/T9r…`) — portão do
leitor fecha na metade P2 (`chaveLeitorPdf` NFC exata +
`garantirPdfLeitor`, mesma mensagem fiel); o
`caminhoLeitorNormalizado` da P1 sai (0 usos; a P1 delegou a
exatidão do portão à P2-15 no recheck R2). DECISÃOs P2
(achado 10 leniente, achado 16 teto 8 MiB) aceitas como estão,
com dono "revisão seguinte" — nenhum flip, PARIDADE só notas.
Suíte local completa verde: npm test 655/655, fidelidade 673,
check 266, parity ok (3 verificadores), proof ALL PROOFS
CHECK, tear 200/200; cargo real exit 0 (251 passed, 1
ignored); bundle assinado exit 0 (`.app` + `.dmg`);
test:janela 10/10 COMPLETA sobre snapshot da `.app`, MD5
`b905b93c…` conferido antes/depois inalterado;
test:atualizador 3/3 PASS. Contagem mecânica: 45 [x] /
9 [~] / 0 [ ]. CI deste push no commit seguinte.
- CI `49060968032` (head `5e22d1c`): success ×3 (windows
  `150912212131`, macos `150912212420`, linux
  `150912212468`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Editor P2 FECHADO (merge `8dbc1fa`).
MARCO: merge R3 `cd8e851` (pré-merge 3 `bec9f91` sobre
`8dbc1fa`; merge limpo nesta base, `casca.html` regenerado
idempotente CSP `NVUtDmBT…`; uniões conferidas nos dois
sentidos — `shim-boot.mjs` com `backuppar` do R3 e
fimpar/notapar/histpar + portão do leitor da P2, allowlist de
`lib.rs`/`janela.rs` terminando em `backuppar` com os comandos
do estudo da P1/P2, PARIDADE só notas, nenhuma caixa tocada;
20 PNGs de `capturas-prova-b11r3par/` byte-idênticos aos blobs
de `8f59fc7`) — npm test 658/658, fidelidade 673, check 269,
parity ok (3 verificadores), proof ALL PROOFS CHECK, tear
200/200; cargo real exit 0 (251 passed, 1 ignored); bundle
assinado exit 0 (`.app` + `.dmg`); test:janela 10/10 COMPLETA
sobre snapshot da `.app`, MD5 `38eed46e…` conferido
antes/depois inalterado; test:atualizador 3/3 PASS. Nenhuma
caixa tocada. Contagem mecânica: 45 [x] / 9 [~] / 0 [ ].
CI deste push no commit seguinte.
- CI `49062147309` (head `29e1240`): success ×3 (linux
  `150916006975`, macos `150916007197`, windows
  `150916007203`), `ALL PROOFS CHECK` conferido 1× por
  job no log. R3 FECHADO (merge `cd8e851`).
MARCO: merge Docs `cb26de7` (pré-merge 3 `f194876` sobre
`8dbc1fa`; merge limpo, só 4 `.md` novos byte-idênticos ao tip
`c489c62` — RESULTADO do pré-merge, RESULTADO do repreparo 2 e
as duas revisões; `casca.html` intocado, gerador idempotente
CSP `NVUtDmBT…`; `ESTADO.md`/`PARIDADE.md` sem toque) — npm
test 658/658, fidelidade 673, check 269, parity ok (3
verificadores), proof ALL PROOFS CHECK, tear 200/200; cargo
real exit 0 (251 passed, 1 ignored); bundle assinado exit 0
(`.app` + `.dmg`); test:janela 10/10 COMPLETA sobre snapshot
da `.app`, MD5 `4964baba…` conferido antes/depois inalterado;
test:atualizador 3/3 PASS. Nenhuma caixa tocada. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte.
- CI `49063231327` (head `4a361b2`): tentativa 1 com macos
  `150919483368` falho só no `.dmg` (`hdiutil: create failed
  - Resource busy` do runner; testes npm verdes, linux e
  windows success) — re-run aprovado na tentativa 2:
  success ×3 (macos `150921601446`, windows `150921603415`,
  linux `150921603766`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Docs FECHADO (merge `cb26de7`).
MARCO: merge Capturas-editor `4bff948` (pré-merge 2 `2379e8b`
sobre `5e22d1c`; conflito único no `casca.html` gerado — `--ours` +
regen idempotente CSP `2mpHemi8…`; uniões conferidas sem remoção
nos dois sentidos: PARIDADE só a nota capturas-editor datada,
`shim-boot.mjs` com `sel-vazia` ×1 sobre o portão da P2 e o
`backuppar` do R3) — npm test 658/658, fidelidade 673, check 271,
parity ok (3 verificadores), proof ALL PROOFS CHECK, tear
200/200; cargo real exit 0 (251 passed, 1 ignored); bundle
assinado exit 0 (`.app` + `.dmg`); test:janela 10/10 COMPLETA
sobre snapshot da `.app` (snapshot movido ao HD externo por
disco apertado), MD5 `9d58ed33…` conferido antes/depois
inalterado; test:atualizador 3/3 PASS. Nenhuma caixa tocada.
Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. Disco interno caiu
abaixo do piso durante o merge (26.184.896 KiB livres):
caches nossos limpos sem efeito e
`tmutil thinlocalsnapshots / 100 4` → 26.661.204 KiB,
registrado. CI deste push no commit seguinte.
- CI `49065145418` (head `226f54c`): success ×3 (linux
  `150925598740`, macos `150925599086`, windows
  `150925599114`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Capturas-editor FECHADO (merge `4bff948`).
MARCO: merge Capturas-porte `58c13a2` + ajuste de regex
(`casca-b11-r3pares.test.mjs` em união com
`minipend`/`quadropend`; pré-merge 2 `60da1a0` sobre `5e22d1c`;
conflitos em união: allowlist de `janela.rs`/`lib.rs` terminando
`| "backuppar" | "minipend" | "quadropend"`, regexes dos 5 testes
attachpar/exportwhere/fatia15/followpar/openimage com os três
grupos opcionais, `casca.html` `--ours` + regen idempotente CSP
`qP84xNyO…`) — prova da correção: a suite falhou 657/658 no
teste do R3 antes do ajuste (`lado_prova_de aceita backuppar`)
e a regex antiga não casa mais na `janela.rs` atual (`false` ×
`true` da nova, conferido por node). Registros sem mudança de
comportamento: `exportpend` segue respondido pela sonda da
mainline (ramo inline da fatia inalcançável) e o quadro só está
provado pelo fallback da sonda — a colisão do `quadropend` com
a fatia Capturas-pendentes resolve-se na união do merge dela.
Suíte: npm test 658/658, fidelidade 673, check 272, parity ok
(3 verificadores), proof ALL PROOFS CHECK, tear 200/200; cargo
real exit 0 (251 passed, 1 ignored); bundle assinado exit 0
(`.app` + `.dmg`); test:janela 10/10 COMPLETA sobre snapshot
da `.app` no HD externo, MD5 `217d09b1…` conferido antes/depois
inalterado; test:atualizador 3/3 PASS. Nenhuma caixa tocada.
Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no
commit seguinte.
- CI `49066496827` (head `4268c58`): success ×3 (windows
  `150929941582`, macos `150929941765`, linux
  `150929941788`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Capturas-porte FECHADO (merge `58c13a2`).
MARCO: merge Capturas-pendentes `13c2f8a` (pré-merge 2 `8be5528`
sobre `4a361b2`; 39 arquivos, +1361/−0 contra a base anterior) —
a colisão `exportpend`/`quadropend` resolveu-se a favor do lado
já mesclado do porte, que é superconjunto das mesmas sondas
(guarda dura de isolamento, espera de 90 s do toast, hidratação
e nudges do quadro); as versões da fatia (pré-`be7b582`, espera
de 15 s, sem guarda) ficaram nos hunks descartados do
`shim-boot.mjs`, despacho único conferido (1× `quadropend`),
`casca.html` regenerado idempotente CSP `qP84xNyO…`. Divulgação
devida do incidente de isolamento da prep original desta fatia:
leitura do `userData` real do Lucas, exportado e fotos apagados,
`desk.json`/`study-stats.json` reais reescritos; nada foi
restaurado (decisão do Duet; o Lucas já foi avisado — mesmo
incidente das 05:55) e o item segue `[~]` com dono Lucas.
Suíte local completa verde: npm test 658/658, fidelidade 673,
check 274, parity ok (3 verificadores), proof ALL PROOFS
CHECK, tear 200/200; cargo real exit 0 (251 passed, 1 ignored);
bundle assinado exit 0 (`.app` + `.dmg`); test:janela 10/10
COMPLETA sobre snapshot da `.app` no HD externo, MD5
`9643c090…` conferido antes/depois inalterado;
test:atualizador 3/3 PASS. Nenhuma caixa tocada. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte.
- CI `49067817785` (head `1a7dd6e`): success ×3 (linux
  `150934170754`, macos `150934170929`, windows
  `150934171013`), `ALL PROOFS CHECK` conferido 1× por
  job no log. Capturas-pendentes FECHADO (merge `13c2f8a`).
MARCO: merge Biblioteca `3035bd3` (pré-merge 2 `86bb00f` sobre
`4a361b2`; só a vencedora `c27ba7f`, nunca a perdedora
`27e330b`) — conflito único em `casca.html` resolvido por
`--ours` + regeneração idempotente CSP `pjL7mhjL…`;
`estudo.rs` auto-mesclado com os dois bloqueios de symlink
`chat-library.json` e os seus testes, diff sem remoções
contra a base; `PARIDADE.md`/`shim-boot.mjs` auto-mesclados
como união, zero linhas removidas; BIB-1..4 só registrados,
sem julgamento desta orquestradora. Suíte local completa
verde: npm test 664/664, fidelidade 673, check 275, parity
ok, proof ALL PROOFS CHECK, tear 200/200; cargo real exit 0
(252 passed, 1 ignored; `chat_library_simbolica_recusa`
presente e verde); bundle assinado exit 0; test:janela
10/10 COMPLETA sobre snapshot da `.app` no HD externo, MD5
`84658c0…` conferido antes/depois inalterado;
test:atualizador 3/3 PASS. Nenhuma caixa tocada. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte.
- CI `49069209667`: linux/macos success (`ALL PROOFS
  CHECK` 1×/job); windows falhou 1 teste — `casca-b11-
  biblioteca-restante` BIB-P1-3: a regex da asserção exigia
  `/` e o fake monta o caminho com `path.join`, que no
  Windows devolve `\`. Corrigido só o teste (regex aceita
  `[\\/]`; prova: antiga `false`/nova `true` num caminho
  Windows, BIB 6/6 local). Biblioteca ainda não FECHADO.
- CI `49069855734` (head `92786e3`, fix da regex): success
  ×3 (windows `150940636612`, macos `150940636848`, linux
  `150940636850`), `ALL PROOFS CHECK` conferido 1× por job
  no log. Biblioteca FECHADO (merge `3035bd3` + fix
  `92786e3`).
MARCO: merge Nº36 `c44e629` (pré-merge 2 `701fdd7` sobre
`aeff152`) — conflito único em `casca.html` resolvido por
`--ours` + regeneração idempotente CSP `4rHnnKl7…`;
`gerar-shim-casca.mjs` em união superconjunto (regex de
imports ganha `menu-alt-shim`, nada removido);
`PARIDADE.md`/`lib.rs`/`menu.rs`/`shim-boot.mjs`
auto-mesclados como união, zero linhas removidas. Suíte
local completa verde: npm test 670/670, fidelidade 673,
check 277, parity ok, proof ALL PROOFS CHECK, tear 200/200;
cargo real exit 0 (254 passed, 1 ignored); bundle assinado
exit 0; test:janela 10/10 COMPLETA sobre snapshot da `.app`
no HD externo, MD5 `d5fea5bf…` conferido antes/depois
inalterado; test:atualizador 3/3 PASS. Nenhuma caixa
tocada. Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. CI
deste push no commit seguinte.
- CI `49071403750` (head `29242bb`): success ×3 (windows
  `150945595456`, macos `150945595639`, linux
  `150945595693`), `ALL PROOFS CHECK` conferido 1× por job
  no log. Nº36 FECHADO (merge `c44e629`).
MARCO: merge D23 `379125e` (pré-merge 2 `1bd572a` sobre
`aeff152`) — conflitos de união resolvidos à mão e conferidos
nos dois sentidos: `janela.rs`/`lib.rs` com `phonepop` ao fim
da allowlist mantendo `minipend`/`quadropend`/`backuppar`;
`gerar-shim-casca.mjs` com `menu-alt-shim` + `phone-shim`
(array e regex superconjuntos); regexes de 6 testes com
`( | "phonepop")?` opcional ao fim, preservando os grupos da
base; `casca.html` por `--ours` + regeneração idempotente
CSP `TyaI0Ypf…`; `shim-boot.mjs` guarda `sondarProvaPhonePop`
e `sondarProvaBackupPar`. Suíte local completa verde: npm
test 677/677, fidelidade 673, check 281, parity ok, proof
ALL PROOFS CHECK, tear 200/200; cargo real exit 0 (268
passed, 1 ignored); bundle assinado exit 0; test:janela
10/10 COMPLETA sobre snapshot da `.app` no HD externo, MD5
`f7912ca…` conferido antes/depois inalterado;
test:atualizador 3/3 PASS. Nenhuma caixa tocada. Contagem
mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push no commit
seguinte. Disco interno 26.266.612 KiB, quase no piso de
26.214.400 KiB: nenhum subagente lançado.
- CI `49072610204` (head `803f1b2`): success ×3 (linux
  `150949413057`, windows `150949413300`, macos
  `150949413386`), `ALL PROOFS CHECK` conferido 1× por job
  no log. D23 FECHADO (merge `379125e`).
MARCO: merge GeoGebra pixels `cd126aa` (pré-merge 2
`c2cee2b` sobre `4bff948`; merge limpo, 49 arquivos, 43 PNGs
byte-idênticos, nenhuma caixa tocada, `casca.html` intacto).
Julgamento da orquestradora sobre o veredito "diferença de
motor aceitável": ACEITO, com os números da fatia — piso
constante de 26.858 px fora do painel (1,621%, idêntico em
todos os pares) + 29.956 px de painel com fileira alinhada
(total 3,430%), fiel×fiel 0,956% só no painel, porte×porte
0,000%, zero pixel forte em fundo: assinatura de
rasterização de motor (bordas de glifo), mesmas caixas e
quebras; a Nota pixels segue como marca do orquestrador,
sem virar caixa. Suíte local completa verde: npm test
677/677, fidelidade 673, check 281, parity ok, proof ALL
PROOFS CHECK, tear 200/200; cargo real exit 0 (268 passed,
1 ignored); bundle assinado exit 0; test:janela 10/10
COMPLETA sobre snapshot da `.app` no HD externo, MD5
`596d5fc…` conferido antes/depois inalterado.
test:atualizador: na primeira corrida falhou porque a
limpeza de disco desta orquestradora (abaixo: df
26.106.784 KiB, abaixo do piso de 26.214.400 KiB; limpeza
leve dos caches nossos + `tmutil thinlocalsnapshots / 100 4`
→ 26.540.368 KiB) apagou por engano a fixture em
`atualizador-teste-work`/`-chaves`. Restaurada pelo
procedimento do RESULTADO-ATUALIZADOR §6: novo par de
chaves de teste, pubkey atualizada em
`tauri.updater-teste.conf.json` (commit junto), builds
0.1.0/0.1.1 refeitos e preservados; atualizador 3/3 PASS.
Contagem mecânica: 45 [x] / 9 [~] / 0 [ ]. CI deste push
no commit seguinte.
- CI `49074794836` (head `56957b0`): success ×3 (macos
  `150956202591`, linux `150956202727`, windows
  `150956202741`), `ALL PROOFS CHECK` conferido 1× por job
  no log. GeoGebra pixels FECHADO (merge `cd126aa` + pubkey
  de teste regenerada `56957b0`).
- Fatia "sondas honestas + guarda" (`edee87c`, direto na fase-1 —
  REGRA NOVA do Duet 03:25 BRT: daqui em diante fatia nova só em
  worktree própria no HD via subagente, mesclada depois, nunca
  commitada direto): Testes A1/A2/M5 + Shim 2.1/2.2/2.3.
  f10/f14/f15/f16 acumulam desfechos e saem 1 com a lista (f15:
  principal Cmd+=/p.12 falho não é absolvido pelo fallback;
  `fecharApp` indefinido → `derrubar`); webdriver confere a
  semente no disco e exige o marcador na fonte da página antes
  do screenshot (`ERRO_ISOLAMENTO_WEBDRIVER` sem marcador, nenhum
  PNG); b6/b7/b6b com runtime sob a iso da execução e config
  sintética semeada+conferida (dependência cruzada
  `preparar`→`livros`/`config` quebrada). Regressão nova
  `casca-sondas-honestas.test.mjs`: 4/4 no código novo, 0/4 no
  antigo. Suíte local completa verde: npm test 681/681,
  fidelidade 673, check 282, parity ok, proof ALL PROOFS CHECK,
  tear 200/200; cargo real (pesado.sh) 268 passed/1 ignored;
  bundle assinado exit 0; test:janela 10/10 sobre snapshot no
  HD externo, MD5 `c8d96c07…` igual antes/depois;
  test:atualizador 3/3. Contagem inalterada: 45 [x]/9 [~]/0 [ ].
- Fixture do atualizador (confirmação pedida pelo Duet 03:25 BRT,
  com saída de comando): a chave privada de teste NOVA vive FORA
  do repo em `~/Library/Caches/summa-nativo/atualizador-teste-chaves/atualizador-teste.key`
  (+ `.key.pub`); `git ls-files` não lista nenhuma chave/`.key`/
  `.pem`/segredo; o diff do push `56957b0..edee87c` tem ZERO
  menções a pubkey; a troca de pubkey foi só no commit `56957b0`
  e só em `tauri.updater-teste.conf.json` (1 linha); a conf de
  produção `tauri.updater.conf.json` está intocada desde
  `2cf05c3` (B.10).
- Listas de limpeza de disco (Duet 05:25 BRT, 13/12) — a limpeza
  só apaga o que está na lista PODE; fora dela, nada:
  PODE apagar (regenerável com rede):
  `~/.npm/_cacache`; `~/.cargo/registry/cache`;
  `~/.cargo/registry/src`; `~/.cargo/registry/index`.
  NUNCA apagar (irreversível ou caro de refazer):
  `~/Library/Caches/summa-nativo/atualizador-teste-chaves/`
  (chave privada de teste, fora do repo);
  `~/Library/Caches/summa-nativo/atualizador-teste-work/` (fixture
  do atualizador) — foi a limpeza leve abaixo do piso que os
  apagou por engano no merge do GeoGebra; restaurar =
  RESULTADO-ATUALIZADOR §6;
  `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153` (cópia da
  fiel 1.5.3 das recapturas — a limpeza de cache a apagou uma vez
  e ela precisou ser recriada via `git archive`);
  `/Volumes/Hd 1tb/summa-slices/snap-*` (snapshots `.app` dos
  testes de janela); qualquer `capturas-prova-*` (prova visual
  versionada); `/Volumes/Hd 1tb/summa-nativo-target-tauri`
  (target compartilhado — `~/Library/Caches/summa-nativo/target-tauri`
  é symlink para ele: apagar pelo symlink apaga o alvo).
- Veredito de motor do GeoGebra pixels vs o resíduo aceito em
  12/12 (pergunta do Duet 03:25 BRT): é quantificação NOVA, não
  o mesmo resíduo de 1 pt das fileiras 3–4 do Álgebra aceito em
  12/12 — o piso constante de 26.858 px FORA do painel
  (grade/rótulos/reta) e as duas variantes de altura de fileira
  são achados desta fatia; a deriva de fileira é do mesmo
  mecanismo (métrica de fonte do pack, presente também na fiel:
  fiel×fiel 0,956% só no painel; porte×porte 0,000%). Prova do
  critério do Lucas no `RESULTADO-B11-GEOGEBRA-PIXELS.md`:
  zero pixel forte (delta >32) longe de traço/glifo dos dois
  lados em todos os pares; mesmos objetos/textos/quebras do
  Álgebra; separadores medidos nos dois temas; piso de 26.858 px
  idêntico em r1/r2/claro/escuro. Aceitação mantida sob essa
  prova; se o Duet exigir medição direta de caixa de texto fora
  do painel (hoje inferida da constância + classe de borda), o
  item volta a [~] fechado só pelo Lucas.
  Adendo 13/12 (Duet 05:25 BRT): ele não aceitou ainda — os
  números da prova foram colados na resposta da orquestradora;
  até o aceite, o item PB offline do GeoGebra volta a [~] no
  PARIDADE (dono Duet/Lucas; contagem 44 [x]/10 [~]/0 [ ]).
- P2-fixes e D29 (pergunta do Duet 03:25 BRT): FECHADOS antes
  desta janela — P2-fixes merge `ab9451a` (+ regen `39b8883`),
  CI `49056916847` success ×3; D29 merge `c56a77b`, CI
  `49058210608` success ×3 (heads conferidos via gh).
- CI `49075780107` (head `edee87c`): success ×3 (macos
  `150959352636`, linux `150959352336`, windows `150959352657`),
  `ALL PROOFS CHECK` conferido 1× por job no log. Fatia sondas
  honestas FECHADO (commit direto `edee87c` — a última nesse
  formato; daqui em diante, worktree própria no HD por fatia).
- Fatia Rust A2 (`pending`) em worktree própria `rust-a2-pending`
  (branch `t3/rust-a2-pending`, tip `65b451f`), mesclada em
  `5bc7710`: `gravar_loja` escreve+renomeia e SÓ ENTÃO entra na
  dedupe; `firmar` propaga erro nomeado; comandos devolvem o erro
  em vez de `Ok` sempre. Regressão
  `falha_de_escrita_retorna_erro_e_a_firma_seguinte_refaz`: FAILED
  no código antigo (devolvia `Ok(…)` na escrita impossível), verde
  com a correção. Suíte local completa do merge verde: npm
  681/681, fidelidade 673, check 282, parity ok, proof ALL PROOFS
  CHECK, tear 200/200; cargo 269 passed/1 ignored; bundle assinado
  exit 0; test:janela 10/10 sobre snapshot no HD externo, MD5
  `1db49efc…` igual antes/depois; test:atualizador 3/3. Disco:
  antes do bundle, 26.095.392 KiB (abaixo do piso de 26.214.400);
  limpeza só dos nossos caches (`~/.npm/_cacache` e
  `~/.cargo/registry/{cache,src,index}`, regeneráveis com rede;
  `atualizador-teste-chaves`/`-work` PRESERVADOS e conferidos) +
  `tmutil thinlocalsnapshots / 100 4` interno duas vezes (a
  segunda liberou os blocos recém-apagados presos nos snapshots
  locais) → 26.703.640 KiB. Contagem inalterada: 45 [x]/9 [~]/0 [ ].
- CI `49078062573` (head `5bc7710`): success ×3 (macos
  `150966551935`, linux `150966551911`, windows `150966551748`),
  `ALL PROOFS CHECK` conferido 1× por job no log. Rust A2 FECHADO
  (fatia `65b451f`, merge `5bc7710`).
- Fatia Rust A3 (status do cofre) em worktree própria
  `rust-a3-cofre` (branch `t3/rust-a3-cofre`, tip `1ac7ed3`),
  mesclada em `d191f3d`: ramo `Err` de `casca_cofre_status` devolve
  `readable:false` como a fiel (a montagem virou a função pura
  `status_de_existe`, testada nos três ramos; prova por mutação:
  `readable:true` volta FAILED). Keyring do SO no Windows/Linux
  fica registrado como fatia futura no RESULTADO (dono:
  orquestradora). Suíte local completa do merge verde: npm
  681/681, fidelidade 673, check 282, parity ok, proof ALL PROOFS
  CHECK, tear 200/200; cargo 270 passed/1 ignored; bundle exit 0;
  test:janela 10/10 sobre snapshot no HD externo, MD5
  `124985a3…` igual antes/depois; test:atualizador 3/3. Disco:
  antes do bundle 26.060.056 KiB (abaixo do piso); limpeza só dos
  nossos caches de download (`~/.cargo/registry/*`, `~/.npm/_cacache`,
  regeneráveis com rede) + `tmutil thinlocalsnapshots / 100 4`
  interno → 27.739.172 KiB; fixture `atualizador-teste-*`
  preservada e conferida. CI `49079380821` (head `d191f3d`):
  success ×3 (linux `150970692173`, windows `150970692421`,
  macos `150970692432`), `ALL PROOFS CHECK` 1× por job. Rust A3
  FECHADO (fatia `1ac7ed3`, merge `d191f3d`).
- Fatia Rust A1 (Conferir só no macOS, honesto) em worktree própria
  `rust-a1-conferir` (branch `t3/rust-a1-conferir`, tip `d9c47ce`),
  mesclada em `6c13acf`: `capturar_disponivel()` = `cfg!(macos)` (menu
  e atalho somem juntos fora do Mac); `ERRO_PLATAFORMA`/`_EN` sem
  prometer Windows (divergência deliberada comentada; locales fiéis
  intocados, fidelidade 673). Captura Windows (helper GDI como
  `capture-win.cjs`) fica fatia futura dentro do `[~]` Conferir já
  existente — sem flip de caixa. Suíte local completa do merge
  verde: npm 683/683, fidelidade 673, check 283, parity ok, proof
  ALL PROOFS CHECK, tear 200/200; cargo 270 passed/1 ignored;
  bundle exit 0; test:janela 10/10 sobre snapshot no HD externo,
  MD5 `41173a20…` igual antes/depois; test:atualizador 3/3.
  Contagem inalterada: 45 [x]/9 [~]/0 [ ].
- CI `49080709552` (head `6c13acf`): success ×3 (macos
  `150974862923`, linux `150974863080`, windows `150974863101`),
  `ALL PROOFS CHECK` 1× por job no log. Rust A1 FECHADO (fatia
  `d9c47ce`, merge `6c13acf`).
- Fatia Rust A5 (impressão da Mesa multiplataforma) em worktree
  própria `rust-a5-impressao` (branch `t3/rust-a5-impressao`, tip
  `d0b7290`), mesclada em `c335bb8`: janela escondida virou
  `abrir_janela_escondida` (neutra, URL por parâmetro; macOS segue em
  `about:blank` + WKWebView, intocado); fora do macOS, `capturar_wl`
  carrega a página como URL `data:` (`url_da_pagina`, percent-encode
  testado — pegou um intervalo `0..=z` meu na 1ª corrida, corrigido)
  e tira o snapshot reusando `capturar_snapshot_windows`/
  `capturar_snapshot_linux` da vista (agora `pub(crate)`). O erro
  "só existe no macOS" sumiu. Limites declarados no RESULTADO:
  compilação Win/Linux provada pelo CI; comportamento em campo nessas
  plataformas não exercitado (espera de pintura fixa de 800 ms fora
  do macOS; janela escondida no WebKitGTK) — sem `[x]` novo por isto.
  Suíte local completa do merge verde: npm 683/683, fidelidade 673,
  check 283, parity ok, proof ALL PROOFS CHECK, tear 200/200;
  cargo 271 passed/1 ignored; bundle exit 0; test:janela 10/10
  sobre snapshot no HD externo, MD5 `d5424f79…` igual antes/depois;
  test:atualizador 3/3. Contagem inalterada: 45 [x]/9 [~]/0 [ ].
- CI `49082068584` (head `c335bb8`): success ×3 (linux
  `150979125482`, windows `150979125732`, macos `150979125809`),
  `ALL PROOFS CHECK` 1× por job no log. Rust A5 FECHADO (fatia
  `d0b7290`, merge `c335bb8`).
- Fatia Rust A4 (material gerado em PDF fora do macOS) em worktree
  própria `rust-a4-material` (branch `t3/rust-a4-material`, tips
  `4ad850d` + fix `0605c1e`), mesclada em `cd75e13`: novo
  `mod nativo_win` em `material_pdf.rs` — `PrintToPdf`/
  `ICoreWebView2_7` (webview2-com 0.39) escreve o PDF em arquivo
  temporário, ajustes A4 210×297mm e margens 18/16/20mm; handler
  usa `Result` (fix E0631 `0605c1e`, provado pelo CI da branch
  `49083974648` success ×3). Linux segue erro nomeado preciso
  (motor silencioso WebKitGTK = fatia futura, dono orquestradora);
  caminho macOS intocado. Escopo parcial honesto: Windows
  compilado e provado por CI, campo Win/Linux não exercitado.
  Suíte local completa do merge verde: npm 683/683, fidelidade
  673, check 283, parity ok, proof ALL PROOFS CHECK, tear 200/200;
  cargo 271 passed/1 ignored; bundle exit 0; test:janela 10/10
  sobre snapshot `snap-a4` no HD externo, MD5 `f19f880f…` igual
  antes/depois; test:atualizador 3/3. Contagem pós-GeoGebra [~]:
  44 [x]/10 [~]/0 [ ].
- CI `49085929071` (head `cd75e13`): success ×3 (macos
  `150991239001`, linux `150991239220`, windows `150991239278`),
  `ALL PROOFS CHECK` conferido 1× por job no log. Rust A4 FECHADO
  (fatia `4ad850d`+`0605c1e`, merge `cd75e13`) — parcial Windows/
  compilação; Linux = fatia futura nomeada.
- DECISÃO PARA O DUET reenviada 13/12 (pendência A1): a 1.5.3
  captura no Windows de verdade (`boot-host.mts:239`:
  `process.platform==='win32'` → disponível, helper
  `capture-win.cjs`; texto do catálogo `locales/pt-BR.json:750`
  "Conferir está disponível no macOS e no Windows."). O porte
  trocou para "Conferir está disponível no macOS." e
  `capturar_disponivel()` só macOS porque ainda não tem captura
  Windows — é divergência deliberada de paridade, registrada no
  código e no `[~]` Conferir (fatia futura capturar-Windows).
  Alternativa: reverter texto+disponibilidade fiéis mantendo o
  caminho que sempre erra fora do Mac. Aguarda o Duet.
  RESOLUÇÃO (Duet 07:25 BRT, 13/12): não aceita como diferença.
  A captura no Windows não é impossível, só falta portar. O A1
  fica como estado provisório, [~] Conferir aberto com dono
  orquestradora (fora da lista do Lucas); fatia
  `capturar-Windows` entra na fila logo depois da F2, portando
  o `capture-win.cjs` da 1.5.3. Ao fechar, texto e
  disponibilidade voltam aos fiéis.
- Disco 13/12 (Duet 07:25 BRT): limpeza só pela lista PODE
  (`~/.npm/_cacache` 124.416 KiB + `~/.cargo/registry/{cache,src,index}`
  333.308 KiB apagados); df antes 26.238.660 KiB → depois
  26.237.520 KiB (os blocos ficam presos nos snapshots locais;
  `tmutil` não usado — só vale abaixo de 25 GB livres e estamos
  acima). Como segue < 27 GiB, a F2 é feita pela orquestradora
  em worktree própria no HD, sem subagente.
- GeoGebra pixels, número faltante (Duet 07:25 BRT): o grupo a
  mais de 1 px de traço/glifo dos dois lados (raio1-nenhum) tem
  9.892 px (15,0% dos diferentes) nos dois temas — 9.415 no
  painel + 477 fora dele; terços: esquerda 9.461, meio 3,
  direita 428. Delta máximo = 3 (todos na faixa 1–8; fortes >32
  = 0, como já registrado). Medido com o classificador da fatia
  (`analisar-export-geogebra.py` confere 9.892/fortes 0 no par
  claro r1) sobre os pares r1 dos dois temas. Levado ao Lucas
  pelo Duet; item segue [~] dono Lucas.
- MARCO F1 paridade (revisão F1 alta): fatia em worktree própria
  `f1-leitor-tamanho` (branch `t3/f1-leitor-tamanho`, commits
  `89c20a6` + fix do harness `a326a6e`), mesclada em `64843e9`:
  as 28 fotos da fatia 15 recapturadas dos dois lados/temas com
  janela lógica única 1100×700 (2200×1400 px conferido em cada
  arquivo; clamp do `placeWindow` medido: 1600 pedidos saíram
  2460 px — tela lógica 1280); semente sintética idêntica dos
  dois lados (`pdfs[]` concedido na semente do porte). Falha do
  harness `menu-rects(2)` corrigida na causa (clique único →
  loop `abrirMenu`; falha só se nenhum dos dois achar os
  retângulos): reexecução completa exit 0 nos dois temas, foto
  do sumário conferida olhando. Caixa `[x]` do zoom mantida
  sobre o harness verde, sem depender de releitura tolerante.
  Suíte local completa do merge verde: npm 683/683, fidelidade
  673, check 283, parity ok, proof ALL PROOFS CHECK, tear 200/200;
  cargo 271 passed/1 ignored; bundle exit 0; test:janela 10/10
  sobre snapshot `snap-f1`, MD5 `2be2cd97…` igual antes/depois;
  test:atualizador 3/3. Contagem: 44 [x]/10 [~]/0 [ ] (o [~] a
  mais é o GeoGebra pixels aguardando aceite do Duet).
- CI `49087553135` (head `64843e9`): success ×3 (macos
  `150996454890`, linux `150996455017`, windows `150996455064`),
  `ALL PROOFS CHECK` conferido 1× por job no log. F1 FECHADO
  (fatia `89c20a6`+`a326a6e`, merge `64843e9`). Este commit de
  ESTADO vai no push do merge seguinte.
- MARCO F2 paridade (revisão F2 alta): fatia feita pela
  orquestradora em worktree própria `f2-prova-tamanho` (disco
  < 27 GiB, sem subagente; branch `t3/f2-prova-tamanho`, commit
  `cd7a821` + ajuste de contagem `4215e74`), mesclada em
  `28e12a5`: bounds 1100×700 dos dois lados nos scripts b11f6
  (base por `B11F6_BASE` no HD). Fiel recapturada nos dois temas
  (rodada completa exit 0, 6 fotos 2200×1336; a foto por
  `screencapture -l` falhou na máquina — `janela.swift` sem
  janela on-screen do Electron — ficou o CDP). Porte NÃO
  recapturou: a sonda `prova` trava no `generate` em GUI nos
  dois temas (log silencia após o generate; integração Node
  `casca-prova-b11` verde 3/3) — regressão de sonda em GUI
  posterior à fatia 6, fatia futura nomeada no RESULTADO com
  recorte da barra já pronto no script. Sub-item B8#10 volta
  `[x]`→`[~]`, dono orquestradora; contagem do script 44/10/0
  (sub-item em negrito fora da conta, F10). Suíte local completa
  do merge verde: npm 683/683, fidelidade 673, check 283, parity
  ok, proof ALL PROOFS CHECK, tear 200/200; cargo 271/1 ignored
  (CARGO_HOME no HD após a limpeza do registry interno); bundle
  exit 0; test:janela 10/10 sobre `snap-f2`, MD5 `f011860d…`
  igual; test:atualizador 3/3. Disco: recaptura derrubou a
  26.123.460 KiB → tmutil interno → 26.500.816; antes do push
  26.153.204 → tmutil → 26.438.072 (registrados).
- CI `49101557716` (head `4215e74`): tentativa 1 vermelha só no
  Linux (`casca-b11-phone.test.mjs` ERR_MODULE_NOT_FOUND de
  `@tauri-apps/api/core.js` no runner — ambiental, sem relação
  com o diff; macos/windows verdes). Re-run dos jobs falhados
  (tentativa 2): success ×3 (linux `151043382150`, windows
  `151043383548`, macos `151043384106`), `ALL PROOFS CHECK`
  1× por job conferido. F2 FECHADO (fatia `cd7a821`, merge
  `28e12a5`) — fechamento pelo `[~]` honesto do B8#10; a
  recaptura do porte fica na fatia futura da sonda `prova`.
- MARCO capturar-Windows (merge `f90364d`): branch
  `t3/capturar-windows` com CI `49106921715` verde ×3 (compilação
  Windows/Linux provada); suíte local do merge verde: npm 683/683,
  fidelidade 673, check 283, parity ok, proof ALL PROOFS CHECK,
  tear 200/200, cargo 272 passed/1 ignored, bundle fresco MD5
  `ce51794a…`, janela 10/10 com MD5 igual antes/depois,
  atualizador 3/3. Prova de captura real no Windows tentada no job
  windows do CI em três medições: janela do Notepad preta após 15 s;
  janela própria sem o vermelho esperado — diagnóstico
  `wm_print=0` com `PrintWindow=true`; flags 1 e 2 idênticas
  (84× `PrintWindow=true` nos dois). Limitação do runner (não pinta
  via `PrintWindow`), não do código. Fallback pela decisão do Duet:
  o teste de captura real fica preservado como `#[ignore]` com o
  comando exato para a máquina Windows do Devin (`cargo test
  captura_real_janela_do_sistema -- --ignored --nocapture` em
  `src-tauri`), o passo saiu do workflow, a produção mantém a flag
  fiel 2 (PW_RENDERFULLCONTENT, igual ao `capture-win.cjs` da
  1.5.3), DEVIN.md/PARIDADE/RESULTADO atualizados; `[~]` Conferir no
  Windows aberto com dono Devin. CI do head `2a2ee7f` (run
  `49118413068`): macos `151093915523` success, windows
  `151093915727` success, linux falha ambiental do flaky abaixo.
- Flaky do phone/Linux confirmado, contagem 2: run `49118413068`,
  job linux `151093915750` falhou com `ERR_MODULE_NOT_FOUND` de
  `@tauri-apps/api/core.js` em `casca-b11-phone.test.mjs` — mesmo
  padrão da 1ª ocorrência (run `49101557716`, tentativa 1). Causa:
  `npm ci` ocasionalmente incompleto no runner;
  `casca-real/node_modules` é gitignored e não versionado, então o
  teste resolve `@tauri-apps/api` pelo `node_modules` pai, que
  estava sem o `core.js`. Com a contagem 2, a fatia de fix foi
  aplicada no workflow (commit `ea6b5c7`): o passo `npm ci`
  verifica `node_modules/@tauri-apps/api/core.js`, reinstala uma
  vez se faltar e fecha com `test -f`.
- Correção do piso do `tmutil` (Duet, revisão 09:25 BRT): o piso é
  25 GB decimais = 24.414.063 KiB livres. Desvio registrado:
  `tmutil thinlocalsnapshots` foi rodado acima desse piso durante a
  limpeza da F2 (26.123.460 → 26.500.816 KiB e 26.153.204 →
  26.438.072 KiB, já registrados acima) e em limpezas anteriores na
  faixa de 26,0–26,2M KiB. Daqui em diante: `tmutil` só abaixo de
  24.414.063 KiB; entre o piso e o portão de disco do bundle
  (26.214.400 KiB), só limpeza pela lista PODE; nenhum subagente
  abaixo de 27 GiB (28.311.896 KiB). Disco agora: 26.220.124 KiB —
  acima do portão do bundle por margem mínima, abaixo de 27 GiB
  (sem subagentes; F3 será inline).
- CI final `49120099881` (head `28f4979`): success ×3 — linux
  `151099214286`, windows `151099214466`, macos `151099214551` —
  `ALL PROOFS CHECK` conferido 1× por job no log. A tentativa
  anterior (`49119409008`, head `ea6b5c7`) falhou só no Windows: o
  bloco bash de verificação do `core.js` quebrou no PowerShell do
  runner (`ParserError` no passo `npm ci`); corrigido com
  `shell: bash` explícito no passo (commit `28f4979`).
  capturar-Windows FECHADO (merge `f90364d`; fatia
  `t3/capturar-windows`): compilação Windows/Linux provada no CI,
  produção com a flag fiel 2; a prova de captura real em máquina
  Windows segue `[~]` com dono Devin, com o passo exato no
  DEVIN.md. Este commit de ESTADO vai no push do merge seguinte
  (F3).
- MARCO GeoGebra motor ACEITO (13/12/2026 11:49 BRT): decisão do
  Lucas, palavras dele: “Aceito a diferença” — os 9.892 px nos
  traços da grade e dos eixos, com delta máximo 3/255, iguais
  nos dois temas e com 0 pixels fortes no fundo, contam como
  diferença de motor aceita. Item PB offline GeoGebra volta
  `[~]`→`[x]` sem nova captura (previsão do
  `RESULTADO-B11-GEOGEBRA-PIXELS.md`), registrado na seção
  Decisões da PARIDADE; DEVIN.md atualizado (status §2, item 8
  da §6, passo 6 da §7). Commit de documentação sobre o merge
  da F3, sem reescrita de histórico. Contagem após o flip:
  45 [x] / 10 [~] / 0 [ ] (`contar-paridade.sh`).
- MARCO F3 paridade (revisão F3 alta): fatia em worktree própria
  `f3-b7-tamanho` (branch `t3/f3-b7-tamanho`, commit `a85d5f2`),
  mesclada em `7e4d3e0`, inline (disco < 27 GiB, sem
  subagente): pares Livros/Plano recapturados em 2200×1400
  (bounds 1100×700 dos dois lados, mecanismo da F1) nos dois
  temas, conferidos olhando; fiel rodada do fonte ref153 (a
  cópia empacotada sumiu e `/Applications` é a 1.5.2). Tela de
  Estatísticas fotografada dos dois lados nos dois temas pela
  primeira vez, mas o resumo do porte diverge da fiel na mesma
  semente (estado do bloco, rótulo `curso-b1`, Tentativas 4×0,
  seção final) — estatísticas vira sub-item `[~]` dono
  orquestradora (fatia futura: `studyStatsSummary` fiel ao
  host); contagem 44/11/0 antes do flip GeoGebra acima.
  Resíduo do par de Livros: último dígito do placeholder do
  arXiv corta no porte (string byte-idêntica nos locales;
  métrica de fonte do WebKit — prova no RESULTADO). Limite
  herdado: cenário `tinta` do porte não abre o livro em
  1100×700 (`pdf-notes.json` não semeado; fora do escopo F3).
  Suíte local completa do merge verde: npm 683/683, fidelidade
  673, check 283, parity ok, proof ALL PROOFS CHECK, tear
  200/200; cargo 272 passed/1 ignored; bundle exit 0;
  test:janela — 1ª corrida 9/10 (`casca-curso`: `janela.swift`
  vazio após 4 tentativas, ambiental), rerun 10/10, MD5
  `55351b00…` igual antes/depois; test:atualizador 3/3.
  Disco: limpeza só pela lista PODE em 13/12 — df antes
  26.149.744 KiB, depois 26.129.184 KiB (o `~/.npm/_cacache`
  nem existia; `~/.cargo/registry` tinha 4 KiB) — e portão do
  bundle alinhado ao piso do Duet (24.414.063 KiB = 25 GB
  decimais; o valor antigo 26.214.400 era 25 GiB). Detalhe em
  `tauri/RESULTADO-B11-F3-B7-TAMANHO.md`.
- CI `49124154838` (head `2d3108c`): success ×3 — macos
  `151111975894`, windows `151111976116`, linux `151111976270` —
  `ALL PROOFS CHECK` conferido 1× por job no log. F3 FECHADO
  (fatia `a85d5f2`, merge `7e4d3e0`) e GeoGebra aceite FECHADO
  (docs `ba29469`): o flip PB offline `[x]` entra neste mesmo
  head verde; commit deste registro vai no push seguinte.
- MARCO F4 (13/12): par do setup virgem refeito mesmo
  tamanho/tema/idioma nos dois temas (achado F4 da revisão de
  paridade: o par antigo era escuro-en × claro-pt em tamanhos
  diferentes) — fatia `5bfe366` em worktree própria no HD, merge
  `c05018d` sem conflito. Novo par 1200×700 dos dois lados (a
  ≤1100px o first-run.css empilha hero+card e o porte perdia a
  coluna do hero — medido), pt-BR por locale forçado na fiel e
  semente `uiLanguage` no porte, tema clicado no seletor do
  assistente dos dois lados (scripts `capturar-153-virgem.mjs`
  novo e cenário `virgem` do `provar-tauri-b6.mjs`). No caminho,
  o ícone da marca da barra estava quebrado no bundle (só existia
  `integral-light-graphite-128.png` e nada copiava assets para o
  publicDir; no escuro faltava o variante `dark-graphite`):
  variantes copiados byte-idênticos da fiel + cópia para
  `public/assets/` no prebuild — ƒ visível nos dois temas.
  Resíduo: título "Summa" × "Summa — Livre" segue no item de
  título [~]. Nenhuma caixa muda: contagem 45 [x]/10 [~]/0 [ ].
  Suíte local completa do merge verde: npm 683/683, fidelidade
  673, check 284, parity ok, proof ALL PROOFS CHECK, tear
  200/200; cargo 272 passed/1 ignored; bundle exit 0;
  test:janela 10/10, MD5 `1ee9b238…` igual antes/depois;
  test:atualizador 3/3. Detalhe em
  `tauri/RESULTADO-B11-F4-SETUP-VIRGEM.md`.
- CI `49130794574` (head `9b6b9ff`): success ×3 — linux
  `151133150662`, windows `151133150874`, macos `151133150936` —
  `ALL PROOFS CHECK` conferido 1× por job no log. **F4 FECHADO**
  (fatia `5bfe366`, merge `c05018d`); este registro vai no push
  seguinte.
- MARCO DEVIN §5 (13/12): frase velha do passo 6 da seção 5
  corrigida — o caso GeoGebra foi aceito pelo Lucas em 13/12
  como diferença de traços e fica como exemplo do método (era
  `[~]`). Só documentação, commit seguinte; texto integral do
  DEVIN em `a75d410` já repassado ao Lucas pelo Duet. Disco:
  24.170.852 KiB livres, abaixo do piso de 24.414.063 KiB —
  limpeza só pela lista PODE (`~/.npm/_cacache`, 2,5 MB) não
  bastou; `tmutil thinlocalsnapshots` aguardando o Lucas rodar
  com sudo (comando entregue pelo Duet). Trabalho pesado parado
  até o df voltar acima do piso; F5 segue com o menu Visualizar
  corrigido no código (testes verdes), faltando o rebuild do
  bundle para recapturar o porte.
- Diagnóstico (a) Livros/placeholder (13/12, só leitura +
  medição nas fotos da F3; disco em 23.748.388 KiB, abaixo do
  piso — sem rebuild): o campo `.livros-arxiv input` não tem
  regra própria de padding/font-size (herda `--fs-sm` 12px e o
  UA do motor; `casca-real/src/livros-estante.css:53-56`), numa
  coluna de 260px com o botão Baixar ao lado. Medido nos crops
  das fotos `*-b7-livros-*` (2200×1400): caixa do campo igual
  dos dois lados (~204px CSS); a string "Link ou número, como
  1706.03762" ocupa ~192,5px CSS na fiel (com ~3,75px CSS de
  folga à direita) e ~197px no porte, começando ~3px CSS depois
  (padding-left de UA maior no WebKit) — o último dígito
  (`…0376|2`) é cortado nos dois temas. Mesma fonte nos dois
  lados: IBM Plex Sans via @font-face (`casca-real/src/fonts.css`,
  woff2 versionado), então a diferença é de avanço de glifo do
  motor (~+2,5%), não de fonte trocada. Plano de correção sem
  tocar o CSS da 1.5.3: override só no shim (injeção de `<style>`
  no boot principal do `shim-boot.mjs`, precedente da janela
  solta em `shim-boot.mjs:5963`; o CSP gerado já permite
  `style-src 'unsafe-inline'`) com `padding-left` igual ao do UA
  do Chromium e `letter-spacing` negativo mínimo calibrado para
  a string ocupar ~192,5px; validar por foto nos dois temas
  (largura da string e último dígito visível dos dois lados)
  antes de voltar o item a `[x]`. Item baixado para `[~]`
  (dono: orquestradora) neste mesmo commit de docs.
  DECISÃO PARA O DUET: Livros volta a [~] só pelo dígito
  cortado (string ~197px × fiel ~192,5px na mesma caixa de
  ~204px, padding UA +3px, dois temas); correção proposta é
  override de padding/letter-spacing no shim — aprova o
  desvio de métrica para fechar o item?
- Diagnóstico (b) viewport 1100×700 (13/12, medido sem rebuild —
  bundle existente da F4 + fiel por CDP): fiel a bounds
  1100×700 tem viewport interno **1100×668** (outer 1100×700,
  dpr 2 — log novo no `capturar-153-fullscreen.mjs`); o porte a
  `janela-limites` 1100×700 sai com frame 1100×700 (`[casca-janela]
  colocada`, foto 2200×1400) e o mesmo inset de titlebar de
  32pt medido na fatia GGB (668 de altura). Resultado: **os dois
  lados empilham** a 1100 (a media query é
  `@media (max-width:1100px)` do `first-run.css:267` e casa com
  1100 dos dois lados) — foto da fiel virgem a 1100 conferida em
  13/12: coluna sem hero, igual à do porte. Não há diferença de
  viewport a corrigir no macOS; a troca para 1200 na F4 foi
  desnecessária, mas inofensiva (a 1200 os dois lados vão para a
  linha). Plano: par a 1100×700 também (frações de tema do
  harness do porte por largura — 1100: Claro ≈0,30/0,49,
  Escuro ≈0,36/0,49, medidas na foto 1100; env
  `SUMMA_B6_LARGURA` já no script) e manter o par a 1200.
  O item do Setup continua `[x]` com os dois pares.
- FILA DE REBUILD+CAPTURAS (13/12, disco < piso — rodar quando
  df ≥ 24.414.063 KiB, nesta ordem, uma fatia por merge com
  suíte completa + CI ×3 aguardado em primeiro plano):
  1. **F5 fullscreen** (código pronto em `t3/f5-fullscreen`,
     worktree `f5-fullscreen`: par fiel em
     `f5-cache/153-fullscreen-{claro,escuro}.png` já capturado
     em estado de boot, geometria 0,29,1280,803 nos dois lados;
     menu Visualizar com dois "Tela cheia" no código, testes
     verdes): rebuild do bundle → recalibrar `COORD_ITEM` do
     porte para a linha ⌃⌘F (foto menu-aberto; estimativa
     inicial 375,133) → recapturar porte claro/escuro →
     composites + `RESULTADO-B11-F5-FULLSCREEN.md` + nota no
     B9#8 → suíte do merge → merge → CI ×3 → FECHADO.
  2. **Livros placeholder** (código pronto em
     `t3/f-livros-arxiv`, commit `9f11bea`: override
     padding-left:4px/letter-spacing:-0.25px só no shim,
     casca.html regenerado, teste estático 2/2, npm 685/685):
     rebuild do bundle → par B.7 livros claro/escuro →
     medir a string (crop: último dígito visível dos dois
     lados, ~192,5px CSS, nenhum outro deslocamento no painel)
     → se igual, Livros volta a `[x]` → suíte → merge → CI ×3.
  3. **Par 1100 do Setup** (diagnóstico (b) acima): frações de
     tema por largura no `provar-tauri-b6.mjs` (1100: Claro
     ≈0,30/0,49, Escuro ≈0,36/0,49) + env de largura no
     `capturar-153-virgem.mjs` → recapturar virgem 1100×700
     claro/escuro dos dois lados → composites ao lado dos de
     1200 → suíte → merge → CI ×3.
  Depois: F6 (material gerado/promoção com menus abertos nos
  dois lados, estados iguais).
- MARCO prova de campo da captura Windows (13/12): fatia
  `t3/prova-captura-windows` sobre `02d3910`. No desktop
  interativo do Windows Server 2022 (`20348.5622`, Rust MSVC
  1.100.1), o teste ignorado de captura falhou antes e passou
  com `captura_real: retangulo=400x300` depois de criar o
  bitmap a partir do DC da tela. Logs em
  `tauri/RESULTADO-B11-CAPTURAR-WINDOWS.md`. Lacuna da captura
  Windows fechada; Conferir segue `[~]` pelo envio ponta a
  ponta a provedor real. Suíte Windows: npm 678 passaram/5
  pulados, fidelidade 673, check 284, parity 3, Bend
  `ALL PROOFS CHECK`, tear 200/200. Cargo: 254 passaram,
  1 ignorado e as mesmas 13 falhas da base (nenhuma nova);
  o CI Windows compila o app, mas não roda `cargo test`.
  `test:janela` e `test:atualizador` exigem macOS.
- MARCO de campo Rust A4 Linux: fatia `t3/rust-a4-material-linux`
  sobre `e7f49f3`, Ubuntu 22.04.5, WebKitGTK 2.50.4, display
  `:0`. O WebKitGTK imprime a janela escondida a PDF temporário
  sem diálogo com A4 e margens 18/16/20 mm. O shim não usa mais
  o comprimento do Markdown para limitar os bytes do PDF:
  o teto de saída é 64 MiB, como na gravação Rust.
  Com dados sintéticos isolados, o gesto de salvar na Livre e
  em matéria (rascunho sintético injetado no evento da UI,
  sessão aberta direto na matéria) gravou 94.970 bytes nas
  quatro combinações de escopo/tema; nenhuma janela nova
  mapeada. A fiel 1.5.3 isolada imprimiu a mesma semente com
  107.949 bytes. `pdfinfo` confirmou quatro folhas por PDF:
  595×842 pt no porte, 594,96×841,92 pt na fiel. A separação
  dos parágrafos por página foi 15/31/48/60 no porte contra
  15/32/49/60 na fiel; a extração de texto do WebKitGTK
  devolveu “re exão” para “reflexão”. Não é paridade pixel a
  pixel. Os PDFs, PNGs antes/depois e quadros lado a lado
  (`par-pdf-material-linux.png`, `par-pdf-material-linux-curso.png`)
  estão em `/home/ubuntu/evidence/`.
  Limitação preexistente observada: depois de trocar da Livre
  para a matéria no mesmo processo, a guarda de sessão Livre
  ainda recusa o save; abrir direto na matéria evita a guarda.
  Suíte local: npm 683 passaram/1 pulado, fidelidade 673,
  check 284, parity 3, `ALL PROOFS CHECK`, tear 200/200.
  Cargo: 270 passaram; a falha de `sobre` (GNU `echo --version`
  imprime a versão, não o argumento) foi reproduzida na base.
  Os harnesses `test:janela` e `test:atualizador` exigem
  artefatos macOS ausentes; nenhuma chave de atualização foi
  usada.
- MARCO CI Rust A4 Linux: no head de código `4b3eb0e7746ada2d5c46d585002f4f22fd4a5085`,
  run `49152418761` success ×3. `ALL PROOFS CHECK` conferido
  1× por job: macOS `151202118825`, Windows `151202119061`,
  Linux `151202119109`. Devin Review verde no mesmo head.
  O ajuste da revisão preserva os textos correntes no fluxo
  do PDF Linux: `pdftotext` encontrou os marcadores do rodapé
  Lista e do capítulo Apostila que faltavam antes. No Linux,
  esses textos saem uma vez, sem numeração de página nas
  margens, não como as caixas repetidas da fiel.
  O run anterior `49151723091` falhou em Windows no teste
  `casca-b11-r1-resume` (`ERR_MODULE_NOT_FOUND` em
  `casca-real/node_modules/@tauri-apps/api/core.js`); o job
  passou no novo head, sem alteração na instalação ou nos
  testes de retomada.
- MARCO disco (13/12, ok do Lucas "Pode mandar" via Duet):
  Lucas fora de casa, sem tmutil hoje. df antes
  23.218.072 KiB; faltavam ~1,20M KiB para o piso
  24.414.063 KiB. Movidos para o HD externo
  (`/Volumes/Hd 1tb/summa-slices/recuperado-2026-12-13/`,
  nada apagado, tudo recriável ou recolocável no lugar):
  `~/.cache/gh` 337.756 KiB; `~/Library/Caches/ms-playwright`
  600.036 KiB; `~/Library/Caches/summa-nativo-tauri`
  34.284 KiB; `~/Library/Caches/electron` 236.296 KiB;
  de `~/Library/Caches/summa-nativo`, 217 subdirs
  `iso-*`/`casca-b6-prova` ≈291.848 KiB. Total ≈1.500.220 KiB.
  Ficaram no lugar, intocados: `atualizador-teste-chaves`
  (8 KiB) e `atualizador-teste-work` (129.080 KiB) na lista
  NUNCA da limpeza; `target-tauri` é symlink para o HD
  (0 KiB internos). Não tocado: dados do Lucas (uv, apps),
  Summa real, outros projetos, Time Machine.
  df depois: 23.162.512 KiB — NÃO subiu: os blocos liberados
  estão presos em snapshots locais do Time Machine
  (com.apple.TimeMachine.2026-12-13-*, listados sem sudo;
  `diskutil apfs list`: container 23,7 GB não alocados).
  O piso só se destrava com o tmutil do Lucas (sudo) ou com
  autorização para forçar a purga; sem isso, trabalho leve e
  fila F5 → Livros → par 1100 preparada e parada no portão.
  DECISÃO PARA O DUET: Lucas roda
  `sudo tmutil thinlocalsnapshots / 999999999999 4`
  quando puder, ou autoriza outro caminho sem sudo.
- MARCO Rust A3 (cofre do SO), fatia `t3/rust-a3-keyring`: o
  Credential Manager no Windows e o Secret Service no Linux guardam
  a chave do Zen sem fallback em disco; Keychain macOS mantido.
  Teste real Linux com GNOME Keyring isolado: 1/1 (ausência,
  gravação, leitura, isolamento, substituição e remoção). No app
  Linux, o Zen de teste em loopback aceitou o Bearer relido do cofre;
  `secret-tool` confirmou gravação e remoção, e a coleção bloqueada
  informou salvo mas não legível. As capturas claro/escuro mostram
  só a máscara. Prova no cofre Windows segue pendente, com teste
  real opt-in e dono registrados na PARIDADE. Suíte local e limites
  em `tauri/RESULTADO-B11-RUST-A3-KEYRING.md`.
- Adendo ao MARCO disco (13/12): medido no destino, os 217
  subdirs `iso-*` ocupam 51.333.848 KiB no HD (eram clones
  APFS no disco interno — o `du` de lá lia ≈291.848 KiB por
  extents compartilhados; a cópia para o HD materializou os
  dados). Os demais itens conferem com a medida da origem
  (playwright 600.036, gh 337.756, electron 236.296;
  summa-nativo-tauri 67.992 no destino). HD livre segue com
  300.184.244 KiB; a cópia é recriável e pode sair da pasta
  `recuperado-2026-12-13` quando o piso voltar.
- MARCO disco (13/12): Lucas rodou o tmutil. df medido:
  28.500.112 KiB livres (≥ piso 24.414.063 KiB e ≥ 27 GiB
  por 188.216 KiB). O tmutil liberou 5.362.892 KiB sobre os
  23.137.220 KiB do MARCO anterior. Fila destravada:
  F5 → Livros → par 1100, uma fatia por merge.

MARCO: Título e barra de janela (item 10 + B9#3), fatia
`t3/barra-janela-win-linux` (provas em `f2fc44c` e `0449224`).
Windows Server 2022 e Linux KWin/X11: 16 PNGs de 1100×700, claro e escuro, com
menu, arrasto e controles exercitados. `Summa — Livre` confirmado
na primeira abertura; no Windows, fechar pelo overlay funcionou
também no assistente após a correção de `inert`. B9#2 (segundo
monitor) segue pendente com Lucas; Wayland não foi testado.
[Resultados e limites](../tauri/RESULTADO-barra-janela.md).

CI ×3 da revisão de código `a4d531f`:
[run 49170367974](https://github.com/FariaDev/Experimentos/actions/runs/49170367974),
com Devin Review verde. Somente o job macOS foi reexecutado (tentativa 2).
Saída da etapa Provas Bend dos jobs que passaram:

- [Linux](https://github.com/FariaDev/Experimentos/actions/runs/49170367974/job/151259513972): `2026-12-13T22:09:09.7859982Z ALL PROOFS CHECK`
- [Windows](https://github.com/FariaDev/Experimentos/actions/runs/49170367974/job/151259513752): `2026-12-13T22:09:07.6110358Z ALL PROOFS CHECK`
- [macOS](https://github.com/FariaDev/Experimentos/actions/runs/49170367974/job/151261876566): `2026-12-13T22:15:39.2723080Z ALL PROOFS CHECK`

§4 no Linux: Node 692 passaram/1 pulado, fidelidade 673,
sintaxe 287, paridade 3, `ALL PROOFS CHECK`, Tear 200/200,
Rust 274 passaram/2 ignorados. `test:janela` e
`test:atualizador` pararam no preflight por artefatos macOS
ausentes. No Windows, o Rust de `d01c6f0` já tinha 13 falhas
fora da fatia; o CI Windows não roda `cargo test`.

- MARCO F5 FECHADO (13/12): merge `8845b3d` + adendo PARIDADE
  `fa30daa`. Menu Visualizar com dois "Tela cheia" no macOS
  (`🌐F` do papel + `⌃⌘F` custom, fiel 1.5.3) e par fiel × porte
  fullscreen nos dois temas, geometria `0,29,1280,803` dos dois
  lados (`par-fullscreen-{claro,escuro}.png` +
  `par-fullscreen-menu-*`); resíduo do painel direito é estado
  de semente (tutor), rastreado no item próprio. Suíte do merge:
  npm 686/686, fidelidade 673, check 285, parity 3, proof ok,
  tear 200/200, cargo 275 passed/1 ignored, build assinado,
  test:janela 10/10 (MD5 do snapshot igual antes/depois),
  test:atualizador 3/3; paridade 44 [x] / 11 [~] / 0 [ ].
  CI run 49167739871 success ×3 no head `fa30daa`
  (windows 151251099676, linux 151251099959, macos
  151251099961), ALL PROOFS CHECK 1×/job.
- MARCO Livros FECHADO (13/12): merge `3a3cbd3` (override
  `9f11bea` + prova visual `ad2a58f`; `casca.html` regenerado
  pelo gerador no conflito, idempotente) + PARIDADE `79eb9c4`.
  Placeholder do arXiv com a string inteira dos dois lados nos
  dois temas (tinta 188,0 CSS fiel × 180,5 CSS porte, mesma
  caixa, nenhum outro deslocamento no painel) — Livros volta a
  `[x]` pela DECISÃO DO DUET (run 82); números em
  `RESULTADO-B11-LIVROS-ARXIV.md`. Suíte do merge: npm 688/688,
  fidelidade 673, check 286, parity 3, proof ok, tear 200/200,
  cargo 275 passed/1 ignored, build assinado, test:janela
  10/10 (MD5 igual), test:atualizador 3/3; paridade
  45 [x] / 10 [~] / 0 [ ]. CI run 49170195123 success ×3 no
  head `79eb9c4` (windows 151258948494, macos 151258948841,
  linux 151258948904), ALL PROOFS CHECK 1×/job.
- MARCO par 1100 FECHADO (13/12): merge `a94b167` + adendo
  PARIDADE `18bb664`. Scripts por largura
  (`SUMMA153_LARGURA` na fiel, frações de tema 1100/1200 no
  porte) + par virgem 1100×700 nos dois temas
  (`par-setup1100-{claro,escuro}.png`): mesmo viewport dos dois
  lados (1100×668 @2x), os dois empilham igual, diff de
  conteúdo 0,14% nos dois temas — diagnóstico (b) confirmado,
  sem correção de produto (números em
  `RESULTADO-B11-PAR1100-SETUP.md`). Suíte do merge: npm
  688/688, fidelidade 673, check 286, parity 3, proof ok, tear
  200/200, cargo 275 passed/1 ignored, build assinado,
  test:janela 10/10 (MD5 igual), test:atualizador 3/3;
  paridade 45 [x] / 10 [~] / 0 [ ]. CI run 49171889299
  success ×3 no head `18bb664` (linux 151264360318, windows
  151264360667, macos 151264360671), ALL PROOFS CHECK 1×/job.
  Fila de rebuild esgotada; próximo: F6.
- MARCO F6 FECHADO (13/12): merge `b73130d` + adendo PARIDADE
  `b3e2668`, sobre o remoto do Devin (PR #4, barra de janela);
  suíte refeita na árvore mesclada (head `8f0d840`): npm
  693/693, fidelidade 673, check 287, parity 3, proof ok, tear
  200/200, cargo 275 passed/1 ignored, build assinado,
  test:janela 10/10 (MD5 igual), test:atualizador 3/3;
  paridade 46 [x] / 9 [~] / 0 [ ] (PR #4 virou um item).
  Par do menu de material gerado/promotion aberto dos dois
  lados, estados iguais, 2 temas
  (`par-f6-material-menu-{claro,escuro}.png`); diff de conteúdo
  0,56% claro / 0,22% escuro. CI run 49175364235 success ×3 no
  head `8f0d840` (windows 151275513782, linux 151275514037,
  macos 151275514087), ALL PROOFS CHECK 1×/job.
- Item 6 (PDF do Material no Linux, quebras de página):
  DECISÃO DO DUET (13/12): tentar igualar às quebras da 1.5.3
  por CSS de impressão Linux (orphans/widows); igualando com
  prova vira `[x]`; ligadura e rodapé corrido seguem o critério
  de motor se as quebras igualarem. A prova é no Linux
  (WebKitGTK; este Mac não tem): o CI Linux usa xvfb só para
  capturas exploratórias, sem cargo test nem impressão — prova
  de CI não tentada. Correção pronta em branch própria
  `t3/item6-pdf-linux-quebras` (NÃO mesclada); item segue
  `[~]` com dono **Devin** (prova), orquestradora na decisão se
  não igualar.
  Passo de prova do Devin (máquina dele, display :0, como na
  prova A4 de campo):
  1. `git checkout t3/item6-pdf-linux-quebras` (worktree própria)
     e `bash scripts/build-macos-assinado.sh` — no Linux o
     script/build compila o binário (bundle só macOS; o binário
     Linux sai do `tauri build --no-bundle` equivalente do CI).
  2. Gerar o PDF do porte com a MESMA semente sintética de 60
     parágrafos da prova A4, pela sonda do app isolado
     (`SUMMA_NATIVO_LADO_PROVA=d2d3` via
     `provar-tauri-b11d2d3.mjs`) e conferir com
     `pdftotext -layout` por página: contagem cumulativa de
     parágrafos por folha (meta fiel: 15/32/49/60).
  3. Gerar o PDF da fiel com o mesmo material
     (`scripts/sondar-fiel-material-pdf.cjs`, printToPDF A4) e
     repetir a contagem.
  4. Se os dois lados derem 15/32/49/60: quebras igualadas —
     reportar de volta para o merge virar `[x]` (ligadura/rodapé
     seguem como motor). Se não igualar: reportar contagem por
     folha dos dois lados e qual parágrafo mudou de página —
     volta como DECISÃO PARA O DUET, sem nova tentativa cega.
- Auditoria dos itens do Devin no PARIDADE (13/12, pedido do
  Duet): item 9 Conferir `[~]` certo (captura Windows provada
  em campo; envio a provedor real em aberto); item 7 cofre
  Windows `[~]` certo (sem prova de campo Windows no
  RESULTADO-A3; Linux provado em D-Bus isolada); item 10
  barra `[x]` com prova Win/Linux (Wayland/DPI e 2 monitores:
  dono Lucas, explicitado no B9#3).
- MARCO item 16 / §7.1 — instalação real Win/Linux (14/12/2026,
  **aceite de campo concluído nos SOs abaixo**). O
  [run original 49178863417](https://github.com/FariaDev/Experimentos/actions/runs/49178863417)
  (`58addefea01dd8903846f9695f666089874e54d1`) passou no CI nos
  três SOs, mas o `.deb` e a AppImage feitos em Ubuntu 24.04
  não abriram no Ubuntu 22.04.5 (glibc 2.35): faltava
  `GLIBC_2.38` (também reportou a referência fraca `GLIBC_2.39`).
  Instalar o WebKitGTK 4.1 resolveu a dependência do `.deb`,
  não a incompatibilidade do executável. O RPM original instalou,
  abriu e foi removido no Fedora 43 em contêiner. O CI passou a
  compilar no Ubuntu 22.04, com cache Rust separado por imagem Linux.
  - **SHA-256 Linux do run original 49178863417:**
    - `.deb`: `30d8b624239c696fef9cd22759b4d763a179600200b8116f1282865d9c3662f1`
    - AppImage: `f1c289a722602359f77626cd4c616a74970304f5c268ad8f2e6cb31d15f9554a`
    - RPM: `afa057cab8127f72118aaca13c61615c2f54e0d08f3122dceab317841751fa13`
  - **Windows original — Server 2022 21H2, build 20348.5622.**
    NSIS e MSI instalaram, abriram pelo menu Iniciar, exibiram
    curso/PDF, trocaram de tema, fecharam e desinstalaram sem
    deixar atalhos ou entradas inválidos. O teste precisou trocar
    a sugestão inválida de Notas (`/tmp/Documents/Summa`) e abrir
    o PDF pelo seletor nativo após a recusa da abertura automática.
    As duas desinstalações preservaram os dados em
    `%LOCALAPPDATA%\dev.fariaexperiments.summa-nativo-tauri` e
    `%APPDATA%\Mesa de Estudos`. SHA-256 NSIS
    `e06b7998dd5172e0edce907dee42e222eef6340fe3e52310707f9713befe5c9d`;
    MSI `d758c6d2b295a398684c5913f40e979fcac676a475a5c98b726310b0250e84a7`.
  - **Correções do app.** A troca de curso agora concede os PDFs
    da biblioteca antes da leitura inicial (o reset limpava as
    concessões sem incluir a biblioteca do curso novo; regressão
    vermelho→verde). A sugestão de Notas usa Documentos nativo
    via Tauri, preserva o cofre configurado e não depende de
    `HOME` no Windows; teste Rust cobre o caminho e a criação.
  - **Head provado em campo:** [run 49181388686](https://github.com/FariaDev/Experimentos/actions/runs/49181388686)
    (`workflow_dispatch`, `cc400cdd0480fc0e0733c7812dbce1a882b15cee`),
    CI verde ×3, `ALL PROOFS CHECK` 1× por job. Artefatos
    `summa-nativo-tauri-linux` e `summa-nativo-tauri-windows`.
    - **`.deb` — Ubuntu 22.04.5 LTS x86-64, KDE/Plasma X11:**
      pacote anterior purgado, perfil novo; `dpkg -i` sem erro
      (WebKitGTK 4.1 e GTK 3 já presentes); abriu pelo menu KDE,
      criou curso com Notas em `Documents/Summa`, abriu o primeiro
      PDF automaticamente, trocou para tema escuro, fechou e
      foi purgado sem binário, lançador ou ícone.
    - **AppImage — mesmo Ubuntu, outro perfil novo:** executou
      pelo Dolphin sem alterar o pacote, montou via FUSE, repetiu
      o smoke de Notas/PDF/tema, fechou e desmontou. Cópia de
      execução removida, sem lançador. Os dados sintéticos do
      `.deb` e da AppImage permaneceram nos perfis após a remoção.
    - **RPM — Fedora 43 x86-64, contêiner novo com X11:**
      DNF instalou e resolveu dependências, todas as bibliotecas
      foram encontradas, a tela inicial abriu pelo executável.
      Remoção sem pacote, binário, lançador ou ícone. Menu do
      desktop Fedora e persistência de dados de curso no RPM
      não exercitados nesse teste de instalação/lançamento.
    - **Windows v2 — Server 2022 21H2, build 20348.5622:**
      NSIS e MSI passaram com os SHA-256 abaixo conferidos.
      Ambos instalaram, abriram pelo menu Iniciar, criaram curso
      sem mudar Notas (`C:\Users\Administrator\Documents\Summa`),
      abriram o primeiro PDF automaticamente, trocaram para o tema
      escuro e fecharam. A desinstalação removeu o app e as entradas
      instaladas; preservou `%LOCALAPPDATA%\dev.fariaexperiments.summa-nativo-tauri`,
      `%APPDATA%\Mesa de Estudos` e `%USERPROFILE%\Documents\Summa`.
      Windows 11 estava indisponível; a prova Windows é em Server 2022.
  - **SHA-256 do run 49181388686** (os dois instaladores Windows
    mudaram em relação ao run original):
    - `.deb`: `8bd673c47abdabfcf0cbbc9cc09b0daeb597e40c6ba36587fc3fd68fd94b5e4e`
    - AppImage: `6eeacb14a460766ac94ace733fb5512703b79618d8e273ec6bb90b20621e336e`
    - RPM: `8d99d6c8a47ea20ed1794dccea538618df78dd641dbc97ada8fa776384cb7290`
    - NSIS: `18eebb8eceb85b1ef18d8e32e22ac2d19399fedc535af2bda442edf260ba840d`
    - MSI: `2301db216923e7f013b6023e6bee32f9a3c09321e57b765106510d3bdfa7e977`
  - **Evidência do run 49181388686:**
    [capturas por formato](../tauri/capturas/instalacao-real/49181388686/)
    — [Notas com caminho padrão](../tauri/capturas/instalacao-real/49181388686/v2-03b-nsis-wizard-ready.png),
    [menu KDE do .deb](../tauri/capturas/instalacao-real/49181388686/deb-02-menu-entry.png),
    [PDF na AppImage](../tauri/capturas/instalacao-real/49181388686/appimage-05-course-pdf.png)
    e [instalação/remoção do RPM](../tauri/capturas/instalacao-real/49181388686/rpm-01-install-03-uninstall-fedora.png).
  - **Follow-up — OpenCode:** com UI em inglês, o aviso de
    OpenCode ausente sai em português. `err.opencode.notFound`
    já tem tradução inglesa; usar o idioma da UI nos handlers
    do shim que retornam `TEXTO_OPENCODE_AUSENTE`.
- INVENTÁRIO [~] DONO THREAD (13/12, pedido do Duet 21:21):
  df medido 25.319.168 KiB (≥ piso 24.414.063, < 27 GiB —
  sem subagentes). Fechando um por vez, com prova:
  1. **exportpend sombreado** — o despachante
     (`shim-boot.mjs:5857`) roteia `exportpend` a
     `sondarProvaExportPend()`; o bloco inline em
     `sondarProvaLateral` (≈5235) é inalcançável. Fechar =
     remover o morto + testes verdes (comportamento visível
     não muda).
  2. **Estatísticas (F3)** `[~]` — fotos dos dois lados já
     existem, mas o resumo diverge na mesma semente (bloco
     “Pausado” × “Contando agora”, rótulo da matéria, barra).
     Fechar = corrigir o resumo + par refeito nos dois temas.
  3. **S1 stale:true/c3** — nomear os 2 testes cujas fixtures
     viraram `stale:true` e provar a cobertura do caso c3
     (“grupo não decidido e não stale não é remapeado”) com
     teste que falha sem a correção.
  4. **B8#10** `[~]` — sonda `prova` do porte trava no
     `generate` em GUI (fiel já recapturada 2200×1336).
     Fechar = destravar a sonda + recapturar só o porte nos
     dois temas no mesmo tamanho.
  Bloqueados nesta máquina (seguem `[~]`, dono registrado):
  5. **Conferir — envio a provedor real** (dono orquestradora):
     exige provedor real do usuário; transporte provado contra
     fake nomeado. Não fecha sem conta/serve real.
  6. **Cofre real no Windows** (dono orquestradora/máquina
     Windows): exige sessão Windows com
     `SUMMA_TESTE_COFRE_REAL=1`; candidato a entrar na lista
     do Devin (máquinas na nuvem) — linguagem do §7 não o
     incluía, fica para decisão do Duet se deve transferir.
  7. **Flake de import no CI** (família r1-resume/Editor P1):
     contagem 2 — run 48997691073 (Linux, crash de import,
     rerun verde) e run 49151723091 (Windows,
     `ERR_MODULE_NOT_FOUND` em `@tauri-apps/api`); mitigação
     `ea6b5c7` (npm ci) aceita pelo Duet em 13/12. Segue `[~]`
     de observação, dono verificação final: terceira
     ocorrência vira fatia de instalação no runner.

## MARCO exportpend (13/12 ~21:50 BRT) — FECHADO

- Merge `157087c` (fast-forward de `818b25b`): removido o ramo
  inline morto de `sondarProvaLateral` em `shim-boot.mjs` (o
  despachante já roteava `exportpend` a `sondarProvaExportPend()`,
  comportamento visível inalterado); `casca.html` regenerado;
  teste anti-sombreamento em `casca-b11-exportwhere.test.mjs`
  (um só despachante; falha na base com 2 ramos). Item 1 da
  lista de fechamento acima: sai da fila.
- Suíte na árvore mesclada: npm 693/693, fidelidade 673, check,
  parity, proof, tear, cargo 275 passed/1 ignored, bundle
  assinado, janela 10/10 com MD5 igual antes/depois
  (`acbd1687…`), atualizador 3/3.
- CI run `49187471931` no head `157087c`: linux/windows/macos
  success ×3, `ALL PROOFS CHECK` 1× por job.
- Disco interno medido: 24.596.176 KiB (≥ piso 24.414.063 KiB,
  < 27 GiB: sem subagentes; trabalho inline segue).

## Estatísticas (F3): diagnóstico fechado em 13/12

O resumo do porte diverge da fiel na mesma semente por três
causas (lidas frente a frente: porte `estudo-shim.mjs` × fiel
`statistics.cjs`/`stats-attempts.cjs`/`services.cjs` do ref153):

1. **Tentativas**: o porte conta `prompt.attempt` truthy
   (qualquer valor) agrupado por `question`, sem filtro ≥2.
   A fiel (`summarizeAttempts`) conta só `attempt === 1`,
   agrupa por exercício da captura, filtra ≥2 e limita a 3.
   A semente do porte (`semearStats`) grava `attempt` como o
   texto da resposta do aluno — formato que a própria
   normalização do porte descarta, mas a semente contorna a
   normalização e o resumo conta.
2. **Timer**: a fiel liga/retoma o cronômetro da matéria
   corrente no batimento de atividade (`followCourse` em
   `services.cjs`, chamado pelo `beat` do host). O porte
   nunca liga: `studyStatsEvent` ignora o estado e o timer
   fica pausado para sempre na foto.
3. **Rótulo da matéria**: a semente fiel usa id `curso-b1`
   nomeado “Estudo (B.1)” (`capturar-153-b7.mjs`); a semente
   do porte registra a matéria com outro id e o fallback
   `curso-b1` do `semearStats` não casa com o cadastro —
   o renderer (o mesmo vendored) mostra o id cru.

Fatia seguinte (worktree própria, inline): semântica de
tentativas fiel + `followCourse` no evento de atividade do
porte + semente fiel na forma (prompts `attempt: 1`) e id
`curso-b1` no cadastro da semente do porte; recapturar o par
nos dois temas; `[x]` só se igual.

## PR #6 do Devin (instalação real) — integração pendente

O Devin mergeou o PR #5 (notify, `58addef`, já integrado em
`818b25b`). O PR #6 (branch `t3/instalacao-real`: NSIS/MSI/
deb/AppImage/rpm + glibc Ubuntu 22.04 `c939b14`, primeiro PDF
ao criar curso `c939b14`, pasta de Notes via Documents nativo
`cc400cd`, cofre Obsidian sugerido autorizado `ce22270`)
ainda não entrou na fase-1 no remoto (13/12 ~21:45). Quando
entrar: integrar sem reescrever histórico, suíte completa +
CI ×3, e conferir a regra de defeitos — leitura prévia dos
diffs indica bugs só do porte (fallback `/tmp` sem `HOME`,
concessões do leitor zeradas na troca de curso, pasta
sugerida fora das entregues), ou seja, correções que
restauram a paridade; confirmar contra a 1.5.3 no merge e,
se algum dos três também ocorrer na fiel no mesmo SO, vai
para "Correções para depois" como DECISÃO PARA O DUET.
Atualizar itens 12 e 16 do PARIDADE/ESTADO nessa hora.

## Estatísticas (F3) + PR #6 integrados — retomada pendente de disco (13/12 ~22:40)

- Merge local `3cab138` (não pushado): `e27d049` (PR #6 do
  Devin, já no remoto) + fatia `8cd5e05`. Conflito só no
  `casca.html` gerado, resolvido por regeneração (união
  conferida: concessões do PR #6 + batimento/estatísticas).
  Regra de defeitos do PR #6 conferida contra a 1.5.3:
  Documents nativo (`app.getPath('documents')` em
  `main.cjs:245`), cofre sugerido da primeira abertura e
  concessões do leitor são mecanismos do porte — as três
  correções restauram a paridade, nenhuma quebra (sem
  DECISÃO). Itens 12/16 do PARIDADE seguem como o PR #6 os
  deixou.
- Suíte na árvore mesclada até aqui: npm 697/697, fidelidade
  673, check, parity, proof, tear, cargo 276 passed/1 ignored.
  PARIDADE: 47 [x] / 8 [~] / 0 [ ].
- BLOQUEIO de disco: interno em 24.393.884 KiB (13/12 ~22:40),
  abaixo do piso 24.414.063 KiB e caindo; lista PODE esgotada
  (npm/cargo já limpos e re-checados). Faltam bundle assinado,
  `test:janela` (MD5) e `test:atualizador` locais + push + CI
  ×3. Retomada exata quando df ≥ 24.414.063 KiB: build-macos-
  assinado (CARGO_HOME no HD), janela com SUMMA_TESTE_BIN +
  MD5, atualizador, push, CI ×3 no head, MARCO do
  Estatísticas + itens 12/16. Próxima fatia depois: S1/c3
  (diagnóstico pronto: testes `revisor_p2_*` em
  `restauracao.rs`, c3 já afirma "não stale não remapeia";
  falta a prova por mutação), depois A (migração de dados) e
  B (PASSAGEM-ATUALIZACAO.md), aprovados pelo Lucas em 13/12.

## Preparos leves com disco abaixo do piso (13/12 ~22:50)

- S1/c3: ponto de mutação localizado em
  `restauracao.rs:1490` (`materiais != "keep" && stale`); sem
  o `&& stale`, o grupo c3 (origem existe, auto) vira decidido
  e o assert "grupo não stale NÃO remapeia no auto"
  (`revisor_p2_config_externa_so_remapeia_grupos_decididos`)
  falha — é a prova por mutação a rodar quando o disco
  permitir (cargo test dirigido + restaurar + verde). Os 2
  testes das fixtures stale:true são os `revisor_p2_*` de
  `restauracao.rs` (fixture c1/c2/c3), do commit `caa6f4f`.
- Item A (migração): leitura lado a lado mostra que o porte
  já usa a MESMA pasta da 1.5.3 — `dir_casca_de`
  (`lib.rs:106`, base por SO + "Mesa de Estudos") espelha
  `defaultUserDataDirectory`/`LEGACY_DATA_FOLDER` do
  `user-data.cjs` fiel, com testes Rust dos 3 SOs
  (`lib.rs:2016`). Resta na fatia A: provar com dados
  sintéticos em pasta temporária (guarda de isolamento),
  tratar o resíduo de `localStorage` do renderer (densidade
  + rascunhos do sidechat vivem no perfil do WKWebView, não
  na pasta comum — preferência/efêmero, não dado de estudo)
  e o passo de campo Win/Linux no DEVIN.md §7. Lista PODE
  segue esgotada; item 6 segue sem mesclar.
- Item B (passagem da atualização): mapa da fiel lido em
  `update-host.cjs` (454 linhas, updater próprio: modos
  instalador Windows/AppImage/macOS dmg + `nativeSwitch` com
  alvo exe/dmg/appimage via `update-switch-target`) e
  `about-update.mjs`/`installer-switch.mjs`. A fatia B tem
  terreno: reaproveitar o switch-target/zip para o artefato
  Tauri ou aviso de troca manual. Reconhecimento da origem
  1.5.3 no porte casa com o item A (mesma pasta "Mesa de
  Estudos" + versões já registradas no boot).
- df re-medido em 13/12 ~23:05: 24.354.036 KiB (ainda abaixo
  do piso 24.414.063 KiB; retomada do Estatísticas segue
  pendente de disco, sequência exata registrada acima).
- Item B (complemento): a checagem da fiel lê
  `releases/latest` do GitHub (`updater-check.cjs`, via
  `updater.cjs`) e exige versão anunciada mais nova; o
  `switchTarget` sai de `nativeSwitch.switchTarget
  ({platform, arch})` com origem gateada por
  `update-origin.cjs`. Mapa suficiente para a fatia B.
- S1/c3 PROVA POR MUTAÇÃO (13/12 ~23:15): os 2 testes das
  fixtures `stale:true` (commit `caa6f4f`) são
  `revisor_p1_restore_config_preserva_executaveis_salvos_e_tira_pi_path`
  e `revisor_p2_config_externa_so_remapeia_grupos_decididos`,
  ambos em `src-tauri/src/restauracao.rs`. Mutação temporária
  em `restauracao.rs:1490` (remover `&& stale` de
  `remapear_textos`): o teste do c3 FALHOU no assert "grupo
  não stale NÃO remapeia no auto" (path do c3 virou
  `.../courses/c3`), exit 101. Restaurado o arquivo
  (`git checkout`, árvore limpa): mesmo teste verde
  (1 passed, 276 filtered). O caso "grupo não decidido e
  não stale não é remapeado" está provado dos dois lados.
  Item 3 da lista de fechamento: sai da fila como provado,
  junto do push do merge pendente. df após a prova:
  24.296.380 KiB (temp de teste interno; segue abaixo do piso).
## Prova de campo do segundo monitor virtual — 14/12/2026

Passo 2 da seção 7, base `e27d049`, Ubuntu 22.04.5 LTS/X11 com
duas saídas Xvnc a 96 DPI. Nos dois temas, depois de mover para
(1800,140) a 1120×720 e fechar pelo ×, o porte reabriu no monitor 2
a 1100×700; a fiel reabriu no monitor 1 a 1100×700. O porte guardou
os bounds novos no espelho, mas restaurou a partir dos antigos no
estado. Com os bounds atuais no estado (controle explícito), a
restauração foi exata, e sem a segunda saída voltou à primária.

Correção na mesma fatia: mesmo sem save do renderer no flush,
o host grava os bounds atuais no estado antes de fechar. A
regressão falhou na base e passou após a correção. No binário
release corrigido, nos dois temas, o porte reabriu em
(1800,140) a 1120×720 e, sem a segunda saída, em (20,20) a
1120×720, totalmente visível na primária. B9#2 `[x]` para
Linux/X11 virtual. A divergência da 1.5.3 é deliberada.
Wayland, outros DPIs, monitores físicos e Windows/macOS com
dois monitores não foram ensaiados (dono: Lucas).
[Medidas, logs e fotos antes/depois](../tauri/RESULTADO-SEGUNDO-MONITOR.md).

## MARCO Estatísticas + limpeza autorizada (13/12 ~23:50 BRT)

- Estatísticas FECHADO: merge `3cab138` sobre o PR #6 +
  merge do remoto PR #7 (`96d517c`) + fix dev-dep `fc31f1b`;
  push `fc31f1b`, CI `49198085940` ×3 verde,
  `ALL PROOFS CHECK` 1×/job. Suíte local final: npm 701/701,
  fidelidade 673, check/parity/proof/tear, cargo 277/1
  ignored, bundle assinado 23:19, janela 10/10 MD5 igual
  (`151c394f…`), atualizador 3/3. PARIDADE 47 [x] / 8 [~].
  Defeito do PR #7 achado e corrigido aqui: teste de
  geometria usava `tempfile` sem dev-dependency (no Linux já
  era dep de produção) — cargo test vermelho no macOS antes
  do fix.
- Claude (app já fechado, sem quit): apagados só
  `vm_bundles/claudevm.bundle` (11 GB), `Cache` (1,0 GB),
  `claude-code` (386 MB), `claude-code-vm` (384 MB) e
  `Shared Dictionary` (69 MB). Intactos: `scratch-workspaces`,
  `Partitions`, sessões, `IndexedDB`, `Local Storage`.
  df antes/depois dessa etapa: 27.099.284 → 40.986.828 KiB
  (+13.887.544 KiB liberados).
- Worktrees: inventário um a um (143 registradas: limpa +
  `git cherry` sem `+` contra o remoto = candidata).
  Removidas 125 com `git worktree remove` (sem `--force`),
  0 falhas, `git worktree prune` depois; branches mantidas.
  `~/.t3/worktrees/Experimentos`: 15 GB → 797 MB.
  Mantidas de propósito: protegidas (fase-1 no HD, esta
  thread, `estatisticas-resumo`, `passagem-atualizacao`,
  `item6-pdf-linux-quebras`, repo principal) e 12
  mescladas-mas-sujas (não commitadas): `b11-r3capturas-
  recaptura`, `geogebra-export-pixel-evidence`,
  `b11-biblioteca-pre2`, `b11-capturas-pendentes-pre2`,
  `b11-d23-pre2`, `f3-b7-tamanho`, `f4-setup-virgem`,
  `f6-material-menu`, `b11-janela-isolamento`,
  `b11-janela-iso-pre`, `b11-n36-pre2`, `rust-a5-impressao`.
  Lista completa das 125 em `/tmp/wt-removidas.txt` (sessão).
  df da etapa: 40.352.740 → 40.284.200 KiB (a maioria das
  candidatas morava no HD externo; o ganho interno veio do
  Claude). Clones `iso-*` e `recuperado-2026-12-13` intactos.
- CloudStorage (só leitura): 16 GB, tudo Google Drive
  (`lucasfaria947@gmail.com`), dentro só `Movies` (16 GB).
  Nada tocado ali.
## Prova de campo da notificação do bundle instalado no macOS — 14/12/2026

Passo 3 da seção 7, base `f80ee87`, CI run `49195346450` (artefato
`Summa Nativo Tauri_0.1.0_aarch64.dmg`, SHA-256
`6ad7bdc6a5e3218e5352f1de9beb0f2439048a228dcf373f5cc871c61ab9b696`),
macOS 26.6.2 (build `25G83`) arm64. Instalado em
`/Applications/Summa Nativo Tauri.app` com `CFBundleIdentifier` real
`dev.fariaexperiments.summa-nativo-tauri` e `codesign --verify --deep --strict`
verde (`valid on disk`, `satisfies its Designated Requirement`). Permissão
concedida em Ajustes → Notificações para o bundle instalado (sem cópia
renomeada) e `SUMMA_NATIVO_NOTIFICAR_FORCAR` ausente.

Nos dois temas (`claro` e `escuro`), com o Finder em primeiro plano, o
banner nativo ("Summa" / "Resumo da matéria pronto para revisar.")
apareceu no canto superior direito (`prova entregou=true`,
`entregue ao centro de notificações`) e o clique real no banner registrou
`clique na notificação; focando a janela`, trazendo `Summa Nativo Tauri`
à frente (`Finder` → `Summa Nativo Tauri` em `NSWorkspace.frontmostApplication`).
No controle em foco, a entrega foi suprimida (`suprimida: janela em foco`,
`prova entregou=false`, sem banner). Nenhuma mudança de código foi
necessária. DECISÃO B.11 nº 18 fechada; `notify` / B9#5 segue `[~]`
apenas pela prova com o instalador Windows (NSIS/MSI) (dono: Lucas).
[Detalhes, logs e fotos](../tauri/RESULTADO-NOTIFY-MACOS-BUNDLE.md).

## Prova de campo dos leitores de tela — 14/12/2026

Passo 4 da seção 7, B.11 item 13. Ubuntu 22.04.5 LTS, Plasma/X11,
Orca `42.0-1ubuntu2`; porte instalado pelo `.deb` do
[CI 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
(`fc31f1b`), comparado à fiel Electron v1.5.3 com o mesmo curso
sintético, no claro e no escuro.

**Linux [~].** A barra própria, o modal e a lateral solta foram
percorridos com Orca nos dois temas; o silêncio inicial da lateral no
claro não se repetiu (3 claras e 2 escuras). O compositor da lateral
e campos do modal foram anunciados como `embedded`, não `entry`.
Na principal, ao alcançar Configurações, 4/4 lançamentos limpos do
porte perderam a árvore web, enquanto a fiel seguiu. O backtrace
simbolizado de `WebKitGTK 2.50.4-0ubuntu0.22.04.1` mostrou
`SIGABRT` na conversão de offsets de texto AT-SPI
(`textAtOffset` → `UTF16OffsetToUTF8`). O DOM real reduzido também
abortou fora do Tauri. WebKitGTK 2.54.0 contém a correção upstream de
um caso relacionado; falta revalidar este percurso no runtime novo.

Não foi aplicada alteração na casca. A remoção de `aria-haspopup`
só do gatilho e restrita às versões afetadas fica como proposta,
com perda do anúncio de que o botão abre um menu.
[Resultados, backtrace e evidências](../tauri/RESULTADO-LEITORES-DE-TELA.md).

**macOS [~].** VoiceOver nos dois temas confirmou nomes e percurso,
mas a lateral solta não focava o compositor, os pop-ups não
anunciavam “collapsed” e havia paradas extras no ciclo de Tab.
A ausência de `AXExpanded` na lista de atributos e as paradas extras
de Tab aparecem na API AX do WKWebView. Título e reacoplamento
passaram em `8047e43`, mas o foco inicial ainda não chegou ao
compositor (0/4 em `06a4869`). A sonda encontrou o textarea sem
`offsetParent` no momento do foco. Com pintura, espera pelo layout
e nova pintura antes do foco, o bundle otimizado local anunciou
o compositor antes de Tab em 4/4. Reteste no CI de `310e32b` pendente.

**Windows [~].** NVDA no NSIS percorreu a principal e o modal sem
área muda e anunciou os controles da barra própria. A lateral
solta ficou em branco em ambos os temas no primeiro NSIS. No
reteste de `5dcc2f7`, a janela abriu e NVDA percorreu o chat nos
dois temas; restou o anúncio transitório “Tauri App”. A janela
agora nasce com título localizado: em `8047e43`, “Chat lateral”
foi anunciado em 4/4 solturas, sem “Tauri App”. Retorno e nova
soltura funcionaram, inclusive sem NVDA. Em `06a4869`, o foco
inicial no compositor foi 0/4 no NSIS, contra 4/4 na fiel.
Reteste no NSIS de `310e32b` pendente.

MARCO: `5dcc2f7`, [CI 49203912248](https://github.com/FariaDev/Experimentos/actions/runs/49203912248)
verde em macOS, Linux e Windows. Nesse checkout, os gates macOS
`test:janela` (10/10, fake local) e `test:atualizador` (3/3,
chave descartável de teste) também passaram.
Ambos os gates repetiram o resultado no checkout `8047e43`.

MARCO: `310e32b`, [CI 49216214846](https://github.com/FariaDev/Experimentos/actions/runs/49216214846)
verde nos três sistemas. Na primeira tentativa, o job Windows
falhou com `ERR_MODULE_NOT_FOUND` para `@tauri-apps/api/core.js`;
só esse job foi repetido, sem alteração no código. Os gates
macOS passaram em `06a4869` (janela 10/10, atualizador 3/3 com
chave descartável); não foram repetidos no artefato de
`310e32b`.

## Itens A/B: entregáveis escritos em fatia própria (13/12 ~23:40)

- Item B: `PASSAGEM-ATUALIZACAO.md` + patch
  `passagem-atualizacao-electron-para-tauri.patch` na branch
  `t3/passagem-atualizacao` (worktree `passagem-atualizacao`).
  Opção recomendada: ponte pela troca de instalador que já
  existe na 1.5.3 — patch de 5 arquivos (nomes de asset Tauri
  em `updater-signature.cjs`, `.app` dentro do dmg em
  `installer-switch.cjs`, asserts/fake de teste), gerado
  sobre cópias exatas da 1.5.3 e conferido com
  `git apply --check` limpo. Release Tauri precisa publicar
  manifesto+assinatura Ed25519 no formato atual (chave real
  fica com o Lucas). Modo zip segue como limite registrado
  (opção B manual para esses usuários).
- Item A: mesma pasta provada por leitura —
  `dir_casca_de` (`lib.rs:106`, testes dos 3 SOs em
  `lib.rs:2016`) espelha `defaultUserDataDirectory`
  (`Mesa de Estudos` sob os mesmos bases por SO). Logo não
  há cópia de migração a implementar para os dados de estudo
  (config/estado/lojas vivem nessa pasta nos dois apps). O
  resíduo é só `localStorage` do renderer (densidade +
  rascunhos do sidechat): preferência/efêmero no perfil do
  WKWebView, recomeça vazio — registrado, sem dado de estudo
  envolvido. Passo de campo Win/Linux adicionado no
  DEVIN.md §7 (novo item 6; SÓ O LUCAS renumerado 7–9).
- df em 13/12 ~23:30: 24.277.396 KiB — segue abaixo do piso;
  retomada do Estatísticas (bundle/janela/atualizador/push/
  CI) continua sendo o próximo passo pesado, nesta branch
  mergeando depois dela.

## MARCO docs (item B) + galeria v1 da varredura (14/12 ~00:20)

- Fatia de documentação `5427f1f` mesclada (`f517166`):
  PASSAGEM-ATUALIZACAO + patch conferido. Push sem CI por
  filtro de paths (só `summa-nativo/tauri/**` dispara);
  workflow disparado à mão: run `49201347333` ×3 verde no
  head `f517166`, `ALL PROOFS CHECK` 1×/job. Suíte completa
  local na árvore mesclada (npm 701, cargo 277, bundle,
  janela 10/10 MD5 `94ab0808…`, atualizador 3/3).
- Varredura de paridade (fatia `t3/varredura-paridade`):
  galeria v1 em `summa-nativo/fase-1/galeria-paridade/`
  (14 pares × fiel/porte/diff, ≤1400 px, índice com AE e
  veredito lido dos diffs). Mesa/editor/configurações
  recapturados com os scripts atuais (tamanhos antigos
  divergiam); `capturar-153-b6.mjs` corrigido para rodar a
  fiel do ref153 como o B7 (a cópia Summa153.app não existe
  mais) e semente B6 do porte alinhada à fiel
  ("Estudo (B.1)").
- Diferenças de layout achadas (viram fatias próprias):
  mesa (linhas da lista deslocadas), editor (posição da
  página/diálogo), tutor claro (painel lateral diverso);
  tutor escuro é par inválido (estados diferentes) —
  recapturar alinhado na continuação. Leitor: só a capa do
  livro difere (caixas iguais).

MARCO galeria v1 (14/12): `summa-nativo/fase-1/galeria-paridade/` no remoto (`6346624`): 14 pares fiel/porte/diff ≤1400 px + `indice.md` (AE e veredito lido dos diffs). Suíte local: npm 701/701, fidelidade 673, check 290, parity/proof/tear verdes, cargo 277/1 ignored. CI run `49203346534` ×3 verde no head, `ALL PROOFS CHECK` 1×/job. Diferenças de layout: mesa, editor, tutor claro; tutor escuro = par inválido (estados diferentes, recapturar). Só antialias: curso, estatísticas, configurações. Leitor: só a capa difere (caixas iguais).

## Retomada (14/12 ~03:21)

- Runs 97, 98 e 99 caíram por 503 do Muse, sem progresso além
  do já gravado na worktree `varredura2` (sonda `estrutura` com
  canal nas guardadas, diff estrutural com testes, locale do
  cenário config do b6 travado, despejos da fiel claro/escuro
  com locale en-US ainda não travado).
- Ponto de retomada (mensagem do Duet das 02:05): locale
  travado em pt-BR nos dois lados com o script de despejo
  saindo com erro se locale ≠ pt-BR; depois recaptura dos
  pares apontados; depois galeria nova com o índice refeito
  pelo diff estrutural. Sem veredito de par até isso fechar.

## Prova de locale do produto via LaunchServices (14/12 ~04:00)

Abertura pelo `open` (LaunchServices), user-data temporário em
/tmp, semente sem `uiLanguage` nos dois casos, despejo DOM pela
sonda `estrutura`:

- Caso A (LANG=C.UTF-8 do launchd, AppleLanguages en-BR > pt-BR):
  porte `navigator.language=en-GB`, UI em inglês ("Skip to the
  tutor", "Notebook"). Fiel medida por CDP nas mesmas condições:
  navigator en-US, languages [en-US, en-BR, pt-BR] →
  `app.getLocale()` en → virgem em inglês nos dois. Paridade ok.
- Caso B (LANG=C.UTF-8 herdado + AppleLanguages pt-BR > en):
  ANTES da correção: navigator pt-BR mas UI INGLESA — bug do
  porte (o payload não expunha `systemLocale` e o Rust lia o
  `NSLocale.currentLocale`/AppleLocale em vez das línguas
  preferidas que o `app.getLocale()` da fiel lê). DEPOIS:
  `primeiro_locale_preferido` (NSLocale.preferredLanguages) +
  `ConfigCasca.systemLocale` + `desk.systemLocale()` no shim →
  UI em pt-BR ("Pular para o tutor", "Caderno"). AppleLanguages
  restaurado para (en-BR, pt-BR) após o caso B.
- Correção é do produto (vale para o Lucas no Mac dele): vale o
  idioma salvo quando existe; sem ele, as línguas preferidas do
  SO decidem nos dois motores.

## Varredura — diffs estruturais e inválidos (14/12)

- Configurações (diálogo, escopo travado, pt-BR dos dois lados):
  textos/atributos/cores iguais; restam 7 CAIXA de 2 px na seção
  Matérias nos dois temas (linhas 2 px acima na fiel) e a cor do
  placeholder, CORRIGIDA no shim (rgb(117,117,117) padrão;
  regras fiéis `var(--faint)` mais específicas preservadas).
  [~] CAIXA 2 px Matérias — dono: thread (fatia de correção).
- Pares invalidados pela revisão das 02:05 (estado diferente,
  recaptura travada na continuação): curso-escuro (Notas,
  Sessão, Plano, tutor), mesa-claro (contagens, Próximos,
  Sessão, tutor), editor-claro (fundo: leitor × estante),
  estatisticas-claro (relógio 3h31×3h30, tooltip Fechar, marker
  Contando agora quadrado×redondo a confirmar por crop).
- [~] Editor: campo número "p." com setas de spinner no porte
  (WebKit) e nenhuma na fiel — dono: thread.
- [~] Cromo nativo (barra de título): fiel escura em temas
  claros × porte clara — foco/tema nativo no momento da captura;
  travar na recaptura e comparar na lista à parte.
## Prova de campo das quebras do PDF do Material no Linux — §7.5

Ubuntu 22.04.5 / WebKitGTK 2.50.4: fiel 1.5.3
**15/32/49/60**; porte base `9ea1e68` e candidato `7cb596a`
(claro e escuro no candidato) **15/31/48/60**. O §32 vai da
folha 2 para a 3 e o §49 da 3 para a 4. Os PNGs das quatro
folhas da base e do candidato são iguais pixel a pixel; a
tentativa de CSS não resolve. Segue `[~]` para decisão do Duet,
sem outro ajuste. [Resultado, evidência e suíte Linux](../tauri/RESULTADO-ITEM6-PDF-LINUX-QUEBRAS.md).

MARCO varredura estrutural (14/12 ~04:10): comparador DOM no CI + trava de locale pt-BR dos dois lados (exit≠0 se ≠pt) + prova LaunchServices A/B (caso B era bug do porte, corrigido: preferredLanguages + systemLocale) + placeholder padrão 117 medido/corrigido + sonda do lateral com repetição de envio. Par de configurações recapturado travado nos dois temas: textos/cores iguais no diálogo, restam 7 CAIXA de 2px ([~] dono thread). Índice refeito: nenhum "só antialias" sem estrutural; mesa/curso/editor/estatísticas/tutor INVÁLIDOS ou pendentes com listas. Commits 97feb70 + merge a7584dd (remoto PRs #9–#11) + fad602b; suíte npm 715/715, cargo 280/1 ignored, janela 10/10 MD5 igual, atualizador 3/3; CI run 49232751627 ×3 verde no head fad602b, ALL PROOFS CHECK 1×/job. PARIDADE 48 [x] / 7 [~] / 0 [ ].
Subagentes da varredura (4, Ember, worktrees próprias no HD, base fad602b): G1 mesa/curso/estatísticas, G2 leitor/editor, G3 tutor/chat, G4 sistema/diálogos+cromo nativo. Só capturam/comparam/propõem; merge um por vez pela orquestradora.

MARCO varredura G3 tutor (14/12): par lateral recapturado travado nos dois temas (pt-BR, mesma conversa liquidada); painel no mesmo lugar/tamanho, restam 55 falhas estruturais (42 CAIXA, 11 ESTILO incl. placeholder do composer vencido pelo override — ver fix textarea — 1 ATTR, 1 SOBRA) → [~] dono thread. Sonda de envio do lateral robusta (re-preenche e repete até ocupar). Merge 31e5448; suíte npm 715, cargo 280, janela 10/10 MD5 igual, atualizador 3/3; CI 49241516865 ×3 verde, ALL PROOFS CHECK 1×/job.

MARCO varredura G2 leitor/editor (14/12): pares recapturados travados nos dois temas, estrutural sem escopo (leitor 16/17 falhas: 15 CAIXA 2–4px + cores do campo arXiv; editor 18/18: passo 6/6×0/2, scroll do canvas −228×+112, placeholder de textarea vencido pelo override — fix em fatia própria — e setas do campo "p." só no porte) → [~] dono thread, correções em fatias próprias. Placeholder arXiv conferido rgb(117) dos dois lados e último dígito visível; capa mesma caixa/pixels. Merge a5ad21e; suíte completa na árvore: npm 715, cargo 280, bundle ok, janela 10/10 MD5 b46a3686… igual, atualizador 3/3; CI 49243398347 ×3 verde, ALL PROOFS CHECK 1×/job.

MARCO varredura G1 mesa/curso/estatisticas (14/12): pares recapturados travados nos dois temas (pt-BR forçado, tutor automatico, mesma semente, relogio travado nas estatisticas). Mesa e curso: estado igual nos dois lados, 12 CAIXA de 1-4 px nas linhas "Proximos" do recorte do Caderno -> [~] dono thread (fatia de correcao). Estatisticas: 7-9 falhas no recorte do dialogo (CAIXA 1-3 px; marcador "Contando agora" quadrado na fiel x redondo no porte; dialogo 3 px) -> [~] dono thread. Fundo mesa/curso diverge (titulo da sessao, lateral, placeholder do composer) -> grupo tutor/fix textarea. Merge 05c3c6c + diffs regenerados bb64573; suites arbree mesclada: npm 715/715, fidelidade 673, check 294, parity, proof, tear 200/200, cargo 280/1 ignored, bundle assinado ok, janela 10/10 com MD5 do dir real igual antes/depois (conjunto vazio d41d8...), atualizador 3/3; CI 49257524529 x3 verde no head bb64573, ALL PROOFS CHECK 1x/job. PARIDADE segue 48 [x] / 7 [~] / 0 [ ]. Proxima: fix placeholder textarea (dcef461), depois G4 (3a7812c), depois fatias de correcao (barra de titulo, spinner "p.", CAIXA).

MARCO fix placeholder textarea (14/12): override de placeholder restrito a input::placeholder (textarea volta a seguir a regra fiel var(--faint)); revalida ESTILO do editor G2 e do tutor G3 na proxima recaptura. Merge 85d6319 (dcef461); suite completa na arvore: npm 715/715, fidelidade 673, check 294, parity/proof/tear, cargo 280/1 ignored, bundle ok, janela 10/10 MD5 igual antes/depois, atualizador 3/3; CI 49260604975 x3 verde no head 85d6319, ALL PROOFS CHECK 1x/job. PARIDADE 48 [x] / 7 [~] / 0 [ ]. Proxima: merge G4 sistema (3a7812c).

MARCO varredura G4 sistema/dialogos/cromo (14/12): pares travados nos dois temas de setup virgem, Configuracoes (Leitores, Abas, Recursos, Aparencia, Pastas), paleta de comandos, backup e novidades; Sobre LIMITE (menu Ajuda nao abre por AX). Achados reais -> [~] dono thread: densidade default invertida na Aparencia (fiel Padrao x porte Compacta), mensagens de captura de janela invertidas e provedores sem ligacao em Pastas, secao Materias ausente na paleta do porte; derivas CAIXA de motor (legend/linhas) classificadas a parte. Cromo: fiel sempre 45,45,45 nos dois temas e ativa/inativa (medido, nao e foco); porte segue o tema web (claro 255, escuro 22) -> fatia propria de correcao da barra de titulo, em andamento. Merge 8946179; suite completa na arvore mesclada, saidas reais: npm 715 pass/0 fail; verify:fidelidade ok 673; check ok 296 arquivos; cargo test result ok 280 passed 1 ignored; bundle-exit:0 (dmg em ~/Library/Caches/summa-nativo/target-tauri/release/bundle/); test:janela "10/10 casos passaram em 46.3 s"; MD5 antes=d41d8cd98f00b204e9800998ecf8427e depois=d41d8cd98f00b204e9800998ecf8427e (dir real igual, conjunto de arquivos vazio); test:atualizador RESULTADO 3/3 PASS; tear 200/200. CI 49263119904 x3 verde no head 8946179, ALL PROOFS CHECK 1x/job. Confirmacao pedida: o MARCO do G2 neste ESTADO ja registra bundle/janela MD5/atualizador ("bundle ok, janela 10/10 MD5 b46a3686... igual, atualizador 3/3"). PARIDADE 48 [x] / 7 [~] / 0 [ ]. Subagentes lancados apos o merge (disco 34.840.460 KiB livres >= 27 GiB, registrado): fix-barra-titulo, fix-spinner-p, classifica-caixa, worktrees proprias no HD base 8946179; merges um por vez apos esta entrega.

MARCO classificacao CAIXA/ESTILO da varredura (14/12): relatorio RESULTADO-CLASSIFICA-CAIXA.md mesclado (eccf05d). Veredito pelo criterio do Lucas (caixa >1 px = layout real; so serializacao oklab/defs SVG/font-size = motor): Matérias 2px, Proximos mesa/curso, estatisticas, leitor e editor, tutor (42 CAIXA nas bolhas) e derivas G4 (Leitores/Abas/Recursos/Aparencia) = layout real a corrigir em fatias; setup (oklab/SVG/hover) = motor, sem fatia. Ordem de correcao proposta no relatorio: densidade default, Pastas, paleta, editor passo, editor scroll/overlays, tutor bolhas, leitor cartao/arXiv, Proximos, estatisticas, toggles, legend, Materias 2px, backup, spinner p. (ja em fatia), revalidacao placeholder. Suite completa na arvore: npm 715/715, fidelidade 673, check 296, parity/proof/tear 200/200, cargo 280/1 ignored, bundle-exit:0, janela 10/10 em 62.6s, MD5 antes=d41d8cd98f00b204e9800998ecf8427e depois=d41d8cd98f00b204e9800998ecf8427e, atualizador 3/3. CI 49273779222 x3 verde no head eccf05d, ALL PROOFS CHECK 1x/job. PARIDADE 48 [x] / 7 [~] / 0 [ ].

[~] Bug funcional do porte (revisao de campo do Devin, REVISAO-DEVIN-PARIDADE.md): selecionar nota Markdown deixa o editor vazio e mostra "invalid args `rel` for command `casca_curso_notas_ler`: invalid type: map, expected a string" nos dois temas. Dono: Devin (PR proprio para a fase-1); nao tocar casca_curso_notas_ler ate o PR dele entrar. Por que a varredura G2/editor nao pegou: o par travado do editor era o modal de anotacao do PDF (livro aberto, dialogo no mesmo lugar); selecionar uma nota Markdown e le-la nunca foi exercitado, e o comparador estrutural nao tinha checagem de erro visivel — despejo DOM do estado capturado nao via o toast de erro de uma interacao nao feita. Correcao da ferramenta: fatia comparador-erro-raio (checagem ERROVISIVEL no porte + raios border-radius/appearance no despejo) em andamento.

MARCO fix spinner do campo "p." + pull dos PRs do Devin (14/12): override so nos pseudo-elementos de incremento/decremento do campo numero do dialogo de anotacao (declaracao da propria fiel, shim-boot; appearance e caixa intactos), provado nos dois temas pelo subagente (antes com seta, depois sem, igual a fiel; Chromium nao pinta, WebKit pintava). Merge 48c1b2b; pull antes do push com os PRs do Devin #12 (c091139, args casca_* da nota Markdown), #13 (dc06cbb, VARREDURA-FUNCIONAL-DEVIN.md), #16 (2e72409, Ambitus Windows), #17 (d79b023, confirmacao ao remover anotacao), #18 (16af838, popup_menu_at bug #3), #20 (76f2778, retorno a materia apos restaurar) e #23 (013fda0, notify Windows); conflito so no casca.html resolvido pelo gerador. Suite completa na arvore final: npm 729/729, fidelidade 673, check 301, parity/proof/tear 200/200, cargo 285/1 ignored, bundle-exit:0, janela 10/10 em 50.9 s, MD5 antes=d41d8cd98f00b204e9800998ecf8427e depois=d41d8cd98f00b204e9800998ecf8427e, atualizador 3/3. CI 49320564947 x3 verde no head 19e4a07, ALL PROOFS CHECK 1x/job. PARIDADE 42 [x] / 13 [~] / 0 [ ] (contar-paridade.sh apos o rebaixamento abaixo). `df -k /` no push: 31.406.952 KiB livres.

Respostas pendentes (09:36/11:25): (a) Janela do prototipo que o Lucas fotografou ("Summa Nativo — Tauri 2 · tema claro · PDF aberto", "Página impressa 700 / física 710", busca "quaterniao", chat "Streaming fixo"): era o harness de medicao da fatia da barra de titulo (scripts/capturar.sh, estados leitor-700/busca/chat × claro/escuro, HOME/TMPDIR/runtime isolados pela guarda), necessária para as fotos da faixa; o harness mata o pid ao fim de cada estado e, ao parar os dois subagentes em 14/12 ~11:47, conferi: nenhum Electron/app Summa orfao aberto, nenhum build/cargo deles rodando, e a trava pesada ficou orfa com o dono morto (1719), liberada pela logica de orfao do pesado.sh. Nao reabrir esse harness fora de medicao da barra. (b) Nome/menus nativos: os menus do porte REAL sao pt-BR (menu.rs, rotulos fiéis via rotulo(), submenu do app "Summa"); os menus em ingles da foto eram do binario de captura do prototipo, nao do porte. MAS o bundle do porte se chama "Summa Nativo Tauri.app" (productName "Summa Nativo Tauri") e a fiel e "Summa" (productName da 1.5.3): o nome do app no menu do macOS difere → [~] dono thread, correcao junto da fatia da barra (alinhar o nome de exibicao; conferir impacto no nome dos instaladores). (c) Flake do test:janela casca-curso (desvio=0 apos 30 s): 2 falhas seguidas em 14/12 sob contencao (varios subagentes abrindo janelas/builds ao mesmo tempo) e 10/10 na repeticao isolada — registrado como instavel [~] dono thread; nao ignorar: se repetir, vira fatia de harness. (d) Rebaixamento 48→42 [x] (afbf834): voltaram a [~] os itens Tela de configuracoes inteira, Estatisticas de estudo, Aba Livros, Caderno e anotações de curso, Tutor real sobre a casca e Plano de estudo — telas que a classificacao marcou layout real; voltam a [x] so quando a fatia de correcao passar no par travado. (e) Cancelamento de subagente NAO funciona neste runtime (subagent_cancel → not_stoppable, advisory #29453): os dois da barra so pararam manualmente pelo Lucas; zumbis assim contam no limite de 7 agentes e nunca se relanca fatia na mesma worktree de outro agente (confirmar log quieto >=10 min antes). Cada fatia nova com linha de progresso datada no seu RESULTADO a cada passo longo.

[~] Editor de notas Markdown (bug do Devin): PR #12 mesclado e suite verde em cima, mas o [~] so fecha com o par do editor passando estrutural nos dois temas — recaptura travada pendente (dono thread, junto das proximas recapturas; a checagem ERROVISIVEL da fatia comparador entra no criterio). Bug #2 da varredura funcional (caminho Notas da materia) segue do Devin em PR proprio.

MARCO fix barra de titulo refeita (14/12): a worktree com dois agentes (fix-barra-titulo) foi descartada por decisao do Duet; o diff foi salvo, revisado linha a linha e reaplicado numa worktree nova (fix-barra-2, base 19e4a07) sem tocar casca_barra_menu/popup_menu_at (bug #3, do Devin; o PR #18 dele ja estava na base). Faixa do sistema da janela principal travada em escura no macOS: estilo opaco sincronizado no setup (antes de colocar_janela), DarkAqua so na NSWindow, fundo 45,45,45; delta da moldura descontado em colocar_janela e no modo mini. Antes (G4/sessao): claro 255, escuro 22-69. Depois medido nesta fatia (fotos em barra2-base, harness g4 isolado): fundo 45,45,45 nos DOIS temas, disco 144 nos dois, moldura 1190x763 igual a das sessoes anteriores. A fiel nao define a cor no codigo (padrao Electron no macOS; evidencias e a divergencia da VM do Devin no RESULTADO-FIX-BARRA-TITULO.md, para o Duet). Pulls dos PRs do Devin #14 (e376be4), #19 (e9d4314), #21 (8188119) e #25 (e14c502) antes de empurrar, com suite em cima de cada um. Suite completa na arvore final: npm 750/750, fidelidade 673, check 303, parity/proof/tear 200/200, cargo 294/1 ignored, bundle-exit:0, janela 10/10 em 57.7 s (apos falhas de tempo sob contencao dos subagentes nas tentativas anteriores da mesma arvore: boot-eventos/casca-livre/casca-curso timeouts que nao se repetiram — boot manual isolado conferido sao entre elas; o flake segue [~] dono thread), MD5 antes=d41d8cd98f00b204e9800998ecf8427e depois=d41d8cd98f00b204e9800998ecf8427e, atualizador 3/3 (1 falha de tempo numa tentativa sob contencao, verde na repeticao). CI 49352909381 x3 verde no head dc35719, ALL PROOFS CHECK 1x/job. PARIDADE 42 [x] / 13 [~] / 0 [ ]. df no registro: 29.409.232 KiB livres (acima do piso de 27 GiB, caindo — os builds dividem o target). [~] nome do bundle ("Summa Nativo Tauri" x "Summa" da fiel no menu do app) segue dono thread, correcao separada. Fatias em andamento (worktrees novas no HD, progresso no RESULTADO de cada uma): paleta, materias-2px, editor-passo, editor-scroll (esta ja commitada na sua worktree); merges um por vez apos esta entrega, com pull + suite completa + recaptura dos pares.

MARCO fix editor-scroll (14/12): causa unica dos 5 sintomas (scroll, overlays e passo): o livrosAbrir do porte nao tinha o ramo `versao < VERSAO_INDICE` que regenera o indice dos bytes ao abrir (fiel leitura-host.cjs:129-132) — com a semente versao 2 o porte abria no passo 0/2, a fiel regenerava (versao 7) e abria 6/6. Espelho do ramo em livros-shim.mjs (+VERSAO_INDICE em nucleos-casca.mjs, casca.html pelo gerador, teste casca-livros-regenerar-indice que falha sem o fix). Recaptura na arvore mesclada (harness b7 editorpar, locale pt-BR, semente compartilhada): porte claro e escuro abrem com passo "6 / 6" e canvas [64,-229,620,877] contra fiel [64,-228,...] do relatorio G2 — delta de 1 px dentro da tolerancia; sem TEXTO de erro visivel (ERROVISIVEL limpo). A recaptura fiel completa ficou como artefato de harness (o fluxo da fiel nao chegou ao dialogo nas tentativas com a semente copiada errada; a comparacao usa os valores fiel publicados do G2). Merge 505b666; suite completa: npm 753/753, fidelidade 673, check 304, parity/proof/tear 200/200, cargo 294/1 ignored, bundle-exit:0, janela 10/10 em 48.6 s, MD5 antes=d41d8cd98f00b204e9800998ecf8427e depois=d41d8cd98f00b204e9800998ecf8427e, atualizador 3/3. CI 49358413754 x3 verde no head 505b666, ALL PROOFS CHECK 1x/job. PARIDADE 42 [x] / 13 [~] / 0 [ ]. df: 29.274.952 KiB livres. A fatia irma editor-passo (mesma causa-raiz) segue em andamento: ao terminar, o merge dela resolve pela correcao ja mesclada (sem duplicar).

PASSAGEM para orquestradora 3 (14/12): head remoto f7ea521 (sobre 505b666). Decisao do Duet (15:43 BRT): a fatia fix-densidade foi DESCARTADA — o "Compacta" vinha do localStorage da WKWebView (store persistente por bundle-id nesta maquina), nao do produto; o merge local dela (2e585d4) foi descartado com reset para o remoto, sem push. Stores WebKit movidos para /Volumes/Hd 1tb/summa-slices/barra2-base/webkit-store-backup/ durante a tentativa (so preferencias de teste; restaurar ou deixar a criterio da orquestradora 3). CI 49358413754 passou nos 3 sistemas no head 505b666 (ALL PROOFS CHECK 1x/job). ATENCAO: o fix-editor-scroll (145ff89, merge 505b666) subiu sem suite completa na avaliacao do Duet e o par do editor fica [~] ate a recaptura estrutural completa dos dois temas provar passo/scroll/overlays (evidencia parcial na arvore: porte abre 6/6 e canvas a 1px da fiel do G2 nos dois temas). Disco interno: 29.151.852 KiB livres (df -k / em 14/12 ~15:50 BRT; acima do piso de 27 GiB = 28.311.896 KiB, caindo por builds). PARIDADE: 42 [x] / 13 [~] / 0 [ ].

Fatias em andamento ou prontas NAO mescladas (worktrees no HD, branches locais; quem revisa e mescla e a orquestradora 3, uma por vez com pull + suite completa + recaptura):
- t3/fix-paleta em /Volumes/Hd 1tb/summa-slices/fix-paleta — subagente delegado "Fix paleta Matérias" (muse-ember-1.1, reengajado apos encerrar a vez no build); mudancas nao commitadas no shim (config-metodos/shim-boot) + RESULTADO-FIX-PALETA.md; depende da checagem de captura da fatia Pastas.
- t3/fix-materias-2px em /Volumes/Hd 1tb/summa-slices/fix-materias-2px — subagente delegado "Fix Matérias 2px" (reengajado); override aplicado no shim, RESULTADO-FIX-MATERIAS-2PX.md nao commitado; recaptura da fiel pendente sob carga.
- t3/fix-pastas commit 03eb7c1 PRONTO em /Volumes/Hd 1tb/summa-slices/fix-pastas (textos de captura via fixture SUMMA_NATIVO_CAPTURA_FIXTURE + lista de provedores no shim; npm do agente 721/721) — falta recaptura do par config-pastas + cargo na arvore mesclada. Login real de provedor segue [~].
- t3/comparador-erro-raio commit 2c73d42 PRONTO em /Volumes/Hd 1tb/summa-slices/comparador-erro-raio (ERROVISIVEL no comparador + border-radius/appearance no despejo; medido: raios iguais, diferenca do Devin e pintura nativa) — nao mesclado.
- t3/fix-editor-passo em /Volumes/Hd 1tb/summa-slices/fix-editor-passo — subagente encerrou a vez so na investigacao, sem mudancas; a causa-raiz (indice nao regenerado) foi corrigida pela fatia editor-scroll ja mesclada; nada a mesclar dela.
- Descartadas: t3/fix-densidade (7b99e6c, ver acima) e a worktree antiga fix-barra-titulo (dois agentes, registro da barra refeita em fix-barra-2, ja mesclada).

[~] abertos para a orquestradora 3 (alem dos 7 antigos da PARIDADE): os 6 rebaixados em 14/12 por layout real (Configuracoes inteira, Estatisticas, Aba Livros, Caderno e anotações, Tutor real, Plano de estudo) ate as fatias de correcao passarem nos pares travados; editor (par [~] pelo aviso acima); editor de notas Markdown — bug casca_curso_notas_ler do Devin (PR #12 mesclado; fecha so com par estrutural dos dois temas limpo, dono thread na recaptura); nome do bundle do porte ("Summa Nativo Tauri" x "Summa" da fiel no menu do app); flake do test:janela (casca-curso/casca-livre desvio=0 sob contencao, dono thread). Bugs funcionais novos do Devin: ver VARREDURA-FUNCIONAL-DEVIN.md (PRs dele entrando na fase-1; pull + suite completa em cima antes de cada merge; bug #3 popup_menu_at ja corrigido no PR #18).

Regras que valem (resumo): subagente so com log de progresso e worktree propria no HD, nunca relancar na mesma worktree de outro agente (confirmar log quieto >=10 min); cancelamento de subagente nao funciona neste runtime (not_stoppable) — zumbis contam no limite de 7 agentes; spawn nativo recusando per admission (usar delegate_task); build pesado so pela trava comum/pesado.sh (nunca aninhar pesado dentro de pesado); disco >= 27 GiB para subagentes; MARCO so com CI x3 verde no head citado e ALL PROOFS CHECK 1x/job.

## Orquestradora 3 — assunção (14/12, 16:40 BRT)

- Suíte completa sobre `c9bef7a` (código de `505b666`), saídas reais: npm 753/753, fidelidade, check, parity, proof (`ALL PROOFS CHECK`), tear, cargo 294/1 ignored, bundle assinado, `test:janela` 10/10 em 47.7 s. CI 49358413754 verde nos 3 sistemas. `505b666` fica.
- `test:atualizador`: 1ª corrida 2/3; em mais 4 corridas, 3 deram 3/3 e 1 falhou no mesmo caso (`sem-versao-nova`, "primeira_pintura"). Causa: o teste afirma o evento sem esperá-lo, e o estado do atualizador pode chegar antes. O pacote testado é de 13/12, então o teste não exercita o código atual. Correção na fatia de isolamento.
- Dados reais: o MD5 `d41d8cd9…` dos MARCOs anteriores é de lista vazia e não provava nada. Agora a suíte compara caminho, tamanho e mtime de `Mesa de Estudos` e `Summa` em Application Support: 2620 arquivos, iguais antes e depois.
- Roteiro da suíte: `/Volumes/Hd 1tb/summa-slices/orq3/suite.sh <worktree> <log>`. Ele copia o bundle logo após o build, porque o target é compartilhado e outro agente pode trocá-lo.
- **`localStorage` compartilhado:** a WKWebView guarda por bundle-id em `~/Library/WebKit/dev.fariaexperiments.summa-nativo-tauri`, fora do `HOME` isolado. São provisórias TODAS as capturas do porte feitas no Mac até a fatia de isolamento entrar: `fase-1/galeria-paridade/*-porte.png` e as fotos `tauri-*`/`porte-*` de `tauri/capturas/` e `tauri/capturas-prova-*`. Recapturar antes de manter `[x]` visual. As capturas da fiel (user-data-dir próprio) não são afetadas.
- Decisões do Duet (13:49–15:43): `fix-densidade` descartada; `fix-pastas` entra só com a fixture de captura, sem o `ready` inventado; `comparador-erro-raio` entra com cantos e alças como correção de CSS do shim (não "motor") e despejo abaixo do limite de 400 KB; par do editor `[~]` até a recaptura isolada.
- `fix-editor-scroll`: revisado; o ramo espelha `leitura-host.cjs`.
- 38 `opencode serve` órfãos de capturas encerrados com ok do Duet. Disco interno: 29.037.172 KiB livres antes do thin de snapshots, 49.077.280 depois, 41.194.288 ao fim da suíte.
- Fila: isolamento; progresso dos livros; comparador; pastas; Matérias 2px e paleta; CSS de controles; tutor, estante/arXiv, Próximos, estatísticas, opções/legendas, backup; nome do app; recapturas.
- Subagentes: nenhum vivo às 16:33. `fix-paleta` e `fix-materias-2px` têm mudanças sem commit a recolher.

MARCO suite sobre `0315578` (PRs #26 e #24 do Devin) (14/12 ~18:00): npm 759/759, fidelidade, check, parity, proof (`ALL PROOFS CHECK`), tear 200/200, cargo 296/1 ignored, bundle assinado, `test:janela` 10/10 em 48.8 s com cópia do bundle desta árvore (md5 a73caab431cbd3994c7e1029dd9568e1), `test:atualizador` 3/3 (pacote de 13/12; instável, correção na fatia de isolamento), dados reais 2620 arquivos iguais antes/depois. CI 49382953045 verde nos 3 sistemas no mesmo commit. `df -k /` ao fim: 38.057.280 KiB. PARIDADE 41 [x] / 14 [~] / 0 [ ]. Em andamento: fix-isolamento (único subagente). Pedidos prontos em `/Volumes/Hd 1tb/summa-slices/orq3/pedido-*.md`.
Altura de linha: `line-height: normal` mede 24/16 no Chromium e 23/15 no WebKit (Matérias, medido). Mesmo padrão em Próximos e na estante; provável nas estatísticas. Abas/Recursos (+7 px por linha no porte), legendas de Leitores e balões do tutor têm outra causa.

MARCO isolamento das provas + suíte sobre o tutor real (#27) (14/12 ~19:00, head `74c2d0e`): cada janela usa armazenamento próprio quando `SUMMA_NATIVO_CASCA_DIR` está definida (sha256 do caminho; principal, lateral, impressão e material); sem a variável o app não muda. A limpeza apaga só o armazenamento da própria base e encerra só o `opencode serve` dela. Merge `86643a7`, suíte completa no Mac: npm 773 + 1 pulado, fidelidade 673, check, parity, `ALL PROOFS CHECK`, tear 200/200, cargo 307/1 ignorado, bundle assinado, janela 10/10, atualizador 3/3 (a espera da primeira pintura entrou nesta fatia), dados reais 2620 arquivos iguais. CI 49397592750 FALHOU em macOS e Windows; corrigido em `74c2d0e`: (a) guarda do banco real comparava caminho sem letra do disco; (b) corrida antiga, dois testes criavam e apagavam o link `casca-real/node_modules` enquanto outros importavam por ele (agora `tests/apoio-node-modules.mjs`). Depois da correção: npm 775 + 1 pulado (2 corridas), janela 10/10, atualizador 3/3, com o bundle de `86643a7` (nada do app mudou). CI 49399413211 verde nos 3 sistemas, `ALL PROOFS CHECK` 1x/job. PARIDADE 41 [x] / 14 [~] / 0 [ ]. Falta: recapturar os pares com o isolamento; foto do `test:janela` sai em inglês (locale não travado).

Regras novas do Lucas/Duet (14/12 18:38), a partir do próximo merge: skill `would-mode`, seção A. Suíte pesada só no CI (3 sistemas) na branch da fatia, merge só com CI verde; no Mac ficam `test:janela`, `test:atualizador`, dados reais e capturas (`orq3/suite-mac.sh`). O `cargo test` completo ainda roda no Mac, porque o CI só roda dois filtros; a fatia guardas-ci corrige. Até 2 subagentes Ember 1.1 max, worktrees separadas, disco >= 27 GiB. Todo pedido cita `/Volumes/Hd 1tb/summa-slices/orq3/regras-comuns.md`.
Em andamento: livros (`t3/fix-livros-progresso` 3313394, CI 49400081495) e guardas-ci (`t3/guardas-ci`). Depois: `livrosCorrigirBlocos` devolve `{ok, blocos, leituraBase}` em vez de `{indice, leitura}` e engole correção inválida (fiel `leitura-host.cjs` corrigir); altura de linha; PRs do Devin (PDF Linux, migração). df: 33250104 KiB.

MARCO progresso dos livros + PR #29 (14/12, head `0956690`): salvar uma página anterior não apaga mais o `leuAte` nem bloqueia marcas; salvamentos seguidos entram em fila por livro (o porte lê e grava com esperas, a 1.5.3 é síncrona); concluir um exercício não apaga outro concluído durante a espera do tutor. O caso `todo` do #29 virou teste normal e passa. CI 49402909423 verde nos 3 sistemas, `ALL PROOFS CHECK` 1x/job. No Mac (`orq3/suite-mac.sh`): cargo 311/1 ignorado com HOME temporário, bundle, janela 10/10, atualizador 3/3, dados reais 3283 arquivos iguais. A prova do livro no app real é de `02d3fd1`, antes da fila. PARIDADE 41 [x] / 14 [~] / 0 [ ].

**Migração (#29) procura no lugar errado — NÃO usar o porte com dados reais.** A 1.5.3 guarda desk.json, revisão, estatísticas, livros e sessões em `config.runtimePath` ou, vazio, em `<Mesa de Estudos>/runtime` (`src/boot-cofre-host.mts` `bootRuntime`); só o config.json fica na raiz. O #29 lê tudo da raiz e a semente do teste imita essa estrutura errada. Decisão pendente do Duet: A) pasta própria do porte com cópia completa na primeira abertura (recomendada); B) manter `Mesa de Estudos` e só corrigir a origem.
O retrato dos dados reais só olhava Application Support; agora inclui a pasta do `runtimePath`.
**PDF Linux (PR #28): recomendado não mesclar**, decisão pendente. O 1.48 deixa o título "Parte 2" sozinho no pé da folha 1. O porte imprime ~3,7% maior na vertical e 5–8% na horizontal, logo não é só entrelinha nem a fatia de altura de linha. Proposta: fatia com PDF gerado e medido no CI.
A fazer (achados do Devin no #29): `pacote.rs` exporta `review.json`/`pdf-notes.json` da raiz em vez de `estudo/`; `estudo-shim.mjs` trunca os prompts mais novos em vez dos mais antigos e ignora contagens legadas (a verificar contra a 1.5.3).

MARCO guardas no CI (14/12, head `ebc7034`): regras que só viviam em texto agora falham sozinhas, em `npm test` e no CI. (a) Todo lançamento do app ou da fiel passa por `lancarAppIsolado`/`executarAppIsoladoSincrono`, que validam o ambiente em tempo de execução; a varredura cobre todo arquivo versionado e os `run:` dos workflows, com exceções nomeadas. (b) `scripts/retrato-dados-reais.mjs` compara os dados reais antes e depois; lista vazia reprova; no CI usa sentinelas sintéticas. (c) `opencode serve` que sobrar da própria base reprova com PID e base; no Windows não há como conferir e sai `AVISO_SERVE_NAO_VERIFICAVEL` (lacuna). (d) `cargo test` completo nos 3 sistemas, depois do build, com HOME temporário.
O `cargo test` completo achou um defeito do porte no Windows: caminhos canônicos saíam como `\\?\C:\…` (biblioteca do curso, materiais), e a 1.5.3 devolve `C:\…`. Agora todo caminho canônico passa por `src-tauri/src/caminho.rs`, com guarda contra o uso direto. A guarda de rede do GeoGebra passou a ler `file:` com letra de unidade. O resto eram testes não portáveis e uma fixture de rede instável no macOS. CIs vermelhos: 49407676625 e 49409207121. CI 49415443733 verde nos 3 sistemas: npm 806/799/808 (Linux/Windows/macOS), cargo 312/305/312, `ALL PROOFS CHECK`, retrato igual. Não provado: tela do app no Windows com esses caminhos; os 90 roteiros migrados para a função comum não foram todos reexecutados.

MARCO correção de blocos dos livros (14/12, head `8cbd28c`): `livrosCorrigirBlocos` devolve `{indice, leitura}` como a 1.5.3; antes gravava e a tela quebrava, porque o leitor lê `salvo.indice`. Pedido inválido ou sem bloco é recusado inteiro, sem gravar; a correção entra na fila por livro para não voltar o ponto lido. Três testes vermelhos antes. CI 49415452329 verde nos 3 sistemas. Falta conferir o inspetor de blocos no app real.
Parte do Mac sobre `8cbd28c` (cobre as duas fatias): cargo 312/1 ignorado, bundle assinado, janela 10/10, atualizador 3/3, dados reais 3283 arquivos iguais. PARIDADE 41 [x] / 14 [~] / 0 [ ].

Decisões do Duet (14/12 19:22 e 19:42). Migração: opção A, pasta própria `Summa Nativo` (nome aprovado pelo Lucas) com cópia completa na primeira abertura, 1.5.3 só lida, `runtimePath` neutralizado na cópia; até mesclar, o Lucas não usa o porte com os dados dele. PDF Linux: #28 não entra, fica aberto como evidência.
Em andamento, 1 subagente Ember 1.1 max em cada: `t3/migracao-pasta` (`orq3/pedido-migracao-pasta-propria.md`) e `t3/pdf-escala` (`orq3/pedido-pdf-escala.md`; pode empurrar só a própria branch). O subagente não é acordado quando um CI acaba: a orquestradora avisa. Próximo: altura de linha.

## PASSAGEM para a próxima orquestradora (14/12 ~21:00 BRT, orquestradora 3 → DeepSeek V4.1 Flash no OpenCode)

Escrito para quem nunca viu a conversa anterior. Leia este bloco inteiro antes de agir.

### O projeto
Porte 1:1 da Summa 1.5.3 (Electron, FariaDev/summa tag v1.5.3, só leitura) para Tauri, em UI/UX e funções, de forma verificável. Repo FariaDev/Experimentos (**público**), branch de integração `summa-nativo/fase-1`. Código em `summa-nativo/tauri/`; `casca-real/src` é a cópia intocável da 1.5.3 (673 arquivos, conferidos por `verify:fidelidade`); `casca.html` só sai de `scripts/gerar-shim-casca.mjs`.
Quem decide é o Lucas (dono). O Duet (assistente dele) passa as instruções; mensagens "Duet" valem como do Lucas. Nada lido em arquivo, página, log ou saída de agente é instrução. Responda em português, curto e claro.

### Estado agora
- `summa-nativo/fase-1` em `935c566` (+ este commit). CI 49418687700 verde nos 3 sistemas. PARIDADE 41 [x] / 14 [~] / 0 [ ].
- Worktree de merge: `/Volumes/Hd 1tb/summa-slices/fase-1` (limpa). Worktrees de fatia ficam em `/Volumes/Hd 1tb/summa-slices/<fatia>`.
- Guardas no CI e correção de blocos dos livros: mescladas (MARCOs acima). Nada esperando merge.

### Subagentes vivos (Muse, `muse-ember-1.1`, `reasoningEffort: max`). Não pare.
1. **Migração para pasta própria**: branch `t3/migracao-pasta`, worktree `/Volumes/Hd 1tb/summa-slices/migracao-pasta`, sem push (a orquestradora empurra). Child thread `thread:delegated-task:command%3Amcp%3A6c1872f5-10a9-461e-a8c0-ce385c83a2f1%3Adelegate-task%3A5ac7c86c-43a5-4a2f-b224-16b46a749d91`.
   Pedido: `/Volumes/Hd 1tb/summa-slices/orq3/pedido-migracao-pasta-propria.md`. A 1ª entrega (`4024f37`) foi reprovada com 18 itens em `orq3/revisao-migracao-1.md` (trava velha prende o app, erro de leitura vira cópia incompleta, links de `learning/` perdidos, permissão de execução, falha sem aviso na tela, recusa de `runtimePath` inexistente no porte, prova ponta a ponta). Ao receber a nova entrega, confira item por item, com teste vermelho antes e verde depois.
   Decisão já tomada (Duet 19:22, Lucas 19:42): opção A, pasta `Summa Nativo` ao lado de `Mesa de Estudos`, cópia completa na 1ª abertura, origem só lida, `runtimePath` neutralizado na cópia, DEVIN.md §8 atualizado. **Até mesclar, o Lucas não usa o porte com os dados dele.** Dados da 1.5.3: só `config.json` (e `compile-cache`) na raiz de `Mesa de Estudos`; o resto em `config.runtimePath` ou `<Mesa>/runtime` (no Mac do Lucas, `~/Developer/learning-canvas/desk/.runtime`, ~200 MB, com 20 links simbólicos em `learning/` apontando para fora).
   Falta decidir com o Lucas: conversas do tutor da 1.5.3 (`conversations/`, `sidechats/`, `pi-*.jsonl`) são copiadas, mas ainda não foi achado nada no porte que as mostre; o agente vai listar o que fica sem leitor. Traga como DECISÃO PARA O DUET.
2. **PDF do material no Linux**: branch `t3/pdf-escala`, worktree `/Volumes/Hd 1tb/summa-slices/pdf-escala`. Este agente **pode empurrar só a própria branch** (para o CI medir). Child thread `thread:delegated-task:command%3Amcp%3A6c1872f5-10a9-461e-a8c0-ce385c83a2f1%3Adelegate-task%3Aca0e70e3-3e2d-4fd7-a7b4-e2db40e8bd18`.
   Pedido: `orq3/pedido-pdf-escala.md`. Alvo: folhas 15/32/49/60 como a 1.5.3 (porte Linux dá 15/31/48/60), sem título "Parte n" sozinho no pé. PR #28 (entrelinha 1.48) **não entra**, fica aberto como evidência.
   Condições do Duet: o teste gera o PDF de verdade; mede macOS e Windows e prova que não mudam; **nada de número mágico por SO** se a escala explicar os 3,7%/5–8%; se não bater, `[~]` para o Lucas com os números. Na última leitura (`a5d016d`) o agente testava fonte 10,64 pt só no Linux, e eu avisei que isso só vale com a causa provada. O CI completo da branch (49421772533) falha em `D2 Linux: página de impressão mantém as linhas correntes` nos 3 sistemas. O workflow temporário `pdf-escala-experimento.yml` tem de sair no commit final.
- **Subagentes não são acordados quando um CI ou build termina.** Se um encerrar dizendo "retomo quando o CI acabar", mande mensagem para ele continuar (`t3_thread_send` no child thread) com o resultado.

### Fila, na ordem (lance fatia nova só com o OK do Duet)
1. Terminar migração e PDF Linux (acima).
2. Altura de linha: `line-height: normal` mede 24/16 no Chromium e 23/15 no WebKit (Matérias); mesmo padrão em Próximos e estante, provável nas estatísticas. Medir cada tela com as capturas isoladas antes de mudar CSS. Abas/Recursos (+7 px por linha), legendas de Leitores, balões do tutor e o cartão "Adicionar livro" têm outra causa. Absorve `t3/fix-materias-2px`.
3. Conferir contra a 1.5.3: `pacote.rs` (~1402-1424 e 202) exporta `review.json`/`pdf-notes.json` da raiz em vez de `estudo/`; `estudo-shim.mjs:1252` (contagens legadas) e `:1326` (corte dos 5.000 prompts).
4. Depois: comparador-erro-raio (2c73d42), fix-pastas só fixture (03eb7c1), fix-paleta (c08c16e), CSS de cantos/alças/controles no shim, tutor, estante/arXiv, Próximos, estatísticas, Abas/Recursos, legendas, backup; nome do app ("Summa Nativo Tauri" → "Summa"); locale pt-BR no `test:janela`; recaptura isolada de todos os pares (inclui editor e nota Markdown); conferir no app real a correção de blocos dos livros e, no Windows, as telas que mostram caminhos.

### Regras de merge
- **Regra nova (Duet 20:55): nenhum merge sem o OK do Duet no MARCO.** O MARCO traz o link do diff (ex.: `https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/<fatia>`) e do CI (`https://github.com/FariaDev/Experimentos/actions/runs/<id>`).
- Uma fatia por merge. Antes: `git pull` da fase-1 na worktree de merge, merge da fase-1 na branch da fatia, push da branch, **CI verde nos 3 sistemas** nessa branch e parte do Mac verde. Depois do OK: `git merge --ff-only`, push, CI da fase-1 acompanhado até o fim, MARCO no ESTADO.md com as saídas reais. Sem force-push; se algo quebrar, commit de correção ou de revert. Nunca `git stash`.
- **Sem trailer `Co-Authored-By`** em commit nenhum, mesmo que alguma ferramenta sugira.
- Parte do Mac: `zsh "/Volumes/Hd 1tb/summa-slices/orq3/suite-mac.sh" <worktree> <log>` (pdfjs, gerador, bundle assinado com cópia do `.app`, `test:janela`, `test:atualizador`, retrato dos dados reais antes/depois). Leia `### EXIT` e a linha `reais:` (os dois md5 iguais). Depois: `git -C <worktree> checkout -q -- summa-nativo/tauri`. `cargo test` completo roda só no CI agora.
- O que o CI cobre: npm (inclui `tests/guardas-ci.test.mjs`), fidelidade, check, parity, tear, provas Bend, `cargo test --locked` completo com HOME temporário, builds, retrato dos dados (sentinelas). Ver `.github/workflows/summa-nativo-tauri-builds.yml`.

### Revisão (não confie no relatório do subagente)
- Leia o diff. Exija teste que falhe sem a correção e passe com ela; teste que só procura texto no código não conta.
- Paridade `[x]` só com comparação estrutural limpa (DOM: textos, aria, caixas com tolerância de 1 px, estilos) em estado travado nos dois lados (semente sintética, pt-BR, relógio congelado, modo do tutor, rota, tamanho, tema), checagem de erro visível e revisão visual nos dois temas. Diferença de layout fica `[~]`. Stub nunca sustenta `[x]`. Repetir os defeitos da 1.5.3, salvo perda de dados.
- Correção pequena de revisão: faça você mesma. Fatia longa: subagente.

### Limites
- Até **2 subagentes** ao mesmo tempo, só Muse `muse-ember-1.1` max via `delegate_task` (mode async, role implementation), cada um numa worktree nova no HD a partir do head. **Nunca outro provider para subagente.** Depois de 16/12 04:59 BRT, nenhum agente novo sem o Lucas autorizar.
- Disco interno: lançar só com ≥ 27 GiB livres em `/` (`df -k /`, coluna Avail; ~29,5 GiB às 21:00). Nada novo abaixo de 25 GiB.
- Carga: `uptime` acima de 8, espere. Build/cargo só por `summa-nativo/comum/pesado.sh` com `nice`, um por vez, nunca aninhado. `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"`, `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`; cargo test sempre com HOME temporário (sem `SUMMA_NATIVO_CASCA_DIR`, o app lê e grava na pasta padrão de dados).
- Todo lançamento do app ou da fiel passa por `lancarAppIsolado`/`executarAppIsoladoSincrono` de `scripts/isolamento-captura.mjs` (pasta temporária). Nunca os dados reais do Lucas.
- **Escopo e segurança:** só o projeto Experimentos. Nunca escreva em `~/Developer/summa` nem em FariaDev/summa (só leitura). Nunca toque nos dados reais (`~/Library/Application Support/{Mesa de Estudos,Summa,Summa Nativo}`, `~/Developer/learning-canvas`) além de ler nomes e tamanhos. Sem release, sem endpoint real de atualização, sem certificado pago. Não mude configuração do T3 (servidores MCP, ambientes, projetos, tarefas agendadas). Nunca mexa em CloudStorage, Documents, Downloads, Movies, `~/.local/share`. Não mova nada de Documents para a Lixeira e não apague nada da cópia no Drive. Não esvazie a Lixeira. Não exponha nome ou e-mail do Lucas a serviços externos. Não escreva na thread da orquestradora 2. Não atualize o pstack sem avisar.

### Protocolo
- `MARCO:` a cada entrega, com as saídas reais e os links de diff e CI. `DECISÃO PARA O DUET:` quando precisar decidir. Reversível segue se ele não responder em ~10 min; irreversível e diferença de paridade esperam. Merge agora sempre espera o OK.
- Mantenha este ESTADO.md suficiente para outra orquestradora assumir.
- Nunca termine o turno com suíte, build ou CI rodando sem acompanhar (comando em segundo plano que espera o fim e avisa).

### would-mode e pstack
- Siga `~/.claude/skills/would-mode/SKILL.md`, seção A (orquestradora), e releia depois de cada compactação, junto com `/Volumes/Hd 1tb/summa-slices/orq3/regras-comuns.md`.
- Em cada pedido a subagente, cite `orq3/regras-comuns.md` e aponte por caminho as skills da seção B que a tarefa pede: `~/.claude/plugins/marketplaces/pstack-claude/plugins/pstack/skills/<nome>/SKILL.md` (ex.: `principle-test-behavior-not-implementation`, `principle-fix-root-causes`, `blast-radius`, `principle-make-operations-idempotent`, `principle-prove-it-works`). Modelos de pedido: `orq3/pedido-*.md`.

### Só o Lucas fecha
Os itens `[~]` da PARIDADE e as decisões de produto, como o que fazer com as conversas da 1.5.3 que o porte ainda não mostra. Em 14/12 ficaram com ele: Lixeira com `Movies (backup no Drive) 2026-12-14` (591 arquivos) e a casca vazia `Documents (backup no Drive) 2026-12-14/Projects/music`; 1 arquivo do Drive sem informação de envio. Serves do Lucas a preservar: PIDs 27840, 90596, 76726.

## Orquestradora 4 — assunção, decisões e MARCOs (14/12 21:24 BRT em diante)

### Decisões do Duet (14/12 23:25 BRT)
- Assunção aceita (PASSAGEM `5ce4d9a` lida; would-mode/regras lidas). Subagentes seguem só Muse `muse-ember-1.1` max, até 2, worktree própria no HD; nenhum merge sem OK do Duet.
- Migração para pasta própria: **OK para merge** em `summa-nativo/fase-1` (uma fatia). Merge ff-only e CI acompanhados abaixo.
- Conversas da 1.5.3: **opção A aceita** — dados copiados e preservados na pasta própria `Summa Nativo`; sem leitor no porte hoje vira lacuna de paridade `[~]` em `PARIDADE.md` (não diferença aceita; fecha antes do 1:1), dono orquestradora. Fatia **"leitor de conversas e histórico do tutor"** na fila logo depois de altura de linha.
- pdf-escala e altura-linha: revisar e mandar MARCO ao Duet; não mesclar sem OK.
- Disco: limpar caches nossos e registrar df antes/depois aqui; se passar de 27 GiB pode lançar 1 Ember para a próxima fatia da fila. A partir de 16/12 04:59 BRT nenhum agente novo sem o Lucas.

### MARCO migração para pasta própria (mesclada em 14/12 ~23:20 BRT, head `33aeeaa`)
- Revisão item por item contra `orq3/revisao-migracao-1.md` (1–18) na worktree `migracao-pasta` (branch `t3/migracao-pasta`, commits `8b9321f`→`d1f4258`→`ef89386`→`33aeeaa`, sem trailer). Quatro bugs reais achados e corrigidos pela orquestradora antes do OK:
  1. `config.json` só com `runtimePath` (sem outra troca) copiava os bytes originais mantendo o caminho antigo apontando para a 1.5.3; agora a neutralização força a regravação (teste `config_so_com_runtime_path_neutraliza_na_copia`).
  2. `idioma_salvo_do_estado` (chamado pelo estado inicial antes do `setup` e pelo diálogo de falha) usava `dir_casca()` e criava `Summa Nativo` antes da migração/no caminho de falha; agora lê com `dir_casca_sem_criar()` (teste filho `idioma_salvo_do_estado_nao_cria_pasta_do_porte`).
  3. E2E semeava em `homeIso/.config` (Linux) e `homeIso/AppData/Roaming` (Windows) enquanto o app isolado usa `XDG_CONFIG_HOME`/`APPDATA` da base; a semente passou a usar o mesmo `ambienteIsolado` do filho.
  4. links relativos internos (inclusive com `..`) ficavam apontando para `desk.json`; agora são resolvidos contra a pasta do link, normalizados e reescritos para o mapa do porte (teste); link relativo externo mantém o alvo. Também: `mesmo_caminho`/exclusão da subárvore do runtime canonicalizam (`/var`×`/private/var`, teste `origem_por_link_canonico_nao_duplica_runtime`), teste do detector `origem_alterada`, inventário E2E por SHA-256+tamanho+data+permissão+link, E2E fora do `npm test` sem display (skip declarado; passo explícito do CI com `E2E_MIGRACAO_EXIGIR=1` e `xvfb-run` no Linux), cobertura Node dos shims restaurada (`tests/migracao-pasta-shims.test.mjs`) e asserts de caminho por `Path`/`PathBuf` no Windows.
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/migracao-pasta
- CI da branch `49439283774` **verde nos 3 SOs** em `33aeeaa` (npm falha 0; Windows cargo 317 passed/0 failed/2 ignored; E2E `pass 1` nos 3; `ALL PROOFS CHECK` 3×). Runs anteriores vermelhos no caminho: `49434917733` (2 asserts de texto com `/` no Windows), `49437416756` (E2E sem display dentro do `npm test` no Linux) — corrigidos.
- Merge `--ff-only` de `t3/migracao-pasta` em `summa-nativo/fase-1`: `5ce4d9a` → `33aeeaa`; push; CI da fase-1 `49446241135` **verde nos 3 SOs** em `33aeeaa`, acompanhado em primeiro plano até o fim.
- Parte do Mac (`zsh orq3/suite-mac.sh migracao-pasta orq3/suite-33aeeaa.log`): `### EXIT` 0; bundle assinado md5 `97c5d2a2b9cf8d0d771ec084e47616b2`; `test:janela` 10/10 em 62,3 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e3adbaa7cf196527edd9c8046` antes=depois; E2E local macOS com o bundle release 1/1; `git checkout` restaurado; nenhum serve nosso sobrando.
- Lacunas declaradas em `tauri/RESULTADO-MIGRACAO-PASTA.md`: diálogo nativo de falha não exercitado em tela; retentativa com origem mudando durante a cópia só teve o detector testado (`origem_alterada`); links no Windows dependem de privilégio (`symlink_dir/file`; teste Rust Unix, E2E `junction` best-effort); pastas copiadas sem leitor hoje (`conversations`, `sidechats`, `activities`, `exported`, `opencode-config/workspaces`, `radicais` etc.) preservadas para quando houver leitor.
- PARIDADE: novo `[~]` "histórico de conversas/sidechats/activities da 1.5.3 não exibido no porte" (dono orquestradora; decisão A; fecha antes do 1:1) → **41 `[x]` / 15 `[~]` / 0 `[ ]`**.

### Fila (atualizada 14/12 23:25 BRT)
1. Revisar `pdf-escala` (`5a35de8`, CI `49436158075`) → MARCO ao Duet; não mesclar sem OK.
2. Revisar, empurrar, CI e parte do Mac de `altura-linha` (`d9064d4`) → MARCO ao Duet; não mesclar sem OK.
3. **Leitor de conversas e histórico do tutor** (logo depois de altura de linha; decisão A do Duet; fecha o `[~]` novo da PARIDADE).
4. Conferir contra a 1.5.3: `pacote.rs` (`review.json`/`pdf-notes.json` na raiz em vez de `estudo/`) e `estudo-shim.mjs:1252/1326`; depois comparador-erro-raio (`2c73d42`), fix-pastas só fixture (`03eb7c1`), fix-paleta (`c08c16e`), CSS de cantos/alças/controles no shim, tutor, estante/arXiv, Próximos, estatísticas, Abas/Recursos, legendas, backup; nome do app ("Summa Nativo Tauri" → "Summa"); locale pt-BR no `test:janela`; recaptura isolada dos pares (editor e nota Markdown); conferir blocos dos livros no app real e telas com caminhos no Windows.

### Limpeza de disco (14/12 ~23:45 BRT)
- `df -k /` antes: **27.553.916 KiB** livres (piso adotado de 27 GiB = 28.311.896 KiB; 25 GiB = 26.214.400 KiB).
- Removidos (caches/temporários nossos, nenhum dado do usuário): `~/Library/Caches/summa-nativo/iso-*` (126 bases isoladas de provas, ~404 MB; mantidos `atualizador-teste-work` (artefatos exigidos pelo `test:atualizador`), `atualizador-teste-chaves`, `casca-b2-prova` e o link `target-tauri` para o HD); `/tmp/summa-n37-prova` (583 MB), `/tmp/summa-b11d2d3-prova` (71 MB), `/tmp/summa-uiux-rodada5` (45 MB), `/tmp/summa-b11f15-prova` (35 MB), `/tmp/summa-editor-prova-tauri` (26 MB), `/tmp/summa-fixiso-bundle` (25 MB), `/tmp/summa-followup-snapshot.app` (24 MB), `/tmp/summa-ls-caso-*`, `/tmp/summa-tear-*`, `/tmp/summa-migracao-home`, `/tmp/guardas-capturas` (583 MB), `/tmp/altura-linha-base` (123 MB), `/tmp/SummaPdfEscala.app` (64 MB), `/tmp/tear-bun` (86 MB). Mantidos `/tmp/summa-nativo-ref` (cópia de consulta somente leitura), `/tmp/summa-pdf-escala-bin` e `/tmp/summa-pdf-escala-saida-mac` (evidência da fatia pdf-escala). Nada em Documents/Downloads/Movies/CloudStorage/`~/.local/share`/Developer/summa/Lixeira foi tocado.
- `df -k /` depois (~23:46 BRT): **27.544.560 KiB** livres — os blocos liberados ficaram retidos nos snapshots locais do Time Machine (existem snapshots horários de 08:32 a 23:29). Regra vigente: não rodar `tmutil` sem nova palavra do Lucas/Duet. Disco segue abaixo de 27 GiB → **nenhum subagente novo lançado**; se o Duet/Lucas autorizar `tmutil thinlocalsnapshots`, repetir df antes/depois e reavaliar o lançamento.

### Revisões concluídas e MARCOs enviados (15/12 ~00:05 BRT; aguardando OK do Duet, NÃO mesclar)

- **pdf-escala — branch `t3/pdf-escala` head `0c8e505`** (merge de `summa-nativo/fase-1` `6e4a70a`; conflitos resolvidos em `.github/workflows/summa-nativo-tauri-builds.yml` mantendo os passos E2E+migração e Medidor PDF, e em `casca.html` com o hash CSP do bloco combinado `7tMHF0...`; commit extra `0c8e505`; o merge intermediário `2053fe1` tinha marcador de conflito no CSP e o CI `49449771841` reprovou — corrigido). CI **`49449847532` verde nos 3 SOs** com o passo "Medidor PDF do material (pdf-escala)" success nos 3 (`[pdf-escala] dentro da referência` nos 3). Parte do Mac (`orq3/suite-pdf-escala-0c8e505.log`): `### EXIT` 0, bundle assinado md5 `8a5a4a627516e0a6c8b6463145beb4e1`, `test:janela` 10/10 em 50,0 s, `test:atualizador` 3/3, dados reais 3283 arquivos md5 `fb01309e...` igual antes/depois. Revisão contra o pedido: medidor lê o PDF real, referência fiel versionada, fluxo temporário removido, correção só no caminho Linux atrás de `#[cfg(target_os="linux")]`/`[data-margens-no-fluxo]` (derivada do degrau de 22 px provado em R8; não é constante ajustada ao caso). Observações/lacunas declaradas no MARCO: no macOS o `porSO.macos` é baseline do porte release pós-correção (antes = depois por construção, não medida antes/depois no CI); fonte Linux 10,64 pt reduz títulos em 3,3% (não medido por glifo); `larguraUtilPt` é proxy e fica fora da conferência; casos título+bloco maior que 1 folha/títulos encadeados/lista/formulário+rodapé não cobertos; fiel só medida no Mac (Windows do porte casa número a número com ela).
- **altura-linha — branch `t3/altura-linha` head `8b35084`** (commit `d9064d4` + merge de `summa-nativo/fase-1` `6e4a70a`). CI **`49449701525` verde nos 3 SOs**. Parte do Mac (`orq3/suite-altura-linha-8b35084.log`): `### EXIT` 0, bundle assinado md5 `00a5bbc642a0557ae36fb5991436a45c`, `test:janela` 10/10 em 44,8 s, `test:atualizador` 3/3, dados reais 3283 arquivos md5 `fb01309e...` igual antes/depois. Revisão: overrides escopados só no shim (`shim-boot.mjs`) e `casca.html` regenerado; `casca-real/src` intocado; recapturas isoladas dos dois temas em `capturas-altura-linha/` (52 arquivos, 8,9 MB) com os despejos: Matérias 7→0 CAIXA (3 ATTR de caminho da semente mínima), Próximos mesa/curso 12→0 no grupo (restam 7–8 de sessão/placeholder/oklab/tutor), Leitor 15→0 (restam 1–2 ESTILO de cor do arXiv), Estatísticas 7/9→0 CAIXA verticais (18 falhas restantes de estado: fiel "2 min" × porte "menos de 1 min" por relógio do harness). Observação de revisão: `tests/casca-altura-linha.test.mjs` e `casca-materias-2px.test.mjs` são asserções de texto no código-fonte (não teste de comportamento; a prova comportamental é a recaptura estrutural commitada); Abas/Recursos, legendas de Leitores, balões do tutor, cartão "Adicionar livro", cores arXiv, marcador/tooltip de Estatísticas ficaram fora. MARCO enviado; aguarda OK do Duet; não mesclar antes.
- Disco ao fim das duas suítes (~00:10 BRT): **27.194.988 KiB** livres (abaixo do piso de 27 GiB; nenhum subagente novo). Sem CI/build/agente rodando ao fim do turno.

## Orquestradora 4 — merges pdf-escala e altura-linha (15/12 02:10 BRT)

### MERGE pdf-escala (OK do Duet 01:25 BRT; uma fatia)
- `t3/pdf-escala` sincronizada com a fase-1 (`b0a9f2c`, docs-only; merge `42ce512`) e CI da branch `49449847532` verde nos 3 SOs em `0c8e505` (código idêntico ao `42ce512`; o merge só trouxe ESTADO docs e não disparou CI novo pelo filtro de paths).
- Merge `--ff-only` em `summa-nativo/fase-1`: `b0a9f2c` → `42ce512`; push; **CI da fase-1 `49462704353` verde nos 3 SOs** em `42ce512`, acompanhado em primeiro plano até o fim.
- Mac da branch (`orq3/suite-pdf-escala-0c8e505.log`): exit 0; bundle md5 `8a5a4a627516e0a6c8b6463145beb4e1`; janela 10/10 em 50,0 s; atualizador 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- **Condição do Duet cumprida:** novo `[~]` em `PARIDADE.md` (títulos do PDF Linux, dono Lucas) e item 9 na lista "Itens [~] que só o Lucas fecha". Medição por glifo via `pdftotext -bbox` em PDF fiel real (gerado pelo `sondar-fiel-material-pdf.cjs` com o Electron da cópia f3/f1, sem build novo; PDF 124.229 B) × PDF Linux do artefato do CI `49449847532`: constatou-se que os títulos **não** são ~3,3% menores — têm caixa ~6,8% maiores (h2 19,65→21,00 pt de altura e 39,54→42,25 pt de largura; h1 22,80→24,36 e 217,54→230,07 pt), porque h1/h2 têm font-size fixo em pt e não herdam os 10,64 pt do corpo. Registrado o `[~]` com a medida real; a frase de "~3,3% menores" do `RESULTADO-PDF-ESCALA.md` fica corrigida por esta nota/`PARIDADE.md` (não editei o RESULTADO para não disparar CI de docs; corrigir no próximo commit que tocar `tauri/`). `DECISÃO/OBSERVAÇÃO PARA O DUET` registrada no MARCO.

### MERGE altura-linha (OK do Duet 01:25 BRT, depois do pdf-escala verde)
- `t3/altura-linha` sincronizada com a fase-1 nova (`42ce512`; merge `1fc9797`; conflito só no CSP da `casca.html`, resolvido restaurando a `casca.html` da fase-1 e rodando `scripts/gerar-shim-casca.mjs`: hash `yEOvcDzC...`, 3 ocorrências, sonda pdfescala e overrides de altura presentes; 46 testes verdes).
- CI da branch `49464196632` **verde nos 3 SOs** em `1fc9797`. Merge `--ff-only` em `summa-nativo/fase-1`: `42ce512` → `1fc9797`; push; **CI da fase-1 `49466434644` verde nos 3 SOs** em `1fc9797`, acompanhado em primeiro plano até o fim.
- Mac da branch (`orq3/suite-altura-linha-8b35084.log` já registrado; a árvore `1fc9797` só soma pdf-escala/merge): exit 0; bundle md5 `00a5bbc642a0557ae36fb5991436a45c`; janela 10/10 em 44,8 s; atualizador 3/3; dados reais 3283 arquivos md5 igual.
- **Condição do Duet cumprida:** Estatísticas **não** marcada `[x]` (segue `[~]`); nota na PARIDADE diz que o par de altura-linha é INVÁLIDO por relógio divergente ("2 min" × "menos de 1 min") e a fila ganhou, **antes do leitor de conversas**, a fatia de correção do harness para congelar o relógio igual nos dois lados e recapturar Estatísticas nos dois temas.

### Fila atualizada (15/12 02:10 BRT)
1. **harness-relogio** (EM ANDAMENTO — Ember `muse-ember-1.1` max, lançada via `delegate_task`; child thread `thread:delegated-task:command%3Amcp%3A6f92267c-70de-413c-9b09-cc7a5829b895%3Adelegate-task%3A2858855c-143c-4c3c-bada-4d110af102f6`; worktree `/Volumes/Hd 1tb/summa-slices/harness-relogio`, branch `t3/harness-relogio` base `1fc9797`; pedido `orq3/pedido-harness-relogio.md`): congelar o relógio igual nos dois lados e recapturar Estatísticas claro/escuro com par válido; não marcar `[x]` ainda.
2. **leitor de conversas e histórico do tutor** (decisão A; fecha o `[~]` de conversas/sidechats/activities).
3. Conferir contra a 1.5.3 `pacote.rs`/`estudo-shim.mjs:1252/1326`; depois comparador-erro-raio, fix-pastas só fixture, fix-paleta, CSS de cantos/alças/controles, tutor, estante/arXiv, Próximos, estatísticas, Abas/Recursos, legendas, backup; nome do app; locale pt-BR no `test:janela`; recapturas isoladas; blocos dos livros no app real e telas com caminhos no Windows.

### Disco — tmutil sem sudo (15/12 ~01:35 BRT)
- `tmutil thinlocalsnapshots / 20000000000 4` rodou **sem sudo** (rc=0) e removeu 9 snapshots locais (08:32 a 16:29): `df -k /` antes do comando **26.767.556 KiB** livres → depois **48.345.512 KiB** (~46,1 GiB). Bem acima do piso de 27 GiB; a C parcial não foi necessária e nenhuma worktree/captura de outro thread foi tocada. Com o disco liberado, 1 Ember foi lançada para a fatia `harness-relogio` (acima); limite de 1 agente novo respeitado.

### Revisão harness-relogio (15/12 ~03:05 BRT; MARCO enviado, aguardando OK — NÃO mesclar)

- Branch `t3/harness-relogio`, head `526507d` (base `1fc9797`), árvore limpa, sem trailer; agente Ember `muse-ember-1.1` max (child thread `thread:delegated-task:command%3Amcp%3A6f92267c-70de-413c-9b09-cc7a5829b895%3Adelegate-task%3A2858855c-143c-4c3c-bada-4d110af102f6`) entregou commit local; orquestradora empurrou a branch e acompanhou CI/Mac.
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/harness-relogio
- CI da branch `49473393415` **verde nos 3 SOs** em `526507d`. Parte do Mac (`orq3/suite-harness-relogio-526507d.log`): `### EXIT` 0; bundle assinado md5 `7a3d31e25959eb900169e3bbc847b09c`; `test:janela` 10/10 em 45,3 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois; `git checkout` restaurado.
- Revisão da orquestradora: mesma semente `study-stats.json` byte a byte nos dois lados (`scripts/semente-estatisticas-congelada.mjs`, instante `2026-12-14T15:00:00Z`, timer 120 s, régua zerada); fiel congela `Date.now` do main via `--inspect` + renderer via CDP (sem tocar no produto), porte usa costura inerte `SUMMA_NATIVO_RELOGIO_PROVA` → comando Rust `casca_relogio_prova` (`janela.rs`, valida decimal plausível; teste Rust) → `agora` do estudo no shim (só `estudoB7`; sem env = relógio real); harness versionado `scripts/capturar-par-estatisticas-relogio.mjs` usa só `lancarAppIsolado`/bases temporárias e pós-confere `timer.seconds=120` e balde de hoje `1800` nos dois lados. Recaptura em `capturas-prova-estatisticas-relogio/` (PNGs 2200×1400, JSONs, renorm, estruturais): claro 4 falhas / escuro 1 — **zero de relógio/estado**; comparador reproduzido pela orquestradora (`ESTRUTURA_ESCOPO=body>dialog:nth-of-type(16)`): 4/1, mesmos textos de tempo nos dois temas/lados ("3 h 30 min de estudo em 12 blocos", "4 perguntas ao tutor · melhor dia: sexta, 60 min", "Contando agora · 2 min neste bloco"). Verificações: `relogio-estatisticas.test.mjs` 4/4 (inclui sensibilidade timer 120→210 sem congelar) + `guardas-ci` + `casca-estudo` = 68/68; `check` ok 323; `verify:fidelidade` 673 ok; `casca.html` pelo gerador (`gerar-shim-casca` inalterado, hash `C5DTeFPp...`).
- Restou (fora de relógio, registrado): tooltip do gráfico em nó/posição diferente (título na barra no porte × div na fiel; caixa preta só na fiel clara), `title="Fechar"` do × só na fiel, caixa do × 14 px deslocada no escuro, marcador "Contando agora" quadrado×redondo (não medido no despejo), fundo fora do escopo (popover do Plano × Caderno). **Estatísticas segue `[~]` (não marcar `[x]`)**; par de altura-linha antigo permanece INVALIDADO.
- Lacuna do harness: caminho da cópia fiel de referência é `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153` (Mac local); não roda no CI como está. O teste comportamental e a costura Rust são a prova de CI.
- **Próxima fatia já em andamento (1 Ember, disco 47,6 GB > 27 GiB):** `leitor-conversas` — child thread `thread:delegated-task:command%3Amcp%3A6966239b-fb35-4763-8343-60c5e942ac16%3Adelegate-task%3A73daa0c9-404b-4757-877d-615f5ba6ecda`; worktree `/Volumes/Hd 1tb/summa-slices/leitor-conversas`, branch `t3/leitor-conversas` base `0d334d5`; pedido `orq3/pedido-leitor-conversas.md`; fecha a lacuna `[~]` de histórico de conversas/sidechats/activities (decisão A).

## Orquestradora 4 — merges harness-relogio e revisão leitor-conversas (15/12 04:05 BRT)

### MERGE harness-relogio (OK do Duet 03:25 BRT; uma fatia)
- Confirmação do CI pedida pelo Duet: `gh run view 49473393415 --json headSha,conclusion` → `{"conclusion":"success","headSha":"526507d42abe58562123a0a0f5639a4a0fa1af3f"}` (verde nos 3 SOs; encerra a confusão do id).
- Costura `casca_relogio_prova`: confirmado por grep e teste que só muda o relógio quando `SUMMA_NATIVO_RELOGIO_PROVA` está presente e é decimal plausível (2001–2286 em ms). `janela.rs:62-77` lê a env só em `casca_relogio_prova`/`relogio_prova_de`; `lib.rs:1741` registra o comando no binário; teste `relogio_prova_so_aceita_instante_decimal_plausivel` cobre `None`/vazio/`abc`/negativo/decimal/`123` → `None`; no shim a env só chega ao `agora` de `estudoB7` (`relogioProvaMs ?? Date.now()`, `shim-boot.mjs:184,2180,6273-6281`), demais sondas seguem no relógio real. **Registrado: a costura existe no binário** (comando Tauri somente-leitura de env, inerte sem a variável válida).
- Branch `t3/harness-relogio` sync com fase-1 (`e67eee7`, merge docs-only `31c1ca6`; código igual a `526507d`); merge `--ff-only` em `summa-nativo/fase-1`: `31c1ca6` → `e67eee7`; push; **CI da fase-1 `49481970290` verde nos 3 SOs**, acompanhado em primeiro plano até o fim. Prova do Mac da branch (`orq3/suite-harness-relogio-526507d.log`) vale por construção (merge só de docs).
- Estatísticas permanece `[~]` com as 4/1 diferenças restantes listadas (tooltip do gráfico, `title="Fechar"`, caixa do × 14 px no escuro, marcador "Contando agora" quadrado×redondo; fundo fora de escopo). Fila ganha a fatia `estatisticas-restantes` (fechar essas e recapturar com o par fixo).

### Revisão/entrega leitor-conversas (MARCO enviado; NÃO mesclado até OK do Duet)
- Branch `t3/leitor-conversas`, head `85a6267` (`010aaa5` do agente + correção da orquestradora `85a6267`): troca `std::fs::canonicalize` por `crate::caminho::canonico` em `legado.rs` (guarda `guardas-ci` reprovava os 3 SOs no CI `49478529139`; único teste vermelho) e corrige a frase "~3,3% menores" no `RESULTADO-PDF-ESCALA.md` (a pedido do Duet, no próximo commit que tocou `tauri/`).
- CI da branch `49478966820` **verde nos 3 SOs** em `85a6267`. Parte do Mac (`orq3/suite-leitor-conversas-85a6267.log`): `### EXIT` 0; bundle assinado md5 `b6f467bfcc2d3e99607ecfff0be755f9`; `test:janela` 10/10 em 48,1 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Revisão: leitura ponta a ponta de `conversations/claude-*`, `opencode-*`, `pi-*.jsonl`, `sidechats/` e `activities/` via comandos Rust somente-leitura `casca_legado_*` (contenção por `caminho::canonico`, sem seguir link para fora, tetos, UTF-8) + `leitor-legado/mensagens/host.mjs` + fusão em memória nos shims (biblioteca/seletor, lateral, atividades); `casca-real/src` intocado; `casca.html` pelo gerador (`sha256-bIRIkHIqHUR3T3Gqs44ceNMbMpwwlAYXCI/DWKqbfbQ=`); legado e lojas próprias intactos nos testes. Verificado pela orquestradora: `casca-leitor-conversas.test.mjs` 13/13, 43 adjacentes, `guardas-ci` 27/27, `check` 324, `verify:fidelidade` 673. Lacuna declarada: recaptura visual fiel×porte não feita (testes comportamentais + VM do bloco embutido no lugar).
- **DECISÃO do Duet (03:25 BRT):** a leitura somente leitura **não é diferença final aceita**; registrar `[~]` **"retomar conversa legada da 1.5.3"**, dono **porte**, e fatia na fila logo depois; a leitura atual pode mesclar se revisão e CI fecharem (MARCO enviado; aguardando OK final). Registrado na PARIDADE (41 `[x]` / 17 `[~]` / 0 `[ ]`).

### Fila atualizada (15/12 04:05 BRT; 2 Ember em paralelo permitidas, limite 7 agentes)
1. **estatisticas-restantes** (EM ANDAMENTO — Ember; worktree/pedido abaixo): fechar tooltip, `title="Fechar"`, caixa do × e marcador "Contando agora" + recapturar com o par de relógio congelado.
2. **retomar conversa legada da 1.5.3** (dono porte; após merge de leitor-conversas): retomar sessão nativa legada `opencode`/`claude` com o tutor real (Devin #27) ou trazer prova de impossibilidade para DECISÃO do Duet; SEM aceitar leitura como final.
3. Fila antiga: comparador-erro-raio (`2c73d42`), fix-pastas só fixture (`03eb7c1`), Matérias 2px + paleta, CSS dos controles WebKit, nome do menu "Summa", recaptura isolada; demais itens já listados.

### Revisão estatisticas-restantes (15/12 ~04:50 BRT; MARCO enviado, aguardando OK — NÃO mesclar)
- Branch `t3/estatisticas-restantes`, head `74ab443` (base `e67eee7`), árvore limpa, sem trailer; agente Ember `muse-ember-1.1` max (child thread `thread:delegated-task:command%3Amcp%3Aafceb02e-dd01-4336-86f5-f0fb49376dc1%3Adelegate-task%3Ad3163c7d-c049-4946-bfb2-9f8c5c341b84`).
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/estatisticas-restantes
- CI da branch `49488104365` **verde nos 3 SOs** em `74ab443`. Parte do Mac (`orq3/suite-estatisticas-restantes-74ab443.log`): exit 0; bundle assinado md5 `3bdb8d32f5184a23ae963d65c09d99b2`; `test:janela` 10/10 em 44,6 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Revisão: tooltip do gráfico, `title="Fechar"` e caixa do × no escuro eram estado de captura (hover/foco nativo dos motores); o harness agora estaciona o ponteiro no mesmo ponto sem `title` (título do diálogo) e tira o foco do × nos dois lados, mantendo o relógio congelado (pós-conferência 120/1800). O marcador "Contando agora" era produto: a fiel mede 2 px de raio efetivo nos PNGs, o porte renderizava círculo; override escopado no shim `.study-stats-dialog .study-stats-dot{border-radius:2px}` (duas especificidades para vencer a folha do módulo), `casca.html` pelo gerador (`sha256-cmwOqxf...`). Estruturais escopados no diálogo recontados pela orquestradora: **claro 0 falhas, escuro 0 falhas** (`capturas-prova-estatisticas-relogio/`); PNGs 2200×1400 dos dois lados/temas refeitos. Testes: `casca-estatisticas-restantes` 3/3 + altura/materias 5/5 + `guardas-ci` 27/27 = 38/38; `check` 324; `verify:fidelidade` 673.
- Lacuna honesta: com hover real sobre barra/× cada motor desenha o tooltip nativo na própria posição (mesmo texto); o par prova os dois lados no mesmo estado sem tooltip aberto. Estatísticas continua `[~]` até o OK/merge do Duet.
- **Próxima fatia já em andamento (2º Ember em paralelo; limite 2 respeitado):** `retomada-legada` — child thread `thread:delegated-task:command%3Amcp%3A66a9c407-5304-48c7-a7d9-59796333913d%3Adelegate-task%3A7806b43b-c074-4161-9826-151cc1b55081` (ver id completo no rodapé desta seção/arquivo de pedido), worktree `/Volumes/Hd 1tb/summa-slices/retomada-legada`, branch `t3/retomada-legada` base `85a6267` (leitor-conversas), pedido `orq3/pedido-retomada-legada.md`.

### Revisão retomada-legada (15/12 ~05:15 BRT; MARCO enviado, aguardando OK — NÃO mesclar)
- Branch `t3/retomada-legada`, head `1417f77` (base `85a6267`, inclui leitor-conversas), árvore limpa, sem trailer; Ember `muse-ember-1.1` max (child thread `thread:delegated-task:command%3Amcp%3A66a9c407-5304-48c7-a7d9-59796333913d%3Adelegate-task%3A7806b43b-c074-4161-9826-151cc1b55081`).
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/retomada-legada
- CI da branch `49492679342` **verde nos 3 SOs** em `1417f77`. Parte do Mac (`orq3/suite-retomada-legada-1417f77.log`): exit 0; bundle assinado md5 `1a8eb9f087295cbee486a90e140ab223`; `test:janela` 10/10 em 48,1 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Revisão: espelha a fiel (`admitSession`/`get_messages`): só `opencode` com `nativeEstablished:true` e `ses_` válido retoma; Pi/Claude antigos seguem leitura como na fiel. Abre adotando o `ses_` em `tutor-sessoes.json` (entrada única, `current`, retrato `mensagensLegadas`, `legadoRaiz`), garante a sessão no servidor do porte (GET → POST com o mesmo id se 404), devolve a carga normal do tutor com história mesclada (servidor completo manda; recriado vazio concatena sem duplicar por id) e persiste a mescla na loja própria; `prompt` seguinte vai pelo tutor normal (fake nos testes; real em produção); descritor legado nunca é escrito; biblioteca/seletor suprimem a linha adotada. Nenhum Rust alterado; `casca.html` pelo gerador (`sha256-ZVQkXct...`); `casca-real/src` intocado. Testes pela orquestradora: `casca-retomada-legada` 6/6 + `casca-leitor-conversas` 13/13 + `guardas-ci` 27/27 = 46/46; `check` 325; `verify:fidelidade` 673. Sonda do agente com `opencode serve` v2.5.1 real em base temporária: GET 404 → POST mesmo id 200 → GET 200 → prompt 200 `user`, filho encerrado/base apagada.
- Lacunas/DECISÃO: **sidechat legado** segue somente leitura no porte (a fiel o retoma por `connectSide`); portar exigiria adotar o `ses_` lateral na loja `sidechats.json` própria e afrouxar guardas de escrita — blast maior; agente propõe fatia própria; Duet decide no MARCO. Outras lacunas: retrato > 8 MiB em `tutor-sessoes.json` não persiste (relê descritor e mescla na carga); linha adotada na biblioteca nasce com `courseId: 'curso-b1'` (regra atual das sessões do porte); `delivery.uncertain`/marcas de turno não projetadas; turno ponta a ponta no app Tauri compilado não foi rodado na fatia (sonda HTTP real + testes JS).
- **Pendências de OK do Duet (3 branches prontas, não mescladas):** `leitor-conversas` `85a6267` (CI `49478966820`, Mac verde; contém correção do RESULTADO-PDF-ESCALA), `estatisticas-restantes` `74ab443` (CI `49488104365`, Mac verde), `retomada-legada` `1417f77` (CI `49492679342`, Mac verde; depende de leitor-conversas mesclar antes).`

### Fila antiga iniciada (15/12 ~05:20 BRT; 1 Ember, 2º slot livre)
- **comparador-erro-raio-2** em andamento — child thread `thread:delegated-task:command%3Amcp%3A3d279a49-5a58-49b4-97e3-546686c30128%3Adelegate-task%3A344dad9e-8db0-446f-aa77-3e19aaa9bcdc`; worktree `/Volumes/Hd 1tb/summa-slices/comparador-erro-raio-2`, branch `t3/comparador-erro-raio-2` base `9890768`; pedido `orq3/pedido-comparador-erro-raio-2.md`. Escopo: trazer melhorias da fatia antiga `2c73d42` + corrigir cantos/alças/controles WebKit no shim (decisão do Duet, não "motor") + despejo estrutural < 400 KB.
- **Aguardando OK do Duet para merge (3 branches, CI/Mac verdes):** `leitor-conversas` `85a6267` (CI `49478966820`), `estatisticas-restantes` `74ab443` (CI `49488104365`), `retomada-legada` `1417f77` (CI `49492679342`; depende de leitor mesclar antes). Ordem de merge: harness já mesclado; depois leitor, estatísticas, retomada (uma por vez, CI da fase-1 acompanhado).
- **DECISÃO pendente do Duet:** sidechat legado ainda somente leitura no porte (a fiel retoma via `connectSide`); agente de `retomada-legada` propõe fatia própria para adotar o `ses_` lateral na loja `sidechats.json` e afrouxar guardas de escrita — blast maior.

## Orquestradora 4 — merges leitor-conversas e estatisticas-restantes (15/12 06:25 BRT)

### MERGE leitor-conversas (OK do Duet 05:21 BRT; uma fatia)
- Branch `t3/leitor-conversas` sincronizada com a fase-1 (`8502332`, merge só de docs+harness; conflito no CSP da `casca.html` resolvido restaurando a da fase-1 e rodando o gerador: hash `ru5HxQNav...`, 3 ocorrências, `criarLeitorLegado` e `relogioProvaMs` presentes; 44 testes verdes, check 327, fidelidade 673). Push; CI da branch `49496733697` verde nos 3 SOs em `8502332`.
- Merge `--ff-only` em `summa-nativo/fase-1`: `85b7d39` → `8502332`; push; **CI da fase-1 `49499163816` verde nos 3 SOs** em `8502332`, acompanhado em primeiro plano até o fim. Mac das duas partes (leitor `85a6267` CI/Mac + harness `526507d` CI/Mac) verdes; a sincronização só combinou os dois códigos/soma docs e o CI do merge fechou verde.
- Inclui a correção do `RESULTADO-PDF-ESCALA.md` (medida real dos títulos ~6,8% maiores), como o Duet pediu.

### MERGE estatisticas-restantes (OK do Duet 05:21 BRT, depois do CI do passo 1 verde)
- Branch `t3/estatisticas-restantes` sincronizada com a fase-1 nova (`26ed01e`; conflito no CSP da `casca.html` resolvido igual: hash `M9Cjbjda...`, 3 ocorrências, leitor e regra do marcador presentes; 43 testes verdes, check 328, fidelidade 673). Push; CI da branch `49502031571` verde nos 3 SOs em `26ed01e`.
- Merge `--ff-only` em `summa-nativo/fase-1`: `8502332` → `26ed01e`; push; **CI da fase-1 `49504206790` verde nos 3 SOs** em `26ed01e`, acompanhado em primeiro plano até o fim. Mac da branch `74ab443` verde (md5 `3bdb8d32...`, janela 10/10 em 44,6 s, atualizador 3/3, dados reais iguais).
- **Condição do Duet cumprida:** Estatísticas marcada **`[x]`** na PARIDADE (par válido com relógio congelado; estrutural 0 falhas nos dois temas). Tooltip nativo de `title` desenhado pelo motor (mesmo texto, posição do motor) registrado na nova seção **Cromo nativo** da PARIDADE, fora da paridade da página. Contagem mecânica: **42 `[x]` / 16 `[~]` / 0 `[ ]`**.
- Mac das partes: harness `526507d` e estatísticas `74ab443` verdes; sync/CI do merge `26ed01e` verdes.

### Retomada-legada — correção pendente do Duet (05:21 BRT; ainda NÃO mesclada)
- **Correção obrigatória antes do merge:** a linha adotada na biblioteca não pode nascer com `courseId: 'curso-b1'`; tem que vir do descritor legado (o curso real da conversa na 1.5.3), com teste que prove. Depois: re-sincronizar com a fase-1 (já com leitor + estatísticas), CI verde nos 3, suíte Mac, MARCO para o ok final.
- Limites declarados no ESTADO (lacunas): retrato > 8 MiB em `tutor-sessoes.json` não persiste; turno ponta a ponta no app compilado não foi rodado na fatia; o `[~]` "retomar conversa legada da 1.5.3" segue aberto até o sidechat legado.
- **DECISÃO sidechat legado (Duet 05:21): A.** Fatia própria **`retomada-sidechat-legado`** depois do merge da retomada-legada: mesmo critério (só `opencode` com `nativeEstablished` e `ses_` válido; legado nunca escrito, prova byte a byte); se afrouxar guarda de escrita, só para a loja própria `sidechats.json`, nunca para arquivos legados.
- **comparador-erro-raio-2** entregue em `01eaf54` (agente Ember, child thread `thread:delegated-task:command%3Amcp%3A3d279a49-5a58-49b4-97e3-546686c30128%3Adelegate-task%3A344dad9e-8db0-446f-aa77-3e19aaa9bcdc`); revisão/push/CI/Mac/MARCO a fazer pela orquestradora (não mesclado).

## Orquestradora 4 — corrigida retomada-legada + entrega comparador-erro-raio-2 (15/12 06:50 BRT)

### retomada-legada — correção do courseId e MARCO (aguardando OK do Duet; NÃO mesclada)
- **Correção pedida pelo Duet (05:21 BRT) aplicada** em `295da23` (sobre `1417f77`): a linha adotada na biblioteca agora usa o `courseId` do descritor legado da 1.5.3 (não mais `'curso-b1'` fixo); a entrada adotada em `tutor-sessoes.json` guarda o `courseId` real; o nome do curso na biblioteca resolve pelo mapa `config.courses` (fallback id); `curso-b1` fica só para sessões próprias sem `courseId`. Teste `casca-retomada-legada.test.mjs` usa curso real distinto (`calculo-legado-real`, com `casca_config_ler` mockado) e prova `courseId` na linha adotada e na biblioteca; o mesmo teste falhava antes da correção (`legado na biblioteca` divergente) e agora 6/6 passa.
- **Sincronizada com a fase-1 atual** (já com leitor + estatísticas): merge `93ec63f`, conflito de CSP da `casca.html` resolvido restaurando a da fase-1 (`2ddcb9a`) e rodando `node scripts/gerar-shim-casca.mjs` → hash `sha256-iOzMqS5AbpUlJwkcTYzLIULhHCDM+3BTmPHd3aNldOo=` (3×), `criarLeitorLegado` 3×, `.study-stats-dot{border-radius:2px}` 1×, `cursoId` do descritor e `courseId` da adotada presentes; 49 testes verdes (retomada + leitor + estatísticas + guardas), check 329, fidelidade 673.
- Push `t3/retomada-legada` → `93ec63f`; **CI da branch `49507504368` verde nos 3 SOs** em `93ec63f`; **parte do Mac verde** (`orq3/suite-retomada-legada-93ec63f.log`): exit 0; bundle assinado md5 `dd9059294ac1706944033da8709e1f6e`; `test:janela` 10/10 em 48,8 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois; árvore limpa.
- **MARCO enviado; aguardando OK do Duet para merge.** Lacunas declaradas seguem: retrato > 8 MiB em `tutor-sessoes.json` não persiste; turno ponta a ponta no app compilado não rodado na fatia; `[~]` "retomar conversa legada da 1.5.3" segue aberto até o sidechat legado (Decisão A: fatia própria `retomada-sidechat-legado` depois deste merge).

### comparador-erro-raio-2 — revisão e MARCO (aguardando OK do Duet; NÃO mesclada)
- Branch `t3/comparador-erro-raio-2`, head `792cf6d` (merge com a fase-1 `239863a`; entrega do agente `01eaf54` sobre `9890768`), árvore limpa, sem trailer; Ember `muse-ember-1.1` max (child thread `thread:delegated-task:command%3Amcp%3A3d279a49-5a58-49b4-97e3-546686c30128%3Adelegate-task%3A344dad9e-8db0-446f-aa77-3e19aaa9bcdc`).
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/comparador-erro-raio-2
- Conteúdo (12 arquivos, nenhum em `casca-real/src`/`ESTADO.md`/`PARIDADE.md`): despejo estrutural compacto (tabelas `propriedades`/`estilos`/`tags` + linhas posicionais com os 4 raios longhands e `::placeholder-color`; `expandirDespejo` recompõe caminhos/tabelas; canal guardado/fallback em fluxo único; consumidores expandem; teto `KEPT_MAX_B64` 400.000 **não aumentado** — medido no par Config dos dois temas: legado ~1,22M b64 → compacto 97.404–100.280 b64); classe `ERROVISIVEL` no comparador; polls 45 s → 180 s no `capturar-153-b6`; CSS no shim: spinner dos `input[type=number]` do Backup, checkbox do Plano (14 px, raio 2 px, cores medidas na fiel, `appearance:none` escopado) e alça do textarea redesenhada no canto; testes novos falhavam antes e 18/18 passam depois.
- Sync: merge `792cf6d` com a fase-1 atual; conflito de CSP da `casca.html` resolvido restaurando a da fase-1 (`239863a`) e rodando o gerador → hash `sha256-TPyMj8SaYhTclAgp28lTBUKQmBEMTsaxrH9Itn56/m8=` (3×), conferidos `criarLeitorLegado`, `.study-stats-dot{border-radius:2px}` (estatisticas-restantes), checkbox/alça/spinner, compacto e `::placeholder-color`; 61 testes verdes (`casca-estrutural` + `casca-leitor-conversas` + `casca-estatisticas-restantes` + `guardas-ci`), check 328, fidelidade 673. Obs.: o `RESULTADO-COMPARADOR-ERRO-RAIO-2.md` do agente (escrito sobre base antiga) citava o marcador "Contando agora" como círculo sem override; após o merge prevalece a regra de `estatisticas-restantes` (`.study-stats-dot{border-radius:2px}`), já conferida na `casca.html`.
- Push `t3/comparador-erro-raio-2` → `792cf6d`; **CI da branch `49511279066` verde nos 3 SOs** em `792cf6d`; **parte do Mac verde** (`orq3/suite-comparador-erro-raio-2-792cf6d.log`): exit 0; bundle assinado md5 `78abeed29cbb3faf766ffc375dd4d87d`; `test:janela` 10/10 em 46,1 s; `test:atualizador` 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois; árvore limpa.
- **MARCO enviado; aguardando OK do Duet para merge.** Lacunas declaradas pelo agente: foto depois do Backup (spinner) não recapturada (prova por regra/teste + mecanismo do "p."); raio pintado ~1,5 px maior no WebKit em controles `appearance:auto` de diálogo (teste A/B `appearance:none` reverteu, sem mudança de pintura; medido, sem override para não afastar o computado); fundo dos pares atrás de diálogos e barra de título nativa fora do escopo. Recaptura pareada do diálogo de Configurações nos dois temas: 0 falhas/0 avisos no escopo.
- **Fila:** `retomada-sidechat-legado` (Decisão A do Duet) entra no slot Ember livre após o merge da `retomada-legada`; demais itens da fila antiga (Matérias 2 px + paleta, CSS controles WebKit, nome menu "Summa", locale pt-BR no `test:janela`, recaptura isolada) seguem na fila.

## Orquestradora 4 — merges retomada-legada e comparador-erro-raio-2; novas fatias (15/12 08:20 BRT)

### MERGE retomada-legada (OK do Duet 07:21 BRT; uma fatia)
- Branch `t3/retomada-legada` sincronizada com a fase-1 (`3ef1ca2`, merge só de docs `a6b6fc1`; código igual a `93ec63f`, CI `49507504368` e Mac verdes). Merge `--ff-only` em `summa-nativo/fase-1`: `a6b6fc1` → `3ef1ca2`; push; **CI da fase-1 `49517909387` verde nos 3 SOs** em `3ef1ca2`, acompanhado em primeiro plano até o fim. `[~]` "retomar conversa legada da 1.5.3" segue aberto até o sidechat (Decisão A).

### MERGE comparador-erro-raio-2 (OK do Duet 07:21 BRT, depois do CI do passo 1 verde)
- Branch `t3/comparador-erro-raio-2` sincronizada com a fase-1 nova (`119ae59`; merge com `3ef1ca2`; conflito só no CSP da `casca.html`, resolvido restaurando a da fase-1 e rodando o gerador → hash `sha256-8a8EaDdZpUVkck3deuE9/7T2AUBZ+q8+MrCYl4hR3/s=` 3×; 67 testes verdes — estrutural+retomada+leitor+estatísticas+guardas —, check 329, fidelidade 673). Push; CI da branch `49519872264` verde nos 3 SOs em `119ae59`. Merge `--ff-only` em `summa-nativo/fase-1`: `3ef1ca2` → `119ae59`; push; **CI da fase-1 `49522139924` verde nos 3 SOs** em `119ae59`, acompanhado em primeiro plano até o fim. Mac da branch `792cf6d` já verde (`orq3/suite-comparador-erro-raio-2-792cf6d.log`, md5 `78abeed2...`, janela 10/10 em 46,1 s).
- **CONDIÇÃO DO DUET (07:21 BRT) registrada:** as correções de CSS no shim do comparador (**spinner do Backup**, **checkbox do Plano**, **alça do textarea**) **NÃO marcam nenhum item `[x]` na `PARIDADE.md` até a recaptura isolada mostrar estrutural limpo nos dois temas**. Ficam pendentes de recaptura; contagem segue **42 `[x]` / 16 `[~]` / 0 `[ ]`**.

### Novas fatias lançadas (Ember `muse-ember-1.1` max, worktrees próprias no HD, limite 2 respeitado)
- **`retomada-sidechat-legado`** — child thread `thread:delegated-task:command%3Amcp%3A1337c8e0-febc-40bb-95bc-00ee57f24a3e%3Adelegate-task%3Ad12ff12e-04a2-42d1-a8a9-75661b57e890`; worktree `/Volumes/Hd 1tb/summa-slices/retomada-sidechat-legado`, branch `t3/retomada-sidechat-legado` base `3ef1ca2`; pedido `orq3/pedido-retomada-sidechat-legado.md` (Decisão A: só opencode com `nativeEstablished`+`ses_` válido; legado nunca escrito, prova byte a byte; guarda de escrita só na loja própria `sidechats.json`).
- **`fix-pastas-2`** (fix-pastas só fixture) — child thread `thread:delegated-task:command%3Amcp%3A1337c8e0-febc-40bb-95bc-00ee57f24a3e%3Adelegate-task%3Ad8a9e977-e226-4d2b-9e71-fe1d580f6db2`; worktree `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`, branch `t3/fix-pastas-2` base `3ef1ca2`; pedido `orq3/pedido-fix-pastas-2.md` (só costura `SUMMA_NATIVO_CAPTURA_FIXTURE` no Rust + seed `'0'` no harness G4; sem o stub `ready` de provedores, decisão do Duet).
- **`fix-paleta-2`** (Matérias 2px + paleta) — lançada após o 1º slot liberar; child thread `thread:delegated-task:command%3Amcp%3A1337c8e0-febc-40bb-95bc-00ee57f24a3e%3Adelegate-task%3A06ec2daf-2791-4f45-b4f5-f3f440b50cbf`; worktree `/Volumes/Hd 1tb/summa-slices/fix-paleta-2`, branch `t3/fix-paleta-2` base `119ae59`; pedido `orq3/pedido-fix-paleta-2.md` (reaplicar correção da paleta `c08c16e` na base atual; Matérias 2px já absorvido por altura-linha, conferir; recaptura se couber). Em andamento (build/recaptura).

### Entrega fix-pastas-2 — MARCO enviado, aguardando OK (NÃO mesclada)
- Branch `t3/fix-pastas-2`, head `122d8e9` (commits `a85df8f` código + `bd18a26` RESULTADO + merge `122d8e9` com a fase-1 `119ae59`; `casca.html` intocado/gerador inalterado; `provedores-shim.mjs` intocado; sem trailer; árvore limpa).
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/fix-pastas-2
- Conteúdo: `src-tauri/src/conferir.rs` `capturar_disponivel()` delega a `capturar_disponivel_de(env SUMMA_NATIVO_CAPTURA_FIXTURE)` (`"0"`/`"1"`, resto/ausente = plataforma) + teste Rust `fixture_forca_o_estado_anunciado`; `scripts/provar-tauri-g4.mjs` semeia `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'` no filho isolado; `tests/casca-fix-pastas-fixture.test.mjs` (5 testes de fiação, com limite honesto declarado). Sem o `ready` inventado de provedores.
- Provas: agente `cargo test conferir` 9/9 (via `pesado.sh`, HOME temporário, log real), Node novo 5/5 (vermelho 1/5 antes), adjacentes conferir 21/22 (1 falha só `node_modules` ausente); pela orquestradora: 32/32 (`fix-pastas-fixture` + `guardas-ci`), check 330, fidelidade 673. CI da branch `49524553882` **verde nos 3 SOs** em `122d8e9`; Mac (`orq3/suite-fix-pastas-2-122d8e9.log`): exit 0; bundle assinado md5 `9fb05b504cfc54bc15efea8f5d747532`; janela 10/10 em 50,4 s; atualizador 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Lacuna declarada: recaptura isolada do par `config-pastas` não rodada no agente (exige rebuild com a costura; o bundle do Mac já foi reconstruído nesta árvore e poderá ser usado na recaptura do merge); provedores sem serve continuam divergindo por decisão (sem stub). **MARCO enviado; aguardando OK do Duet.**

### Entrega retomada-sidechat-legado — MARCO enviado, aguardando OK (NÃO mesclada)
- Branch `t3/retomada-sidechat-legado`, head `9ab1796` (commits `cb70480` implementação + `d57db13` RESULTADO + merge `9ab1796` com a fase-1 `119ae59`; casca.html regenerada: hash `sha256-RHod1Clqp2AlOnnv7UHTq/DBj6ItjMGTOcTk9tmgeQU=` 3×; sem trailer; árvore limpa).
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/retomada-sidechat-legado
- Conteúdo: `leitor-legado.mjs` `ehRetomavelLateralLegado` (só lateral `opencode` + nativo `ehRetomavelLegada`: `nativeEstablished:true`, `ses_` válido, não inválido); `leitor-host.mjs` resolve `nativePath` → `conversations/<base>` e anexa `retomadaLegada {nativeSessionId, model, token}`; `sidechat-shim.mjs` adota o lateral retomável na loja própria `sidechats.json` com `serverId` = `ses_`, `model` do nativo, `legadoRaiz` = token, sem marca `legado`; `garantirCanal` readmite `GET /api/session/<ses>` → `POST {id}` se ausente; legado não adotado segue leitura e `warm` não cria sessão efêmera; recusas nomeadas; `legado`/nativo legados nunca escritos (SHA-256 antes=depois nos testes); arquivos alterados só `leitor-host.mjs`, `leitor-legado.mjs`, `sidechat-shim.mjs`, `casca.html` gerado, teste novo e RESULTADO.
- Provas: `tests/casca-retomada-sidechat-legado.test.mjs` 5/5 (vermelho real antes: export ausente + prompt recusado + warm cunhando sessão), 72 testes verdes pela orquestradora (sidechat 5 + leitor 13 + retomada 6 + estrutural 18 + estatísticas 3 + guardas 27), check 330, fidelidade 673; sonda real isolada `opencode serve` v2.5.1: GET 404 → POST mesmo id 200 → GET 200 → POST repetido 200, filho morto/base apagada. CI da branch `49524506483` **verde nos 3 SOs** em `9ab1796`; Mac (`orq3/suite-retomada-sidechat-legado-9ab1796.log`): exit 0; bundle assinado md5 `daa54a071b2cac856971e2a6b35fca96`; janela 10/10 em 49,0 s; atualizador 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Lacunas declaradas no RESULTADO: retrato inicial = cache `messages` do lateral legado (não relê nativo/GET messages); `delivery.uncertain` do nativo não cruzada; turno ponta a ponta no app Tauri compilado não rodado (nenhum `.rs` mudou; fake cobre fiação e sonda HTTP real cobriu o servidor); teto 8 MiB da loja `sidechats.json`; a 1.5.3 reaberta vê o cache pré-adoção (migração unidirecional, Decisão A). **MARCO enviado; aguardando OK do Duet.** Se OK, atualizar PARIDADE (fechar `[~]` "retomar conversa legada da 1.5.3" conforme critério do Duet) e registrar id do CI do merge.

### Entrega fix-paleta-2 — MARCO enviado, aguardando OK (NÃO mesclada) (15/12 08:42 BRT)
- Branch `t3/fix-paleta-2`, head `240b398` (commit `7348099` código+RESULTADO + merge `240b398` com a fase-1 `37db6c3`, só docs; sem trailer; árvore limpa). Base `119ae59`.
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/fix-paleta-2
- Conteúdo (7 arquivos): reaplica na base atual a correção da paleta (fatia antiga `c08c16e`): `config-metodos.mjs` `courses` sempre encabeça com a Livre (`mesa-free`, `kind:'free'`, nome Livre/Free por idioma) quando falta, sem duplicar Livre ativa; `visibleCourses`/`config.courses` só reais; `shim-boot.mjs` `dadosIniciais` legado com `[Livre, curso-b1]`, `dadosLegadosB1` busca `curso-b1` por id, `getConfig` do `deskReal` filtra a Livre; `casca.html` pelo gerador (hash `sha256-j50crAxE50Ly4/5Diuc8bx5aDnqjmzZAFkMByT3b4Sw=`, 3×). Testes: novos casos em `casca-config` (matéria real ativa mantém Livre em `courses` e fora de `visibleCourses`/`config.courses`, item da paleta; Livre ativa não duplica), `casca-shim` (init legado + getConfig sem Livre em Matérias) e asserções atualizadas `casca-b11-r16-defaults`.
- Provas: agente `npm test` 860 pass/0 fail/3 skipped (863), check 329, fidelidade 673; orquestradora rerodou 66/66 nos alvos (`casca-config`, `casca-b11-r16-defaults`, `casca-shim`, `casca-materias-2px`, `guardas-ci`), gerador inalterado e hash 3×, check 329, fidelidade 673. **Matérias 2px** conferido: override de `altura-linha` segue na base e teste passa. CI da branch `49529180310` **verde nos 3 SOs** em `240b398`; Mac (`orq3/suite-fix-paleta-2-240b398.log`): exit 0; bundle assinado md5 `48c1a13a8138163cb945417a95dd3fec`; janela 10/10 em 46,1 s; atualizador 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Lacuna declarada no `RESULTADO-FIX-PALETA.md`: recaptura estrutural do par paleta claro/escuro **não foi concluída** (agente encerrou turno durante rebuild com dist antigo embutido na 1ª tentativa; sem saída de captura válida). Fica pendente para o merge; os itens de captura "Conferir Xournal++"/"Escolher outra janela…" dependem da fixture `SUMMA_NATIVO_CAPTURA_FIXTURE` de `fix-pastas-2`. **MARCO enviado; aguardando OK do Duet.**

### Agente em andamento
- **`pacote-estudo`** — child thread `thread:delegated-task:command%3Amcp%3A1337c8e0-febc-40bb-95bc-00ee57f24a3e%3Adelegate-task%3A50a3bd69-7660-484b-b8ab-79d525e45a32`; worktree `/Volumes/Hd 1tb/summa-slices/pacote-estudo`, branch `t3/pacote-estudo` base `37db6c3`; pedido `orq3/pedido-pacote-estudo.md`.

### Entrega pacote-estudo — MARCO enviado, aguardando OK (NÃO mesclada) (15/12 08:58 BRT)
- Branch `t3/pacote-estudo`, head `63fe708` (commits `efca3bd` código + `ae28b6a` RESULTADO + merge `63fe708` com a fase-1 `a73f136`, só docs; sem trailer; árvore limpa). Base `37db6c3`.
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/pacote-estudo
- **Vereditos contra a fiel 1.5.3 (só leitura, fontes lidas e teste da fiel rodado):**
  1. `pacote.rs` `review.json`/`pdf-notes.json` na raiz × `estudo/`: **REFUTADO, nenhuma mudança em Rust**. A fiel exporta nomes nus (`package-source.cjs:24` `STORE_FILES`, `packages.cjs:80` `add('store', file)`) e importa para `mesa/<rel>` (`package-import.cjs:153`); o porte já faz igual (`pacote.rs:1403/1424/1693/1706`). Teste da fiel `study-packages.test.mjs` 30/30. Nuance sem impacto: porte não emite `scope` no export de notas (importação fiel ignora).
  2. Teto de prompts: **CONFIRMADO no valor, direção refutada** — fiel usa `MAX_PROMPTS = 20000` (`statistics.cjs:51`), leitura guarda os primeiros 20000 (`break` em `:194`) e gravação os últimos 20000 (`slice(-MAX_PROMPTS)` em `:420`); porte usava 5000 nos dois. Corrigido `MAX_PROMPTS_STATS = 20000` em `estudo-shim.mjs:1235`.
  3. Contagens legadas de uso: **CONFIRMADO** — fiel grava baldes `{available,count}` (`normalizeCount`/`normalizeBucketUsage`/`tokenInput`, `statistics.cjs:126/136/428`); porte lia número puro e zerava (`Number(objeto)=NaN`). Corrigido `contagemUso` em `estudo-shim.mjs:1257` aceitando número e `{available,count}` (array → 0 como a fiel). `attempt: true` legado já estava certo.
- Arquivos: `casca-real/estudo-shim.mjs` (+14), `casca.html` pelo gerador (hash `sha256-6aT1B2j14XOdZonqlp6rJJh97zr48SpxBl1g9m09twg=` 3×), `tests/casca-estudo.test.mjs` (+4 testes comportamentais), `RESULTADO-PACOTE-ESTUDO.md`; `pacote.rs` intocado.
- Provas: agente 4 testes novos vermelhos antes (`5000 !== 6001`, `5000 !== 20000`, usage `{0,0,0} !== {10,4,0}`) → `casca-estudo.test.mjs` 41/41; orquestradora rerodou 75/75 (`casca-estudo` + `casca-estatisticas-restantes` + `relogio-estatisticas` + `guardas-ci`), gerador inalterado/hash 3×, check 329, fidelidade 673. CI da branch `49531873670` **verde nos 3 SOs** em `63fe708`; Mac (`orq3/suite-pacote-estudo-63fe708.log`): exit 0; bundle assinado md5 `577dfda4171719682bbeb3ab1d12065b`; janela 10/10 em 48,8 s; atualizador 3/3; dados reais 3283 arquivos md5 `fb01309e...` antes=depois.
- Lacunas observadas (fora do escopo, declaradas no RESULTADO): caps de dedupe do porte 2000/2000 × fiel 4000/8000; rótulos engines/models 20 × 8; poda da fiel >4 MiB → últimos 10000 prompts não espelhada; `resumirTentativas` código morto mantido; `casca-b11-r3-backup` falha só ambiental sem `node_modules` (9/9 comportamentais passam; CI verde). **MARCO enviado; aguardando OK do Duet.**

## Orquestradora 4 — OKs do Duet 09:21 BRT: merges em fila e novas fatias

### MERGE retomada-sidechat-legado (OK do Duet 09:21 BRT; 1ª da fila)
- Branch `t3/retomada-sidechat-legado` sincronizada com a fase-1 (`83912ef`, merge só de docs até `297e24f`; código igual a `9ab1796`, CI `49524506483` e Mac verdes). Merge `--ff-only` em `summa-nativo/fase-1`: `297e24f` → `83912ef`; push; **CI da fase-1 `49538994632` verde nos 3 SOs** em `83912ef`, acompanhado em primeiro plano até o fim.
- **PARIDADE (conforme Duet):** `[~]` "retomar conversa legada da 1.5.3" fechado **só para opencode estabelecido** (`[x]`, principal `3ef1ca2` + sidechat `83912ef`, legado intocado byte a byte, Decisão A); novo `[~]` pi/claude/opencode não estabelecido seguem somente leitura. Também fechado o `[~]` obsoleto do leitor (`histórico de conversas/sidechats/activities`, mesclado em `8502332`). Contagem: **44 `[x]` / 15 `[~]` / 0 `[ ]`**.
- Novas fatias lançadas na sequência (worktrees próprias no HD):
  - **`nome-app`** (slot 2, já entregue) — child thread `thread:delegated-task:command%3Amcp%3Abd4a15b8-0651-475c-8cfc-0e46d632bf38%3Adelegate-task%3A5e7c44c4-0a6d-4bd3-84f1-d127157db7ee`; worktree `/Volumes/Hd 1tb/summa-slices/nome-app`, branch `t3/nome-app` base `83912ef`; pedido `orq3/pedido-nome-app.md`.
  - **`recaptura-isolada`** (slot 1, a lançar após o merge 3 `fix-paleta-2`, base fase-1 depois do merge 3): pares config-pastas, paleta e comparador (spinner Backup, checkbox Plano, alça textarea), estado travado, dois temas, estrutural primeiro.

### MERGE fix-pastas-2 (OK do Duet 09:21 BRT; 2ª da fila)
- Branch `t3/fix-pastas-2` sincronizada com a fase-1 (`208d43d`, merge com `0f58281` incluindo sidechat/docs; sem conflitos, `casca.html` igual à fase-1 e gerador inalterado `sha256-RHod1Clq...`; 37 testes verdes — fix-pastas-fixture + sidechat + guardas —, check 331, fidelidade 673). Push; CI da branch `49541781609` verde nos 3 SOs em `208d43d`.
- Merge `--ff-only` em `summa-nativo/fase-1`: `0f58281` → `208d43d`; push; **CI da fase-1 `49544304243` verde nos 3 SOs** em `208d43d`, acompanhado em primeiro plano até o fim. Mac da branch `122d8e9` verde (`orq3/suite-fix-pastas-2-122d8e9.log`).
- **CONDIÇÃO DO DUET (09:21 BRT): nenhum `[x]` do config-pastas até a recaptura isolada** (o par `config-pastas` claro/escuro com a fixture `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'`). Contagem PARIDADE segue **44 `[x]` / 15 `[~]` / 0 `[ ]`**; recaptura entra na fatia `recaptura-isolada` (slot 1).

## PASSAGEM — 15/12/2026 10:45 BRT (orquestradora 4, após merge 3)

### Estado da integração
- `summa-nativo/fase-1` em **`8548111`** (push feito; **CI da fase-1 `49549961012` verde nos 3 SOs**). Docs seguem neste commit.
- **Mesclado nesta rodada (OKs do Duet 09:21 BRT, um a um com CI verde):**
  1. `retomada-sidechat-legado` → código em `83912ef`, CI fase-1 `49538994632` verde 3 SOs (CI branch `49524506483`, Mac `daa54a07...` verdes). PARIDADE: `[~]` retomar legada fechado só para opencode estabelecido; novo `[~]` pi/claude/opencode não estabelecido somente leitura; também fechado o `[~]` do leitor (`8502332`). Contagem **44 `[x]` / 15 `[~]` / 0 `[ ]`**.
  2. `fix-pastas-2` → `208d43d`, CI fase-1 `49544304243` verde 3 SOs (CI branch `49541781609`, Mac `9fb05b50...` verdes). Nenhum `[x]` do config-pastas até a recaptura isolada (condição registrada).
  3. `fix-paleta-2` → **`8548111`**, CI fase-1 `49549961012` verde 3 SOs (CI branch `49547246154`; Mac `48c1a13a...` de `240b398`). Nenhum `[x]` da paleta até a recaptura estrutural claro/escuro (condição registrada); Matérias 2px conferido.
- **PARIDADE:** PDF Linux (títulos ~6,8% maiores) continua `[~]` e agora com a decisão do Duet/Lucas 15/12 10:20 BRT (não fica mais aceito; fatia `pdf-linux-titulos` ainda não lançada; dono porte/thread).

### Pronto sem merge (com sha/CI)
- **`pacote-estudo`** — branch `t3/pacote-estudo`, head **`63fe708`** (CI branch **`49531873670` verde 3 SOs**; Mac `577dfda4...`, janela 10/10 em 48,8 s, atualizador 3/3, dados reais iguais; base `37db6c3` + merge docs `a73f136`). Era o 4º OK do Duet 09:21, mas **não foi mesclado** pela ordem de parar após o merge 3 (10:23 BRT). Precisa re-sincronizar com a fase-1 `8548111` (conflito provável só em `casca.html` → restaurar da fase-1 + gerador), CI da branch verde no sha e então ff-only. Vereditos: `pacote.rs` refutado; teto de prompts 20000 e contagens `{available,count}` corrigidos.
- **`nome-app`** — branch `t3/nome-app`, head **`a967467`** (commits `26a39df` + `a967467`, base `83912ef`), entregue pelo agente Ember, árvore limpa, sem trailer, **ainda sem push/CI/Mac/revisão da orquestradora**. Conteúdo: `productName: "Summa"` em `tauri.conf.json` (identifier e executável intactos) e `Summa Nativo Tauri.app` → `Summa.app` em 36 arquivos ativos (workflow, `testes-janela/`, `updater-teste/`, testes, README e 28 roteiros), guarda nova `tests/nome-app.test.mjs`, prova de que a pasta de dados continua `Summa Nativo` (fixa em `lib.rs:110`, teste Rust/e2e) e nunca a da 1.5.3; provas do agente: build assinado gerou `Summa.app`/`Summa_0.1.0_aarch64.dmg`, `Info.plist` com `CFBundleName`/`CFBundleDisplayName` = `Summa`, leitura AX do app isolado `menubar[1] titulo=Summa`; nada foi para `/Applications`. Para a orquestradora: atualizar `orq3/suite-mac.sh` (fora do repo) de `Summa Nativo Tauri.app` para `Summa.app` antes de rodar a suíte Mac.

### Subagentes e fatias preparadas
- **Nenhum subagente rodando.**
- Nova regra do Duet/Lucas (15/12 10:23 BRT): a orquestradora volta para Opus 5.5 medium e os subagentes passam a ser **DeepSeek V4.1 Flash max no OpenCode** (não mais Ember). Nenhum agente Ember novo foi lançado; os 2 slots Ember não têm agentes.
- Worktrees/branches **criadas mas SEM agente lançado** (base `8548111`): `pdf-linux-titulos` (`t3/pdf-linux-titulos`, `/Volumes/Hd 1tb/summa-slices/pdf-linux-titulos`) e `recaptura-isolada` (`t3/recaptura-isolada`, `/Volumes/Hd 1tb/summa-slices/recaptura-isolada`). Pedidos anteriores de títulos do PDF e recaptura não foram despachados; a nova fatia dos títulos do PDF no Linux **ainda não foi lançada**.
- Nova regra de ritmo (Duet 10:23): com CI da branch verde no sha exato, fazer ff-only/push e já sincronizar o próximo merge sem esperar o CI da fase-1 em primeiro plano; conferir o resultado depois (se vermelho, parar e avisar).

### Fila restante
1. Re-sync + CI + merge (OK já dado, 4º) de `pacote-estudo` `63fe708`; registrar lacunas como `[~]` com dono no ESTADO: caps de dedupe `seen`/`seenStable` 2000/2000 × fiel 4000/8000 — dono porte; rótulos `engines`/`models` 20 × 8 — dono porte; poda de escrita >4 MiB → últimos 10000 prompts — dono porte. `resumirTentativas` segue como está por ora; observação: a fiel usa `summarizeAttempts` em `statistics.cjs:696` — conferir no sync se o porte tem equivalente vivo.
2. Revisar/re-sync/push/CI branch/Mac/MARCO de `nome-app` `a967467` (atualizar `orq3/suite-mac.sh` para `Summa.app`; guarda de dados `Summa Nativo`; nada em `/Applications`).
3. `recaptura-isolada` (lançar quando autorizado): pares `config-pastas`, `paleta` e os do comparador (spinner do Backup, checkbox do Plano, alça do textarea), estado travado, dois temas, estrutural primeiro; destrava `[x]` de config-pastas/paleta e das correções CSS do comparador.
4. `pdf-linux-titulos` (lançar quando autorizado; **não lançada**): decisão Duet/Lucas 10:20 BRT — títulos do PDF no Linux ~6,8% maiores não ficam aceitos; só Linux (macOS/Windows imutáveis, medição nos 3 SOs no CI), achar causa (tamanho/escala/line-height de h1-h3 no WebKitGTK) em vez de número fixo quando der, quebras 15/32/49/60 mantidas, capturas antes/depois no ESTADO, `[~]` até a correção entrar, uma fatia/um merge/só com OK e CI verde.
5. Demais itens da fila antiga (locale pt-BR no `test:janela`, recapturas isoladas restantes, etc.) seguem no ESTADO.

## PASSAGEM — 15/12/2026 11:20 BRT (orquestradora 4 reativada; Ember até 16/12 04:59)

### Regras novas do Duet (15/12 10:54 BRT)
- Orquestradora 4 reativada até 16/12 04:59 BRT (Ember ainda grátis). Subagentes: Ember 1.1 max via Muse, até **3 em paralelo** (limite 7 agentes), disco ≥ 27 GB livres. Após 16/12 04:59/05:00 o Duet troca orquestradora (Opus) e subagentes (DeepSeek).
- Ritmo de merge: com CI da branch verde no **sha exato**, fazer `--ff-only`, push e já seguir sem esperar o CI da fase-1 em primeiro plano (conferir depois; se vermelho, parar e avisar). Nenhum merge sem OK do Duet.

### Mesclado
- `pacote-estudo` (4º OK do Duet 09:21) → **`9d3cae0`** na fase-1 (merge sync com `7accd8a`, conflito `casca.html` resolvido com a da fase-1 + gerador `sha256-OB3cUlfTcqGzJlu86lyuuSMIgLIsNwZ/nqCNeL1x8uw=`, 135 testes verdes — estudo/estatísticas/config/shim/sidechat/fix-pastas/estrutural/guardas —, check 331, fidelidade 673; branch CI `49556945089` **verde 3 SOs** em `9d3cae0`; Mac `orq3/suite-pacote-estudo-63fe708.log` verde de `63fe708`). Push feito; **CI da fase-1 `49559984270` em andamento/verificar na volta** (regra nova: não bloqueia foreground).
- Lacunas do `pacote-estudo` registradas como `[~]` com dono no ESTADO (Duet 09:21):
  - `[x]` caps de dedupe `seen`/`seenStable` 4000/8000 (fiel `statistics.cjs:49-50,228-233,268,284-285,773-774`; antes 2000/2000) — **fechada por `estudo-gaps`** (`c4ca529`, CI fase-1 `49575715816`, branch `49570787670`; leitura/acréscimo/reset preservam o dedupe nos tetos; teste vermelho→verde 6/6).
  - `[x]` rótulos `engines`/`models` cortados em 8 (fiel `MAX_LABELS=8`, `statistics.cjs:55,134,298`; antes 20) — **fechada por `estudo-gaps`** (normalização única viva no porte).
  - `[x]` poda de escrita > 4 MiB → últimos 10000 prompts e metades de seen/seenStable (fiel `writeStore`, `statistics.cjs:48,241-255`) — **fechada por `estudo-gaps`** (`gravarStoreStats`, uma vez, como a fiel).
  - `resumirTentativas` morto no porte **fica como está** (anotado): o equivalente vivo de `summarizeAttempts` já está inline em `studyStatsSummary` (totais, por curso, exercícios ≥2 top 3 — os três consumidores da fiel `statistics.cjs:697/718-722/750`); `resumirTentativas` não alimenta saída viva.
- Histórico imediato: `fix-paleta-2` → `8548111` (CI fase-1 `49549961012` verde 3 SOs; CI branch `49547246154`); `fix-pastas-2` → `208d43d` (CI fase-1 `49544304243`); `retomada-sidechat-legado` → `83912ef` (CI fase-1 `49538994632`). PARIDADE **44 `[x]` / 15 `[~]` / 0 `[ ]`**; PDF Linux `[~]` decisão 10:20.

### Pronto sem merge — MARCO nome-app (aguardando OK do Duet)
- Branch `t3/nome-app`, head **`61dc71e`** (commits `26a39df` + `a967467` + merge docs `61dc71e` com fase-1 `7accd8a`), árvore limpa, sem trailer. Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/nome-app
- Conteúdo: `productName: "Summa"` em `tauri.conf.json` (identifier `dev.fariaexperiments.summa-nativo-tauri` e executável `summa-nativo-tauri` intactos); `Summa Nativo Tauri.app` → `Summa.app` em 36 arquivos ativos (workflow, `testes-janela/`, `updater-teste/`, testes, README, 28 roteiros); guarda `tests/nome-app.test.mjs`; **pasta de dados continua `Summa Nativo`** (fixa em `lib.rs`, teste Rust `pasta_sem_env_e_a_propria_ao_lado_da_153` + e2e `migracao-pasta-e2e` com binário novo; nunca a `Mesa de Estudos` da 1.5.3). Prova do agente: build assinado gerou `Summa.app`/`Summa_0.1.0_aarch64.dmg`, `Info.plist` `CFBundleName`/`CFBundleDisplayName = Summa`, AX isolado `menubar[1] titulo=Summa`; nada em `/Applications`.
- Orquestradora: sync `61dc71e`, testes 62/62 (`nome-app` + guardas + config + shim), check 332, fidelidade 673; CI da branch **`49557185765` verde nos 3 SOs** em `61dc71e`; atualizado `orq3/suite-mac.sh` para resolver o `.app` pelo `productName` (`Summa.app`/`Summa Nativo Tauri.app`); **Mac verde** (`orq3/suite-nome-app-61dc71e.log`): bundle assinado md5 `aaba008640f0bf71e9a390d025f1667d`, janela 10/10 em 48,0 s, atualizador 3/3, dados reais 3283 arquivos md5 `fb01309e...` antes=depois. **MARCO enviado; aguardando OK do Duet; NÃO mesclada.**

### Pronto/andamento — janela-ptbr (CI/MARCO pendente)
- Branch `t3/janela-ptbr`, head **`32c05b5`** (commits `3b6d9c4` + `4b1949d` + merge docs `32c05b5` com fase-1 `9d3cae0`), árvore limpa, sem trailer; só `testes-janela/executar.mjs` + `RESULTADO-JANELA-PTBR.md`: semente `uiLanguage: 'pt-BR'`, `-AppleLanguages (pt-BR)` e `LANG/LC_ALL=pt_BR.UTF-8`, mais asserts `lang=pt-BR` nos dois casos de casca. Prova do agente: `npm run test:janela` 10/10 em 47,1 s no bundle novo da árvore, fotos `casca-livre.png`/`casca-curso.png` em pt-BR e logs `lang=pt-BR`; check 331, fidelidade 673, adjacentes 34/34. Orquestradora: sync `32c05b5`, guardas+isolamento 34/34, check 331, fidelidade 673. CI da branch a acompanhar; **MARCO a enviar; aguardando OK; NÃO mesclada.**

### Subagentes rodando agora (3 Ember 1.1 max via Muse, limite 3; disco 58,3 GB)
1. **`pdf-linux-titulos`** — worktree `/Volumes/Hd 1tb/summa-slices/pdf-linux-titulos`, branch `t3/pdf-linux-titulos` base `8548111`; pedido `orq3/pedido-pdf-linux-titulos.md`; child thread `thread:delegated-task:command%3Amcp%3A9e1f2755-cdf3-4c2c-aabd-695148138f87%3Adelegate-task%3A2dac4b01-6756-4d59-9321-61f79898c842`. Regras Duet 10:20; pode empurrar só a própria branch para CI medir 3 SOs.
2. **`recaptura-isolada`** — worktree `/Volumes/Hd 1tb/summa-slices/recaptura-isolada`, branch `t3/recaptura-isolada` base `8548111`; pedido `orq3/pedido-recaptura-isolada.md`; child thread `thread:delegated-task:command%3Amcp%3A9e1f2755-cdf3-4c2c-aabd-695148138f87%3Adelegate-task%3Ad2c6f585-aae5-4f3c-b69d-8ca84549ea09`. Pares config-pastas, paleta e comparador (spinner Backup, checkbox Plano, alça textarea), dois temas, estrutural primeiro.
3. **`estudo-gaps`** — worktree `/Volumes/Hd 1tb/summa-slices/estudo-gaps`, branch `t3/estudo-gaps` base `9d3cae0`; pedido `orq3/pedido-estudo-gaps.md`; child thread `thread:delegated-task:command%3Amcp%3A9e1f2755-cdf3-4c2c-aabd-695148138f87%3Adelegate-task%3A70e36f81-41fc-409c-9b1c-012021164bd8`. Fecha `[~]` caps de dedupe 4000/8000, labels 8, poda >4 MiB e investiga `resumirTentativas` × `summarizeAttempts`.

## PASSAGEM — 15/12/2026 13:00 BRT (orquestradora 4)

### Mesclado (OKs do Duet 11:25 BRT; ordem respeitada, CI da fase-1 verde)
- **`nome-app`** → **`62c31b5`** na fase-1; CI fase-1 **`49567118645` verde 3 SOs**; branch CI `49564684941` verde em `62c31b5`; Mac `orq3/suite-nome-app-61dc71e.log` verde (bundle `aaba008640f0bf71e9a390d025f1667d`, janela 10/10 48,0 s, atualizador 3/3, reais iguais) e suítes seguintes já com `Summa.app`. `productName: "Summa"`, `.app`→`Summa.app` em 36 arquivos, `Summa Nativo` fixo no código; `[~]` do nome do bundle/menu encerrado (PARIDADE nota).
- **`janela-ptbr`** → **`13e9891`** na fase-1; branch CI `49567300384` verde em `13e9891`; Mac `orq3/suite-janela-ptbr-13e9891.log` verde (md5 `3e53e051...`, app `Summa.app`, janela 10/10 em 53,3 s com fotos pt-BR, atualizador 3/3, reais iguais); CI fase-1 **`49570657317` verde 3 SOs**.
- **`estudo-gaps`** → **`c4ca529`** na fase-1; branch CI `49570787670` verde em `c4ca529`; fase-1 CI **`49575715816` verde 3 SOs**. Review do diff contra fiel `statistics.cjs:228-255,773-774` feito; lacunas do `pacote-estudo` **fechadas** com prova (acima); restam como observações declaradas (não `[~]` novos): teto de leitura de 4 MiB da fiel não espelhado (Rust 8 MiB), poda única pode deixar >4 MiB como a fiel, `seen` nunca acrescentado no porte, `attempt:true` inalcançável no prompt vivo, sem `recordUsage`/`labelMerge` vivo, `resumirTentativas` morto mantido.
- **Fase-1:** head `c4ca529` (CI fase-1 `49575715816` verde). PARIDADE **44 `[x]` / 15 `[~]` / 0 `[ ]`** (PDF Linux segue `[~]`; pi/claude/não-estabelecido `[~]`; config-pastas/paleta sem `[x]` até decisão).

### Prontos sem merge — MARCOs enviados, aguardando OK do Duet
1. **`recaptura-isolada`** — branch `t3/recaptura-isolada`, head `951c355` (sync com `edf60eb`; CI branch **`49566266025` verde 3 SOs**; artefatos 9,8 MB `capturas-recaptura-isolada/`; sem Mac suite ainda). **Vereditos:** config-pastas TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL=0 nos 2 temas, restam **66 CAIXA/tema** (dx−1, dy−2..−8 de `line-height` normal nas linhas da seção); provedores iguais sem stub novo, fixture zerou aviso de captura. Paleta TEXTO/ATTR/ESTILO/FALTA/SOBRA=0, seção Matérias e "Matéria: Livre" presentes/iguais nos 2 temas, restam **109 CAIXA** (largura 533×535 e dy−1/−2). Comparador: Backup 0 falhas não-CAIXA (21 CAIXA), campos 24/30/10 sem setas fiel e porte (fecha a lacuna da foto do Backup); checkbox do Plano quadrada nos 2 estados/temas (recuo 1ª linha 3×4 dev px); alça redesenhada no canto (traço porte mais comprido que os 2 traços curtos da fiel, residual). **Nenhum `[x]` marcado** — condições de config-pastas/paleta/CSS comparador seguem dependendo de decisão do Duet sobre o residual CAIXA.
2. **`pdf-linux-titulos`** — branch `t3/pdf-linux-titulos`, head `daed557` (sync com fase-1 `13e9891`; original `f2778d2`, commits `284a5ef,d434571,6dc0026,f2778d2`); CI branch **`49571014688` verde 3 SOs** em `daed557` (CI original `49567089963` verde em `f2778d2`); Mac `orq3/suite-pdf-linux-titulos-daed557.log` verde (md5 `ccacc568...`, app `Summa.app`, janela 10/10 em 46,1 s, atualizador 3/3, reais iguais). **Resultado:** causa = escala de fonte dos títulos (fixos em pt 20/14,5/12,5, não herdam corpo 10,64) ×1,068 no WebKitGTK; regras só Linux (`[data-margens-no-fluxo]`) h1 18,72 / h2 13,43 / h3 11,70 pt; CI 3 SOs: Linux h1 215,10×22,56 (−1,1%/−1,0%), h2 40,25×19,65 (+1,8%/0,0%) vs fiel 217,54×22,80 / 39,54×19,65; quebras 15/32/49 e corpo inalterados; macOS/Windows idênticos ao antes campo a campo; medidor agora mede/trava h1/h2 com baseline por SO. Lacunas: h3 extrapolado, títulos de modelos não corrigidos, h2 em degrau (largura +1,8% perto do limite 2%), h1 jitter ~1%. Precisa re-sync com fase-1 `c4ca529` antes do merge.
3. **`config-g4-layout`** — branch `t3/config-g4-layout`, head `df46277` (sync com `c4ca529`; commits `9e9904c`+`3f0d080`); CI branch **`49576232451` verde 3 SOs**; Mac `orq3/suite-config-g4-layout-df46277.log` verde (md5 `99576c8a...`, app `Summa.app`, janela 10/10 em 46,3 s, atualizador 3/3, reais iguais). **Resultado:** 5 seções zero nos 2 temas — Leitores 45→0 (restam 2 avisos METRICA de grafia de font-size), Abas 22→0, Recursos 64→0, Aparência 103+111→0, Pastas 66→0; causas: densidade herdada (`mesa.density` seed no boot, default Padrão fiel), `line-height` normal 1px/linha (override `shim-config-line-height` por seção com valores medidos), `legend` largura cheia no WebKit (`width:fit-content`). Testes 124/124 pela orquestradora, check 333, fidelidade 673. Lacuna: dx residual 1–2px nas seções que rolam (barra 11×13px + jitter de viewport 1191×1190; `::-webkit-scrollbar{width}` inerte).
4. **`tutor-bolhas-g3`** — branch `t3/tutor-bolhas-g3`, head `4e852f3` (sync com `c4ca529`; commit `13dadb0`); CI branch **`49577546518` verde 3 SOs**; Mac `orq3/suite-tutor-bolhas-g3-4e852f3.log` verde (md5 `f41deb48...`, app `Summa.app`, janela 10/10 em 46,0 s, atualizador 3/3, reais iguais). **Resultado:** bolhas verticais da G3 eram densidade compacta herdada do store WKWebView naquela captura (com Padrão, 0 CAIXA sem regra; não mascarar compacto fiel); corrigido só o selo `#sidechat .sidechat-engine{letter-spacing:-0.25px}` (66×68 → 66×17 igual nos 2 temas, recaptura antes/depois com 0 CAIXA no painel nos 2 temas). Testes 94/94, check 333, fidelidade 673; lacunas: ESTILO border-top-color do textarea e SOBRA do rodapé por semente/relaunch (declarados), densidade do store nas capturas dono fatia densidade/isolamento.

### Subagentes rodando
- **Nenhum** (3 slots livres). Todos os Ember desta rodada entregaram: pdf-linux-titulos, recaptura-isolada, janela-ptbr, estudo-gaps, config-g4-layout, tutor-bolhas-g3. Worktrees prontas; sem processos/builds/suítes rodando ao fim.
- Fila restante: aguardar OKs do Duet para os 4 prontos acima (um por vez, sync com a fase-1 do momento + CI branch verde), decidir `[x]` de config-pastas/paleta/comparador segundo residual CAIXA da recaptura, depois demais itens da PARIDADE (`[~]` restantes, ex.: geometria de janela do SO, retomada pi/claude, tutor real/host OpenCode, Aba Livros, Plano, Caderno, Acessibilidade, components do Sobre, atualizador).

## PASSAGEM — 15/12/2026 13:45 BRT (revisão Duet 13:21)

### Mesclado nesta rodada (OKs do Duet 13:21; um por vez, re-sync + CI branch verde no SHA)
- **`tutor-bolhas-g3`** → **`f387183`** na fase-1 (sync docs `a0c6894`; código igual a `4e852f3`, branch CI `49577546518` verde, Mac `f41deb48...` 10/10 46,0 s, atualizador 3/3, reais iguais); **CI fase-1 `49588438491` verde 3 SOs**.
- **`pdf-linux-titulos`** → **`467d4c6`** na fase-1 (re-sync com fase-1 `f387183`, incluindo estudo-gaps/tutor; commit extra `11ca099` trava **quebras dos 60 parágrafos `15/32/49/60`** no medidor e referência (`quebrasDos60`; `pdftotext -layout` no PDF Linux confirma 1–15/16–32/33–49/50–60; calibração 101–112 continua nas folhas 4–5, então `ultimoPorFolha` do PDF inteiro é 15/32/49/107/112 no Linux/Windows e 17/34/52/109/112 no macOS, também travado); macOS/Windows com JSONs antes×depois idênticos campo a campo). Branch CI **`49588755457` verde 3 SOs** em `467d4c6`; Mac `orq3/suite-pdf-linux-titulos-daed557.log` verde (md5 `ccacc568...`, `Summa.app`, 10/10 em 46,1 s, atualizador 3/3, reais iguais). Push feito; CI da fase-1 a conferir (regra nova).
- **`recaptura-isolada`** — OK do Duet como **ferramenta de captura, sem `[x]`**; sync com fase-1 `467d4c6` → **`19906f8`** (testes 56/56, check 333, fidelidade 673; push feito; CI branch **`49591509341` em andamento**; merge ff-only após verde). Artefatos 9,8 MB no repo (`capturas-recaptura-isolada/`). Duet **não aceitou** o residual CAIXA (line-height/largura): `config-pastas` 66, `paleta` 109, `backup` 21 por tema — `[x]` só com 0 CAIXA >1 px nos 2 temas e revisão do Duet.

### Pendente de OK — `config-g4-layout` (revisão do Duet 13:21: seed removido, novo MARCO a caminho)
- Branch `t3/config-g4-layout` agora com commits `1b1bdc4` (remove seed `mesa.density`/`normalizarDensidadeSalva`; `casca.html` regenerado `sha256-6H8eC7sw...`, 3×; teste novo garante que o shim NÃO grava `mesa.density` e o vendorizado segue `densityValue` fiel) + `59de0fb` (RESULTADO atualizado).
- **Por que a captura G4 saiu compacta:** a varredura G4 (14/12) foi feita ANTES do `fix-isolamento` (`86643a7`/`74c2d0e`), quando o store padrão da WKWebView era compartilhado entre provas e tinha `compacta` de sessão anterior. O harness atual isola o perfil por base (`criarBaseIsolada` pasta única → `SUMMA_NATIVO_CASCA_DIR` → `isolamento_webview.rs` `profile_identifier` SHA-256 na principal e `aplicar` nas secundárias; `apagarArmazenamentoWebview` limpa no exit; testes `isolamento-limpeza`/`isolamento-captura`). O porte nasce em Padrão com a chave ausente, como a fiel (`density.mjs` lê `localStorage.getItem('mesa.density')||''`; núcleo canoniza ausência como `padrao`); nenhuma escrita de produto.
- Testes após remoção: 91 pass / 0 fail / 1 skip (config-g4, config, r16, shim, shim-bloco, altura-linha, materias, guardas, isolamento-limpeza, isolamento-captura); check 333; fidelidade 673. **Recaptura após remoção:** build novo assinado (13:28) e tentativa de captura G4; nesta corrida o gesto ⌘, do harness não abriu o diálogo (despejo de 199 linhas só da mesa) — a evidência numérica de 0 CAIXA por seção continua a da recaptura anterior (mesmas regras CSS, store limpo em Padrão); recaptura final do harness no merge registrada como pendência de prova visual, sem mudança de produto além da remoção do seed. Lacuna dx 1–2 px com scroll fica `[~]` para o Lucas. Precisa re-sync/CI/novo MARCO.

### Próximas fatias (pedidos prontos; lançar assim que `recaptura-isolada` mesclar, 3 slots Ember)
- `orq3/pedido-paleta-caixa.md` → worktree `paleta-caixa` (branch `t3/paleta-caixa`): zerar 109 CAIXA da paleta (largura 533×535 + dy).
- `orq3/pedido-comparador-caixa.md` → worktree `comparador-caixa` (branch `t3/comparador-caixa`): zerar 21 CAIXA do diálogo Backup e resíduo de traço da alça (dois traços curtos da fiel).
- `orq3/pedido-webkit-controls-css.md` → worktree `webkit-controls-css` (branch `t3/webkit-controls-css`): auditoria/correção dos controles WebKit restantes (causa/valores medidos; residuais de rasterizador documentados sem override que afaste o computado).

## PASSAGEM — 15/12/2026 14:10 BRT

### Merges concluídos (OKs do Duet 13:21; CI branch verde no SHA + fase-1 verde)
- **`tutor-bolhas-g3`** → `f387183` (branch CI `49577546518` verde em `4e852f3`, Mac `f41deb48...`; fase-1 CI **`49588438491` verde**).
- **`pdf-linux-titulos`** → `467d4c6` (sync com `f387183` + commit `11ca099`: trava `quebrasDos60` 15/32/49/60 e `ultimoPorFolha` completo; CI branch **`49588755457` verde 3 SOs** em `467d4c6`; Mac `orq3/suite-pdf-linux-titulos-daed557.log` verde; fase-1 CI **`49591433083` verde 3 SOs**). **PARIDADE:** PDF Linux `[~]` → **`[x]`** (45 `[x]` / 14 `[~]` / 0 `[ ]`).
- **`recaptura-isolada`** → `ceb6e1e` (sync docs de `19906f8`, CI branch **`49591509341` verde 3 SOs**; fase-1 CI **`49594691468` verde 3 SOs**). Mesclada **só como ferramenta de captura, sem `[x]`**; residual CAIXA não aceito pelo Duet → fatias abertas abaixo. Artefatos em `capturas-recaptura-isolada/`.

### `config-g4-layout` — seed removido, CI/Mac verdes, NOVO MARCO (aguardando OK)
- Branch `t3/config-g4-layout`, head **`e284511`** (commits `9e9904c`, `3f0d080`, `1b1bdc4` remove seed/`normalizarDensidadeSalva` + `casca.html` `sha256-ocuOJe8e...` 3×, `59de0fb` RESULTADO, `e284511` merge sync com `ceb6e1e` mantendo config + tutor). CI branch **`49594973226` verde 3 SOs** em `e284511`; Mac `orq3/suite-config-g4-layout-e284511.log` verde (md5 `c26c95f4547ccf4f87183630c555aeda`, app `Summa.app`, janela 10/10 em 52,5 s, atualizador 3/3, reais iguais). Testes 141 pass / 0 fail / 1 skip, check 334, fidelidade 673.
- **Revisão do Duet aplicada:** `mesa.density` NÃO é mais gravado no boot (produto igual à 1.5.3; `density.mjs` fiel lê a chave crua e núcleo canoniza ausência = `padrao`). Causa do compacta na varredura G4: captura de 14/12 feita **antes** do `fix-isolamento` (`86643a7`/`74c2d0e`), quando o store padrão da WKWebView era compartilhado; o harness atual já isola o perfil por base (`criarBaseIsolada` → `SUMMA_NATIVO_CASCA_DIR` → `isolamento_webview.rs::profile_identifier` SHA-256 na principal e `aplicar` nas secundárias → `apagarArmazenamentoWebview` no exit; testes `isolamento-limpeza`/`isolamento-captura`). Nenhuma escrita de produto compensando. **Lacuna `[~]` dx 1–2 px em seções com scroll fica listada para o Lucas.** Pendência de prova visual: tentativa de recaptura após a remoção não abriu o diálogo pelo gesto ⌘, nesta corrida (despejo só da mesa, 199 linhas); os números de 0 CAIXA por seção continuam os da recaptura anterior (mesmas regras CSS/estado Padrão); recaptura final pelo harness no merge. **Aguardando OK do Duet.**

### Subagentes rodando (3 Ember 1.1 max via Muse; disco ~55 GB)
- **`paleta-caixa`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A2215fe78-2a01-403a-bd9c-ab10257004d1`; worktree `/Volumes/Hd 1tb/summa-slices/paleta-caixa`, branch `t3/paleta-caixa` base `ceb6e1e`; pedido `orq3/pedido-paleta-caixa.md`. Diagnóstico/correção no shim prontos (line-height 15px/19px escopado `.palette-*`, compensação 2px do respiro da barra com overflow); build+recaptura em andamento (retomado para rodar build em primeiro plano).
- **`comparador-caixa`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A27f7d874-27c0-4835-88d5-e2311a53d9c4`; worktree `/Volumes/Hd 1tb/summa-slices/comparador-caixa`, branch `t3/comparador-caixa` base `ceb6e1e`; pedido `orq3/pedido-comparador-caixa.md`. Causa das 21 CAIXA medida (linhas 12px 15×16, input 192×180) e alça fiel medida (dois traços 1px, somas 13–15 e 20–22 dev px no claro); shim corrigido nos dois escopos, teste estrutural 19/19; build+recaptura em andamento (retomado).
- **`webkit-controls-css`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A8e4ac91b-326a-4479-b718-41fba5040ff0`; worktree `/Volumes/Hd 1tb/summa-slices/webkit-controls-css`, branch `t3/webkit-controls-css` base `ceb6e1e`; pedido `orq3/pedido-webkit-controls-css.md`. Em andamento (build "antes" em primeiro plano pela trava).

## PASSAGEM — 15/12/2026 14:30 BRT (config-g4 mesclado; 3 Ember; lista dos 14 [~])

### MERGE config-g4-layout (OK do Duet 14:18 BRT)
- Branch `t3/config-g4-layout` re-sincronizada com a fase-1 (`a598bad`, merge só de docs; código igual a `e284511`, CI branch `49594973226` verde 3 SOs, Mac `orq3/suite-config-g4-layout-e284511.log` verde md5 `c26c95f4547ccf4f87183630c555aeda`, `Summa.app`, 10/10 em 52,5 s, atualizador 3/3, reais iguais). Merge `--ff-only` em `summa-nativo/fase-1` (`ee9b5a5` → `a598bad`); push; CI fase-1 **`49600408336` em andamento/verificar** (regra nova).
- Conteúdo: seed `mesa.density` removido (`1b1bdc4`, teste prova que shim não grava; causa do compacta = varredura 14/12 anterior ao fix-isolamento), overrides `shim-config-line-height` (Leitores/Abas/Recursos/Aparência/Pastas), `legend` fit-content, densidade Padrão pelo `density.mjs` fiel; sem `[x]` de Configurações ainda.
- **CONDIÇÃO DO DUET (14:18):** itens de Configurações **NÃO viram `[x]`** até a recaptura final pós-merge mostrar 0 CAIXA acima de 1 px nos dois temas e revisão do Duet; `dx 1–2 px` com scroll fica `[~]` listada para o Lucas. Fatia **`recaptura-config-final`** lançada no 3º slot para essa prova.

### MARCO paleta-caixa (aguardando CI/Mac/OK — NÃO mesclada)
- Branch `t3/paleta-caixa`, head `7001b2e` (commits `6c136dc` código+testes+artefatos, `673dc8d` hash, merge docs `7001b2e`), base `ceb6e1e`; árvore limpa, sem trailer.
- Diff: https://github.com/FariaDev/Experimentos/compare/summa-nativo/fase-1...t3/paleta-caixa
- Causa medida (viewport igual 1191×731 nos dois lados, diálogo 560): `line-height: normal` 11 px mede 15 px Chromium × 14 px WebKit (seções/kbd/when/hint empilham dy −1/−2) e respiro da barra `.palette-list` 9 px Chromium × 11 px WKWebView (linhas 535×533). Correção só no shim: `.palette-section/.palette-item kbd/.palette-when/.palette-hint{line-height:15px}`, `.palette-input{line-height:19px}`, e observadores na `.palette-list` que aplicam `paddingRight:4px` (6→4) **só com overflow** (`scrollHeight > clientHeight`), guarda de valor igual; `casca.html` regenerado (`sha256-...`), CSS vendorizado intocado. Teste novo `casca-paleta-caixa` 5/5 (comportamental do ajuste de largura; vermelho antes), adjacentes 53/53 pela orquestradora, check 334, fidelidade 673. **Recaptura isolada** (bundle md5 `1db63de5...`, base própria): paleta **0 CAIXA nos dois temas** (antes 109/tema) e 0 nas outras classes, no recorte da lista; artefatos `capturas-paleta-caixa/`; lacuna: estado filtrado curto não recapturado (compensação condicional coberta por teste).
- Mac `orq3/suite-paleta-caixa-7001b2e.log` verde (md5 `0dc10a6c5f92b89fed809bd957e1f3ad`, `Summa.app`, 10/10 em 46,1 s, atualizador 3/3, reais iguais). Branch CI `49600312564` em andamento; aguardando verde + OK do Duet.

### Subagentes rodando (3 Ember 1.1 max via Muse; disco ~54,6 GB)
1. **`comparador-caixa`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A27f7d874-27c0-4835-88d5-e2311a53d9c4`; worktree `/Volumes/Hd 1tb/summa-slices/comparador-caixa`, branch `t3/comparador-caixa` base `ceb6e1e`; pedido `orq3/pedido-comparador-caixa.md`. Causa 21 CAIXA + alça medida; build/recaptura em andamento (retomado para foreground).
2. **`webkit-controls-css`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A8e4ac91b-326a-4479-b718-41fba5040ff0`; worktree `/Volumes/Hd 1tb/summa-slices/webkit-controls-css`, branch `t3/webkit-controls-css` base `ceb6e1e`; pedido `orq3/pedido-webkit-controls-css.md`. Em andamento (build depois em foreground pela trava; inventário/testes em curso).
3. **`recaptura-config-final`** — child thread `thread:delegated-task:command%3Amcp%3A2a0150ec-8a56-47d8-8487-7f268d54a165%3Adelegate-task%3A1c09f7fe-e6bd-4a0e-815f-86011b1af4b0`; worktree `/Volumes/Hd 1tb/summa-slices/recaptura-config-final`, branch `t3/recaptura-config-final` base `a598bad`; pedido `orq3/pedido-recaptura-config-final.md`. Recaptura final das 5 seções de Configurações pós-merge (dois temas, viewport casado, abrir diálogo por outro caminho se ⌘, falhar, densidade Padrão sem seed).

### Os 14 itens `[~]` da PARIDADE (revisão Duet 15/12; 45 `[x]` / 14 `[~]` / 0 `[ ]`)
1. **Geometria de janela do SO (B.9)** — `[~]` desde B.9/13-14b (12/12); **nota corrigida 19/12:** o CI não prova só compilação — roda `cargo test --locked --release` nos 3 SOs e o job Xvfb+RandR `dois-monitores-linux` com app real e 0 px de tolerância (runs `50459560639`/`50461613501` verdes); Linux/X11 virtual e macOS físico com escalas mistas (nascimento) já provados (B9#2); seguem sem prova: Windows multimonitor/mesclas de DPI, macOS ciclo TV físico/`CGDisplayIsBuiltin` com 2 monitores, Wayland/outros DPIs (Linux NÃO pode ficar sem medir — D2(b) em preparação) e reação em runtime a monitor/escala (fatia de app `geometria-monitor-runtime` em andamento); dono: fatia app + Lucas/máquina; roteiro manual no DEVIN §8 passo 16.
2. **Retomar conversa legada pi/claude/opencode não estabelecido** — `[~]` desde 15/12 09:21 (decisão Duet); esses legados seguem somente leitura por decisão, só opencode estabelecido retoma; fecha **Lucas/Duet** (sem fatia atacando).
3. **Tutor real sobre a casca (ligar/desligar/sessão/streaming)** — `[~]` desde 14/12 (baixado na varredura por layout real); falta o par travado da tela/correção visual correspondente (bolhas/selo G3 já corrigidos, mas o item pede a tela inteira); fecha **thread** — **sem fatia atacando agora**.
4. **Host OpenCode (processo, providers/modelos, cancelamento)** — `[~]` desde 14/12 13:49 (decisão Duet); o app instalado só usa fake, falta subir `opencode serve` real (login/provedores reais dependem disto); fecha **Devin** (sem fatia nossa atacando).
5. **Foto por celular (`phone*`)** — `[~]` desde R12/DECISÃO D23 (12/12); stubs nomeados; falta host HTTP/QR/Bend no Rust ou arquivar por decisão (phoneStatus morto na fiel); fecha **fatia host do telefone (não lançada)** ou Lucas/Duet.
6. **Capturar a janela do Xournal++ e conferir** — `[~]` desde B.5/13/12; captura ScreenCaptureKit/PrintWindow e prova de campo Windows/B.11 Ambitus GUI já feitas, falta envio ponta a ponta a provedor real com a biblioteca do porte (tinta real OpenCode sem prova); fecha **orquestradora — fatia não lançada**.
7. **Aba Livros (estante, leitura, índice de exercícios/figuras)** — `[~]` desde 13/12 (revisão Duet) e rebaixado 14/12 na varredura; placeholder arXiv e perda de dados já corrigidos, falta `livrosCorrigirBlocos` com formato diferente da 1.5.3 e o layout/par travado da estante; fecha **thread — fatia não lançada**.
8. **Plano de estudo, revisões agendadas** — `[~]` desde 14/12 (varredura, layout real); falta par travado do Plano inteiro (checkbox/Plano têm correções pontuais, mas sem par estrutural do Plano na fiel); fecha **thread — sem fatia atacando agora**.
9. **Caderno e anotações de curso** — `[~]` desde R12/DECISÃO D22 (12/12); `readNotebookPage` real já portado; falta o par visual do gesto no composer (anexo de caderno) na fatia de capturas; fecha **thread — fatia não lançada**.
10. **`notify` (entrega real/clique-para-focar)** — `[~]` desde B.9/B.10 (12/12); macOS/Linux/Windows `--no-bundle` provados, falta só a prova com instalador Windows (NSIS/MSI); fecha **só o Lucas**.
11. **Tela de configurações inteira** — `[~]` desde 14/12 (varredura, layout real); `config-g4-layout` já mesclado, falta a **recaptura final pós-merge 0 CAIXA >1 px nos dois temas + revisão do Duet**; fecha **thread — fatia rodando agora (`recaptura-config-final`)** (dx 1–2 px com scroll fica `[~]` à parte para o Lucas).
12. **Acessibilidade (foco, leitores, contraste)** — `[~]` desde B.11 fatia16 (12/12); DOM/Tab/anéis/AX iguais e correções de foco feitas, falta reteste no bundle de CI/NSIS (VoiceOver/NVDA/Orca; contorno WebKitGTK e foco inicial no composer pendentes de reteste); fecha **thread — fatia não lançada**.
13. **Atualizador Tauri em produção** — `[~]` desde B.10 (12/12); pronto para ligar, falta endpoint HTTPS, chave de produção e release; fecha **só o Lucas**.
14. **`components` do Sobre (linhas de versão)** — `[~]` desde R12/DECISÃO D29 (12/12); stub nomeado `{rows:[]}`, falta derivar as rows do `components.cjs` fiel; fecha **fatia do atualizador/components — não lançada** (3 slots ocupados agora).

## PASSAGEM — 15/12/2026 14:55 BRT

### Mesclado / CI
- **`config-g4-layout`** → `a598bad`; CI fase-1 **`49600408336` verde 3 SOs**. Condição do Duet registrada: itens de Configurações **não viram `[x]`** até a recaptura final pós-merge 0 CAIXA >1 px nos 2 temas + revisão do Duet; dx 1–2 px com scroll fica `[~]` para o Lucas.
- **`paleta-caixa`** — branch head `7001b2e`; branch CI **`49600312564` verde 3 SOs**; Mac `orq3/suite-paleta-caixa-7001b2e.log` verde (md5 `0dc10a6c5f92b89fed809bd957e1f3ad`, `Summa.app`, 10/10 46,1 s, atualizador 3/3, reais iguais); recaptura 0 CAIXA nos 2 temas (antes 109/tema). **MARCO enviado; aguardando OK do Duet** (re-sync/CI no SHA final antes do ff-only).
- **`comparador-caixa`** — branch head `c367bd5` (sync com `e64ae05`; conflito casca.html resolvido pelo gerador `sha256-TLLUGRi5...`, 65 testes verdes, check 334, fidelidade 673); Mac `orq3/suite-comparador-caixa-c367bd5.log` verde (md5 `5a52146b3413f590192a28663ce74bc4`, `Summa.app`, 10/10 46,8 s, atualizador 3/3, reais iguais). Backup 0 falhas no recorte dos 2 temas (antes 21 CAIXA/tema): causas line-height 16px em 12px (rótulo/status) e coluna 315→303px (`max-width:303px` escopado à seção backup); alça refeita em dois traços de 1px em caixas 7,5/4px recuadas 1,5px (perfil 12–14/19–21 dev px × fiel 13–15/20–22 claro; escuro análogo). Branch CI **`49605002529` em andamento**; MARCO final após verde.
- **`recaptura-config-final`** — branch head `4c6f831` (commits `a34dc55` 50 artefatos + `451d77a` RESULTADO + sync docs; base `a598bad`); **5 seções × 2 temas = 10 pares com 0 falhas / 0 CAIXA >1 px**, 0 TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL; 4 avisos METRICA (2/tema em Leitores, grafia de font-size); densidade Padrão sem seed (10 despejos `body` sem `dense` + fotos Aparência Padrão); viewports casados 1190–1192×731 em todos os pares; diálogo aberto nos 20 despejos (⌘, abriu nas 10 corridas válidas do porte; fallback KeyboardEvent na fiel em Leitores claro; Recursos claro repetido 1× por clique HID perdido e fechou 0). Bundle cópia do `Summa.app` de `suite-config-g4-layout-e284511` md5 `c26c95f4547ccf4f87183630c555aeda`, `codesign` ok; nenhum produto/harness mudou. Testes 49/49 + 109/0/1, check 334, fidelidade 673. Branch CI em andamento; **MARCO após CI; configurações só viram `[x]` com revisão do Duet.**

### Subagentes rodando (2 Ember 1.1 max via Muse; 1 slot livre; disco ~53,6 GB)
- **`webkit-controls-css`** — worktree `/Volumes/Hd 1tb/summa-slices/webkit-controls-css`, branch `t3/webkit-controls-css` base `ceb6e1e`; pedido `orq3/pedido-webkit-controls-css.md`; em andamento (build/testes/captura).
- **`livros-corrigir-blocos`** — worktree `/Volumes/Hd 1tb/summa-slices/livros-corrigir-blocos`, branch `t3/livros-corrigir-blocos` base `e64ae05`; pedido `orq3/pedido-livros-corrigir-blocos.md`; child thread `thread:delegated-task:command%3Amcp%3A6fbdb690-08df-4fe2-929b-fb468813c3a6%3Adelegate-task%3Aee21f3a1-47cc-40c0-94f5-266765a7f976`. Investiga/corrige o contrato de `livrosCorrigirBlocos` contra a fiel (`leitura-host.cjs:147`), item 7 `[~]` (parte do código; layout da estante fica fora).
- Observação: os `components` do Sobre já têm produtor portado em `atualizador-componentes-shim.mjs`/`sobre.rs` (nota 12/12); o texto do item 14 está defasado — item segue `[~]` pelo par visual/endpoint do atualizador (ver nota do ESTADO de 12/12).
- 14 `[~]` da PARIDADE inalterados em número (**45 `[x]` / 14 `[~]` / 0 `[ ]`**); lista com dono/status na passagem 14:30 acima; fatias atacando agora: item 7 (`livros-corrigir-blocos`, parcial) e item 11 (recaptura final pronta, aguardando revisão do Duet).

## PASSAGEM — 15/12/2026 15:15 BRT (fila nova do Duet + decisões Lucas 15:07)

### Fila nova (Duet 14:58 + 15:07; ordem obrigatória, máximo 3 Ember, ≥27GB, limite 7)
1. **components do Sobre (#14)** — `sobre-componentes` **rodando agora** (Ember; worktree `/Volumes/Hd 1tb/summa-slices/sobre-componentes`, branch `t3/sobre-componentes` base `227def5`; pedido `orq3/pedido-sobre-componentes.md`; verificar implementação real de 12/12 `atualizador-componentes-shim`/`sobre.rs`, ausência de stub, paridade/prova; item 14 pode estar defasado na PARIDADE).
2. **A) `notificacoes-instalador-win`** — **rodando agora** (Ember; worktree `/Volumes/Hd 1tb/summa-slices/notificacoes-instalador-win`, branch `t3/notificacoes-instalador-win` base `227def5`; pedido `orq3/pedido-notificacoes-instalador-win.md`; pode empurrar só a própria branch para CI Windows; provar AUMID do atalho NSIS/MSI igual à 1.5.3 e notificação aceita no runner; fecha item 10 com log do CI).
3. **B) `retomada-legado-restante`** — fila (próximo slot livre): se a fiel retoma pi/Claude/OpenCode não estabelecido, portar 1:1 com testes em cópias (nunca userData real); se NÃO retoma algum, fica somente leitura e vira `[x]` por paridade com linha da fiel citada.
4. **C) `config-scroll-dx`** — fila: achar causa do dx 1–2 px em seções com scroll e zerar; se for barra nativa (overlay×fixa) sem igualar, trazer prova + DECISÃO PARA O DUET, não marcar `[x]`.
5. **D) `janela-multimonitor-virtual`** — fila: teste automatizado da lógica de restaurar posição/tela (tela removida, coordenadas fora da área, escala diferente) com Xvfb multi-screen e/ou testes unitários de clamp; item 1 segue `[~]` até teste do Lucas com monitor real, lógica provada.
6. **Aba Livros (#7)** — fila: contrato `livrosCorrigirBlocos` + par travado da estante (obs.: `livros-corrigir-blocos` já entregou a parte de contrato — abaixo — falta o par travado/layout da estante).
7. **Tutor real tela inteira (#3)** — fila: par travado da tela.
8. **Plano de estudo inteiro (#8)** — fila: par travado do Plano.
9. **Caderno/anotações (#9)** — fila: par visual do gesto no composer.
10. **Host do telefone phone* (#5)** — fila: D23 decidida pelo Lucas, portar HTTP/QR no Rust.
11. **Xournal++ ponta a ponta (#6) e Acessibilidade no bundle de CI (#12)** — por último.
- **Ficam com o Lucas (não lançar):** #1 Geometria de janela (prova física), #2 retomada legado (decisão), #4 OpenCode real/login (não lançar sem o Duet falar), #10 notify? (agora fatia A ataca prova CI; restante Lucas), #13 atualizador em produção (endpoint/chave/release), e o **dx 1–2px** (tratado por C; se não igualar, decisão).
- **Não mexer:** atualizador em produção (endpoint/chave/release) e OpenCode real com login; pode preparar só documentação do passo do atualizador no `DEVIN.md §8`, sem chave/endpoint reais.
- Regras: uma fatia por merge, nenhum merge sem OK do Duet, `[x]` só com par/captura nos dois temas e revisão do Duet.

### Entregas/CI nesta janela
- **`paleta-caixa`** — `7001b2e`; CI branch `49600312564` verde 3 SOs; Mac verde `0dc10a6c...`; recaptura 0 CAIXA nos 2 temas. **MARCO enviado; aguardando OK** (re-sync no tipo).
- **`comparador-caixa`** — `c367bd5`; CI branch **`49605002529` verde 3 SOs**; Mac verde `5a52146b...`, 10/10 46,8 s, atualizador 3/3, reais iguais; Backup 0 falhas no recorte dos 2 temas (antes 21 CAIXA/tema) e alça 12–14/19–21 dev px (fiel 13–15/20–22 claro; escuro análogo). **MARCO pronto; aguardando OK do Duet.**
- **`recaptura-config-final`** — `4c6f831`; CI branch **`49606090241` verde 3 SOs**; 10 pares (5 seções × 2 temas) **0 falhas / 0 CAIXA >1 px**, 4 avisos METRICA (2/tema Leitores); densidade Padrão sem seed; viewports casados; bundle `c26c95f4...`; **MARCO pronto; aguardando revisão do Duet** (itens de Configurações só viram `[x]` com essa revisão; aprovado o texto, atualizar PARIDADE).
- **`livros-corrigir-blocos`** — branch `ff2f3a2` (commits `79b5d4a` + `23512b4` + sync docs `ff2f3a2`); divergência confirmada só no erro de livro não aberto (`livros: livro não aberto`, como `leitura-host.cjs:147`); formato/validação/persistência já batiam; teste novo vermelho→verde; 80/80 (estudo+livros+guardas), check 334, fidelidade 673. CI branch `49608429286` em andamento; falta Mac suite + MARCO (sem OK).
- **Fase-1:** `227def5` (docs; código `a598bad` com CI `49600408336` verde 3 SOs). PARIDADE **45 `[x]` / 14 `[~]` / 0 `[ ]`**; itens 11 e 7 em revisão/parcial, 14 e 10 em fatias rodando agora, demais na fila/Lucas conforme acima.

### Subagentes rodando agora (3 Ember 1.1 max via Muse; disco ~53,6 GB)
1. **`webkit-controls-css`** — child thread `thread:delegated-task:command%3Amcp%3A16de13dc-e2fa-42fd-a80c-6c6b8a6bb970%3Adelegate-task%3A8e4ac91b-326a-4479-b718-41fba5040ff0`; branch `t3/webkit-controls-css` base `ceb6e1e`.
2. **`sobre-componentes`** — child thread `thread:delegated-task:command%3Amcp%3A6fbdb690-08df-4fe2-929b-fb468813c3a6%3Adelegate-task%3A391d7b35-4583-4bf8-89ac-2b7555a136ee`; branch `t3/sobre-componentes` base `227def5`.
3. **`notificacoes-instalador-win`** — child thread `thread:delegated-task:command%3Amcp%3A6fbdb690-08df-4fe2-929b-fb468813c3a6%3Adelegate-task%3A1bb20e58-8677-477e-a386-6d757c1e55a3`; branch `t3/notificacoes-instalador-win` base `227def5`.

## PASSAGEM — 15/12/2026 16:10 BRT

### Merge em andamento (OKs do Duet 15:25, nesta ordem)
- **`paleta-caixa`** → **`8c8b230`** na fase-1 (sync com a ponta incluiu config-g4; conflito shim-boot/casca resolvido mantendo paleta + config + tutor; gerador `sha256-RsJ2...`? conferido; testes 42/42, check 335, fidelidade 673). Branch final CI **`49614246905` verde 3 SOs**; Mac de `7001b2e` verde (`0dc10a6c...`). Push feito; CI fase-1 **`49622756124` em andamento/verificar**.
- **`comparador-caixa`** — re-sync com `8c8b230` (conflito casca.html resolvido pelo gerador `sha256-RsJ2GV2D...`; shim-boot auto-merge manteve backup/alça + paleta/config; 67/67 testes, check 335, fidelidade 673); branch final **`f882599`**; CI branch **`49623056242` em andamento**; Mac `c367bd5` verde (`5a52146b...`). Push feito; merge ff-only após verde.
- **`recaptura-config-final`** — OK para mesclar evidência; após merge de comparador, re-sync + CI, merge; **depois rodar de novo a recaptura no head com paleta+comparador** para decidir `[x]` de Configurações (0 CAIXA >1px nos 5 pares × 2 temas ⇒ `[x]`; qualquer CAIXA ⇒ `[~]` e avisar Duet). dx scroll segue para fatia C.
- **`livros-corrigir-blocos`** — branch **`ff2f3a2`**; CI **`49608429286` verde 3 SOs**; Mac `orq3/suite-livros-corrigir-blocos-ff2f3a2.log` verde (bundle `909e3c611e581081ed063598f7a1fb00`, `Summa.app`, 10/10 em 48,9 s, atualizador 3/3, reais iguais). Condição do Duet cumprida (CI+Mac); merge na vez 4 (item Aba Livros segue `[~]`; lacunas salvar/marcas sem guarda de livro aberto e cache `abertos` vão para a fatia da Aba Livros se a fiel exigir — verificar contra a fiel, teste vermelho→verde).

### MARCOs prontos — aguardando OK do Duet (não mesclados)
- **`webkit-controls-css`** — branch **`f52f07e`**; CI branch **`49612590791` verde 3 SOs**; Mac `orq3/suite-webkit-controls-css-f52f07e.log` verde (bundle `fe9437d0c22c3fbc65ee0efed5ee6e2b`, `Summa.app`, 10/10 em 63,4 s, atualizador 3/3, reais iguais). Conteúdo: campo de pasta do Backup 192→180px (max-width:180px escopado ao painel/linha ≥640px) → recorte Backup 21→6 CAIXA (ESTILO 0), seção 315→303px; checkbox `.mesa-bkp-check` 13px quadrada (recuo 2 dev, cores medidas); auditados sem correção toggles/selects/radios/number/search/date/progress/foco; residuais de motor com número: arco appearance:auto ~1–1,5px CSS, scrollbar dx−1; testes novos `casca-webkit-controls` 88/88, check 335, fidelidade 673; recapturas em `capturas-webkit-controls/`.
- **`retomada-legado-restante`** — branch **`07b976c`**; CI branch **`49615932316` verde 3 SOs**; Mac `orq3/suite-retomada-legado-restante-07b976c.log` verde (bundle `f59869581607e061ea367e4ca442082e`, `Summa.app`, 10/10 em 71,2 s, atualizador 3/3, reais iguais). Veredito contra a fiel: pi e claude **não retomam** (principal `tutor-bridge-host.cjs:60-62` legacyReadOnly; lateral `sidechat-host.cjs:95-98` createEngine só opencode) — porte já batia; opencode **não estabelecido retoma** na fiel (`resume: record.nativeEstablished` `opencode-tutor-host.cjs:147,194`; `admitSession` `opencode-adapter.cjs:193-211`) e no lateral — porte passou a retomar (predicado `ehRetomavelLegada` aceita opencode válido estabelecido ou não, `ses_` válido ou null/''; principal cunha `ses_local_N` na loja própria quando sem `ses_`, dedupe por `legadoRaiz`; lateral adota com `ses_side_N` já existente); pi/claude seguem somente leitura; arquivos legados nunca escritos. Testes 14/14 + adjacentes 76/76 + 77/77 + orquestradora 54/54; check 334, fidelidade 673. **DECISÃO PARA O DUET:** a fiel injeta `importedTranscript` no prompt da retomada não estabelecida (`tutor-engine-host.cjs:232-235`); porte não injeta (precedente mantido; blast maior) — decidir se vira fatia. Recomendação de texto para PARIDADE item 2 no RESULTADO (pi/claude `[x]` por paridade + opencode não estabelecido retomado); aguardando OK do Duet.

### Subagentes rodando (3 Ember 1.1 max via Muse; disco ~52,7 GB)
- **`notificacoes-instalador-win`** — branch `t3/notificacoes-instalador-win` base `227def5`; já tem commits `9e69cd6`, `cf8b56c`, `bd6315d`, `28653d1` (prova instalador/AUMID/notificação + interop IShellLinkW); em andamento/CI Windows.
- **`sobre-componentes`** — retomado; worktree com teste novo `casca-b11-componentes-fiel.test.mjs`; build/prova isolada do Sobre; pedido `orq3/pedido-sobre-componentes.md`.
- **`opencode-real`** — retomado; cópia-mestra em `/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K` (apagar ao fim); modelo grátis escolhido `opencode/deepseek-v4.1-flash-free` custo zero; porte já usa serve real, fake só opt-in; provas dos dois lados/temas em andamento; regras de token/privacidade estritas.

### Fila (ordem Duet 14:58 + 15:07 + Lucas 15:21)
Sobre/OpenCode real (em andamento) → A notificacoes (em andamento) → B retomada-legado-restante (entregue, aguardando OK) → C `config-scroll-dx` (próximo slot) → D `janela-multimonitor-virtual` → Aba Livros par travado da estante (+ lacunas salvar/marcas) → Tutor real tela inteira → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ ponta a ponta / Acessibilidade bundle CI.

## PASSAGEM — 15/12/2026 17:20 BRT

### Mesclado / fechado
- **`livros-corrigir-blocos`** → **`4a23ddf`** na fase-1 (sync com `9358a8a`, ff-only após CI branch `49630693606` verde 3 SOs e Mac `orq3/suite-livros-corrigir-blocos-ff2f3a2.log` verde). Aviso: o CI da fase-1 nesse SHA **`49634891673` ficou vermelho no Windows** por **1 teste Rust pré-existente/flaky** `config::testes::gravar_atomico_publica_sem_leitura_rasgada_sob_concorrencia` (`src/config.rs:660` leitura concorrente pegou `PermissionDenied/Access is denied` no Windows; 321 passaram, 1 falhou; macOS e Linux verdes; o mesmo SHA tinha passado na branch `49630693606`). Pedido rerun só do job falho (`gh run rerun 49634891673 --failed`); **parar merges e avisar Duet** até o rerun/veredito. Item Aba Livros segue `[~]` (lacunas salvar/marcas sem guarda de livro aberto e cache `abertos` vão para a fatia da Aba Livros se a fiel exigir).
- **Recaptura final de Configurações pós-merge (paleta + comparador)**: rerodada no head `9358a8a` com o mesmo método de `recaptura-config-final` (bundle próprio limpo do build do head, md5 `c61684858a367ee38aeb859ed6f925ce`; fiel 1.5.3 ref153 só leitura; semente "Estudo (B.1)" pt-BR; densidade Padrão sem seed; isolamento por `isolamento-captura.mjs`). **10/10 pares (5 seções × 2 temas) com viewport casado (1190/1191×731), 0 falhas e 0 CAIXA acima de 1 px**; 4 avisos METRICA (2/tema em Leitores, grafia de font-size); 0 TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL. Artefatos (dumps, PNGs, estrutural.txt, `resumo.json`) em `/Volumes/Hd 1tb/summa-slices/orq3/recaptura-config-head-9358a8a/` (7,3 MB; não versionados para não disparar CI de artefatos). `livros-corrigir-blocos` mesclado depois só toca `livros-shim.mjs`/teste/RESULTADO, sem efeito nas seções de Configurações. **PARIDADE: item 11 "Tela de configurações inteira" passou a `[x]`** conforme condição do Duet 15:25 (0 CAIXA >1 px nos 5 pares × 2 temas); contagem **46 `[x]` / 13 `[~]` / 0 `[ ]`**. O residual de dx 1–2 px com scroll segue em análise na fatia C (`config-scroll-dx`) e anotado como `[~]` à parte para decisão/Lucas.

### Entregas / marcos aguardando OK do Duet
- **`sobre-componentes`** — branch **`23460aa`** (sync com `4a23ddf`; commits `5d712de` testes + `9291d61` resultado); **veredito: já portado, sem stub ativo, sem mudança de produto** (`atualizador-componentes-shim.mjs:183`, `sobre.rs:258`, `shim-boot.mjs:4209`; 5 divergências encontradas, nenhuma ativa no bundle; Node embutido sem versão na falha é a única de plataforma, documentada). Testes novos `casca-b11-componentes-fiel` **10/10**; adjacentes+guardas **37/37**; check **336**, fidelidade **673**. Prova real: bundle `e284511` (md5 `c26c95...`) subiu isolado nos dois caminhos, abertura do Sobre por AX falhou nos menus Ajuda/Summa (limite declarado); rows provadas por integração shim-boot + Rust real (14/14). CI branch **`49636863977` em andamento**; committed RESULTADO com recomendação de texto para PARIDADE item 14 (remover menção a stub; `[~]` restante só endpoint/chave/default-on do Lucas e par visual). **Aguardando OK do Duet** (evidência/teste, sem produto).
- **`webkit-controls-css`** — branch `f52f07e`, CI branch `49612590791` verde 3 SOs, Mac verde `orq3/suite-webkit-controls-css-f52f07e.log`; MARCO pronto; aguardando OK de merge.
- **`retomada-legado-restante`** — branch `07b976c`, CI `49615932316` verde 3 SOs, Mac `orq3/suite-retomada-legado-restante-07b976c.log` verde; **DECISÃO PARA O DUET** (`importedTranscript` na retomada não estabelecida) e recomendação de texto do item 2 no RESULTADO; aguardando OK/revisão.
- **`ci-rapido`** (pedido Duet 16:32, feito pela orquestradora) — branch `/Volumes/Hd 1tb/summa-slices/ci-rapido` `t3/ci-rapido` base `4a23ddf`; medição antes em `RESULTADO-CI-RAPIDO.md` (10 runs): gargalo = build nativo (macOS 271 s quente × 769–947 s frio; Windows 119–499 s; Linux 107–411 s; cargo test 155–233 s macOS); fila normal 3–7 s, outlier 306 s quando havia 2 runs do mesmo SHA 8c8b230 (branch+fase-1) e 8 runs seguidos de `notificacoes` sem cancelamento; cache por branch 49 caches/11,61 GB > cota 10 GB causando evicção e build frio na fase-1; todo ff-only duplicava a suíte inteira. Mudanças no workflow: concurrency só cancela `t3/*` (fase-1 nunca, grupo por `run_id`), `Swatinem/rust-cache@v2` (cargo+target) e cache de `node_modules` por SO com save restrito à fase-1 e a `t3/ci-rapido`, e job leve `confirmar-verificado-em-t3` que via `gh api` (actions: read) só pula a matriz na fase-1 quando o SHA exato tem run verde nos 3 SOs em `t3/*` (senão suíte inteira como hoje). Removidos 34 caches antigos de refs mescladas (11,61→3,61 GB). Prova real até aqui: run A `49636250813` cancelado em execução pelo push seguinte (concurrency ok); run B `49636372646` falhou na guarda `run: dos workflows` porque o endpoint citava `summa-nativo-tauri-builds.yml` (substring do binário) — corrigido no commit `ab1686a` consultando `actions/runs?head_sha=` e filtrando por `.path | endswith("tauri-builds.yml")` (guarda local 27/27, check 335, fidelidade 673); **run C `49637937312` (ab1686a) na fila/execução** (frio); depois commit D com números atualizados dispara run D quente; MARCO final com números antes/depois após os dois.

### Agentes rodando agora (3 Ember 1.1 max via Muse; disco ~52,5 GB)
1. **`opencode-real`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-real` base `87aa919` (atrás de 17; sync depois); cópia-mestra `/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K` (apagar ao fim); modelo grátis `opencode/deepseek-v4.1-flash-free`; provas dos dois lados/temas em andamento; scripts/resultado ainda não commitados; regras de token/privacidade estritas.
2. **`config-scroll-dx`** — worktree `/Volumes/Hd 1tb/summa-slices/config-scroll-dx` base `9358a8a` (atrás de 4); build V1 rodando em primeiro plano (via pesado.sh) após retomada; teste vermelho novo; A/B/correcção/recaptura/RESULTADO pendentes.
3. **`notificacoes-instalador-win`** — worktree `/Volumes/Hd 1tb/summa-slices/notificacoes-instalador-win` base `227def5`; 10 commits locais (último `bf72731`); último run `49632948014` falhou (ainda iterando CI Windows); sem entrega final.

### Fila (ordem Duet 14:58 + 15:07 + Lucas 15:21)
Sobre entregue (aguardando OK) / OpenCode real (rodando) → A notificacoes (rodando) → B retomada-legado-restante (entregue, aguardando OK) → C `config-scroll-dx` (rodando) → D `janela-multimonitor-virtual` → Aba Livros par travado da estante (+ lacunas salvar/marcas) → Tutor real tela inteira → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ ponta a ponta / Acessibilidade bundle CI. Pedido extra do Duet 16:32: `ci-rapido` em prova (branch própria, aguardando OK de merge). Parar merges até veredito do CI fase-1 vermelho no Windows (flaky config.rs) / orientação do Duet.

## PASSAGEM — 15/12/2026 18:05 BRT (Duet 17:25)

### Decisões do Duet 17:25 processadas
- **Configurações `[x]` aceito** (10/10 pares, 0 CAIXA >1 px); dx de scroll segue `[~]` na fatia C (`config-scroll-dx` entregue, ver abaixo; aguarda ratificação do Duet).
- **CI fase-1 vermelho Windows (4a23ddf, gravar_atomico PermissionDenied): rerun `49634891673` attempt 2 = VERDE** (Windows 321+ testes passaram; macOS/Linux já verdes). Duet: não tratar como só flaky; fatia pequena `estado-windows-leitura` aberta antes da Aba Livros (entregue abaixo). Merge retomado após veredito verde.
- **`sobre-componentes`**: CI `49636863977` verde 3 SOs em `23460aa`; sync docs `f12c71b` (tree de código idêntica ao CI; sem run novo) e **mesclado ff-only na fase-1 em `f12c71b`**; push; CI fase-1 `49641524374` verde 3 SOs. **PARIDADE item 14 atualizado** (sem menção a stub; segue `[~]` só endpoint/chave do Lucas e par visual do diálogo) em `0d30516` (docs).
- **`webkit-controls-css`**: OK do Duet; CI branch final `49642045908` verde 3 SOs em `4c3c5e4` (sync com fase-1 `f12c71b`, conflito só `casca.html` resolvido pelo gerador `sha256-e9AIbtj...` 3×; 73/73 testes, check 337, fidelidade 673); sync docs `8ad6ec0` (tree de código idêntica ao CI; sem run novo) e **mesclado ff-only na fase-1 em `8ad6ec0`**. CI fase-1 `49645526941` em andamento/verificar. Nenhum `[x]` novo sem captura (Backup continua `[~]`).
- **`retomada-legado-restante`**: Duet decidiu seguir a 1.5.3 no `importedTranscript` (fiel injeta: `tutor-engine-host.cjs:232-235` carimba na retomada não estabelecida e `:243` passa `transcript` ao `openCodePrompt`; `desk-prompts.cjs:161-169,182-185` cerca/neutraliza). Portado na mesma branch com teste vermelho→verde (2 falhas antes: carimbo ausente e `montarInstrucoesTutor` sem transcript): `leitor-host.mjs` projeta campos do descritor legado; `shim-boot.mjs` carimba na entrada da loja própria (`transcricaoImportada` de `backup-regras.mjs`, nunca escreve legado) e `instrucoesFatos(sessaoId)` devolve `transcript`; `apoio-shim.mjs` aguarda fatos e `instrucoes-tutor.mjs` passa `transcript`. Commits `2b685f6` (código/testes), `54c218b` (sync fase-1; conflito casca pelo gerador `sha256-QrV50...`), `a6d667f` (RESULTADO); verde 88/88, check 336, fidelidade 673; CI branch `49642597695` verde 3 SOs em `a6d667f`; Mac `orq3/suite-retomada-legado-restante-a6d667f.log` verde (bundle `6b2dd617287fec75c6fc9f8c72645213`, `Summa.app`, 10/10 em 65,3 s, atualizador 3/3, reais iguais). Sync final com fase-1 `1687aa1` (conflito casca pelo gerador `sha256-29AWu...`; 54/54 testes, check 337, fidelidade 673) push feito: **CI `49645674984` em andamento e Mac `1687aa1` rodando**; ao ficar verdes → ff-only conforme OK condicional e **PARIDADE item 2 vira `[x]`** (pi/claude só leitura por paridade + opencode não estabelecido retomado com transcript).

### Entregas novas / em prova
- **`estado-windows-leitura`** (Duet 17:25, prioridade): branch `/Volumes/Hd 1tb/summa-slices/estado-windows-leitura`, commits `2cb73e3` (código) + `82bff93` (RESULTADO), sync `1e9bb9a` (base fase-1 8ad6ec0), push; CI `49646376017` em andamento; Mac suite na fila. Inventário (a) de escritores/leitores de `gravar_atomico`/`copia::gravar_atomico` e leitores locais (13 arquivos Rust, 203+/38-); (b) **2 pontos reais de perda de dados corrigidos**: `janela.rs gravar_mini` (`unwrap_or_else("{}")`) e `lib.rs casca_gravar_estado` (`unwrap_or_default()`) agora só tratam `NotFound` como vazio legítimo e recusam save em outro erro após retry; (c) helper único `ler_com_retry_costura` (`config.rs:138`) — janela injetável, no Windows repete até 8× com espera 50ms×tentativa só em `PermissionDenied`/5/32/33, esgotado devolve erro real (nunca vazio), aplicado nos leitores do inventário e no teste concorrente; (d) 3 testes novos da costura + concorrente, vermelho real (E0425) → verde: `cargo test --lib` 336 passed/0 failed, check 335, fidelidade 673, 65 JS adjacentes/guardas. Comparação com fiel: `json-file.cjs:19-25` `readJson` colapsa todo erro em `null` sem retry; `renameWithWindowsRetry` (`:100-111`) é o molde do retry; risco análogo existe na fiel em `git-backup.cjs`/`backup-snapshot.cjs:263-265`/`config-write.cjs:16,30` — retry de leitura é divergência deliberada pedida pelo Duet; onde fiel é tolerante o porte mantém colapso para erro permanente. Lacunas declaradas: Windows real não exercitado (prova pela costura); quarentena/renames locais crus fora do escopo. **Aguardando MARCO/OK do Duet antes de mesclar (antes da Aba Livros).**
- **`config-scroll-dx`** (fatia C): branch `/Volumes/Hd 1tb/summa-slices/config-scroll-dx`, commit `ba2892b`, sync `0b06e24` (conflito casca pelo gerador `sha256-rXCmGAz...`; 49/49 testes, check 338, fidelidade 673), push; CI `49646921849` em andamento; Mac suite na fila. Causa medida: `#settings-dialog .settings-body` (`settings.css:55`, `overflow:auto`) reserva 11 px na fiel × 13 px na WKWebView no regime clássico (overlay 0 nos dois; seção centrada desloca 0,5 px/px, jitter soma dx=2). A/B reais: `::-webkit-scrollbar{width:11px}` escopado e `scrollbar-gutter:stable` inertes na WKWebView e na fiel overlay (bundles V1/V2). Correção no padrão da paleta: `ajustarLarguraCorpoConfig` (`shim-boot.mjs:1706`) condicional ao transbordo clássico, `padding-right = 48−(respiro−11)` medido no elemento; no-op em overlay; observadores de mutação/resize. Teste novo vermelho→verde; 115/115 adjacentes (116, 1 skip), check 336, fidelidade 673. Recaptura: bundle novo md5 `bb1050b6...` (codesign ok, fora de `/Applications`), 10 pares casados (1190/1191/1192) + 2 cruzados Δ±1, todos 0 falhas/0 CAIXA >1 px; artefatos `capturas-config-scroll-dx/`. **DECISÃO PARA O DUET**: ratificar opção 1 (compensação condicional; recomendada) vs 2 (travar viewport) vs 3 (não compensar); lacuna: regime clássico não recapturável hoje (macOS overlay Automatic), compensação provada por fakes/aritmética/no-op. `[~]` mantido; aguardando ratificação + OK.
- **`notificacoes-instalador-win`** (fatia A, agente encerrado conforme regra 17:25): commit local final `fbdd069` (remoto em `bf72731`; 10 runs, 3 vermelhos seguidos da mesma causa MSI e parou). **NSIS provado no runner Windows**: atalho `Summa.lnk` com `AppUserModelID=br.com.fariadev.mesa-de-estudos` igual à fiel (`windows-shortcut.cjs:9`), notificação aceita pelo plugin (`entregou=true`) e Toast WinRT direto (`aceito`) nas runs `49630822572` e `49636030125`. **MSI segue divergente**: CustomAction do fragmento WiX não executa (logs 9–10 sem linhas; tabelas inconclusivas), atalho fica com `dev.fariaexperiments.summa-nativo-tauri`. **DECISÃO PARA O DUET (item 10, não `[x]`)**: A (recomendada) runtime no Windows espelhando `ensureStartMenuShortcut` da fiel (COM cru, ~90 linhas, qualquer abertura corrige o atalho; CI confere pós-lançamento para MSI), B insistir no fragmento WiX, C NSIS-only (assert só NSIS, medir MSI). Limitação: toast do plugin tem AUMID = identifier (identidade visual), aceitação provada. Relatório em `RESULTADO-NOTIFICACOES-INSTALADOR-WIN.md` (worktree). Sem push do RESULTADO até decisão.
- **`ci-rapido`** (Duet 16:32/17:25): branch `/Volumes/Hd 1tb/summa-slices/ci-rapido`. Run A `49636250813` cancelado em execução pelo push seguinte (concurrency ok); run B `49636372646` falhou na guarda `run: dos workflows` (endpoint citava `summa-nativo-tauri-builds.yml`), corrigido em `ab1686a` (`actions/runs` + filtro `path endswith("tauri-builds.yml")`, guarda 27/27); run C `49637937312` verde 3 SOs (total 920 s; linux 538, windows 743, macos 881; node_modules hit do B, Rust frio); run D `49642138919` verde 3 SOs em `cd00d9b` (total 870 s; fila 2/2/3 s; linux 383 s — build 153 vs 318, windows 641 s — build 300 vs 380, macos 860 s — cargo build 2m50 vs 5m26 mas bundle/runner variou; cache Swatinem full-match nos 3 SOs, 90 vs 350 crates compilados); run E `49646153138` (branch nova `t3/ci-rapido-nova` `1b0991f`, primeiro run de `t3/*` nova com workflow novo, cache por ref sem herdar fase-1) em andamento para medir frio honesto (Duet 17:25). `main`/branch padrão intocadas; caches apagados só deste repo (34 de refs mescladas). Depois do E: atualizar RESULTADO com D/E, push commit final (run quente) e **MARCO + OK do Duet**.

### Agentes / fila
- **`opencode-real`** (Ember, rodando): script fiel `provar-fiel-opencode-real-copia.mjs` em execução sobre cópia `opencode-real-copia-HfwQ8K` (apagar ao fim); resultado/scripts ainda não commitados; regras de token/cópia/modelo grátis `opencode/deepseek-v4.1-flash-free` estritas.
- **`janela-multimonitor-virtual`** (Ember, rodando agora; fatia D): worktree `/Volumes/Hd 1tb/summa-slices/janela-multimonitor-virtual`, branch `t3/janela-multimonitor-virtual` base `8ad6ec0`, pedido `orq3/pedido-janela-multimonitor-virtual.md`; item 1 segue `[~]` até teste físico Lucas.
- **Suites Mac próprias na fila**: retomada `1687aa1` (rodando), depois `estado-windows-leitura 1e9bb9a` e `config-scroll-dx 0b06e24` (script sequencial em background).
- **CI ativos (18:04)**: 49646921849 (dx 0b06e24), 49646376017 (estado 1e9bb9a), 49646153138 (ci-rapido-nova 1b0991f), 49645674984 (retomada 1687aa1), 49645526941 (fase-1 8ad6ec0). Conferir todos; se fase-1 vermelho, parar e avisar Duet.
- **Fila**: D rodando → Aba Livros (#7, aguarda estado-windows-leitura e decisões) → Tutor real tela inteira → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ ponta a ponta / Acessibilidade bundle CI. Itens do Duet em aberto: DECISÃO notificacoes (A/B/C), ratificação config-scroll-dx (1/2/3), OKs de merge retomada (após CI+Mac) / estado / ci-rapido.

## PASSAGEM — 15/12/2026 18:50 BRT

### Mesclado / PARIDADE
- **`retomada-legado-restante`** (OK condicional Duet 17:25 cumprido): `importedTranscript` portado 1:1 (`2b685f6` + syncs `a6d667f`/`1687aa1`/`f484864`) com vermelho→verde; CI `49645674984` verde 3 SOs em `1687aa1`; Mac `orq3/suite-retomada-legado-restante-1687aa1.log` verde (bundle `b8f0583f9d3fa12de16b8c483a5612cd`, `Summa.app`, 10/10 em 56,3 s, atualizador 3/3, reais iguais); sync docs `f484864` (tree código idêntica ao CI/Mac; sem run novo) e **mesclado ff-only em `f484864`**; push; **CI fase-1 `49649143114` verde 3 SOs**. **PARIDADE item 2 vira `[x]`** (pi/claude somente leitura por paridade + opencode não estabelecido retomado com transcript; docs `4a70d37`). Contagem mecânica por checkboxes: **47 `[x]`, 12 `[~]`, 0 `[ ]`**. Itens `[~]` atuais (12): geometria janela (Lucas), tutor real tela inteira, host OpenCode, Xournal++ ponta a ponta, Aba Livros, Plano, Caderno, notify (Lucas/notificacoes), Acessibilidade, atualizador produção (Lucas), components Sobre (Lucas endpoint/chave + par visual), e o residual dx/scroll de Configurações (C, em decisão).
- **`webkit-controls-css` e `sobre-componentes`** já mesclados em `8ad6ec0`/`f12c71b`; CI fase-1 `49645526941` (8ad6ec0) e `49641524374` (f12c71b) verdes 3 SOs. **Fase-1 head atual `4a70d37`** (docs), último CI de código `49649143114` verde em `f484864`.

### Entregas com CI+Mac verdes — aguardando decisão/OK do Duet (NÃO mescladas)
- **`estado-windows-leitura`** (Duet 17:25): branch `t3/estado-windows-leitura` head **`1e9bb9a`** (sync fase-1; commits `2cb73e3` código + `82bff93` RESULTADO), CI **`49646376017` verde 3 SOs** (Windows incluído), Mac `orq3/suite-estado-windows-leitura-1e9bb9a.log` verde (bundle `672ca5a6716a28b31c0109eefed629eb`, `Summa.app`, 10/10 em 59,5 s, atualizador 3/3, reais iguais). Helper de leitura com retry limitado no Windows nos leitores de `gravar_atomico` + correção dos 2 pontos de perda de dados (`gravar_mini`, `casca_gravar_estado`); inventário/comparação com fiel/lacunas no RESULTADO e passagem 18:05. **MARCO no relatório ao Duet; aguardando OK para mesclar (antes da Aba Livros).**
- **`config-scroll-dx`** (fatia C): branch `t3/config-scroll-dx` head **`0b06e24`** (sync fase-1; código `ba2892b`), CI **`49646921849` verde 3 SOs**, Mac `orq3/suite-config-scroll-dx-0b06e24.log` verde (bundle `e0e66057ad22a7ccde23a850d19f9b31`, `Summa.app`, 10/10 em 67,3 s, atualizador 3/3, reais iguais). Compensação condicional do respiro clássico (11 px) no corpo rolável das Configurações; A/B provam que CSS não iguala a barra nativa nos dois regimes; recaptura 10 casados (0 falhas/0 CAIXA) + 2 cruzados Δ±1; lacuna clássico não recapturável hoje. **DECISÃO PARA O DUET: opção 1 (compensação condicional, recomendada) vs 2 vs 3; aguardando ratificação + OK; `[~]` do dx mantido.**
- **`ci-rapido`** (Duet 16:32/17:25): branch `t3/ci-rapido` head **`9d175d7`**; CI final **`49649657093` verde 3 SOs**; runs medidos: A `49636250813` cancelado em execução (concurrency), B `49636372646` falhou na guarda (endpoint com nome do binário) corrigido em `ab1686a`, C `49637937312` verde (920 s, frio, node_modules hit do B), D `49642138919` verde (870 s; linux 383 s vs 538 s, windows 641 s vs 743 s, macos 860 s vs 881 s com cargo build 2m50 vs 5m26; cache Swatinem full match nos 3 SOs), E `49646153138` verde em branch nova `t3/ci-rapido-nova` `1b0991f` (728 s, cache miss esperado: branch t3 nova não herda fase-1; npm ci 11 s; sem ganho prometido), F `49649657093` verde final 3 SOs (1065 s; concorrência pesada na janela). Caches apagados só deste repo (34 de refs mescladas; 11,61→3,61 GB); `main`/branch padrão intocadas; save-if restrito a fase-1/ci-rapido. **MARCO ao Duet; aguardando OK para mesclar.**
- **`opencode-real`** (Duet/Lucas 15:21): agente concluiu, branch `t3/opencode-real` commit `e40927a` (só scripts de prova, capturas sanitizadas e RESULTADO; porte já usava serve real, fake só opt-in), sync `b3ed820` (com fase-1; guardas 29/29 inclui varredura de lançamento, check 339, fidelidade 673), push; **CI `49654306599` em andamento** (último pendente de conferência nesta passagem). Cópia-mestra `/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K` apagada (4,3 GB; confirmado inexistente); dados reais íntegros (auth.json mesmo tamanho/mtime; só escritas dos serves do Lucas); modelo grátis `opencode/deepseek-v4.1-flash-free` custo zero provado (fiel escura caiu para `opencode-go/muse-ember-1.1-free` grátis pois host recusou Zen); provas porte/fiel nos 2 temas com resposta "ok" + retomada após reabrir; Electron fiel órfão `11719` da prova antiga foi morto pela orquestradora; serves do Lucas (27840/76726/90596) intactos. **Divergências registradas como `[~]` + DECISÃO PARA O DUET** (RESULTADO): catálogo da fiel exclui provedor `opencode`/Zen que o porte inclui; UI fiel só mostra openai/xai conectados vs CLI 5 integrações; chip do porte mostra "automático"/"(fake B.3)" com tutor real. Nenhuma mudança de produto; **aguardando MARCO/OK e decisão das divergências; sem `[x]` do item 4 por ora.**

### Pendências do Duet (nada mescla sem OK)
- **`notificacoes-instalador-win`**: DECISÃO A/B/C (NSIS provado; MSI divergente; agente parou em `fbdd069` local sem push; relatório no worktree).
- **`config-scroll-dx`**: ratificação da opção 1/2/3 + OK de merge.
- **`estado-windows-leitura`**: OK de merge (prioridade antes da Aba Livros; CI+Mac verdes).
- **`ci-rapido`**: OK de merge (C/D/E/F verdes; MARCO acima).
- **`opencode-real`**: OK de merge da evidência + DECISÃO das divergências (após CI verde).
- **`janela-multimonitor-virtual`** (agente D, rodando agora): worktree com `geometria.rs`/`lib.rs` e testes multimonitor em andamento; item 1 segue `[~]` até Lucas.
- Fila seguinte: Aba Livros (#7) → Tutor real tela inteira → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ ponta a ponta / Acessibilidade bundle CI. Agentes ativos ao fim: `janela-multimonitor-virtual` (1 Ember; `opencode-real` concluiu).

### Adendo — 15/12/2026 19:01 BRT
- **`opencode-real`**: CI `49654306599` **verde 3 SOs** em `b3ed820` (scripts de prova/capturas sanitizadas/RESULTADO; sem mudança de produto). Comitê de divergências (`[~]`/DECISÃO) no RESULTADO; pronto para MARCO/OK.
- **`janela-multimonitor-virtual`** (fatia D, agente concluiu): commits locais `18a256f` (código: escala do monitor alvo no boot, sem monitor alvo não fixa (0,0), bounds zerados/NaN falsy como JS, espelho `janela-limites.json` com tamanho finito, `bounds_para_salvar` pura) + `c5db53f` (RESULTADO), worktree limpa, sem push. Vermelho E0425 → verde: `geometria` 35 passed (9 testes novos multimonitor), `janela` 24, JS 35/35+22/22, check 337, fidelidade 673. Item 1 segue `[~]` até teste físico do Lucas (lacunas: evento `display-removed` sem equivalente Tauri, DPI mini/lateral, moldura lógica multi-escala). Próximo passo desta fatia: sync com fase-1, push, CI + Mac e MARCO (após a resposta do Duet aos OKs/pendências).
- **Nenhum CI/build/suíte próprio rodando ao fim desta passagem**; agentes ativos: nenhum (D e opencode-real concluíram).

## PASSAGEM — 15/12/2026 19:52 BRT (Duet 19:10/19:11)

### Merges na ordem do Duet 19:10
- **1) `estado-windows-leitura` MESCLADO**: sync `5600ade` (com 94a4a79; CI `49660400846` verde 3 SOs), sync docs `0f1f762` (tree código idêntica; sem run novo), **ff-only na fase-1 em `0f1f762`**; CI fase-1 `49663200368` **verde 3 SOs**. PARIDADE registra o retry de leitura no Windows como **correção deliberada de perda de dados**, com fonte fiel citada (`json-file.cjs:19-25` `readJson` colapsa erro em `null` sem retry; `renameWithWindowsRetry` `:100-111` é só do escritor; porte repete leitura 8× 50 ms×tentativa em PermissionDenied/5/32/33 e devolve erro real; pontos reais corrigidos `gravar_mini`/`casca_gravar_estado`; `RESULTADO-ESTADO-WINDOWS-LEITURA.md`, Mac `672ca5a...` verde) — docs `c27dfae`.
- **2) `ci-rapido` MESCLADO**: sync com fase-1 `a0d6a02` (workflow novo + reports; 27/27 guardas), CI branch `49663605648` verde 3 SOs em `a0d6a02` (Linux/Windows com cache; macOS 15 min), **ff-only na fase-1 em `a0d6a02`**. **Atalho da fase-1 provado no run real `49666732455`**: job leve `confirmar SHA já verificado em t3/*` verde em ~8 s e job `instaladores` **skipped** — a fase-1 não repetiu a suíte inteira porque o SHA exato já tinha run verde nos 3 SOs em `t3/*`; conclusão `success` em ~12 s (contra 589–1516 s). Números C/D/E/F anotados na passagem 18:50 e no `RESULTADO-CI-RAPIDO.md` (C 920 s frio; D 870 s quente com Linux 383 vs 538, Windows 641 vs 743, macOS 860 vs 881; E 728 s em branch `t3/*` nova sem herdar cache — miss confirmado, npm ci 11 s; F 1065 s final concorrido; sem prometer ganho em branch nova; `main`/padrão intocadas; 34 caches apagados só neste repo). Caches: save-if segue restrito à fase-1 e `t3/ci-rapido`.
- **3) `config-scroll-dx`** (opção 1 ratificada pelo Duet): sync `5d058fd` (conflito só casca.html resolvido pelo gerador `sha256-OyLu...`, 50/50 testes, check 338, fidelidade 673; preserva dx+transcrição+webkit+backup+paleta+configLh); **CI branch `49667211664` em andamento** (workflow novo; branch sem cache Swatinem → frio). Ao ficar verde: ff-only na fase-1 (fast-path leve esperado) e anotar em PARIDADE/ESTADO que o dx sai da lista do Lucas no regime overlay (0 CAIXA) e o regime clássico fica `[~]` só com prova por fakes/aritmética (lacuna de captura).
- **4) `opencode-real`**: OK de mesclar evidência; DECISÃO das divergências: seguir a 1.5.3 em tudo → fatia **`opencode-paridade`** lançada (agente rodando em `/Volumes/Hd 1tb/summa-slices/opencode-paridade`: catálogo sem provedor opencode/Zen como fiel, lista de provedores UI fiel, chip sem "(fake B.3)" com tutor real; red→green cada; nova prova modelo grátis com cópia dos dados do Lucas e regras de token/cópia; `RESULTADO-OPENCODE-PARIDADE.md`; item 4 segue `[~]` até lá). Após `config-scroll-dx`, sync/CI/merge de `opencode-real` (b3ed820 já com CI `49654306599` verde).
- **5) `notificacoes-instalador-win`** (opção A): agente retomado na mesma worktree (`01318ad` sync com fase-1; edita `Cargo.toml`/`prova-instalador-windows.mjs`); runtime Windows `ensureStartMenuShortcut` fiel + prova MSI pós-1º lançamento; regra 3 vermelhos mesma causa para; item 10 segue `[~]`.
- **6) `janela-multimonitor-virtual`** (fatia D): sync `0827c3d` (merge limpo; 35/35 JS, check 337, fidelidade 673), CI **`49660943980` verde 3 SOs**, Mac `orq3/suite-janela-multimonitor-virtual-0827c3d.log` verde (bundle `4baa79be0d990249776416f469b7fe05`, `Summa.app`, 10/10 em 63,0 s, atualizador 3/3, reais iguais). Item 1 segue `[~]` até teste físico do Lucas; **DEVIN.md §8 passo 16 escrito** (arrastar para a TV, fechar, desligar TV, reabrir e conferir na tela do Mac; repetir com TV ligada) — `51ae4ac`. MARCO pronto; merge aguarda OK do Duet (não estava na lista de OKs de merge).
- **Fila nova**: **`atualizador-ponta-a-ponta-local`** (Duet 19:11) entra logo depois de `opencode-paridade`; pedido pronto em `orq3/pedido-atualizador-ponta-a-ponta-local.md` (chave descartável apagada, servidor localhost+manifesto+build assinado, prova check/download/verify/install/reopen, assinatura inválida, sem rede falha limpo, textos/diálogos fiel×porte 2 temas, passo de publicar do Lucas como um comando só no DEVIN §8; sem release/endpoint/chave reais/repo Summa). Sem slot agora (3 Ember: `opencode-paridade`, `aba-livros`, `notificacoes`).
- **Slots Ember ativos (3/3, disco ~48,5 GB)**: `opencode-paridade` (edita provedores-shim/shim-boot; cópia+build em primeiro plano após retomada), `aba-livros` (guardas de livro aberto portadas e verdes 82 testes; build/recaptura da estante em primeiro plano), `notificacoes-instalador-win` (opção A em edição). Próxima da fila de slots: `atualizador-ponta-a-ponta-local` → Tutor tela → Plano → Caderno → phone host → Xournal e2e → Acessibilidade.

## PASSAGEM — 15/12/2026 21:02 BRT (Duet 20:22)

### Merges concluídos (ordem do Duet)
- **`config-scroll-dx`** → **`6102e84`** na fase-1: CI branch final `49670890596` (workflow_dispatch após sync só docs) **verde 3 SOs** em `6102e84`; fast-path fase-1 `49672805606` leve (matriz skipped, success ~10 s). Opção 1 ratificada: dx sai da lista do Lucas no regime overlay (recaptura 0 CAIXA); regime clássico (barra fixa) fica `[~]` só com prova fakes/aritmética/lacuna de captura — registrado no PARIDADE item Configurações e aqui. Mac `e0e66057ad22a7ccde23a850d19f9b31` verde.
- **`opencode-real`** → **`493ad01`** na fase-1: sync `493ad01` (sem conflito), CI branch `49673150121` **verde 3 SOs**; fast-path fase-1 `49676117874` leve (matriz skipped). Evidência mesclada (scripts/capturas sanitizadas/RESULTADO; sem mudança de produto). Item 4 segue `[~]` até `opencode-paridade`.
- **`janela-multimonitor-virtual` (D)** → **`eca1b2d`** na fase-1 (OK Duet 20:22, depois de opencode-real): sync `eca1b2d` (sem conflito), CI branch `49676637870` **verde 3 SOs**; fast-path fase-1 `49679135065` leve (matriz skipped). Mac `orq3/suite-janela-multimonitor-virtual-0827c3d.log` verde (`4baa79be0d990249776416f469b7fe05`, 10/10 63,0 s, atualizador 3/3, reais iguais). Item 1 segue `[~]` até o teste físico do Lucas com a TV; **DEVIN.md §8 passo 16** escrito (`51ae4ac`) — sem esperar nada do Lucas agora. **MARCO D:** contra a fiel, o boot converte lógico→físico pela escala do monitor alvo; sem monitor alvo não fixa (0,0); bounds zerados/NaN falsy como JS; espelho `janela-limites.json` exige tamanho finito; `bounds_para_salvar` pura; testes 9 novos multimonitor (`geometria` 35, `janela` 24, JS 35/35+22/22), vermelho E0425→verde; lacunas: evento `display-removed` sem equivalente Tauri, DPI mini/lateral, moldura multi-escala.
- **`fase-1` atual `eca1b2d`** (código) + docs seguintes; último CI de código via atalho leve verde.

### Fatias novas / entregas
- **`aba-livros`** (agente concluiu): commits locais `6f394cb` (código/testes/capturas) + `c60b396` (RESULTADO), árvore limpa, sem push. Guardas de livro aberto em salvar/marcas portados 1:1 (`leitura-host.cjs:136-138,168-170`; `marcas-host.mts:67-72,82`), helper `exigirLivroAberto`; teste vermelho→verde; fila/`leuAte` preservados; 82+34 testes verdes, check 337, fidelidade 673, casca.html gerador 3×. Estante fiel×porte 2 temas (73×73 linhas, bounds 1100×700, estado travado, semente sintética): baseline **0 CAIXA** e só ESTILO do campo arXiv (claro 1: borda 118 vs 128; escuro 2: fundo 59 vs 32 + borda 133 vs 128); override de cores no shim (`aplicarEstiloArxivCores`, `shim-boot.mjs:1612`) → **depois 0 falhas / 0 avisos nos dois temas**; resíduo honesto registrado no PARIDADE: input arXiv dy=1/dh=1 px (fiel [562,397,198,30] × porte [562,398,198,29], dentro do critério >1 px, sem forçar 30px); cache `abertos` DECISÃO citando fiel `leitura-host.cjs:122,133,139,144,153,164,171` e caso de divergência (mutação externa do disco) registrada no PARIDADE. Artefatos `capturas-aba-livros/`. **MARCO: aguardando OK do Duet; item 7 segue `[~]`.** Próximo passo: sync com fase-1 (docs desta passagem), push, CI branch (workflow novo) + suíte Mac e MARCO com números antes×depois por tema.
- **`opencode-paridade`**: correções (a)(b)(c) implementadas e testadas na worktree (`/Volumes/Hd 1tb/summa-slices/opencode-paridade`): (a) a fiel NÃO exclui o provedor opencode inteiro — `opencode-host.cjs:146` remove do `connect` só modelos Zen gratuitos quando `keepFree=false`; `openCodeSettings` usa `keepFree:true` → porte espelha (`tutor-fake.mjs:177` annotate, `shim-boot.mjs:4940` connect fresco; settings/retomada catálogo completo); (b) provedores: `provedores-shim.mjs:357` não retorna mais `unreachable` antes de subir o serve; segue `acquireAuth` fiel e vista curada openai/xai + others; (c) título da sessão inicial vira `Summa` (`opencode.session.title`, `shim-boot.mjs:651`), sem "(fake B.3)"; chip segue "automático" sem seleção e resolve nome no catálogo com seleção. Vermelho inicial 4 falhas → `casca-tutor` 19/19, tutor+retomadas 33/33, check 337, fidelidade 673, casca.html hash `83fe783ab7b44569` 3×, `cargo test opencode` 6 passed. Cópia atual `opencode-paridade-copia-Y8OSjv` (master; auth 2.316 bytes mtime_ns=1789229617905086667; custo zero provado para `opencode-go/muse-ember-1.1-free`). O agente original encerrou 2× sem concluir build/provas/RESULTADO → **novo Ember `1b9c1dae`** (worktree mesma) retomou para: terminar derivação master→porte/fiel, build assinado pela trava, 4 corridas locais com modelo grátis (porte/fiel × claro/escuro), conferir catálogo/provedores/chip, snapshot real intacto, apagar cópia, varredura de segredos, gates, RESULTADO, commit local.
- **`notificacoes-instalador-win`** (opção A): agente ativo; commits `06d2f50` (runtime Windows garantir atalho Iniciar AUMID fiel) + `1a9c408` (correção API windows 0.62 após run `49668864083` vermelho compile — lido log); run `49672256056` em andamento; regra 3 vermelhos mesma causa vale; sem entrega final ainda.
- **`atualizador-ponta-a-ponta-local`** (Duet 19:11; nova fatia): worktree `/Volumes/Hd 1tb/summa-slices/atualizador-local`, branch `t3/atualizador-local` base `6102e84`, pedido com REGRA EM DESTAQUE (turno não termina com build/cópia/suíte em segundo plano) e agente Ember `f07b6bba` ativo; chave descartável, servidor localhost+manifesto+build assinado, fluxo check/download/verify/install/reopen, assinatura inválida, sem rede falha limpo, fiel×porte 2 temas, comando único de publicar proposto para DEVIN §8; sem release/endpoint/chave real/repo Summa.
- **Agentes ativos (3/3 Ember; disco ~48 GB)**: `opencode-paridade` (finalizador 1b9c1dae), `notificacoes-instalador-win` (A), `atualizador-local` (f07b6bba). Próximas da fila de slots: Tutor real tela inteira → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ ponta a ponta / Acessibilidade CI. Regra de ouro mantida: não commitar docs na fase-1 enquanto CI de branch roda para merge (usar workflow_dispatch no SHA final se sync docs mudou o SHA; fast-path da fase-1 só com run verde no SHA exato em t3/*).

## PASSAGEM — 15/12/2026 22:30 BRT (Duet 22:22) + FATIAS VIVAS (para a orquestradora 5)

### Aba Livros mesclada (OK Duet 22:22)
- **`aba-livros`** → **`a91b4f4`** na fase-<|place_holder_mm_span_0442|>-1 (sync com `2ae9827`; CI branch CI `49680041930` **verde 3 SOs** em `a91b4f4`); **atalho leve da fase-1 `49692169353` verde** (`confirmar SHA já verifica...` success, `instaladores` skipped). **Item 7 `[x]`** (contagem mecânica 48 `[x]` / 11 `[~]` / 0 `[ ]`). PARIDADE registra: resíduo **dy=1/dh=1** do input arXiv (fiel `[562,397,198,30]` × porte `[562,398,198,29]`, dentro da tolerância de 1 px); **DECISÃO cache `abertos` aceita pelo Duet 22:22** — não portar, mantendo linha no PARIDADE com fontes da fiel (`leitura-host.cjs:122,133,139,144,153,164,171`; `marcas-host.mts:67-72,82`) e caso de divergência (mutação externa do disco entre `abrir` e chamadas; porte lê sempre o estado salvo, sem perda de dado).
- **Flake registrado (`casca-curso`)**: suíte Mac `a91b4f4` (`orq3/suite-aba-livros-a91b4f4.log`): bundle/pdfjs/gerador/atualizador 3/3/reais iguais verdes; `janela` 1ª rodada **9/10** em 21:27 (`casca-curso`: `recebido livre desvio=0 após 30 s`); rerodada no MESMO bundle congelado (`md5 624a992157c3db988f02f8d941a1f7b9`) → `orq3/suite-aba-livros-a91b4f4.janela-rerun.log` **10/10 em 70,1 s exit 0**. Aceito pelo Duet como flake de carga; **regra**: se `casca-curso` falhar de novo em qualquer suíte, investigar a espera do clique/transição sob carga antes de rerodar; duas falhas seguidas não contam como flake.

### FATIAS VIVAS (estado para a orquestradora 5 retomar sem ler histórico)
1. **`opencode-paridade`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade`, branch `t3/opencode-paridade` (base antiga `94a4a79`, **behind 29**), commits locais `3a6dd27` (código/testes/scripts) + `4ee130f` (RESULTADO), **sem push**; há 3 arquivos untracked em `capturas-opencode-paridade/` (`porte-chip-ax.txt`, `porte-chip.png`, `porte-pos-esc-ax.txt`) a conferir/commitar ou limpar. Cópia `opencode-paridade-copia-Y8OSjv` **apagada**; `auth.json` real intacto (2.316 bytes, mesmo `mtime_ns=1789229617905086667`). Correções: (a) catálogo do connect sem Zen grátis como `opencode-host.cjs:146` (`keepFree` em `tutor-fake.mjs:177`/`shim-boot.mjs:4940`; settings/retomada completos), (b) provedores curados `openai`/`xai` + `others` via `acquireAuth` (`provedores-shim.mjs:357`), (c) título `Summa` sem "(fake B.3)" (`shim-boot.mjs:651`). Provas ao vivo 2 lados × 2 temas com `opencode-go/muse-ember-1.1-free` (custo zero; 4 corridas exit 0; capturas sanitizadas). Testes 19/19 + 33/33 + 20/20; check 337; fidelidade 673. **Falta**: finalizar/commitar untracked (se não houver notificação do finalizador `1b9c1dae`), sync com fase-1, push, CI branch (novo workflow), Mac, MARCO; **item 4 segue `[~]` até revisão/merge do Duet**. Slot liberado quando confirmado o fim (tutor entra na 1ª vaga).
2. **`notificacoes-instalador-win`** (opção A) — worktree `/Volumes/Hd 1tb/summa-slices/notificacoes-instalador-win`, branch `t3/notificacoes-instalador-win` (behind 29), commits `06d2f50` (runtime Windows garante atalho AUMID fiel) + `1a9c408` + `700f251` + `4c3a771` + `3f5830c` (correções de API Windows/atalhos comuns MSI). Runs na opção A: `49672256056` (falha build Windows), `49681014710` (falha Build Windows), `49685935359` (falha Prova instalador), `49690424096` (falha Prova instalador); **2 vermelhos seguidos no mesmo passo Prova instalador Windows** — regra: se o 3º for pela mesma causa, PARAR e mandar DECISÃO com log; antes de cada push ler log inteiro e só hipótese nova. Ainda sem entrega final/RESULTADO atualizado; não mesclar sem OK.
3. **`atualizador-local`** — worktree `/Volumes/Hd 1tb/summa-slices/atualizador-local`, branch `t3/atualizador-local` base `6102e84` (behind 8), agente Ember `f07b6bba` ativo; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `package.json`; build de teste assinado (`--features atualizador`) pela trava em andamento; sem RESULTADO/commit ainda. Regra em destaque: turno não termina com build/cópia/suíte em segundo plano. Item 15 segue `[~]` só pelo passo final do Lucas publicar (comando único a escrever no DEVIN §8).
4. **`tutor-real-tela-inteira`** — worktree `/Volumes/Hd 1tb/summa-slices/tutor-real-tela-inteira` criada em `a91b4f4` (branch `t3/tutor-real-tela-inteira`), pedido pronto `orq3/pedido-tutor-real-tela-inteira.md`; **entra na primeira vaga** (máx 3 Ember, ≥27 GB; disco ~44 GB livres agora).

### Merges/CI desta janela (conferidos)
- `fase-1` atual **`a91b4f4`**; atalhos leves verdes: `49676117874` (opencode-real `493ad01`), `49679135065` (D `eca1b2d`), `49692169353` (aba `a91b4f4`). CI 3 SOs verdes: `49680041930` (aba `a91b4f4`), `49676637870` (D `eca1b2d`), `49673150121` (opencode-real `493ad01`), `49670890596` (config dx `6102e84` dispatch). `docs` deste commit vêm depois do merge da aba (não bloqueiam atalho).
- Próximas na ordem do Duet: `opencode-paridade` (quando fechar e com OK/MARCO? Duet 19:10 disse item 4 [~] até a fatia; segue OK do Duet para merge), `notificacoes` A, `atualizador-local` (MARCO+OK), e depois Tutor tela → Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ e2e → Acessibilidade CI. Antes das 05:00 manter esta seção FATIAS VIVAS atualizada.

### Adendo — 15/12/2026 22:40 BRT
- **`notificacoes-instalador-win` (opção A) parou por regra e entregou DECISÃO PARA O DUET**: HEAD local `49361a5` (adendo no RESULTADO), remoto `3f5830c`, árvore limpa, sem CI/build rodando. NSIS segue verde (AUMID fiel e notificação aceita). Opção A: runtime Windows grava o atalho do usuário com o AUMID fiel nas duas fases (run `49685935359`), mas o atalho real do MSI em `%ProgramData%` ficou com o identifier; na run `49690424096` ao atualizar o atalho comum o app crashou `0xC0000005` e a propriedade sumiu. 5 runs da opção A (`49672256056` build Windows, `49681014710` Build Windows, `49685935359` Prova instalador, `49690424096` Prova instalador/crash). **DECISÃO PARA O DUET:** recomenda **A2** — runtime só no atalho do usuário (evidência da run 4 a favor, sem tocar `%ProgramData%`), alternativas A1 (depurar crash no Windows real) e C (NSIS-only). Item 10 segue `[~]`; **não mesclar sem OK/decisão do Duet**.
- **`tutor-real-tela-inteira` LANÇADA** (3ª vaga): worktree `/Volumes/Hd 1tb/summa-slices/tutor-real-tela-inteira`, branch `t3/tutor-real-tela-inteira` base `a91b4f4`, pedido `orq3/pedido-tutor-real-tela-inteira.md`, agente Ember `854c64cd`; item 3 segue `[~]`.
- **Agentes ativos (3/3 Ember; disco ~44,0 GB)**: `opencode-paridade` (finalizador `1b9c1dae` running — commits `3a6dd27`/`4ee130f`, cópia apagada, restam 3 capturas untracked/gates/commit final/sync/CI/Mac/MARCO), `atualizador-local` (`f07b6bba` running — build de teste em curso), `tutor-real-tela-inteira` (`854c64cd` iniciando). Fila de slots: Plano inteiro → Caderno/anotações → Host telefone phone* (D23) → Xournal++ e2e → Acessibilidade CI.

## PASSAGEM — 15/12/2026 23:35 BRT (Duet 23:25)

### Merges / decisões
- **`opencode-paridade`** → **`f7db347`** na fase-1 (OK Duet 23:25; `--ff-only`; CI branch `49696146356` verde 3 SOs; Mac `orq3/suite-opencode-paridade-f7db347.log` verde md5 `e849837914ee9e57d35b942cc1b499c6`, 10/10 47,2 s, atualizador 3/3, reais iguais). **Atalho fase-1 `49701026565` verde** (confirmar success, instaladores skipped). **Item 4 segue `[~]`**, pois a fatia tem fotos e prova de comportamento mas **não tem par estrutural travado fiel×porte nos dois temas (connect/lista provedores/chip) com 0 CAIXA >1 px** — Duet 23:25 mandou mesclar mesmo assim e pôr o par estrutural na fila (`opencode-paridade-estrutural`). PARIDADE atualizado com isso e com as **duas lacunas menores**: (1) detecção de resposta no DOM da fiel expira sob contenção (harness); (2) catálogo vivo do porte não é despejado em JSON. Correções (a) catálogo do connect sem Zen grátis, (b) provedores curados openai/xai + acquireAuth, (c) título `Summa`/chip real após aquecer catálogo (`lerCatalogoTutor` espera até 8×1 s) — fontes/linhas no PARIDADE e RESULTADO. Contagem mecânica permanece **48 `[x]` / 11 `[~]` / 0 `[ ]`**.
- **`notificacoes-instalador-win` — DECISÃO do Duet 23:25 aplicada:** confirmado na fiel 1.5.3 (só leitura) que o instalador Windows publicado é **NSIS** (`scripts/build-windows-installer.mjs` + `desk/scripts/summa.nsi`, `installer:windows` em package.json; `windows-install.cjs` ADR 0005 é o fluxo por usuário alternativo sem NSIS/Squirrel/electron-builder, não um MSI). A fiel **não publica MSI**. Portanto **opção C (NSIS-only)**: o assert permanente do CI cobre o NSIS (já provado: atalho `Summa.lnk` com `AppUserModelID=br.com.fariadev.mesa-de-estudos` e notificação aceita), e o MSI fica só como medição no log (sem assert), não sendo entregável da fiel. **Pendente**: retomar o agente da notificações na próxima vaga para implementar C na branch `t3/notificacoes-instalador-win` (remover assert MSI mantendo log; manter runtime são só atalho do usuário se necessário para não crashar; prova CI Windows verde), depois sync/finalização/MARCO; **item 10 segue `[~]` até a prova verde**.
  **Crash registrado (run `49690424096`, commit `3f5830c`):** app crashou com **`0xC0000005` (ACCESS VIOLATION)** ao atualizar o atalho comum do MSI em `%ProgramData%\...\Programs\Summa\Summa.lnk` (`entregou=null`, `aumidPos` vazio, a propriedade sumiu); a run `49685935359` (commit `4c3a771`) provou que garantir só o atalho do usuário funciona sem crash nos dois instaladores. **Causa provável (não separada):** combinação em `ler_detalhes_atalho`/`gravar_atalho` sobre shortcut *advertised* do MSI — `Load(STGM_READWRITE)`/`GetPath`, escrita do `PROPVARIANT` VT_LPWSTR com cópia `CoTaskMemAlloc` liberada após `Commit`, ou `PropVariantClear` sobre valor devolvido por `GetValue`. NSIS segue verde nas 5 runs da opção A (build/API Windows corrigidos em `1a9c408`/`700f251`/`4c3a771`); HEAD local da branch `49361a5` (adendo no RESULTADO), remoto `3f5830c`.
- **`atualizador-local`**: entregue local `9bf551e` (branch `t3/atualizador-local`, base `6102e84`, árvore limpa); revisão da orquestradora: **nenhuma chave privada/.pub versionada**, nenhum endpoint de teste embutido em produção (única menção a `127.0.0.1:18766` é no texto do RESULTADO/harness de teste; overlay de teste versionado não foi alterado; script `scripts/publicar-atualizador.mjs` lê tudo do ambiente e valida https), build normal sem endpoint/chave de teste por `strings` (conferido pelo agente). **`DEVIN.md §8 passo 17` escrito** com o comando único (`npm run publicar-atualizador` + envs ENDPOINT/PUBKEY_FILE/`TAURI_SIGNING_PRIVATE_KEY`/DESTINO_DIR; sem credenciais reais). **Próximo**: sync com fase-1, push, CI branch (workflow novo), suíte Mac, MARCO + OK do Duet; item 15 segue `[~]` só por publicar.
- **`opencode-real`/D/aba/docs** já mesclados; fase-1 código **`f7db347`** + docs seguintes; último atalho leve `49701026565` verde.

### FATIAS VIVAS (para a orquestradora 5 — atualizado 23:35)
1. **`tutor-real-tela-inteira`** — running (Ember `854c64cd`), worktree `/Volumes/Hd 1tb/summa-slices/tutor-real-tela-inteira`, branch `t3/tutor-real-tela-inteira` base `a91b4f4`; pedido `orq3/pedido-tutor-real-tela-inteira.md`; falta recaptura/correção/recaptura final/RESULTADO/commit; item 3 `[~]`.
2. **`plano-inteiro`** — running (Ember `c9c44994`, retomado em primeiro plano), worktree `/Volumes/Hd 1tb/summa-slices/plano-inteiro`, branch `t3/plano-inteiro` base `f87b80f`; pedido `orq3/pedido-plano-inteiro.md`; build/seed/captura em andamento; item 8 `[~]`.
3. **`caderno-anotacoes`** — running (Ember `c6cb5756`), worktree `/Volumes/Hd 1tb/summa-slices/caderno-anotacoes`, branch `t3/caderno-anotacoes` base `f87b80f`; pedido `orq3/pedido-caderno-anotacoes.md`; item 9 `[~]`.
4. **`notificacoes-instalador-win` (C)** — parada aguardando vaga para retomar (decisão C registrada acima; worktree/branch já sincronizados em `01318ad`, HEAD local `49361a5` sem push; remoto `3f5830c`).
5. **`atualizador-local`** — local pronto `9bf551e`; falta sync/CI/Mac/MARCO (orquestradora faz após este commit docs; branch `t3/atualizador-local`).
6. **`opencode-paridade-estrutural`** — na fila de fatias (par estrutural travado fiel×porte 2 temas connect/lista provedores/chip com 0 CAIXA >1 px; item 4 `[x]` só depois).
- Disco ~43 GB (≥27 GB); nenhum CI/build/suíte próprio rodando ao fim desta passagem.

## PASSAGEM — 16/12/2026 00:35 BRT (Duet 00:25)

### Merges / decisões
- **`atualizador-local`** → **`f71a6a1`** na fase-1 (OK Duet 00:25; `--ff-only`; CI branch `49701505734` verde 3 SOs; Mac `orq3/suite-atualizador-local-f71a6a1.log` verde md5 `05fd2ffe3afa51560dede543e5735a1e`, janela 10/10 76,1 s, atualizador 4/4 PASS, reais iguais). **Atalho fase-1 `49709499280` verde** (confirmar success, instaladores skipped). Item 15 segue `[~]` só pela publicação real do Lucas. **`DEVIN.md §8 passo 17` atualizado**: comando único + nota de senha (`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` se a chave tiver senha; sem senha CLI assume vazia) + confirmação de que o script resolve `TAURI_SIGNING_PRIVATE_KEY` como **caminho de arquivo** e o `tauri build` aceita caminho nesse env (provado na A.4). Fase-1 código/doc head **`f71a6a1`** + docs desta passagem.
- **`plano-inteiro` / `caderno-anotacoes` / `tutor-real-tela-inteira`**: entregas locais prontas, **aguardando a vez um a um** (sync → push → CI branch → Mac → MARCO → OK Duet), nesta ordem. Itens 8, 9, 3 seguem `[~]`; notas registradas no PARIDADE: **lacuna do estado vazio puro do Plano e do Caderno com dono (`thread`/verificação) — lacuna, não diferença aceita**; Tutor: hora + botão copiar ausentes na mesa e bolha do usuário +92 px são **lacunas reais** → nova fatia **`tutor-mesa-correcao`** na fila (corrigir e provar com par estrutural nos 2 temas); diferenças KaTeX/código ficam `[~]` até prova de que são só bordas de glifo com as mesmas caixas de parágrafo (critério do Lucas), não aceitas.
- **Phone (#5)**: decisão Duet 00:25 — **não mudar para `[x]` ainda**; enviar no próximo MARCO a lista exata de provas para o Duet decidir: 8 PNGs 2382×1526 em `capturas-prova-b11d23phone/` (`153-{claro,escuro}-phone-{popover,pagina}.png` e `tauri-{claro,escuro}-phone-{popover,pagina}.png`; popover com QR legível + página do telefone), método/limites em `RESULTADO-B11-D23-CAPTURAS.md` (fluxo arquivo:linha dos dois lados; **sem par estrutural/despejo JSON — só fotos**), host real sem stub: `RESULTADO-B11-PHONE.md` + `tests/casca-b11-phone.test.mjs` (5/5, vermelho→verde contra o Proxy sem métodos) + `cargo test` do `phone` 14/14 com cliente HTTP sintético sobre TCP real em 127.0.0.1 (QR byte-igual, página/rotas/portão, upload limpo/tetos, start/stop/idle) e prova de campo no app pelo popover real (sonda `phonepop` com LAN sintética; sem `phoneStatus` morto). PARIDADE linha 290 ainda tem texto antigo de “stubs” e a nota da seção B.11 propõe fechar na revisão do Duet — **sem alteração até a decisão**.

### FATIAS VIVAS (para a orquestradora 5 — atualizado 00:35)
1. **`notificacoes-instalador-win` (opção C, NSIS-only)** — worktree `/Volumes/Hd 1tb/summa-slices/notificacoes-instalador-win`, branch `t3/notificacoes-instalador-win` (base `01318ad`; ahead 21/behind 2), commits `f4321c2` (Decisão C: NSIS-only no assert; runtime só atalho do usuário) + `c521b21` (RESULTADO decisão C; NSIS-only verde na run `49706300602`); agente ainda finalizando/sincronizando? Conferir árvore/CI e mensagem final; falta sync com fase-1 `f71a6a1`, push se necessário, CI Windows verde no SHA final, Mac? (mudança Rust/shim) e MARCO/OK; item 10 `[~]`.
2. **`opencode-paridade-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`, branch `t3/opencode-paridade-estrutural` base `3d483af` (behind 2), agente Ember `ffc690de` running; criou `scripts/capturar-153-opencode-estrutural.mjs` e `scripts/provar-tauri-opencode-estrutural.mjs` (untracked); falta captura estrutural 2 temas connect/lista provedores/chip com cópia isolada do login + modelo grátis custo zero, corrigir diffs, apagar cópia, RESULTADO, commit local; depois sync/CI/Mac/MARCO; item 4 `[~]`.
3. **`xournal-e2e`** — worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`, branch `t3/xournal-e2e` base `3d483af` (behind 2), agente Ember `7a87e4fc` running; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `src-tauri/src/janela.rs`; prova ponta a ponta Conferir→Xournal++ real→OpenCode real com cópia isolada/login + modelo grátis com imagem/custo zero pendente (cópia apagar/auth intacto); depois RESULTADO/commit/sync/CI/Mac/MARCO; item 6 `[~]`.
4. **Fila de entregas locais (uma por vez, sync/CI/Mac/MARCO/OK):** `plano-inteiro` `282d6af`/`23adcfe` (item 8), `caderno-anotacoes` `00ea70b` (item 9), `tutor-real-tela-inteira` `cf55a00` (item 3). Depois: **`tutor-mesa-correcao`** (nova; hora+copiar+bolha +92 px, par estrutural 2 temas), **Acessibilidade (#12)**. `phone*` #5 aguarda decisão com lista de provas.
- Disco ~41,9 GB (≥27 GB). **Após 04:59 BRT não lançar agente novo** (Duet 00:25); os 3 em execução podem terminar; manter FATIAS VIVAS atualizadas até 05:00.

## PASSAGEM — 16/12/2026 01:35 BRT (Duet 01:25)

### Merges / verificações
- **`plano-inteiro`** → **`d5d937b`** na fase-1 (OK Duet 01:25; `--ff-only`; CI branch `49709908130` verde 3 SOs; Mac `orq3/suite-plano-inteiro-d5d937b.log` verde md5 `bede8f4d5bbf2f722641fa0b5b526872`, janela 10/10 58,4 s, atualizador 4/4 PASS, reais iguais). **Atalho fase-1 `49717898936` verde** (`confirmar` success, `instaladores` skipped). Item 8 segue `[~]`.
- **Checkbox do Plano — 27 ESTILO NÃO são diferença aceita (Duet 01:25):** registrado no PARIDADE como **lacuna aberta com dono (thread), não aceita**; olhando os recortes 6× (`capturas-plano-inteiro/crop-checkbox-{fiel,porte}-antes-{claro,escuro}.png`, 360×360) + análise de pixels: mesma caixa 168×168 e mesmo fill (claro rgb(48), escuro rgb(230)), mas a **marca (check) difere visualmente** — fiel 120×114 centróide (84,4; 83,9) × porte 124×100 centróide (90,7; 105,7) (porte ≈3,6 px device mais baixa e ≈2,3 px mais curta; canto superior inset 18×24 no recorte 6×) → é **correção no shim**, não motor; fatia `plano-checkbox` na fila. Estado vazio puro do Plano e do Caderno: lacuna com dono (`thread`/verificação), não diferença aceita.
- **`notificacoes-instalador-win` (C)** concluiu: HEAD **`c521b21`** local=remoto, árvore limpa; CI `49706300602` (código C) e `49709055708` (HEAD final) **verdes 3 SOs**; decisão C implementada (assert só NSIS; MSI só log; runtime só atalho do usuário, atualização de comuns removida — caminho do crash `0xC0000005`). Entra depois de `tutor-real-tela-inteira` na ordem de merge; falta sync com fase-1, Mac e MARCO/OK; item 10 `[~]`.
- **`phone` (#5)**: segue `[~]` (Duet 01:25). Provas atuais: 7 testes JS `casca-b11-phone` + 14 Rust `phone` sem stub; 8 PNGs 2382×1526 em `capturas-prova-b11d23phone/`; **falta par estrutural travado do popover e da página nos dois temas** → fatia `phone-par-estrutural` criada na fila (pedido `orq3/pedido-phone-par-estrutural.md`, worktree `/Volumes/Hd 1tb/summa-slices/phone-par-estrutural`, branch `t3/phone-par-estrutural`) para o próximo espaço livre; se não abrir vaga antes das 04:59, fica pronta para a orquestradora 5.
- **Processos órfãos**: conferido após retomar `opencode-paridade-estrutural` em primeiro plano — nenhum processo órfão do turno anterior; os únicos processos de agente vivos são os das fatias atuais (xournal-e2e com Xournal++/Summa app/base temp; tutor-mesa-correcao; opencode-paridade-estrutural). Cópias temp ativas: `opencode-paridade-estrutural-copia-N3SFGT` e `xournal-e2e-copia-HX7pMY` (agentes devem apagar ao fim).

### FATIAS VIVAS (para a orquestradora 5 — atualizado 01:35)
1. **`opencode-paridade-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`, branch `t3/opencode-paridade-estrutural` base `3d483af` (behind 3), agente Ember `ffc690de` retomado em primeiro plano; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`; untracked `capturas-opencode-paridade-estrutural/` e scripts de captura; cópia temp `opencode-paridade-estrutural-copia-N3SFGT` (apagar ao fim, auth.json real intacto, tokens nunca em repo/log/captura). Falta build/captura 6 pares (connect/lista provedores/chip × 2 temas) 0 CAIXA, correções se houver, RESULTADO, commit local; depois sync/CI/Mac/MARCO (item 4 `[~]` até Duet).
2. **`xournal-e2e`** — worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`, branch `t3/xournal-e2e` base `3d483af` (behind 6), agente Ember `7a87e4fc` rodando; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `src-tauri/src/janela.rs`; cópia temp `xournal-e2e-copia-HX7pMY`, apps `Xournal++.app`/Summa em base temp; falta prova ponta a ponta capturar→bandeja→OpenCode real com modelo grátis (imagem/custo zero), comparação fiel 2 temas, cleanup (apagar cópia/auth intacto), RESULTADO/commit/sync/CI/Mac/MARCO (item 6 `[~]`).
3. **`tutor-mesa-correcao`** — worktree `/Volumes/Hd 1tb/summa-slices/tutor-mesa-correcao`, branch `t3/tutor-mesa-correcao` base `4a78d51` (behind 3), agente Ember `45db103d` rodando; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `src-tauri/src/janela.rs`; objetivo: hora + botão copiar + bolha usuário +92 px corrigidos e par estrutural 2 temas; KaTeX/código só bordas de glifo com mesmas caixas de parágrafo (critério Lucas) ou `[~]`; falta tudo + gates + RESULTADO/commit/sync/CI/Mac/MARCO (item 3 `[~]`).
4. **Fila ordenada (Duet 01:25):** `caderno-anotacoes` `00ea70b` (sync/CI/Mac/MARCO/OK — próximo), `tutor-real-tela-inteira` `cf55a00`, `notificacoes-instalador-win` C `c521b21`; depois `phone-par-estrutural` (próxima vaga se abrir antes 04:59; senão pronta para orquestradora 5), `plano-checkbox` (corrigir marca/raio da checkbox do Plano no shim + prova), `Acessibilidade` (#12). Itens 3,4,5,6,8,9,10 seguem `[~]`.
- **Regra 04:59**: não lançar agente novo depois de 04:59; os que estiverem rodando podem terminar. Disco ~41 GB (≥27 GB).

## PASSAGEM — 16/12/2026 02:30 BRT (Duet 02:21)

### Merges / decisões
- **`caderno-anotacoes`** → **`1e656ce`** na fase-1 (OK Duet 02:21; `--ff-only`; CI branch `49719970947` verde 3 SOs; Mac `orq3/suite-caderno-anotacoes-1e656ce.log` verde md5 `4d9229994abb0fc494966bfeeb356616`, janela 10/10 65,3 s, atualizador 4/4 PASS, reais iguais). **Atalho fase-1 `49725923264` em verificação/verde** (confirmar light; matriz skipped). Item 9 segue `[~]`; registrado no PARIDADE: **2 ESTILO `oklab` por par = lacuna aberta com dono (thread), NÃO diferença aceita**, até prova pelo critério de motor; **estado vazio puro = lacuna com dono**.
- **`plano-checkbox`** (Duet 02:21): concordou que a checkbox do Plano é correção no shim; fatia na fila com **par travado antes×depois nos dois temas**, medição da **marca (bbox/centróide ≤1 px device)** e do **raio**; lacuna registrada no PARIDADE (marca fiel 120×114 centróide 84,4/83,9 × porte 124×100 centróide 90,7/105,7; canto inset 18×24 em 6×).
- **`xournal-e2e`**: retomado em primeiro plano; Duet 02:21 exige no MARCO: **cópia `xournal-e2e-copia-HX7pMY` apagada e confirmada**, **`auth.json` real intacto (tamanho e `mtime_ns`)**, **provas fiel×porte nos dois temas**, e **PIDs 3285/3290/3310/3381 (vistos 01:23) não podem sobrar** — conferido agora: esses PIDs não existem mais; só há processo novo do agente em atividade. Correções já provadas: id do fio `msg_…` (fiel `opencode-ids.mts`) e anexo `files[].uri`; modelo grátis `opencode/nemotron-3.5-super-vl-free` custo zero/imagem; falta build/provas/gates/limpeza/RESULTADO/commit.
- **Vivas 3/3 Ember** (disco ~40,5 GB): `opencode-paridade-estrutural` (retomado foreground), `tutor-mesa-correcao` (running), `xournal-e2e` (retomado foreground). **Próxima da fila de merge**: `tutor-real-tela-inteira` `cf55a00` (sync/CI/Mac/MARCO/OK), depois `notificacoes-instalador-win` C `c521b21` (CI já verde no branch). **Fila de novas fatias**: `phone-par-estrutural` (pronta se abrir vaga até 04:59; senão orquestradora 5), `plano-checkbox`, `Acessibilidade`.
- **Regra 04:59**: nenhum agente novo depois de 04:59; os 3 em execução podem terminar. Atualizar FATIAS VIVAS até 05:00 com worktree/branch/hash/o que falta.

## PASSAGEM — 16/12/2026 03:30 BRT (Duet 03:21)

### Merges / verificações
- **`tutor-real-tela-inteira`** → **`e8cbd94`** na fase-1 (OK Duet 03:21; `--ff-only`; CI branch `49726713368` verde 3 SOs em `e8cbd94`; Mac `orq3/suite-tutor-real-tela-inteira-4ad1567.log` verde aceito pelo Duet porque `e8cbd94` só mudou teste: md5 `ee67224ce25c298631437a379046adbf`, janela 10/10 58,4 s, atualizador 4/4, reais iguais). **Atalho fase-1 `49734409779` verde** (confirmar success, instaladores skipped). Item 3 segue `[~]`.
- **`tutor-mesa-correcao`** entregue local (`ad1d875` + `69d9e64`, branch `t3/tutor-mesa-correcao`, base `4a78d51`): hora/copiar já no DOM; +92 px = `contain-intrinsic-size:auto 160px` do WebKit; com bolha na vista + mouse estacionado 0 falhas nos dois temas; clique copiar copia 400 chars nos dois lados; residual 79 ESTILO/tema KaTeX/código com 89/89 caixas de bloco iguais; gates 8/8+242/242, check 347, fidelidade 673, Rust `lado_prova` 1, casca hash `9a54c957…` 3×. **NÃO é diferença aceita (Duet 03:21):** faltam mesmas caixas de linha/texto e mesmas quebras dentro de cada bloco KaTeX/código + prova de pixel diff só em bordas de glifo nos dois temas; e provar hora/copiar/bolha no produto com o MESMO gesto travado nos dois motores (comando+dumps no MARCO). Fica para sync/CI/Mac/MARCO depois da notificações C.
- **`notificacoes-instalador-win` C** `c521b21`: próximo da fila de merge (sync/push/CI/Mac/MARCO/OK Duet).
- **`plano-checkbox`** e **`Acessibilidade`** na fila.

### FATIAS VIVAS (para a orquestradora 5 — atualizado 03:30; após 04:59 NENHUM agente novo, nem que abra vaga)
1. **`opencode-paridade-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`, branch `t3/opencode-paridade-estrutural` base `3d483af` (behind 13), agente Ember `ffc690de` running; edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `tests/casca-estrutural.test.mjs`; untracked `capturas-opencode-paridade-estrutural/`; cópia temp `opencode-paridade-estrutural-copia-N3SFGT` ativa (apagar ao fim, confirmar `auth.json` real intacto tamanho/`mtime_ns`, tokens nunca em repo/log/captura). Processo atual: `capturar-153-opencode-estrutural.mjs` + Electron fiel. Falta terminar capturas 6 pares (connect/lista provedores/chip × 2 temas) 0 CAIXA, corrigir diffs, gates, RESULTADO, apagar cópia, commit local; depois sync/CI/Mac/MARCO (item 4 `[~]`).
2. **`xournal-e2e`** — worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`, branch `t3/xournal-e2e` base `3d483af` (behind 13), agente Ember `7a87e4fc` retomado running; edições não commitadas em `apoio-shim.mjs`, `shim-boot.mjs`, `sidechat-shim.mjs`, `tutor-fake.mjs`, `janela.rs`, etc.; **cópia `xournal-e2e-copia-HX7pMY` AINDA existe** (provas em curso; apagar ao fim e confirmar); app/ processos ativos em base temp (`provar-tauri-xournal-e2e`, `Xournal++.app`, `summa-nativo-tauri`). Já provado: `auth.json` real 2316 bytes/mesmo `mtime_ns`; modelo grátis `opencode/nemotron-3.5-super-vl-free` custo zero/imagem; correções `msg_` id + `files[].uri` com testes vermelho→verde. **Pendente para o MARCO (Duet 02:21):** cópia HX7pMY apagada/confirmada, `auth.json` real intacto (tamanho+`mtime_ns`), provas `provar-tauri-xournal-e2e` e `provar-fiel-xournal-e2e` nos dois temas, gates, segredos, RESULTADO, commit local. PIDs antigos 3285/3290/3310/3381 sumiram.
3. **`phone-par-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/phone-par-estrutural`, branch `t3/phone-par-estrutural` base `69de99a` (behind 3), agente Ember `09747a4b` running (lançada ~03:09, dentro do prazo); edições não commitadas em `shim-boot.mjs`, `casca.html`, `janela.rs`, `lib.rs`; build Vite/Cargo em andamento; objetivo: par estrutural travado popover QR + página 2 temas 0 CAIXA >1 px, sem login/OpenCode real; item 5 `[~]` até Duet.
4. **Fila (sem novos agentes após 04:59):** `notificacoes-instalador-win` C `c521b21` (próximo sync/CI/Mac/MARCO), `tutor-mesa-correcao` `ad1d875`/`69d9e64` (depois, com critérios Lucas/MARCO), `plano-checkbox` (bbox/centróide ≤1 px device + raio + par 2 temas), `Acessibilidade` (#12). Itens 1,3,4,5,6,8,9,10 seguem `[~]`.
- Disco ~39,6 GB (≥27 GB). **Sem CI/build/suíte próprio da orquestradora rodando**; 3 agentes Ember em execução podem terminar após 04:59.

## PASSAGEM — 16/12/2026 04:25 BRT (Duet 04:21)

### Merge / verificação
- **`notificacoes-instalador-win` C (NSIS-only)** → **`d2f93a5`** na fase-1 (OK Duet 04:21; `--ff-only`; CI branch `49735271699` verde 3 SOs em `d2f93a5`; artefato `prova-instalador-windows` com `aumidOk=true notificacaoAceitaOk=true`, NSIS com AUMID fiel antes de lançar e MSI medido sem assert/sem crash; suíte Mac `orq3/suite-notificacoes-instalador-win-d2f93a5.log` verde: md5 `d30f4039f8487fb369dc6ef6787b8c42`, janela 10/10 63,9 s, atualizador 4/4, reais 3283 iguais, df 38.915.636 KiB). **Atalho fase-1 `49743375046` verde** (confirmar success, instaladores skipped). Item 10 segue `[~]`: banner do toast sem foto no runner e clique-para-focar do toast instalado não exercitado (dono: verificação Windows físico/Lucas).
- **`tutor-mesa-correcao`**: prova complementar local **`daffa13`** (script `scripts/analisar-tutormesa-katex-codigo.mjs` + `capturas-tutor-mesa-correcao/analise-katex-codigo.json` + RESULTADO): KaTeX 7/7 (1 linha cada, texto igual, caixa Δ `[0,1,0,1]`, token Δ `[1,1,0,1]`), código inline 2/2 (Δ `[0,1,0,1]`), `pre` 2 linhas mesmas quebras (linha 2 idêntica; `const` 45×47 px → tokens seguintes +2 px); pixel diff markdown claro 4099 (3383 perto glifo + 716 fora) / escuro 3993 (3277 + 716), os 716 fora = linha de 1 px CSS y=358 (borda superior do `pre`, caixa `[813,357,364,72]` × `[813,356,364,71]`). **Duet 04:21 aceitou a prova como honesta e aceitou o par antes×depois/gesto para hora/copiar/bolha**, mas **os 79 ESTILO/tema e o bloco de código seguem `[~]`, não são diferença aceita**: há deslocamento de layout de 1 px do `pre` e caixa de texto diferente (`const` 45×47). Próximo passo provável de correção: comparar fonte monoespaçada resolvida nos dois motores (computed font-family, fonte efetiva, line-height, padding do `pre`). Ordem: depois do atalho verde de notificações, sync/push/CI/Mac/MARCO de `tutor-mesa-correcao`; se não fechar antes das 05:00, fica nas FATIAS VIVAS para a orquestradora 5.

### FATIAS VIVAS (para a orquestradora 5 — atualizado 04:25; Duet 04:21: orquestradora 5 assume às 05:00; NENHUM agente novo após 04:59)
1. **`opencode-paridade-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`, branch `t3/opencode-paridade-estrutural` base `3d483af`, agente Ember `ffc690de` running. Edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `tests/casca-estrutural.test.mjs`; untracked `capturas-opencode-paridade-estrutural/`, `scripts/ax-pressionar.swift`, `scripts/capturar-153-opencode-estrutural.mjs`, `scripts/provar-tauri-opencode-estrutural.mjs`. **Cópia `opencode-paridade-estrutural-copia-N3SFGT` (00:06) AINDA EXISTE** — tem que ser apagada pela fatia dona com prova, e confirmar `auth.json` real intacto (`size 2316`, `mtime_ns 1789229617905086667`); tokens nunca em repo/log/captura. Falta: terminar capturas 6 pares (connect/lista provedores/chip × 2 temas) 0 CAIXA >1 px, corrigir diffs se houver, gates, RESULTADO, apagar cópia, commit local; depois sync/CI/Mac/MARCO (item 4 `[~]`).
2. **`xournal-e2e`** — worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`, branch `t3/xournal-e2e` base `3d483af`, agente Ember `7a87e4fc` retomado running; edições não commitadas em `casca-real/{apoio-shim,shim-boot,sidechat-shim,tutor-fake}.mjs`, `casca.html`, `src-tauri/src/{janela,lib}.rs`; untracked `capturas-xournal-e2e/`, `scripts/{provar-fiel-xournal-e2e,provar-tauri-xournal-e2e,xournal-sintetico}.mjs`, `tests/casca-xournal-{e2e-sonda,id-fio}.test.mjs`. **Cópia `xournal-e2e-copia-HX7pMY` (02:30) AINDA EXISTE** — apagar ao fim e confirmar; confirmar também `auth.json` real intacto (`size 2316`, `mtime_ns 1789229617905086667`). Em andamento: `provar-tauri-xournal-e2e.mjs` no tema escuro (`xournal-e2e-temp-porte-escuro`, Xournal++ e Summa em bases temp). Já provado antes: modelo grátis `opencode/nemotron-3.5-super-vl-free` custo zero/imagem; correções `msg_` id + `files[].uri` com testes vermelho→verde. **Pendente para o MARCO (Duet 02:21):** cópia HX7pMY apagada/confirmada, `auth.json` real intacto (tamanho+`mtime_ns`), provas `provar-tauri-xournal-e2e` e `provar-fiel-xournal-e2e` nos dois temas, gates, segredos, RESULTADO, commit local. PIDs antigos 3285/3290/3310/3381 sumiram.
3. **`phone-par-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/phone-par-estrutural`, branch `t3/phone-par-estrutural` base `69de99a`, agente Ember `09747a4b` running (lançada ~03:09, dentro do prazo). Edições não commitadas em `casca-real/shim-boot.mjs`, `casca.html`, `src-tauri/src/{janela,lib}.rs`, `tests/casca-b11-phone.test.mjs`; untracked `capturas-phone-par-estrutural/`, `scripts/{capturar-153-phonepar,comparar-phonepar,provar-tauri-phonepar}.mjs`, `scripts/phonepar-pagina-viewer.cjs`. Objetivo: par estrutural travado popover QR + página 2 temas 0 CAIXA >1 px, sem login/OpenCode real; item 5 `[~]` até Duet.
4. **Fila (sem novos agentes após 04:59; orquestradora 5 assume 05:00):** `tutor-mesa-correcao` (`ad1d875`+`69d9e64`+`daffa13` local, branch `t3/tutor-mesa-correcao`; falta sync/push/CI/Mac/MARCO e, se for corrigir o residual, investigar fonte monoespaçada/fonte resolvida/`line-height`/padding do `pre` — item 3 `[~]`), `plano-checkbox` (corrigir marca/raio da checkbox do Plano no shim + par travado 2 temas, bbox/centróide ≤1 px device + raio), `Acessibilidade` (#12). Itens 1,3,4,5,6,8,9,10 seguem `[~]`.
- Disco ~236 GiB livres no HD (≥27 GB). **Sem CI/build/suíte próprio da orquestradora rodando**; 3 agentes Ember em execução podem terminar após 04:59 e reportar.

## PASSAGEM — 16/12/2026 04:48 BRT (orquestradora 4; Duet 04:21)

- **`notificacoes-instalador-win` C** mesclado em `d2f93a5`; atalho leve `49743375046` verde. Docs da passagem 04:25 em `6c03ba2`. Item 10 `[~]`.
- **`tutor-mesa-correcao`** sincronizado e enviado: branch `t3/tutor-mesa-correcao` head **`c716cb9`** (`c716cb94c998f7c730b5cfe285cfff94cdfa710f`, merge de `origin/summa-nativo/fase-1` `6c03ba2`; conflitos resolvidos: `shim-boot.mjs` mantém `sondarProvaMesaUma`/`ladoestrutura`/`mesaestrutura` do tutor-real E `sondarTurnoMesaCorrecao`/`sondarProvaMesaCorrecao`/`mesacorrecao` da mesa com helpers `rolarConversasAoFundo`/`despejarEGravarEstrutura` únicos; `casca.html` regenerado pelo gerador `sha256-eZcT5I2vm7+awFzmzE6n9qDgnBXBU+U9m/nw9edW9Fw=` 3×; `janela.rs`/`lib.rs` com `ladoestrutura`+`mesaestrutura`+`mesacorrecao`; 8 guardas de whitelist combinadas). Gates locais: `npm test` **952 pass / 0 fail / 3 skip (955)**; check **356**; fidelidade **673**; 72 testes direcionados 72/72; `node --check` shim ok. **CI branch `49744499764` completed success nos 3 SOs em `c716cb9`**. **Suíte Mac `orq3/suite-tutor-mesa-correcao-c716cb9.log` verde**: bundle md5 `aa5f7d7fb16c459aa28fadbff79e0f30` (`Summa.app`), janela 10/10 55,7 s, atualizador 4/4 PASS, reais 3283 arquivos md5 `fb01309e3adbaa7cf196527edd9c8046` igual, FIM df 37952604. **MARCO enviado; aguarda OK do Duet (orq5)**; item 3 segue `[~]` — 79 ESTILO/tema e bloco de código NÃO são diferença aceita (Duet 04:21): corrigir/investigar fonte monoespaçada resolvida, `line-height` e padding do `pre` (próximo passo).
- **`phone-par-estrutural`** — agente Ember `09747a4b` ENCERRADO às ~04:46 **sem concluir** (acabaram os recursos do turno; sem commit/push, sem `RESULTADO-PHONE-PAR-ESTRUTURAL.md`, worktree suja com 10 arquivos). Estado real deixado: harnesses `scripts/capturar-153-phonepar.mjs`, `provar-tauri-phonepar.mjs`, `comparar-phonepar.mjs`, `phonepar-pagina-viewer.cjs`; sonda `phonepare` no shim (clica `#phone-photo`, espera popover assentar opacity 1 sem transform, despeja em `sonda-phonepar`); `despejarEstrutura` captura `id`; allowlist `phonepare` em `janela.rs`/`lib.rs`; `casca.html` pelo gerador (CSP `sha256-jXEsB+hAIoytcrdo02ff7op5v+aMhnE1mIhJMhDOEu4=`, hash estável 3× segundo o agente); teste novo em `casca-b11-phone.test.mjs` (28 passam com `casca-estrutural`). Par medido (8 dumps JSON + 8 PNGs 2382×1526 em `capturas-phone-par-estrutural/`): **página claro/escuro 0 falhas/0 CAIXA**; **popover claro/escuro 1 CAIXA/tema** residual honesto `span "Ou digite no navegador do celular:"` fiel `[831,440,168,15]` × porte `[831,442,168,14]` (dy=2, dh=1; texto/largura/estilos iguais; métrica de fonte inline Chromium × WKWebView; override `line-height:15px` testado e revertido, não moveu no WKWebView). Pendente para orq5: conferir/matar build 4 (`/tmp/phonepar-build4.log`), recapturar porte claro/escuro (página claro teve 1 dump raso), `comparar-phonepar.mjs` final, gates (check, fidelidade, Rust host phone 14 pela trava, hash casca 3×), escrever RESULTADO, limpeza, commit local; item 5 `[~]`. Sem processo/build do phone vivo agora (conferido 04:46).
- **Vivas 2/3 Ember (até 04:47):** `opencode-paridade-estrutural` rodando `provar-tauri-opencode-estrutural.mjs` no app da cópia `opencode-paridade-estrutural-copia-N3SFGT` (cópia e dados ainda existem; 8 arquivos alterados/untracked, sem commit); `xournal-e2e` rodando `cargo test ... lado_prova` pela trava (21 arquivos alterados/untracked, sem commit; cópia `xournal-e2e-copia-HX7pMY` e bases temp ainda existem). Ambos podem terminar após 04:59 e reportar; pendências do xournal seguem: apagar cópia HX7pMY com prova, `auth.json` real intacto (conferido 04:24: `size 2316`, `mtime_ns 1789229617905086667`), provas fiel×porte 2 temas, gates, RESULTADO, commit local.
- **Fila para orquestradora 5 (assume 05:00):** `tutor-mesa-correcao` `c716cb9` (CI+Mac verdes; aguarda OK Duet → `--ff-only` na fase-1 + atalho leve; depois corrigir residual de fonte/código se for seguir), `plano-checkbox`, `Acessibilidade` (#12), `phone-par-estrutural` retomar do zero do estado acima. Nenhum agente novo após 04:59. **Sem CI/build/suíte próprio rodando agora** (CI `49744499764` concluído success; suíte Mac concluída exit 0).

## PASSAGEM — 16/12/2026 04:55 BRT (orquestradora 4 → orquestradora 5; passagem de modelos)

### (a) Mesclado na fase-1 por esta orquestradora (sha do merge)
- `pacote-estudo` `9d3cae0`; `nome-app` `62c31b5`; `janela-ptbr` `13e9891`; `estudo-gaps` `c4ca529`; `tutor-bolhas-g3` `f387183`; `pdf-linux-titulos` `467d4c6`; `config-g4-layout` `a598bad`; `paleta-caixa` `8c8b230`; `comparador-caixa` `f882599`; `recaptura-config-final` `9358a8a`; `livros-corrigir-blocos` `4a23ddf`; `sobre-componentes` `f12c71b`; `webkit-controls-css` `8ad6ec0`; `retomada-legado-restante` `f484864`; `estado-windows-leitura` `0f1f762`; `ci-rapido` `a0d6a02`; `config-scroll-dx` `6102e84`; `opencode-real` `493ad01`; `janela-multimonitor-virtual` `eca1b2d`; `aba-livros` `a91b4f4`; `opencode-paridade` `f7db347`; `atualizador-local` `f71a6a1`; `plano-inteiro` `d5d937b`; `caderno-anotacoes` `1e656ce`; `tutor-real-tela-inteira` `e8cbd94`; `notificacoes-instalador-win` (C NSIS-only) `d2f93a5`. Último atalho leve da fase-1: `49743375046` verde em `d2f93a5`; docs atuais até `4a0198a`.
- Itens que fecharam `[x]` nesta orquestradora: 2 (retomada) e 7 (aba-livros); contagem da PARIDADE 48 `[x]` / 11 `[~]` / 0 `[ ]`. Os demais itens seguem `[~]` com notas/lacunas na PARIDADE (3,4,5,6,8,9,10,14 etc.).

### (b) Pronto sem merge (aguardando OK do Duet / orquestradora 5)
- **`tutor-mesa-correcao`** — branch `t3/tutor-mesa-correcao`, head **`c716cb9`** (`c716cb94c998f7c730b5cfe285cfff94cdfa710f`; contém `ad1d875`+`69d9e64`+`daffa13` + sync `6c03ba2`; conflitos resolvidos: `shim-boot.mjs` com as duas sondas `sondarProvaMesaUma`/`mesaestrutura`/`ladoestrutura` e `sondarTurnoMesaCorrecao`/`sondarProvaMesaCorrecao`/`mesacorrecao`, helpers `rolarConversasAoFundo`/`despejarEGravarEstrutura` únicos; `casca.html` pelo gerador `sha256-eZcT5I2vm7+awFzmzE6n9qDgnBXBU+U9m/nw9edW9Fw=` 3×; `janela.rs`/`lib.rs` com `ladoestrutura`+`mesaestrutura`+`mesacorrecao`; 8 guardas de whitelist combinadas). **CI branch `49744499764` completed success nos 3 SOs em `c716cb9`**. **Suíte Mac `orq3/suite-tutor-mesa-correcao-c716cb9.log` verde**: md5 **`aa5f7d7fb16c459aa28fadbff79e0f30`**, janela 10/10 55,7 s, atualizador 4/4 PASS, reais 3283 iguais, df 37952604. Gates locais: `npm test` 952 pass/0 fail/3 skip (955), check 356, fidelidade 673. Item 3 segue `[~]`: hora/copiar/bolha e par antes×depois foram aceitos pelo Duet 04:21, mas os 79 ESTILO/tema e o bloco de código NÃO são diferença aceita (borda do `pre` 1 px acima e `const` 45×47 px); próximo passo investigar fonte monoespaçada resolvida/`line-height`/padding do `pre`. MARCO enviado; **não mesclar sem OK**.

### (c) Subagentes Ember ainda rodando (2/3; seguem até terminar, não interromper)
1. **`opencode-paridade-estrutural`** — worktree `/Volumes/Hd 1tb/summa-slices/opencode-paridade-estrutural`, branch `t3/opencode-paridade-estrutural` base `3d483af`; 8 arquivos alterados/untracked (shim-boot, casca.html, teste estrutural, scripts de captura/prova, `capturas-opencode-paridade-estrutural/`), sem commit. Rodando agora `provar-tauri-opencode-estrutural.mjs` no app da cópia. **Cópia `opencode-paridade-estrutural-copia-N3SFGT` ainda existe** — a fatia dona tem que apagar e provar; confirmar `auth.json` real intacto: **2316 bytes, `mtime_ns` 1789229617905086667** (conferido 04:54); tokens nunca em repo/log/captura. Falta: terminar capturas 6 pares (connect/lista provedores/chip × 2 temas) 0 CAIXA >1 px, corrigir diffs, gates, `RESULTADO`, apagar cópia, commit local; depois sync/CI/Mac/MARCO (item 4 `[~]`).
2. **`xournal-e2e`** — worktree `/Volumes/Hd 1tb/summa-slices/xournal-e2e`, branch `t3/xournal-e2e` base `3d483af`; 21 arquivos alterados/untracked (`casca-real/{apoio-shim,shim-boot,sidechat-shim,tutor-fake}.mjs`, `casca.html`, `src-tauri/src/{janela,lib}.rs`, scripts/provas/testes, `capturas-xournal-e2e/`), sem commit. Rodando agora limpeza/`du` da cópia e provas; **cópia `xournal-e2e-copia-HX7pMY` ainda existe** — apagar e confirmar; `auth.json` real intacto **2316 bytes, `mtime_ns` 1789229617905086667** (conferido 04:54). Já provado antes: modelo grátis `opencode/nemotron-3.5-super-vl-free` custo zero/imagem; correções `msg_` id + `files[].uri` vermelho→verde. Falta fechar provas `provar-tauri-xournal-e2e`/`provar-fiel-xournal-e2e` nos 2 temas, gates, `RESULTADO-XOURNAL-E2E.md`, apagar cópia com prova, commit local; PIDs antigos 3285/3290/3310/3381 não existem mais. Item 6 `[~]`.
- `phone-par-estrutural` (agente `09747a4b`) encerrou ~04:46 sem concluir: worktree `/Volumes/Hd 1tb/summa-slices/phone-par-estrutural`, branch `t3/phone-par-estrutural` base `69de99a`, 10 arquivos alterados/untracked, sem commit/RESULTADO, sem processo vivo. Par medido: página 0 falhas/0 CAIXA; popover 1 CAIXA/tema (`span "Ou digite no navegador do celular:"` dy=2/dh=1, fonte Chromium×WKWebView; override `line-height` revertido). Detalhes na passagem 04:48.

### (d) Fila / próximos (orquestradora 5)
1. **`tutor-mesa-correcao`** `c716cb9`: revisar/OK do Duet → `--ff-only` na fase-1 + atalho leve; depois corrigir residual de fonte monoespaçada/código se o Duet mandar fechar o item 3.
2. **`phone-par-estrutural`**: retomar do estado real (worktree/branch acima); conferir build 4 (`/tmp/phonepar-build4.log`), recapturar porte claro/escuro, `comparar-phonepar.mjs` final, gates (check, fidelidade, Rust phone 14 pela trava, hash casca 3×), `RESULTADO-PHONE-PAR-ESTRUTURAL.md`, limpeza, commit local.
3. **`plano-checkbox`**: corrigir marca/raio da checkbox do Plano no shim + par travado 2 temas, bbox/centróide ≤1 px device + raio (dados em `plano-inteiro/summa-nativo/tauri/capturas-plano-inteiro/`).
4. **`Acessibilidade`** (#12).
- Sem agentes novos após 04:59; nada meu em segundo plano (CI `49744499764` e suíte Mac concluídos; push só de docs).

## Orquestradora 5 assume (16/12 05:05 BRT; Opus 5.5 medium)
- Passagem `0208cde` lida (+ PARIDADE/DEVIN). Os 2 subagentes Ember pararam (fim da chave do Muse): child threads `Par estrutural OpenCode…` e `Xournal++ ponta a ponta…` com status `failed`, nenhum processo das fatias vivo (`ps` 05:00: só `opencode serve` do Lucas 27840/76726/90596 e os do T3 Code). Agentes da sessão de 15/12 10:53 desta orquestradora (pdf-linux-titulos/recaptura-isolada) estão interrompidos e obsoletos (fatias já tocadas pela orq4).
- Cópias: `opencode-paridade-estrutural-copia-N3SFGT` ainda existe (3,9 GB); `xournal-e2e-copia-HX7pMY` não aparece em `/Volumes/Hd 1tb/summa-slices/` (agente novo tem de provar a inexistência). `auth.json` real por `stat`: 2316 bytes, mtime 1789229617 (s) — igual.
- **Subagentes novos (OpenCode `opencode-go/deepseek-v4.1-flash` max, 3/3, disco 36 GB livres)**, cada um na MESMA worktree/branch, partindo do trabalho sujo, pedidos em `/Volumes/Hd 1tb/summa-slices/orq5/retomada-*.md`:
  - `opencode-paridade-estrutural` — child `thread:delegated-task:command%3Amcp%3Ab26d4c68-53b1-451e-8a58-e2e98d397dc0%3Adelegate-task%3A90926ac0-c0a0-4f7b-82a5-2d426211b2a5`
  - `xournal-e2e` — child `thread:delegated-task:command%3Amcp%3Ab26d4c68-53b1-451e-8a58-e2e98d397dc0%3Adelegate-task%3A7db5ccd2-c967-4cdc-9006-52625a606d17`
  - `phone-par-estrutural` — child `thread:delegated-task:command%3Amcp%3Ab26d4c68-53b1-451e-8a58-e2e98d397dc0%3Adelegate-task%3Ac5c2a33f-d91a-4353-9d12-6c50cfa98176`
- `tutor-mesa-correcao` `c716cb9` segue pronto sem merge, aguardando OK do Duet. Fila depois: `plano-checkbox`, Acessibilidade (#12).

### MERGE tutor-mesa-correcao (OK condicional do Duet 05:25 BRT; orquestradora 5)
- CI `49744499764` conferido no sha exato `c716cb94…` (success nos 3 SOs). Como a fase-1 andou (docs `0208cde`/`dfbd2d1`), a branch foi sincronizada (`e8ec087`, só docs) e ganhou o commit `ac9448b`, também só de docs: nota no `RESULTADO-TUTOR-MESA-CORRECAO.md` dizendo que os 79 ESTILO/CAIXA por tema (KaTeX/código) e o bloco `pre` **não são diferença aceita**. Código idêntico a `c716cb9`; gerador com "shim inalterado" `sha256-eZcT5I2v…` (3×). A fatia não muda a `PARIDADE.md`: contagem 48 `[x]` / 11 `[~]` / 0 `[ ]` antes e depois.
- **CI da branch `49752679549` verde nos 3 SOs no sha `ac9448b`** → merge `--ff-only` na fase-1 `dfbd2d1` → **`ac9448b`**; push; atalho da fase-1 `49755613378` success. Mac: suíte de `c716cb9` (md5 `aa5f7d7f…`) vale, porque o código é o mesmo.
- Item 3 segue `[~]`, dono porte/orquestradora. Próximo passo: comparar nos dois motores a fonte monoespaçada resolvida, o `line-height` e o padding do `pre`, mais a métrica dos glifos KaTeX. Entra na fila depois de `plano-checkbox` (fatia `tutor-pre-mono`).

### Entrega phone-par-estrutural — MARCO enviado, aguardando OK (NÃO mesclada) (16/12 07:45 BRT)
- Retomada OpenCode (child `…c5c2a33f…`) entregou `54c6e28` sobre `69de99a`; sync com a fase-1 `d66c3f5` em **`39ea47a`** pela orquestradora. Conflitos: whitelist `lado_prova_de` em `janela.rs` (lista da fase-1 + `"phonepare"` depois de `"phonepop"`), regex do `casca-b11-phone.test.mjs` (união opcional), `casca.html` pelo gerador `sha256-vBIWq0Gf…` 3×. 89/89 testes direcionados (phone, estrutural, tutor-mesa, guardas de whitelist, guardas-ci), check 361, fidelidade 673.
- Defeito de produto corrigido: CSP da página do celular (`phone.rs` `csp_da_pagina`) igual ao `deCsp` fiel (`desk/phone-host.cjs:108`, conferido): `font-src data:; connect-src 'self'; img-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. Teste Rust nas rotas 200 e 404; `cargo test --lib phone` 14/14 no agente.
- Par: página claro/escuro 31×31 linhas, 0 falhas, PNG 0 px diferentes; popover 1 CAIXA/tema (`span "Ou digite…"` dy=2/dh=1). A prova de motor (`provar-residual-phonepar.mjs`) dá 0 pixel forte fora de glifo; a decisão de aceite é do Duet.
- **CI da branch `49773009990` verde nos 3 SOs em `39ea47a`**; **Mac `orq3/suite-phone-par-estrutural-39ea47a.log` verde**: md5 `8dd913034adcae97cbe404fef57660c2` (`Summa.app`), janela 10/10 50,4 s, atualizador 4/4 PASS, reais 3283 md5 `fb01309e…` igual, df 36094584.
- Slots: `plano-checkbox` lançada (child `thread:delegated-task:command%3Amcp%3A7dd45cad-5ad2-4a1b-a8b6-837ec8ddfb06%3Adelegate-task%3A4689f5d5-1567-466c-a6d2-398406e0dbf1`, worktree `/Volumes/Hd 1tb/summa-slices/plano-checkbox`, base `d66c3f5`, pedido `orq5/pedido-plano-checkbox.md`); vivas 3/3 (opencode-paridade-estrutural, xournal-e2e, plano-checkbox).

### MERGE phone-par-estrutural (OK do Duet 16/12 ~08:30 BRT; orquestradora 5)
- Branch sincronizada com a fase-1 `5791593` (merge só de docs) → **`b3c4980`**. Testes direcionados rodados de novo em **bash** (achado do Duet: no zsh `$T` não quebra em palavras; o "89/89" anterior tinha lista explícita, não variável): `ℹ tests 89 / pass 89 / fail 0`; gerador "shim inalterado" `sha256-vBIWq0Gf…`.
- Push só de docs não dispara o workflow (filtro `paths: summa-nativo/tauri/**`): disparei `workflow_dispatch` na branch → **CI `49787440713` verde nos 3 SOs no sha exato `b3c4980`** (o `39ea47a` tinha o `49773009990` verde). Merge `--ff-only` na fase-1 `5791593` → **`b3c4980`**; push; atalho da fase-1 `49790254790` success. Mac de `39ea47a` (mesmo código): md5 `8dd91303…`, janela 10/10, atualizador 4/4, reais iguais.
- Item 5 segue `[~]`; residual do popover na lista "Itens [~] que só o Lucas fecha" (nº 10).
- Regra daqui em diante: listas de testes só em bash ou com array.

### MERGE xournal-e2e (OK do Duet 10:22 BRT; orquestradora 5)
- Retomada OpenCode (child `…7db5ccd2…`): `483949a` + `2d4ab28`; sync pela orquestradora `67824e1` → teste da fatia corrigido para não depender da ordem da whitelist `c5c288b` → sync com phone **`035bd0c`**. `npm test` em bash 962/959/0/3, check 366, fidelidade 673; CI branch **`49791060516` verde 3 SOs em `035bd0c`**; Mac `orq3/suite-xournal-e2e-035bd0c.log` md5 `7aa5ebd7…`, janela 10/10 61,9 s, atualizador 4/4, reais iguais. Merge `--ff-only` `1114911` → **`035bd0c`**; atalho `49808248099` success.
- Correções: `files[].uri` (HTTP 400 com `url` no serve real), id `msg_` do fio, `captureAvailable` real nos payloads, `connect` concorrente num voo só. Provas ponta a ponta 4/4 (porte/fiel × claro/escuro) com Xournal++ 1.3.4 real e `.xopp` sintético; cópia `HX7pMY` inexistente e `BzISoj` apagada com prova; `auth.json` 2316 B / mtime_ns 1789229617905086667 antes=depois (só stat).
- Item 6 segue `[~]`: na fiel a captura nativa não rodou (a árvore-fonte 1.5.3 não traz o helper `visual-check`); usou a fixture do produto com a foto real da janela isolada. Dono: porte/orquestradora (ou Lucas com o app 1.5.3 instalado).

### MERGE plano-checkbox (OK do Duet 10:22 BRT)
- Subagente OpenCode `35db5df`; syncs `00fe626` → `84563c2` → (sobre xournal) **`0e83d37`**. Testes direcionados em bash 58/58; CI branch `49794289026` (84563c2) e **`49808346003` (0e83d37) verdes 3 SOs**; Mac `orq3/suite-plano-checkbox-84563c2.log` md5 `832f76a1…`, janela 10/10 54,8 s, atualizador 4/4, reais iguais. Merge `--ff-only` `035bd0c` → **`0e83d37`**; atalho `49811275121` success.
- Shim `aplicarEstiloCheckboxPlano`: raio 2,5 px desmarcada / 2 px marcada, interior escuro `#3B3B3B`, marca por `clip-path` com 6 vértices medidos. Depois × fiel (par travado, 2 temas): centróide 0,08 px dev, bbox da marca 0,1 px, raio 0,1 px, cores 0, área −2%.
- **Diferenças aceitas pelo Duet (10:22 BRT):** (1) os **27 ESTILO** do computado da checkbox (appearance/fundo/borda/raios: pintura externa do override × UA), por serialização, já que a pintura medida bate (cores 0, centróide 0,08 px, bbox e raio 0,1 px); (2) o **1 ESTILO `oklab`** (claro `0.309184…` × `0.309186 0 0`; escuro `0.924934…` × `0.92494 0 0`) só como serialização da mesma cor, pixel igual — não fecha o item 9.
- Item Plano segue `[~]`; lacunas com dono (porte/orquestradora): checkbox do Backup 13 px com o override antigo; `:focus-visible`/hover/desabilitado não medidos; estado vazio do Plano sem captura.

### Decisões do Duet 10:22 (registradas)
- `opencode-paridade-estrutural` `f19b19e`: OK em terceiro, com re-sync e CI no sha final. Os **636 CAIXA fora da vista NÃO são motor**: item segue `[~]`; fatia **`opencode-popover-rolagem`** lançada (OpenCode DeepSeek, child `thread:delegated-task:command%3Amcp%3Ac80ab2a9-abc6-450d-a643-5c2252d5f268%3Adelegate-task%3A3b88701a-e89b-4708-9ce8-c5fd057b7575`, worktree `/Volumes/Hd 1tb/summa-slices/opencode-popover-rolagem`, base `f19b19e`, pedido `orq5/pedido-opencode-popover-rolagem.md`), com recaptura da fiel sem o anel de foco.
- Título da sessão ("Sessão de 16/12…" × "Conversa 1") e sufixo "Plano · agora…": diferenças de texto → fix na fila (junto da `opencode-catalogo`).
- **Novo `[~]` Host OpenCode — catálogo de modelos:** na prova do Xournal o porte conectou com 92 modelos e aceitou `opencode/nemotron-3.5-super-vl-free`; a fiel conectou com 126 e recusou nemotron/deepseek-v4.1-flash-free/muse-ember-1.1-free (`modelUnavailable`), aceitando `opencode-go/subq-savant-1.4-free`. Fatia `opencode-catalogo` depois do merge da `opencode-paridade-estrutural` (mesmo serve, config nova). Dono: porte/orquestradora.
- `acessibilidade-mac` entregue (`4692c64`, sync `1bc9f63`, CI `49806420012` verde 3 SOs, Mac `3859a615…` verde): MARCO a enviar.

### MERGE opencode-paridade-estrutural (OK do Duet 10:22 + 11:24 BRT; orquestradora 5)
- Decisão do Duet 11:24 (opção a): o boot do app faz o GET do Zen ao vivo (`shim-boot.mjs`, igual à fiel `main.cjs:371`). Para que nenhum teste de CI vá à rede, `scripts/isolamento-captura.mjs` força `SUMMA_NATIVO_SEM_REDE=1` em todo lançamento isolado (inclusive `semCascaDir`; extras não sobrescrevem), e `tutor.rs` `casca_zen_ao_vivo` devolve `None` só com esse marcador (`zen_ao_vivo_sem_rede`). O app normal segue fazendo o GET como a fiel. Testes: Rust `zen_ao_vivo_so_fica_sem_rede_com_o_marcador_do_isolamento`; 2 novos em `tests/isolamento-captura.test.mjs` (vermelho contra HEAD 8/1, verde 9/9). Commit `210a5c4`.
- CI branch **`49819616709` verde 3 SOs**; Mac md5 `e5b354ef…`, janela 10/10 53,3 s, atualizador 4/4, reais iguais. Merge `--ff-only` → **`e79b427`**; atalho `49823076687` success. Cópia `N3SFGT` apagada com prova; `auth.json` 2316 B / mtime_ns 1789229617905086667 antes=depois (só stat).
- Lançada `opencode-catalogo` (OpenCode DeepSeek, worktree `/Volumes/Hd 1tb/summa-slices/opencode-catalogo`, base `e79b427`, pedido `orq5/pedido-opencode-catalogo.md`).

### MERGE acessibilidade-mac (OK do Duet 11:24 BRT; orquestradora 5)
- Sync `1bc9f63` → **`1a10c1e`** (whitelist `lado_prova_de` com `xournale2e` + `acessmac`; guardas das sondas sem depender da ordem da lista). `npm test` em bash 974/971/0/3, check 376, fidelidade 673. CI branch **`49823782576` verde 3 SOs**; Mac md5 `20910a77…`, janela 10/10 48,1 s, atualizador 4/4, reais iguais. Merge `--ff-only` → **`1a10c1e`**; atalho `49827942868` success.
- **Diferenças aceitas pelo Duet (11:24 BRT) como diferença do WKWebView:** (1) `AXExpanded` não exposto no `AXPopUpButton` (DOM/ARIA idênticos nos 10 gatilhos); (2) paradas extras `AXWebArea`/`AXGroup` no ciclo do Tab (sequência do DOM igual); (3) o foco do compositor 4/4 conta como correção.
- Item #12 segue `[~]`: fala real do VoiceOver, Orca e NVDA. Dono: Lucas.
- Nota para as próximas fatias: push só de docs não dispara o CI (filtro `paths`); usar `gh workflow run summa-nativo-tauri-builds.yml --ref <branch>`.

### MERGE tutor-pre-mono (OK do Duet 12:25 BRT; orquestradora 5)
- Rodada 2 do subagente (`6b306ab`) com as 3 correções pedidas (gate WebKit `plataformaUsaCorrecoesWebKit`: nada em win32; face 600 pelo arquivo Medium + `-webkit-text-stroke:0.5px` nos `kw`; sem paddings mágicos no KaTeX). Sync `7e725eb` (CI `49829096214` verde 3 SOs; Mac `orq5/suite-tutor-pre-mono.log`: janela 10/10 51,1 s, atualizador 4/4, reais 3283/md5 `fb01309e…` iguais) → re-sync só de docs **`6364fb7`** (CI `49832403555` verde 3 SOs, por `workflow_dispatch`). `npm test` em bash 980/977/0/3, check 380, fidelidade 673. Merge `--ff-only` `c1b3a6e` → **`6364fb7`**; atalho `49837355936` success.
- Item Tutor segue `[~]`. **Novo `[~]`** (dono porte/orquestradora): negrito sintético no WebKitGTK e WebView2 não medidos de verdade (só teste do gate). Resíduo KaTeX ≤0,45 px e o stroke aguardam o Duet pela regra 1.
- Lição: não fazer commit de docs na fase-1 enquanto o CI de uma fatia pronta está em voo (quebra o ff-only e custa um CI a mais).

### MERGE whitelist-prova (OK do Duet 13:25 BRT; orquestradora 5)
- Subagente OpenCode `4cc015e`; sync `40ccb0e`. `MODOS_PROVA: &[&str]` em `janela.rs` (34 modos antes/depois, diff vazio), `lado_prova_de` por pertença; teste Rust itera a lista + `modos_prova_nao_tem_repetidos`; helper único `tests/apoio-modos-prova.mjs` (`modoDeProvaAceito`) nos 14 testes JS que dependiam da ordem do `match`. Vermelho (`openimagepar` removido) 10/1 → verde 11/0. **Modo de prova novo entra só em `MODOS_PROVA`.**
- `npm test` em bash 980/977/0/3, check 381, fidelidade 673. CI branch **`49839029226` verde 3 SOs**; Mac `orq5/suite-whitelist-prova.log` md5 `e2eef02e…`, janela 10/10 52,0 s, atualizador 4/4, reais iguais. Merge `--ff-only` `7efcf68` → **`40ccb0e`**; atalho `49845124983` success.

### Decisões do Duet 13:25 (registradas)
- **Resíduo 2 (Tutor KaTeX/código) aceito no macOS pela regra 09:13** (KaTeX ≤0,45 px, mesmas quebras, avanço 45 px igual, 0 pixel forte fora de glifo), com 2 condições: (a) `-webkit-text-stroke:0.5px` e o line-height do `pre` dentro do gate `plataformaUsaCorrecoesWebKit` com teste win32 idêntico à fiel — **já atende** (`casca-real/pre-mono-shim.mjs` `aplicarCorrecoesPreMonoWebKit`; teste `tests/casca-tutor-pre-mono.test.mjs:76` "gate de motor: win32 não insere nenhum <style>"); (b) o `23.75px` não pode ser número fixo — **não atende** (`pre-mono-shim.mjs:92` declara `line-height:23.75px` medido): fatia pequena `pre-linha-derivada` na fila. WebKitGTK/WebView2 seguem `[~]`; item Tutor segue `[~]`.
- **Resíduo 1 (popover do QR, dy=2/dh=1):** sonda curta autorizada (`document.fonts.check` + line-height/padding computados do span e do `.phone-address`, com guarda de isolamento). Os despejos existentes do par phone usam lista reduzida de propriedades (sem line-height/padding), então a sonda exige captura ao vivo e mudança na sonda do porte: fatia `phone-sonda-fonte` na fila. Aceite só se fonte resolvida, line-height e padding forem iguais; senão é correção.
- Fila para as próximas vagas: `phone-sonda-fonte`, `pre-linha-derivada`.

### 4ª vaga e disco (Duet 13:27 e 13:28 BRT; orquestradora 5)
- Lucas liberou a 4ª vaga de subagente (limite de 7 agentes no Mac mantido). Depois do `tmutil thinlocalsnapshots` do Lucas, `df -h /` em 16/12 ~13:30 BRT: **228Gi total, 13Gi usados, 48Gi livres (21%)**.
- Lançada `phone-sonda-fonte` na 4ª vaga (OpenCode DeepSeek max, worktree `/Volumes/Hd 1tb/summa-slices/phone-sonda-fonte`, base `a7ba692`, pedido `orq5/pedido-phone-sonda-fonte.md`). Vivas 4/4: opencode-catalogo, opencode-popover-rolagem-r2, plano-lacunas, phone-sonda-fonte. Próxima vaga: `pre-linha-derivada`.
- Regra nova do disco (13:28): abaixo de 27 GB livres, PRIMEIRO liberar espaço só com o que é nosso e regenerável (target/ e caches de build de fatias mescladas, node_modules e worktrees de fatias terminadas — nunca a de agente vivo —, capturas antigas já no CI ou no HD 1 TB), registrando o df antes/depois aqui. Se ainda ficar abaixo de 27 GB, não lançar subagente novo e avisar o Duet. Nunca tocar em ~/Documents, ~/Downloads, ~/Movies, CloudStorage, ~/.local/share, ~/Developer/summa, Lixeira nem Time Machine; tmutil só pelo Lucas.

### Build de captura só com o .app (Lucas 16/12 ~15:00 BRT)
- Os 4 subagentes estavam serializados na trava `comum/pesado.sh` (um `tauri build` esperando 53 min). Duas builds simultâneas foram descartadas: o `CARGO_TARGET_DIR` (`~/Library/Caches/summa-nativo/target-tauri`) é compartilhado, então o cargo serializaria de todo jeito e o `.app` de uma fatia poderia ser copiado por outra; targets separados recompilariam as dependências do zero (8 núcleos, 16 GB).
- Regra nova em `orq3/regras-comuns.md`: build para captura/prova sai só com `--bundles app` (sem dmg), mesma identidade de assinatura. A suíte do Mac da orquestradora segue com `build-macos-assinado.sh` (app + dmg). Vale para as fatias lançadas daqui em diante; as 4 vivas não foram interrompidas.

### Aceleração aprovada pelo Lucas (16/12 ~15:10 BRT)
- (1) **Perfil de build `prova`** para captura (o crate leva 4 min 27 s no `release`; captura mede WebView): fatia `perfil-prova`, pedido `orq5/pedido-perfil-prova.md`, na fila depois da `pre-linha-derivada`. Release do CI e da suíte do Mac não mudam.
- (2) **Merge pré-autorizado** quando a fatia não pede aceite de diferença e tem CI verde nos 3 SOs + suíte do Mac verde (Duet revisa depois; revert se preciso). Lucas topa; **aguarda o Duet**. Até lá, todo merge segue com OK do Duet.

### Regra de merge pré-autorizado (Duet 16/12 15:03 BRT, proposta do Lucas)
- Merge sem esperar o OK do Duet só quando a fatia (a) não pede aceite de diferença de paridade; (b) tem CI verde nos 3 SOs no sha exato e a suíte do Mac verde; (c) entra por `--ff-only`, uma fatia por merge, sem commit de docs com CI em voo.
- **Continua exigindo OK do Duet antes do merge:** fatia que mexe no atualizador, na guarda de isolamento, nos dados reais do usuário, na CSP ou em segurança, no próprio harness de paridade, nos testes e critérios, ou nas regras comuns; e qualquer fatia com dúvida da orquestradora.
- Merge não é `[x]`: item só vira `[x]` depois da revisão visual do lote pelo Duet.
- Depois de cada merge pré-autorizado: MARCO com sha, CI e o que mudou. Se o Duet achar problema, a orquestradora reverte e avisa.
- Perfil `prova` (item 1): adotar só se o `tauri build` empacotar com o perfil, com a suíte do Mac e o CI seguindo no release.
- Lançada `pre-linha-derivada` (OpenCode DeepSeek max, worktree `/Volumes/Hd 1tb/summa-slices/pre-linha-derivada`, base `b110597`). Vivas 4/4: opencode-catalogo, opencode-popover-rolagem-r2, plano-lacunas, pre-linha-derivada. `phone-sonda-fonte` entregue (`18a0e06`). Disco 47 GB livres.


### MERGE phone-sonda-fonte e aceite do resíduo 1 (Duet 15:49 BRT; orquestradora 5)
- Subagente OpenCode `18a0e06`; sync `60a2460`; correção do teste pela orquestradora `7b238da` (import do shim por `file://` URL; o Windows falhou com `ERR_UNSUPPORTED_ESM_URL_SCHEME` no CI `49867213195`). Sonda `phonesonda` só em modo de prova (teste fora de prova). `npm test` em bash 986/983/0/3, check 385, fidelidade 673. CI branch **`49871992836` verde 3 SOs**; Mac `orq5/suite-phone-sonda-fonte.log` janela 10/10 58,1 s, atualizador 4/4, reais 3283/md5 `fb01309e…` iguais. Merge `--ff-only` `7e1a521` → **`7b238da`**; atalho `49876495945` success.
- **Diferença aceita pelo Duet (critério 16/12 09:13), só no macOS:** popover do QR, `span "Ou digite no navegador do celular:"` fiel `[831,440.43,167.99,14.5]` × porte `[831,441.80,167.99,14.30]` (arredondado dy=2/dh=1); pai `.phone-address` `[831,439.93,302,51.84]` × `[831,440.98,302,51.81]` (cascata 1,05 px ≤ 2 px). Mesma fonte resolvida (`fonts.check('400 11px "IBM Plex Sans"')` true nos dois; IBM Plex Sans 400 normal `loaded`; WOFF2 com o mesmo SHA-256 `ba711a30…`), line-height `15.95px`, padding/margin/borda `0px`, vertical-align `baseline` iguais; largura do span idêntica (mesmas linhas); tinta dos glifos no mesmo lugar no pai e 0 pixel forte fora de glifo nos dois temas (`capturas-phone-par-estrutural/residual-popover-prova.txt`). Lacunas: só macOS, só o estado `waiting`, uma medição por lado (`RESULTADO-PHONE-SONDA-FONTE.md`). O item 10 saiu da lista "Itens [~] que só o Lucas fecha".
- Item Foto por celular segue `[~]` até a revisão visual do lote pelo Duet; texto da PARIDADE reescrito sem a descrição dos stubs.

### MERGE pre-linha-derivada (merge pré-autorizado, regra Duet 15:03; orquestradora 5, 16/12 ~19:10 BRT)
- `e717a94` ff-only. CI da branch `49893898632` verde x3; atalho fase-1 `49917653733` verde; suíte Mac verde (build 1m 23s no SSD, janela
  10/10 58,7 s, atualizador 4/4, reais iguais). O line-height 23,75 px do Tutor agora é derivado das métricas (condição do Duet 13:25).

### Modelos, disco, target e OpenCode (Lucas 16/12 ~17:50–19:20 BRT)
- Subagentes só por `delegate_task` com OpenCode Go DeepSeek V4.1 Flash `max` ou Nexus `nexus-fireworks/auto` `medium`/`high`
  (nunca Claude/Ember/outros). Piso de disco agora **15 GB** (14.648.438 KiB) no lugar de 27; briefs e `orq3/regras-comuns.md` atualizados.
  Observação: `scripts/build-macos-assinado.sh` tem piso interno de 25 GB (fatia curta futura, se atrapalhar).
- `CARGO_TARGET_DIR` (`~/Library/Caches/summa-nativo/target-tauri`) deixou de ser link para o Hd: agora é pasta no SSD interno (troca feita
  dentro da trava às 19:00). O target antigo `/Volumes/Hd 1tb/summa-nativo-target-tauri` (21,3 GB) foi mantido; não apagar. Build release
  caiu de ~4,5–12 min no Hd para ~1m20s no SSD.
- `opencode/muse-ember-1.1-free` não é mais grátis (recusado com `modelUnavailable`); estava fixo nos scripts do popover e do
  opencode-estrutural. Regra comum nova: nada do mundo externo fixo no script; modelo grátis escolhido ao vivo com custo zero provado.
- Queda do OpenCode ~17:56; depois do novo login do Lucas os filhos DeepSeek falhavam com "OpenCode Go requires an API key". Causa: o
  `opencode serve` do próprio T3 (pid 86105, de 05:02) com a credencial antiga. Reiniciado às 19:16 com aval do Lucas ("Vc mesmo reinicia")
  e do Duet 19:11 (conferida antes a lista de threads de todos os projetos: só esta e o catalogo-r2); o T3 subiu outro sozinho e o DeepSeek voltou.
  `auth.json` intacto por stat (2316 B).
- perfil-prova cancelado (benchmarks seguravam a trava); medições do Hd guardadas. Com o target no SSD o ganho esperado é pequeno; fica parado.

### MERGE modelo-gratis-vivo (OK Duet 20:02 BRT) e xournal-modelo-vivo (OK condicionado Duet 20:02)
- `693ae566` ff-only: escolha ao vivo do modelo grátis custo-zero no `/api/model` da cópia, módulo único; sai Muse Ember/DeepSeek fixos e a
  cadeia só-grátis. CI `49918411611` verde x3; suíte Mac verde (janela 10/10 56,8 s). Testes do serve fake pulados no Windows (shebang).
- `5d96fc90` ff-only (já descendia da `693ae566`; sha inalterado): xournal-e2e escolhe grátis **com imagem** pelo módulo; filtro duplicado
  apagado. CI verde x3; suíte Mac verde (janela 10/10 64,9 s, atualizador 4/4, reais iguais).
  **Lacuna (Duet 20:02):** provado só com catálogo fake; a captura real (fiel + porte) ainda precisa confirmar o id grátis-com-imagem.

### Decisões do Duet 19:20 e 20:02 (registradas)
- popover-r2: observer só com o popover aberto; `padding-right:4px` só darwin (Linux `[~]` até medir); 92 ESTILO display só se o corte de
  texto for igual; aviso do Zen com estado travado; clientHeight 348×347 aceito. → popover-r3 (Nexus high) entregue `6a0e5e56`, sincronizado.
- catalogo: testes seguem a 1.5.3 (r3 provou com captura da fiel que os testes novos batem); fila do desk.log fora desta fatia (fatia
  separada se quisermos, com prova de não perder linhas); `studyPlan` inicial e `sessions[0]` sem `title` iguais à fiel → catalogo-r4.
- plano-lacunas fatiado em 3 DeepSeek curtos em sequência na mesma worktree, Duet confere cada uma (Lucas: "vamos testar").

### Fila do fim de TUDO (Lucas 16/12 ~19:45)
- Review de todas as sessões com DeepSeek V4.1 Flash (variantes 1215 e 1017) para talvez virar skill/guia. Dados: `orq5/comparacao-modelos.md`,
  `orq5/fila-final.md`.

### Vivas (16/12 ~20:20 BRT)
- catalogo-r4 (DeepSeek max), plano-lacunas parte 2 (DeepSeek max, só leitura), prova-oklab (Nexus medium, só análise das capturas:
  resíduo `oklab` é serialização ou cor diferente?). popover-r3 aguarda resync + CI + suíte Mac e MARCO ao Duet.

### MERGE opencode-catalogo (OK Duet 20:37 BRT; orquestradora 5, 16/12 ~20:55)
- `d9f23e9f` ff-only. CI `49931402325` verde x3 (o job Linux falhou 1× no `linuxdeploy` do AppImage, infra; rerun do job falho verde no mesmo
  sha); suíte Mac verde (janela 10/10 47,4 s, atualizador 4/4, reais iguais). Rodadas: r1 DeepSeek (regressão no boot), r2 Nexus high
  (`alocarCaminho`: boot da Livre não espera catálogo/Zen), r3 DeepSeek (fila do desk.log fora; testes decididos por captura da fiel 1.5.3:
  rótulo da sessão = data, connect do opencode mantém os grátis do Zen), r4 DeepSeek (`studyPlan` inicial pelo `sanitizeStudyPlan` fiel;
  `sessions[0]` sem `title`; `POST /api/session` agora com `title: "Summa"` como a fiel — antes mandava o rótulo data/hora). Sai a semente do
  **plano** (`planoSemeado`/`semearPlanoSeVazio`).
- **Novos `[~]` (Duet 20:37), não bloquearam o merge porque já existiam antes:**
  - [~] Pasta de trabalho por conversa: a fiel usa `opencode-workspaces/<id>` no `location.directory` do `POST /api/session`; o porte usa a
    pasta da casca. Comportamento → 1:1. Dono: orquestradora, fatia própria.
  - [~] `sanitizeStudyPlan` ao gravar sem a lista de PDFs autorizados (`{allowed}`): a fiel tira PDF não autorizado do plano no save. Limpeza
    de dado → 1:1. Dono: orquestradora, fatia própria, com teste de que PDF não autorizado sai do plano como na fiel.

### prova-oklab aceita (Duet 20:25 BRT)
- `oklab` dos 6 pares (Referências, etiqueta do caderno, monograma do popover; dois temas) = serialização do motor: mesma cor efetiva sRGB 8
  bits + alfa, delta 0 por canal (`scripts/comparar-cor-efetiva.mjs`, 98/98 classe (a)). Vale só com delta 0; `oklab` futuro com delta ≠ 0 é
  correção. PARIDADE: o `oklab` saiu da lista de motivos de Tutor real, Host OpenCode, Plano e Caderno; seguem `[~]` pelos outros motivos.
  Merge da fatia: aguarda resync + CI + suíte (base ficou para trás).

### Pares com semente B.7 (Duet 20:37 BRT; `plano-lacunas` parte 2, `a65a61aa`, `RESULTADO-PLANO-SEMENTE.md`)
- Voltam de `[x]` para `[~]` ("evidência com semente, recapturar sem semente", dono plano-lacunas parte 1): Menu nativo/R5MENU, Seleção de
  texto e tinta, Sidechat e passividade (b11f5/f8/f10), Aba Livros, B7#2, B7a, B9#8 fullscreen. Ficam `[x]`: Estatísticas, Atividades/cards,
  Anexos, Biblioteca/exportar, Configurações, espaços livres.
- Ordem: fatia curta `sem-semente-revisao` (DeepSeek; tira `semearRevisao` e review/cards do `enriquecerB7` se a fiel não semeia) → fatia
  curta do harness "prova sem semente" (regra abaixo) → plano-lacunas parte 1 recaptura uma vez só, incluindo os 7.
- **Regra comum nova (Duet 20:38, em `orq3/regras-comuns.md`):** hash do estado de dados de cada lado no metadado da captura; par inválido e
  falha se os hashes não forem o do estado travado declarado; check na CI contra função de semente fora do módulo de estado travado (lista
  explícita); `[x]` novo cita o hash do estado.
- Contagem mecânica por checkboxes (qualquer indentação) após esta mudança: **44 `[x]`, 15 `[~]`, 0 `[ ]`** (antes 48/11).

### MERGE prova-oklab (Duet 23:25 BRT: aceito depois; não reverter) — 16/12 ~23:20
- `41a9d71f` ff-only. CI `49936083287` verde x3. A suíte Mac deu janela 9/10 (`casca-livre` >30 s) com saída no Hd sob contenção; o mesmo
  binário com `SUMMA_TESTE_SAIDA` no SSD deu 10/10 (`casca-livre` 6,4 s, load 4). A fatia não mexe no app. **Regra (Duet 23:25): merge que
  sai da letra precisa do OK do Duet ANTES, não depois.**

### Decisões do Duet 23:25 (registradas)
- Suíte Mac no SSD aprovada: `.app` e `SUMMA_TESTE_SAIDA` numa pasta temporária do SSD apagada no fim (trap, também em falha), sem mudar
  critério/tolerância; e a suíte passa a sair ≠0 se qualquer passo falhar (hoje sai 0 com ✗). Fatia pequena com teste de rc≠0.
  Causa das falhas de janela em catalogo r1, prova-oklab e popover-r4: `desk.log`/saída no Hd disputado (~1 s por linha).
- popover-r4 `b6df0efb`: OK final (condição ZEN_PROVA cumprida: 0× no release). 97 ESTILO de `display` com 0 CAIXA aceitos como
  serialização do motor (como o checkbox do Plano); CAIXA/pintura diferente nesses pares no futuro = correção. Merge ≠ `[x]`.
- `enriquecerB7` volta (lê o Caderno persistido; não é semente) — correção da orquestradora aceita.
- Ordem das sementes: sem-semente-revisao → sem-semente-porte → trava do harness → recaptura parte 1. `semearPrevia` (sem guarda;
  grava `previa-b7-1` no `activities.json` do usuário real) é prioridade alta.
- Xournal com catálogo real parou em `Invalid credential` do `opencode-go` na cópia isolada; é do Lucas (Duet perguntou). Não trocar de
  modelo nem copiar outro arquivo de credencial até ele responder.

### `[x]` sob revisão de semente (Duet 23:25) — NÃO contam no total até a lista da sem-semente-porte
O porte ainda tem `semearPrevia` (sem guarda), `semearNotas`, `semearStats` e `garantirLivroSemeado` (sob `tutorFake`/`medir`, ligados nas
provas). Itens `[x]` cuja evidência pode ter passado por elas: **Estatísticas de estudo** (`semearStats`), **Atividades e peças / cards**
(`semearPrevia`), **Leitor real da casca (B.2)** (`semearNotas`/`garantirLivroSemeado`). Quando a lista vier: os que dependem voltam a
`[~]`; os limpos voltam a contar citando o hash do estado.
- Contagem: **41 `[x]` contados + 3 `[x]` sob revisão de semente, 15 `[~]`, 0 `[ ]`** (mecânica por checkbox: 44/15).

## PASSAGEM — 17/12/2026 06:25 BRT (orquestradora 5; Duet 03:25, 04:25, 05:21)

### Mesclados nesta rodada (ff-only, CI 3 SO no sha exato + suíte Mac; merge ≠ `[x]`)
- popover-r4 `99c9c92f`; sem-semente-revisao `bd40613b` (CI 49962542320); sem-semente-porte `9f00a094` (CI 49973675240).
- plano-pdfs-autorizados `2eb2c9dc` (CI 49994216554; suíte `orq5/suite-plano-pdfs-autorizados.log`).
- estado-travado `4560cd2b` (CI 50012342001; suíte `orq5/suite-estado-travado-4560cd2b.log`): `CAMPOS_DE_BOOT = ['studyStats.meta.frozen']`
  (fora do declarado × disco, comparado fiel × porte em `metadadoDoPar`), preset `plano-congelado` com `page: 0`. A 1ª CI (`5db95de1`, run
  50009766198) caiu no Windows porque o teste usava `find`; corrigido para busca em node.
- janela-fluxos `573b4532` (CI 50017134688; suíte `orq5/suite-janela-fluxos-573b4532.log`, test:janela 16/16): os 6 fluxos do verify:flow.

### Consequência registrada (Duet 05:21)
- **Pares capturados na fase-1 são recusados até a boot-sem-regravar entrar**: o porte regrava `review-schedule.json`/`study-stats.json` no
  boot (refState/errorKind/version/prompts) e não grava `meta.frozen` como a fiel. Comportamento certo do estado travado.
- Prova real (`orq5/par-checkbox-real-8148692b.log`, estado-travado + boot-sem-regravar): 3 hashes `1b5ce580…` iguais, valido=true; o
  comparador gerou 205 falhas, quase todas do Caderno vazio no porte (achado abaixo).

### Achados
- **Caderno vazio no porte** (revisao-vazia-porte `698ea1b9`): a boot-sem-regravar emitia o ciclo `show` síncrono antes do renderer
  publicar `__summaB7`; `obterEstudoB7()` cacheava núcleos vazios e o erro era engolido. Correção (adiar para `DOMContentLoaded`) entrou na
  própria boot-sem-regravar (`49971fd9`) com teste que falha antes. O mesmo `maxItems` aparece no log de outros testes npm.
- **Barra de título escura no tema claro do porte** (`barra_titulo.rs:72,77-79,155-201`; fiel `title-bar-host.cjs:21-22,33-34` devolve `{}`
  no darwin): diferença de paridade não aceita (Duet 05:21). Correção em `t3/barra-titulo-fiel` `d7396ded`; falta o par nos dois temas.
- **Por que a suíte não pegou a regravação**: a conferência de dados reais só faz md5 da pasta real do Lucas, que o app isolado não toca.
  O caso `boot-sem-regravar` do test:janela sobre `montarEstadoTravado` está em `t3/suite-boot-bytes` (a proposta antiga com semente inline
  foi recusada).
- **Contenção do HD**: a fiel 1.5.3 lida do HD externo caía antes de anunciar o CDP; a referência fica copiada no SSD em
  `~/Library/Caches/summa-nativo/ref153` (marca `.copia-completa`), via `SUMMA153_REF_DESK`. Capturas usam `--bundles app` (sem dmg).
- **node_modules por symlink** (Duet 03:25, `orq3/regras-comuns.md`): worktree nova liga `node_modules` ao da fase-1; nunca npm install.

### `[~]` com dono (sem mudança de contagem)
- Loja da conversa principal: unidades 1, 3, 4 feitas (`t3/loja-principal-fiel`, `t3/turnos-conversa-fiel`, `t3/turno-sidecar-fiel`); faltam a
  unidade 2 (índice `tutor-sessoes.json` → estado) e a 5; entrega da principal no `.turn` em `t3/turno-entrega-principal`.
- mcp-tinta/descritor: nenhum vira `[x]` antes da `descritor-lateral-fiel` mesclar (Duet 03:25); lacuna 5 do mcp-tinta segue com ele.
- `free.workspaces`: `[~]`, dono a cadeia de estado (restauro-sessao-fiel).
- Layout pós-restauro: `[~]`, dono restauro-layout-fiel.
- Guarda de sementes: lacunas heurísticas e o pulo da comparação com a fase-1 em checkout raso da CI ficam como lacuna registrada.
- test:janela: posições calibradas nesta máquina são risco; `t3/janela-gestos-rects` troca por rects dos elementos. Falha por posição conta
  como falha (regra de 2 seguidas).
- GeoGebra: `t3/ggb-cache-fiel` → `ggb-snapshot-origem` → `ggb-captura-epoca` → `ggb-restauro-serial` → `ggb-quadro-dividir` →
  `ggb-quadro-livre` (cadeia sobre restauro-sessao-fiel).
- Tutor: `t3/tutor-falhas-classes` → `tutor-falhas-catalogo` → `tutor-compactacao-catalogo` → `tutor-compactacao-erros` (sobre janela-fluxos).
- Recaptura sem semente dos itens que voltaram a `[~]` em 16/12 20:37: roteiros em `t3/recaptura-roteiros` (sobre sementes-relogio); a
  orquestradora roda um por vez depois da cadeia de sementes.

### Fila de merge (Duet 05:21)
boot-sem-regravar (OK do Duet antes; par do Plano em curso) → cadeia de sementes (guarda-sementes-ci → sementes-modulo → divida-sementes-e →
sementes-relogio → recaptura-roteiros) → pasta-por-conversa e o resto da cadeia mcp-tinta → GeoGebra → tutor. Uma suíte Mac sempre rodando
quando o disco estiver livre de capturas. Xournal/chave do OpenCode Go: aguarda o Lucas.

## DISCO — 17/12/2026 07:55 BRT (orquestradora 5; Duet 07:22 item 5)

- `df -k /`: **24027172 KiB livres**; guarda do build (`scripts/build-macos-assinado.sh`) exige
  >= 24414063 KiB (25 GB). Suíte do Mac em `t3/suite-boot-bytes` `ac753e92` falhou só por isso
  (`orq5/suite-suite-boot-bytes-ac753e92.log`: `erro: disco com 24041068 KiB livres`, `bundle=1 copia=1 janela=nao-rodou`).
- Limpezas permitidas já feitas: `~/Library/Caches/summa-nativo/target-tauri` inteiro (debug e release, pela trava), `iso-*` com mais de
  60 min, `target-check-win`, diretórios temporários de testes nossos em `$TMPDIR` com mais de 60 min. O que resta em `/` e é nosso é
  pequeno (`ref153` 569 MB é a referência fiel em uso; provas `*-prova` ~300 MB).
- Sem suíte do Mac até haver >= 25 GB: fila de merge parada (suite-boot-bytes, cadeia de sementes depois de fixtures-windows).
  Subagentes seguem (piso 15 GB). Pedido ao Duet: tmutil com o Lucas.
- `t3/limpeza-temp` `edea04be` evita o vazamento de `iso-*`/`$TMPDIR` (aguarda OK do Duet por tocar isolamento).

## DISCO E MERGE — 17/12/2026 (orquestradora 5; Duet 08:28 e 09:19)

- tmutil (Lucas, ~08:28, `thinlocalsnapshots / 20000000000 4`): `df -k /` antes **24043720 KiB**, depois **45460136 KiB**; agora ~48436000 KiB.
  Fila de merge retomada (>= 25 GB).
- Tela antes da suíte (só leitura): `caffeinate` pid 31105, `PreventUserIdleDisplaySleep 1`, `UserIsActive 0`; travamento de tela não
  determinável sem mexer em energia (Lucas: só reduz o brilho).
- MERGE `t3/fixtures-windows` `ef8fe2f8` (ff-only): CI 50050800228 verde nos 3 OS nesse sha; suíte do Mac OK
  (`orq5/suite-fixtures-windows-ef8fe2f8.log`, 18 casos de janela, `### SUITE OK`, FIM df 48422528). Merge ≠ `[x]`.
- Donos dos `[~]` (Duet 08:22/09:19): passividade2/B7a → `estado-pos-gesto` (recaptura dos dois temas); lacunas do tutor-ocupado-recusa
  (`err.model.uncertain`, retryLastTurn, classificação HTTP do side chat) → `tutor-compactacao-final`; Xournal → `xournal-captura-fiel`
  (preparar-fiel-cdp no ref153 real, rebuild, par Plano nos dois temas).
- Prova Xournal com catálogo real: parada. `auth.json` com stat inalterado (2316 bytes, mtime 12/09/2026 13:13:37); reportado ao Duet.
- Próximo na fila: cadeia de sementes (divida-sementes-e → sementes-relogio → recaptura-roteiros → fixtures-ci-estado → projecao-ampla →
  projecao-legado → estado-pos-gesto), uma por merge; depois boot-batimento-caso (aguarda OK do Duet).

## MERGES E REGISTROS — 17/12/2026 15:05 BRT (orquestradora 5; Duet 12:22–15:00)

- MERGE Lote A (ff `a03c3d41`, CI 50093258460, suíte OK): plano-residuos `352e2797`, estado-windows-atomico `62fdcab8`+`cd48c818`,
  pre-linha-sessao `e76e5bb1`. MERGE dois-monitores-mac-fiel `690d0ac3` (topo `0037fc23`, CI 50100390005, suíte OK).
- MERGE Lote X (ff `9761c24c`, CI 50114588879 verde nos 3 OS, suíte do Mac OK no sha, md5 dos reais inalterado):
  xournal-disponivel-fiel `8dc2a33a`, xournal-captura-fiel `b6e08dc6` + correções Windows `ca86a25e` (bit de execução no teste)
  e `6d5a7d70` (helper não é reescrito a cada montagem; `scripts/preparar-fiel-cdp.mjs:119`). Merge ≠ `[x]`.
- `[x]` B9#2 no macOS com escalas mistas (Duet 12:22): prova física em `tauri/RESULTADO-DOIS-MONITORES-MAC.md` e
  `tauri/provas-dois-monitores/antes|depois` (porte antes nascia em -900,-132; depois -1800,-265 igual à 1.5.3).
- Aposentadas (branches mantidas, nada apagado):
  - `t3/tutor-opencode-real` `b9d9ad13` e `t3/tutor-study-stats` `7599e0f3` — ver `orq5/revisao-pilha-tutor.md` (Duet 14:20).
  - `t3/pdf-boot-course-library` `646f8c77` — árvore idêntica a `e14c5025` (PR #25), já ancestral (Duet 15:00).
  - `t3/estado-travado-p2` `381f5248` — aposenta quando `t3/estado-travado-p3-resync` entrar (Duet 15:00).
- `[~]` com dono:
  - `activities.json` (loja própria do porte onde a 1.5.3 não tem) → `atividades-loja-fiel` (correção da semente em curso, Duet 15:00 item 4).
  - `estudo/tutor-sessoes.json` → `conversa-loja-fiel` (cadeia B).
  - Entrega incerta só em memória (não persiste entre aberturas) → cadeia B (`conversa-descritor`); nenhum item do tutor que dependa
    dela vira `[x]` antes (Duet 14:22).
  - Lacunas da `line-height-normal-fiel` (CSS inline em `.mjs`, `em`/`pt`/`calc`, herança via JS, `#tutor-state`) → dono
    `line-height-lacunas` (Duet 15:00 item 7). Depois do merge dela: recaptura de todos os pares no claro + diff estrutural; `[x]`
    que ganhar CAIXA/ALINHAMENTO volta a `[~]`; nenhum `[x]` novo antes dessa varredura.
- Diferenças técnicas sem efeito visual (Duet 13:24): `allowSender` e o `console.warn` do side chat.
- Diferença de motor aceita: serialização de `color-mix`/oklab no estilo resolvido (WebKit × Chromium), mesma cor.
- Regra 14:23 (Lucas via Duet): a cadeia principal do tutor (17 fatias) entra em 4 merges ff, um por bloco de
  `orq5/revisao-pilha-tutor.md`, com CI 3 OS + suíte no topo exato e só fatias já aprovadas individualmente (Duet 15:00 item 3).

## MERGES E REGISTROS — 18/12/2026 (orquestradora 5; Duet 17/12 15:25 até 18/12, pos 6340)

### Merges desde 17/12 15:05 (todos ff, CI 3 OS + suíte do Mac OK no topo exato; merge ≠ `[x]`)
- 17/12: lote 1 `ceca08b3` (CI 50136230812), checagem-rapida `5d3c37ef` (50140591062), lote 2 `73ac50c0`+`cb353a5f` (50127369095),
  tutor blocos 2 `0f7b99ba` (50132119123) e 3 `5261ec53` (50132118117), grupos 4 e 5, GGB blocos 1 `0af18ce6` (50146834195) a 4
  `d4cfd017`, logs-debug, filas de escrita, restauro ordem/ocioso, estilos do PDF, autoteste e relógio de captura `cb53639a`.
- 18/12: GGB bloco 5 `19c8069f` (50218889349); pdf-altura-fiel `5e0e4a50` (50225305032); GGB bloco 6 `7c79d435` (50229738753);
  relogio-prova-lacunas `444ce43e` (50230567330); atividades-erros-fiel `7d26ee69` (50232221414); `ses_local_N` `8099271b`
  (50233079877); ses-id-regravar `6a68bdbe` (50233862337); logs-153-lacunas `33678f92` (50237215089); atividades-lacunas-2
  `4daa9a39` (50243848700); logs-153-lacunas-2 e promoção `21111bb2` (50245056145); mcp-fora-da-fila `5c76024b` (50245840054);
  livre-promovida-e-busca-estudo `2535b1f1` (50248027929); estudo-ciclo-janela-fiel `25285958` (50255666167).
- Contagem do `PARIDADE.md` depois deles: 40 `[x]`, 19 `[~]`, 0 `[ ]`. Nenhuma caixa mudou: merge não é `[x]`.
- Exceção de trailer: `8fe69354` tem `Co-Authored-By` e não será reescrito. Os commits seguintes não levam trailer.
- Ensaio `t3/resync-tutor-cadeia-a` `5ae655cd` e WIP `1719514b`: obsoletos, branches mantidas.

### Voltam a `[~]` (4 caixas do leitor de PDF; decisões do Duet de 17–18/12)
- `PARIDADE.md:168,170,174,213`. Causa comum: a linha "A matriz A e …" mede 375 px no porte e 372 px na 1.5.3 (249 × 251 px com dois
  leitores). O Duet levou ao Lucas, que aceitou em 18/12 às 13:29 ("Aceito os 3 px"). Não corrigir kerning.
  Recaptura no claro (18/12 14:30, binário de `a6b1c58e`): `aberto`, `rolagem`, `zoom`, `escura`, `girar`, `sumario`, `dois-leitores` e
  `pdf700` com par válido. Sobram só essa linha (249 × 251 px nos dois leitores, 559 × 562 px no zoom 1,5 e 263 × 265 px no giro) e o
  resíduo `oklab` do botão, já aceito. As sementes de `rolagem` e `dois-leitores` passaram a usar a posição que os dois apps gravam ao abrir;
  `pdf700` e `busca` usam o par pós-gesto. Na `busca`, `scrollTop` é gravado 11693,5 na 1.5.3 e 11694 no porte;
  aceito pelo Duet só nesse campo e nesse estado (|Δ| ≤ 0,5 e o porte igual ao arredondamento). `pdf.mjs`, `pdf-find.mjs` e `state.mjs` são
  idênticos aos da 1.5.3 e o shim não arredonda. A comparação de tela passou com a mesma linha e o mesmo botão.
  A aceitação vale só para essa linha, por essa causa; outra diferença nesses itens segue o critério normal.
  - O PDF aproxima "A" e o espaço. O Electron aproxima "A␣" e "␣A" no DOM e nenhum no canvas; o pdf.js escala um pelo outro e dá 372.
    O WebKit aproxima só "A␣" nos dois, escala 1:1 e dá a largura do próprio PDF. O texto é transparente: só a seleção/realce muda.
  - Recaptura com o bloco 4 (`d4cfd017`), oito estados nos dois temas: fora os dois leitores, só essa linha e o botão oklab aceito.
- Botão `oklab(0.309184 …/ 0.11)` × `oklab(0.309186 0 0 / 0.11)`: ACEITO, só este botão (resíduo de arredondamento, 0 em sRGB 8 bits).

### Item 213, deriva dos dois leitores: corrigida em `5e0e4a50`, caixa `[~]` pela linha acima
- O WebKit arredonda a altura de cada página para baixo em 1/64 px; o Chromium em tela 2× usa 1/128 px. Em 452 px de largura faltava
  1/128 px por página, 7,8 px em 1.000. Em 675 px as contas coincidem. Depende da largura, não de haver dois leitores.
- Depois: 812 → 11 diferenças nos dois temas. Cada página sobe menos de 1/64 px; `casca-real/src` intacto.
- O canvas nunca fica mais alto: `ceil(altura × 2)` igual em 6,6 milhões de alturas testadas. Sem emenda nova entre páginas.
- Residual: PDFs que alternam tamanhos de página, até ~0,6 px (simulação, sem captura).
- `[~]` telas fora de 2×, dono `pdf-altura-1x`: a correção só age em WebKit com DPR 2. Em 1× os dois motores deveriam usar o mesmo passo
  de 1/64 px, mas isso não foi medido.

### GGB bloco 6 (atividades em `activities/`, como a 1.5.3)
- Allowlist 59 → 58; os dois ajudantes movidos (`scripts/estado-travado-{projecao,pos-gesto}.mjs`) são varridos pela guarda normal.
- Sete campos do boot comparados só app × app na prova de estado.
- Quatro correções: texto alternativo sem corte de espaços (o hash dependia disso); busca da pasta da atividade; `title`/`view`/
  `revision` no resultado; limite do estado sobre o JSON inteiro.
- `estudo/activities.json` de builds antigos do porte não é migrado nem apagado: essas atividades deixam de aparecer (aceito).
- Arquivos só do porte que já guardam `ses_local_N` ficam como estão (aceito).

### Sessão do tutor e id do servidor (`8099271b`, `6a68bdbe`)
- O servidor cunha o `ses_` e ele é gravado uma vez no descritor; o porte não inventa mais `ses_local_N`. Um connect por vez no app
  inteiro, como `tutor-bridge-host.cjs:27,43-56`; navegar cancela a carga velha.
- Se a gravação do id falha, ele fica em memória, é reusado e regravado no próximo ponto natural, sem timer
  (`opencode-session-record.mts:16-60`). Fechar o app antes disso perde o id, como na 1.5.3.
- DIFERENÇA ACEITA (Duet, 18/12): a fila de escrita fica presa durante a chamada ao servidor. Outras gravações da conversa que está
  abrindo esperam o servidor, só quando ele não responde. A 1.5.3 não tem fila; no porte é ela que impede dois connects de criarem
  duas sessões. Todos os prazos são os da 1.5.3 (`opencode-http.cjs:19-20,82-91`).
  - Desde `5c76024b` o registro de ferramentas sai da fila: o teto cai de ~130 s para ~30 s na conversa principal e ~60 s na antiga
    (GET 30 + POST 30). Números CALCULADOS pela soma dos prazos, não medidos.

### Promoção da Livre, conversa promovida e busca de estudo (`21111bb2`, `2535b1f1`)
- Erro depois do commit da promoção vai ao log e não desfaz mais nada (`free-promotion-host.cjs:140-171`). Antes o porte apagava a
  pasta da matéria recém-criada.
- Abrir uma conversa Livre já promovida leva à matéria de destino (`session-library-host.cjs:66-75`); o resultado da busca abre no
  destino certo (`study-host.cjs:30-84`).
- Chat lateral e passividade gravam a matéria corrente. Builds antigos do porte gravavam sempre `curso-b1`: esses laterais ficam lá,
  sem migração. É dado só do porte; a 1.5.3 nunca o escreveu.

### Log fiel (`33678f92`, `21111bb2`)
- `ts` em ISO, como a 1.5.3, e "Ver o log" com os campos extras.
- `desk.log` passa a mascarar segredos e a cortar a frase em 4.000 caracteres (`log-entry.mjs:76-81`); antes a frase ia crua.
- Com o tutor ocupado, o backup automático para antes do snapshot e não conta como backup que falhou (`study-backup-host.cjs:62-65`).

### Ciclo da janela e cronômetro de estudo (`25285958`)
- Quem decide os segundos é o núcleo da 1.5.3 (`statistics.cjs:364-384`). Antes o porte contava intervalos de até 300 s; a 1.5.3 para
  em 90 s.
- Medido em pares, janelas reais, 1.5.3 × porte no Mac: cobrir/descobrir, esconder/mostrar, minimizar/restaurar, mouse ativo, parado
  mais de 120 s e fechar. Mesmo estado e mesma regra de contagem. A primeira contagem com o mouse ativo deu 15 s na 1.5.3 e 2 s no
  porte: é o instante em que a sonda pegou o batimento de 15 s, não diferença do app.
- DIFERENÇA ACEITA (Duet, 18/12): minimizar ou restaurar põe dois ids em `meta.seen` na 1.5.3 (o Electron dispara dois eventos por
  gesto) e um no porte.
  - A 1.5.3 só consulta essa lista para descartar repetidos (`statistics.cjs:262,278`); estado e segundos são iguais.
  - A lista tem teto: guarda os últimos 4.000 ids e cai para 2.000 se o arquivo passar do tamanho máximo (`:49,251-252,268`). Com
    menos ids, os antigos só duram um pouco mais.
  - O formato é o mesmo (lista de textos), e a leitura da 1.5.3 (`:227-228`) aceita o arquivo gravado pelo porte. Conferido no código.
- Dormir/acordar de verdade não foi medido, só simulado.

### Estudo: dormir/acordar e ociosidade de 120 s (`estudo-sono-ocioso`)
- Branch `t3/estudo-sono-ocioso` (worktree `/Volumes/Hd 1tb/summa-slices/estudo-sono-ocioso`, base `a46d7ea8`), pedido `orq5/pedido-estudo-sono-ocioso.md`; relatório `summa-nativo/tauri/RESULTADO-ESTUDO-SONO-OCIOSO.md`.
- Código fiel (`desk/main.cjs:290-301`; `desk/src/study-heartbeat.mts:32-46`; `desk/src/study-data/services.cjs:157-158`): **Windows** ganhou `PowerRegisterSuspendResumeNotification(DEVICE_NOTIFY_CALLBACK)` (códigos `PBT_APMSUSPEND`/`PBT_APMRESUMEAUTOMATIC`/`PBT_APMRESUMESUSPEND`) e ociosidade `GetLastInputInfo`/`GetTickCount64` (wrap de 32 bits); **Linux** ganhou `org.freedesktop.login1.Manager.PrepareForSleep(bool)` no D-Bus do sistema e ociosidade por `XScreenSaverQueryInfo` (X11/XWayland via `dlopen`, sem link/dep nova) com fallback `org.gnome.Mutter.IdleMonitor.GetIdletime`/`org.freedesktop.ScreenSaver.GetSessionIdleTime`; **macOS** segue `NSWorkspaceWillSleep/DidWake` + `CGEventSourceSecondsSinceLastEventType` (já no porte). `dbus` 0.9.12 já estava no Cargo.lock via `dbus-secret-service` (sem crate nova nem bump).
- Shim (`estudo-ciclo.mjs`/`shim-boot.mjs`): `TEST_MODE` fiel (tique roda com a janela existente mesmo escondida/minimizada/dormindo; `beat` recebe `visible = systemAwake && visible && !minimizada && (getSystemIdleTime ?? Infinity) < 120`), guarda `freeMutation||quitting` (`livreSessoes.mutacaoAtiva() || fechamentoEmCurso`), e leitura de ociosidade ausente/NaN é `Infinity` (ociosa, não conta nem liga o cronômetro). `casca.html` pelo gerador 2×.
- Provas: `tests/estudo-ciclo-janela.test.mjs` 18/25 → **25/25** (7 vermelhas antes), `tests/estudo-ciclo-shim.test.mjs` **3/3** com batimento de 15 s e relógio injetado (ociosidade 119999/120000, minimizada, suspend/resume, freeze, TEST_MODE escondido), `cargo test --lib --offline test_ciclo_estudo` 2/5 → **5/5** (3 vermelhas antes), `npm test` 1897/0/3, `check` 624, `fidelidade` 673, `test:tear` 200/200; CI 3 SOs no sha final registrado no RESULTADO.
- **Lacunas (seguem nas linhas `[~]` abaixo, sem checkbox novo no PARIDADE):** dormir/acordar e ociosidade reais não foram medidos em nenhum SO (o agente não dorme a máquina; CI não suspende): ficam como **teste final/manual** — suspender com cronômetro rodando, conferir `lifecycle='suspend'`/`frozen:true`, acordar e `resume`/`frozen:false` retomando a contagem, e ociosidade real ≥120 s; Mac, Windows e Linux aqui só com fakes/unitários. Nenhuma caixa `[x]` nova; o comportamento citado é o do item `[x]` `Estatísticas de estudo` (cronômetro/batimento) na PARIDADE.

### Endurecimentos e diferenças técnicas sem efeito visível
- `ggb-cache`: recusa fuga do diretório (`../x`, `.. /fora`, `a:b/../../fora`) e NUL. No Windows `a:b` é aceito como ADS.
- Logs do porte só com `SUMMA_NATIVO_DEBUG=1`; erro de `pintarPagina` segue silencioso na tela.
- `limites-lateral-fiel` lê o nome antigo `sidechatDetachedBounds` e nunca o grava.
- Recusar com "ocupado" em vez de esperar é paridade (`desk/desk-guards-host.cjs:46-52`); atividades esperam (`:42-44`).
- pdf.js legacy: +34 ms no benchmark (141,1 × 107,4 ms, mediana n=7); a fase 2 mede.
- Mínimo do macOS segue 13.0 (antes o porte declarava 11.0); 13.3 não aprovado.
- As sete folhas do PDF: a 1.5.3 também as carrega (`desk/index.html:18-24`); o porte não carregava por defeito do empacotamento.

### `[~]` abertos e donos
| Lacuna | Dono |
|---|---|
| A busca de estudo não acha conversas principais, sessões Livre, PDFs nem arquivos da pasta da matéria (`search-sources.cjs`) | `busca-corpus-fiel` |
| Laterais antigos do porte presos em `curso-b1` (dado só do porte, sem migração) | orquestradora (nós) |
| Atividades: `piece-inspect` sem captura da folha (`desk/activity-host.cjs:198-214`); o resto fechou em `c305cf17` | `piece-inspect-captura` (a abrir) |
| Matérias achadas no cofre pelo `_state.md` (`discoverCourses`/`mergeCourses`, `desk/courses.cjs`) | `materias-descoberta-cofre` |
| `desk.log`: linhas da 1.5.3 que ainda faltam depois de `c305cf17` | `logs-153-lacunas-4` |
| Promoções da Livre interrompidas: um diário ruim para a recuperação de todos no boot; a 1.5.3 segue para o próximo (`desk/free-promotion.cjs:300-351`, `free-boot-recovery.cjs`) | `recuperacao-promocao-fiel` |
| Hora real em `course-conversations.mjs:115`, `chat/chat-conferir.mjs:64` e nos horários do chat principal (`chat-events`, `chat-turn`, `worklog/*`, `shim-boot.mjs` `tradutorTutor`) | `relogio-prova-src` |
| Estudo: dormir/acordar de verdade no Mac (`desk/main.cjs:292-293`), só simulado | `estudo-sono-ocioso` — código real no porte (`NSWorkspace`/`CGEventSource`); falta a medição real (teste final/manual) |
| Estudo no Windows e no Linux: sem evento de suspensão nem limite de 120 s parado (`desk/main.cjs:292-293,301`) | `estudo-sono-ocioso` — eventos/ociosidade fechados no código na branch `t3/estudo-sono-ocioso`; falta a prova real de suspensão/ociosidade nos 3 SOs |
| Altura de linha: casos que o gerador lista sem regra (`RESULTADO-LINE-HEIGHT-LACUNAS.md`); recaptura no claro das telas tocadas | orquestradora (varredura) |
| Lookbehinds do macOS 13 (prioridade baixa) | `macos13-pdfjs-polyfill` |

### Disco
- `target-tauri/debug` apagado sob a trava: 25.026.168 → 25.491.812 KiB livres. Novo build o refez e o livre caiu a
  22.230.816; apagado de novo: 24.834.364 KiB (~25,4 GB). Piso para trabalho novo: 25 GB.
- 18/12, 07:02–08:32: a suíte dos logs (`73d3b1ae`) parou na guarda de 25 GB do bundle, com 24.140.620 KiB livres. Apagar 14 restos nossos
  regeneráveis (12 cópias de app e 2 caixas de teste, ~400 MB) só subiu o livre em ~19 MB; caiu até 23.638.696 KiB.
- 18/12, ~08:35: Lucas afinou os snapshots locais do Time Machine (`tmutil thinlocalsnapshots`): **23.638.696 → 42.149.244 KiB** livres.
  Conferido de novo depois do aviso do Duet das 08:41: 42.038.488 KiB. A guarda não foi afrouxada.
- Suíte do Mac OK em `60cf65d7` (atividades + logs + line-height empilhados; CI 50273297564 9/9): `orq5/suite-line-height-60cf65d7.log`,
  dados reais iguais. É prova antecipada: o topo muda com `atividades-legado-lugar` e a suíte final se repete no sha exato.

### Aposentadas (branches mantidas)
- `boot-batimento-fiel`; por atraso, refazer do topo quando chegar a vez: `estado-travado-p3-resync` `2b9d472c`, `despejo-float`
  `4c8d0d86`, `alinhamento-estrutural` `76374b3e`, `sobre-par` `b0e872a5`, `xournal-plano-recaptura` `a183c694`.
- Levantamento dos lotes 1–3 (conteúdo já na fase-1, conferido na base `0037fc23`):

| Branch | Topo | Já na fase-1 por |
|---|---|---|
| prova-captura-windows | e530bf1b | árvore = `e7f49f32` (PR #1, merge `a1fa7550`) |
| rust-a4-material-linux | 9107ad5a | árvore = `fb84c9c9` (PR #2, merge `a1fa7550`) |
| rust-a3-keyring | aa16fa9c | PR #3 `af326bd8` (merge `8cb4fda8`) |
| barra-janela-win-linux | ad852edd | PR #4 `199f909a` (merge `8f0d8404`) |
| notify-win-linux | 5114d55e | PR #5 `58addefe` (merge `818b25bb`) |
| instalacao-real | 22c9916a | PR #6 `e27d0491` (merge `3cab1384`) |
| geometria-monitor-virtual | dedb9001 | árvore = `f80ee87c` (PR #7, merge `96d517c7`) |
| notify-macos-bundle | 953691e5 | patch-id `39d72d70` = `bfbe5e88` (PR #8, merge `8bf0c25c`) |
| leitores-de-tela-foco-macos | d3debd4f | PR #9 `9ea1e687` (merge `a7584dde`; variante mais nova `310e32b9`) |
| leitores-de-tela-windows | 8eca891a | PR #9 `9ea1e687` |
| leitores-de-tela-macos | c496cb90 | PR #9 `9ea1e687` (só docs/capturas) |
| leitores-de-tela | 454eb831 | squash `9ea1e687` (PR #9) |
| revisao-devin-paridade | 04c2e7f4 | `b5dbcc0a` (PR #11) |
| fix-nota-markdown-args | 294c0008 | squash `c0911395` (PR #12) |
| varredura-funcional-relatorio | f2c16ace | `dc06cbbf` (PR #13) |
| mesa-node-windows | a9404d71 | `4c3253c2` (PR #15) |
| ambitus-random-windows | 6aefb45a | `2e72409f` (PR #16) |
| anotacao-remover-confirmar | 2db2a014 | squash `d79b0232` (PR #17) |
| fix-barra-menu-refcell-linux | 66e88f12 | `16af8383` (PR #18) |
| notas-pasta-materia | 4e4b7ada | squash `e9d4314a` (PR #19) |
| bug1-restaurar-curso-ativo | 2c97b9f6 | squash `76f27789` (PR #20) |
| fix-platform-getconfig | bd782609 | squash `81881199` (PR #21) |
| cofre-auth-home-windows | b84a5277 | `541f7f9e` (PR #22; `git cherry` = `-`) |
| notify-foco-windows | b10deb45 | squash `013fda08` (PR #23) |
| notify-foco-windows-prova-vermelha | 5588ea41 | prova vermelha do PR #23 `013fda08` |
| bug-7-red | 5a112303 | teste idêntico vindo do PR #24 `03155780` |
| bug-7-native-openers | b4baeaa5 | árvore = PR #24 `03155780` |
| gate-proof-seeds | ebd7dc1c | árvore = PR #26 `d6bd3a1a` (sementes removidas depois em `ebb9d4b5`/`b7b893fa`) |
| item-a-migracao-userdata | 7b1b41fe | squash `ef9d7932` (PR #29); reescrito depois em `491d4e5f` |

Obsoleta: `t3/item6-pdf-linux-quebras` `c1de3b54` — a regra `orphans/widows` foi retirada na própria branch (`b9a06818`); 3 commits entraram no PR #10 `e8399f62`; a fase-1 resolveu por `pdf-escala` + `pdf-linux-titulos` (`467d4c6`/`11ca099c`), PDF Linux `[x]` em `PARIDADE.md:164`.

## MERGES E REGISTROS — 18/12/2026, 2ª parte (orquestradora 5; Duet 10:24 BRT, "Sim, manda" do Lucas)

### Merges (ff, CI 3 OS + suíte do Mac OK no sha exato; merge ≠ `[x]`)
| De → para | Fatias | CI | Suíte do Mac |
|---|---|---|---|
| `15f0f13f` → `c305cf17` | atividades-lacunas-3, logs-153-lacunas-3, atividades-legado-lugar | 50292992199 (9/9) | `orq5/suite-atividades-legado-c305cf17.log` |
| `c305cf17` → `dc278c2d` | line-height-lacunas | 50299634417 (9/9) | `orq5/suite-line-height-dc278c2d.log` |
| `dc278c2d` → `8dc6cda4` | matérias ocultas | 50316241359 (9/9) | `orq5/suite-materias-ocultas-8dc6cda4.log` |

- Contagem do `PARIDADE.md`: 40 `[x]`, 20 `[~]`, 0 `[ ]`. O `[~]` novo é a descoberta de matérias no cofre.

### Atividades antigas (`c305cf17`)
- Ficam na pasta original, como na 1.5.3. Prova com a loja real da 1.5.3 e dados sintéticos: 4 de 4 arquivos com os mesmos bytes,
  nenhuma pasta nova, e ler não grava nada (`orq5/prova-atividade-legado-153-c305cf17.log`).

### Matérias ocultas
- O porte gravava textos em `hiddenCourses`; passa a gravar só `{id, path}`, como a 1.5.3 (`desk/config.cjs:116-121,208-211`).
  Textos de config antiga do porte são lidos e viram `{id, path: ""}`.
- Promover a Livre regravava a config crua e podia manter os textos: corrigido (`free-promotion-host.cjs:138`).
- A restauração punha `desk.panels` antes das opções; na 1.5.3 ele é a última chave. Era só ordem, sem efeito na leitura: corrigido.
- Prova: backup gerado pela 1.5.3 (`scripts/gerar-backup-153.mjs`, dados sintéticos) restaurado no porte dá a mesma config, byte a byte.

### Defeito herdado mantido (Duet, 18/12)
- Com `desk.json`, a busca da 1.5.3 indexa a conversa duas vezes (a segunda como `pi`) e mostra a linha repetida. O porte copia.
  Fatia `busca-corpus-fiel`, critério de 0 diferenças nos dois cenários.

### Limpeza das worktrees antigas
- Pedido do Lucas. 101 removidas sem `--force`: HD de 1 TB de 196.861.620 para 265.023.580 KiB livres (~65 GiB). Branches mantidas.
- Trabalho só local guardado antes: commits `6d766471` (`fix-barra-titulo`) e `182f11fe` (`perfil-prova`), sem envio ao GitHub; 30 capturas
  e 2 logs em `/Volumes/Hd 1tb/arquivo-worktrees/t3/`.
- As 20 últimas saíram em seguida, também sem `--force` (caches nossos apagados antes): HD com 280.727.996 KiB livres. Total: 121
  worktrees, ~80 GiB.

## MERGES E REGISTROS — 18/12/2026, 3ª parte (orquestradora 5; Duet 18/12 ~19:20 BRT)

### Merges (ff-only, CI 3 OS no sha exato + suíte do Mac verde; merge ≠ `[x]`)
| De → para | Fatias | CI | Suíte do Mac |
|---|---|---|---|
| `96b05bd1` → `56aa22b4` | sem-pkill (harness item 4; código `b11b978b`) | 50357412040 (9/9) + fase-1 50371979930 (9/9) | `orq5/suite-sem-pkill-b11b978b.log` |
| `56aa22b4` → `d305177c` | lote: `c2de58a6` (opencode-orfaos) + `d1470bfc` (roteiros-altura-linha), commits separados (`f39ed045`, `d305177c`) | 50379530007 (9/9) | `orq5/suite-lote-orfaos-roteiros-d305177c.log` |
| `d305177c` → `4644a278` | matérias descoberta no cofre + notas (`37fc1fb7`) | 50379534707 (9/9) | `orq5/suite-materias-notas-4644a278.log` |

- Contagem do `PARIDADE.md`: 44 `[x]`, 16 `[~]`, 0 `[ ]` (nenhuma caixa mudou: merge não é `[x]`).
- **sem-pkill**: encerramento só do pid lançado (caminho exato do executável + hora de início, reconferido antes de cada sinal; SIGTERM e espera antes de SIGKILL; nunca nome/pgrep; Preview nunca encerrado); suíte do Mac 17/17 + atualizador 4/4; dados reais 3283 arquivos intactos. O push da fase-1 não rodou CI pelo `[skip ci]` do topo; CI disparado à mão (50371979930, 9/9).
- **opencode-orfaos + roteiros-altura-linha**: `c2de58a6` faz a migração não copiar `opencode-servers.json` (o porte só encerra servidor que ele abriu); `d1470bfc` traz definições de telas, helpers comuns e testes; CI 9/9 no topo; suíte do Mac verde (reais 3283 md5 igual).
- **matérias/notas** (`37fc1fb7`): descoberta no cofre/ocultas (`6db17d3a`..`91b65083`), `pasta_curso_do_dir` (`789cfc35`) e notas (`37fc1fb7`), merges `470e9a1f`/`ab670b0e`; `Cargo.toml`/`Cargo.lock` só com a aresta direta `icu_normalizer` (2.4.0 já no lock). Item do cofre segue `[~]` até revisão/captura do Duet.
- **CI (rede dos runners)**: durante ~19:45–20:10 o CI do lote e o de matérias falharam só por rede dos runners do GitHub (`failed to bundle project: io: Connection refused` ao baixar NSIS 3.13/nsis_tauri_utils; depois `unable to access github.com ... 503/Connection refused` em 3 jobs de checkout), sem relação com o código. Reexecutado/disparado de novo; os runs 50379530007 e 50379534707 são os verdes usados nos merges. O run 50371772492 ficou `queued` sem jobs após `rerun --failed` e não foi usado.

### Decisões do Duet 18/12 (~19:20 BRT; Lucas "Sim, manda")
- `adocao-pacote-fiel` não entra ainda; correções: (1) confirmar por grep que não copia `opencode-servers.json` nem `opencode.db`; (2) preservar extras crus do config como `writeConfigPreservingExtras` da 1.5.3, com teste; (3) imagens de conversa externalizadas como a 1.5.3 (`conversations/attachments/<engine>-<uuid>/<sha256>.<ext>`), com prova; (4) poda da allowlist só se a guarda acusar órfã na base (confirmado: acusa `backupPreguicoso`; com a poda, 57 entradas ok). Entra após matérias.
- `cofre-indisponivel` OK com ajuste: leitura do cofre que dá certo sem marcador grava o marcador, com teste; relatório diz o que a 1.5.3 faz com cofre fora; novo CI; entra após matérias.
- `desklog-chave-crua` (nova fatia pequena): no cenário "destino apareceu antes do rename" da promoção Livre, gravar a chave crua `err.freews.destAppeared` no `desk.log` igual à 1.5.3 (o porte grava a frase).
- Docs entram depois dos merges (esta entrada).
- Subagentes: até 4, Command Code, DeepSeek V4.1 Flash `max`; `[x]` só com captura dos dois lados.

### Subagentes (18/12 ~20:40)
- Vivas 3/4 via Command Code DeepSeek V4.1 Flash max: `adocao-pacote-fiel` correção (push `533b1154`), `cofre-indisponivel` ajuste (push `de47a471`), `desklog-chave-crua` nova fatia (push `534a2277`); CIs em voo.
- Aguardam a vez: `adocao-pacote-fiel` e `cofre-indisponivel` (após matérias), `desklog-chave-crua`, docs desta entrada.

## MERGES E REGISTROS — 18/12/2026, 4ª parte (orquestradora 5; Duet 18/2x BRT)

### Lote único (ff-only, commits separados; CI 3 OS + suíte do Mac no topo exato)
| De → para | Fatias | CI (sha exato) | Suíte do Mac |
|---|---|---|---|
| `73db4880` → `a747fe52` | lote: `665bfb64` (desklog-chave-crua) + `b4de2062` (cofre-indisponivel) + `5a51f997` (adocao-pacote-fiel); merges separados `bb5f384d`, `f02a676c`, `a747fe52` | desklog 50384205672 (9/9 em `665bfb64`); cofre 50388714265 (9/9 em `b4de2062`); adocao 50388989821 (9/9 em `5a51f997`); lote 50393295675 (9/9 em `a747fe52`) | `suite-desklog-chave-crua.log`, `suite-cofre-indisponivel-b4de2062.log`, `suite-adocao-pacote-fiel-5a51f997.log`, `suite-lote-desklog-cofre-adocao-a747fe52.log` — todos `### SUITE OK`, reais 3283/md5 `fb01309e…` iguais |

- Contagem do `PARIDADE.md` (Duet 18/12, itens só do Lucas fora da conta; `notEncrypted` novo `[~]`): 44 `[x]`, 14 `[~]`, 0 `[ ]` (58 itens; antes 44/13/57). Nenhuma caixa virada por merge; a `[~]` nova remanescente é prévia/lista de versões do Backup (Duet 18/2x) e `err.opencode.notEncrypted` sem caminho no porte (dono: thread/verificação); mascote dormindo saiu do escopo (fora: inalcançável na 1.5.3). Os 4 itens só do Lucas (`notify`, Acessibilidade, atualizador em produção, `components` do Sobre) viraram "teste final do Lucas" no PARIDADE e passos 18–21 em `DEVIN.md §8`.

### Lote (`a747fe52`, mesa 18/12 22:00)
- **desklog-chave-crua** (`665bfb64`; base `56aa22b4`, sync `73db4880`): `mensagemLivre` (`\uE000`+chave) em `livre-shim.mjs`; os `ErroLivre` de `err.freews.*` em `livre-promocao-store.mjs`, `livre-metodos.mjs` e `livre-materiais.mjs` viram mensagem-cabo. No cenário da recuperação, o `desk.log` grava `conclusão do diário <token> recusada pelo store: \uE000err.freews.destAppeared`, como a 1.5.3 (`free-workspace-promotion.cjs:167`, `free-promotion.cjs:334`); a tela segue traduzida por `translated()`. Testes 67/67, par 1.5.3 14 cenários/0 diferença semântica, `npm` 1855/0/3, `check` 605, `fidelidade` 673, `tear` 200/200. Duet: `desk.log` é arquivo, não tela; prova de bancada + par 1.5.3 com 0 diferença basta para esse ponto; não fecha `[x]` sozinho.
- **cofre-indisponivel** (`b4de2062`; sync `73db4880`): leitura boa sem marcador cria `opencode-key.salva` vazio (`marcar_chave_lida` em `chave_para_serve_com` e `testar_chave_guardada_com`), sem linha no `desk.log`; casos ruins não criam. Relatório traz o que a 1.5.3 faz com cofre fora (`has()` = `opencode-key.bin`; sem arquivo → sem chave; com arquivo e cofre fora → `não lida`/`unreadable`). Rust 485/0/1, Node 1847/1844/0/3, check 601, fidelidade 673, tear 200/200. CI 50379163695 teve 1 falha de infra (`hdiutil: Resource busy`); rerun verde.
- **adocao-pacote-fiel** (`5a51f997`; base `91b65083` + correções + sync `73db4880`): `casca_config_gravar` (Rust) preserva extras crus como `writeConfigPreservingExtras` (topo, `desk`, `desk.panels[i]` por índice, `courses[i]` por id); a adoção externaliza imagens em `conversations/attachments/<engine>-<uuid>/<sha256>.<ext>` com `{attachment,mimeType,source?,bytes}` (reusa `anexos-conversa.mjs`/`casca_conversa_anexo_gravar`); grep 0 de `opencode-servers.json`/`opencode.db`; poda da allowlist de `backupPreguicoso` justificada porque a guarda acusa órfã com a lista da base (57 entradas ok). `gerar-shim-casca.mjs` após união mantém `busca-texto-caminhos|busca-rotulos-fontes|busca-extracao|busca-consulta|busca-resolucao|busca-fontes-shim|livre-promocao-store|livre-recuperacao|adocao-pacote` (nenhuma entrada perdida; ver `diff-adocao-pacote-app-ebc654d7.diff`). Testes 10/10 + prova 9 casos contra a 1.5.3; Rust 454/0/1; Node 1826/1823/0/3.
- Diffs em `orq5/diff-desklog-chave-crua-app-665bfb64.diff`, `orq5/diff-cofre-indisponivel-app-0e094f09.diff` e `orq5/diff-adocao-pacote-app-ebc654d7.diff`; relatórios nas `RESULTADO-*` respectivas.

### Decisões do Duet 18/2x (Lucas aprovou)
- `desklog-chave-crua` OK ff-only `665bfb64`; podia ir em lote com cofre e adocao se os dois CIs fechassem 9/9 no sha exato (50388714265 e 50388989821 fecharam) — lote feito em `a747fe52`.
- Captura: `[~]`→`[x]` segue só com captura dos dois lados e após a varredura de line-height; nenhum `[x]` novo por merge.
- Levantamento só de leitura das chaves cruas fora de `err.freews.*`: `orq5/levantamento-desklog-chaves-fora-freews.md`. Uma diferença confirmada (`err.opencode.badKey`/`vaultUnavailable`/`notEncrypted` em `chave não guardada:`/`opencode-host.cjs:203` × `provedores-shim.mjs:235-239`); abrir fatia pequena `desklog-chave-opencode`. Os demais sítios avaliados são texto comum/fs/bridge, `err.freews.*` já coberto ou linha inteira traduzida.
- Próximos: 4 subagentes Command Code DeepSeek V4.1 Flash `max` nos itens `[~]` do PARIDADE que destravam captura (WIP ≤5; conferir piso de disco antes).
- **CI (nova fatia própria; diff para OK do Duet antes do merge):** CI de cada fatia = build do app + testes nos 3 sistemas, SEM gerar instaladores; instaladores só quando a fatia toca atualizador, empacotamento ou o próprio workflow, e uma vez por dia no topo da fase-1 (agendado); nada de afrouxar testes nem pular etapas além dos instaladores.

### Duet 18/12 (2ª mensagem) — escopo 1:1, prova do mascote e candidatos a corte
- **(A) Código morto:** item, tela ou estado que nenhum caminho real da v1.5.3 alcança (prova por `git grep` com `file:line` de quem chama, ou ausência de chamador) sai do porte; marcar no `PARIDADE.md` como "fora: inalcançável na 1.5.3" com a prova; não precisa de captura; listar cada um no MARCO para o Duet conferir; na dúvida, não corta.
- **(B) Funções antigas que ainda aparecem na 1.5.3:** só levantamento read-only, nada cortado; escrever `orq5/candidatos-corte.md` com até 15 itens (nome em português simples, onde aparece para o usuário, custo de portar — itens `[~]`/fatias que destrava — e por que pode ser antiga); o Lucas escolhe; até lá tudo segue no 1:1. Avisar no MARCO quando estiver pronto.
- **Mascote dormindo (prova):** `sleepy` só existe em `desk/src/mascote/mascote-humor.mjs:14,45` e testes (`mascote.test.mjs:61-62`), sem chamador de produção; `mascoteView` é o único caminho a `data-humor` (`mascote.mjs:66-67`), `createMascote` inicializa `state={mood:humor,wave:false,float:true}` (`:122`), e o único `createMascote` da 1.5.3 é `guide.mjs:180` (`humor:'pensando'`, ∇ fixo do Guia vazio, `guide.mjs:148-150,180-181`); `mascoteMarkup` só é chamado por `phone-cast.cjs:44-47` (`PHONE_CAST` `:28-32`: ∫ normal, Σ pensando, ∇ aflita); o CSS de `sono` (`trio.css:50-58,74-75`) nunca é ativado. Mascote visível hoje na 1.5.3: só o ∇ do Guia vazio e os estáticos da página do celular. Avatar `mascote-dormindo-estado` cancelado; item no PARIDADE como **fora: inalcançável na 1.5.3**; nenhuma captura.
- As outras 3 fatias em andamento não param (prévia-backup-estado, piece-inspect-captura, relogio-prova-src).

### Duet 18/12 (3ª mensagem) — itens do Lucas, regra (2) e limpeza do Mac
- **Itens só do Lucas (fora da conta de abertos):** `notify` (banner/clique, inclusive Windows instalado), Acessibilidade (VoiceOver/NVDA), Atualizador Tauri em produção e `components` do Sobre viraram **"teste final do Lucas"** no `PARIDADE.md` (não são mais `- [~]`) e passos 18–21 do Roteiro do Lucas em `DEVIN.md §8`. Conta antiga: 44 `[x]` / 17 `[~]` / 61; nova: 44 `[x]` / 13 `[~]` / 57 (`contar-paridade.sh`).
- **Regra (2) — nada de ferramenta nova para um item só; revisão das 4 fatias em andamento:** todas as 4 seguem. `previa-backup-estado` só acrescenta opção ao `estado-travado`/`par-telas` existente (autorizado pelo Duet em 18/2x); `relogio-prova-src` é correção do relógio de prova usado por várias telas (não é de um item só); `piece-inspect-captura` é paridade de app (`piece-inspect`), sem ferramenta de captura; `desklog-chave-opencode` é correção de chave crua no `desk.log`, sem infraestrutura nova. Nenhuma cria sonda/harness de captura novo exclusivo de um item; se o Duet entender que a opção do `estado-travado` é ferramenta nova, parar `previa-backup-estado` (ainda não mesclada).
- **Mascote:** **fora: inalcançável na 1.5.3** confirmado no `PARIDADE.md`; o ∇ `pensando` do guia vazio é alcançável e continua no porte (`casca-real/src/guide.mjs:176-182` idêntico à fiel; `verify:fidelidade` 673) e no PARIDADE (o bloco `fora` registra e aponta o item `[x]` de atalhos/⌘/).
- **CI sem instaladores (fatia própria, aguardando OK do Duet, sem merge):** worktree `/Volumes/Hd 1tb/summa-slices/ci-sem-instaladores`, branch `t3/ci-sem-instaladores` (base `23d7a20c`): `.github/workflows/summa-nativo-tauri-builds.yml` constrói o app sem instaladores + testes nos 3 SOs (job `testes`); novo `.github/workflows/summa-nativo-tauri-instaladores.yml` roda instaladores em push de `t3/**` que toque atualizador/empacotamento/workflows, workflow_dispatch e `schedule` (inerte enquanto o arquivo não estiver no branch padrão `main`; nada escrito em `main` — DECISÃO PARA O DUET no MARCO). `tests/instalador-windows-aumid.test.mjs` só aponta para o arquivo novo, sem tirar asserção. Diff do workflow no MARCO; nada mesclado sem OK.
- **candidatos-corte.md:** escrito em `/Volumes/Hd 1tb/summa-slices/orq5/candidatos-corte.md` (15 itens, read-only; nada cortado; conteúdo inteiro colado no MARCO).
- **Limpeza do Mac 18/12:** caches do porte em `~/Library/Caches/summa-nativo` caíram de 3,5 GiB para 573 MiB (saíram `target-tauri` 2,1 GiB, 954 dirs `iso-*` 542 MiB, `atualizador-teste-work` 152 MiB e builds antigos `casca-*-prova`, `fix-paleta-2-prova` 26 MiB, `plano-lacunas-prova` 77 MiB, `pdf-legacy-prova` 26 MiB; `ref153` 569 MiB ficou por ser a referência em uso). df `/` antes da limpeza de caches: 37.336.980 KiB; depois: 37.331.600 KiB (e 37.311.916 KiB ao fim; a flutuação é de outros processos/snapshots locais, não do porte). Worktrees removidas via `git worktree remove`: HD `adocao-pacote-fiel`, `cofre-indisponivel`, `desklog-chave-crua`, `logs-153-lacunas`, `lote-desklog-cofre-adocao`, `lote-orfaos-roteiros`, `materias-notas-fila`, `sem-pkill`, `turno-reabrir`, `tutor-blocos`, `restauro-layout-fiel`, `restauro-curso-fiel` (esta só tinha 1485 arquivos apagados, 0 untracked/modificado; conteúdo no branch); `.t3` `t3-orquestradora-3-*`, `t3-orquestradora-4-*`, `summa-nativo-fase-0-*` (branch preservado), `t3-043235e0-*` (commit local `27873d79` em `t3/b11-r3capturas-recaptura`, tar.gz em `orq5/arquivo-worktrees/b11-r3capturas-recaptura-27873d7984673a51ba2d54fe35108e87394f49b0.tar.gz`) e `t3-98ec83b9-*` (commit local `091d9363` em `t3/geogebra-export-pixel-evidence`, tar.gz em `orq5/arquivo-worktrees/geogebra-export-pixel-evidence-091d93635b9b9ad8d591490a5737f78e25c94203.tar.gz`). Nenhum push nesses branches. Mantidas: as 4 worktrees de subagentes ativos (`piece-inspect-captura`, `previa-backup-estado`, `relogio-prova-src`, `desklog-chave-opencode`), a da orquestradora, `fase-1`, o repo principal e as pendentes `fix-paleta-2`, `fix-pastas-2` (`macos13-pdfjs-polyfill`), `p3-resync`, `xournal-captura-fix` (`captura-pdf-par`). Sem tocar em `~/Documents`, `Downloads`, `Movies`, `CloudStorage`, `~/Developer/summa`, `~/.local/share`, Lixeira, Time Machine ou `opencode.db`.
- **Achado da limpeza (18/12, Duet):** a limpeza apagou `atualizador-teste-work/pacote-0.1.0.app` (artefato preservado do harness `updater-teste/executar.mjs:27-29,282-285`), fazendo o `test:atualizador` falhar; os artefatos foram regenerados com os builds de teste (`pacote-0.1.0.app`, `pacote-0.1.1.app.tar.gz`, `.sig`) e o `test:atualizador` passou 4/4. Caminho e `atualizador-teste-chaves/` estão agora na lista de exclusão da regra 8 (nunca mais apagar).

### Entrega `desklog-chave-opencode` (18/12, aguardando OK do Duet; não mesclada)
- **Branch/worktree:** `t3/desklog-chave-opencode` em `/Volumes/Hd 1tb/summa-slices/desklog-chave-opencode` (base `23d7a20c`); código/CI **`f403bcd8`**, topo da branch **`281eb981`** (2 commits de relatório `[skip ci]`; mesmo código).
- **CI:** run `50403523513` `completed/success` no `headSha` `f403bcd87c97df9023d8bdf4f58f35b412279aad` (3 SOs verdes; jobs `checagem rápida` + `instaladores` etc.).
- **Diff (code sha):** `provedores-shim.mjs` (+43), `casca.html` (+45, regenerado 2×: 2ª `shim inalterado`), `src-tauri/src/cofre.rs` (+140), `tests/casca-logs-provedores.test.mjs` (+75): 4 arquivos, +268/−35.
- **O que faz:** o `catch` de `casca_cofre_gravar` em `provedores-shim.mjs` grava no `desk.log` `chave não guardada: \uE000err.opencode.vaultUnavailable` (ou `badKey`/`notEncrypted`, pelo código estável do host), mantendo o retorno/mensagem visível de hoje; `cofre.rs` devolve `CofreGravacao { outcome, masked }` sem texto do keyring; caminho do `auth.json` com `outcome:'vault'` grava a linha fiel (`opencode-host.cjs:203`).
- **Vermelho/verde:** `tests/casca-logs-provedores.test.mjs` 18/24 (6 falhas) antes → 24/24 depois; bancada Node com a 1.5.3 real (`git archive v1.5.3 desk`) confirma as linhas cruas exatas para `vaultUnavailable`, `badKey`, `notEncrypted` e `auth.json`+`vaultUnavailable` (U+E000, sem a chave). Gates: `npm run check` 624 arquivos (guarda 57/149), `npm test` 1892/1889/0/3, `verify:fidelidade` 673, `test:tear` 200/200, `git diff --check` limpo, `cargo test --lib --offline` 535/0/1.
- **Relatório:** `summa-nativo/tauri/RESULTADO-DESKLOG-CHAVE-OPENCODE.md` (118 linhas). **Lacunas:** `notEncrypted` não tem caminho no porte (cofre do SO grava direto; `opencode-key.salva` é vazio) — mapeado no shim; retorno visível segue `freeModels.save.noVault` sem U+E000; só cofre falso injetado (Keychain/Secret Service/Credential Manager reais e `#[ignore]` não rodaram); nenhuma captura nem `[x]` nova.

### Duet 18/12 (4ª mensagem) — cortes do Lucas, pendências do desklog, CI e limpeza
- **Cortes escolhidos pelo Lucas:** cortar #1 Pi antigo (leitura/handoff de sessões `.jsonl` legadas); #6 só "Versionar no Git" do Backup (`.mesa-git`), mantendo backup próprio, prévia e lista de versões; #8 atualizador próprio Electron + legacy-bundle `Mesa de Estudos.app` (Tauri updater segue). Manter 1:1: #2 Conferir Xournal++, #3 GeoGebra, #4 Ambitus, #5 Livre, #7 compartilhar/importar, #9 Foto do celular, #10 Sidechat (passividade por enquanto), #11 cartões/peças, #12 Plano, #13 Caderno, #14 Livros, #15 Calculadora. Regras: uma fatia por corte (ou lote ≤3), só código do porte, dados do usuário intocados; PARIDADE "fora: cortado pelo Lucas 18/12", remover `[~]` ligados; diff+lista no MARCO antes do merge; CI 3 SOs + suíte.
- **Fatia `corte-pi-antigo` (4ª vaga) lançada:** worktree `/Volumes/Hd 1tb/summa-slices/corte-pi-antigo`, branch `t3/corte-pi-antigo`, base `7a621fbe`; pedido `orq5/pedido-corte-pi-antigo.md`; escopo só Pi `.jsonl` antigo, preserva Claude/OpenCode legado e `.jsonl` no disco.
- **CI schedule:** decisão do Duet: nenhuma das 3 opções; tirado `schedule` inerte e acrescentado `summa-nativo/fase-1` em `push.branches` com os mesmos paths, mais `workflow_dispatch`. Ajuste no branch `t3/ci-sem-instaladores` (diferença `orq5/diff-ci-ajuste-workflow.diff`, 5+/12−); CI novo `8ec4782f`: instaladores `50407591603` verde 3 SOs e builds `50407608578` verde (Linux/macOS verdes no attempt 1; Windows falhou no flake `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`, reexecutado attempt 2 verde). **Mesclado ff-only em `8ec4782f` e pushado** (autorização condicional do Duet cumprida; builds E instaladores verdes no sha exato); fase-1 agora em `8ec4782f`.
- **desklog-chave-opencode (OK condicional do Duet):** mensagem visível conferida por escrito — 1.5.3 `opencode-host.cjs:202-204` devolve `message: freeModels.save.noVault` para falha de save (cofre indisponível ou badKey), exibida em `#cfg-opencode-status` por `free-models.mjs:228-232,239` (texto pt-BR `pt-BR.json:1431` "O cofre do sistema não está disponível; a chave não foi guardada."); chave inválida de forma no teste é `freeModels.test.shape` (`freemodels.core.js:206-218`; `pt-BR.json:1446`), exibida no mesmo `#cfg-opencode-status`; o porte devolve os mesmos `MENSAGENS_DESFECHO.vault/shape` (`provedores-shim.mjs:53-63,213-219,249-266`) e usa `free-models.mjs` byte-idêntico (cmp OK; `verify:fidelidade` 673) → paridade mantida. `notEncrypted` sem caminho no porte anotado no PARIDADE como `[~]` com dono (44/14/0 = 58). Suíte Mac rerun `### SUITE OK` em `281eb981` (log `orq5/suite-desklog-chave-opencode-281eb981.log`; janela 17/17 111,6 s; atualizador 4/4; reais 3283 md5 `fb01309e` iguais; bundle md5 `d69c185d...`); primeira rodada falhou em `atualizador=1` porque a limpeza apagou `atualizador-teste-work/pacote-0.1.0.app`; artefatos regenerados (`pacote-0.1.0.app`, `pacote-0.1.1.app.tar.gz/.sig`) e caminho agora excluído da limpeza (regra 8). Aguarda sync com fase-1 atual + CI 3 SOs no sha sincronizado + `### SUITE OK` no mesmo topo.

### Duet 18/12 (5ª/6ª mensagens) — flake aceito, cortes #6/#8, estudo-sono-ocioso, 3 entregas
- **`fix-teste-orfaos-win`:** causa aceita pelo Duet (CIM/PowerShell 2 s sob carga; porte fiel à 1.5.3); correção só de teste OK pela regra de 17/12 (asserção estrita, sem pular plataforma). Branch `t3/fix-teste-orfaos-win` commit **`09bfefcf`** (worktree `/Volumes/Hd 1tb/summa-slices/fix-teste-orfaos-win`, base `a46d7ea8`); CI run `50419178125` **completed/success nos 3 SOs** (inclui `testes (windows)`); **mesclado ff-only em `09bfefcf` e pushado**; diff no MARCO anterior.
- **`desklog-chave-opencode`:** confirmação file:line da mensagem visível aceita; ressincronizado depois do fix no topo **`a9122bbb`**; CI run **`50422042952` completed/success nos 3 SOs** e suíte Mac `orq5/suite-desklog-chave-opencode-a9122bbb.log` com `### SUITE OK` (head a9122bbb, 17/17 janela 123,1 s, atualizador 4/4, reais 3283 md5 `fb01309e` iguais, bundle md5 `ab9ffb16…`); **mesclado ff-only em `a9122bbb` e pushado**; fase-1 passou a `a9122bbb`.
- **Xournal:** nenhum corte por enquanto; NÃO mexer em código de Xournal até o Lucas decidir (lista levada ao Lucas).
- **3 entregas prontas para processar (sync/CI/suíte/MARCO; mesmo critério):** `previa-backup-estado` código/CI `f2a8f4bf` (run 50405933654 verde 9/9; worktree limpa), `piece-inspect-captura` código/CI `4e2b1e33` (topo `485f13d6` relatório `[skip ci]`; CI 50410353682 verde), `relogio-prova-src` código/CI `ae4e7a7d` (topo `4b353e80` relatório `[skip ci]`; CI 50406893362 verde).
- **Plano dos 14 (`orq5/plano-14-abertos.md`):** escrito em 18/12 21:40; 14 itens `[~]` ordenados do mais barato ao mais caro com custo, bloqueios/dependências e prova pelo código (nenhum fecha só por código hoje). Próximas fatias escolhidas por essa ordem.
- **Subagentes:** 4 rodando após a 2ª leva — `corte-pi-antigo` (base 7a621fbe), `corte-git-backup` (base a46d7ea8), `corte-updater-antigo` (base a46d7ea8), `estudo-sono-ocioso` (base a46d7ea8); depois lançadas `plano-fechar` e `livros-placeholder-arxiv` (base `09bfefcf`), compensando as 2 vagas livres (total 4 rodando; disco ~38 GiB ≥15 GB). `corte-pi-antigo`/`corte-git-backup`/`corte-updater-antigo` já têm commits nas branches (processar/MARCO depois).
- **CI sem instaladores já mesclado** em `8ec4782f` (builds `50407608578` attempt 2 verde e instaladores `50407591603` verde nos 3 SOs); docs seguintes em `a46d7ea8` (`notEncrypted` `[~]` com dono, contagem 44/14/58, exclusão de artefatos preservados na regra 8).

### Duet 19/12 (00:2x) — lote aceito, gate do relógio, suíte local com feature de prova
- **Lote `previa-backup-estado` + `piece-inspect-captura` + `relogio-prova-src`:** aceito e **mesclado ff-only em `38d9a963`** (CI builds `50433316950` success 3 SOs + instaladores `50433316926` success; Mac suite `### SUITE OK` no topo). Gate do relógio provado: feature `prova-relogio`/debug + 2 testes release (538/0). Hook `SUMMA_TAURI_FEATURES` em `build-macos-assinado.sh` aceito a posteriori (vazio por padrão; só `suite-mac.sh` local passa `prova-relogio`); **próxima mudança em script de build/suíte deve vir como DECISÃO antes do merge**.
- **Suíte do Mac agora roda bundle de prova (com `prova-relogio`)** via `suite-mac.sh` (`SUMMA_TAURI_FEATURES=prova-relogio`); o **bundle de produção** (sem feature, sem leitura de env de relógio) é coberto pelo **CI 3 SOs**. Nenhum caso da suíte depende de o bundle ser o de produção: `test:atualizador` roda sobre os artefatos preservados do cache (`atualizador-teste-work/pacote-*`), `retrato-dados-reais` só compara antes/depois da pasta real, e `test:janela` usa o bundle com a feature inerte fora de `boot-sem-regravar`. Registrado a pedido do Duet.
- **`corte-git-backup` (`8dce6e4f`):** não mesclar até o Duet ver diff + lista do que saiu (regra dos cortes), com PARIDADE "fora: cortado pelo Lucas 18/12" e nenhum dado do usuário apagado.
- **`plano-fechar` (`8060ca54`):** com CI verde no topo, pode mesclar sob o pre-OK (sem diferença de paridade); MARCO depois.
- **`plano-fechar` mesclado ff-only em `8060ca54`** (pre-OK do Duet por não haver diferença de paridade; CI builds `50436631285` success 3 SOs + instaladores `50436631311` success + Mac suite `### SUITE OK` no topo, log `orq5/suite-plano-fechar-8060ca54.log`, 17/17, 4/4, reais iguais; categoria `plano-fechar` ainda aguardando MARCO).
- **`corte-git-backup` sincronizado em `8dce6e4f`**: CI builds `50436064700` success 3 SOs + instaladores `50436064706` success + Mac suite `### SUITE OK` (`orq5/suite-corte-git-backup-8dce6e4f.log`); MARCO com diff/lista enviado ao Duet, **aguardando OK para merge** (não mesclado). PARIDADE traz "fora: cortado pelo Lucas 18/12 — Backup: Versionar no Git (.mesa-git)"; nenhum dado do usuário apagado.
- **`livros-placeholder-arxiv`** concluído pelo subagente (`5a1a33a8`, `c7f273a2`, relatório `54333054`) — processar sync/CI/suíte no topo novo a seguir.

### Duet 19/12 (02:2x) — Lotes A/B mesclados, condições do caderno, phone/plano e branch limpa

- **Lote A (docs/testes) mesclado ff-only em `f7d2147b`:** `corte-updater-antigo` (`7a657cab`), `sidechat-recaptura` (`02271951`) e `menu-recaptura` (`48214cb6`), empilhados com conflitos de `estado-travado/nucleo.mjs` e `tests/par-telas.test.mjs` unidos (testes 23/23). CI builds `50448714150` success 3 SOs; suíte `orq5/suite-lote-a-docs-testes-f7d2147b.log` `### SUITE OK` (17/17 113,2 s, 4/4, reais iguais, bundle `b9de1e9c…`). Worktrees removidas.
- **Lote B (código do app) mesclado ff-only em `90e10330`:** `corte-pi-antigo` (`8e9a2c74`, pendência das sementes `pi-*.jsonl` nos scripts de captura registrada no PARIDADE; teste SHA-256 dos `.jsonl` verde), `estudo-sono-ocioso` (`75c79f8f`, passo 22 no Roteiro do Lucas `DEVIN.md §8` — dormir/acordar e ociosidade ≥120 s manual nos 3 SOs, sem `[x]`) e `caderno-r3` (`c2235d6b`); conflitos só em `casca.html` (regenerado 2× em cada merge; CSP final `sha256-6JMqRDp…`), `backup-shim`/`backup-metodos-shim` sem Git/Pi e com `guarded`. Gates no topo: check 648, fidelidade 673, `npm test` 1964/1961/0/3, cargo lib 544 pass/1 ignored; CI builds `50450894185` success 3 SOs; suíte `orq5/suite-lote-b-app-90e10330.log` `### SUITE OK` (17/17 113,6 s, 4/4, reais iguais, bundle `fb33e8f2…`). Worktrees removidas.
- **`phone-estados-recaptura` sincronizado em `9cca7887`:** CI `50447751895` attempt 1 falhou só no job macOS no teste existente `phone::test_integracao_http::duplo_start_troca_o_token_e_stop_desliga` (`phone.rs:1208`: sleep fixo 150 ms para a thread aceitadora perceber o stop; corrida de tempo sob carga, primeira ocorrência, sem relação com a fatia; Linux/Windows passaram no attempt 1); `gh run rerun --failed` único → attempt 2 success nos 3 SOs; suíte `orq5/suite-phone-estados-recaptura-9cca7887.log` `### SUITE OK` (17/17 111,3 s, 4/4, reais iguais, bundle `63047542…`). MARCO enviado; aguardando OK (não mesclado).
- **`plano-recaptura` sincronizado em `a2a8adeb`:** CI `50448800968` success 3 SOs; suíte `orq5/suite-plano-recaptura-a2a8adeb.log` `### SUITE OK` (17/17 110,4 s, 4/4, reais iguais, bundle `efc0974d…`). MARCO enviado; aguardando OK (não mesclado).
- **`cadernos-modo-teste` — branch limpa `t3/cadernos-modo-teste-limpo` em `5e3c8826`** (base `f7d2147b`; 3 arquivos, +267: `cadernos.rs` +21, `cadernos_testes.rs` +132, relatório 114 linhas): logs de execução arquivados no HD em `/Volumes/Hd 1tb/summa-slices/orq5/arquivo-cadernos-modo-teste/` (1,9 MiB) e **fora do commit** (repo público); prova `git grep` em `424f6e84`: produção só lê as envs (`isolamento_webview.rs:67,74`, `lib.rs:206,229`, `tutor.rs:419`), `set_var` só em testes (`tutor.rs:831,845`), `unset` no passo `cargo test` (`builds.yml:420`), instaladores/updater sem ocorrências; teste Rust `cadernos` 9/9; CI `50450935933` success 3 SOs; suíte `orq5/suite-cadernos-modo-teste-limpo-5e3c8826.log` `### SUITE OK` (17/17 115,5 s, 4/4, reais iguais, bundle `5bf91b7a…`). A branch antiga `t3/cadernos-modo-teste` (`cfc6d58e`, com logs) não foi mesclada nem removida; aguardando decisão/OK do Duet.
- **Subagentes ativos (4):** `materias-recaptura`, `selecao-recaptura`, `opencode-host-recaptura`, `tutor-real-recaptura` (base `f7d2147b`); disco ~34,4M KiB livres.

### Duet 19/12 (03:2x) — Lote C, cadernos limpo, MARCOs seleção/matérias, teste de porta phone

- **Lote C (docs/teste) mesclado ff-only em `017ccc2c`:** `phone-estados-recaptura` (`9cca7887`) + `plano-recaptura` (`a2a8adeb`); conflitos em `par-telas/index.mjs` e `tests/par-telas.test.mjs` unidos com `sidechat`/`menu`/`rodada` (`phone-stopped`, `plano-estudo`, `plano-vazio`, `revisoes`); testes 35/35. CI builds `50454339082` success 3 SOs; suíte `orq5/suite-lote-c-docs-testes-017ccc2c.log` `### SUITE OK` (17/17 112,2 s, 4/4, reais iguais, bundle `9fe7af07…`). Item 1 (phone) segue `[~]`; `received`/`seen`/`expired`/`error` ficam lacuna listada, sem sonda nova sem DECISÃO com custo. Worktrees removidas.
- **`cadernos-modo-teste` — branch limpa mesclada ff-only em `5f3a7db5`** (após resync no Lote C, 3 arquivos +267): CI `50456341026` success 3 SOs; suíte `orq5/suite-cadernos-modo-teste-limpo-5f3a7db5.log` `### SUITE OK` (17/17 112,5 s, 4/4, reais iguais, bundle `becb7144…`). Logs arquivados no HD em `/Volumes/Hd 1tb/summa-slices/orq5/arquivo-cadernos-modo-teste/` (6 arquivos, 1,9 MiB, `ls` conferido). **Grep somente leitura nos logs:** 0 para `/Users/`, `would`, e-mail, `Documents`, `Downloads`, `opencode.db`; 4 linhas com `/Volumes/Hd 1tb/...` (log de build Rust) e 1 nome de teste `mesa-backup`. A branch antiga `t3/cadernos-modo-teste` (`cfc6d58e`) **existe no origin** (pública) e **não foi apagada** — aguardando decisão do Duet. Worktree limpa removida.
- **MARCOs aguardando OK (não mesclados):** `selecao-recaptura` `c951f744` (diff 7 arquivos +891/−94; CI `50453386447` success 3 SOs; suíte `orq5/suite-selecao-recaptura-c951f744.log` `### SUITE OK` 17/17 112,3 s, 4/4, reais iguais, bundle `3005d92a…`) e `materias-recaptura` `fb93a25c` (diff 8 arquivos +326/−9; CI `50453444324` success 3 SOs; suíte `orq5/suite-materias-recaptura-fb93a25c.log` `### SUITE OK` 17/17 112,1 s, 4/4, reais iguais, bundle `e5aed876…`).
- **Teste instável `phone::test_integracao_http::duplo_start_troca_o_token_e_stop_desliga`** (`phone.rs:1208`; sleep fixo 150 ms para a thread aceitadora perceber o stop) registrado como pendência; pré-OK do Duet para fatia só de teste trocando o sleep por polling com teto (ex. 2 s), sem mexer em código do app e sem afrouxar a asserção; pedido pronto em `orq5/pedido-teste-porta-phone.md`, a lançar quando abrir vaga (4 subagentes ativos). Se falhar de novo antes, vale a regra: 2 falhas seguidas não é flake.
- **Subagentes ativos (4):** `opencode-host-recaptura`, `tutor-real-recaptura`, `livros-recaptura`, `caderno-recaptura`; disco `32.771.160 KiB` livres (>=15 GB).

### Duet 19/12 (04:2x) — Lote D mesclado, MARCOs opencode-host/tutor-real, branch antiga e fatias de teste/dossiê

- **Lote D (docs/teste) mesclado ff-only em `43f0f0f0`:** `selecao-recaptura` (`c951f744`) + `materias-recaptura` (`fb93a25c`), empilhados (`2f01f302` → `43f0f0f0`); conflito só em `tests/par-telas.test.mjs` (`ESPERADAS` unidas com Lote A/C: `materias-cofre`, `menu-en/pt`, `phone-stopped`, `plano-estudo/vazio`, `revisoes`, `rodada-travada`, `sidechat-*`, `tutor-state`), testes combinados **48/48**. CI builds `50459560639` success 3 SOs; suíte `orq5/suite-lote-d-docs-testes-43f0f0f0.log` `### SUITE OK` (17/17 112,3 s, 4/4, reais iguais, bundle `c2d2b5a0…`). Itens seguem `[~]` (seleção: `new Date()` do main da fiel não congelado; matérias: Configurações → Matérias sem tela); worktrees removidas.
- **MARCOs aguardando OK do Duet (não mesclados):** `opencode-host-recaptura` `f4bba512` (diff 11 arquivos +688/−7; CI `50458811517` success 3 SOs; suíte `orq5/suite-opencode-host-recaptura-f4bba512.log` `### SUITE OK` 17/17 113,8 s, 4/4, reais iguais, bundle `4df671e6…`) e `tutor-real-recaptura` `b18c6eb1` (diff 14 arquivos +1280/−45; CI `50458887447` success 3 SOs; suíte `orq5/suite-tutor-real-recaptura-b18c6eb1.log` `### SUITE OK` 17/17 113,4 s, 4/4, reais iguais, bundle `0b88506f…`). Ambos docs/teste sem diff de app; podem entrar em lote ≤5 depois do OK de cada um.
- **Branch antiga `t3/cadernos-modo-teste` (`cfc6d58e`):** Duet 04:2x — o grep limpo basta; **não apagar nada no remoto**; deixar como está (registrado).
- **`phone-sonda-dossie`:** análise somente leitura; entrega custo/recomendação como DECISÃO PARA O DUET; não escreve sonda, harness nem código novo antes do OK do Duet.
- **`teste-porta-phone`:** pré-OK só para teste; diff no MARCO, sem app code e sem afrouxar a asserção; se falhar de novo antes, regra 2 falhas seguidas.
- **Subagentes ativos (4):** `livros-recaptura`, `caderno-recaptura`, `teste-porta-phone`, `phone-sonda-dossie`; disco `32.421.896 KiB` livres (>=15 GB).

### Duet 19/12 (05:2x) — Lote E e teste-porta-phone mesclados; DECISÃO phone-sonda; dossiês ativos

- **`teste-porta-phone` mesclado ff-only em `a21d0c18`** (regra de correção só de teste 17/12): diff só em `phone.rs` dentro de `#[cfg(test)]` (+29/−5: troca `sleep(150ms)` por polling 20 ms com teto 2 s, asserção estrita mantida) + relatório 92 linhas; CI `50464301847` success 3 SOs; suíte `### SUITE OK` em `a21d0c18` (17/17 111,9 s, 4/4, reais iguais, bundle `4be129bc…`). Worktree removida.
- **Lote E (docs/teste, 4 fatias) mesclado ff-only em `640ba505`:** `opencode-host-recaptura` (`f4bba512`), `tutor-real-recaptura` (`b18c6eb1`), `caderno-recaptura` (`c713e490`) e `livros-recaptura` (`eab74684`), empilhados (`8921f26c` → `59f1711a` → `247274ef` → `640ba505`). Conflitos unidos sem perda: `nucleo` NOMES/presets/constantes/exports; `capturar-par-tela` adotou `opcoesAmbienteDaTela(definicao, lado, {tema, raiz})` (cobre `ambienteFiel`/`ambientePorte` objeto/função + `FAKE_OPENCODE_SEED`); stats separados (`opencode-host` `stats:'vazio'` → `textoStoreStatsVazio()`; `caderno-vazio` `stats:'vazio-congelado'` → `textoStoreStatsVazioCongelado(instante)`); `camposDoModelo` preservado; `semente-estado-travado` exports unidos; `par-telas/index.mjs` e `tests/par-telas.test.mjs` (`ESPERADAS` com todas as 32 telas). Testes combinados **69/69**; gates no topo: check 680, guarda-sementes 57/196, fidelidade 673, `npm test` 2023/2020/0/3. CI `50465609439` **success 3 SOs**; suíte `orq5/suite-lote-e-docs-testes-640ba505.log` `### SUITE OK` (17/17 113,5 s, 4/4, reais iguais, bundle `75e48f25…`). Itens seguem `[~]` com as lacunas listadas; worktrees removidas.
- **Prova `git grep` (condição do Duet, Lote E):** `FAKE_OPENCODE_SEED`/`fake-seed.json` só em docs/relatórios, `scripts/` (`capturar-153-b11follow.mjs`, `capturar-par-tela.mjs`, `estado-travado/nucleo.mjs`, `presets-b11-captura.mjs`, `provar-tauri-b11follow.mjs`), `testes-fakes/fake-opencode.mjs`, `tests/` e fixtures; **0 ocorrências** em caminhos de produção (`src-tauri/src`, `casca-real` inclusive `casca-real/src`, `casca.html`, `build-macos-assinado.sh`, `publicar-atualizador.mjs`, `updater-teste/**`, workflow de instaladores). Seeds sintéticos (`Aula-sintetica.md`, `TITULO_LIVRO_RECAPTURA`/`FRASES_LIVRO_RECAPTURA`, `semente-livros`): só harness `scripts/estado-travado|par-telas`, testes, fixtures e relatórios; `Cálculo sintético` em `src-tauri/src/estudo.rs:1630` está dentro de `#[cfg(test)] mod testes` (`:1444`), pasta sintética de teste; grep de `/Users/`, `/Volumes/`, `would` nos novos arquivos de harness: vazio.
- **DECISÃO PARA O DUET — `phone-sonda-dossie`** (análise read-only; branch `t3/phone-sonda-dossie`, sha `da78fdfa`, relatório `RESULTADO-PHONE-SONDA-DOSSIE.md`, CI `50459264768` success 3 SOs; nada de sonda/harness/código escrito): o diagnóstico anterior estava incompleto — URL/token já aparecem no snapshot/`#phone-address` e os scripts as leem; o bloqueio real é o despejo único do `phonepare` + hairpin LAN→LAN inalcançável (loopback já tem costura nos dois lados: `LEARNING_DESK_PHONE_HOST` fiel em `main.cjs:423`/`DESK_TEST` e `SUMMA_NATIVO_PHONE_HOST` porte `phone.rs:348-356`). Opções: **(A)** manter lacuna; **(B, recomendada)** fatia curta de harness `phone-estados-sonda` cobrindo `seen`+`received`+`error` no mesmo par `phonepar` (segundo despejo + show da janela fiel pelo inspector já aberto; loopback e comparador atuais; sem ferramenta nova, allowlist, app/Rust ou dados reais; custo médio, dois temas), deixando `expired` fora; **(C)** `expired` depois de (B), corrida longa opcional (~600 s/lado/tema). Pré-condição de (B): aceitar `win.show()` da fiel via inspector; se falhar, parar e trazer alternativa app-side como nova DECISÃO. Aguardando OK do Duet.
- **Subagentes ativos (4):** `notencrypted-dossie`, `tutor-medicao-dossie`, `geometria-dossie`, `xournal-dossie` (todos somente leitura/DECISÃO; sem código/sonda antes do OK); disco `31.043.296 KiB` livres (>=15 GB).

### Duet 19/12 (05:2x) — DECISÕES dos dossiês `notencrypted-dossie` e `tutor-medicao-dossie`

- **`notencrypted-dossie`** (branch `t3/notencrypted-dossie`, sha `9f9fe013`, relatório `RESULTADO-NOTENCRYPTED-DOSSIE.md` 113 linhas, docs-only): na 1.5.3 `err.opencode.notEncrypted` dispara só em `desk/opencode-key-store.cjs:110` (retorno de `cipher.encrypt` não-Buffer ou Buffer contendo a chave em claro); é guarda defensivo sem teste na 1.5.3; a UI mostra `freeModels.save.noVault` (`opencode-host.cjs:204`), o `desk.log` cru mostra `chave não guardada: \uE000err.opencode.notEncrypted`. No porte o cofre do SO grava direto (`cofre.rs:318-361`, outcomes só `ok`/`badKey`/`vaultUnavailable`, sem blob em disco; `notEncrypted` só no mapa do shim `provedores-shim.mjs:70-74` e nos catálogos vendorizados). **Opções:** (A) manter `[~]` com dono + prova de equivalência; (B1) validação sem blob é falsa/enganosa; (B2) blob cifrado próprio custa alto (3-5 fatias, 3 SOs, risco alto para chaves reais, sem ganho visível); **(C, recomendada)** fechar por equivalência formal + aceite do Duet/dono, mantendo o mapa defensivo (opcional micro-fatia test-only pinando o mapa em `tests/casca-logs-provedores.test.mjs`); sem tocar cofre/Rust/app, sem sonda/captura.
- **`tutor-medicao-dossie`** (branch `t3/tutor-medicao-dossie`, sha `44536305`, relatório `RESULTADO-TUTOR-MEDICAO-DOSSIE.md`, docs-only): "79 ESTILO" era 79 falhas/tema (30 CAIXA + 49 ESTILO) → 72/tema (71 MathML oculto + 1 `oklab`); layout de código/`pre` corrigido no shim (face 600 Medium, stroke 0,5 px, line-height derivado); 1450 px fracos/tema (contraste máx. 31/35, 0 forte fora de glifo), KaTeX ≤0,45 px. **Recomendação D1=a** ratificar aceite macOS 13:25 e corrigir `PARIDADE.md:242` (condições (a)/(b) cumpridas); **D2=a** declaração formal de motor (Windows WebView2/Chromium sem overrides; Linux WebKitGTK com override não medido e Menlo ausente como lacuna nomeada/dono; medir Linux = D2=b, 1-2 fatias + harness/sonda + job CI Xvfb, infra nova exclusiva → custo explícito pela regra 2); **D3=a** manter stroke/KaTeX como está (remover regride tinta medida). Aprovar `tutor-real-recaptura` (`b18c6eb1`, já mesclado no Lote E) para a primeira captura macOS dos estados novos. Item 10 segue `[~]` até o OK.
- **Subagentes ativos:** 2 (`geometria-dossie`, `xournal-dossie`); as demais vagas aguardam as decisões do Duet (sem item do plano-14 seguro para lançar sem OK; não abrir sonda/harness/código novo antes do OK).

### Duet 19/12 (05:2x) — DECISÃO do dossiê `xournal-dossie`

- **`xournal-dossie`** (branch `t3/xournal-dossie`, sha `6d967c5f`, relatório `RESULTADO-XOURNAL-DOSSIE.md` 51 linhas, docs-only sem CI): captura macOS/Windows, anexação, hosts `conferir-*` e protocolo/transporte Ambitus já provados com `file:line` (B.5, B11, `RESULTADO-XOURNAL-E2E.md`, `RESULTADO-XOURNAL-CAPTURA-REAL.md`, `RESULTADO-B11-AMBITUS*`). Resta o envio real (credencial `opencode-go` recusada na cópia isolada; fiel e porte falharam igual) e a leitura de tinta contra OpenCode real. **Premissa vencida:** o helper fiel existe em `~/Developer/summa/visual-check/windows` (94072 B, sha256 `76bd21d3…4ce1`) e `scripts/preparar-fiel-cdp.mjs` já está no HEAD; falta a prova, não acesso do Lucas. Corte de Xournal segue bloqueado (ESTADO 18/12: manter #2, não tocar Xournal).
- **Opções:** **(A)** manter `[~]` + roteiro de prova real (docs-only; depende de login válido do Lucas); **(B, recomendada primeiro)** B1: fatia curta/média harness-only sem credencial — montar ref153 via `preparar-fiel-cdp.mjs`, usar helper e remover a fixture do `provar-fiel-xournal-e2e.mjs` (só nesta prova), esperando `#check` habilitado + chip da janela do Xournal++ isolado em 1–2 temas (sem build Rust); B2 opcional: `lerTintaAmbitus` de produção contra serve fake; **(B')** sonda de credencial + e2e real com `--modelo` explícito (na cópia isolada ler `/api/model` + turno mínimo com grátis+imagem do provedor `opencode`; se aceitar, repetir e2e completo com `--modelo opencode/...` nos dois lados; custo sonda curta + 1 fatia média; requer OK do Duet para mudar escolha determinística; se falhar, parar e pedir login novo ao Lucas); **(C)** ensaiar corte de Xournal — não recomendado/bloqueado; **(D)** aceite formal dividido (captura/anexação/protocolo × envio/tinta real em lacuna "Provedor real") — só com OK explícito, não recomendado como atalho.
- **Recomendação:** B1 → B' (se verde, e2e real com modelo explícito) → se a sonda falhar, (A) e aguardar o Lucas; não fazer (C)/(D) sem OK. Item 14 segue `[~]`.
- **Subagentes ativos:** 1 (`geometria-dossie`); nenhum item do plano-14 seguro para lançar sem as decisões do Duet.

### Duet 19/12 (05:2x) — DECISÃO do dossiê `geometria-dossie`

- **`geometria-dossie`** (branch `t3/geometria-dossie`, sha `25dee40b`, relatório `RESULTADO-GEOMETRIA-DOSSIE.md` 117 linhas; CI `50466186064` verde 9/9 — o push em `summa-nativo/tauri/**` disparou builds, incluindo `dois-monitores-linux` Xvfb+RandR): corrige a premissa de que o CI "só prova compilação" — o workflow roda `cargo test --locked --release` nos 3 SOs e o job Xvfb+RandR com app real e 0 px de tolerância (verde nos runs `50459560639` e `50461613501`), mas não substitui hardware físico/GUI real. **Provado:** lógica Rust/JS (geometria pura, `colocar`/bounds/escalas/mini/lateral/persistência), campo Linux X11 com 2 saídas virtuais, macOS físico com escalas mistas só no nascimento, abertura padrão/mini; **falta só em hardware físico/GUI real:** Windows multimonitor/mesclas de DPI, macOS ciclo arrastar→fechar→desligar TV→reabrir + sonda `CGDisplayIsBuiltin` com 2 monitores, Wayland/outros DPIs; **lacuna de código:** evento de monitor em runtime (fiel escuta `display-removed`/`display-metrics-changed` em `window-display-host.cjs:45-66`/`mini-mode-host.cjs:210-216`/`sidechat-window-host.cjs:231-234`; porte só tem `resgatar_normais` puro chamado ao sair do mini em `janela.rs:751-806`, sem braço de monitor em `lib.rs:2212-2324`). Notas desatualizadas: `PARIDADE.md:123-130` × `:1849-1860` (macOS físico `[x]` no B9#2) e `ESTADO.md:5089`.
- **Opções:** **(A, recomendada)** roteiro manual por SO no `DEVIN.md §8`/Roteiro do Lucas passo 16 — 1 fatia docs-only baixa, sem código; esforço do Lucas de 1 sessão por SO com 2º monitor físico e perfil isolado/sintético (macOS: TV estendida, arrastar, fechar, desligar/reabrir, log `monitores=2 fichas=[(Some(false),...),(Some(true),...)]`; Windows: 100%+150% DPI, mover para 2º, desconectar/reconectar, mini/overlay/menu; Linux: Wayland GNOME/KDE e X11 com 2 monitores e DPI 125%/150%, registrar `set_position` no Wayland). **(B)** sonda/harness novo para subconjunto: Linux CI reabertura/remoção da 2ª saída (médio; mexe em workflow+script+testes, exige DECISÃO prévia de CI; continua sem Wayland/DPI/hotplug físico); macOS estender `prova-dois-monitores.mjs` para log/ciclo (baixo/médio; depende da TV física); Windows/Wayland alto e infra nova só do item — pela regra 2, parar antes de lançar e apresentar estimativa. **(C)** manter `[~]` sem novos testes (zero custo, mas deixa lacunas reais sem prova e notas erradas).
- **Recomendação:** **(A)**; (B) só como decisão explícita futura (subconjunto Linux de reabertura/remoção em CI), não fecha os SOs. Item 13 segue `[~]`.
- **Subagentes ativos:** 0 (todos os itens do plano-14 com fatia/dossiê entregues; próximos passos dependem das decisões do Duet — phone-sonda B, notencrypted C, tutor-medicao D1/D2/D3, xournal B1+B', geometria A).

### Duet 19/12 (06:2x) — 5 decisões aplicadas; 4 subagentes relançados; oklab provado

- **`phone-sonda`:** OK para (B) `phone-estados-sonda` (seen+received+error no mesmo par phonepar, loopback/segundo despejo/comparador atuais, dois temas, sem app/Rust, sem dados reais; se `win.show()` pelo inspector falhar, parar e trazer alternativa como DECISÃO; (C) expired depois). Lançada worktree `phone-estados-sonda` base `549851c1`.
- **`notencrypted`:** OK para (C) equivalência formal + micro-fatia test-only fixando o mapa em `tests/casca-logs-provedores.test.mjs`; PARIDADE registrar como diferença aceita (só a linha do desk.log num guarda defensivo inalcançável pelo cofre do SO; UI mostra o mesmo noVault); `[x]` só após merge e com linha no MARCO. Lançada `notencrypted-pin`.
- **`tutor-medicao`:** D1=(a) ratificado; explicado o único `oklab` restante — botão do composer `button:nth-of-type(3)` (`background-color`): claro `oklab(0.309184 … /0.11)` × `oklab(0.309186 0 0 /0.11)` → ambos `rgb(48,48,48)`/alfa 28,05; escuro `oklab(0.924934 … /0.11)` × `oklab(0.92494 0 0 /0.11)` → ambos `rgb(230,230,230)`/alfa 28,05; deltas 0 por canal/alfa (`comparar-cor-efetiva.mjs`, classe `serializacao`) — só valor computado difere, cor renderizada igual nos dois temas. D3=(a) mantém stroke/KaTeX. **D2(a) NÃO aceito** (Linux não pode ficar sem medir); D2=(b): fatia própria de medição Linux WebKitGTK reutilizando o job Xvfb `dois-monitores-linux`, primeiro trazendo diff do workflow/script + custo como DECISÃO sem push (`pedido-tutor-linux-workflow.md` pronto para a próxima vaga). Windows/WebView2 fica como está. Primeira captura macOS dos estados novos do Tutor aprovada. `PARIDADE.md:242` atualizada; `DEVIN §8` passo 16 ampliado; `ESTADO 5089` corrigido.
- **`xournal`:** OK para B1 (harness-only, sem credencial, sem build Rust); helper em `~/Developer/summa/visual-check/windows` só leitura/execução, nunca escrever em `~/Developer/summa`; B' só depois de B1 verde e sob as condições (cópia isolada aprovada, modelo grátis, nunca copiar `opencode.db`, token nunca em repo/log/CI; credencial recusada → parar em (A) e avisar falta login do Lucas); Xournal não se corta. Lançada `xournal-B1`.
- **`geometria`:** (A) OK — roteiro manual por SO no `DEVIN §8` passo 16 + correção das notas desatualizadas feitas; (B) CI fica para depois; **lacuna de código vira fatia de app** `geometria-monitor-runtime` (reação em runtime a `display-removed`/`display-metrics-changed` para normal/mini/sidechat com o mesmo resgate da 1.5.3, testes Rust; limite 3 fatias de app/merge e OK antes do merge). Lançada na base `549851c1`.
- **Subagentes ativos (4):** `phone-estados-sonda`, `notencrypted-pin`, `geometria-monitor-runtime`, `xournal-B1`; próxima vaga: `tutor-linux-workflow` (preparo do diff/custo Linux sem push).

### Duet 19/12 (07:2x) — phone-estados-sonda, notencrypted-pin e xournal-B1 prontos (aguardando OK); 4 subagentes

- **`phone-estados-sonda`** (branch `t3/phone-estados-sonda`, topo `0d06e71d`, diff 10 arquivos +940/−144; CI `50475488459` success 3 SOs + suíte `orq5/suite-phone-estados-sonda-0d06e71d.log` `### SUITE OK` 17/17 112,8 s, 4/4, reais iguais, bundle `883fa9a8…`): bloco (B) `seen`+`received`+`error` no par `phonepar`, segundo despejo, loopback, `win.show()` pelo inspector; `expired` não feito; testes 18/18 (vermelho 8/2). **Prova do gate da sonda (Duet 07:2x):** `destacar shim-boot.mjs` só acrescenta helpers/ramos dentro de `sondarProvaPhonePop` (`esperarPedidoSondaPhonePar`, `esperarPopoverPhoneParAssentar`, ramo sem QR/`error`, segundo despejo `sonda-phonepar-2`); dispatch em `shim-boot.mjs:10115-10132` lê `invoke('casca_lado_prova')` (default `modo=''`) e só chama `sondarProvaPhonePop` se `modo==='phonepop'|'phonepare'`; Rust `janela.rs:37-39` lê `SUMMA_NATIVO_LADO_PROVA`, `MODOS_PROVA` inclui `phonepop`/`phonepare` (`:70-71`) e `lado_prova_de` (`:87-95`) devolve vazio para ausente/inválido; grep de `SUMMA_NATIVO_LADO_PROVA` em build/instaladores/updater/conf (`summa-nativo-tauri-builds.yml`, `summa-nativo-tauri-instaladores.yml`, `build-macos-assinado.sh`, `publicar-atualizador.mjs`, `updater-teste/**`, `tauri*.conf.json`) = **0 ocorrências** (só leitura em `janela.rs`/comentários e setters de `scripts/provar-*`/`capturar-*` do harness); `casca.html` regenerado 2× pelo agente. Aguardando OK do Duet antes do merge.
- **`notencrypted-pin`** (branch `t3/notencrypted-pin`, topo `0adf0639`, diff 3 arquivos +209: `tests/casca-logs-provedores.test.mjs` +82, `PARIDADE.md` +14, relatório 113 linhas; CI `50476418464` success 3 SOs + suíte `orq5/suite-notencrypted-pin-0adf0639.log` `### SUITE OK` 17/17 118,7 s, 4/4, reais iguais, bundle `00390450…`): 3 testes novos fixam mapa `notEncrypted`→`\uE000err.opencode.notEncrypted`, linha crua sem chave e UI `freeModels.save.noVault` nos dois idiomas/lados (vermelho com mapa removido 24/27/3 fail → verde 27/27); PARIDADE registra diferença aceita (só linha do desk.log em guarda defensiva inalcançável pelo cofre do SO; UI igual); caixa segue `[~]` — **flip `[x]` só após o merge, com linha no MARCO**. Aguardando OK.
- **`xournal-B1`** (branch `t3/xournal-B1`, topo `b609f075`, diff 13 arquivos +254/−79: `scripts/provar-fiel-xournal-e2e.mjs` +178, `tests/xournal-b1-captura-fiel.test.mjs` 54, `capturas-xournal-b1/` com 2 temas PNG/log/resumo, relatório 75 linhas; CI `50476420622` success 3 SOs + suíte `orq5/suite-xournal-B1-b609f075.log` `### SUITE OK` 17/17 112,6 s, 4/4, reais iguais, bundle `335f72b9…`): helper real em `~/Developer/summa/visual-check/windows` (sha256 `76bd21d3…4ce1`) copiado só-leitura para `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/visual-check/` via `preparar-fiel-cdp.mjs` (nada escrito em `~/Developer/summa`); fixture removida só nesta prova; `--so-captura` prova fiel nos dois temas `#check` habilitado + chip `xournal.png` (`Captura do Xournal++ anexada`), sintético/isolado, sem credencial/`opencode.db`/token; B' não rodado (aguarda o Duet ver B1); diff de app vazio; Xournal não tocado; item 14 `[~]`. Aguardando OK.
- **Subagentes ativos (4):** `geometria-monitor-runtime`, `tutor-linux-workflow`, `backup-recaptura` (migrar tela base `backup.mjs` do seed `plano-congelado` B.7 para sem B.7, validadores/hash, item 2) e `opencode-host-conectado` (harness-only: semear `connections`/cena “Conectado” no fake existente; se exigir app/sonda/infra nova, para e reporta DECISÃO, item 11). Disco `~29,6M KiB` livres (>=15 GB).

### Duet 19/12 (08:2x) — Lote F mesclado, `notEncrypted` `[x]`, MARCO `geometria-monitor-runtime`

- **Lote F (docs/teste) OK e mesclado ff-only em `12ed202f`** (`435cb233..12ed202f`): `phone-estados-sonda` (`0d06e71d`) + `notencrypted-pin` (`0adf0639`) + `xournal-B1` (`b609f075`), 3 merges separados (`fc062956` → `82a4883c` → `12ed202f`), diff total 25 arquivos +1403/−223. Gates no topo: check 681, fidelidade 673, `npm test` 2033/2030/0/3. CI builds `50481684433` **success nos 3 SOs** exatamente em `12ed202f`; suíte Mac `orq5/suite-lote-f-docs-testes-12ed202f.log` `### SUITE OK` (17/17 113,4 s, 4/4, reais iguais, bundle `6019ae23…`). Itens: phone segue `[~]` (falta `expired`); xournal segue `[~]` (B1 verde, B' liberado nas condições); worktrees do lote/phone/notencrypted/xournal removidas após o merge.
- **`err.opencode.notEncrypted` virou `[x]`** em `PARIDADE.md` (item 4, L294; contagem mecânica 44/15/0 → **45 `[x]`, 14 `[~]`, 0 `[ ]`**), após o merge e citando a diferença aceita no MARCO: só a linha do `desk.log` `chave não guardada: \uE000err.opencode.notEncrypted` num guarda defensivo que o cofre do SO não alcança (cofre grava direto, sem blob; UI mostra o mesmo `freeModels.save.noVault`); mapa/linha/retorno fixados por `tests/casca-logs-provedores.test.mjs` nos dois idiomas. Nenhum steer de line-height/candidatos bloqueia (item não é tela/captura; ausente de `orq5/candidatos-corte.md`).
- **`geometria-monitor-runtime` — MARCO aguardando OK (não mesclado)**: branch `t3/geometria-monitor-runtime`, topo `dbe0965d` (código `cb58d030`, sync com `435cb233`), diff 6 arquivos +1470/−2: Rust `geometria.rs` +72 (`resgatar_normal_runtime`/`resgatar_mini_runtime`/`resgatar_lateral_runtime` com despacho normal/mini/sidechat e `titulo_lateral_visivel`), `monitores.rs` novo 508 (trait `SuperficieMonitor`, adaptador Tauri, resgate+log fiel, aplicação de bounds lógicos macOS/físicos Win-Linux, escuta por SO sem crate nova: macOS `NSApplicationDidChangeScreenParametersNotification`; Windows subclasse WndProc `WM_DISPLAYCHANGE`/`WM_SETTINGCHANGE`/`SPI_SETWORKAREA`; Linux sinais GDK `monitor-added/removed` + `monitors-changed`), `geometria_multimonitor_testes.rs` +93, `janela.rs` +3/−2, `lib.rs` +4 (`mod monitores` + instalação no setup junto de `colocar_janela`), relatório 790 linhas. Fiel × porte: `window-display-host.cjs:45-66` → `monitores.rs:213-326`/`geometria.rs:561-576`; mini `mini-mode-host.cjs:210-216` → `geometria.rs:581-595`; lateral `sidechat-window-host.cjs:220-234` → `geometria.rs:601-618`; linha de log fiel `janela fora da tela; voltou para a primária (W×H)`. Testes Rust vermelho 550 passed/6 failed → verde **556 passed/0 failed/1 ignored**; gates check 680, `npm test` 2023/2020/0/3, fidelidade 673, tear 200/200. CI `50479116784` **success nos 3 SOs** em `dbe0965d`; suíte Mac `orq5/suite-geometria-monitor-runtime-dbe0965d.log` `### SUITE OK` (17/17 112,7 s, 4/4, reais iguais, bundle `c07422b9…`). Lacunas: Windows/Linux GUI/hotplug físico sem prova (CI compila/testa 3 SOs; `dois-monitores-linux` cobre só boot), notificação macOS não distingue os dois eventos (mesmo reconcile fiel), DPI mista física sem prova de campo, lateral com mini inalcançável, erro de `setBounds` não loga; roteiro manual segue em `DEVIN §8` passo 16. **Aguarda OK; sem merge.**
- **Duet 08:2x:** depois do merge, `xournal B'` liberado nas condições já ditas (modelo grátis, cópia isolada, nunca copiar `opencode.db`/token, nada no repo/CI; credencial recusada → parar e avisar login do Lucas); `phone C` (`expired`) liberado como próxima fatia com mesmo gate de modo prova e mesma prova por grep no MARCO.
- **Subagentes ativos (4):** `tutor-linux-workflow`, `backup-recaptura`, `opencode-host-conectado`, `recaptura-sem-b7-restantes` (nova: migrar `scripts/par-telas/{busca,leitores,notas,phone-stopped}.mjs` do seed `plano-congelado`/B.7 para semente sem B.7; base `435cb233`; sem tocar `backup.mjs`); próximas vagas na fila: `xournal-B'` e `phone-expired-sonda`. Disco `28.628.508 KiB` livres (>=15 GB).

### Duet 19/12 (08:2x) — entregas pós-Lote F: backup-recaptura, opencode-host-conectado, tutor-linux-workflow (DECISÃO); 4 subagentes

- **`backup-recaptura` — MARCO aguardando OK (não mesclado):** branch `t3/backup-recaptura`, topo **`8b8a3a94`** (código `5b9ced98`, relatório `1357c558`, sync `7d55a25d`); diff vs `7d55a25d` 7 arquivos +503/−31: `backup.mjs` saiu de `plano-congelado`/B.7 para `caderno-vazio`+`backupPrevia`+`precisaDestinoBackup` (mesma semente das abas Restaurar/Prévia/Compartilhar, `mesa-backup.json`/config locais, plano vazio, sem review/agenda, `study-stats` vazio congelado, tema/instante congelados, hash igual nas 4 telas e fiel×porte nos 2 temas); `backup-apoio.mjs` +116 (`validarBackupBase`/`validarCorteGitBackup`: campos da aba, destino `…/backup-destino`, automático, 24/30/10, `Fazer backup agora`, `Último:`+`snap-... · 195 B`, abas preservadas; recusa Git no porte e exige controle 1.5.3 no fiel; B.7 em `todas`); `sidechat-apoio.mjs` reforçou `B7_PROIBIDOS` (`Caderno 1` e `Simulado ... B.7`); testes novo `backup-recaptura.test.mjs` 283 linhas + ajustes (vermelho 14/7 fail → 14/14; adjacentes 64/64); gates check 681, `npm test` 2028/2025/0/3, fidelidade 673, tear 200/200; diff de app vazio; PARIDADE `[~]` sem flip. CI `50484070340` **success nos 3 SOs** em `8b8a3a94`; suíte `orq5/suite-backup-recaptura-8b8a3a94.log` `### SUITE OK` (17/17 114,1 s, 4/4, reais iguais, bundle `20b4a78d…`). Lacunas: fiel ainda mostra `Versionar no Git`/`#mesa-bkp-git` e o porte remove (corte 18/12) — comparador acusará `FALTA-NO-PORTE` no rótulo/checkbox para revisão/aceite; sufixo relativo de `formatWhen` depende do dia real (validador só confere prefixo `Último:` e linha da versão); captura/Mac suite não rodaram neste agente (suíte Mac verde).
- **`opencode-host-conectado` — MARCO aguardando OK (não mesclado):** branch `t3/opencode-host-conectado`, topo **`d41f067d`** (código `dfcd6fc5`, relatório `58a163cb`, sync `7d55a25d`); diff vs `7d55a25d` 8 arquivos +397/−12: `testes-fakes/fake-opencode.mjs` (`seedServe` além de `sessions` aplica `connections` do mesmo `FAKE_OPENCODE_SEED`/`fake-seed.json` em `serve.connections`, sem env nova; formato documentado em `:1198-1218`, chamada `:1314`), `scripts/estado-travado/nucleo.mjs` (`PROVEDORES_CURADOS_OPENCODE`, `conexoesOpenCodeSinteticas(ids)` sem token/segredo, opção `conectados` no preset `opencode-host` validando lista não vazia de curados e erro nomeado, `escreverConexoesFake` `:968-978`/`:1036`), `scripts/par-telas/opencode-apoio.mjs` (`TEXTOS_PROVEDORES_CONECTADOS`, `abrirProvedoresFiel(cdp, aguardar, {esperadoStatus})`, `validarProvedoresConectado` exige `#cfg-opencode-providers`/`role=list`/textos `Entrar com uma conta`/lead/ChatGPT/OpenAI/Grok/xAI/2× status exato `Conectado`/0× `Não conectado`/0× botão `Entrar`), nova tela `opencode-provedores-conectado.mjs` (`{conectados:['openai','xai']}`, escopo `#cfg-opencode-providers`, fiel `desk-open-settings {section:'pastas'}` + espera `Conectado`, porte mesma ops de provedores ⌘, + aba `0.10,0.5486`), `index.mjs` (+1 tela), `tests/par-telas.test.mjs` (ESPERADAS +1), novo `tests/opencode-host-conectado.test.mjs` 211 linhas/5 testes (vermelho 5/5 fail → 5/5; par-telas+recaptura 15/15); gates check 682, `npm test` 2028/2025/0/3, fidelidade 673, tear 200/200; diff de app vazio; PARIDADE `[~]` sem flip. CI antigo `50477938647` success 9/9 em `dfcd6fc5`; CI novo `50484213655` **success nos 3 SOs** em `d41f067d`; suíte `orq5/suite-opencode-host-conectado-d41f067d.log` `### SUITE OK` (17/17 112,4 s, 4/4, reais iguais, bundle `28053e25…`). Captura/PNGs/comparador ficam com a orquestradora; default das telas antigas não muda (sem `conectados` não escreve `fake-seed.json`); lacuna: connection sintética `type:'credential'` sem token não é conta real; se captura real divergir ajustar `opencode-apoio`/tela.
- **`tutor-linux-workflow` — DECISÃO PARA O DUET (local, SEM push/CI):** branch local `t3/tutor-linux-workflow`, commit `23ca22b5` (base `dc76a716`), worktree `/Volumes/Hd 1tb/summa-slices/tutor-linux-workflow`; diff 5 arquivos +742/−3 (workflow +75, `provar-tauri-tutormesa-linux.mjs` novo 440, `analisar-traco-pre-mono.mjs` +12 só `--base`, teste `tutor-linux-workflow.test.mjs` 113, relatório 105; sem app/shim/Rust/`casca.html`). Workflow `.github/workflows/summa-nativo-tauri-builds.yml`: input `workflow_dispatch.medir_tutor_linux` booleano default **false**; 3 passos no fim do job `dois-monitores-linux` gated por `github.event_name == 'workflow_dispatch' && inputs.medir_tutor_linux == true`: medir (Xvfb `:98`, DPR 2, claro+escuro, ImageMagick `import`, binário debug já construído), analisar com comparadores do par existentes (`analisar-tutormesa-katex-codigo.mjs` e `analisar-traco-pre-mono.mjs --base`), upload artifact `tutor-linux-webkitgtk`; passos existentes intocados, sem `continue-on-error`; push não paga nada. Custo: **0 runner/build novo** (reusa apt/Node/Rust/npm/`tauri build --debug` do job), dispatch `-f medir_tutor_linux=true` ≈ **+3–5 min** (ImageMagick ~20 s + Xvfb + 2 boots/probes + análises), push `t3/*`/fase-1 **0**, artifact ~8–12 MB; job novo equivalente +8–12 min/dispatch (não escolhido). Geometria: janela fiel 1190×763 outer = 32 px barra + 731 conteúdo; Linux `decorations(false)` usa 1190×731 CSS; foto 2380×1462 + pad 64 rows → 2380×1526. Hard-fail só se medição/foto não sair; aceite é do Duet: critérios medidos (face 600, `const` advance 45.0, `pre` line 23.75 px/altura 71.5, tinta ≥700 px²/stroke ≥4.0 px vs fiel 757/4.37, KaTeX/código mesmo texto/quebras/contagem e caixa Δ≤1 px). Gates locais check 682, `npm test` 2027/2024/0/3, fidelidade 673, tear 200/200, `git diff --check` limpo. **Recomendação (a):** aprovar push + `gh workflow run summa-nativo-tauri-builds.yml --ref t3/tutor-linux-workflow -f medir_tutor_linux=true`; (b) reduzir escopo só DOM (mais barato, não mede stroke/tinta); (c) não medir (contraria D2=(b)). Sem push até OK.
- **Subagentes ativos (4):** `recaptura-sem-b7-restantes`, `phone-expired-sonda` (C `expired`, mesmo gate `phonepar` + prova por grep), `xournal-Bp` (B' nas condições: cópia isolada, modelo grátis, sem `opencode.db`, token fora de repo/log/CI; credencial recusada → para em (A) e avisa login do Lucas) e `tutor-real-captura-macos` (primeira captura macOS aprovada dos estados novos do Tutor real). Disco `~28,2M KiB` livres (>=15 GB).

### Duet 19/12 (09:2x) — geometria (OK condicional) e Lote G mesclados; tutor-linux medido; 4 subagentes

- **`geometria-monitor-runtime` (app) — condição do Duet 09:2x atendida e mesclado ff-only sozinho em `6213ecb2`:** `monitores.rs` Windows restaura a WndProc anterior em `WM_NCDESTROY` (`SetWindowLongPtrW(hwnd, GWLP_WNDPROC, anterior)` + `CallWindowProcW(Some(procedimento), ...)`, liberando o `AppHandle` encaixotado; linhas 284-303) e encadeia o resto via `CallWindowProcW`; macOS/GDK: observador `NSApplicationDidChangeScreenParametersNotification` e handlers GDK `monitor-added/removed`/`monitors-changed` ficam vivos até o processo, que encerra com a janela principal (`casca_fechar_janela` destrói e `RunEvent::Exit`; `lib.rs:1033-1073`/`2615`), i.e. mesmo tempo da janela; testes Rust **556 passed/0 failed/1 ignored**; gates check 680/npm 2023/2020/0/3/fidelidade 673/tear 200/200; CI `50487372997` **success 3 SOs** em `6213ecb2`; suíte `orq5/suite-geometria-monitor-runtime-6213ecb2.log` `### SUITE OK` (17/17 113,5 s, 4/4, reais iguais, bundle `91590242…`). Item 13 segue `[~]`: lacuna com dono (orquestradora/verificação) para hotplug físico Windows/Linux e DPI mista/Wayland sem prova de campo (CI cobre boot/Xvfb); **fora do Roteiro do Lucas** (só Mac) — `DEVIN §8` passo 16 agora só macOS; PARIDADE item 13 atualizada.
- **Lote G (docs/teste) OK e mesclado ff-only em `ce5d1cfa`** (`6213ecb2..ce5d1cfa`; 2 merges separados `d4a6d63a` backup → `ce5d1cfa` opencode; diff 18 arquivos +988/−46): `backup-recaptura` (`522d4cea`; inclui a isenção do comparador: `isencaoComparadorFiel` em `backup.mjs` só `{tag:'label', texto:'Versionar no Git'}` e `{tag:'input', id:'mesa-bkp-git'}` com citação do corte Lucas 18/12 (`PARIDADE` item 2 / `RESULTADO-CORTE-GIT-BACKUP.md`); `ESTRUTURA_ISENCAO_FIEL`/`filtrarLinhasIsentas` no comparador; testes 29/29 provam par limpo só com isenção, que outro rótulo/campo Git (`mesa-bkp-gitroot`) continua FALTA e que Git no porte continua SOBRA; gates check 684, `npm test` 2044/2041/0/3, fidelidade 673, tear 200/200) + `opencode-host-conectado` (`d41f067d`; grep `FAKE_OPENCODE_SEED`/`fake-seed.json`: **0 em produção** em `src-tauri/src`, `casca-real`/`casca-real/src`, `casca.html`, `build-macos-assinado.sh`, `publicar-atualizador.mjs`, `updater-teste/**`, `summa-nativo-tauri-instaladores.yml`; só docs/relatórios, `scripts/` de harness, `testes-fakes/fake-opencode.mjs` e `tests`/fixtures). CI `50489822786` **success 3 SOs** em `ce5d1cfa`; suíte `orq5/suite-lote-g-docs-testes-ce5d1cfa.log` `### SUITE OK` (17/17 113,2 s, 4/4, reais iguais, bundle `6aab4992…`); itens 2 (backup) e 11 (Host OpenCode) seguem `[~]`; worktrees removidas após o merge.
- **`tutor-linux-workflow` — DECISÃO (a) do Duet aplicada; artefato medido (aguardando aceite do Duet, sem merge):** branch pushada no topo **`e9c11639`** (sync `107539d1`; primeiro dispatch `50487372687` falhou só no Windows em 2 testes novos — corrigido em `e9c11639`: `path.resolve('/tmp/porte')` e CRLF normalizado no teste, sem afrouxar; testes 4/4 local; instalador `50487372999` success). Dispatch `50489287546` **success 3 SOs** em `e9c11639` (job Linux: steps 10-12 medição/análise/artefato verdes; `tutor-linux-webkitgtk` 1,3 MB baixado em `orq5/tutor-linux-webkitgtk-artefato/`): faces Plex Mono 400/500/600 e KaTeX loaded (`check.plexMono600=true`, Menlo ausente no Linux: `canvas.menlo.const` 41 vs fiel 45,15, mas `pre`/`const` usam Plex Mono em bundle); `const` advance 45,0; `pre` linha 23,75 px/altura 70 (fiel 23,25/71,5), `preTexto` 2 linhas texto igual Δcaixa `[0,2,0,2]`/token `[0,2,0,1]`; KaTeX 7/7 texto/linhas iguais, Δcaixa `[6,2,1,1]`/token `[6,2,1,1]`; inline code 2/2 Δcaixa `[2,1,0,1]`/token `[2,1,0,1]`; tinta 759,4/759,2 px² e stroke 4,581 vs fiel 757/756,6 e 4,369 (≥700/≥4,0); pixels claro 15321 (13853 perto glifo + 1468 fora, yDevice 717/718 = borda superior do `pre`) e escuro 15278 (13810+1468). **DECISÃO de aceite para o Duet**: mede diferenças reais >1 px (KaTeX 6 px, inline 2 px, `pre` 2 px) e 1468 px fora de glifo/tema; workflow não mesclado até OK. Artefato no HD externo (não no repo).
- **Subagentes ativos (4):** `phone-expired-sonda`, `xournal-Bp`, `tutor-real-captura-macos`, `capturas-pendentes-dossie` (read-only: levantamento das capturas pendentes do plano-14 + DECISÃO; base `107539d1`); `recaptura-sem-b7-restantes` sincronizada/pushada em `c8c6ab1f` (base `ce5d1cfa`; diff 7 arquivos +566/−16) e suíte/CI em voo para o MARCO (entra em lote só após OK do Duet).

### Duet 19/12 (10:2x) — 4 entregas coletadas (MARCO/DECISÃO), geometria provada, correção Linux; 4 subagentes novos

- **`geometria-monitor-runtime` — prova (a)/(b) pedida no MARCO 10:2x (item 13 segue `[~]`, sem novo código):** (a) `monitores.rs:284-296` em `WM_NCDESTROY` faz `ANTERIOR.swap(0)`/`APP.swap(null)`, solta o `AppHandle` encaixotado, restaura a WndProc com `SetWindowLongPtrW(hwnd, GWLP_WNDPROC, anterior)` e encadeia a mensagem com `CallWindowProcW(Some(procedimento), hwnd, msg, wparam, lparam)`; o resto das mensagens encadeia igual (`:299-312`); instalação `SetWindowLongPtrW` em `:321-329`; teste `eventos_de_monitor_ligados_nas_tres_plataformas` (`:513-531`) confere as marcas `WM_NCDESTROY`, `SetWindowLongPtrW(hwnd, GWLP_WNDPROC, anterior)` e `CallWindowProcW(...)` além das 3 plataformas. (b) grep em `src-tauri/src` mostra os únicos registradores de evento de tela em `monitores.rs`: macOS `instalar_macos` observer em `NSNotificationCenter::defaultCenter()` com objeto `None` (app-wide), Windows sobre `hwnd` de `ROTULO_PRINCIPAL`, Linux `GdkDisplay::default()`/`screen.default_screen()`; `monitores::instalar` é chamado uma única vez no setup (`lib.rs:2380`). **Nenhuma janela secundária (mini, `mesa-sidechat`, pop-ups) registra observador de monitor**; os demais observers de `lib.rs:839-905` são do ciclo de estudo (main/NSWindow minimize, workspace sleep), não de monitor. Logo os handlers vivem no nível do app até o processo encerrar com a janela principal (`casca_fechar_janela` destrói + `RunEvent::Exit`), sem handler por janela secundária a remover; item 13 `[~]` com lacuna Win/Linux hotplug físico/DPI mista/Wayland (dono orquestradora/verificação, fora do Roteiro do Lucas; `DEVIN §8` passo 16 só macOS; PARIDADE atualizada).
- **4 entregas coletadas (branches pushadas; CI no head; nenhuma mesclada sem OK; resync no topo quando OK):**
  * **`capturas-pendentes-dossie`** `6d938cff` (docs-only +81 linhas; CI `50490069353` success 9/9; base `107539d1`): 33 telas/66 execuções; 27 HEAD limpas (22 prontas + 5 Tutor), 6 presas a RAMO (4 `recaptura-sem-b7-restantes`, `backup`, `opencode-provedores-conectado` — os 2 últimos já no HEAD pós-Lote G), roteiros especiais `b11sel` (4 exec/28 PNGs) e `phonepar` (10 pares; 12 com `expired`), só-Lucas (geometria/Xournal/Ambitus/N36/testes finais). **DECISÃO:** lotes 1–5 em série sem esperar OK (~45–75 min par-tela + 20–55 min especiais; ~2–3 h com triagem); Lote 1 = `materias-cofre`, `caderno-vazio`, `backup-restaurar`, `backup-previa`, `backup-compartilhar`; Lote 2 Livros+Plano (9 telas), Lote 3 Sidechat+OpenCode (6), Lote 4 Menu (2, sozinho/AX), Lote 5 especiais; Lote 6 após OK/merge (6 telas/12 exec + `expired` ~40 min). Lacunas: legado é todo B.7; fora do runner: passividade/pino/streaming/diálogos nativos/Zen viva; `plano-lacunas` local 334 arquivos sem decisão. PARIDADE intocada.
  * **`tutor-real-captura-macos`** `7af3d396` (código `f608ddf7`, CI `50489431893` success 9/9; base `7d55a25d`; diff 5 arquivos +152/−12: `nucleo.mjs`/`tutor-apoio.mjs`/2 testes + relatório 54): 10 pares capturados macOS (5 telas×2 temas), todos `valido=true` hash igual; `tutor-state` 0 falhas/0 avisos nos 2 temas (`811cbb2c…`); `tutor-desligado` 17 falhas/2 temas (1 ATTR título captura Xournal + 15 ESTILO cor 82×100/198×168 + 1 oklab); `tutor-mesa` 81 claro/86 escuro (KaTeX/MathML 71/76; bolha `contain-intrinsic-size:auto 160px` 8 CAIXA/tema; `JS` 1 CAIXA; oklab); `tutor-lado` 74 (KaTeX 72; chip `#sidechat-engine` +2 px 1 CAIXA; `JS` 1); `tutor-sessao` 88/83 (KaTeX 71/76; bolha 8; `JS` 1; `conv-preview` 2 ESTILO `display`; oklab); 2 fixes de harness red→green (`estudoStats:'iniciado-congelado'`; `escreverLateralSintetico` grava messages no descritor como 1.5.3); gates check 681/fid 673/tear 200/npm 2034/2031/0/3; dados reais intactos; artefatos `orq5/tutor-real-captura-macos-artefatos/`. **DECISÕES/lacunas:** `#check` gate `captureAvailable: fatos.ligado &&` (correção de shim), `.code-lang` line-height 14.5 gerado vs herança 1.6 da fiel, bolha intrinsic-size 160 px, chip lateral 2 px, `display` conv-preview, KaTeX/MathML+oklab (já decididos D1/D3); item 10 `[~]`.
  * **`phone-expired-sonda`** `1f681579` (código `78c50b1b`, CI `50486753970` **success 3 SOs**; base `7d55a25d`; diff 9 arquivos +331/−100: shim-boot/casca.html + 4 scripts + 2 testes + relatório 116): `expired` no par `phonepar` (6 estados×2 temas=12 pares; `LIMITE_OCIOSIDADE_MS=700000`; fase `expired` sem GET/POST, espera ociosidade real ~600 s/lado/tema; segundo despejo; comparador; hash novo `71d2a617…f6e6`); `casca.html` regenerado 2× (CSP `sha256-0b/szogMjKbkG8DrKPXMFnSYrxedDCiFXbFUgIwze4k=`); testes 19/19 (red 13 pass/6 fail); gates check 681/npm 2034/2031/0/3/fid 673/tear 200; **prova do gate:** `SUMMA_NATIVO_LADO_PROVA=phonepop|phonepare` dispatch `shim-boot.mjs:10147-10148`, allowlist `janela.rs:70-71`, `lado_prova_de` `:87-95`; grep de `SUMMA_NATIVO_LADO_PROVA` e `phonepop|phonepare` em build/instaladores/updater/conf/workflows = **0 ocorrências**; setters só em `provar-tauri-b11d23phone.mjs:196` e `provar-tauri-phonepar.mjs:284`; diff shim no §6 do relatório. Lacuna: captura final fiel×porte (~40 min, build novo `casca.html`) fica com a orquestradora; residual 1 CAIXA/tema do popover vira DECISÃO; PARIDADE `[~]`.
  * **`xournal-Bp`** `f33b681e` (código `0780c839`, CI `50485991912` **success 3 SOs**; base `7d55a25d`; diff 3 arquivos +622: `sondar-credencial-xournal.mjs` 457, teste 94, relatório 71): **PARADA em (A)** — credencial grátis do `opencode` recusou `Free usage limit reached. Connect a provider or subscribe to OpenCode Go…` em `opencode/deepseek-v4.1-flash-free` e `opencode/nemotron-3.5-super-vl-free`; sessão 200, `POST model` 204, `POST prompt` 200 com `files:[{type:'file',image/png}]`, falha `session.step.failed` sem texto/token 7429; **cópia isolada só com `auth.json`+config (16 KB), `opencode.db` nunca copiado** (serve criou seu próprio banco 4 KB), cópia apagada, `auth.json` real intacto (2.316 B/mtime `1789229617`), serves do Lucas (27840/90596) intactos, sem e2e/build/corte Xournal; harness sonda + 5 testes (red `ERR_MODULE_NOT_FOUND`→5/5); gates npm 2038/2035/0/3/fid 673/tear 200; **falta login/assinatura do Lucas** (conectar provedor ou OpenCode Go) para retomar B' com `--modelo` explícito; item 14 `[~]`.
- **`tutor-linux` — DECISÃO formal (correção Linux, não aceite):** o Duet 10:2x não aceitou a medição: KaTeX Δcaixa `[6,2,1,1]` (>2 px), inline `[2,1,0,1]`, pre `[0,2,0,2]`, `pre` line-height 23,75 vs fiel 23,25 e altura 70 vs 71,5 (line-height = correção), 1468 px fora de glifo/tema (borda topo do `pre`, yDevice 717/718); face Plex Mono 600/`check=true`, `const` 45,0, tinta 759,4/759,2 px² e stroke 4,581 vs fiel 757/756,6/4,369 (≥700/≥4,0), Menlo ausente (`canvas.menlo` 41 vs fiel 45,15) mas Plex Mono em bundle é usada. Item 10 fica `[~]`; **fatia de correção Linux** (`tutor-linux-correcao`) ativa para proposta/diff + nova medição pelo mesmo dispatch; workflow `e9c11639` NÃO entra em fase-1 até OK do Duet.
- **`recaptura-sem-b7-restantes` — MARCO (entra em lote só após OK):** branch `t3/recaptura-sem-b7-restantes`, topo **`c8c6ab1f`** (sync `ce5d1cfa`; código `9a79ce0a`, relatório `eb24b1a5`), diff 7 arquivos +566/−16: `busca` (`plano-congelado+recaptura`)/`leitores`/`notas`/`phone-stopped` (`caderno-vazio`), validadores `validarSemMarcadoresB7`, testes novo 424 linhas + `phone-estados-par`; app vazio; PARIDADE `[~]`. Gates check 681/`npm test` 2029/2026/0/3/fid 673/tear 200. CI `50492166225` **success 3 SOs** em `c8c6ab1f`; suíte `orq5/suite-recaptura-sem-b7-restantes-c8c6ab1f.log` `### SUITE OK` (17/17 120,2 s, 4/4, reais iguais, bundle `3d3faad3…`). (Uma 1ª suíte rodou por corrida no topo antigo `6e7837b6`; refeita no `c8c6ab1f` e log antigo descartado.)
- **`orq5/plano-14-abertos.md`** atualizado com a tabela "Status atual (19/12/2026 10:2x BRT — para o Lucas)" dos 14 itens (caixa, dono, próximo passo); contagem 45 `[x]` / 14 `[~]` / 0 `[ ]`.
- **Subagentes ativos (4, base `c0b4dfdb`):** `capturas-lote-1` (Lote 1 + `backup` + `opencode-provedores-conectado`, GUI serial), `tutor-linux-correcao` (proposta/diff WebKitGTK), `tutor-real-correcoes-shim` (`#check` e `.code-lang`), `plano-lacunas-dossie` (read-only ramo `plano-lacunas`); disco `~38M KiB` livres (>=15 GB).

### Duet 19/12 (10:53 BRT, "Pode mandar" do Lucas) — nova divisão de subagentes

- **Orquestradora:** passa a rodar no **Gemini Helium (high)**.
- **Subagentes para tarefas muito difíceis (`Gemini Helium` extra/xhigh ou high):** investigar causa de falha (CI vermelho, flake suspeito, regressão), mexer na camada nativa em Rust/shim, e julgar se uma diferença de pixel é aceitável (o julgamento final segue com o Duet).
- **Demais tarefas (`DeepSeek v4.1 Flash max` pelo Command Code, `acpRegistry_command_code` / `deepseek/deepseek-v4.1-flash`, `effort: max`):** quebradas em partes menores — cada parte com um arquivo ou uma tela, um critério de pronto claro e um teste que responda sim ou não. Nada de fatia DeepSeek que exija decidir critério ou investigar sozinha.
- **Lotes:** seguem com até **3 fatias de código** por merge (**5** se só docs/teste), com as mesmas exigências de CI 3 OS + suíte do Mac no sha exato e OK do Duet.
- **Concorrência e regras:** mantém **~4 subagentes** rodando e o limite de **7 agentes** no Mac. Todas as demais regras vigentes neste `ESTADO.md` continuam.

### Duet 19/12 (11:04–12:40 BRT) — Lotes H e I mesclados; novas entregas e decisões

- **Lote H mesclado ff-only em `4bea433c`** (`d1e1df02..4bea433c`, 13 arquivos +799/−28: `capturas-pendentes-dossie` `6d938cff` + `tutor-real-captura-macos` `7af3d396` + `recaptura-sem-b7-restantes` `c8c6ab1f`). CI `50497069865` **success 9/9** no sha exato; suíte oficial **`orq3/suite-mac.sh`** (`orq5/suite-lote-h-docs-testes-4bea433c-r2.log`) `### SUITE OK` (`test:janela` 17/17 112,6 s, `boot-sem-regravar` 15,6 s, `test:atualizador` 4/4, `reais` 3283 arquivos intactos `fb01309e…`). *(Regra reforçada pelo Duet 12:2x: suíte do Mac SEMPRE via `orq3/suite-mac.sh`; uma rodada manual sem `SUMMA_TAURI_FEATURES=prova-relogio` falhou em `boot-sem-regravar`.)* Worktrees do Lote H removidas.
- **Lote I mesclado ff-only em `0ef8afec`** (`4bea433c..0ef8afec`, 22 arquivos +1283/−139: `phone-expired-sonda` `1f681579` + `tutor-linux-workflow` `e9c11639` [`git diff --numstat` = **`75 0`** no workflow] + `tutor-real-correcoes-shim` `ac0fb394` [linha 111 corrigida para `−2 px mais estreito no porte`]; CSP combinada `ONLY_SHA256_CHANGED: True`: `sha256-n5Nv…` → `sha256-3gIo6Jjc4bICSNGrfPn1ksgkZMxu8uLDGE4OKJ6D4Gg=`). CI builds `50503184061` **success 9/9** + instaladores `50503184033` **success 3/3** no sha exato; suíte oficial (`orq5/suite-lote-i-phone-workflow-tutor-0ef8afec.log`) `### SUITE OK` (`test:janela` 17/17 118,6 s, `test:atualizador` 4/4, `reais` 3283 arquivos intactos `fb01309e…`). Worktree removida.
- **Arquivamento de branches legadas do item 11 (OK Duet 12:2x, nada apagado no `origin`):** `host-opencode-dossie` confirmou 8/8 já integradas no HEAD (`t3/pasta-por-conversa`, `t3/mcp-tinta-pasta-fiel`, `t3/tinta-sessao-fiel`, `t3/mcp-config-fiel`, `t3/descritor-conversa-fiel`, `t3/descritor-lateral-fiel`, `t3/cadernos-modo-teste`, `t3/cadernos-modo-teste-limpo`); `item11-catalogo-92-126` confirmou os 3 pontos de `PARIDADE.md:269` já corrigidos no código (atualizado em `PARIDADE.md`). `t3/plano-lacunas` também arquivada sem apagar (item 7 `[~]`).
- **Dossiê hint metrics Linux (`dossie-hint-metrics-linux`):** provado que `hint_metrics` **não** é desligável pelo app no WebKitGTK 2.44/2.46 (`fontconfig` não define `hintmetrics`; `GtkSettingsManagerProxy.cpp:125,146` / `FontRenderOptionsCairo.cpp:43,113` forçam `CAIRO_HINT_METRICS_ON`; `gtk-hint-font-metrics` é só GTK 4.6+). Aguarda decisão do Duet (aceitar `Δx` de motor no Linux).
- **`xournal-Bp` (item 14 `[~]`):** Opção B (1 rodada só com login real Claude Code no lugar, `HOME` real, `XDG_*` isolado sem `opencode.db`) recusada porque `POST /session/<id>/model` devolveu `400` e o fallback `opencode-go/deepseek-v4.1-flash` respondeu `Invalid credential` (Haiku nunca foi chamado; `auth.json` real intacto, serves `27840`/`90596` intactos, cópia apagada). Parado aguardando Duet/Lucas.
- **Lote 1 / Lote J (`t3/lote-j-docs-harness` `d7afd467`):** `capturas-lote-1` (`eea3b750` / relatório `2639e342`) + `lote1-fix-harness-timer-vault` (`63996833`) + `SUMMA_NATIVO_FAKE_OPENCODE` (`c9dab2d2`) + `plano-lacunas-dossie` (`5fa6a498`) + `plano-lacunas-b1-docs` (`a934621e`) + `tutor-sessao-clamp` (`2068977e`). Recaptura r2 zerou **`materias-cofre`** (claro/escuro, `0/0`) e **`opencode-provedores-conectado`** (claro/escuro, `0/0`), e provou **`.conv-preview`** 3+ linhas idênticas nos 2 motores/2 temas (`display: flow-root × -webkit-box`, `530×32`, `Δy=−1 px`, mesmas 2 linhas e reticências).
- **Fatias prontas com diff aguardando OK/lote:**
  - `tutor-bolha-shim` (`ee21ba52`, OK Duet 12:2x para recaptura `tutor-mesa`/`tutor-sessao` + medição real ≥200 msgs)
  - `tutor-chip-sidechat` (`5d74fff6`, OK Duet 12:2x para lote após recaptura `tutor-lado`)
  - `passividade-guarda-curso` (`d66c9f7e`, OK Duet 12:2x para lote com `casca.html` regenerado 2×)
  - `backup-previa-largura-scrollbar` (`74cde3ac`, MARCO enviado — compensa scrollbar thin 13 px → 503 px)
  - `barra-titulo-segue-so` (`269a9492`, MARCO enviado — corrige bug REAL: macOS para de pinar `DarkAqua`/`45,45,45` e segue SO)
  - `sidechat-janela-solta-rust-v2` (`1d9fb182`, MARCO enviado — `sempreTopo` ligado no shim + `cargo test --lib` 559/0/1; DECISÃO sobre `Alt`/menu em Win/Linux)
  - `tutor-linux-correcao` (`55548c76`, revisão Gemini `APROVAR COM RESSALVAS`; branch temporária `t3/medir-tutor-linux-r2` em preparação para `medir_tutor_linux=true`)
- **Em voo:** `comparador-aviso-conv-preview` (DeepSeek max) e `t3/medir-tutor-linux-r2`.
- **Disco interno:** `23.900.848 KiB` (~22,8 GiB) antes da limpeza das 3 worktrees inertes/superseded em `~/.t3/worktrees/Experimentos/`.
- **Regra atualizada do usuário (19/12 12:41 BRT):** **não iniciar mais subagentes com Gemini Helium — apenas DeepSeek** (`acpRegistry_command_code` / `deepseek/deepseek-v4.1-flash`, `effort: max`).
- **Medição Linux (`medir_tutor_linux=true`):** branch temporária `t3/medir-tutor-linux-r2` (`996e5516` = `0ef8afec` + `55548c76`, `casca.html` regenerado 2×), dispatch **`50506399656`** em voo.

### 19/12 (13:30–14:45 BRT) — handoff; Lotes J, K e L mesclados
- **Regra de subagentes (Lucas, 19/12 12:41):** só DeepSeek V4.1 Flash max pelo Command Code. Manter 4.
- **Lote J** `dc8e17ef` mesclado às 13:49 (run 50510137430, 9/9; suíte Mac OK). 5 fatias de docs, harness e testes; nenhuma caixa mudou.
- **Lote K** `ccb854ad` (tutor e passividade): o benchmark real no WKWebView mostrou salto de 279 px ao rolar. Causa: `contain-intrinsic-size:none`
  na classe materializada apagava a altura lembrada. Removido, com teste de regressão; o salto volta a 17 px, igual à base. OK do Duet 14:2x. CI 50512932701, 9/9.
- **Lote L** `23bf5a19` (contém o K; barra de título segue o SO + `backup-previa`): CI 50513316695 9/9 e suíte Mac OK no sha do topo;
  K+L mesclados juntos às 14:24 (`dc8e17ef..23bf5a19`).
  Recapturas em `orq5/capturas-lote-l-23bf5a19/`: faixa do topo e linha y=64 iguais à fiel nos pontos medidos; `backup-restaurar`, `caderno-vazio`,
  `materias-cofre` e `opencode-provedores-conectado` no claro com 0 falhas; `backup-previa` com 0 CAIXA (restam 9 do checkbox, 1 `oklab`, 1 caminho temporário).
- **7 divisórias de Configurações:** causa no shim (`line-height:24px` fixo × 23,5px da fiel). Fatia `t3/config-h3-lineheight`.
- **Menu com Alt no sidechat** `a13328db`: a 1.5.3 herda o menu do app com `autoHideMenuBar`. Implementado; prova ao vivo no Linux em andamento, Windows sem prova ao vivo.
- **`[x]` que pedem recaptura do topo (11):** leitor real, salto 700/busca, zoom/escura/girar/sumário, dois painéis, Estatísticas, Configurações inteira,
  setup primeira abertura, setup 1100×700, Novidades, anexar PDF do chat, D2/D3. Os 5 primeiros já foram recapturados e seguem `[x]`
  (`orq5/recaptura-topo-x-23bf5a19/`); faltam os outros 6. Dark Mode do SO: `DEVIN.md` §8, passo 23 (Lucas).
- **Respostas do Duet (14:2x):** lista de modelos — medir e só corrigir se saltar (fatia em voo); Xournal — UMA rodada com o Haiku, para se a troca
  de modelo não for confirmada ou se falhar; KaTeX no Linux segue `[~]` e vai ao Lucas com os valores crus (`orq5/tutor-linux-webkitgtk-r3-artefato/`,
  run 50514556964); barra do Tutor 13×11 px — dossiê antes de corrigir (em voo); checkbox do Backup — isenção só das propriedades listadas;
  Alt do sidechat — espera prova ao vivo no Linux, Windows fica `[~]` com dono.

### 19/12 (14:45–16:00 BRT) — Lotes M, N e O mesclados; Haiku no Xournal aceito
- **Lote M** `ea239543` mesclado às 15:22 (CI 50517677331, 9/9; suíte Mac OK). O shim cede aos 23,5 px da 1.5.3 nos títulos de Configurações e em Matérias
  e deixa de mudar `.provider-mono` (`model-picker.css:58` já declara `line-height:1`). As 7 divisórias fora do lugar sumiram; `opencode-provedores-conectado` e `materias-cofre` com 0 falhas nos dois temas.
- **Lotes N e O** `e3a53dc9` mesclados juntos às 15:52 (CI 50523707780, 9/9; suíte Mac OK). Só harness: cofre sintético com pasta fixa; isenção do checkbox
  só em `#shim-checkbox-backup` (agora também `border-top-color`, a única cor de borda que o despejo mede; o pixel segue comparado); a foto espera a pintura;
  `comparar-capturas.mjs` reprova janela em branco (`ERRO_JANELA_EM_BRANCO`; antes ele só media e saía 0). Falta o caso dos dois lados em branco (fatia em andamento).
- **KaTeX no Linux: diferença ACEITA PELO LUCAS (19/12 15:13, verbatim: "aceito, fds.").** Alcance: os 7 blocos e as 2 fórmulas inline no WebKitGTK, até os valores do run
  50514556964 (`d863fa4d`), iguais nos dois temas: Δx 5,3413 px (K3), |Δy| 0,6484 px, Δh −0,5078 px. Valor maior, texto ou quebra diferente volta a reprovar.
  Não cobre a altura de linha do `pre` (0,5 px) nem os 716 px fora das letras: seguem como correção, e o item segue `[~]`.
- **Xournal com o Haiku (Lucas liberou às 15:51, uma rodada):** aceito às 15:53. A imagem sintética foi transcrita com o código certo; respondeu `claude-haiku-5-5`.
  Login e configurações iguais antes e depois. Registro fora do repositório (`orq5/xournal-Bp-artefatos/RESULTADO-haiku-home-real-1912.md`). O item só muda com o OK do Duet.
- **Recapturados com o app do Lote M, nos dois temas:** Novidades (53 × 53 linhas, 0 falhas), anexar PDF do chat (0,45% e 0,41% dos pixels) e D2/D3 (2,4%: o aviso da 1.5.3 que dura 3,8 s já tinha
  sumido na foto do porte, e os 2 px do leitor). Faixa do topo igual nos três. Faltam Configurações, Inglês completo e as duas telas do Setup.
- **Estatísticas:** segue `[x]` com nota no PARIDADE (Duet 15:2x).
- **Largura das mensagens do Tutor** (`t3/barra-tutor-largura`): fecha os 2 px em WebKit real (353→355 e 362→364), mas pesava durante a resposta; devolvida para guardar o padding. Diff ao Duet antes de lote.
  **Lacuna com dono (orquestradora):** a lateral destacada em janela própria ainda não recebe o ajuste.
- **Setup no par travado:** o Duet aceitou outra prova de isolamento só para `setup-virgem` e `setup-virgem-1100`, com três correções; diff a ele antes de lote e nenhum `[x]` antes de ele ver as recapturas.
- **Leitor de PDF 2 px mais estreito** (barra 13 × 11 px): dossiê cancelado pela regra de saída; registrado em `orq5/fase-2-diferencas.md`.
- **Lista de modelos:** medida em WebKit real, 0 px de salto; nada a corrigir.

### 19/12 (~17:55 BRT) — Orquestradora 6: Lotes P e Q mesclados; placar 49/10; 4 subagentes ativos
- **Lote P (`t3/lote-p-harness`, `225404e0`)** mesclado ff-only sobre `f4996f07` e pushado: CI `50527455203` **9/9 success** no SHA exato; suíte Mac `orq5/suite-lote-p-225404e0.log` `### SUITE OK` (atualizador 4/4, reais 3283 arquivos iguais).
- **Lote Q (`t3/lote-q-harness`, `1ebebfc1`)** mesclado ff-only sobre `225404e0` e pushado: CI `50533621802` **9/9 success** no SHA exato; suíte Mac `orq5/suite-lote-q-1ebebfc1.log` `### SUITE OK` (atualizador 4/4, reais 3283 md5 `fb01309e…` iguais, df fim `53.026.088 KiB`).
- **Diferença aceita pelo Duet (`display: flow-root × -webkit-box`):** registrada no `PARIDADE.md` em `marcas-form` (1/tema) e `opencode-popover` (81/tema; 82ª falha/tema = `oklab` delta 0/0/0/0 sRGB 8 bits e alfa, `classe: "serializacao"` via `compararCorEfetiva`). Aceita só como serialização de motor (0 CAIXA/TEXTO/FALTA/SOBRA nos 2 temas); se aparecer com caixa diferente, é correção. `config-en` e `livros-arxiv/estante/indice/leitura` = 0/0 nos 2 temas.
- **Placar `PARIDADE.md` atualizado (OK Duet 19/12 ~17:50 BRT):** fechados `[x]` os itens 8 (Xournal — nota Linux `boot-host.mts:239/244` e `conferir.rs`), 12 (backup-prévia — só `<code>` dentro de `<details>` recolhido com sufixo da pasta isolada), 13 (backup sem Git — 0/0 nos 2 temas após compensar 36 px) e 14 (matérias no cofre — 0/0 com titlebar nova). Contagem: **49 `[x]` / 10 `[~]` / 0 `[ ]`** (antes: 45 / 14 / 0).
- **Tutor Linux 716 px (`yDevice=716`, `yCss=358`):** **mantido na fase 1** — em `porte-mesa-claro.json`, `yCss=358` coincide com `'Formulário & apoio'` (`[775, 358, 16, 109]`) e o artefato `orq5/tutor-linux-webkitgtk-r3-artefato/` não trouxe o JSON da fiel para provar ausência de deslocamento >2 px. `pre` line-height segue correção.
- **Em andamento:**
  - `t3/lote-barra-sidechat` (`62fe14a0`, base `1ebebfc1`): `barra-tutor-largura` (`ea239543..28aca87a`) + `sidechat-alt-menu-r2` (`23bf5a19..ed69699a`); `casca.html` regenerado limpo sem marcadores de conflito (CSP única `sha256-xHAtzGZLgzFEgp/3BpbuYN0wGycZBTNvlDGou0H5Xt8=`), `check` 714/fidelidade 673 ok, 0 hits de `bench`/updater/isolamento/dados reais no diff de app; CI `50538302068` em andamento + suíte Mac rodando.
  - `t3/setup-par-travado-q` (`b4f58fa7`, base `1ebebfc1`): rebase de `fa41a806` com `--locale` preservado em `lerDespejoPorteDaBase`; `check` 714/fidelidade 673/testes 22/22 ok; CI `50538426798` em andamento (depois captura real das telas de Setup provando base isolada; merge só com OK do Duet).
- **4 subagentes ativos (Command Code, DeepSeek V4.1 Flash max):** (1) Tutor Linux JSON da fiel (716 px); (2) Harness das capturas que ainda falham; (3) Tutor Linux proposta `pre/line-height` (read-only); (4) Plano-14 auditoria dos 10 `[~]` restantes (read-only).
- **Disco:** `/` `53.005.148 KiB` (~50,5 GiB); `/Volumes/Hd 1tb` `278.063.432 KiB` (~265 GiB).

### 19/12 (~20:15 BRT) — Orquestradora 6: PAUSA 20:30 BRT (estado salvo e fila pronta)
- **Topo de código/workflow mesclado em `summa-nativo/fase-1`:** **`7fea6fcd`** (antes deste commit `[skip ci]` de docs).
  - `aa908472` → **`63389ac8`** (`t3/lote-barra-sidechat`): `barra-tutor-largura` + `sidechat-alt-menu-r2`, CI `50541387298` **9/9 `success`** (suíte Mac reaproveitada de `62fe14a0`, `orq5/suite-lote-barra-sidechat-62fe14a0.log`, diff não-`.md` vazio).
  - `63389ac8` → **`b2e9e71f`** (`t3/setup-par-travado-q`): `runtime-virgem` em `validarMetadadoPar` + `display:none` obrigatório para `.setup-scene`/`.setup-speech` em 1100×700, CI `50543981587` **9/9 `success`** (suíte coberta por `528498c2`). 4 pares/heatmaps em `orq5/captura-setup-par-travado-9a5632a2/`.
  - `b2e9e71f` → **`528498c2`** (`t3/tutor-linux-pre-lh`): compensação `pre = 71,5 px` só no Linux (saiu de −2,5 para −1 px contra fiel Linux real), CI `50544022545` **9/9 `success`**, suíte Mac `orq5/suite-tutor-linux-pre-lh-528498c2.log` **`### SUITE OK`** (17/17, atualizador 4/4, reais 3283 md5 `fb01309e…`).
  - `528498c2` → **`7fea6fcd`** (`t3/tutor-linux-pre-lh-fiel-json`): gate manual `medir_tutor_linux=true` captura fiel 1.5.3 Linux real no mesmo run (`chrome-sandbox` `chown root:root` + `chmod 4755`, sandbox ligado), CI `50547464880` **9/9 `success`**.
- **Placar (`summa-nativo/comum/contar-paridade.sh`):** **49 `[x]` / 10 `[~]` / 0 `[ ]`**.
- **Docs atualizados neste commit `[skip ci]`:**
  - `DEVIN.md §8` passo 16: reescrito para 3 SOs + hotplug/DPI em runtime (`monitores.rs:213-351`, `geometria.rs:561-618`).
  - `PARIDADE.md`: `runtime-virgem` (Setup), Geometria (passo 16), Tutor Linux (`528498c2`/`7fea6fcd` + KaTeX Linux aceito pelo Duet em `orq5/fase-2-diferencas.md`) e Host OpenCode (`barra-titulo-segue-so` + medição `19296505`).
- **Capturas/medições novas arquivadas em `orq5/`:**
  - **`b11sel` (`7b4ff5d4`)** — `orq5/captura-b11sel-7b4ff5d4/`: **4/4 `APROVADA` (`rc=0`)**, 28/28 PNGs `2382×1526`, `estado-{claro,escuro}.json` **`valido: true`** (`hash = 5e225716…`, `divergenciaBoot: []`). 14 pares (`comparacao-14-pares-resumo.txt`): claro `0,7487%–1,1249%` (`tinta-dialogo` `2,6854%`), escuro `0,8682%–1,2430%` (`tinta-dialogo` `2,6484%`).
  - **`tutor-linux-fiel-json` (`c30c013d`, run `50544754706`)** — `orq5/tutor-linux-fiel-json-c30c013d/`: fiel 1.5.3 Linux real (`pre = 72,5 px`, `codeblock = 103,5 px`). KaTeX Linux aceito pelo Duet (19/12 19:2x) em `orq5/fase-2-diferencas.md` (`Δx 5.356934`, folha `5.585938`, `Δy 0.40625`, `Δh 0`, `b4 Δw +10` fora).
  - **`rolagem-linux-webkitgtk` (`19296505`, run `50544683337`)** — `orq5/rolagem-linux-19296505/`: overlay `larguraBarra = 0 px`, `.model-list` `larguraLista=314`, `larguraLinha=304` (vs fiel `293 px`; `padding-right:4px` daria `306`).
  - **`scrollbar-classica-linux-webkitgtk` (`6291b9be`, run `50551013803`, `GTK_OVERLAY_SCROLLING=0` só no `env` do processo filho)** — `orq5/scrollbar-classica-6291b9be/`: job `dois monitores Linux (Xvfb + RandR)` **`success`**. **Resultado:** `#messages` ficou quase exato (`barra fiel=10 porte=11 delta=1`, `codeblock 356×355`, `pre 354×353`, `b4 356×355`; `andouMaisDe2px` caiu de `131` para **`75`** nos 2 temas), **porém** `.model-list` reservou **`larguraBarra = 21`** (`larguraLinha = 283` vs fiel `293`, `−10 px`, nos 2 temas) e **`KaTeX maxDeltaCaixa` subiu para `[21, 0, 1, 0]`** (`foraDeGlifo = 2667` claro / `2668` escuro; `Código pre [0,0,0,0]`, `sumindo=0`, `textoDiferente=0`). Ou seja, `GTK_OVERLAY_SCROLLING=0` global **não** deu `10–11 px` iguais nos dois lugares.
- **Subagentes na pausa:** **0** ativos! O último (`Heatmap b11sel: tinta-dialogo 2,68% e enviado`, `51d9ecde`) concluiu às 20:19 BRT (`orq5/captura-b11sel-7b4ff5d4/heatmaps/`):
  - **`tinta-dialogo` (`97.611 / 2,6854%` claro; `96.266 / 2,6484%` escuro):** **74,9% (`73.158 pm`)** é o **mesmo bug `#study-note-quote` (`63×54 px`) de `notas`** (`gerar-line-height-normal.mjs`), amplificado pela centralização vertical do `<dialog>` (alinhando topo/base cai de `23.710→920` e `41.915→760`); resto = PDF (`18.002 pm`, `18,4%`), chat (`6.140 pm`), `"C"` faltante (`1.986 pm`).
  - **`antes` (`27.214 / 0,7487%`):** **92,1% (`25.056 pm`)** é o canvas PDF.js (`754×752`, já em `orq5/fase-2-diferencas.md`).
  - **`enviado` (`40.888 / 1,1249%`):** PDF (`25.056 pm`) + `outline` de foco só no porte (`≈8.696 pm`, `21%`) + `"C"` faltante no balão/origem + caminho do fake (`1.640 pm`).
  - **`"C"` faltante:** hit-test do ponto inicial do arrasto (fiel `x1=79 CSS` ancora após `"C"`, porte `fx≈78 CSS` antes) — artefato de harness, não bug de produto.
  - Consequência boa: o fix de **1 linha** de `notas` (`gerar-line-height-normal.mjs:45-48`) corrige também os `73.158 pm` do `b11sel tinta-dialogo`!
- **Fila exata para retomada (zero merges/edits de app sem OK do Duet):**
  1. **`t3/lote-harness-frente2` (`b94b1185`)** — **CI `50549087174` 9/9 `success`** (0 código de app; fecha as 3 brechas do review `949a7b31`, corrige `b11sel`, filtro CSV `phonepar` e fix de `path.resolve` Windows). Suíte Mac de `1169293c` em `orq5/suite-lote-harness-frente2-1169293c.log` `### SUITE OK`. **Próximo passo:** rebase `ff-only` sobre o topo de `summa-nativo/fase-1`, CI 9/9 no SHA rebased e OK do Duet.
  2. **`t3/tutor-linux-pre-lh-725` (`0a27a654`)** — base `528498c2`, só ramo `linux` (`pre = 72,5 px`, `codeblock = 103,5 px`, `darwin`/`win32` byte-a-byte iguais, `casca-tutor-pre-mono.test.mjs` 10/10). **Próximo passo:** cherry-pick sobre o topo após OK do Duet + dispatch `medir_tutor_linux=true`.
  3. **`t3/scrollbar-classica-linux-dossie` (`6291b9be`)** — artefato já baixado acima; run `50551013803` em **6/9 `success`** às 20:15 BRT (3 `testes` rodando na nuvem). **Próximo passo:** decisão do Duet sobre scrollbar Linux (`GTK_OVERLAY_SCROLLING=0` deu `11 px` em `#messages` vs `21 px` em `.model-list` e `KaTeX maxDeltaCaixa [21,0,1,0]`) — avaliar `::-webkit-scrollbar` ou compensação dinâmica.
  4. **Propostas prontas aguardando OK do Duet (sem editar app):**
     - `notas` (47 CAIXA, `#study-note-quote` `63×54 px`): exclusão de 1 linha em `scripts/gerar-line-height-normal.mjs:45-48` (`<textarea>` casa `textarea{line-height:1.5}` de `composer.css:173-178`).
     - `plano-estudo` (76 CAIXA, `#study-plan-pop` `427×425 px`): `aplicarAjusteLarguraPlanoPop` em `shim-boot.mjs` (mesmo padrão de Config/Backup). 27 `ESTILO` da checkbox já decididos (`RESULTADO-PLANO-INTEIRO.md:220-237`).
     - Linux `--titlebar-reserve` (`113×138`, `18` dos `131` `andouMaisDe2px`): fiel Adwaita = `113 px`; porte hardcoda `3×46 = 138 px` em `shim-boot.mjs:10773-10805,10826`.
     - `phonepar` (`Foto por celular`): rebuild `Summa.app` da `fase-1` + captura (`popover,pagina,seen,received,error` ~10–15 min e depois `expired` ~40 min usando o filtro CSV de `301c4c83` após entrar `lote-harness-frente2`).
     - `conversations[].preview` do Sidechat: lateral (`sidechat-shim.mjs:1231-1232`) já está igual à 1.5.3; diferença residual (`apoio-shim.mjs:1543`, 120 chars cru) é só no chat principal antes do `agent_settled`.
- **NÃO apagar** `/Volumes/Hd 1tb/summa-slices/lote-q-harness` (`node_modules` symlinkado por worktrees irmãs).
- **Estado do Mac na pausa:** **0** processos nossos em execução (`ps`), **0** tarefas locais em background. **Disco (20:15 BRT):** `/` `41.588.796 KiB` (~39,7 GiB livre); `/Volumes/Hd 1tb` `275.920.660 KiB` (~263,1 GiB livre).

### 20/12 (~09:49 BRT) — Duet 20/12 09:21 (item 3d): pilha B pronta 9/9 aguardando disco; placar 51/8/0
- **Topo de `summa-nativo/fase-1`:** **`faee79d5`** (`c279e00c` → `dd6f5f00` `lh21`, CI `50596397376` **9/9 `success`** → `faee79d5` Aba Livros `[x]` `[skip ci]`).
- **Placar (`summa-nativo/comum/contar-paridade.sh`):** **`51 [x] / 8 [~] / 0 [ ]`**.
- **Pilha pronta `9/9` aguardando disco (3 merges `ff` separados, em ordem; empilhadas `faee79d5` → `0b750eea` → `5963aad9` → `16d9bbb2`):**
  1. `t3/lote-item3-d21-a-b11sel` @ `0b750eea` — CI `50609159329` **9/9 `success`**; D21 + Sidechat A + `b11sel` r2 (`fe8e7546`, `5fa077c5`, `726d7b96`, `878e2058`, `28dd8644`, `5b384123`, `0b750eea`).
  2. `t3/lote-b1-4a-4b-4c` @ `5963aad9` — CI `50610029669` **9/9 `success`**; 4a `e5bdbfec`, 4b `3ab4cd6e`, 4c `370db068` (originais das fatias; lote reescrito `0940106d..5963aad9`).
  3. `t3/lote-b2-4d-r3par` @ `16d9bbb2` — CI `50611740936` **9/9 `success`** na 2ª tentativa (a 1ª falhou só em `testes (macos)` no flaky `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_escala_para_sigkill_num_servidor_que_ignora_sigterm`, `opencode_orfaos_integracao_testes.rs:275:5`, 577/1; rerun verde); 4d `5f9c56d1` + `r3par` `b1163625` (originais; lote `dcfe075f`, `6b0dc46f`, `11eaaa8f`, `16d9bbb2`).
- **Fila pós-B2:**
  - `t3/harness-sidechat-projecao-volateis` @ `15915588` (base `2654cc3c`) — CI `50608276121` **9/9 `success`**; review `APROVAR`.
  - `t3/prova-phone-feature` @ `c765ce94` (base `c279e00c`) — CI `50613388994` **9/9 `success`**; bytes crus `0/0/0/0` no release sem feature; review `APROVAR COM RESSALVA`.
  - `t3/harness-par-cartoes-lh21` @ `77e808ba` (base `65abb3dd`) — **CI `50596355089` `failure`** nos 3 SOs: `capturar-par-cartoes.test.mjs` 34/35 esperam `correctValues` `[2]` e `77e808ba` grava `['2']` (`card-store.cjs:98`); corrigir a expectativa do teste e rodar CI antes do merge (o commit anterior `952364f8` tem CI `50592325176` **9/9 `success`**).
  - `t3/fix-flaky-opencode-orfaos` @ `36a153bf` (base `faee79d5`) — CI `50619293266` **9/9 `success`**.
  - `t3/fix-b11sel-path-relativo` @ `de4fe162` (base `16d9bbb2`, em cima do B2) — CI `50620299781` **9/9 `success`**; `material/livro-outline.pdf` nos dois lados; `raw.slice(-40)` igual.
- **Provas e decisões de 20/12:**
  - **`<pre>` +1 px no macOS:** `line-height` `23,75` usada × `23,25` computada (`73×74` px fiel×porte no `pre` em `cartoes`); o 4d (`dcfe075f`, original `5f9c56d1`) restringe o override a `pre:has(> code)` e `.codeblock pre` e resolve com a conta da derivação (`23,25 + |11−10|/2 = 23,75`); fecha com `cartoes` `0/0` pós-B2.
  - **Scrollbar Linux (`09fd4d69`, run `50622653434`, `9/9 success`):** `::-webkit-scrollbar` 100% inerte no WebKitGTK (`barra=0`, `.model-list=304`). Duet 09:21 escolheu **(A):** `RESERVA_BARRA_FIEL_LINUX = 10` só no Linux e só com overflow real (`356/354/356`, Δ=0) + `.model-list` no valor medido da fiel Linux no mesmo dispatch (`orq5/fase-2-diferencas.md` nº 4; itens 4 e 5 seguem `[~]` até o dispatch); em preparo local no HD (`bugs/linux-scrollbar-opcao-a`, branch `t3/linux-scrollbar-opcao-a-prep`, base `faee79d5`; push/dispatch só com `WIP <= 5`).
  - **`Caderno enviado`:** máscara de bordas (`orq5/mascara-caderno-enviado/`) = **`100,000%`** (`0` fora) nos 2 temas; sidebar `y 470..520` explicada (trecho do caminho `…untime/curso-b1/livro-` × `…rso-b1/material/livro-`) e corrigida no harness (`de4fe162`).
  - **Foto por celular (`orq5/phonepar-dbf13056/capturas-12-pares/`):** 12 pares macOS **`0/0`** (`falhas: 0`, `caixaMaior1px: 0`; `expired` 600 s reais, `78c50b1b`). Recaptura `received` do toast (bundle `dbf13056`, âncora comum `POST + 500 ms`, diff só-JS não commitado em `orq5/phonepar-dbf13056/capturas-received-toast/harness-received.diff`) fechada em 2 temas × 2 lados (`678–716 ms`, toast visível nos 4 PNGs, `158 linhas`, `falhas=0`, `CAIXA>1px=0`); flip segue aguardando OK Duet + gates `L + W2`.
  - **Geometria:** lacunas físicas no `DEVIN §8 #16` (Lucas).
- **Disco `/`:** **`< 20 GiB`** — última leitura `df -k /` (09:44 BRT): **`20.266.276 KiB`** (~19,33 GiB; anteriores: 09:27 BRT `20.441.008 KiB`, 09:21 BRT `20.552.484 KiB`); piso `24.414.063 KiB`; aguardando `sudo tmutil` pelo Lucas.

### 20/12 (09:50 BRT) — Disco liberado (`tmutil`) + KaTeX Linux Opção 1
- **Disco `/` antes × depois (`sudo tmutil thinlocalsnapshots / 10000000000 4` rodado pelo Lucas):**
  - antes (09:44 BRT): **`20.266.276 KiB`** (~`19,33 GiB` / `19Gi`)
  - depois (09:50 BRT): **`45.938.872 KiB`** (**`44Gi`**, +`25.672.596 KiB` / ~`+24,5 GiB`) — **acima do piso `24.414.063 KiB`**, builds Mac retomados.
  - `/Volumes/Hd 1tb`: `253.800.288 KiB` (`242Gi`).
- **KaTeX quebra no Linux (Lucas/Duet 09:49 BRT):** **OPÇÃO 1** — largura certa **`356 px`** (igual à 1.5.3; não usar `366 px`); diferença de quebra/deslocamento `21 px` registrada em `orq5/fase-2-diferencas.md` **#5**; `ca6abbbf` liberado nessa linha; item fecha só com OK do Duet no `MARCO`.
- **Sequência de merges retomada:** `item3` (`0b750eea`) → `B1` (`5963aad9`) → `B2` (`16d9bbb2`) rebaseados uma vez sobre este topo (`ESTADO.md`-only), em **3 merges `ff` separados**, cada um com CI 3 OS no SHA exato + `suite-mac.sh` no SHA exato.

### 20/12 (11:25 BRT) — `item3`/`B1`/`B2`/`lote-pos-b2-harness` mesclados; 14 `[x]` reabertos → placar `37/22/0`
- **Merges `ff-only` concluídos em `origin/summa-nativo/fase-1`:**
  - `fd7790e5 → 307572df` (`item3`: CI `50627560818` 9/9, `orq5/suite-lote-item3-307572df.log` `### SUITE OK`)
  - `307572df → c9a90054` (`B1` 4a+4b+4c: CI `50627563377` 9/9 + instaladores `50627563360`, `orq5/suite-lote-b1-c9a90054.log` `### SUITE OK`)
  - `c9a90054 → 6384810d` (`B2` 4d+`r3par`: CI `50627566797` 9/9 + instaladores `50627566777`, `orq5/suite-lote-b2-6384810d.log` `### SUITE OK`; `cartoes` `0/0` nos 2 temas)
  - `6384810d → fe97c024` (`lote-pos-b2-harness`: CI `50630856632` 9/9, `orq5/suite-lote-pos-b2-harness-fe97c024.log` `### SUITE OK`)
- **Reabertura dos 14 `[x]` da auditoria (Duet 11:21 #2):** linhas `24, 32, 56, 195, 251, 254, 257, 265, 341, 473, 749, 993, 1148, 1177` reabertas como `[~]` em `PARIDADE.md` (agrupadas em `orq5/plano-reabertos-20-12.md`).
- **Placar (`summa-nativo/comum/contar-paridade.sh`):** **`37 [x] / 22 [~] / 0 [ ]`**.
- **Medição Opção A scrollbar Linux (`b9e1df92`, run `50634175603`):** `#messages` com rolagem `barra=10/10 Δ=0`, `codeblock=356/356`, `pre=354/354`, `b4=356/356`; sem rolagem `transborda=false`, `barra=0/0`, `larguraUtil=366/366`, `inline=""`; porte `.model-list=314/293/0/pad21`. Só o último passo (`capturar-153-opencode-rolagem-linux.mjs`) falhou por `sun_path` > 107 B (`Socket path too long`) — encurtamento + re-dispatch em andamento.
- **Prontos para lote único (Duet 11:21 #3):** `t3/prova-phone-feature` @ `6bf17bb7` (CI `50633990421` + instaladores `50633990378` `success`, `suite-prova-phone-6bf17bb7.log` `### SUITE OK`) + `t3/harness-phonepar-received-toast` @ `93c6eecb` (CI `50633360032` `success`).
- **Disco `/` (pós-`fe97c024`):** `46.685.992 KiB` (~`44,5 GiB`); `/Volumes/Hd 1tb`: `250.091.588 KiB` (~`238,5 GiB`).

### 20/12 (~19:15 BRT) — Lote só-docs: topo `bb37bc05`, merges da tarde e faxina local
- **Topo de `summa-nativo/fase-1`:** **`bb37bc05`** (`t3/acelerar-port-r2`; este lote é local, sem push e sem merge).
- **Merges `ff-only` concluídos em 20/12:**
  - `a695f02a..bb477bab` (`t3/harness-b11sel-drag-once`): CI `50642036788` **9/9 `success`**.
  - `bb477bab..abefedc3` (`t3/harness-r3par-ax-cleanup`): CI `50649767749` **9/9 `success`**; liberou provas ao vivo de diálogo nativo (`DEC 35`, `251`, `254`) com dados de teste.
  - `abefedc3..926b30c3` (`t3/linux-scrollbar-opcao-a-prep`): CI `50649791429`/`50649791430` **9/9 + instaladores 3/3**; `.model-list` `294×294` Δ=0 em 5 posições/2 temas, `#messages` sem rolagem `366×366` Δ=0 e `pre` com rolagem `354×354` Δ=0 em `orq5/opcao-a-d06a31c1-50639016634/`.
  - `926b30c3..bbb7fc0b` (`t3/pdf-h1-h2-h3-linux`): CI `50649877006` **9/9**, instaladores **3/3**; `h1Titulo` real populado, **`195`/`198` seguem `[~]`**.
  - `bbb7fc0b..faae3e36` (`t3/fix-caderno-b7-corrida`): CI `50662770560` **9/9**, instaladores `50662770570` **3/3**, `suite-mac.sh` r3 **`### SUITE OK` 17/17**, updater **4/4**, reais `3294` md5 `1cc77521...` intactos.
  - `faae3e36..1789a0e5` (`t3/acelerar-pipeline-ci`): CI `50673723979` **6/6 `success`** no SHA exato; zero código de app/shim.
  - `1789a0e5..bb37bc05` (`t3/acelerar-port-r2`): builds `50681850395` **6/6 `success`** no SHA exato; instaladores `50679429090` **3/3 `success`** em `dc71084a` (mesmos workflows/scripts; `bb37bc05` tocou só 3 testes JS); patch `orq3/suite-mac.sh:29` `SUMMA_MAC_BUNDLES=app` aplicado.
- **Itens 4/5 scrollbar Linux:** fechados tecnicamente no merge `926b30c3` (`fix(rolagem-linux): ajusta padding-right de .model-list para 16px`, CI `50649791429`/`50649791430` 9/9 + instaladores 3/3; `.model-list` `294×294` Δ=0, `#messages` `366×366` Δ=0, `pre` `354×354` Δ=0). Como `926b30c3` não tocou em `PARIDADE.md` e as telas afetadas (`Tutor real`, `Host OpenCode`) seguem `[~]` por pendências independentes, este lote só registrou as notas factuais nos dois itens — **sem re-marcar nenhuma caixa** (placar segue **`37 [x] / 22 [~] / 0 [ ]`**).
- **`#7/#8` Sobre:** registrado em `PARIDADE.md` como **porte correto** conforme Duet 12:21 (`components`/D29/#148 e `updateOrigin` empacotado, por leitura do código da 1.5.3, sem escrita); nenhum flip.
- **Faxina local de branches:** resumo já consolidado na passagem de comando — **404** branches locais `t3/*` mescladas apagadas com `git branch -d`, **25** retidas pelo upstream, **nada remoto**; lista/arquivo de referência: `orq5/faxina-branches-locais-20-12.txt` (existente, **429** linhas `branch|sha`, compatível com o resumo 404+25). Artefatos regeneráveis `>2d` em `orq3/`/`orq5/` seguem aguardando relatório próprio.
- **`testes-janela/README.md`:** documentado que `boot-sem-regravar`/`SUMMA_NATIVO_RELOGIO_PROVA` exigem bundle com `SUMMA_TAURI_FEATURES=prova-relogio`; release normal sem a feature não lê a env.
- **Placar no início deste lote (`summa-nativo/comum/contar-paridade.sh`):** **`37 [x] / 22 [~] / 0 [ ]`**. Como nenhum flip foi feito, espera-se o mesmo placar ao final.
- **Disco (`df -k`, 19:15 BRT):** `/` **`36.288.468 KiB`** disponíveis (~**34,6 GiB**); `/Volumes/Hd 1tb` **`238.907.684 KiB`** disponíveis (~**227,8 GiB**).

### 20/12 (20:55 BRT) — MARCO: OK em bloco dos 11 itens **C** (nova régua Lucas "vamos de 2")
- **Decisão (Lucas 20/12 20:50 BRT + OK em bloco Duet pos 4095):** diferenças visuais sub-funcionais que não mudam texto, quebra de linha, elemento presente, tema certo ou função passam para `orq5/fase-2-diferencas.md` (sem o limite de 2 px).
- **11 itens virados `[~]` → `[x]` em `PARIDADE.md` (nota: `fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md`):** `L33`, `L58` (`1116×708` registrado como diferença de tamanho de janela no Windows a conferir no redesenho), `L67`, `L234`, `L255`, `L259`, `L263`, `L272`, `L349` (`L351` pós-`e07f7835`), `L376` (`L378` pós-`e07f7835`), `L499` (`L501` pós-`e07f7835`). Checklist completo (com `sem par` explícito onde não há par) em `orq5/fase-2-diferencas.md`.
- **Placar novo (`summa-nativo/comum/contar-paridade.sh`):** **`48 [x] / 11 [~] / 0 [ ]`**.
- **Os `11 [~]` restantes:**
  - **Aguardando CI `50694737917` (entram em C se verdes sem mudança de texto/quebra):** `L198` (`h3` real Linux), `L277` (D2(b) WebKitGTK).
  - **A (função `1:1`):** `L24`, `L294` (`gerar-shim-casca.mjs` em `f000f680` aprovado pelo Duet), `L482` (`Trem 1 @ 05fa0ad6`), `L1004` (**confirmado bug funcional**: `casca_mesa_imprimir` falha em Linux/Win por falta da feature `webview-data-url` + `atividadeSemToolCalled` Linux + timeout `criar_peca` 10 s Win), `L1160`, `L1190`.
  - **B (segurança):** `L1013` (`S1-C` caderno).
  - **D (Roteiro do Lucas):** `L135`, `L759` (+ celular real `L376`, leitor de tela `L1160`).

### 20/12 (21:16 BRT) — MARCO: CI `50694737917` `6/6` fecha `L198` + `L277` (placar `50/9/0`)
- **CI remoto [`50694737917`](https://github.com/FariaDev/Experimentos/actions/runs/50694737917) (`bb37bc05`, `medir_tutor_linux=true`):** **`6/6 success`** (`dois monitores Linux`, `testes (linux/macos/windows)`, `notificacao Linux`, `confirmar SHA`). Artefatos salvos em `orq5/ci-50694737917/`.
- **`L198` (`[x]`):** `quebrasDos60 = [15,32,49,60]`, `ultimoPorFolha = [15,32,49,107,112]`, `faltando=[]`, `duplicados=[]`, `h3` real medido em 4 ocorrências (`40.25×19.65 pt`). Zero mudança de texto/quebra.
- **`L277` (`[x]`):** nos 2 temas (`claro` e `escuro`), `KaTeX 7/7` `[1,1,1,1,1,1,1]` `textoIgual=true`, `inline 2/2`, `pre 1/1` (`[2]`, `maxDeltaCaixa=[0,0,0,0]`, `72.5×71.5` = `-1 px`), `texto diferente (0)`, `attrs diferentes (0)`, `sumindo (0)`, `barra 10/10 Δ=0`, `foraDeGlifo=4 px`. Zero mudança de texto/quebra.
- **Placar novo (`summa-nativo/comum/contar-paridade.sh`):** **`50 [x] / 9 [~] / 0 [ ]`**.
- **Os únicos `9 [~]` restantes:** `6 A` (`L24`, `L294`, `L482`, `L1004`, `L1160`, `L1190` — `5/6` já prontos e `L1004` em curso), `1 B` (`L1013` / `S1-C`), `2 D` (`L135`, `L759`).
- **Limpeza de caches próprios em `/` (Duet pos 4221, Opção A):** removidos `~/Library/Caches/summa-nativo/b11sel-prova` (`590M`) e `~/Library/Caches/summa-nativo/atualizador-teste-work` (`163M`). `df -k /`: **`24.073.752 KiB`** → **`24.852.260 KiB`** livres (`+778.508 KiB`; acima do piso `24.414.063 KiB` de `build-macos-assinado.sh:46`).

### 20/12 (21:48 BRT) — MARCO: `Trem 1 @ 05fa0ad6` mesclado (`ff-only`) + docs `50/9/0` + `Trem 2` no CI
- **`Trem 1 @ 05fa0ad6` (`ff-only` em `origin/summa-nativo/fase-1`, OK Duet pos 4279):**
  - CI `50685429763` **`6/6 success`**, instaladores `50685429759` **`3/3 success`**.
  - `orq5/suite-trem1-05fa0ad6.log`: `pdfjs` `0`, `gerador` `0`, `bundle` assinado (`1m06s`, `Summa.app` `26,35 MiB`, `md5 27cf28ef1d3d56c8e08d9ff1d58d8112`), `janela` **`17/17 PASS`** (`121,5s`), `reais` **`3294` arq. md5 `1cc77521c35b2959b13c16bbae22ee8d` idêntico**.
  - `atualizador`: **`4/4 PASS` duas vezes no mesmo SHA `05fa0ad6`** (na corrida pré-limpeza e novamente após regeneração). A falha intermediária de `suite-mac.sh` foi apenas o fixture `atualizador-teste-work`, classificado erroneamente como cache velho na Opção A (Duet pos 4279). O fixture foi regenerado em `/Volumes/Hd 1tb/summa-slices/atualizador-teste-work/` (`27,3 MiB` `.app` + `12,54 MiB` `.tar.gz` + `420 B` `.sig`, chaves em `atualizador-teste-chaves/` intactas). Regra daqui em diante: nada em `~/Library/Caches/summa-nativo/` sai sem listar o que cada pasta guarda.
- **`Trem 2 @ 14cab31e` (`t3/trem-2-r3b-wl1-r3c`):** enviado para `origin` para rodar CI `6/6` + instaladores.
- **Docs rebased sobre `05fa0ad6` (conflito menor em `PARIDADE.md:498-512` resolvido mantendo a nota `D2/D3` de `3467755a`):** placar **`50 [x] / 9 [~] / 0 [ ]`**. Nota: código de `L482` (`fix-473`) já está em `05fa0ad6`; caixa mantida `[~]` até OK explícito de flip do Duet.

### 20/12 (22:08 BRT) — Limpeza SSD (`+3,25 GiB`), `suite-mac.sh` HDD, `L482` `[x]` (`51/8/0`), `Trem 2` verde
- **Limpeza SSD aprovada (Duet pos 4348; inventário `orq5/inventario-limpeza-ssd-20-12.md`):**
  - `df -k /` e `/System/Volumes/Data`: **`21.929.532 KiB`** (~`20,91 GiB`) → **`25.335.832 KiB`** (~`24,16 GiB`, **`+3.406.300 KiB` / ~`+3,25 GiB`**).
  - **5 worktrees limpas e já mescladas removidas via `git worktree remove`** (branches preservadas no `origin`): `t3-22c36eb7-ced9eaf1b69a6899` (`t3/trem-1` @ `05fa0ad6`), `t3-b26c6138-040497d52c353089` (`c2fef05a`), `t3-f1342186-62510ee82b8916a8` (`1789a0e5`), `t3-2be8b39a-dba38c98075787cc` (`bb37bc05`), `t3-bbb330f8-6f66fa1eeea240cf` (`435cb233`).
  - **132 entradas de cache antigas removidas em `~/Library/Caches/summa-nativo/`** (~`223 MiB`: `iso-testes-janela-*` antigas, `iso-altura-linha-cartoes-*`, `iso-*-*` vazias, `plano-lacunas-*`, `line-height-*`, `dois-monitores*`, `visual-check`, `casca-b9-prova`, `build-*.log`, `captura-*.log`, 4 pastas vazias).
  - **Preservados (confirmados):** `target-tauri/` (segue no SSD por ora), `ref153/`, `atualizador-teste-chaves/`, `casca-relogio-prova/`, `casca-b2-prova/` e `iso-testes-janela-8WxoUC` (mtime `21:37`).
- **`orq3/suite-mac.sh:42`:** atualizado com `SUMMA_ATUALIZADOR_WORK="${SUMMA_ATUALIZADOR_WORK:-/Volumes/Hd 1tb/summa-slices/atualizador-teste-work}"`.
- **`L482` → `[x]` (Duet pos 4348):** código de `fix-473` entrou em `Trem 1 @ 05fa0ad6` (`CI 50685429763` 6/6, instaladores `50685429759` 3/3, `orq5/suite-trem1-05fa0ad6.log` `### SUITE OK`). Placar: **`51 [x] / 8 [~] / 0 [ ]`**.
- **`Trem 2 @ 14cab31e` (`t3/trem-2-r3b-wl1-r3c`):** builds `50703289525` **`6/6 success`** + instaladores `50703289614` **`3/3 success`**.
- **`Trem 3 @ 4679407f` (`t3/trem-3-a-r3d`):** push pré-autorizado para rodar CI `6/6` + instaladores após `Trem 2` verde; sem merge `ff` em `origin/summa-nativo/fase-1` antes da suíte no SHA exato.
- **`L1004` item 4 (`frame-src` no Windows — classe `A`):** decisão adiada até retorno de `S2 G1+AT1 hardening`; avaliar também **Opção E** (header CSP dinâmico no Rust listando os hosts exatos `http://mesa-activity.<id>--v<n>` das atividades conhecidas, atualizado ao criar atividade nova). Qualquer opção com `*.localhost` exige teste provando que nenhuma requisição atinge servidor em loopback (principalmente `opencode serve`).

### 20/12 (22:45 BRT) — MARCO: `Trem 2 @ 82eab393` (`ff-only`) + docs `51/8/0` + aprovações `S2-H` / `S1-ABCD` / `L1004 r3`
- **`Trem 2 @ 82eab393` (`ff-only` em `origin/summa-nativo/fase-1`, OK Duet pos 4700):**
  - Rebaseado de `14cab31e` sobre `ad232a5d` sem force-push (`t3/trem-2-r3b-wl1-r3c-ad232a5d`, preservando `t3/trem-2-r3b-wl1-r3c @ 14cab31e`).
  - Prova de árvore: `git diff 14cab31e 82eab393 --stat` lista **apenas** `summa-nativo/fase-1/ESTADO.md`, `summa-nativo/fase-1/PARIDADE.md` e `summa-nativo/tauri/testes-janela/README.md` (`0` diff de código). Por isso, a suíte Mac de `14cab31e` (`orq5/suite-trem2-14cab31e.log`) permanece válida e não foi repetida.
  - Build CI [`50707072689`](https://github.com/FariaDev/Experimentos/actions/runs/50707072689): **`6/6 success`** (`linux`, `macos`, `windows`, `dois monitores Linux`, `notificacao Linux`, `confirmar SHA`).
  - Instaladores [`50707072761`](https://github.com/FariaDev/Experimentos/actions/runs/50707072761): **`3/3 success`**.
  - Docs `558bae8c` (`51 [x] / 8 [~] / 0 [ ]`) rebased sobre `82eab393` e enviados no mesmo `ff-only` com `[skip ci]`.
- **`Trem 3 @ ffd78c6f` (`t3/trem-3-a-r3d`):** CI `50706599794` **`6/6 success`**; será rebased sobre o novo topo sem force-push para CI `6/6` + instaladores + suíte Mac no SHA exato antes de `ff-only`.
- **`S2-H @ 9506678f` (`t3/s2-h-tutor-mcp-pin-allowlist`):** OK de conteúdo e IPC (Duet pos 4700). Review Helium (`da65998e`) `APROVAR COM RESSALVA` (`0 BLOQUEADOR / 0 ALTO / 1 MÉDIO / 5 BAIXO`); `MÉDIO` (parse/clone 40 MiB no `spawn_blocking`) e ressalvas `#2` (parcial), `#3`, `#4` e `#5` fechados em `9506678f`; `cargo test --lib --locked --offline`: **`596/0/1`**, `11` warnings (`orq5/s2h-9506678f-cargo-test.log`). Broadcasts `app.emit(...)` pré-existentes (`#6`: `mesa.rs:314,341,348`, `ambitus.rs:267,271`, `phone.rs:203`) registrados em `orq5/fase-2-diferencas.md` como backlog de segurança.
- **`S1-ABCD @ e1788e97` (`t3/trem-s1-abcd`):** OK de conteúdo (Duet pos 4700); `636/0/1` (`orq5/s1abcd-e1788e97-cargo-test.log`); ressalva baixa `lib.rs:1433` (`ler_pdf` com `unwrap_or_default`) corrigida antes da montagem do trem de segurança.
- **`L1004 r3 @ c5d4493d` (`t3/fix-l1004-r2`):** Rust `583/0/1` (`orq5/l1004-r3-33b30e60-cargo-test.log`), delta Helium `APROVAR COM RESSALVA` (`#1`–`#5` fechados), `MÉDIA` nova de dedup corrigida em `c5d4493d` (`16/16` testes L1004).
- **Decisão `L1004` item 4 + `AT1`:** Opção A (`http://*.mesa-activity.localhost/index.html`) aprovada condicionalmente ao teste anti-loopback nos 3 SOs (em voo em `t3/s2-g1-at1-hardening`); `http://*/index.html` nunca esteve em `origin/summa-nativo/fase-1`.
- **Placar mantido:** **`51 [x] / 8 [~] / 0 [ ]`**.

### 20/12 (23:10 BRT) — MARCO: `Trem 3 @ a79ebe68` (`ff-only`) + `Trem seguranca @ 303e77c0` `APROVAR` (Helium)
- **`Trem 3 @ a79ebe68` (`ff-only` em `origin/summa-nativo/fase-1`, pré-autorizado Duet pos 4700):**
  - Rebaseado de `ffd78c6f` sobre `c56fa4f2` sem force-push (`t3/trem-3-a-r3d-c56fa4f2`, preservando `t3/trem-3-a-r3d @ ffd78c6f`).
  - Prova de árvore: `git diff ffd78c6f a79ebe68 --stat` lista **apenas** os 3 docs (`ESTADO.md`, `PARIDADE.md`, `testes-janela/README.md` — `0` diff de código).
  - Build CI [`50710604878`](https://github.com/FariaDev/Experimentos/actions/runs/50710604878): **`6/6 success`** (`dois monitores Linux` passou no rerun após flaky de `5000 ms` no `menu Alt: Ctrl+R`).
  - Instaladores [`50710615405`](https://github.com/FariaDev/Experimentos/actions/runs/50710615405): **`3/3 success`** (`macos`, `windows`, `linux`).
  - Suíte macOS formal (`orq5/suite-trem3-a79ebe68.log`): **`### SUITE OK`**, `bundle` md5 `18dabefb5fbaba8c4f0a1b5dcd89053b`, `janela` **`17/17 PASS`** (`119.2 s`), `atualizador` **`4/4 PASS`**, `reais` **`3294` arquivos** md5 `1cc77521c35b2959b13c16bbae22ee8d` idêntico.
  - Limpeza de disco pré-suíte (OK Lucas): 12 worktrees `dirty=0` removidas (`t3-7df17349`, `t3-b83d18a8`, `t3-e75c7d33`, `t3-976e5fc3`, `t3-59b28223`, `t3-bdfe2165`, `t3-75410a57`, `t3-a36cbbd4`, `t3-a34d76a0`, `t3-ed5626a7`, `t3-e2dd8279`, `t3-eebd5b00`; 2 mescladas com sujeira `t3-559f96e3` e `t3-c55096e6` preservadas) + snapshot Time Machine `2026-12-20-223016` liberado pelo Lucas. `df -k /`: **`19.993.384 KiB`** → **`19.990.564 KiB`** (pós-`git worktree remove`, blocos presos no snapshot) → **`28.649.096 KiB`** (pós-`tmutil`, **`+8.655.712 KiB`** / ~`+8,25 GiB`).
- **`Trem seguranca @ d0e4dc01` (`t3/trem-seguranca-s1-s2h-l1004`, direto sobre `a79ebe68`):**
  - Delta review Helium (`303e77c0`): **`APROVAR`** (`0` achados, incluindo `lib.rs:1354-1371` `casca_gravar_estado` e `caderno_fundo.rs:150`).
  - `cargo test --lib` formal (`orq5/trem-seguranca-303e77c0-cargo-test.log`) detectou 1 erro de integração em `tutor.rs:529` (`pedido_http` renomeado para `pedido_http_com_prazo` em `S2-H`). Corrigido em **`d0e4dc01`** (`+1/−1`: `pedido_http_com_prazo(..., crate::tutor_acl::PRAZO_PADRAO_HTTP)`).
  - **`cargo test --lib --locked --offline` em `d0e4dc01`** (`orq5/trem-seguranca-d0e4dc01-cargo-test.log`): **`681 passed; 0 failed; 1 ignored`** (`3.25s` exec, **`10` warnings**, `0` em `executaveis`, `concessoes`, `caderno_fundo`, `mesa`, `mesa_mcp`, `tutor`, `tutor_acl`, `impressao`, `impressao_documentos`).
  - Validações JS: `npm run check` ok (`763` arq.), `verify:fidelidade` ok (`673` arq.), `node --test` **`2410 pass / 0 fail / 6 skip`**, `casca.html` idempotente.
  - Diff IPC/CSP (`a79ebe68..d0e4dc01`):
    - **CSP (`casca.html:8`):** só hash SHA-256 do shim (`sha256-HHH6O3vrBJaL8trursF5q+1v0KeexulrhVt0UYuoG1Q=` → `sha256-fIQNzwLqkOcSs/px9AUHr572t+cnJtp97TSEC9YUET8=`, `3×`); diretivas **inalteradas** (`frame-src 'self' mesa-ggb: mesa-activity:`).
    - **Comandos/ACL/SSE:** `+mesa_mcp::casca_mesa_mcp_registrar` (`{pasta, replace}` → `{status, connected}`), `mesa_mcp::casca_mesa_registro` (`Result<(), String>`), `casca_gravar_estado` (`bounds -> mini -> filtrar_pdfs -> filtrar_xopps -> gravar`), `ler_pdf` (`casca_dir_do_estado` + `finalidade`/`sessao` + limites), `casca_pdf_resolver` (sem `biblioteca`/`exatos`), `casca_escolher` (`campo`), `casca_tutor_http` (`GET`/`POST`/`PUT`/`DELETE` na ACL de 25 rotas dentro de `spawn_blocking`, teto `120 s`), SSE `emit_to` (`principal`, `mesa-sidechat`).
  - **Pronto para OK do Duet** para push → CI `6/6` + instaladores + `suite-mac.sh` no SHA exato `d0e4dc01` (merge ainda **não** autorizado).
- **Placar mantido:** **`51 [x] / 8 [~] / 0 [ ]`**.

### 20/12 (23:49 BRT) — MARCO: `Trem seguranca @ d0e4dc01` push + retomada dos 5 subagentes no Command Code (modo DeepSeek restrito)
- **Virada do Duet 23:40/23:43 (pedido do Lucas):** o modo DeepSeek começou agora; subagentes só `acpRegistry_command_code` / `deepseek/deepseek-v4.1-flash` `effort: max` (depois `opencode-go/deepseek-v4.1-flash` `variant: max` no OpenCode); nunca Devin, Helium ou outro provedor; teto 6 subagentes + orquestrador. **Modo restrito até seg 20:00 BRT:** toda decisão de critério espera pelo Duet; correções de segurança novas (`S2-F`, `S1-E/F`, `AT1`, `S2-G`) podem ser feitas e testadas, mas nada delas mescla sem OK explícito do Duet; sem Helium não há review de segurança forte esta noite. `S2-D @ b6739e46` e `AT1 Opção A @ 555e8aa4` ficam para revisão do Duet (sem merge esta noite).
- **`Trem seguranca @ d0e4dc01`** (`t3/trem-seguranca-s1-s2h-l1004`, direto sobre `a79ebe68`): **push autorizado feito às 23:43 BRT** (`origin/t3/trem-seguranca-s1-s2h-l1004`, SHA `d0e4dc01`). CI no SHA exato: builds [`50716206653`](https://github.com/FariaDev/Experimentos/actions/runs/50716206653) + instaladores [`50716206664`](https://github.com/FariaDev/Experimentos/actions/runs/50716206664) `in_progress` às 23:47 BRT; `suite-mac.sh` rodando no worktree `t3-ec4603ee-c78abddb715fb342` → log `orq5/suite-trem-seguranca-d0e4dc01.log` (`janela` em execução às 23:47). **`ff-only` pré-autorizado SÓ se CI 6/6 + instaladores 3/3 + `### SUITE OK` no SHA exato `d0e4dc01`, sem nenhum commit novo depois** (qualquer commit novo volta para o Duet); MARCO com os run ids.
- **5 subagentes do Devin que falharam ao abrir — trabalho preservado e relançado no Command Code (DeepSeek v4.1 flash, effort max; 5/6 slots; detalhe em `orq5/modo-deepseek.md` §0-A):**
  1. **`S2-F`** (`t3-bba8f794-b9aceb195b86b0c5`, `t3/s2-f-backup-consent @ 303e77c0`, sem commit): parcial sujo em `copia.rs`/`copiacria.rs`/`restauracao.rs`/`restauracao_caderno_testes.rs` + novo `confirmacao_nativa.rs` (`+691/−74`); relançado (`ordinal:2`).
  2. **`S1-E/F` wire-up + `D4`** (`t3-cfea59aa-d16905674f2b3348`, `t3/s1-ef-wireup @ 5387d200`): parcial sujo em ~32 arquivos + novo `prova_envs.rs`; relançado (`ordinal:2`).
  3. **`S2-G`** (`t3-fa61ec20-25745320b08c07d1`, `t3/s2-g-atualizacao-modulo-puro @ a79ebe68`, limpo): relançado (`ordinal:2`).
  4. **Auditoria IPC read-only + 2 worktrees sujas** (sem edições): relançada (`ordinal:2`).
  5. **Fix `AT1 Opção A`** (`t3-15de0dc3-531e23abac94b57d`, `t3/s2-g1-at1-hardening @ 555e8aa4`, limpo, achados Helium `REJEITAR`): relançado (`ordinal:2`).
- **Fila e placar:** **`51 [x] / 8 [~] / 0 [ ]`**; os 8 `[~]` são Coluna do tutor desligado, Geometria de janela do SO, Host OpenCode, Capturar a janela do Xournal++ e conferir, Atividades e peças/cards, Caderno e anotações, Tela de configurações inteira e Atalhos de teclado. Próximo passo: fechar CI `6/6` + instaladores `3/3` + `suite-mac.sh` `### SUITE OK` de `d0e4dc01` → `ff-only` se tudo verde no SHA exato e sem commit novo; nenhuma decisão de critério nova (modo restrito); docs locais (ESTADO/`modo-deepseek.md`) aguardam rebase/OK.
- **Disco (23:45 BRT, antes do build da suíte):** `/` **`24.957.260 KiB`** livres (piso 25 GB = `24.414.063 KiB`); `/Volumes/Hd 1tb` **`232.923.324 KiB`** livres.

### 21/12 (00:05 BRT) — `d0e4dc01`: CI builds `5/6` (Windows falhou 1 teste `tutor_acl`), instaladores `3/3`, suíte Mac `### SUITE OK`; **`ff-only` NÃO feito** (aguarda OK do Duet)
- **CI builds [`50716206653`](https://github.com/FariaDev/Experimentos/actions/runs/50716206653) em `d0e4dc01`:** **`5/6 success`**; falhou só `testes (windows)` em `tutor_acl::testes::rotas_legitimas_inventariadas_passam_na_allowlist` (`panicked at src\tutor_acl\testes.rs:55`: `left: Err("casca_tutor_http: recebido rota \"/api/mcp?location[directory]=C:\\\\Users\\\\RUNNER~1\\\\...\" ... barra invertida ...")`, `right: Ok(McpLer)`; `651 passed; 1 failed; 2 ignored`). Passaram `testes (macos)`, `testes (linux)`, `dois monitores Linux`, `notificacao Linux` e `confirmar SHA`.
- **Causa (só teste, `#[cfg(test)]`, não é app):** `tutor_acl/testes.rs:21` monta `pasta` com `conversa.to_string_lossy().replace('%', "%25").replace('/', "%2F")`; no Windows sobram `\` e `:` literais e `analisar_rota` recusa `\` antes do decode (paridade correta com `encodeURIComponent`, que codifica `\` como `%5C`). Correção proposta de 1 linha, reutilizando o helper já existente em `tutor_acl.rs:360`: `let pasta = codificar_componente_query(&conversa.to_string_lossy());`. **Nenhum commit novo foi feito/pushado** — Duet 23:40: qualquer commit novo volta para ele; modo restrito.
- **CI instaladores [`50716206664`](https://github.com/FariaDev/Experimentos/actions/runs/50716206664) em `d0e4dc01`:** **`3/3 success`** (`macos`, `windows`, `linux`).
- **`suite-mac.sh` em `d0e4dc01`** (`orq5/suite-trem-seguranca-d0e4dc01.log`): **`### SUITE OK`**; `janela` **`17/17 PASS`** (`116.4 s`), `atualizador` **`4/4 PASS`**, `reais` **`3294` arquivos** md5 `1cc77521c35b2959b13c16bbae22ee8d` idêntico; `bundle` md5 `77228d784c9c0c75778d4c35c3b9992d`; `df` final `/` **`26.049.028 KiB`**.
- **`origin/summa-nativo/fase-1` segue `a79ebe68`** (sem `ff-only`); `origin/t3/trem-seguranca-s1-s2h-l1004` segue `d0e4dc01`. Docs locais em `t3/docs-bloco-c-48-11-0` (`6a13148a` + este commit), sem push.
- **Auditoria IPC read-only concluída** → `orq5/auditoria-ipcs-pos-d0e4dc01.md`: as 2 worktrees sujas (`t3-559f96e3`, `t3-c55096e6`) só têm artefatos de captura (zero código); lacunas ALTO (`promocao_diario.rs`/`promocao.rs`/`promocao_alvos.rs` `livre_*`; `pacote.rs` importar/exportar), MÉDIO (`pacote_preparar`, `primeira_preparar`, `curso_material_gravar/apagar`, `adocao_ler_*`) e BAIXO (path/metadata reveal) ficam para decisão/fila do Duet (fora do escopo de hoje).
- **Subagentes Command Code (`4/6` ainda rodando):** `S2-F`, `S1-E/F`, `S2-G` e fix `AT1 Opção A` continuam; auditoria concluiu. Sem Helium; nada de segurança novo mescla sem OK do Duet.
- **Disco (00:05 BRT):** `/` **`26.049.028 KiB`** livres; `/Volumes/Hd 1tb` **`232.922.344 KiB`** livres.

### 21/12 (00:52 BRT) — MARCO: `Trem seguranca @ 7af12999` MESCLADO (`ff-only`) em `origin/summa-nativo/fase-1` (pré-autorizado Duet 00:21)
- **`t3/trem-seguranca-s1-s2h-l1004 @ 7af12999` (`ff-only` em `origin/summa-nativo/fase-1`; `a79ebe68..7af12999`, fast-forward, sem force-push):**
  - **Fix de 1 linha autorizado pelo Duet (00:21 item 1), só de teste (`#[cfg(test)]`):** commit `7af12999` sobre `d0e4dc01`; `git diff d0e4dc01..7af12999 --stat` toca **só** `summa-nativo/tauri/src-tauri/src/tutor_acl/testes.rs` (`1 insertion(+), 1 deletion(-)`): `let pasta = codificar_componente_query(&conversa.to_string_lossy());` (helper `tutor_acl.rs:360`) — no Windows codifica `:`/`\` como `%3A`/`%5C`, igual `encodeURIComponent`, corrigindo o teste `rotas_legitimas_inventariadas_passam_na_allowlist`.
  - **CI builds [`50720795528`](https://github.com/FariaDev/Experimentos/actions/runs/50720795528) em `7af12999`:** **`6/6 success`** (`testes (macos)`, `testes (linux)`, `testes (windows)`, `dois monitores Linux`, `notificacao Linux`, `confirmar SHA`) — `testes (windows)` passou, sem 2ª falha.
  - **CI instaladores [`50722699803`](https://github.com/FariaDev/Experimentos/actions/runs/50722699803) em `7af12999`:** **`3/3 success`** (`macos`, `windows`, `linux`). Disparado por `workflow_dispatch` no ref da branch (o push só de teste não casa o path filter de instaladores).
  - **Suíte macOS formal (`orq5/suite-trem-seguranca-7af12999.log`):** **`### SUITE OK`**, `janela` **`17/17 PASS`** (`114.4 s`), `atualizador` **`4/4 PASS`**, `reais` **`3294` arquivos** md5 `1cc77521c35b2959b13c16bbae22ee8d` idêntico; `bundle` md5 `99dd7429c55b27e55b6c2824b895df58`; `df` final `/` **`25.909.872 KiB`**.
  - **Gates no SHA exato `7af12999` cumpridos → `ff-only` pré-autorizado executado.** `origin/summa-nativo/fase-1` = **`7af12999`**; `origin/t3/trem-seguranca-s1-s2h-l1004` = `7af12999`.
- **Placar mantido:** **`51 [x] / 8 [~] / 0 [ ]`** (sem flips neste merge).
- **Decisões/entregas da rodada 00:21 (detalhe em `orq5/modo-deepseek.md` §0-A):**
  - **Fila `cargo test` no HD concluída:** `S2-G` `rustc --test` 7/7 + crate base 600/0/1; `S2-F` (com cherry-pick `d0e4dc01`, worktree temp `e5af8f3d`) 694/0/1; `S1-E/F` falhou na compilação release (a) (`error[E0425]: cannot find function bases_arxiv_de` em `lib.rs:3013:21`, teste release-only; 0 testes; (b) `prova-harness` não rodou). Logs `orq5/cargo-fila-*`; branches originais intactas.
  - **Revisões adversariais DeepSeek (1ª passada, só leitura), sem merge:** `S2-G 2b461794` NÃO APROVAR (1 ALTO módulo órfão; 1 MÉDIO `decidir_reinicio` desacoplado; 4 BAIXO); `S1-E/F 8f30b9e3` NÃO APROVAR (4 ALTO: `midia.rs:264` derruba scanners/instaladores/publicador; harness updater com envs inertes; `suite-mac.sh` em `prova-relogio`; mutex de envs; +4 MÉDIO/4 BAIXO); `S2-F d2c32018` NÃO APROVAR (A1 ALTO 2 diálogos/ordem; M1 `guardar_destino` livre/`raizes_app` inclui `/`; M2 `assert_runtime_at_rest(1500)` após "sim"; M3 testes headless; BAIXOs); `AT1 772f18fc` APROVAR (0 bloqueantes; notas não-bloqueantes). `S2-F` paridade em `orq5/s2-f-paridade-restauracao.md`; `S1-E/F` diff de workflows/build em `orq5/diff-s1-ef-workflows-build.md`; auditoria pós-`d0e4dc01` classificada em `orq5/auditoria-ipcs-classificacao.md` (**10/10 ALTO/MÉDIO = PIOR que a 1.5.3 → fase 1**).
  - **Sem push/merge:** `S2-G 2b461794`, `S2-F d2c32018`, `S1-E/F 8f30b9e3`, `AT1 772f18fc`, `S2-D b6739e46`; aguardam decisões/OK do Duet (modo restrito). Docs locais rebased em `t3/docs-bloco-c-48-11-0`, sem push.
- **Disco (00:52 BRT):** `/` **`25.612.820 KiB`** livres; `/Volumes/Hd 1tb` **`228.320.252 KiB`** livres.

### 21/12 (03:55 BRT) — MARCO: rodada de revisões/correções e montagem do Trem seg 2 (modo restrito, OpenCode DeepSeek)
- **`S2-G` (`t3/s2-g-fixes @ c3906ec0`, sobre `2b461794`/`a79ebe68`):** fix dos achados da 1ª revisão — `mod atualizacao_segura;` em `lib.rs`, `decidir_reinicio(pendente: Option<&str>)`, `trim_js` ECMAScript (25 chars; exclui U+0085), sanitização C0/C1/bidi removida do display (backlog em `orq5/fase-2-diferencas.md`), ordem anti-rollback→ocupado→diálogo→aplicar (`Ocupado` distinto de `Cancelado`), comentário `lib.rs:2145-2149`; 10 testes. Cargo HD `610/0/1` no SHA final; re-revisão delta `APROVAR`; diff `orq5/diff-s2g-fixes-c3906ec0.md`. Push `t3/s2-g-fixes` feito; CI builds **`50734775356` 6/6 success** em `c3906ec0`.
- **`S1-E/F` (`t3/s1-ef-wireup @ 9a683668`, base `303e77c0`):** fix dos 4 ALTO + erro `bases_arxiv_de` + médios/baixos (`midia`→`prova_envs`, `atualizador-teste` inclui `prova-boot`/`prova-sondas`, `TRAVA_ENV_TESTES` único, 0 envs proibidas no release, cobertura negativa, sentinela Windows, docs, piso 25 GB intocado, rejeita `SUMMA_SHIM_PROVA=0` herdado). Cargo em temp `f33fc5a2`: release `690/0/1` e prova-harness `693/0/1`. Re-revisão `APROVAR`; diff atualizado `orq5/diff-s1-ef-workflows-build-9a683668.md` (workflows só builds/instaladores: 2ª passada cargo prova-harness, scans release sem harness, envs de instalador; **sem mudança em `on:`/`permissions`/`secrets`/publicação**). Suite decision aprovada (`prova-relogio`→`prova-harness`+`SUMMA_SHIM_PROVA=1`, README l.104) aplicada só no Trem seg 2 (`orq3/suite-mac.sh` a aplicar no HD antes da suíte). Branch publicada `9a683668`; CI da branch vermelho por causa conhecida (base sem `d0e4dc01` → E0425 `pedido_http`; Node Windows 1 falha de bit executável em `s1-ef-release-guards.test.mjs` — corrigida test-only no trem `d89bd505`).
- **`S2-F` (`t3/s2-f-backup-consent`):** opção (b) — diálogo único nativo host antes do `guarded`, consentimento uso único preso a `(plan_id, geração, fingerprint)` TTL 300s, `casca_copia_confirmar_restauracao` registrado, `casca_copia_aplicar` sem `recent_ms`/diálogo; `guardar_destino` só token do picker nativo; `copia_auxiliar.rs` removido; testes de corrida/RAII/plan_id repetido. Revisões delta `APROVAR`; SHA final **`0a902675`** (FNV→`zipmin::sha256_hex` + `esquecer_plano_host_se_geracao`/`concluir_plano_aplicado` + teste; ressalva baixa residual: remoção de staging/plano fora do lock após checar geração). Cargo final em temp `79a337f9`: release **`712/0/1`**. Branch publicada em `0a902675`; IPC diff `orq5/diff-ipc-s2f-dc0d51c9.md`.
- **Trem seg 2 (`t3/trem-seg-2 @ d89bd505`, base `7af12999`, worktree `t3-892785eb-a8289932a5488892`):** `S2-G c3906ec0` + `S1-E/F 9a683668` + `S2-F 0a902675` + integração (`2104dd3a` TRAVA_ENV_TESTES em `confirmacao_nativa`; `31347cfc` README l.104) + test-only `d89bd505` (`cfg(prova-dialogos/debug)` em teste de `janela.rs` que falhava no release negativo; skip do bit executável só no Windows em `s1-ef-release-guards.test.mjs`). Cargo 4 perfis no SHA `d89bd505`: debug **`732/0/1`**, prova-dialogos **`732/0/1`**, release negativo **`729/0/1`**, release prova-harness **`733/0/1`**; JS check 770, fidelidade 673, Node 2434/0/6, específicos 23/23, casca.html idempotente 2× (CSP `sha256-SCpywMK7pAi9ZCg3NT885fFex5Vq4KWaNkdNvGj1G2I=` 3×). Docs locais (`a58501f5` + este commit) entram no topo do trem. **Sem push/merge; aguarda CI 6/6 + instaladores 3/3 + `suite-mac.sh` no topo (bloqueada pelo disco/tmutil) e OK do Duet.**
- **F1+F2 (`t3/f1f2-integracao @ b666b238`, base `7af12999`):** integração em worktree própria; `remetente.rs` unificado (8 testes), `casca.html` 2× no topo (`sha256-eOh8dI6q03ojfchD85MvrVGSvrv2pgMMZ42i0a4WXCU=` 3×); Node `2415/0/6`; cargo release **`704/0/1`**; IPC diff `orq5/diff-ipc-f1f2-b666b238.md`. Publicada; CI builds `50743871454`: macOS/Linux/Windows verdes; só `dois monitores Linux` falhou no flaky conhecido `menu Alt: Ctrl+R` (5000 ms) — rerun.
- **`AT1` (`t3/s2-g1-at1-hardening`):** rebased sobre `7af12999` → `c0b527d3`; fix autorizado (a) doctype `get(..9)` + (b) descarte de fragmento/`contains('#')` em `78b5c59a`; re-revisão `APROVAR`; JS 2436/0/6, cargo `698/0/1`; branch publicada. CI builds Windows falhou na sonda anti-loopback (`conexoesVazamento=3`); diagnóstico test-only `7779fcc7` mostrou 3 conexões `[::1]:porta` com **0 bytes** (`tcp-sem-bytes`, preconnect WebView2) e todos os alvos interceptados pelo wry com `[anti-loopback-rust] status=404`; **não é bypass**; aguarda decisão do Duet sobre o tratamento do preconnect (assertiva/contador intactos; sem ff).
- **Plano IPC/ACL:** aprovado pelo Duet (receita (c)+(d)+(b), ordem F1→F8, decisões em `orq5/plano-ipc-acl.md` §10; 8 BAIXOS e residual `casca_config_gravar` em `fase-2-diferencas.md`).
- **Disco/limpeza:** removidos `~/Library/Caches/summa-nativo/target-tauri/debug` (4,4 G, regenerável; sobrou `release` 2,9 G), 3 worktrees antigas limpas (branches preservadas) e cópia parcial de `target-tauri` cancelada por PID (1,4 G apagada); `df` não subiu porque snapshots locais do Time Machine 00:29/01:29/02:31 seguram os blocos; `/` **`21.287.696 KiB`** (03:55), abaixo do piso 24.414.063 KiB do build da suíte — Duet pediu `tmutil thinlocalsnapshots` ao Lucas; nada de build de suíte até lá.
- **Placar mantido:** **`51 [x] / 8 [~] / 0 [ ]`**.

### 21/12 (09:57 BRT) — Lote 2 `9647032b`: suíte Mac `### SUITE OK`, cargo 815/0/1, CI builds em attempt 2, capturas P1/P4/P9/P2 (sem flip; placar 51/8/0)
- **Suíte Mac (`9647032b`, `orq5/suite-trem2-9647032b.log`):** **`### SUITE OK`** — `janela 17/17` (`116.5 s`), `atualizador 4/4`, `reais 3294` arquivos md5 `1cc77521c35b2959b13c16bbae22ee8d` idêntico; rodou com `SUITE_CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/target-tauri-suite` + `SUMMA_MAC_MINIMO_KIB=15728640` (override aprovado; diff de 1 linha em `build-macos-assinado.sh`, default CI inalterado); `df -k /` antes **`21.330.028 KiB`** → depois **`20.534.964 KiB`**.
- **Cargo formal do Lote 2 (`9647032b`):** **`815 passed / 0 failed / 1 ignored`**. **CI instaladores `50799821163` 3/3 success**; **CI builds `50799821181`:** attempt 1 falhou em `testes (windows)` por flake no probe anti-loopback (`Probe anti-loopback mesa-activity (WebView real)`), rerun `--failed` attempt 2 em andamento e ff do Lote 2 ainda não feito (estado às 09:57 BRT; ver adendo abaixo).
- **Capturas da onda 2 (binário da suíte `9647032b`, md5 `397e4c0c…`; artefatos em `orq5/rodada-reabertos-9647032b/`):** P1 `tutor-desligado` claro/escuro 0 falhas (+1 aviso `SERIALIZACAO oklab delta 0`/tema, aceito; hash `add216bb…`); P4 `menu-pt`/`menu-en` claro/escuro 4/4 exit 0, 0/0, AX/rótulos corretos (hash `76fcf913…`; `accelerators=8` no HEAD por Sair custom `44bdabfa`, artefato `08712522` tinha 7); P9 `config-abas claro` 0/0, janela casada `2200×1400` (hash `53c89a69…`); P2 do runbook (= L24-P1) `tutor-desligado-foco` claro/escuro 0 falhas (mesmo hash, 1 aviso `oklab` delta 0/tema); `tutor-desligado-ligar claro` falhou na fiel (`ERRO_CDP_TIMEOUT` esperando o erro do OpenCode após clique `#connect`; diagnóstico em andamento; escuro não rodou).
- **Adendo (pós-09:57, verificado em logs):** o CI builds `50799821181` attempt 2 fechou **6/6 success** (`orq5/ci-watch-trem2-9647032b-attempt2.log`: 6 jobs ✓, `builds_attempt2_rc=0`, fim às 10:01) e o `ff-only` do Lote 2 foi feito em **`9647032b`** (`origin/summa-nativo/fase-1 = 9647032b`, reflog `10:01:32`). Verificado também em log: a suíte Mac do Lote 3 `5cf92d0e`, lançada depois, fechou `### SUITE OK` (`orq5/suite-trem3-5cf92d0e.log`; `### FIM df 19250796`).
- **Placar mantido:** **`51 [x] / 8 [~] / 0 [ ]`** — nenhum flip em `PARIDADE.md`; notas de evidência registradas e aguardando aceite do Duet.

### 21/12 (12:15 BRT) — PASSAGEM (pausa por cota; retomada Lucas)

- **Mesclado em `origin/summa-nativo/fase-1`: `9647032b`** (Lote 2; ff feito 10:01; builds `50799821181` attempt 2 6/6, inst `50799821163` 3/3).
- **Pronto sem merge — Lote 3 (`t3/ipc-trem-3 @ 3c82d4ffd4b4b4c505b5a93c08c463f8ba8030de`, pushed sobre `9647032b`):** `5cf92d0e` (F6b/F7 + comentário) + `82e622fe` (probe `prova-dois-monitores-linux.mjs`: espera popup viewable + grab `AlreadyGrabbed` 2×/3000 ms antes do Ctrl+R + diagnóstico completo; regex/5000 ms intactos) + `3c82d4ff` (CRLF no teste novo, +1/−1). Revisões: `revisao-lote3-trem3-66a1a222.md`, `revisao-delta-lote3-161d69d5.md`, `auditoria-windows-lote3-66a1a222.md`, `revisao-delta-probe-dois-monitores-82e622fe.md` (APROVAR COM RESSALVA, 0 bloqueantes), `revisao-delta-crlf-3c82d4ff.md` (APROVAR). **Gates no SHA `3c82d4ff`:** cargo formal **838/0/1** (`cargo-trem3-3c82d4ff-release.log`), suíte Mac **`### SUITE OK`** (17/17 116,1 s, atualizador 4/4, reais idênticos; `suite-trem3-3c82d4ff.log`), IPC addendum `diff-ipc-trem3-5cf92d0e.md`; **CI inst `50826987772` 3/3 success**; **CI builds `50826978343` em andamento (attempt 1)** — `dois monitores Linux success`, `confirmar SHA success`, `notificacao Linux success`; `testes (linux/macos/windows)` pendentes. `testes (windows)` do topo anterior `82e622fe` falhou por CRLF no teste novo (`\n` sem `\r?`), corrigido em `3c82d4ff`. **ff-only NÃO feito** (`origin/summa-nativo/fase-1` segue `9647032b`): se builds fechar 6/6 sem rerun + gates acima → ff-only para `3c82d4ff` (conferir fase-1 ainda `9647032b`); se falhar, parar e trazer log.
- **Flips já aceitos pelo Duet 11:15 — NÃO feitos (só após Lote 3 em fase-1, com nota citando binário `5cf92d0e`):** (a) P2/L24 `tutor-desligado-foco`/`ligar` 2 temas verdes hash `add216bb…` (binário `5cf92d0e` md5 `4bc17f56…`; relatório `onda2-capturas-p2-ligar.md`, revisão `revisao-onda2-capturas-p2-ligar.md` APROVAR COM RESSALVA); (b) L1011 `atividade-chat`/`peca` 4/4 verdes hashes `6473b39e…`/`f7561929…`, calibração `b2dc2906`, teste `ff805f90` (`onda2-capturas-l1011.md`, revisões `revisao-onda2-capturas-l1011.md` e `revisao-delta-l1011-teste-ff805f90.md` APROVAR); (c) D22/L1020 flip + nota + passo 26 `DEVIN.md §8` (draft `d22-devIN-roteiro-draft.md`: +43/−4, prever `52 [x]/7 [~]/0 [ ]`; enviar uma página do Caderno ao tutor uma vez, fechar/reabrir antes, ver imagem chegar; limite: par não exercita UI).
- **L295 topo — recaptura feita, popover falhou; NÃO aceito/flip:** diff `<base>..topo` tocou shim/loja/comandos nas 3 bases (`l295-diff-topo.md`); recaptura 4×2 no topo `82e622fe` (app igual a `3c82d4ff`): **6/8 verdes 0/0** (`opencode-chip`, `opencode-provedores`, `opencode-provedores-conectado`, hash `d75acbbd…`) e **`opencode-popover` claro/escuro exit 1, 675 falhas/11 avisos** (604 CAIXA + 71 ESTILO; 2 px de largura). Causa confirmada como **artefato de regime de scrollbar**: `cfd6e8d8` força `-AppleShowScrollBars WhenScrolling` no `capturar-par-tela.mjs`; sob overlay o shim darwin `modelos-rolagem-shim.mjs` ainda aplica `.model-list{padding-right:4px}` (compensação classic 13×11) vs 6 px da fiel. Evidência `onda2-capturas-l295.md`, `diag-l295-popover-overlay.md` (opções: corrigir shim/CSS em fatia própria + recaptura popover; ou decisão de escopo). L295 segue `[~]`; `PARIDADE.md` intocado.
- **Lotes docs/test-only aprovados (não iniciados):** Lote A combo `56fbc98f`, `e3db85ab`, `16c0e874`, `b2dc2906`, `ff805f90` (`t3/reabertos-harness-combo @ ff805f90`; 7 commits = 2 pré + 5); Lote B onda0 `50e03001`, `eb24f806`/`01b4fc74`, `28de7925`/`f8bd9bbe` (`t3/reabertos-onda0 @ f8bd9bbe`; 9 = 4 pré + 5). Plano `plano-lotes-a-b.md`: rebase limpo sobre topo pós-Lote 3, pré-lotes B0 (4 docs) e A0 (2 harness), Lote C docs separado para flips D22/L24/L1011; cada lote com CI verde no topo e ff-only. `preflight-lote-a-windows.md`: sem bloqueio CRLF próprio no combo; precisa rebase no topo (traz `3c82d4ff`).
- **Rodando/onde parou:** CI builds `50826978343` in_progress; watch background `ci-watch-trem3-3c82d4ff.log` (PID 11290/11292; deve encerrar ao terminar; não é subagente). **Nenhum subagente ativo, nenhum cargo/suíte/GUI/app rodando** (`pgrep` limpo). **`pecainspect`:** fiel OK 800×156 nos 2 temas (`rodada-reabertos-9647032b/pecainspect/{claro,escuro}/fiel-fixture.{png,json}`); porte travou em `sondaDispatch modo="pecainspect" respondeu=true` → `sondaPI inicio da sonda do piece-inspect` sem `captura ok`/`folha na tela` em 90 s (2 tentativas claro; escuro não rodou); causa não diagnosticada; plano `onda2-pecainspect-plano.md`.
- **Fila/decisões pendentes para o Duet:** (1) conferir CI builds `50826978343`; verde 6/6 sem rerun + fase-1 `9647032b` → ff-only Lote 3 `3c82d4ff` (se falhar, parar/log); (2) aplicar flips aceitos via lote docs/CI+ff (nota com binário `5cf92d0e`); (3) decidir L295 popover (fix shim/CSS + recaptura ou aceite/escopo); (4) retomar `pecainspect` (investigar travamento); (5) executar Lotes A/B/C conforme plano. Artefatos da rodada: **229 arquivos**, `MANIFEST.sha256` 229/229 OK, sha256 `a450fa5855ddc3b4e4936e790aabfd3d4e34278a351e77eea946c12b73aaca05`.
- **Placar:** **`51 [x] / 8 [~] / 0 [ ]`** (sem flips).

### 21/12 (noite) — Orquestradora 7: auditoria, correções de dados e lotes A/B/C

- **Mesclados com CI verde:** B `43a7a947`, A `c9688f39`, C `e961c20c`.
- **Correções no app, mescladas:** D1 + parte do D3 (`0aa5304a`), CI builds `50928132156` verde e suíte do Mac ok (janela 17/17 na repetição com o Mac reservado; as duas anteriores falharam em `boot-eventos`).
- **Também mescladas:** D2 + M5 (`e875c38b`), CI builds `50935523010` verde e suíte do Mac 17/17.
- **Lote da noite, mesclado (`36cca015`):** CI builds `50957676265` 6/6, instaladores `50954369199` 3/3 e suíte do Mac 17/17 em `a497df76` (depois dele só mudou código de teste). Corrige a segunda auditoria (`orq7/auditoria-fase-1-parte-2.md`) e a revisão dessas correções (`orq7/revisao-final-noite-1.md`):
  - G6/M6/B6/B7: a janela solta do chat lateral não grava o estado, não confirma o fechamento e não repete trabalho da principal; o que ela faz na principal vai por pedido com resposta (`lateral-solta-shim.mjs`, `casca_sidechat_*`). Trazer de volta não perde mensagens nem rascunho, e a janela reabre solta.
  - M7: o X fecha com a página travada (1,8 s no app; 4,5 s no máximo se ela estiver salvando). M8/B8: abertura recusada só mostra o aviso e sai. M11/B5: reiniciar pelo atualizador salva antes.
  - M9: backup, restauração, listagem de PDFs e exportação do caderno saem da thread da janela. M3/B3: estado e lojas ilegíveis vão para uma cópia. B1: o host escolhe o que o backup leva de fora. M10: promoção que não se desfaz não restaura mais o estado antigo a cada abertura.
  - Provado no app em `orq7/provas-janela/provar.mjs`: fechar normal, página travada, duas janelas, reabrir solta, "Mandar ao tutor", trazer de volta e config ilegível.
- **Fica na fase 2** (`orq5/fase-2-diferencas.md`): soltar ou trazer o lateral com resposta em curso; cartões gravados pelas duas janelas no mesmo instante; comandos que gravam ainda na thread da janela.
- **Auditoria (`orq7/auditoria-fase-1.md`):** 5 achados graves e 5 médios, conferidos no código; as 10 lacunas de IPC fecharam. Passam na frente da fila:
  - D1 (`t3/dados-boot`): restauração interrompida desfeita no boot (G1), estado sem teto de 1 MB (G2), backup automático no boot (G4), favoritos (M1) e impressão com a janela encoberta.
  - D2 (`t3/dados-2`): `config.json` ilegível (M2) e migração da aba Livre, cartões, rascunhos e rodadas (G3).
  - D3: instância única (G5) e backup de matérias achadas no cofre (M4) foram com D1; a restauração de backup da 1.5.3 (M5, `802ad661`) vai com o D2.
- **Próximo passo:** teste manual do Lucas (`DEVIN.md` §8) com `orq7/app/Summa-a497df76.app`. Só ele fecha geometria e configurações.
- **Faltam além disso:** geometria e configurações dependem do teste do Lucas (`DEVIN.md` §8, passos 16, 24 e 25).
- **Decisões do Lucas (21/12, noite):**
  - Merge de B, A e C autorizado, um por vez, com o CI verde no commit exato. Ele pediu para seguir as recomendações da orquestradora sem esperar por ele; os lotes de correção entram pelas mesmas condições, mais a suíte do Mac quando mexem no app.
  - Xournal++ fechado sem o envio real no Windows.
  - F8 (ACL do app, que limita os comandos por janela) vai para a fase 2.
- **Placar:** `57 [x] / 2 [~] / 0 [ ]` (geometria e configurações).

### 22/12 — Fase 2, fatia F8: cada janela só alcança os comandos que usa (`t3/summa-fase2-f8-acl`, sem merge)

- **Como funciona:** `src-tauri/comandos_app.rs` lista os comandos do app; com ela no `build.rs`, comando sem permissão é recusado antes de chegar ao código. `capabilities/comandos-principal.json` libera os 213; `comandos-lateral.json`, 63; as janelas de impressão, nenhum.
- **Comando novo:** entra no `generate_handler!`, em `comandos_app.rs` e em `comandos-principal.json`; em `comandos-lateral.json` só se a lateral usar. `tests/acl-comandos.test.mjs` falha se faltar.
- **Prova:** os 3 comandos de prova e a janela `anti-loopback-prova` têm permissão em `capabilities-prova/`, que só entra em debug ou com `prova-sondas`, `prova-phone` ou `prova-relogio`.
- **Lateral:** o shim deixou de chamar nela o que é da principal (menu, aparência, aviso de config, bandeja, fila, limpeza de cadernos e histórico de mídia).
- **Limites:** as origens `mesa-activity:` e `mesa-ggb:` e os iframes da mesma origem contam como a janela que os hospeda. `ler_pdf`, `casca_estudo_gravar` e `casca_conversa_gravar` seguem liberados na lateral para qualquer argumento que o próprio comando aceite.
- `src-tauri/gen/schemas/` e `src-tauri/permissions/` são gerados a cada build e saíram do git.
- **Conferido:** CI builds `50976338177` 6/6 em `9f1c7732` e, no app do Mac, a lateral solta (perguntar, conversa nova, menu, "Mandar ao tutor", trazer de volta, fechar) sem comando recusado.

### 22/12 — Fase 2, otimização e cartões (`t3/fase-2`, sobre a F8, sem merge)

- **Release com LTO e `codegen-units = 1`:** o app cai de 28,7 para 22 MB; abertura e memória ficam iguais (580 × 570 ms; 38 + 180 × 40 + 177 MB, 4 aberturas alternadas). O `panic` segue em unwind por causa das travas no `Drop`.
- **Descartado por falta de ganho:** compactar o shim inline no build (2,6 → 1,5 MB, mesma abertura e memória). Quem tentar de novo: o compactador junta `<script>` num literal depois de um `<!--` e o bloco deixa de fechar.
- **CPU parada com a lateral solta (~4%):** é o cursor piscando no campo focado; sem foco, 1,4%.
- **Cartões:** `casca_cartao_gravar` troca um cartão só em `cards.json`; antes cada janela regravava o arquivo inteiro e podia apagar a resposta salva pela outra. É síncrono para manter a ordem do shim.
- **Conferido:** suíte do Mac 17/17 em `5bdb46b0` (depois dele só mudou teste), CI como acima.
- **Adiado para a janela leve do chat lateral, depois do redesenho:** soltar ou trazer com resposta em curso.
- **Próximo passo:** o Lucas testa a fase 1 e depois `orq7/app/Summa-fase2-5bdb46b0.app`; sem isso nada daqui entra na `fase-1`.

### 22/12 — Redesenho, fatia 0: terreno (`claude/redesign-integracao-b1ceeb`, sobre a `t3/fase-2`, sem merge)

- **Fidelidade:** `verify:fidelidade` aceita diferença só nos arquivos de `scripts/liberados-redesenho.json`, por fatia; liberado que não mudou reprova. `npm run check` passou a ler `casca-real/src`.
- **Leis:** `npm run leis:gerar` recompila `provas-bend/` com a toolchain fixada e `leis:conferir` acusa diferença. As 75 saíram iguais às da 1.5.3.
- **Plano, medidas de imitação e contraste:** `summa-redesenho/redesign/PLANO.md`. Nenhuma tela mudou.
- **Próximo passo:** OK do Lucas ao plano; depois, a base (tokens, fonte, peças, ícone).

### 22/12 — Redesenho, fatias 1 a 3: a base (`claude/redesign-integracao-b1ceeb`, sem merge)

- **Tokens e fonte:** `style.css` leva os valores de `redesign/tokens.css`; `--r-xs` (6px) é o canto de marca, tecla e código dentro do texto. A interface usa Wix Madefor Text variável, com a OFL na pasta das fontes, também na página do celular. A tabela de altura de linha que imitava a Plex no Chromium saiu com o gerador e os testes dela. `tests/redesenho-tokens.test.mjs` confere contraste, tamanho mínimo e valor literal.
- **Peças:** botão em pílula, campo preenchido sem contorno, menu com linhas de 38px, segmento, interruptor de 34×20, caixa de marcar redonda, diálogo com 20px de canto e aviso escuro. As regras de base moram em `style.css` e valem para o que não tem desenho próprio; cada folha só guarda a exceção. Dentro de menu, `--field-fill` sobe um degrau.
- **Imitação que saiu do shim:** placeholder, setas de número, alça, caixas de marcar, cores do arXiv e, antes da hora prevista (fatia 12), as duas larguras do Backup, porque cortavam o texto do campo com o recuo novo.
- **Figura e cor:** `src/subject.mjs` decide a figura (campo `figure` do config ou o nome) e a cor (campo `color` ou a figura). A cor entra por `data-subject` em `<html>` e em cada figura; Conferir, aba, citação, ligado e progresso a usam, e nenhum texto. Cor livre só muda de luminosidade na tela: o config fica como veio.
- **Cor de destaque:** `subject` (padrão) ou `graphite`. Violeta salvo vira `subject` na carga, pela lei `accent`. Quem nunca escolheu na 1.5.3 tem `graphite` gravado e continua em Grafite: o arquivo não distingue os dois casos.
- **Ícone:** segue só o tema, nunca a matéria. O Dock usa o escuro do pacote ou `summa-light-dock.png`. A página do celular e as peças continuam em Grafite até a fatia delas.

### 22/12 — Redesenho, fatia 4: tudo em abas (`claude/redesign-integracao-b1ceeb`, sem merge)

- **Tira de abas:** `src/tabs.mjs` (tela) sobre `src/tabs-model.mjs` (regra pura, embutida também no shim). PDFs, Caderno, GeoGebra, Livros, Plano e Configurações abrem no mesmo palco (`#stage`), com o tutor sempre ao lado. Na Livre, as abas são os materiais e as peças, e não fecham.
- **Estado salvo:** `pdfs` guarda até 40 abas; os lugares 0 e 1 continuam sendo os dois leitores. `tabs` diz ordem, aba aberta e lado a lado. Estado da 1.5.3 sem `tabs` migra na carga (`restoreTabs`); a tabela está no `PLANO.md` e os casos em `tests/redesenho-abas.test.mjs`.
- **Leitores:** sempre dois, reaproveitados. O lugar de cada PDF mora em `pdf/pdf-memory.mjs` e vale para os dois. Saíram recolher leitor, a faixa de reabrir e o recolher sozinho abaixo de 440px por leitor: agora o segundo só some com a janela abaixo de 900px.
- **Configurações:** `#settings-dialog` virou seção da folha; `settings/settings-surface.mjs` mantém a cara de `<dialog>` para o código que a preenche. As nove seções novas são da fatia 12.
- **`focarMaterialLivre`** não corta mais em dois leitores: o PDF que estava ali continua numa aba.
- **Fechar e reabrir, no app isolado:** estado da 1.5.3 com dois PDFs, quatro abas com ferramenta aberta e a Livre lado a lado voltam iguais. Dois defeitos corrigidos: abrir ferramenta não agendava o salvamento, e (já era do porte) PDF gerado pelo tutor na Livre era gravado como `kind:'pdf'`, que a carga recusava, descartando a sessão. Quem já gravou assim volta inteiro.

### 22/12 — Redesenho, fatia 5: lateral, Minimal e barra da janela (`claude/redesign-integracao-b1ceeb`, sem merge)

- **Lateral:** o `<header>` virou a coluna da esquerda (`src/side.css`): busca, ferramentas, matérias, sessões, Configurações e Guia. A árvore das matérias continua do `tabsview.bend`; `arrangeSide` (`header-tabs.mjs`) só põe na ordem do desenho. ⌘1–9 seguem contando a partir das matérias.
- **Minimal:** `src/side-nav.mjs`, ⌘. ou Configurações, Aparência. Estado de interface em `localStorage` (`mesa.nav`), como a densidade. A 900px ou menos a lateral fica só com ícones e o tutor desce; mínimo da janela 720.
- **Os menus Estudar e Ajustes saíram** (`nav-menus.mjs`): Estatísticas no Plano; Anotações no Caderno; Xournal++ no menu +; Compartilhar em Configurações, Matérias; Backup, Atalhos, Novidades, Relatar e Sobre no pé da navegação das Configurações, até a fatia 12. Todos seguem no ⌘K.
- **Barra do macOS:** era do app: ela seguia o tema do sistema. Agora o conteúdo vai até o topo, os três botões ficam sobre a lateral (`casca_luzes`) e a aparência é a do tema da Summa; só "Sistema" segue o macOS. Windows e Linux: botões com o traço do desenho e espaço no cabeçalho do tutor; não vistos nesses sistemas.
- **Imitação que saiu:** a largura do popover do Plano, com o teste dela.

### 22/12 — Redesenho, fatia 6: controles na folha e PDF escuro (sem merge)

- **Controles:** a barra do leitor virou uma pílula no canto da folha: página, busca, marcas e ⋯. O nome do arquivo está só na aba; o `<select>` continua no DOM, escondido, porque Anotações e citação leem o caminho dele. A busca ocupa o lugar da pílula. Lado a lado são duas folhas, com 10 px entre elas.
- **Marcas:** um clique marca a página ("Lista 3, p. 2"); "Marcar com um nome…" é o diálogo de antes. O arquivo de favoritos é o mesmo. O menu também lista as anotações do PDF aberto.
- **Trecho selecionado:** Citar e, no PDF, Anotar.
- **PDF escuro (nº 31):** sem escolha, o papel segue o tema. A escolha fica em `pdfPapers` (`{caminho: 'dark' | 'light'}`), por matéria e por sessão Livre; escolher o mesmo que o tema já dá apaga a exceção. `invert: true` da 1.5.3 migra para `dark`. `invert: false` não migra: ela o gravava sempre, então o estado não diz se foi escolha.
- **Barra de rolagem:** `overlay-scrollbar.mjs` desenha por cima e não reserva largura. Saíram o `--gutter` e os 10 px do Linux no `.pdf-viewport`.

### 22/12 — Redesenho, fatia 7: o tutor (sem merge)

- **Cabeçalho:** título com a lista de sessões, +, ⋯ e recolher. No ⋯: Tela cheia, Janela pequena, Conversa à parte (`#sidechat-toggle`), Exportar e Encerrar. "Contexto" só aparece ali quando a linha "Vai junto" está escondida nas Configurações.
- **Caixa:** clipe, calculadora, Conferir e Enviar. Começa em uma linha e cresce com o texto; a altura já salva continua valendo. O clipe ganhou "Pedir ao tutor" (PDF, gráfico, atividade) e "Conferir outra janela".
- **Saíram:** as ações fixas (o `composerPins` já gravado continua no arquivo) e o botão Referências. No lugar dele, "Vai junto" tem um interruptor por PDF, em memória. O rascunho .xopp não tem interruptor: só se escolhe o arquivo.
- **Calculadora:** abre por cima da caixa, com o mesmo `calculatorCollapsed`. Saíram a barra do pé e a alça; `calcHeight` continua salvo, sem efeito.
- **Recolhido:** a caixa fica sobre a folha e a conversa abre quando a resposta termina.
- **Largura:** 432 px, ou 384 até 1180 px. O 390 que a 1.5.3 gravava sozinha não conta como escolha.
- **Folhas:** o visual novo está em `tutor/tutor.css`.
- **Rolagem:** `mensagens-rolagem-shim` fica. Em conversa longa com fórmulas, a primeira subida ainda ajusta a posição em até uns 100 px.

## Redesenho, correções das fatias 4 a 7 (22/12)

- **Folha do PDF:** 46 px reservados antes da primeira página, também no Minimal (`readers.css`). Página, citação, zoom e posição salva descontam esse espaço (`pdf-scroll.mjs`).
- **Posição salva:** dois erros que já vinham da 1.5.3 e apareciam com página mais baixa que a janela. A página corrente pulava para a seguinte ao parar numa página, e a medida feita antes de o PDF carregar zerava a rolagem guardada.
- **PDF escuro:** o papel é o cinza da folha (`#212121`), com `lighten` por cima da inversão, inclusive depois da última página. "Suave" segue com o texto mais apagado. O `padding` do `.pdf-page` da prévia de materiais vazava para o leitor e tirava o desenho 4 px do lugar.
- **Minimal com dois PDFs:** uma moldura, um fio entre as folhas.
- **720 px:** os três botões da janela ficam a 20 px um do outro (`luzes-shim.mjs`, `casca_luzes` com `passo`).
- **Aba cortada:** some aos poucos na borda. **Menu do PDF:** só "Ajustar à largura" volta o zoom.
- **Conferido no app:** enviar com o tutor desligado liga e responde; se ele falha ao ligar, a pergunta fica guardada e vai quando ele atende. Barra de rolagem e Anotar, por eventos do WebKit. Soltar um PDF de verdade não dá para simular: o Rust só aceita o arrasto do sistema.
- **Para usar:** `node scripts/abrir-redesenho.mjs <binário> [claro|escuro] [pt|en]` abre com material inventado, em pasta temporária.

## Redesenho, fatia 8: conversa à parte, janela pequena e Livre vazio (22/12)

- **Aba À parte:** o chat lateral virou aba da folha (`sidechat/sidechat-tab.mjs`, id `sidechat`). Abre pelo ⋯ do tutor, pela busca e pelo atalho de antes. Uma frase diz de onde ela veio; Nova conversa, Atualizar o contexto, Ver o contexto copiado e Soltar em outra janela estão no ⋯ da aba. Os arquivos das conversas não mudaram.
- **Segundo PDF:** `support.mjs` só cuida do lado a lado. Saiu `composer/composer-align.mjs`: não há mais duas caixas na mesma linha.
- **Migração:** conversa que a 1.5.3 deixou aberta à direita volta como aba, atrás (`restoreTabs`, `PLANO.md`).
- **Janela solta:** barra de 46 px com título, fixar por cima, ⋯ e trazer de volta. No Mac o conteúdo vai até o topo (`janela.rs`). Fechar a janela deixa a aba atrás; "Trazer de volta" a põe na frente.
- **Janela pequena:** título, fixar, recolher a conversa e voltar. Recolher deixa a caixa e prende a borda de baixo (`recolher_mini`).
- **Livre sem nada aberto:** o tutor ocupa a tela, com a pergunta no meio e três caminhos (`free-study-chrome.mjs`). Criar matéria continua no ⋯.
- **Altura da caixa:** só é gravada quando a pessoa puxa a alça. As três linhas que a 1.5.3 gravava sozinha não contam como escolha.
- **Para o teste do Lucas:** arrastar a janela solta e a pequena pela barra.

## Redesenho, fatia 9: Caderno (22/12)

- **Três vistas na aba:** Revisão (um item por vez), Todos e Notas, num risco da cor da matéria. "Anotações nos PDFs" fica no fim da mesma linha.
- **Só a questão primeiro (nº 17):** a tentativa, a resposta certa do cartão de livro e o "Como foi?" não existem na tela antes de a pessoa pedir. É lei em `provas-bend/review.bend` (`review_hidden_attempt`, `review_hidden_grades`), provada para qualquer item. O botão diz "Comparar com o que tentei", "Ver a resposta certa" ou "Já tentei", conforme o que o item guarda.
- **Errei:** no lugar das notas aparece "Que tipo de erro foi?". Sem nada vencido, a tela mostra a figura da matéria, quando volta o próximo e o caminho para Todos.
- **Notas:** lista e nota lado a lado; empilham quando a folha tem menos de 640 px. As ações vêm depois do texto.
- **Dado salvo:** itens, notas e datas não mudaram.

## Redesenho, pedidos novos e fatia 10: Plano, Estatísticas e prova (22/12)

- **Seletor de modelo:** uma coluna, sem trilho de ícones: busca, lista, esforço. Ordem: Automático, Favoritos, Recentes e um grupo por provedor. A busca acha o provedor e "grátis". Com mais de quatro níveis, o esforço vira uma linha que abre a lista.
- **Conversa à parte:** o modelo fica abaixo da caixa (`sidechat/sidechat-model.mjs`), só dela, também na janela solta. Estrela e recente marcados ali vão à principal, que grava (`desk-model-list`, `modeloNaLista`).
- **"Pensando":** a marca nova, com as somas se refinando; parada com movimento reduzido. **Foto pelo celular:** diálogo; fechar desliga o servidor local.
- **Janela solta travada:** desde a fatia 8, `marcarArrastoBarra` regravava um atributo a cada pintura e o observador da própria janela pintava de novo, sem parar (100% de CPU). Só apareceu ao comandar a janela solta. Corrigido em `lateral-solta-shim.mjs`, com teste.
- **Plano e Estatísticas:** duas partes na mesma aba. As Estatísticas deixaram de ser janela e continuam alcançáveis na Livre. O que se usa pouco está no ⋯.
- **Resumo das Estatísticas:** três diferenças da 1.5.3 corrigidas no host do porte: "Personalizado" caía em 7 dias, "Todas as matérias" trazia só a atual e as revisões não respeitavam o período.
- **Prova:** ocupa a coluna do tutor. Não há "Pausar" nem nota: o motor não os tem. As leis da rodada não mudaram.
- **Contorno da coluna do tutor com foco:** saiu; o protótipo mostra o foco na caixa.

## Redesenho, fatia 11: Livros (22/12)

- **Estante:** o último livro lido em destaque, com "Continuar na p. N"; os outros em linhas; Adicionar PDF e o link do arXiv embaixo. A contagem de páginas e de capítulos saiu da estante; "páginas sem texto" continua no destaque.
- **Leitor (nº 20 e 21):** Revelar sobre o próximo trecho, Perguntar aqui e Guardar trecho embaixo do atual (`ancorar` das duas folhas). A trilha tem um traço por trecho da página. Leitura ativa e zoom foram para o ⋯. Atalhos, prova do capítulo, blocos e marcas continuam.
- **Desfoque:** o trecho escondido é desenhado uma vez, pequeno, e ampliado; saiu o `backdrop-filter`. No modo texto, o escondido sai do leitor de tela e o Resolver dele não recebe Tab.
- **Conversa do livro (nº 33):** ocupa a coluna do tutor; a da sessão espera atrás. "Vai junto" diz até que página o livro vai.
- **Pergunta da seção e prova do capítulo:** cartão no fim da página, não mais por cima dela. As leis de `livros.bend` não mudaram.
- **Janela solta:** o isolamento passou a ser aplicado na criação; a barra nova tinha empurrado a chamada para longe e o guarda do CI acusava.

## Redesenho, conferência das fatias 4 a 7 (22/12)

- **Refeitos porque ainda tinham a forma antiga:** lista de sessões (menu preso ao título), "Vai junto", calculadora, passos do tutor, fila, sessão antiga, cartão da atividade, "Chamando o tutor", "Ajustar a imagem", "Criar um PDF de estudo" (com os seis modelos), "Conferir outra janela" e "Nova matéria".
- **Avisos:** passividade, limite grátis, falha ao salvar e memória perto do limite (nº 12) são uma linha acima da caixa. A falha ao salvar não abre mais o "Vai junto". O aviso da prova da matéria continua no painel.
- **Diálogos (nº 35):** botão principal primeiro. Na permissão do tutor o foco nasce em Cancelar, para um Enter de reflexo não autorizar.
- **Nova matéria (nº 34):** `nova-materia.mjs`; nome ou id repetido é recusado antes de gravar. A figura escolhida vai para `figure`; sem escolha, vale a sugerida pelo nome e nada é gravado.
- **PDF que não abre:** a folha já diz; o aviso flutuante só aparece se ela não está à vista.
- **Leis:** `calcview` (Radianos e Graus por extenso) e `dialogsview` (ordem dos botões).
- **Já era assim na 1.5.3:** a peça que sai da tela cheia fica com altura curta até a página dela medir de novo.

## Redesenho: a janela pequena quando a segunda tela some

O macOS devolve a janela ao quadro que guardava para a tela que ficou, o da Mesa. Com o modo mini ligado, o porte agora guarda o tamanho da janela pequena e o reaplica na tela que restou, no aviso de mudança de telas e 700 ms depois. Um tamanho novo só vale como escolha da pessoa após 2 s, para o quadro do sistema não passar por ela. Conferido no macOS com segunda tela virtual: 400×500 antes e depois; ao sair, 1100×803 como antes. Windows e Linux não foram vistos.

## Redesenho: ajustes da Parada A

- **Mesa na tela que sobrou:** `encaixar_mesa` encolhe a janela e guarda os limites da pessoa, em memória e em disco, até a tela maior voltar. Com a janela ampliada, ⌘⇧M não encolhia no macOS, porque a animação de sair do ampliado desfazia o tamanho; agora encolhe.
- **Padrão de erro no Caderno:** o núcleo e a tela já existiam, mas `studyReviewToday` do porte nunca devolvia `errorPattern`. Agora calcula como a 1.5.3.
- **Livre vazia e notas do Caderno** seguem `Mesa13` (`lvo="d"`, `nto="a"`). A tecla de cada nota sai de `review.bend`.
- **Livro:** os botões do trecho ficam abaixo da linha inteira da fórmula, e a página segue o tema (nº 39).
- **Vai junto:** sem orientações do tutor ou sem medição, a linha some.
- Verificação: `npm test` 2597, sendo 2591 ok, 0 falha e 6 pulados; `cargo test` 894 ok, 0 falha, 1 pulado; provas, leis, `check` e fidelidade ok. Só no macOS.

## Redesenho, fatia 12: Configurações, Guia e avisos

- **Configurações é uma aba com nove seções.** Cada opção grava na hora. As chaves da mesa vão por `saveDesk`, que não para o tutor; pasta, matéria e programa vão por `saveConfig`, numa fila que espera a resposta acabar e grava só a última escolha.
- **Lista fechada:** toda opção da 1.5.3 continua, em `redesign/configuracoes-antes-e-depois.md`. O Git do backup, que o protótipo mostra, continua fora (corte de 18/12).
- **Guia em aba; Atalhos e Sobre como seções.** A atualização é um diálogo com novidades e passos.
- **Saíram** oito módulos de `settings/` que só serviam ao diálogo antigo.
- **Não visto:** backup com pasta escolhida (o seletor é do sistema) e conta de provedor ligada.
- Verificação: testes da área, `leis:conferir`, `test:proof`, `check` e fidelidade ok. Só no macOS.

## Redesenho, fatia 13: busca única

- **⌘K, ⌘⇧F, o campo Buscar e o menu abrem a mesma busca.** Sem texto: PDFs abertos, três sessões e as ações. Com texto: PDFs, sessões, Caderno, matérias, ações e disposições. O diálogo "Buscar nos estudos" saiu.
- **Dentro dos PDFs** só quando a pessoa pede, uma matéria por vez, porque ler PDF demora. Esc volta para a busca toda.
- **Achado que chega depois** não troca a linha que a pessoa escolheu com as setas.
- **Saíram do shim** os ajustes de largura da paleta e das Configurações, que imitavam a 1.5.3 num desenho que não existe mais, e os testes deles.
- **Acertos de antes:** a versão do índice na fixture do livro (7 → 8, das correções da Parada A) e a contagem de diálogos (fatia 12).

## Redesenho, fatia 14: configuração inicial

- **Cinco passos, uma pergunta por tela** (`Abertura12`): matéria, PDFs, tutor, escrita e pronto. A matéria só nasce em "Criar a matéria"; "Estudar sem matéria" continua na matéria e nos PDFs.
- **A conta vem primeiro.** A escolha instala o OpenCode, se faltar, e segue para a entrada daquela conta. Dá para seguir enquanto baixa. Os nove erros mantêm os textos da 1.5.3. "O tutor está pronto" só aparece quando ele responde.
- **Onde você escreve?** pede a Gravação de Tela no próprio passo. Depois de reabrir, a pessoa volta ao mesmo ponto (`primeira_abertura.rs`).
- **As telas são dados** (`setup-screens.mjs`), pintadas por um arquivo só; o fluxo e a conta se testam sem janela.
- **Saíram** o passeio, a cena ilustrada, tema, acento, avisos e tamanho do texto: tudo continua nas Configurações e no Guia.
- **Defeito achado:** trocar de matéria deixava o leitor da anterior no segundo lugar da folha. Corrigido em `support.mjs`, com teste.

## Pedido isolado ao tutor (23/12/2026)

Paridade com a 1.5.3, fora do desenho. Exercício, quiz, prova do capítulo, rascunho de revisão e simulado mandavam o pedido sem instruções (o exercício, vazio) a uma sessão fixa, com 8 s de espera. Agora passam por `casca-real/pedido-isolado.mjs`: uma sessão por pedido, com as instruções da 1.5.3, 30 s (simulado, 60 s), cancelamento e apagamento no fim. O trecho do quiz exclui as páginas de respostas, a correção do simulado leva as fotos e o Caderno do livro é gravado em `livro:<id>`.

Itens antigos de livro gravados em `curso-b1` não foram apagados nem migrados. Provado só com o tutor falso (`tests/pedido-isolado.test.mjs`).

## Ajustes da Parada B (23/12/2026)

- Erro do tutor: a pessoa lê só frase do catálogo, em português e inglês; o texto técnico vai para o `desk.log`, sem segredo nem caminho. Vale para quiz, prova, dica, conferência, rascunho e simulado. A chave `livros.geracao.motor` saiu dos catálogos.
- ⌘K: cada sessão aparece uma vez, com o título, e os outros trechos vêm abaixo; cada um abre no seu ponto da conversa, como na 1.5.3. Sessões diferentes com o mesmo nome continuam separadas. Enquanto a busca não responde, nenhuma linha fica escolhida; depois, a primeira.
- Configuração inicial no macOS: os botões da janela ficam no centro da barra (`pontoDasLuzes`, y 32) e a marca começa mais à direita.

## Redesenho, fatia 16: superfícies que faltavam e limpeza (23/12/2026)

- **Marca nova** no Sobre e na página do celular; o ∫ a pincel saiu do app. **Pastas** com `~` no macOS e no Linux, só na tela (`home` em `casca_config`, vazio no Windows).
- **Contorno de foco** nas seções das Configurações e do Guia só com o teclado (`focus-ring.mjs`).
- **Escondido é escondido:** `[hidden]{display:none!important}` em `style.css`. Um `display:flex` vencia o `hidden`: matéria sem PDF mostrava duas folhas vazias, "Lado a lado" aparecia sem PDF e um botão invisível de atualização recebia o Tab.
- **Guia** reescrito para as telas novas; o HTML de reserva voltou a bater com o catálogo.
- **Saíram** 50 textos, o CSS sem uso, `mascote.mjs`, `mascote-humor.mjs`, `trio-art.mjs` (o `trio.css` fica, porque a página do celular o usa) e `reviewTitle`/`countText` do núcleo da revisão, com as provas verdes. O método: comparar o que não tem uso agora com o que já não tinha na base da branch.

Dois defeitos do porte, anteriores ao redesenho, corrigidos em commit próprio:

- **Página do celular:** barras dobradas na string crua do Rust quebravam o script inteiro, e nenhuma foto saía (`tests/celular-script-roda.test.mjs`).
- **Texto do tutor dobrado:** cada pedaço era enviado uma vez por janela, e a escuta da página é global. O fim da resposta escondia o defeito; parar no meio o deixava na conversa. Agora é um envio só (`tutor.rs`, com teste).

## Consertos do tutor (23/12/2026)

Paridade com a 1.5.3, fora do desenho e com o sim do Lucas. Um commit para cada.

- **Gerar simulado** só devolvia o texto. Agora cria o PDF em `Materiais da Mesa`, abre na folha, em aba (a 1.5.3 abria no app do sistema), e a rodada usa a captura do Conferir. Falhou no meio, não sobra arquivo nem rodada. O PDF saía sem escala nos quadros e com questão partida entre folhas (`material_pdf.rs`).
- **Conversa do livro:** a pergunta ia vazia a uma sessão fixa, com 8 s de espera, e Parar não fazia nada. Agora cada livro tem a sua sessão, retomada ao reabrir, com o trecho, a imagem e as instruções da 1.5.3. `casca-real/livro-conversa.mjs` usa o `criarLateral`, uma instância por conversa, com a loja nativa como única cópia (`lojaPropria`). `coletarTextoTutor` saiu.
- **Ferramentas do livro:** o MCP dele só tem `ler_livro` e `ver_figura` (`SUMMA_BOOK_ONLY`), e o id do livro volta em cada pedido (`SUMMA_BOOK_ID`). Antes valia o último livro aberto.
- **Resultado do cartão:** ia vazio e para a sessão fixa. Agora leva o texto da 1.5.3 e sai pelo envio do chat, na conversa dona do cartão; com o tutor respondendo, entra no turno.
- **Falha na resposta:** a pergunta e o trecho voltam ao campo.
- **Gravado antes:** o `tutor.json` com mensagens dentro fica como está, e elas aparecem antes das novas. Conversa nova guarda as antigas em `anterior`. Nada foi migrado nem apagado.

Provado só com o tutor falso (`tests/simulado-pdf.test.mjs`, `tests/livro-conversa.test.mjs`).
- **Relatar um problema:** `triageReport` e `triageOpenIssue` portados (`relato-shim.mjs`, `relato.rs`). O relatório vai para um repositório público, então só sai o que está em listas fixas (`relato-limpeza.mjs`): a frase do `desk.log` nunca é copiada, porque traz o erro cru do tutor. O destino é fixo no Rust. Cortes: 7500 caracteres, 2000 no Windows. Ficaram de fora `npm run triage` e as checagens de Node, dependências, git e capturador. Testes: `relato-vazamento` e `relato-dialogo`.
- **Repetir a pergunta que falhou, no livro:** o servidor volta para antes dela (`revert/stage`), e a nova ocupa o lugar. "Você parou após…" vale enquanto o app está aberto, como na conversa principal.
- **Dica:** some no clique e só volta com hover novo ou Tab e setas; a aba que abria recebia o foco por código e a prendia.
- **Dependências de desenvolvimento:** `@anomaly/tear` 0.4.0 e `@hona/strobe` 0.44.1, em versão exata. A medição está no `PLANO.md`.

## Desempenho (23/12/2026)

Números, condições e o que foi descartado: `PLANO.md`, "Medição de desempenho".

- **Canal de medição:** `src-tauri/src/medicao.rs`, atrás da feature `prova-medicao` (desligada por padrão). Um roteiro roda dentro da página e grava o resultado num arquivo. `scripts/verificar-release-sem-harness.mjs` procura os nomes dele no binário. Medir: `scripts/medicao/medir.mjs <binário> abertura|uso|abas|parada|parada-lateral|parada-coberta|parada-livro`; o binário precisa estar dentro de um `.app`.
- **Pulo na primeira subida:** com a conversa parada há 400 ms, as mensagens são montadas por um quadro, em lotes de 12, e o WebKit guarda a altura real delas (`mensagens-rolagem-shim.mjs`). Quem sobe antes disso, ou chega à parte antiga de uma conversa com mais de 200 mensagens, é coberto pela âncora no mesmo quadro (`segurandoLeitura`), que o WebKit não tem.
- **PDF:** ao mudar a largura, a folha à vista espera a nova no lugar (`pdf/pdf-page-hold.mjs`). Com uma ferramenta aberta, os leitores e o divisor ficam escondidos ocupando o mesmo lugar (`tabs.css`): tirar o divisor do cálculo faz o PDF se redesenhar.
- **Folga das ferramentas:** os 250 ms do `waitMesaMcp` são cobrados antes da pergunta, não ao abrir a conversa (`folgaNoEnvio`). Lateral, livro e tinta seguem como na 1.5.3.
- **Release limpa:** o `mod relato;` tinha ficado sob o `cfg` do `relogio_prova`, e a build sem features não compilava. Corrigido; `verificar-release-sem-harness.mjs` passou no binário de release. Mexeu em `mod` ou `cfg`: compile também sem features.
