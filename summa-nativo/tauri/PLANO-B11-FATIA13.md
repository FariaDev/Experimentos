# Plano B.11 fatia 13 — B1–B4, pdfSplit, janela solta, foto livre e script da fatia 9

Especificação somente-leitura para a fatia 13 do porte Tauri da Summa
(branch `summa-nativo/fase-1`). Origem: revisão somente-leitura da fatia 10
(`REVISAO-B11-FATIA10.md`, achados B1–B4 e observações O1/O2/O3/C3) e revisão
do Duet 16:25 UTC (pdfSplit de produção e tamanho da janela solta).

Bases comparadas, com `arquivo:linha` dos dois lados:

- Fiel 1.5.3 em `/tmp/summa-nativo-ref` (somente leitura). Caminhos abaixo
  relativos a essa raiz, salvo indicação contrária.
- Porte no worktree, caminhos relativos a `summa-nativo/tauri/`.

Cada seção traz: comportamento fiel, comportamento atual do porte, mudança
necessária e teste/prova que fecha.

## Divergências entre as premissas do encargo e o código real

Conferidas por leitura direta; valem para toda a fatia:

1. **400×803 não é constante no fiel.** O fiel cria 400×800 nominal
   (`desk/sidechat-window-host.cjs:101,106,120`); 803 é a altura da área útil
   da tela de referência (barra de menu), aplicada por `dockRight`
   (`desk/sidechat-window-host.cjs:35-39`). A correção da §7 espelha o
   `dockRight`, o que produz 400×803 exatamente na máquina de referência —
   não um literal 803 no Rust.
2. **A admissão `.xopp` fiel tem duas camadas, não uma.** Extensão e
   existência nascem em `cleanStudy` (núcleo Bend + fato `fileExists` do
   host); `realpath` nasce em `authorizeXopp`
   (`desk/xopp-authorization.cjs:30-41`). A §3 especifica as duas.
3. **Fontes Ambitus e resume existem no fiel, mas não têm equivalente no
   porte** (`ambitusLinked:false`, `resume:null` permanentes). A fatia 13
   não deve inventá-las; a §4 as declara fora de escopo com evidência.
4. **`enviarTextoCartao` real está em `sidechat-shim.mjs:980-983`** e o gate
   fiel em `sidechat-manager.cjs:529-534` (não ~530-533 solto: a recusa é
   `:532-533`, após `resolve` em `:531`).

## 1. B1 — Autorização `.xopp` no restore

### Fiel

- O conjunto nasce vazio no boot e é injetado por dependência no host de
  curso: `desk/src/boot-host.mts:132` (`allowedXopp=new Set<string>()`) e
  `desk/src/boot-host.mts:231` (passado a `createCourseStateHost`).
- `applyCourse` restaura o estudo **sem autorizar**: só limpa
  (`cleanStudy`, que exige arquivo existente com extensão `.xopp`) e atribui
  a `live.state.study` — `desk/course-state-host.cjs:158,162`.
- A autorização nasce em `initialData()`, toda vez, antes de montar o
  payload: limpa o conjunto e autoriza o estudo restaurado —
  `desk/course-state-host.cjs:234`
  (`allowedXopp.clear(); live.state.study=authorizeRestoredStudy(live.state.study,allowedXopp)`),
  com `authorizeRestoredStudy` em `desk/study.cjs:16-22` (limpa de novo e
  chama `authorizeXopp`).
- Ordem dentro de `initialData` (`desk/course-state-host.cjs:224-273`):
  restore do estudo (`:234`) → pendentes da bandeja (`:246-247`) → `resume`
  avaliado no literal de retorno (`:261`), que pode autorizar o `.xopp` do
  registro de encerramento (`:178-185`).
- Quem chama `initialData` e mantém o invariante: boot (`desk/src/boot-ipc-host.mts:77-79`,
  handler `init`), troca de curso (`desk/src/boot-ipc-host.mts:93`:
  `persist → applyCourse → persist → initialData`) e todo retorno de
  sessão em `desk/session-library-host.cjs` (`:80,90,114` e ramo matéria).

### Porte atual

- Semente morta: o conjunto é criado e semeado na avaliação do módulo, a
  partir de `estadoSintetico()` cujo `study.xopp` é vazio —
  `casca-real/shim-boot.mjs:411-414` sobre `casca-real/shim-boot.mjs:298`
  e `:210` (`study:{}`).
- A autorização real nasce pela igualdade de DOM:
  `autorizarXoppEscolhidoXopp()` (`casca-real/shim-boot.mjs:417-422`) só
  adiciona o caminho quando `#pick-xopp.dataset.path` é igual a
  `estadoEmMemoria.study.xopp`; é chamada dentro de `estudoDoDom`
  (`casca-real/shim-boot.mjs:457,493`).
- `deskReal.init` funde o salvo por cima do sintético
  (`casca-real/shim-boot.mjs:1356`) e delega os dados a
  `metodosConfig.construirDadosIniciais()` (`casca-real/shim-boot.mjs:1361`)
  **sem** limpar nem autorizar o estudo restaurado. A leitura de pendentes
  (`casca-real/shim-boot.mjs:1365`) também não autoriza cadernos.

### Mudança necessária

