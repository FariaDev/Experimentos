# RESULTADO B.11 R12 — followup: S1 tutor desligado + stubs sem dono (2026-12-12)

Continuação do inventário `RESULTADO-B11-R12.md` (DECISÃOs D1–D20): corrige a
divergência S1 do tutor desligado e dá destino, um a um, aos stubs sem dono
(classe iii) e ao morto `phoneStatus`. Stubs já com dono (B.1, R7–R11) e
`casca-real/src/` (renderer byte-fiel da 1.5.3) não foram tocados.

**Base.** Rama `t3/r12-followup-s1-stubs` sobre a ponta da `summa-nativo/fase-1`
(`6e4f026`, merge editor-P0): cherry-pick do commit R12 `257347b` (novo
`c793317`; conflito só no `casca.html` gerado, resolvido regenerando) +
regeneração do `casca.html` com os dois lados (`f253de2`). Fiel de referência:
cópia de leitura `/tmp/summa-nativo-ref` (1.5.3), só leitura. Porte:
`summa-nativo/tauri`.

**Nota do rebase sobre a mainline (2026-12-12).** As DECISÃOs D25
(`linkConfirmRespond`) e D26 (`quadroOpenFromCourse`) abaixo registram o
estado da S1 na base antiga; na mainline atual as duas já são reais (R7 em
`link-confirm-shim.mjs`, R9 em `quadro-abrir-shim.mjs`) e o rebase mantém
só as implementações reais — os stubs da S1 foram descartados, inclusive
nos testes da fatia, que cobrem o contrato real. O `exportChat` desligado
lança o mesmo `recordMissing` fiel sobre a exportação real por diálogo
já mesclada. Os números de §5 são da rodada na base antiga; a rodada do
rebase está no relatório de entrega da branch.

**Método.** Para cada item: cotejo fiel × porte com arquivo:linha dos dois
lados, reprodução no caminho real importável (`window.desk.*`, o mesmo que o
renderer chama) antes da correção — suíte nova `tests/casca-r12-followup.test.mjs`
(+ `casca-r12-followup-xournal.test.mjs`): **vermelho 17✖/1✔** (só o guarda de
registro de ouvintes já passava; p.ex. `desk.connect()` resolvia `undefined` —
"Missing expected rejection") → correção → **verde 18/18**.

## 1. S1 — tutor desligado: mensagem nomeada fiel (DECISÃO D21)

**Fiel (1.5.3).** Sem o programa, o `connect` rejeita nomeado:
`opencode-process.cjs:290` (e `opencode-serve-owner.cjs:194,394`) lançam
`err.opencode.notFound` = "O OpenCode não está instalado." (`pt-BR.json`),
que o voo do renderer escreve na coluna (`connect-flight.mjs:163-188`,
`error.message`). Foco (`main.mjs:631`), Ligar (`main.mjs:311,484`), enviar
e troca de matéria voam o mesmo `connect` — um erro só, quatro gestos.
`settings` conecta antes de tocar o modelo (`tutor-session-ipc.cjs:141-143`);
`prompt` responde `{sent:false, retryable, error}` no catch
(`tutor-prompt-host.cjs:144`); `conversations` é a lista local da matéria
(`sidechat-host.cjs:124`); `exportChat` sem registro lança
`err.opencode.recordMissing` (`chat-export-host.cjs`); o lateral responde
`{sent:false, retryable, error}` no manager (`sidechat-manager.cjs:573`).

**Porte antes.** Com `SUMMA_NATIVO_TUTOR_FAKE` desligado, o gate
`tutorLigado()` caía no `stubNomeado` genérico que resolve `undefined`
(`apoio-shim.mjs` prévia): `connect` → `result.models` =
`TypeError: Cannot read properties of undefined` cru na coluna (foco/Ligar/
enviar/troca); `newSession`/`openSession` → `data.workspace` no toast cru;
`settings` → `{}` silencioso (`shim-boot.mjs:2517` prévia, sem log);
`exportChat` → guardar `undefined` em silêncio; `sidechatPrompt` →
`undefined` tratado como aceite (bolha presa, `sidechat.mjs:447`).

