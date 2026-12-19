# Sonda/dossiê — custo para desbloquear os estados da Foto por celular

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/phone-sonda-dossie`,
branch `t3/phone-sonda-dossie`, base `44f898d5`. Somente leitura/análise: nada
em app, shim, Rust, `casca-real/src`, allowlist, guarda, CSP ou PARIDADE foi
tocado; sem abrir app/captura/build, sem subagentes e sem dados reais. Este
relatório é o único artefato.

## 1. O diagnóstico anterior tem uma premissa errada

A URL/token **não** existem só no log da sonda: o snapshot os expõe (1.5.3
`desk/phone-host.cjs:139-146`, campo `url`; porte `src-tauri/src/phone.rs:128-150`),
o renderer pinta em `#phone-address` (`casca-real/src/phone/phone-photo.mjs:80-90`)
e os scripts já a leem (`capturar-153-phonepar.mjs:265-266`,
`provar-tauri-phonepar.mjs:300`). Não é preciso sonda nova para a URL.

Faltam **(a) um segundo despejo depois que o estado muda** e **(b) um host
alcançável**. O `phonepare` despeja uma única vez, logo após o QR e o assentar
(`casca-real/shim-boot.mjs:9895-9917`); e GET/POST no endereço LAN da própria
máquina não passam: o hairpin LAN→LAN deste Mac é inalcançável
(`RESULTADO-B11-D23-CAPTURAS.md:119-126`, medido com curl/Helium/Firefox).
Loopback é a saída e as duas costuras já existem: fiel `desk/main.cjs:423`
(`LEARNING_DESK_PHONE_HOST`, só em `DESK_TEST=1`) e porte `phone.rs:348-356`
(`SUMMA_NATIVO_PHONE_HOST`). Na fiel, `DESK_TEST` cria a janela oculta
(`desk/main.cjs:181`, `show:!TEST_MODE`).

## 2. Estado a estado
**`seen`** — Fiel: o GET marca `phone-host.cjs:211-212`; o texto é
`phone-photo.mjs:59-63`; o harness já abre a página em loopback
(`capturar-153-phonepar.mjs:231`), mas a janela do popover nasce oculta.
Porte: o mesmo GET marca `phone.rs:616-625`; snapshot (`:128-150`) e costura
loopback (`:348-356`) já existem; falta o despejo posterior. Menor mudança:
GET loopback + esperar `status.seen` no probe + segundo despejo; na fiel,
mostrar a janela TEST_MODE pelo inspector que o runner genérico já abre
(`capturar-par-tela.mjs:148`, `par-estrutural.mjs:153-190`). Comparador:
`comparar-phonepar.mjs:22-40,50-67` já apaga a URL efêmera (texto/attrs) e os
descendentes do SVG do QR; porta/token de cada boot não entram no par.

**`received`** — Fiel: POST em `phone-host.cjs:171-191` (evento `photo` →
`EvPhoto`); o porte segue o mesmo contrato em `phone.rs:702-811`. Menor
mudança: o mesmo segundo despejo, esperando `count>=1` depois de um POST
sintético (JPEG do teste Rust `phone.rs:990-1001` ou o PNG procedural do par
de anexos, `capturar-153-b11attach.mjs:51`). Fazer o GET antes do POST evita a
dica de isolamento de 30 s (`phone-photo.mjs:90-96`); `received` não renderiza
`seen`, então o contrato `{state:'received',count:1,seen:false}` de
`phone-apoio.mjs:42-45` segue válido.

**`expired`** — Fiel: `phone-host.cjs:155-157` arma `core.idleMs()`; o núcleo
dá 600000 ms (`desk/src/generated/phonedrop.core.js:104`). Porte: `phone.rs:34`
e o vigilante `:379-397` (relógio monotônico do Rust). A `estrutura` para no
teto de 240 s (`shim-boot.mjs:7766`) e o `phonepare` despeja antes; o `idle_ms`
do Rust só é injetável em `#[cfg(test)]` (`phone.rs:195-222`; teste de 300 ms
em `:1225-1229`), não no app. Menor mudança: esperar o texto `expired` (600 s
reais) e despejar — só harness. Acelerar o relógio exigiria costura de app nos
dois lados (código de app; contrário ao gating compile-time).