Espelhar o nascimento no restore, nos pontos de entrada assíncronos do
porte (a admissão é assíncrona por depender do comando Rust novo da §3;
os consumidores seguem síncronos sobre o conjunto):

1. `casca-real/shim-boot.mjs` `deskReal.init`, logo após a fusão do salvo
   (`:1356`) e antes de `enriquecerB7`/`construirDadosIniciais` (`:1360-1361`):
   `estadoEmMemoria.study = await conjuntoXopp.limparEAutorizarRestaurado(estadoEmMemoria.study)`
   (módulo da §5). Espelha `course-state-host.cjs:234` e garante que
   `dados.state.study` já nasce limpo/autorizado, como no fiel.
2. `casca-real/config-metodos.mjs` `construirDadosIniciais` (`:154`): no
   início, após `lerEstado()`/`carregarConfig()` e **antes** do ramo legado
   (`:157-158`), aplicar o mesmo restore via dependência nova
   (`restaurarEstudoXopp`, recebida em `criarMetodosConfig` e fiada em
   `casca-real/shim-boot.mjs:731-741`). Cobre os três retornos reais:
   `getConfig` (`config-metodos.mjs:282`), `saveConfig` (`:304`) e
   `switchCourse` (`:311`) — o `switchCourse` de `deskReal` em
   `shim-boot.mjs:1510` é sombra morta, sobrescrita pelo spread em
   `shim-boot.mjs:1591`; não tocar.
3. Pendentes: em `deskReal.init`, após ler a bandeja (`shim-boot.mjs:1365`),
   `await conjuntoXopp.autorizarPendentes(dados.pending)` — espelha
   `course-state-host.cjs:246-247` (detalhe na §4).
4. Remover a semente morta (`shim-boot.mjs:411-414`), a igualdade de DOM
   (`:417-422`) e suas duas chamadas (`:457,493`). `estudoDoDom` continua
   lendo o DOM para o fato de passividade, mas a pertinência ao conjunto
   passa a vir só do restore (§1.1–1.2), de `save` (§4) e do diálogo (§4).
   O fallback de `estudoDoDom` para `estadoEmMemoria.study.xopp`
   (`shim-boot.mjs:434`) permanece e passa a ler o estudo já limpo do item 1.

### Teste/prova que fecha

- Unitário do módulo novo (§5): `autorizarRestaurado` com `canonico` fake
  que resolve adiciona cru e canônico sem nenhum DOM; com fake que falha,
  devolve `xopp:''` e conjunto vazio (espelho de
  `desk/tests/xopp-authorization.test.mjs:59-68`).
- GUI: `node scripts/provar-tauri-b11f10.mjs passividade2 claro` com a
  semente já existente (`.xopp` sintético no `estado.json`) e o log
  `mtime-base` não nulo mesmo com o dataset do DOM ainda não reaplicado —
  prova de que a autorização não depende mais da igualdade de DOM.

## 2. B2 — Vazamento do `roundsLocked` pelo cartão

### Fiel

- Um único gate, na entrada do `prompt`: o cartão delega para o mesmo
  caminho da caixa (`sendText: (text) => manager.prompt({id, text})`,
  `desk/sidechat-manager.cjs:97`).
- `manager.prompt` resolve a sessão e, **antes de esquentar canal, anexar
  ou transmitir**, recusa se travada: `resolve` em
  `desk/sidechat-manager.cjs:531`, recusa em `:532-533` devolvendo
  `{sent:false, retryable:false, error}` sem tocar no tutor.
- A recusa vem da dependência `roundRefusal`, fiada no boot como
  `roundsLocked() ? t('exam.round.noHints') : ''` —
  `desk/src/boot-host.mts:250`; texto pt-BR “Sem dicas até você entregar”
  em `desk/src/locales/pt-BR.json:3` (chave `exam.round.noHints`).

### Porte atual

- A caixa já recusa igual: `sidechatPrompt` resolve, consulta
  `deps.recusaRodada()` e devolve `{sent:false, retryable:false, error}`
  — `casca-real/sidechat-shim.mjs:796-801`. A recusa em si é
  `recusaRodada()` de `casca-real/estudo-shim.mjs:1562-1570` (texto
  idêntico), fiada no boot em `casca-real/shim-boot.mjs:503`.
- O cartão **não** recusa: `enviarTextoCartao` resolve e envia direto —
  `casca-real/sidechat-shim.mjs:980-983`. O chamador
  (`casca-real/cartao-atividades-shim.mjs:721-740`, via
  `casca-real/shim-boot.mjs:1154`) já trata `sent !== true` com
  `abortSend` e `sendError`; falta só a recusa voltar nesse formato.

### Mudança necessária

1. Dentro de `criarLateral`, extrair o trecho repetido dos dois caminhos
   para um ajudante local (sem duplicação, padrão dos shims):
   `async function recusaTravada()` retornando a string da recusa ou `''`
   quando travada (guarda `typeof deps.recusaRodada !== 'function'`, como
   hoje em `:799`). `sidechatPrompt` passa a usá-lo sem mudar o
   comportamento observável.
