# B.11 phone — a Foto do celular no porte Tauri (DECISÃO D23)

Fatia própria do host de celular do porte, pela **DECISÃO D23** da fatia
R12-followup: **NÃO arquivar** — a Foto do celular é função da 1.5.3 e o
porte 1:1 precisa dela. Base `833b533` (merge exportChat). Nada em
`casca-real/src/` mudou (`verify:fidelidade` 673 confere).

Superfície: `desk.phoneStart/phoneStop/phoneStatus/onPhoneEvent` do
renderer byte-fiel (`casca-real/src/phone/phone-photo.mjs:59-91,99-111,
181-189,202-211`, intocado) ↔ comandos `casca_phone_start/stop/status`
do Rust ↔ servidor HTTP na rede local que serve a página do QR code e
recebe as fotos (`POST /<token>/photo`).

## 1. Cotejo fiel × antes (contratos, arquivo:linha da 1.5.3)

| Contrato | Fiel (1.5.3) | Porta antes (`833b533`) |
|---|---|---|
| Superfície do renderer | `desk/preload.cjs:554-555` (`phoneStart` valida `address` string ≤64 ou `''`; `onPhoneEvent` em `phone-event`) | sem nada no shim: o Proxy do boot resolvia `phoneStart` para stub `undefined` (o popover nascia sem QR) |
| Registro e eventos | `desk/main.cjs:407-427` (`send('phone-event', {status}\|{photo})` só para a janela principal); `phone-host.cjs:147` (status), `:189` (foto) | sem produtor; `onPhoneEvent` era ouvinte sem disparo |
| Snapshot | `desk/phone-host.cjs:139-146` (`{state,count,seen,url,address,candidates,qr}`) | inexistente |
| Rotas HTTP | `desk/phone-host.cjs:76-77` (`GET /<token>` → página; `POST /<token>/photo`) e headers `:52` | sem servidor |
| Ciclo start/stop | `desk/phone-host.cjs:228-253` (start derruba o anterior, zera a sessão, token novo, bind porta 0) e `:256-261` (stop idempotente); duplo-start troca o token sem erro | sem servidor |
| Desligar no reload/quit | `desk/main.cjs:188` (`did-start-loading`), `:194` (`closed`), `:447` (`before-quit`) | — |
| Tetos e veredicto | `desk/src/generated/phonedrop.core.js:95-106` (15 MiB/foto, 12 fotos, 100 MiB/sessão, idle 10 min) e `:177-196` (201/`size`/`full`/`type`/`gone`) | só o núcleo Bend em JS no renderer (`casca-real/src/phone/phone-photo.mjs:33-45`) |
| Página do celular | `desk/phone-page.cjs:212-241` (HTML com nonce+CSP), `:88-144` (script), `:30` (integral); fila `desk/phone-upload.cjs:19,48-146` | a página nunca era servida |
| Look e cast | `desk/phone-look.cjs:61-65` (paleta do `style.css`), `desk/phone-cast.cjs:71-73` (movimento/trio/layout) | — |
| Foto limpa | `desk/phone-image.cjs:32-38` (sniff), `:155` (MIME); EXIF sai, rotação fica | — |
| Rede | `desk/phone-network.cjs:18` (virtual), `:21` (LAN), `:29-35` (RFC 1918), `:45-60` (ordenação) | — |
| QR | `desk/phone-qr.cjs:268-286` (modo byte, correção M, versões 1–10) | `qr: null` sempre |

Bind/porta fiéis: porta 0 (livre) na interface escolhida
(`phone-host.cjs:234`), token aleatório base64url de 18 bytes (`:232`),
`Connection: close` e `Cache-Control: no-store` em toda resposta (`:52`),
timeouts de cabeçalho 15 s e de corpo 120 s (`:56`), corpo acima de 4× o
teto fecha sem responder (`:57-73`).

## 2. O que foi implementado

- **Rust** `src-tauri/src/phone.rs` (estado Bend + servidor HTTP em `std`,
  thread por conexão; comandos `casca_phone_start/stop/status`
  registrados em `lib.rs`) e submodulos `phone/`:
  - `qr.rs` — porte do `phone-qr.cjs` (Nayuki, correção M, versões 1–10),
    **sem dependência nova**: a matriz é byte-igual à fiel (teste com as
    linhas literais de dois endereços conferidos contra o `phone-qr.cjs`
    no Node). O payload é o mesmo `http://<endereço>:<porta>/<token>`.
  - `imagem.rs` — porte do `phone-image.cjs` (sniff JPEG/PNG/WebP,
    limpeza de EXIF/texto/XMP e leitura da rotação).
  - `rede.rs` — porte dos filtros do `phone-network.cjs` sobre a
    enumeração do `if-addrs` (**única crate nova**; `getrandom` 0.3 e
    `base64` 0.23 já estavam no grafo via Tauri/wry e só viraram
    dependências diretas — justificativa no `Cargo.toml`).
  - `pagina.rs` — porte de `phone-page.cjs` + `phone-look.cjs` +
    `phone-cast.cjs`: fontes em base64, paleta e tokens lidos do
    `style.css` embutido, `trio.css`/`phone-page.css`/catálogos embutidos
    por `include_str!`/`include_bytes!` do `casca-real/` byte-fiel; o
    script da página e a fila `createPhotoUploader` são transcrição
    literal da fiel; os textos saem dos catálogos `pt-BR`/`en` embutidos.
