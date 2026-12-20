# Rodada 3 — foto do celular na bandeja do Linux

Tarefa 8 · branch `devin/fix-foto-bandeja-linux` · base `a695f02a`, topo de `origin/summa-nativo/fase-1` no início.

## Referência e reprodução

Na 1.5.3 (tag `v1.5.3`, commit `4ff6c306`), `desk/phone-image.cjs:143–148` devolve um `Buffer`; `desk/phone-host.cjs:179–190` o inclui em `photo.bytes`. `desk/main.cjs:424` envia o evento pelo IPC do Electron, e `desk/preload.cjs:555` o entrega ao renderer, que cria um `Blob` e decodifica a foto em `desk/src/phone/phone-photo.mjs:149–175`. Rodei `xvfb-run -a node tests/phone-photo-ui.mjs` numa cópia exata da tag, sem alterar o repositório da fiel:

```text
phone-photo-ui: PASS — popover com QR nos dois temas e tamanhos, fotos do celular na bandeja em pé e sem EXIF, nada enviado, Esc desliga o servidor, página do celular em 375×812, com a marca e o estado certo nos três estados.
```

A [rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/linux-paridade-visual/devin/relatorios/linux-paridade-visual.md#resultado) não obteve um par validado; a [rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/linux-pares-faltantes/devin/relatorios/linux-pares-faltantes.md#foto-pelo-celular) reproduziu o defeito nos dois temas.

Repeti o fluxo no porte com `npx tauri build --debug --no-bundle`, WebKitGTK 2.50.4 e WebDriver sob Xvfb. Usei um perfil criado por `scripts/isolamento-captura.mjs`, curso sintético, namespace sem interface externa e cliente HTTP em loopback. Em cada tema, abri **Anexar → Foto do celular**, fiz GET da página (200) e POST de um JPEG sintético de 320 × 240 (201, `{"ok":true,"count":1}`). Li o evento real e conferi `#attachments .attachment img` no DOM sem inserir nada na bandeja.

| Build | Bytes que chegam ao renderer | `createImageBitmap(new Blob([bytes]))` | Bandeja |
| --- | --- | --- | --- |
| Antes | `Array` de 1193 bytes; o Blob vira 2553 bytes de texto | `InvalidStateError`; controle com os mesmos bytes em `Uint8Array`: 320 × 240 | Nenhuma miniatura (`naturalWidth=0`) |
| Depois | `Uint8Array` de 1193 bytes; o Blob mantém 1193 bytes | 320 × 240 | Uma miniatura visível por tema, `naturalWidth=320`, `naturalHeight=240` |

| Tema | Antes: aviso de erro e bandeja vazia | Depois: miniatura após fechar o popover |
| --- | --- | --- |
| Claro | [Captura](fix-foto-bandeja-linux-capturas/tray-before-light.png) | [Captura](fix-foto-bandeja-linux-capturas/tray-after-light.png) |
| Escuro | [Captura](fix-foto-bandeja-linux-capturas/tray-before-dark.png) | [Captura](fix-foto-bandeja-linux-capturas/tray-after-dark.png) |

## Causa e correção

No porte, `summa-nativo/tauri/src-tauri/src/phone.rs:808–816` serializa a foto em JSON, transformando os bytes num array de números. Até esta correção, `casca-real/shim-boot.mjs:7383–7384` repassava o array puro. Em `casca-real/src/phone/phone-photo.mjs:150–173`, `Blob` converte um array comum em texto com números separados por vírgula. A decodificação falha antes de `casca-real/src/chat/chat-attachments.mjs:123–168` criar a URL `data:image/` da miniatura. O contador de fotos vem de outro evento, por isso podia avançar mesmo sem anexo.

Em `casca-real/shim-boot.mjs:7384–7390`, só `photo.bytes` quando é um array passa para `Uint8Array`; os metadados, os eventos de status e as regras de recepção não mudam. Regenerei `casca.html` com `node scripts/gerar-shim-casca.mjs`; a segunda execução, no build, informou `shim inalterado`. O Rust e `casca-real/src/` não mudaram.

## Regressão e validação

`node --test tests/casca-b11-phone.test.mjs`, em `summa-nativo/tauri`: o teste da ponte usa o mesmo construtor de Blob da fiel e exige que os bytes sobrevivam. No commit do teste (`e62e9ef6`), falhou como esperado (`# pass 9`, `# fail 1`): `[255,216,255,224]` virou a codificação de `255,216,255,224` como texto. No commit da correção (`4041a978`), passou (`# pass 10`, `# fail 0`). Os builds Linux terminaram com `Built application at:` nos dois estados.

Suíte Linux (blueprint completo, mais Tear e Rust):

| Comando | Saída |
| --- | --- |
| `npm test` | `# tests 2251`; `# pass 2246`; `# fail 0`; `# skipped 5` |
| `npm run check` | `check: sintaxe ok em 731 arquivos.` |
| `npm run verify:fidelidade` | `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run test:parity` | `test:parity: 3 verificadores de paridade ok.` |
| `npm run test:proof` | `ALL PROOFS CHECK`; `test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).` |
| `npm run test:tear` | `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)` |
| `cargo test` | `test result: ok. 577 passed; 0 failed; 2 ignored; 0 measured; 0 filtered out; finished in 3.37s` |

## CI e limites

- [CI 50645746470](https://github.com/FariaDev/Experimentos/actions/runs/50645746470), do commit da correção: `9 passed, 0 failed, 0 pending, 0 skipped`. Os jobs completos de Linux, macOS e Windows passaram nas etapas da suíte npm, dos verificadores de fidelidade/sintaxe/paridade, das provas Bend e do `cargo test` em release.
- Não testei a bandeja nas janelas do macOS ou Windows, nem um celular físico, câmera, leitura do QR ou tráfego via LAN. `test:janela` e `test:atualizador` locais dependem de um bundle macOS; não foram executados no Linux.
- Nenhum item de `PARIDADE.md` foi alterado ou dado por fechado.