2. Em `enviarTextoCartao` (`sidechat-shim.mjs:980-983`), após
   `resolverEntrada({id})` e antes de `enviarInterno`, aplicar o mesmo
   gate e o mesmo formato do `sidechatPrompt`:
   `if (recusa) return {sent:false, retryable:false, error: recusa};`
   — espelho posicional de `sidechat-manager.cjs:531-533` (resolve →
   recusa → envio). Não mover para antes do `resolverEntrada`: no fiel o
   resolve vem primeiro e sessão inválida continua erro, não recusa.
3. Fora de escopo desta fatia (não misturar): a precedência tutor-desligado
   e a janela de corrida do C3 da revisão (`REVISAO-B11-FATIA10.md` C3).

### Teste/prova que fecha

- Novo teste em `tests/` reusando o arnês de fakes de
  `tests/casca-b11-fatia10.test.mjs` (fábrica `criarLateral` importável):
  com `recusaRodada: async () => 'Sem dicas até você entregar'`,
  `enviarTextoCartao(id, texto)` devolve exatamente
  `{sent:false, retryable:false, error:'Sem dicas até você entregar'}`
  e o tutor fake registra **zero** POSTs de prompt; com recusa `''`, o
  envio segue e o fake registra o prompt. É a lacuna apontada na revisão
  (o teste da fatia 10 não chamava `enviarTextoCartao`).

## 3. B3 — Admissão do `.xopp`

### Fiel

Duas camadas, as duas necessárias para um caminho entrar no conjunto:

- **Limpeza/admissão do estudo** (`cleanStudy` do núcleo, fato do host):
  aparar espaços do caminho e do título (título a 240 caracteres), exigir
  arquivo que **existe** (`fileExists` com `fs.existsSync`,
  `desk/xopp-authorization.cjs:8-10`) e caminho terminando em `.xopp` sem
  distinguir maiúsculas; fora disso, `xopp:''` — `core/study.bend`
  (`cleanStudy`/`restoreXopp`) aplicado em `desk/study.cjs:16-22`.
- **Autorização** (`desk/xopp-authorization.cjs:30-41`): `authorizeXopp`
  chama `fs.realpathSync.native` (injetável); em sucesso adiciona o caminho
  cru **e** o canônico (se diferente); em falha (inexistente, permissão)
  não adiciona nada. Não confere extensão — quem chama já filtrou
  (diálogo nativo com filtro `.xopp`, `cleanStudy`, `isFile` do Ambitus).

### Porte atual

- `xoppPermitido` é igualdade crua no conjunto, sem existência nem
  extensão: `casca-real/shim-boot.mjs:492`
  (`(caminho) => xoppAutorizados.has(caminho)`), consumido pelo resumo de
  contexto (`casca-real/sidechat-shim.mjs:516`) e pelo anexo de caderno
  (`casca-real/sidechat-shim.mjs:611`).
- A única sonda de disco é o mtime: `casca-real/shim-boot.mjs:456` só compara
  `xoppAutorizados.has(split)`. No Rust, `mtime_de_arquivo`
  (`src-tauri/src/janela.rs:44-62`) já apara, exige extensão `.xopp` e
  arquivo regular e devolve `None` para ausente — o comando
  `casca_xopp_mtime` (`:66-69`) só repassa esse `Option`. Ou seja, a
  admissão de existência até existe na sonda, mas **não** na autorização:
  caminho inexistente entra no conjunto pela igualdade de DOM e a sonda
  recebe um caminho que nunca deveria ter sido autorizado (B3 da revisão;
  o “0 = base” do C1 nasce no consumo JS da sonda, não no Rust).
- O diálogo já filtra extensão no Rust
  (`src-tauri/src/janela.rs:269`, filtro “Xournal++”), e
  `config-metodos.mjs:419-422` devolve o caminho cru ao renderer.

### Mudança necessária — recomendação: JS decide, Rust só canonicaliza

1. **Rust** (`src-tauri/src/janela.rs`, ao lado de `mtime_de_arquivo`):
   função pura `canonico_de_xopp(caminho) -> Option<String>` — aparar;
   vazio ou extensão diferente de `.xopp` (sem distinguir maiúsculas) →
   `None`; `fs::canonicalize` falho → `None`; não é arquivo regular →
   `None`; senão o caminho canônico. Comando fino
   `casca_xopp_canonico`, registrado em `src-tauri/src/lib.rs` junto aos
   demais (`:1171`). É o equivalente do `fs.realpathSync.native` do host
   fiel, atrás de uma casca do projeto (padrão já usado em
   `mtime_de_arquivo`).
2. **JS** (módulo novo da §5): a admissão completa — aparar, exigir
   extensão `.xopp`, exigir `canonico != null` (existência + arquivo
   regular moram no Rust), e só então adicionar cru aparado **e**
   canônico, espelhando `xopp-authorization.cjs:30-41`. `xoppPermitido`
   vira `(caminho) => conjunto.tem(caminho)` síncrono, sem tocar disco.