- **Shim** `casca-real/phone-shim.mjs`: valida `address` como o preload
  fiel (não-string → `''`; >64 rejeita nomeando o valor e o formato),
  leva idioma/tema/acento ao Rust no start e expõe o stop de boot. Fiação
  no fim do `shim-boot.mjs` (depois de `chamadoraEhLateral`): métodos
  reais no `deskReal`, `onPhoneEvent` no canal `phone-event` e um
  `casca_phone_stop` silencioso no boot — o equivalente ao
  `did-start-loading` fiel — pulado na janela lateral, que nunca toca o
  host (start/stop nela rejeitam com erro nomeado).
- **Gerador**: `phone-shim.mjs` entrou na união de `MODULOS_EMBUTIDOS` e
  na regex de imports do `scripts/gerar-shim-casca.mjs`;
  `node scripts/gerar-shim-casca.mjs` regenerou o `casca.html`.

## 3. Fiel × antes × depois (arquivo:linha dos dois lados)

- Superfície: fiel `desk/preload.cjs:554-555` → antes stub do Proxy sem
  métodos (grep vazio no `shim-boot.mjs`) → depois
  `casca-real/phone-shim.mjs:24-68` + `shim-boot.mjs:3252-3274`.
- Servidor/rotas: fiel `desk/phone-host.cjs:76-77,160-205` → antes
  inexistente → depois `src-tauri/src/phone.rs:548` (conexão/portão) e
  `:678` (upload com o veredicto da Bend).
- Start/stop/status: fiel `desk/phone-host.cjs:228-267` → depois
  `src-tauri/src/phone.rs:230` (start), `:306` (stop), comandos `:794`.
- QR: fiel `desk/phone-qr.cjs:268-286` → depois
  `src-tauri/src/phone/qr.rs:378` (`qr_matrix`), matriz byte-igual.
- Página/look/cast: fiel `desk/phone-page.cjs:212-241`,
  `phone-look.cjs:61-65`, `phone-cast.cjs:71-73` → depois
  `src-tauri/src/phone/pagina.rs:539` (HTML), `:391` (look), `:468` (cast).
- Imagem: fiel `desk/phone-image.cjs:32-38,155` → depois
  `src-tauri/src/phone/imagem.rs:242` (`clean_foto`).
- Rede: fiel `desk/phone-network.cjs:45-60` → depois
  `src-tauri/src/phone/rede.rs:134` (`candidatos_lan`).
- Renderer: `casca-real/src/phone/phone-photo.mjs` **intocado** nos dois
  lados (byte-fiel, 673 conferem).

## 4. Testes (vermelho → verde, saídas reais)

- **Vermelho pré-correção**: `tests/casca-b11-phone.test.mjs` novo rodado
  antes da implementação — **0 pass, 5 fail** (o Proxy resolvia
  `phoneStart` para `undefined`). Depois: **5 pass, 0 fail**.
- **cargo test** pela trava (`comum/pesado.sh`, log completo em arquivo,
  totais por grep): `132 passed; 0 failed; 1 ignored` na lib — 14 testes
  novos do `phone` (QR byte-igual à fiel ×2 endereços, limpeza
  JPEG/PNG, filtro de rede, página/rotas/portão, upload limpo com a ordem
  de eventos fiel, recusas `type`/`size`/`full`, reenvio mesmo `photo-id`
  200 sem duplicar, duplo-start troca o token, stop idempotente, stop
  desligado `off` sem evento, idle → `expired`) com cliente HTTP
  sintético sobre TCP real em `127.0.0.1`, foto sintética mínima válida.
- `npm test` completo: **450 pass, 3 fail** — as 3 são do
  `casca-b11-exportchat.test.mjs` (fatia anterior, mesclada): provado
  pré-existente rodando o arquivo na base limpa `833b533` em `/tmp` (mesmos
  3 fail: textos pt-BR esperados × locale `en` da máquina). Fora desta
  fatia; dono = harness que fixa `?lang=`.
- `npm run check`: ok (210 arquivos). `npm run verify:fidelidade`: ok —
  **673 arquivos conferem** com `desk/src` v1.5.3.

## 5. Limites honestos e DECISÃOs

1. **D-phone-1 (dependência)**: `if-addrs` é a única crate nova (o std
   não lista interfaces). QR sem crate nova de propósito (matriz
   byte-igual). `getrandom`/`base64` já estavam no grafo.
2. **D-phone-2 (look no start)**: idioma/tema/acento são lidos no
   `phoneStart`; trocar o tema com o popover aberto só vale no próximo
   start (a fiel relê a cada pedido do celular).
3. **D-phone-3 (bytes no evento)**: a foto limpa vai como array de
   números JSON no `phone-event` (o `Blob` do renderer aceita; o Buffer
   do Electron virava o mesmo array no IPC). Foto de 15 MiB = ~60 MB de
   JSON no canal — mesmo regime da fiel, sem otimização inventada.
