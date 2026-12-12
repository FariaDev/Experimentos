# RESULTADO B11 — D23 capturas: popover do celular com QR + página do telefone

Fatia: a prova visual que faltava para o host de telefone da D23
(`t3/summa-nativo-d23-host-celular` @ `c361f3c`, 4 commits sobre a
`932f5a9`): par fiel 1.5.3 isolada × porte Tauri nos dois temas,
mostrando (1) o popover com o QR code e (2) a página aberta no
"celular", cada foto em 2382×1526, só a janela do app. Branch desta
fatia: `t3/b11-d23-capturas-host-celular`, sobre a `c361f3c` (sem
rebase, sem merge na mainline). Data: 2026-12-12.

## Fotos (conferidas olhando, uma a uma)

Todas em `summa-nativo/tauri/capturas-prova-b11d23phone/`, 2382×1526
(`sips` confere os dois lados; o roteiro do porte aborta fora do
tamanho — `conferirDimensoes`):

| Foto | Tema | O que mostra |
|---|---|---|
| `153-claro-phone-popover.png` | claro | mesa limpa, popover aberto com QR legível, URL `http://192.168.18.245:62969/…`, "Esperando o celular…", botão Parar |
| `153-claro-phone-pagina.png` | claro | página "Foto para a Summa" (Tirar foto / Escolher da galeria / dicas), tema claro |
| `153-escuro-phone-popover.png` | escuro | idem escuro, QR sobre fundo branco, URL `:63004/…` |
| `153-escuro-phone-pagina.png` | escuro | página escura, botão primário invertido |
| `tauri-claro-phone-popover.png` | claro | o mesmo popover no porte, QR legível, URL `http://192.168.18.245:64359/…` |
| `tauri-claro-phone-pagina.png` | claro | a mesma página no porte servida pelo Rust |
| `tauri-escuro-phone-popover.png` | escuro | idem escuro, URL `:64379/…` |
| `tauri-escuro-phone-pagina.png` | escuro | página escura do porte |

Tema certo, QR legível, conteúdo sintético (mesa limpa, sessão
sintética), sem dado real, sem desktop atrás: as fotos de janela usam
`screencapture -l <id da janela>` nos dois lados. Porta e token nascem
aleatórios a cada start nos dois lados, como no produto — por isso as
URLs diferem entre fiel e porte.

## Papel fiel × porte (caminho real, arquivo:linha)

| Etapa | Fiel (1.5.3) | Porte (esta fatia) |
|---|---|---|
| Clique no botão do celular | `casca-real/src/phone/phone-photo.mjs:207` (`#phone-photo` alterna `openPhonePop`/`closePhonePop`) | a sonda clica o mesmo botão real sob guarda sintética: `shim-boot.mjs:4632` `sondarProvaPhonePop` (despacho `:4688` `modo === 'phonepop'`) |
| Abrir o popover e ligar o host | `phone-photo.mjs:128` `openPhonePop` → `:101` `window.desk.phoneStart({address})`; ponte `desk/preload.cjs:554` (`phone-start`, endereço validado a 64 chars) | `casca-real/phone-shim.mjs:25` `phoneStart` (mesma validação de 64) → comando Rust `casca_phone_start` (`src-tauri/src/phone.rs:794`) |
| Servidor HTTP + endereço | host do Electron `desk/main.cjs:415` (`createPhoneHost`), registro `:427`; endereço forçável em teste por `LEARNING_DESK_PHONE_HOST` (`main.cjs:423`, só com `DESK_TEST=1` em `main.cjs:90`) | Rust: `phone.rs:184` `montar` → `:276` `TcpListener::bind((address, 0))`; candidatos em `phone.rs:323` `candidatos_da_rede`, com a costura `SUMMA_NATIVO_PHONE_HOST` em `phone.rs:330` |
| Snapshot p/ o popover (estado, URL, QR) | o host do Electron monta e emite `phone-event`; ouvinte em `desk/preload.cjs:555` | `phone.rs:794-815` (`casca_phone_start/stop/status`) devolvem `{state,url,address,candidates,qr}`; o shim escuta `phone-event` em `shim-boot.mjs:3674-3675` (`deskReal.onPhoneEvent`) |
| Fechar o popover | `phone-photo.mjs:213`: `desk-conversation-changed` → `closePhonePop()` (`:138`) — é o que fecha o popover no boot dos dois lados (ver Causas) | o mesmo renderer da casca roda o mesmo código; a sonda espera o boot assentar e reabre se preciso (`shim-boot.mjs:4657`) |
| Página servida ao celular | o host do Electron serve a página do token | `src-tauri/src/phone/pagina.rs:539` `pagina_phone_html` (+ `phone_look_css` `:391` para tema+acento); token conferido em `phone.rs:428` |
| Modo de prova no Rust | — | allowlist `phonepop` em `src-tauri/src/janela.rs:44`, registrada em `src-tauri/src/lib.rs:1677` |