**Porte depois.** Textos fiéis em `TEXTO_OPENCODE_AUSENTE` /
`TEXTO_SEM_REGISTRO_SESSAO` (`apoio-shim.mjs:16-17`), importados também por
`sidechat-shim.mjs` e pelo `settings` do boot — nunca silêncio:
`connect` (`apoio-shim.mjs:432`), `newSession`/`openSession` (`:576`,`:628`)
e `settings` (`shim-boot.mjs:2539`) lançam o texto fiel (toast/coluna
nomeados); `conversations` (`apoio-shim.mjs:568`) lê a loja local fiel como
a lista da 1.5.3 (vazia sem loja → estado vazio, sem toast de falha);
`exportChat` (`:653`) lança o `recordMissing`; `prompt` (`:450`) e
`sidechatPrompt` (`sidechat-shim.mjs:802`) respondem
`{sent:false, retryable:true, error}` fiel; `connectCancel` (`:442`) devolve
`false` fiel; `sidechatOpen` (`:759`) abre `{}` logado.

**Prova.** `tests/casca-r12-followup.test.mjs` (8 testes `S1:*`, tutor
desligado por config sem `tutorFake`): os três gestos do `connect`
(foco/Ligar/enviar são o mesmo voo `connect-flight.mjs:145`), troca via
`newSession`, modelo via `settings`, e os contratos de `prompt`/
`conversations`/`exportChat`/lateral/`connectCancel`. Vermelho→verde acima.

**Residual honesto (dentro da D21).** A fiel cria a sessão local antes de o
voo do `connect` falhar na coluna; o porte desligado recusa no
`newSession`/`openSession` (toast nomeado, sem troca) — a mensagem é a
mesma, a troca não acontece. `sidechatOpen` desligado não monta o payload
local do store (abre vazio); `sidechatRead`/`Warm`/`Abort`/`Save`/
`SetModel`/`Context`/`Card*` desligados seguem no stub nomeado do Proxy
(painel sem descritor não os chama com id válido). `commands` desligado
segue `undefined` de propósito: o chamador cai para a lista local, e
devolver `[]` quebraria essa paridade.

## 2. Stubs sem dono, um a um

### 2.1 `readNotebookPage` — real pequeno (DECISÃO D22)

Fiel: preload valida `{caminho, pagina}` (`preload.cjs:537`, texto
`err.preload.notebook`) e o host relê a página autorizada devolvendo
`{image}` (`ambitus-bridge-wiring.cjs:207-218`); o chamador é o composer do
caderno (`notebook-send.mjs:29`). Porte antes: Proxy `undefined` — o
`catch` do chamador virava "A página não pôde ser lida". Depois: método
real no `deskReal` (`shim-boot.mjs:2699`) com a mesma validação/formato do
host e o `lerPaginaCaderno` já portado (`caderno-shim.mjs:431`), reusando
as deps do executor por `montarDepsCaderno` (`shim-boot.mjs:1821`, extraído
do ramo `notebook-page` do executor — uma montagem só, sem duplicar).
Prova: teste com `.xopp` sintético gzip via invokes fakeados (autoriza por
`pickXopp`, lê a página 2 → `{image}`, página 9 recusa do parser; payload
inválido recusa no formato fiel).

### 2.2 `phoneStart`/`phoneStop`/`phoneStatus` + `onPhoneEvent` — stub nomeado (DECISÃO D23)

Fiel: host HTTP+QR no main (`phone-host.cjs:139-147` snapshot;
`start` nunca lança — falha vira snapshot `state:'error'`, `:219-230`);
`phoneStatus` não tem chamador em `src/` (só o preload `preload.cjs:576`).
Porte antes: Proxy `undefined` — `phone-photo.mjs:111` pintava "iniciando"
para sempre e `phoneStop` resolvia sem estado. Depois: métodos nomeados
logados (`shim-boot.mjs:2813-2824`) devolvendo o snapshot fiel desligado
(`snapshotPhoneDesligado`, `:2399`): start → `state:'error'` (o chamador
pinta o estado de erro), stop/status → `state:'off'`; `onPhoneEvent`
segue com registro logado pelo `registrarOuvinte` (sem produtor). O host
real (servidor HTTP, QR, fluxo Bend, fotos) é host novo grande no Rust —
fatia própria ou arquivar (D23). `phoneStatus` fica como stub do snapshot:
morto na fiel, não portar além disso.

### 2.3 `openXournal` — real via comando Rust novo (DECISÃO D24)