3. **Por que não no `casca_xopp_mtime`:** os consumidores são síncronos e
   quentes (`sidechat-shim.mjs:516,611`; `shim-boot.mjs:456` na sonda) —
   não podem aguardar `invoke` por consulta; o mtime é sonda de leitura
   que devolve só o instante e descarta a forma canônica (symlink
   `/tmp` → `/private/tmp`, caixa) que o fiel adiciona junto da crua, e
   admitir ali não fecharia a porta do conjunto (quem autoriza é o
   restore/diálogo, não a sonda). Admissão ansiosa nos pontos de entrada
   (restore, diálogo, bandeja, `save`) + conjunto síncrono é exatamente a
   divisão do fiel (host síncrono lá, comando Rust cá). O ramo `!is_file`
   de `mtime_de_arquivo` segue sem teste próprio (C1 da revisão) e o
   `canonico_de_xopp` nasce com o seu (diretório `.xopp` → `None`);
   aproveitar para cobrir o irmão também, se for uma linha.

### Teste/prova que fecha

- Rust (`#[cfg(test)]` em `janela.rs`): arquivo `.xopp` presente →
  canônico igual a `fs::canonicalize` no teste; ausente → `None`; `.pdf`
  → `None`; diretório chamado `x.xopp` → `None`; symlink para `.xopp` →
  caminho do alvo.
- Unitário JS do módulo (§5) com `canonico` fake: caminho que o fake
  rejeita não entra mesmo sendo o do DOM (regressão direta de B1+B3);
  cru e canônico ambos passam em `tem()`; `.XOPP` maiúsculo admite.
- GUI: `provar-tauri-b11f10.mjs passividade2` continua verde com o `.xopp`
  sintético real da semente; trocar a semente por caminho inexistente faz
  `mtime-base` voltar `null` (sonda de `shim-boot.mjs:1957-1962`).

## 4. B4 — Limpeza e fontes extras do conjunto autorizado

### Fiel

**Sítios de `clear`** (todos; o conjunto nunca sobrevive a uma troca):

| Sítio | Quando |
|---|---|
| `desk/course-state-host.cjs:234` | Todo `initialData()` (boot, troca de curso, retornos de sessão) |
| `desk/session-library-host.cjs:79` | Abrir conversa da aba Livre |
| `desk/session-library-host.cjs:87` | Abrir conversa da matéria (reautoriza a sessão em `:89`) |
| `desk/session-library-host.cjs:113` | Nova conversa Livre |
| `desk/free-promotion-host.cjs:166` | Promoção Livre → matéria |

Nova conversa de matéria (`desk/session-library-host.cjs:117`) **não**
limpa explicitamente — depende do `initialData()` do retorno cobrir.
Ou seja, o invariante é o do `:234`; os demais são reforço antes de mutar
o estado.

**Fontes de autorização** (além do restore da §1):

| Fonte | Sítio |
|---|---|
| Diálogo de escolha do caderno (no ato do diálogo, antes de voltar ao renderer) | `desk/src/boot-ipc-host.mts:116-123` (autoriza em `:120`) |
| Cadernos da bandeja/pendentes: `entry.notebooks` + `items[].notebooks`, caminho cru | `desk/course-state-host.cjs:219-223`, chamado em `:246-247` |
| Registro de encerramento (`resume`), só com concessão: já autorizado, **ou** igual ao estudo/sessões salvos, **ou** `realpath` dentro da pasta da matéria | `desk/course-state-host.cjs:165-185` (autoriza em `:183`), avaliado em `:261` |
| Página enviada pelo Ambitus / página pedida ao Ambitus (com guarda `isFile`) | `desk/ambitus-bridge-wiring.cjs:75-79,105-111` |
| Estudo da sessão reaberta | `desk/session-library-host.cjs:89` |

O `save` também participa: limpa o estudo e zera `xopp` não autorizado
antes de gravar — `desk/desk-state-host.cjs:36-37`.

### Porte atual

- **Nenhum `clear`** em lugar nenhum (`xoppAutorizados.clear` sem
  ocorrências em `casca-real/`); trocas de sessão só suspendem o lateral
  (`casca-real/shim-boot.mjs:1680-1688`).
- Fontes: só a semente morta (`shim-boot.mjs:411-414`) e a igualdade de DOM
  (`:417-422`). A bandeja é lida sem autorizar (`shim-boot.mjs:1365`), o
  diálogo não autoriza (`config-metodos.mjs:419-422` devolve cru) e o
  `save` funde o estudo cru (`shim-boot.mjs:1484-1508`).
- Ambitus e resume **não existem no porte**: `ambitusLinked:false`
  (`shim-boot.mjs:291`), `resume:null` (`shim-boot.mjs:285`,
  `config-metodos.mjs:218`) e `onAmbitusPage` é stub que só registra
  (`shim-boot.mjs:1707`). Não inventar ponte nem resume nesta fatia.

### Mudança necessária

1. `clear` universal nos mesmos pontos de entrada da §1: o compósito
   `limparEAutorizarRestaurado` do módulo (§5) já começa limpando —
   espelha `course-state-host.cjs:234` em `deskReal.init` e em
   `construirDadosIniciais` (config, troca de curso, `saveConfig`).
2. Sessões: no laço de `newSession`/`openSession`
   (`shim-boot.mjs:1680-1688`), antes da chamada de origem, limpar e
   reautorizar a partir do estudo corrente — espelho reduzido de
   `session-library-host.cjs:87-89`. Limitação declarada: o porte não tem
   `sessionStudies` (busca sem ocorrências em `casca-real/`), então o
   “estudo da sessão” é o estudo global corrente; o efeito observável é o
   encolhimento do conjunto ao estudo vigente, que é o invariante do fiel.