4. **D-phone-4 (fechar a porta)**: o stop marca o estado na hora, mas o
   socket só fecha quando a thread aceitadora percebe (até ~20 ms);
   conexão antiga com o token velho já não abre (o portão lê o token
   corrente). E o fechamento da janela/quit não precisa de gancho: o
   processo morre com a janela; o reload é coberto pelo stop de boot.
5. **D-phone-5 (lateral)**: na janela solta, `phoneStart/phoneStop`
   rejeitam com erro nomeado e o stop de boot é pulado (a fiel só
   mandava eventos para a principal); `phoneStatus` lê sem comandar.
6. **Página**: o HTML montado é equivalente, não byte-idêntico ao da
   fiel (a fiel lê as fontes do disco; o porte embute os mesmos bytes).
   Script e fila são transcrição literal; CSP/nonce/textos idênticos.
   Se o look/cast falhar (token sumido do `style.css`), a página sai sem
   ele com log nomeado — a fiel derrubaria o pedido.
7. **PARIDADE**: não há item nomeado de celular no `PARIDADE.md` (nada de
   inventar item): a nota da fatia foi para "Lacunas de verificação" como
   bullet textual, **sem checkbox** — o popover com QR e a página no
   celular seguem sem prova visual (dono: captura das fatias de prova).
8. `phone.rs` (1108 linhas) e `pagina.rs` (592) passam a meta de 500 do
   `CLAUDE.md`: a maior parte é teste embutido e dado transcrito da fiel
   (integral, script, uploader); fatiar o módulo quebraria a leitura do
   cotejo. Registrado, não escondido.
9. Costura de prova: `SUMMA_NATIVO_PHONE_HOST` força o endereço dos
   candidatos (a fiel usava `LEARNING_DESK_PHONE_HOST` em TEST_MODE);
   sem a variável, valem os candidatos reais — provado pelo teste de
   filtro de rede com lista sintética.

## 6. Arquivos

Novos: `src-tauri/src/phone.rs`, `src-tauri/src/phone/{qr,imagem,rede,
pagina}.rs`, `casca-real/phone-shim.mjs`,
`tests/casca-b11-phone.test.mjs`, este RESULTADO.
Tocados: `src-tauri/src/lib.rs` (mod/manage/handler),
`src-tauri/Cargo.toml`+`Cargo.lock` (3 dependências),
`casca-real/shim-boot.mjs` (import + bloco no fim),
`scripts/gerar-shim-casca.mjs` (união do gerador), `casca.html`
(regenerado), `fase-1/PARIDADE.md` (nota em Lacunas, sem `[x]`).

## 7. Rebase de preparação sobre a `932f5a9` (2026-12-12)

Branch `t3/summa-nativo-d23-host-celular`, sobre o tip então atual da
fase-1 (`932f5a9`, merge R3). Os 3 commits da origem (`f69fab9`,
`240f071`, `1512a2c`) foram reproduzidos como commits novos por
cherry-pick, sem merge na mainline e sem push. Os números do §4 valem
para a base `833b533`; nesta base os reais são:

- **Conflitos e resolução (união em todos):** o commit Rust aplicou
  limpo (`lib.rs`/`Cargo.toml`/`Cargo.lock` por auto-merge — `mod
  phone`, o `manage` no `setup`, os 3 comandos no handler e as 3
  dependências somaram aos de GGB-04/R3 já no tip; o lock só ganhou
  13 linhas porque `base64 0.23`/`getrandom 0.3` já estavam no grafo).
  O commit do shim conflitou em 3 arquivos: `shim-boot.mjs` (união —
  o import de `phone-shim` ao lado dos imports de mini/quadro-abrir/
  mídia/backup que entraram depois; o bloco `phoneStart` no fim
  aplicou limpo sobre `chamadoraEhLateral`), `gerar-shim-casca.mjs`
  (união — `phone-shim.mjs` em `MODULOS_EMBUTIDOS` e na regex de
  imports, sem perder backup/mini/mídia) e `casca.html` (`--ours` +
  `node scripts/gerar-shim-casca.mjs`; segunda passagem idempotente,
  `shim inalterado`). O commit do RESULTADO aplicou limpo
  (`PARIDADE.md` por auto-merge). Nada em `casca-real/src/` tocado.
- **Testes (logs em `/tmp/d23-*.log`):** `casca-b11-phone` 5/5;
  `npm test` completo **567/567** (562 do tip + 5 da fatia);
  `npm run check` ok (244 arquivos); `verify:fidelidade` ok (673
  arquivos); `cargo test phone` via `comum/pesado.sh` **14/14**
  (175 filtrados, 0 warning do `phone`).
- **PARIDADE:** a nota ganhou o parágrafo da preparação — a D23
  **não foi arquivada pelo Duet** (o host HTTP/QR é função da 1.5.3
  e precisa de fatia própria) e esta preparação **não fecha caixa
  visual**: sem o par de capturas do popover/página nos dois temas,
  segue sem checkbox, dono = verificação visual das fatias de prova.