Fiel: `boot-ipc-host.mts:161-176` resolve `xournalTarget` (config ou
`/Applications/Xournal++.app` no macOS; `components.cjs:52-57`), sem alvo
lança `err.capture.pathMissing` ("Indique o caminho do Xournal++ em
Configurações."), no Linux lança `err.xournal.launchFailed` com causa na
falha do `spawn`; o menu só aparece com alvo (`xournal-menu.mjs:7-12` — no
macOS, sempre). Porte antes: Proxy `undefined` — item de menu morto em
silêncio (o `.catch` do chamador, `main.mjs:87`, nunca disparava). Depois:
`openXournal` (`shim-boot.mjs:2800`) resolve o alvo (config via
`xournalPathExecutor12` ou o app do macOS pela plataforma do webview),
sem alvo lança o `pathMissing` fiel, e abre pelo comando novo
`casca_abrir_caminho` (`desklog.rs:121`, registrado em `lib.rs:1281`:
macOS `open`, Linux `spawn` do binário, Windows `start` — os três ramos
fiéis); falha vira o `launchFailed` fiel com a causa real (`recebido
<alvo>`). Prova: teste JS (default do macOS, alvo da config, falha →
texto lançado, log REAL) + `cargo test abrir_caminho_vazio_recusa_nomeado`
(caminho vazio recusado nomeado).

### 2.4 Par `link-confirm` — `respond` fiel sem produtor (DECISÃO D25)

Fiel: host com empregos pendentes por id (`link-confirm-host.cjs:53,63-81`:
sem job, `{ok:false, stale:true}`); o renderer registra `onLinkConfirm`
(`main.mjs:641`) e responde pelo diálogo. Porte antes: os dois no Proxy —
`respond` resolvia `undefined` (o diálogo nunca abre; o chamador guarda o
resultado sem efeito). Depois: `linkConfirmRespond` nomeado
(`shim-boot.mjs:2825`) valida o id no texto do preload ("Link inválido.")
e devolve o `stale` fiel sem job, logado; `onLinkConfirm` segue com
registro logado. O produtor (guard da janela do GeoGebra/`window.open` no
webview Tauri) é a fatia dona (D25); visível não.

### 2.5 `quadroOpenFromCourse` — stub nomeado validado (DECISÃO D26)

Fiel: host inteiro (`quadro-open-host.cjs:35-150`): lê a peça da sessão do
curso, publica cópia na sessão Livre vinculada e devolve o payload de
troca; id fora do formato lança `err.quadro.openInvalid` ("Peça inválida:
recebi …; esperado act-… ."). Porte antes: Proxy `undefined` — a troca
para a Livre abria vazia em silêncio (`quadro-open.mjs:16`). Depois:
método nomeado (`shim-boot.mjs:2831`) que valida no texto fiel e loga o
stub com o dono — resolve `undefined` como antes, agora nomeado. O miolo
(store `publish` com a peça, vínculo da sessão Livre, payload) é fatia
própria sobre as primitivas de atividade já portadas (D26); visível sim
(abre a mesa sem a peça).

### 2.6 `ambitusInkStatus`/`ambitusInkSet` — contrato fiel, recusa nomeada (DECISÃO D27)

Fiel: `status` devolve `{enabled, reason}` e `set` grava o toggle com
recusa nomeada sem modelo (`ambitus-bridge-wiring.cjs:161-196`;
`preload.cjs:377-378`) — o toggle de Configurações lê `ok`/`reason`
(`settings-ink.mjs:40-95`: `no-model`/`no-vision`/`free` têm nota própria).
Porte antes: constantes mudas `{enabled:false}` sem log — o toggle
aparentava funcionar e não ligava nada. Depois (`shim-boot.mjs:2683-2697`):
`status` → `{enabled:false, reason:null}` (a forma desligada fiel) logado;
`set({on:true})` → `{ok:false, reason:'no-model'}` logado (sem ponte
Ambitus não há modelo de tinta — vocabulário de razões da fiel);
`set({on:false})` grava `inkReading:false` e devolve `{ok:true}` (o
desligar fiel não precisa da ponte); payload sem `on` booleano lança o
formato fiel `ambitus-ink-set: recebido …; esperado {on: boolean}`.
A ponte em si (leitura Ambitus no Rust) é fatia própria (D27); visível sim.

### 2.7 `onAmbitusPage`/`onAmbitusPageThumb` — sem produtor, logados (DECISÃO D28)

Fiel: produtores da ponte Ambitus reenviam página/miniatura ao renderer
(`ambitus-bridge-wiring.cjs:198-205`); os assinantes são `main.mjs:83-84`.
Porte antes/depois: nenhum produtor (a feature Ambitus não existe no
porte), mas o registro já loga `STUB desk.onAmbitus* … ouvindo (sem
produtor no porte)` pelo `registrarOuvinte` — nunca silêncio. Sem mudança
de código além do guarda no teste (registro logado nos cinco canais sem
produtor). Feature inteira: fatia própria ou arquivar (D28); visível não
(sem a ponte, nada assina com efeito).

### 2.8 `components` — stub nomeado na forma fiel (DECISÃO D29)

Fiel: host devolve `{rows}` do diálogo do Sobre (`components.cjs:22-50`,
Mesa/Node/Xournal/OpenCode); o renderer lê `?.rows || []`
(`about-update.mjs:157-168`). Porte antes: constante muda `{}` sem log —
Sobre sem linhas em silêncio. Depois (`shim-boot.mjs:2793`): `{rows:[]}`
logado como STUB com o dono (fatia do atualizador, que já é dona do Sobre
— derivar as rows do host fiel). Não inventei linhas de versão do porte
Tauri sem o diálogo fiel correspondente. Visível sim (ausência).

### 2.9 `onTutorMaterial` — sem produtor, logado (DECISÃO D30)

Fiel: produtor da ponte do material do tutor (`tutor-materials.cjs` via
`boot-host.mts`), assinante em `free-study.mjs:410`. Porte: o fluxo Livre
do tutor (fatia 19, DECISÃOs D2/D3) ainda não produz material em PDF; o
registro do ouvinte já loga o STUB nomeado — sem mudança de código além do
guarda no teste. Dono: a fatia do material PDF da Livre que fechar a
fatia 19 (adjacente à D11 `materialPreview` do R12); visível sim (material
gerado não aparece sem o produtor).

## 3. DECISÃOs followup (continuação das D1–D20 do R12)

Formato: nº, 1.5.3, porte, recomendação, visível sim/não.

**D21 Tutor desligado (S1) — corrigido o texto, residual nomeado.**
1.5.3 = connect/settings lançam `err.opencode.notFound`, prompt/lateral
`{sent:false}`, lista local e `recordMissing` fiéis (§1). Porte = mesmos
textos nos ramos desligados (`apoio-shim.mjs:432,442,450,568,576,628,653`;
`shim-boot.mjs:2539`; `sidechat-shim.mjs:759,802`), provado por
`tests/casca-r12-followup.test.mjs`. Recomendação = aceitar o residual
documentado (sem troca de sessão nem payload do lateral desligados; par
visual do gesto pela fatia de capturas) e fatiar o lateral desligado se o
Duet quiser o payload local. **Visível: sim** (era o TypeError cru).

**D22 `readNotebookPage` — implementado.** 1.5.3 = valida e devolve
`{image}` da página autorizada. Porte = método real sobre o parser portado
(`shim-boot.mjs:2699` + `montarDepsCaderno:1821`). Recomendação = nenhum
residual de contrato; só o par visual do composer (fatia de capturas).
**Visível: era sim** (página ilegível), agora real por teste.

**D23 Telefone (`phoneStart`/`phoneStop`/`phoneStatus`, `onPhoneEvent`).**
1.5.3 = servidor HTTP loopback + QR + fluxo Bend; snapshot por estado;
`phoneStatus` morto (sem chamador). Porte = stubs nomeados com o snapshot
fiel (`shim-boot.mjs:2399,2813-2824`). Recomendação = fatia própria do host
do telefone no Rust (HTTP/QR/Bend/fotos) ou arquivar por DECISÃO do Duet
se o experimento abrir mão da foto por celular; `phoneStatus` não portar
além do stub. **Visível: sim** (sem QR nem chegada de foto).

**D24 `openXournal` — implementado.** 1.5.3 = alvo config/`/Applications`
(mac), `pathMissing`/`launchFailed` catalogados. Porte = método +
`casca_abrir_caminho` Rust (`desklog.rs:121`). Recomendação = aceitar; a
foto do app aberto é da fatia de capturas (não abri app do usuário nesta
sessão). **Visível: não** após a entrega (era item morto silencioso).

**D25 Par link-confirm.** 1.5.3 = host com empregos + diálogo de confirmação.
Porte = `respond` fiel sem job (`stale`) e ouvinte logado sem produtor
(`shim-boot.mjs:2825`). Recomendação = produtor na fatia GeoGebra (guard
de `window.open` do webview com o host de empregos); até lá, nada abre.
**Visível: não** (janela externa nem nasce no webview do porte).

**D26 `quadroOpenFromCourse`.** 1.5.3 = host completo de cópia vinculada à
Livre. Porte = stub validado/logado (`shim-boot.mjs:2831`). Recomendação =
fatia quadro/Livre sobre o store de atividades (publish da peça + vínculo
+ payload de troca) com o par nos dois temas. **Visível: sim** (mesa abre
sem a peça).

**D27 `ambitusInkStatus`/`ambitusInkSet`.** 1.5.3 = toggle persistido com
razões tipadas do catálogo. Porte = contrato fiel com recusa `no-model`
logada (`shim-boot.mjs:2683-2697`). Recomendação = fatia da ponte Ambitus
no Rust (catálogo de modelos de tinta + leitura) ou arquivar a leitura de
tinta Ambitus por DECISÃO. **Visível: sim** (toggle não liga).

**D28 `onAmbitusPage`/`onAmbitusPageThumb`.** 1.5.3 = produtores da ponte.
Porte = ouvintes logados sem produtor. Recomendação = mesma fatia/arquivo
da D27 (são os dois lados da mesma ponte). **Visível: não** sem a ponte.

**D29 `components`.** 1.5.3 = `{rows}` Mesa/Node/Xournal/OpenCode do host.
Porte = `{rows:[]}` nomeado (`shim-boot.mjs:2793`). Recomendação = fatia
do atualizador derivar as rows do `components.cjs` fiel (no porte Tauri,
Mesa = versão do app; Node não existe — decidir as linhas com o espelho).
**Visível: sim** (Sobre sem linhas de versão).

**D30 `onTutorMaterial`.** 1.5.3 = ponte do material do tutor na Livre.
Porte = ouvinte logado sem produtor. Recomendação = fechar junto da fatia
do material PDF da Livre (fatia 19 D2/D3, adjacente à D11 do R12).
**Visível: sim** (material não chega ao renderer).

## 4. Limites honestos

- **Sem captura visual nova.** Todas as provas são de contrato/log por
  teste no caminho importável (o mesmo `window.desk.*` que o renderer
  chama). Pela regra (b), nenhuma caixa do PARIDADE mudou: as notas de
  §2/§3 e do `PARIDADE.md` registram dono e prova de contrato; os pares
  mesmo-tamanho dos gestos (desligado, composer do caderno, Sobre,
  telefone) são da fatia de capturas/sonda GUI.
- **`openXournal` real, prova parcial.** O comando Rust foi provado no
  caminho vazio (`cargo test`); a abertura real de um `.app` não foi
  exercitada nesta sessão (não abro app do usuário sem a fatia de fotos).
  Os ramos Linux/Windows compilam na cfg, sem execução aqui (host macOS).
- **`readNotebookPage` com fixture.** A prova usa os invokes fakeados do
  harness existente; o conversor real `casca_caderno_exportar` (Xournal++
  headless) não rodou nesta sessão — o contrato e a lista de autorização
  são os mesmos do executor já provado na fatia 12.
- **Telefone sem rede.** O snapshot stub tem `candidates:[]` sempre; a
  fiel lista as candidatas LAN ao iniciar. Sem host, não há o que listar.
- **Fora de escopo, intactos:** stubs com dono (B.1/R7/R8/R9/R11), P2s das
  revisões de área, R3/menus, e todo o `casca-real/src/`. O `casca.html`
  foi só regenerado (`scripts/gerar-shim-casca.mjs`) a partir dos shims.

## 5. Saídas reais (rodada final, redirects sem tail mascarando exit)

- Novos: `node --test tests/casca-r12-followup.test.mjs
  tests/casca-r12-followup-xournal.test.mjs` — vermelho antes da correção
  (17✖/1✔; `desk.connect()` resolvia `undefined`), depois **18/18, exit 0**.
- Completo: `npm test` — 1ª rodada 423/424 (a expectativa do R2 em
  `tests/casca-b11-r2-biblioteca.test.mjs:202` gravava o texto inventado do
  wrapper para o tutor desligado; atualizada para a recusa fiel do S1, sem
  afrouxar o caso) → rodada final **424/424, exit 0**.
- `npm run check` — **exit 0** ("sintaxe ok em 199 arquivos"). Não há script
  de typecheck no porte (`check` é sintaxe; `npm run typecheck` não existe).
- `npm run verify:fidelidade` — **exit 0** ("673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu)") — o renderer byte-fiel intacto.
- `cargo test abrir_caminho_vazio_recusa_nomeado` pela trava
  (`../comum/pesado.sh`, `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`)
  — **1 passed, exit 0** (build 5m16s; warnings pré-existentes de
  `mesa.rs`, fora deste diff).