3. Diálogo: em `pickXopp` (`config-metodos.mjs:419-422`), após escolha não
   nula, `await` da dependência nova `aoEscolherXopp(caminho)` e seguir
   devolvendo o caminho mesmo se a admissão falhar — espelho de
   `boot-ipc-host.mts:120` (no fiel, falha de `realpath` só não autoriza;
   o renderer ainda recebe o arquivo e o `save` zera depois).
4. Bandeja: `autorizarPendentes` do módulo (§5) sobre `dados.pending`
   logo após a leitura (`shim-boot.mjs:1365`), iterando
   `pending.notebooks` e `pending.items[].notebooks` — espelho de
   `course-state-host.cjs:219-223,246-247`. O Rust já descarta caderno
   ausente na normalização (`src-tauri/src/pending.rs:311,322`), então a
   admissão da §3 é a segunda guarda, como no fiel.
5. `save`: em `deskReal.save` (`shim-boot.mjs:1484`), após a fusão
   (`:1486`) e antes de gravar (`:1505`), `cercearNaoAutorizado` do módulo
   — limpa o estudo e zera `xopp` fora do conjunto, espelho de
   `desk-state-host.cjs:36-37` (fecha o ciclo do O3 da revisão: sem isto,
   caminho não autorizado persistiria e o restore da §1 o reautorizaria).

### Teste/prova que fecha

- Unitário do módulo (§5): `limparEAutorizarRestaurado` duas vezes com
  estudos diferentes deixa só o segundo caminho; `cercearNaoAutorizado`
  zera `xopp` fora do conjunto e mantém título limpo;
  `autorizarPendentes` admite `notebooks` e `items[].notebooks` e ignora
  os que o fake `canonico` rejeita.
- GUI: boot com semente autorizada, `switchCourse`/`newSession` pela
  sonda existente e conferência no `desk.log` de que o conjunto encolheu
  (registros do módulo via `registrarReal`); `save` com `study.xopp` fora
  do conjunto grava `xopp:''` no `estado.json`.

## 5. Testabilidade — extrair gate e admissão para módulo testável

### Fiel (padrão a espelhar)

`desk/xopp-authorization.cjs` é módulo puro com `realpath` injetável,
testado com fake que falha (`desk/tests/xopp-authorization.test.mjs:59-68`).
No porte, o padrão equivalente já existe: fábricas exportadas com
dependências por parâmetro (`criarPassividade` em
`casca-real/passividade-shim.mjs`, `criarLateral` em
`casca-real/sidechat-shim.mjs`, `criarMetodosConfig` em
`casca-real/config-metodos.mjs`) e funções puras exportadas ao lado
(`limparDispensacoes`, `limitePassividade`).

### Porte atual

`casca-real/shim-boot.mjs` não é importável nos testes: lê
`location.search` no topo, roda efeitos na avaliação do módulo e instala
`window.desk` (`:1810`). Por isso B1/B3/B4 não têm teste unitário — só
sondas GUI. O gate do cartão, porém, já mora numa fábrica importável
(`criarLateral`); a recusa em si (`recusaRodada`, `estudo-shim.mjs:1562`)
também já é exportada e testada.

### Mudança necessária

1. Novo módulo `casca-real/xopp-shim.mjs` (abaixo de 500 linhas, `// @ts-check`,
   nomes do domínio, sem `utils`/`manager`), no padrão de
   `passividade-shim.mjs`:
   - puras exportadas: `extensaoXoppOk(caminho)` (aparar + sufixo `.xopp`
     sem caixa) e `adicionarAutorizado(conjunto, bruto, canonico)`
     (transcrição pura de `xopp-authorization.cjs:30-41` sobre o canônico
     já resolvido);
   - fábrica `criarConjuntoXopp({canonico, registrarReal})` devolvendo
     `tem`, `limpar`, `autorizar`, `limparEstudo`, `autorizarRestaurado`,
     `limparEAutorizarRestaurado`, `autorizarPendentes`,
     `cercearNaoAutorizado` (assinaturas conforme §§1,3,4). `canonico` é
     a única dependência de I/O — nos testes, fake nomeado
     (`canonicoXoppFalso`/`canonicoQueFalha`), como manda a regra local.
2. Fiação no boot, trocando o bloco `:411-422` e os dois
   `xoppPermitido`/`mtimeXopp` (`:456,492`): criar o conjunto antes de
   `criarPassividade` (`:438`), passar `tem` ao lateral e ao mtime, e as
   dependências novas a `criarMetodosConfig` (`:731-741`):
   `restaurarEstudoXopp` e `aoEscolherXopp`. O boot vira só fiação, como
   já faz com passividade e lateral.
3. Gate do cartão: **sem módulo novo** — o ajudante local da §2 fica dentro
   de `criarLateral`, já importável; a extração necessária é a do
   conjunto. Não partir `shim-boot.mjs` (fora do escopo e sem ganho para
   esta fatia).
4. Rust: `canonico_de_xopp` pura em `janela.rs` com testes próprios (§3),
   espelhando `mtime_de_arquivo` (`:44-62`).