**`error` (fiel)** — `forcedAddress` só existe em `DESK_TEST` (`main.cjs:423`);
nesse modo a janela nasce oculta (`main.cjs:181`). A falha de `listen` vira
`EvFail` (`phone-host.cjs:233-243`) e o texto é `phone-photo.mjs:59-67`. O
bloqueio real é só a janela oculta: pelo inspector já aberto, um
`BrowserWindow.getAllWindows()[0].show()` é harness puro. Com
`LEARNING_DESK_PHONE_HOST=192.0.2.1` (TEST-NET-1, não atribuído) o `listen`
falha localmente, sem pacote nem dado real. O porte já alcança `error` por
`SUMMA_NATIVO_PHONE_HOST` (`phone.rs:348-356`; falha em `:295-305`), mas o
`phonepare` só despeja com QR (`shim-boot.mjs:9902`) — falta um ramo sem QR.

## 3. Custo, infra e risco

| estado | menor mudança | infra exclusiva? | custo | risco |
|---|---|---|---|---|
| `seen` | loopback + GET + 2º despejo + janela fiel | não (2º despejo/show) | médio | baixo |
| `received` | idem + POST sintético | não (idem) | médio (junto com `seen`) | baixo |
| `error` | janela fiel + endereço inválido + ramo sem QR | não (show) | baixo/médio | baixo |
| `expired` | esperar 600 s + 2º despejo | não (2º despejo) | baixo código / alto relógio | baixo |

Nenhuma infra é exclusiva de um item: o segundo despejo serve seen/received/
expired; o show da janela serve seen/received/error/expired; o ramo sem QR
serve error. Arquivos de uma fatia futura (só harness):
`capturar-153-phonepar.mjs`, `provar-tauri-phonepar.mjs`,
`comparar-phonepar.mjs`, o ramo de `shim-boot.mjs` (probe `phonepare`) +
`casca.html` regenerado 2×, e os testes `tests/casca-b11-phone.test.mjs`/
`tests/phone-estados-par.test.mjs`. Sem allowlist, sem Rust de app, sem
`casca-real/src`, sem PARIDADE flipada.

Rede/isolamento/dados: todo o tráfego fica em 127.0.0.1; o `error` só tenta um
bind que falha; a semente é sintética e as bases são isoladas
(`isolamento-captura.mjs`); nenhuma foto real entra. O `DESK_TEST` da fiel muda
o modo de prova (janela oculta, dock escondido), não o renderer do popover; a
única novidade é mostrar a janela pelo inspector — se o Duet aplicar a regra de
gating compile-time a switches de prova, isso vira uma DECISÃO separada
(alternativa app-side, mais cara).

## 4. DECISÃO PARA O DUET

- **(A) Manter a lacuna e declarar**: custo zero; `seen`/`received`/`expired`
  (porte) e `error` (fiel) seguem sem par, como em `fase-1/PARIDADE.md:323-331`
  e `phone-apoio.mjs:38-56`. Caixa segue `[~]`.
- **(B) Fatia curta `phone-estados-sonda` (recomendada)**: cobrir `seen`,
  `received` e `error` no mesmo par phonepar, com loopback (costuras
  existentes), o segundo despejo no probe e o comparador atual; sem ferramenta
  nova, sem allowlist, sem app/Rust, sem dados reais. Custo: uma fatia de
  harness (média), dois temas. Deixar `expired` fora por ora. Pré-condição:
  aceitar o `win.show()` da fiel via inspector; se falhar, parar e trazer a
  alternativa app-side como nova decisão.
- **(C) `expired` junto**: só depois de (B), como corrida longa opcional
  (~10 min por lado/tema; ~40 min o par nos dois temas em série). Código baixo;
  o custo é relógio de captura, não complexidade.

**Recomendação**: (B) sem `expired`; declarar `expired` como lacuna de relógio
até o Duet decidir se paga a corrida de 600 s. Não inventar sonda nova: o
segundo despejo e o inspector existente bastam.

## 5. Lacunas desta análise

- Não rodei app/captura/build (ordem do pedido); os custos de relógio são
  estimativas, não medições.
- O `win.show()` sob `setActivationPolicy('accessory')` não foi executado; é a
  única suposição de harness que a fatia (B) precisa validar primeiro.
- `SUMMA_NATIVO_PHONE_HOST` já é costura de runtime do porte (não nova); a
  fatia (B) a reusa, não cria outra.