Scripts de captura (isolamento obrigatório nos dois lados,
`scripts/isolamento-captura.mjs` — base temporária, cofre sintético,
guarda de matéria antes do spawn e no log da sonda):

- Fiel: `scripts/capturar-153-b11d23phone.mjs` — boot real isolado do
  Electron (sem `DESK_TEST`: ele esconde a janela), clique CDP no
  `#phone-photo` (`:330`), leitura de `window.desk.phoneStatus()`
  (`:333`), foto da janela com `screencapture -l` (`:109`), página em
  Helium headless (`:120`). A página usa relançamento loopback
  (`:304`, ver Limites).
- Porte: `scripts/provar-tauri-b11d23phone.mjs` — bundle assinado
  copiado para a base isolada (nunca mutado), sonda `phonepop` com LAN
  forçado pela costura do porte na fase popover
  (`SUMMA_NATIVO_PHONE_HOST=<en0>`); página via relançamento com
  `127.0.0.1` forçado nos dois boots (ver Limites); foto por
  `screencapture -l` como a fiel.

## Causas (defeitos achados na prova e correções)

1. **O popover não pintava na primeira captura do porte.** O boot
   dispara `desk-conversation-changed`, e o renderer fiel fecha o
   popover nesse evento (`phone-photo.mjs:213`) — comportamento
   idêntico nos dois lados, não defeito do porte. Medido: o log da
   sonda mostrou `phoneStart waiting …` e `phoneStop` 58 ms depois,
   `qr=NÃO`. Correção na sonda (não no produto): `sondarProvaPhonePop`
   (`shim-boot.mjs:4632`) espera o boot assentar (2,5 s) e reabre o
   popover até 3× se o QR não pintar (`:4657`), sempre sob a guarda de
   matéria sintética. O bundle foi reconstruído com a sonda corrigida
   (`build-macos-assinado.sh` direto, EXIT:0) e recapturado.
   Regressão nomeada: `sonda phonepop: o Rust aceita o modo e o shim
   clica o botão real do celular com guarda`
   (`tests/casca-b11-phone.test.mjs`, exige o texto
   `tentativa ${tentativa} sem QR` no shim).