### Teste/prova que fecha

- `tests/casca-b11-fatia13.test.mjs` (novo) importando só
  `xopp-shim.mjs` e `sidechat-shim.mjs`: todo o unitário das §§1–4 roda com
  `node --test` sem Tauri, sem DOM e sem disco. `node --check` nos arquivos
  tocados; suítes existentes (`npm test`) seguem verdes.

## 6. pdfSplit de produção (50 → clamp 0.8)

### Fiel

- Default `0.5` nos padrões do estado: `desk/src/generated/state.core.js:146`,
  com clamp `[0.2, 0.8]` na fusão (`:172`).
- O divisor aplica o mesmo clamp ao pintar: `setPdfSplitPct` em
  `desk/src/pdf/pdf.mjs:792` (`Math.max(.2, Math.min(.8, valor))`), e a
  leitura de volta (`pdfSplitValue`, `:791`) cai para `0.5` sem variável.

### Porte atual

- A semente de produção escreve `pdfSplit: 50` (número de **porcento** onde
  o contrato é fração): `casca-real/shim-boot.mjs:212`, dentro de
  `estadoSintetico()` (`:205-226`).
- Fluxo do dano: `estadoEmMemoria` nasce do sintético (`:298`); o `init`
  funde o salvo por cima (`:1356`), logo instalação virgem **sem**
  `pdfSplit` salvo mantém `50`; o renderer aplica com
  `setPdfSplitPct(50)` (`casca-real/src/state.mjs:574`) e o clamp pinta
  `--pdf-left: 80%` — divisor a 80% em vez de 50% (pendência Duet 16:25 UTC).
- Os scripts de prova mascaram: semeiam `pdfSplit: 0.5` explícito por cima
  (`scripts/provar-tauri-b11f8.mjs:120`, `scripts/capturar-153-b11f8.mjs:90`),
  então nenhuma foto de prova jamais exerceu o default.
- Há um segundo clamp no caminho de presets
  (`casca-real/config-shim.mjs:308-319`), que não é o do boot — não confundir.

### Mudança necessária

1. `casca-real/shim-boot.mjs:212`: `pdfSplit: 50` → `pdfSplit: 0.5`.
2. Regenerar a casca embutida: `node scripts/gerar-shim-casca.mjs`
   (fonte `casca-real/shim-boot.mjs` → destino `casca.html`, `:15-16`;
   roda em `prebuild`, `package.json`). Sem isto o bundle continua com
   `50` (hoje em `casca.html:10820`).
3. Uma linha de sonda no `init`, após a fusão (`shim-boot.mjs:1356`):
   `registrarReal('bootPdfSplit', String(estadoEmMemoria.pdfSplit))` —
   é o observável da prova abaixo, no padrão `registrarReal` já usado no
   arquivo. Fica na fatia como log permanente (1 linha).
4. Honestidade de escopo: instalações já bootadas têm `0.8` **gravado**
   pelo primeiro `save` (o snapshot lê `--pdf-left`, `state.mjs:236`) e a
   fusão respeita o salvo — igual ao fiel, cujo default também não
   sobrescreve valor válido salvo. A correção vale para boot virgem e
   para `estado.json` sem a chave; não reescrever `estado.json` alheio.

### Teste/prova que fecha (boot virgem)

1. Diretório de casca novo e vazio (sem `estado.json` semeado), bundle
   reconstruído, boot com tutor fake em ambiente isolado (mesmo esqueleto
   de `scripts/provar-tauri-b11f8.mjs`: `HOME` isolado,
   `SUMMA_NATIVO_CASCA_DIR` novo, `SUMMA_NATIVO_TUTOR_FAKE=1`).
2. Antes de encerrar, o `desk.log` contém `bootPdfSplit 0.5` (pré-correção:
   `bootPdfSplit 50`; se alguém “corrigir” o clamp no renderer em vez da
   semente, o log continua `50` e a prova reprova).
3. Após o primeiro `save` do renderer, `estado.json` gravado traz
   `pdfSplit: 0.5` (pré-correção persistiria `0.8`, vindo do `--pdf-left`
   clampado) — assere `0.5` exato, sem clamp no caminho.
4. `grep -n "pdfSplit" casca.html` mostra `0.5` depois da regeneração.

## 7. Janela solta — 400×803

### Fiel

- Criação: `desk/sidechat-window-host.cjs`, `sidechatChildWindowOptions`
  (`:115`, tamanho em `:120`): `width:400, height:800, minWidth:240,
  minHeight:240` nominais.
- Posição/tamanho reais vêm de `resolveSidechatPlacement` (`:85-107`):
  bounds salvos visíveis → `constrainSidechatBounds` (`:56-65`, faixa de
  título visível de 120px em `:70-74`, mínimo `min(240, área)`); salvos
  fora da tela → `dockRight` do monitor principal (`:90-99`); sem salvos →
  `dockRight` do monitor da janela principal (`:100-104`); sem monitor →
  400×800 sem posição (`:106`).
- `dockRight` (`:35-39`): `width=min(400, workArea.width)`,
  `height=workArea.height || 800`, encostada à direita, no topo da área
  útil. Na máquina de referência a área útil mede 1440×803 (menu bar;
  comentário em `desk/src/sidechat-layout-ui.mjs:25`) — daí os **400×803**
  observados nas fotos da fatia 8 (`RESULTADO-B11-FATIA8.md:224`), não uma
  constante 803 no código.
- Persistência: `sidechatBounds` saneados (`desk/desk-state-sanitize.cjs`,
  `asBounds`) + `sidechatDetached` + `sidechatAlwaysOnTop` no `desk.json`,
  gravados com debounce de 350ms a cada mover/redimensionar e no fechar
  (`desk/sidechat-window-host.cjs:175,209,242`), com resgate
  `rescueChildren` em troca de monitor (`:220-234`).

### Porte atual

- Criação em `casca_sidechat_soltar` (`src-tauri/src/janela.rs:104-135`):
  sem bounds ou abaixo dos limiares, cai em **420×640**
  (`unwrap_or(420.0)`/`unwrap_or(640.0)`, `:116-117`) e
  `min_inner_size(320, 420)` (`:125`) — diverge dos 240 do fiel.
- O JS só passa bounds quando já há salvos; senão passa nulos e o Rust
  inventa 420×640: `casca-real/shim-boot.mjs:2132-2137`.
- Persistência já espelhada: lê `sidechatDetachedBounds` ao soltar
  (`shim-boot.mjs:2132-2133`), grava com debounce de 600ms
  (`:2164-2175`) a partir dos eventos `casca-sidechat-limites`
  (`src-tauri/src/lib.rs:1056-1075`); `sidechatDetached` e
  `sidechatAlwaysOnTop` idem (`shim-boot.mjs:2138,2177,1670,2204`).
  Falta só o `constrain`/resgate na abertura.

### Mudança necessária

1. Puras novas em `src-tauri/src/geometria.rs` (testáveis sem janela),
   espelho de `sidechat-window-host.cjs:35-107`:
   `encostar_direita(area)` (o `dockRight`) e
   `resolver_lateral(areas, guardados)` (salvo visível →
   `limitar_lateral`; fora → encostar à direita do primário; sem salvo →
   encostar à direita da área preferida; sem áreas → 400×800 sem posição),
   com `limitar_lateral` próprio espelhando `:56-74` (mínimos 240, faixa
   de 120px) — **não** reusar `titulo_visivel` (`geometria.rs:45-55`, faixa
   de 32px da janela principal, outra regra).
2. `casca_sidechat_soltar` (`janela.rs:104-135`): obter as áreas com
   `available_monitors()` + `area_util` (`src-tauri/src/lib.rs:619`,
   tornar `pub(crate)` ou mover para `geometria.rs`) e resolver tamanho
   **e posição** nas puras do item 1 — inclusive quando o JS passa bounds
   salvos (hoje só filtrados em 320×420, `:116-117`, sem resgate de tela).
   Mínimos do builder: 240×240 (`:125`), como em `:120` do fiel.
3. Decisão a verificar na prova: `inner_size` (conteúdo) × `size` (externo
   lógico). O fiel dimensiona a janela inteira; as fotos anteriores são
   medidas em PNG (`scripts/provar-tauri-b11f8.mjs:80-82` loga `WxH` da
   janela). Se a foto sair com a altura da barra de título a mais,
   trocar para `.size()`/`.min_size()` — o critério é a foto medir
   400×803 na máquina de referência, não o valor passado ao builder.
4. Fora do mínimo da fatia: `rescueChildren` ao remover monitor
   (`sidechat-window-host.cjs:220-234`) — o resgate na abertura (item 2)
   cobre o caso “bounds salvos fora da tela”; o evento de troca de monitor
   em tempo de execução fica registrado como não-mínimo.

### Teste/prova que fecha

- Rust (`geometria.rs`): `encostar_direita` com área 1440×803 → 400×803
  encostada à direita; salvo fora da área → encostar; salvo visível →
  limitado ao mínimo 240 e à área; sem áreas → 400×800.
- GUI: `node scripts/provar-tauri-b11f8.mjs detach claro` (§9) — o log
  `foto-solta: ... (wid ..., 400x803)` na máquina de referência (antes:
  420x640), com a foto mostrando a solta alta, do topo à base da tela.

## 8. Foto livre fiel — rolar até a resposta

### Fiel (script de captura da fatia 10)

- O script é `scripts/capturar-153-b11f10.mjs`; o ramo `rodada` destrava
  (`:385-392`, clique real em “Sair da rodada”), reenvia com
  `enviarUma('destravado')` (`:394`, que já espera a resposta nova em
  `:267-269`), aguarda 1000ms (`:395`) e fotografa (`:396`) **sem rolar**:
  a linha “Resposta do OpenCode falso” ficou fora da dobra
  (`REVISAO-B11-FATIA10.md:8`; o porte mostra porque a janela dele é mais
  alta).

### Mudança necessária (bloco único, entre `:395` e `:396`)