2. **A fase página do roteiro do porte lia a URL errada.** Dois
   defeitos do script de captura (não do produto): (a) a regex
   `/url=(http:\/\/\S+)/` grudava o resto da linha JSON do `desk.log`
   no token (`.../token","ts":1797118798617}`), porque a linha é JSON
   sem espaço antes de `","ts":...`; (b) o `desk.log` é compartilhado
   entre as fases e a fase página casava com a linha velha do popover
   (URL LAN) em vez da sua (loopback). Correções em
   `provar-tauri-b11d23phone.mjs`: `extrairUrlSonda` para nos
   caracteres de JSON (`"`, `\`, `,`, `}`) e cada fase lê só o
   `desk.log` escrito depois do seu spawn (offset em bytes,
   `lerDeskLogNovo`). Regressão nomeada vermelha→verde:
   `captura phonepop: extrairUrlSonda não gruda o JSON do desk.log no
   token` — antes da correção o teste falhou com
   `actual: 'http://192.168.18.245:64256/R3rTwZih40nukCOcaDKY6X9T\\","ts\\":1797118798617}'`.
3. **A foto por rect (`screencapture -R`) vazava o entorno.** A
   primeira foto do porte pegou o Dock à esquerda (a janela nasce em
   x=20, sob o Dock) e um diálogo de firewall do macOS no meio (de
   outra sessão, para o `Electron.app` dela). Trocado para
   `screencapture -l <id>` como na fiel: só a janela do app entra na
   foto. O roteiro agora também confere 2382×1526 e aborta fora do
   tamanho (`conferirDimensoes`).

## Testes (saídas reais desta fatia)

- `node --test tests/casca-b11-phone.test.mjs` — 7/7 ok (os 6 da D23 +
  a regressão nova do `extrairUrlSonda`). Antes da correção da regex:
  6/7, falhando só o teste novo com o token grudado (item 2 acima).
- Arquivos afetados juntos (phone + exportwhere + fatia15 + openimage,
  cujas regexes da allowlist ganharam `| "phonepop"`) — 23/23 ok.
- `npm test` completo (via `comum/pesado.sh`, saída para log) —
  **569/569 ok, 0 falhas**.
- `npm run verify:fidelidade` — **673 ok** ("nenhum byte divergiu";
  `casca-real/src/` intocado, como manda a regra da fatia).
- O crate Rust compilou no build release do bundle (EXIT:0, app novo
  com a sonda corrigida); os testes HTTP do `phone.rs` são os da D23
  (RESULTADO-B11-PHONE) — esta fatia não mexeu no servidor, só na
  allowlist de prova (`janela.rs:44`, `lib.rs:1677`) e nos scripts.

## Limites honestos

1. **A fase página roda em loopback nos dois lados.** O hairpin
   LAN→LAN deste Mac é inalcançável (medido: `curl` para o endereço
   LAN da própria máquina expira sem receber byte; Helium e Firefox
   idem), então a página fotografada vem de um relançamento com o
   endereço forçado para `127.0.0.1` (fiel: `DESK_TEST=1` +
   `LEARNING_DESK_PHONE_HOST=127.0.0.1`, `capturar-153-b11d23phone.mjs:304`;
   porte: `SUMMA_NATIVO_PHONE_HOST=127.0.0.1`). O popover/QR, em
   compensação, usa o en0 real nos dois lados (192.168.18.245). A
   página servida é a mesma função de tema+acento nos dois boots,
   então o conteúdo fotografado é o que o celular veria; o que muda é
   só o endereço de escuta do boot da fase página.
2. **O rótulo da sessão difere entre os lados** (fiel: horário do boot
   real, 20:09; porte: semente sintética das 05:57, a mesma do par
   export-where). A fiel não pode usar `DESK_TEST` (esconde a janela),
   então o rótulo é o do momento. Não toca o fluxo do telefone.
3. **Sem celular físico nem câmera real**: a "página do celular" foi
   aberta em navegador headless na mesma máquina (loopback); o QR foi
   conferido visualmente, não escaneado. O fluxo de upload da foto
   (receber → sessões → tutor) está fora desta prova visual; foi
   provado pelos testes HTTP da D23.
4. **O macOS pode mostrar o diálogo de firewall** quando o processo
   aceita conexões no endereço LAN (o próprio popover avisa o usuário
   disso). A foto por janela (`-l`) não o inclui; se ele aparecer na
   máquina durante a captura, é o sistema, não defeito do porte.

Nenhuma `DECISÃO` nova: tudo pintou com o fluxo fiel, sem redesign.
A nota datada no item do telefone do PARIDADE propõe a caixa à
revisão do Duet, sem virá-la.