```js
const rolou = await cdp.avaliar(`(() => {
  const nos = [...document.querySelectorAll('*')].filter((el) =>
    el.childElementCount === 0 && (el.textContent || '').includes('Resposta do OpenCode falso'));
  const alvo = nos.at(-1);
  if (!alvo) return 'sem nó da resposta';
  alvo.scrollIntoView({ block: 'center' });
  const r = alvo.getBoundingClientRect();
  return (r.top >= 0 && r.bottom <= innerHeight)
    ? 'resposta em quadro'
    : ('fora: top=' + Math.round(r.top) + ' bottom=' + Math.round(r.bottom));
})()`).catch((e) => `erro cdp: ${e.message}`);
console.log(`rolagem até a resposta: ${rolou}`);
await new Promise((r) => setTimeout(r, 500));
```

`scrollIntoView` no nó da resposta rola todos os ancestrais roláveis sem
precisar conhecer o seletor do contêiner do chat fiel. Não tocar nos
ramos `passividade`/`passividade2` nem no porte (as fotos livres do porte
já mostram a resposta).

### Teste/prova que fecha

- Reexecutar `node scripts/capturar-153-b11f10.mjs rodada claro` (e, se o
  Duet quiser o par, `escuro`): log traz `rolagem até a resposta: resposta
  em quadro` e a nova `capturas-prova-b11f10/fielB11F10-rodada-livre-claro.png`
  mostra a linha da resposta na dobra. Se o log disser `fora: ...`, a foto
  não fecha a exigência — tratar como falha, não como detalhe.

## 9. Script da fatia 9 executável na fatia 13

### Escolha

`scripts/provar-tauri-b11f8.mjs` no modo `detach` — atualizado na fatia 9
(commit `b7aa461`) para apontar ao fake do repositório:
`ambiente_fake_path()` (`:112`) resolve `testes-fakes/fake-opencode.mjs`
(static, sob `RAIZ_PORT`) quando `SUMMA_NATIVO_FAKE_OPENCODE` não vem do
ambiente, e o caminho vai ao app por env (`:138`) e ao `config.json`
(`opencodePath`, `:97-105`); a prova da fatia 9 renomeou o cache de fakes
para confirmar (`RESULTADO-B11-FATIA9.md:54-63`).

### Comando exato (a partir de `summa-nativo/tauri/`)

```bash
npm ci --no-audit --no-fund
../comum/pesado.sh npm run tauri build -- --bundles app
node scripts/provar-tauri-b11f8.mjs detach claro
node scripts/provar-tauri-b11f8.mjs detach escuro
```

- `npm ci`: `node_modules/` está ausente nesta worktree (conferido) e o
  build/`tauri` precisa dele.
- O build é pré-requisito duro: sem bundle o script lança em `:84`
  (“`tauri build --bundles app` antes”); o caminho esperado é
  `~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app`
  (`:31-35`), copiado para a área de prova (`:86-93`).
- Opcional, para provar “sem cache” como na fatia 9: renomear
  `~/Library/Caches/summa-nativo/fakes` antes e restaurar depois
  (`RESULTADO-B11-FATIA9.md:54-63`).

### O que ele prova nesta fatia

1. O bundle sobe com `HOME`/casca isolados e o fake **do repositório**
   (`testes-fakes/fake-opencode.mjs`) servindo o tutor — nenhuma leitura do
   cache de fakes.
2. O fluxo completo do lateral destacado: clique real no alternador,
   envio, abertura da `mesa-sidechat` e religamento do “sempre por cima”
   pelo menu real (espera em `:167-176`: `sidechats.json` com ≥2 mensagens
   + log `clique sempre-no-topo (religar) feito`).
3. Com a correção da §7, o log `foto-solta: ... (wid ..., 400x803)` —
   a prova direta do tamanho padrão na máquina de referência — e a foto
   `capturas/casca-b11f8-detach-<tema>.png` com o chip visível.
4. Regressão das §§1–4: o prompt do lateral atravessa o novo conjunto
   autorizado e o gate sem quebrar (mensagens liquidadas). O script não
   asserta a largura antiga de 420 — só loga a sonda do cabeçalho — então
   nenhuma expectativa dele precisa mudar.
5. Higiene: as fotos em `capturas/` são versionadas e mudam a cada corrida
   (aviso em `RESULTADO-B11-FATIA9.md:104-107`) — restaurar com
   `git checkout -- capturas/` se a intenção não for atualizar as fotos.

## 10. Ordem sugerida de implementação e portões

1. Rust: `canonico_de_xopp` + comando (§3) e puras de geometria lateral (§7),
   com testes `cargo test` dos dois módulos.
2. `casca-real/xopp-shim.mjs` novo (§5) + fiação no boot (§§1,4) +
   `node scripts/gerar-shim-casca.mjs` para o `casca.html`.
3. Gate do cartão (`sidechat-shim.mjs`, §2) e `pdfSplit: 0.5` + sonda
   (`shim-boot.mjs:212`, §6) — regenerar o `casca.html` de novo se o passo 2
   não tiver rodado depois.
4. Unitários `tests/casca-b11-fatia13.test.mjs` (§§1–4) e suíte completa
   `npm test`; `node --check` nos `.mjs` tocados.
5. Build do bundle e provas GUI: boot virgem do pdfSplit (§6), `detach`
   nos dois temas (§9), `passividade2` (§§1,3) e foto livre fiel (§8).
6. Nada de push nesta etapa de plano; frete e disco conferidos antes de
   build pesado (`../comum/pesado.sh`, `df`).
