# RESULTADO — hash do estado travado nos comparadores restantes (estado-travado-p2)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/estado-travado-p2`, branch
`t3/estado-travado-p2`, base `t3/estado-travado` `61ca1ddd`.
Sem build, sem abrir app/fiel, sem recapturar. `casca-real/src`,
`casca-real/*.mjs`, `ESTADO.md` e `PARIDADE.md` intocados; nenhuma tolerância
ou critério de comparação mudou.

## 1. Contrato estendido

- `scripts/estado-par-captura.mjs` (novo):
  - `gravarEstadoLado({estado, lado, raiz, hashDeclarado, caminhoPar})` — no
    momento da foto confere o disco com `conferirEstadoTravado`, grava o
    metadado do lado (`<base>-fiel.json` / `<base>-porte.json`) e recompõe
    `<base>.json` com `{estado, hashDeclarado, hashFiel, hashPorte, valido}`.
    Se o hash do lado não confere com o declarado, grava o metadado inválido
    e falha com `ERRO_ESTADO_TRAVADO` nomeando os dois hashes.
  - `validarMetadadoPar(caminho)` — validação única usada pelos comparadores:
    ausente, ilegível ou `hashFiel !== hashPorte === hashDeclarado` /
    `valido !== true` recusa com a mesma mensagem nomeando os dois hashes.
- `scripts/semente-estado-travado.mjs` (reuso, sem preset novo):
  - opções novas: `semUiLanguage` (R5MENU virgem de idioma), `kindCurso`,
    `extrasCurso` (merge em `courseStates[curso]` da fiel), `rotuloSessao`
    (rótulo fixo da sessão do tutor no porte) e `fixture.notas` (copia
    `Notas/*.md` do fixture para o curso, como `fixture.livros` já fazia).
  - `copiarFixtureLivros` não apaga/recopia quando origem e destino são a
    mesma pasta; `digestPasta` passou a hashear o array canônico de arquivos
    (antes chamava `hashEstadoDados(array)`, que rejeita array — bug da
    parte 1 exposto pelo fixture de livros; teste novo cobre).
- Comparadores:
  - `scripts/estrutural-comparar.mjs` passou a usar `validarMetadadoPar`
    (mesma recusa, mesmo `ERRO_ESTADO_TRAVADO`, mesmo relatório com
    `estado:`, `hashEstado:`, `hashFiel:`, `hashPorte:`).
  - `scripts/comparar-capturas.mjs` agora exige o metadado por `--estado
    <json>` ou `ESTADO_PAR_METADADOS`; valida antes de ler PNG/gerar heatmap;
    recusa sem gerar saída e imprime `estado:`/`hashEstado:`/`hashFiel:`/
    `hashPorte:` no texto e no `--json` quando o par é válido.

## 2. Scripts migrados (ordem do inventário)

Todos usam `montarEstadoTravado` no lugar da semente inline/cópia de
`VIRGEM`/`TEMPLATE`/`planoSemeado`, e gravam o metadado na foto com
`gravarEstadoLado`:

| Par | Scripts | Preset / opções principais | Metadado (`caminhoPar`) |
|---|---|---|---|
| Plano/Livros B.7 | `capturar-153-b7.mjs` × `provar-tauri-b7.mjs` | `plano-congelado`; fixture livros/notas; `pdfNotes: {"curso-b1": []}` anti-semente | `B7_BASE/estado-b7-<tema>.json` |
| R5MENU | `capturar-153-b11r5menu.mjs` × `provar-tauri-b11r5menu.mjs` | `mesa-limpa`, `semUiLanguage`, bounds 1191×763, PDF outline em `extrasEstado.pdfs` | `capturas-prova-b11r5menu/estado-<tema>.json` |
| b11sel | `capturar-153-b11sel.mjs` × `provar-tauri-b11sel.mjs` | `mesa-limpa`, bounds 1191×763, PDF outline, `pdfNotes: {"curso-b1": []}` anti-semente | `capturas-prova-b11sel/estado-<tema>.json` (na foto `antes`, antes de salvar a nota) |
| b11f3 (B7a/B7#2) | `capturar-153-b11f3.mjs` × `provar-tauri-b11f3.mjs` | `revisao-b7a`, fixture `casca-claro/livros` nos dois lados, `instanteMs` default `INSTANTE_CONGELADO_MS` (ou `SUMMA_INSTANTE_ESTADO_MS`) | `B11F3_BASE/estado-b7a-<papel>-<tema>.json` |
| b11f5 | `capturar-153-b11f5.mjs` × `provar-tauri-b11f5.mjs` | `mesa-limpa`, `study`, `passivityNotice`, bounds 1190×763, `kindCurso: course` | `B11F5_BASE/estado-<cenario>-<tema>.json` (fase normal; fase `RUNTIME_ORIGEM` reusa runtime liquidado e não regrava semente) |
| b11f6 | `capturar-153-b11f6.mjs` × `provar-tauri-b11f6.mjs` | `plano-com-prova-b11f6`, curso `Cálculo 1`, `extrasCurso` (study/live/questions), bounds 1100×700 | `B11F6_BASE/estado-<tema>.json` |
| b11f8 | `capturar-153-b11f8.mjs` × `provar-tauri-b11f8.mjs` | `mesa-limpa`, `study`, `passivityNotice`, sidechat flags, bounds 1600×1020 | `capturas/estado-b11f8-<cenario>-<tema>.json` |
| b11f10 | `capturar-153-b11f10.mjs` × `provar-tauri-b11f10.mjs` | `mesa-limpa`, `study`/`xopp`, `passivityNotice`; rodada grava `exam-rounds` no runtime da fiel | `capturas-prova-b11f10/estado-<cenario>-<tema>.json` |
| b11f12 | `capturar-153-b11f12.mjs` × `provar-tauri-b11f12.mjs` | `mesa-limpa`, curso `Cálculo ILucas`; peça continua publicada pela rota de cada lado | `capturas-prova-b11f12/estado-<tema>.json` |
| fullscreen/b11f4 | `capturar-153-fullscreen.mjs` × `provar-tauri-b11f4.mjs` | `mesa-limpa`, bounds 1100×700, fixture livros/notas (só o cenário `fullscreen` grava metadado) | `capturas/estado-fullscreen-<tema>.json` |
| caderno-anotacoes | `capturar-153-caderno-anotacoes.mjs` × `provar-tauri-caderno-anotacoes.mjs` | `plano-congelado`, instante 15/12 14:32, rótulo `Sessão de 15/12, 14:32`, fixture livros/notas, xopp sintético dos dois lados | `capturas-caderno-anotacoes/estado-<tema>-<estado>.json` |
| tutormesa/tutorreal | `capturar-153-tutormesa.mjs` × `provar-tauri-tutormesa.mjs`; `capturar-153-tutorreal.mjs` × `provar-tauri-tutorreal.mjs` | `mesa-limpa`, instante 15/12 12:00, rótulo `15/12, 12:00`, `study`, `passivityNotice`, bounds 1190×763; `desligado` sem título | `casca-tutormesa-prova/estado-<tema>.json`; `casca-tutorreal-prova/estado-<cenario>-<tema>.json` |

## 3. O que ficou e por quê

- **Comparadores de phone/acessibilidade não migrados** (pedido: só listar):
  `comparar-phonepar.mjs`, `comparar-phone-sonda-fonte.mjs` e
  `comparar-acessmac.mjs` comparam vários dumps/diretórios por estado×tema,
  não um par único com um `estado.json`; cabem no contrato se ganharem um
  adaptador que receba `--estado`/`ESTADO_PAR_METADADOS` e chame
  `validarMetadadoPar` antes de gerar relatório.
- **Fixture de livros/notas ainda vem do cache histórico**: B7, fullscreen,
  caderno-anotacoes e b11f3 usam o MESMO caminho de fixture nos dois lados
  (`casca-b7-prova/virgem`, `casca-b7-prova/virgem/livros` ou
  `casca-b11f3-prova/casca-claro/livros`), mas esse asset não está versionado
  no repo (o `livros/` do virgem foi gerado historicamente por
  `garantirLivroSemeado`). Enquanto `sem-semente-porte` remove a semente, a
  recaptura precisa preservar/versionar o fixture; dono: `sem-semente-porte`
  + orquestradora.
- **`b11sel` e `semearNotas`**: o script grava `pdf-notes.json` com
  `{"curso-b1": []}` (formato anti-semente antigo, igual dos dois lados) para
  impedir a injeção de `semearNotas` enquanto a semente existe no shim; quando
  `sem-semente-porte` removê-la, pode passar ao `{}` canônico do módulo. O
  metadado do b11sel é gravado na foto `antes` (estado travado da semente);
  as fotos pós-gesto têm a nota salva, cujo id/estado não é comparado ao
  hash declarado (lacuna de contrato para estado pós-ação).
- **`b11f12` e `semearPrevia`**: a rota `activityPublishPreview` do porte
  ainda chama `semearPrevia` (semente sem guarda no shim, dono
  `sem-semente-porte`), que grava `activities.json`; `activities` não entra
  na projeção do hash herdada da parte 1, então o metadado do b11f12 cobre
  a projeção de dados (plano/revisão/lojas/tutor) e não a peça publicada.
- **Projeção herdada da parte 1**: `study`/`xopp`, `exam-rounds` (b11f10
  rodada), `activities`/peças (b11f12), `pending` (caderno) e mensagens de
  tutor não entram no `hashEstadoDados`; pares que dependem desses arquivos
  têm o hash do estado de dados da projeção documentada na parte 1.
- **Sem app/build/recaptura**: nenhum hash pós-boot real foi exercitado
  (fiel 1.5.3 ou porte Tauri). Os testes sem app cobrem montagem/conferência
  no disco, fixture, metadado dos dois lados e a recusa dos comparadores.
  Pontos a validar na recaptura: B7#2 (`importar`) se o estado final após
  importar o mesmo PDF continua com o mesmo `livrosDigest` do fixture;
  b11f3 importar, b11sel pós-nota, b11f10 rodada, b11f12 peça e pares com
  turno (b11f5/b11f8/tutormesa/tutorreal) caso o app atualize campos
  projetados (timer de stats, `preview` de `tutor-sessoes`).
- `comparar-capturas.mjs` agora exige metadado em toda chamada de par; os
  exemplos antigos de `CAPTURAS-MULTIPLATAFORMA.md` sem `--estado` não são
  mais aceitos (documentação não foi alterada nesta fatia).

## 4. Vermelho / verde

- **Vermelho (gate completo)**: primeiro `npm test` inteiro após as
  migrações → `tests 1040 / pass 1036 / fail 1 / cancelled 0 / skipped 3 /
  todo 0` (EXIT 1). Falha única: `tests/casca-sondas-honestas.test.mjs`
  exigia `conferirSementeSintetica(` em `provar-tauri-b7.mjs` e proibia
  `join(BASE, 'virgem')`; a migração tinha removido a chamada e usado
  `path.join(BASE, 'virgem')` para o fixture.
- **Correção**: `conferirSementeSintetica(DIR_VIRGEM, MARCADOR_B7)` de volta
  em `semearConfigB7` e fixture via `path.resolve(BASE, 'virgem')`; nenhum
  teste/critério foi alterado.
- **Bug de fixture achado no caminho**: `digestPasta` chamava
  `hashEstadoDados(array)` e estourava com fixture `livros/`; corrigido para
  hash canônico do array, com teste novo em
  `tests/semente-estado-travado.test.mjs`.
- **Verde dirigido**: `node --test tests/casca-sondas-honestas.test.mjs
  tests/semente-estado-travado.test.mjs tests/estado-par-captura.test.mjs
  tests/comparar-capturas.test.mjs` → `tests 28 / pass 28 / fail 0 /
  skipped 0`.
- **Verde final (gate completo)**: `npm test` inteiro em bash →
  `tests 1040 / suites 9 / pass 1037 / fail 0 / cancelled 0 / skipped 3 /
  todo 0` (EXIT 0).
- Testes novos: `tests/estado-par-captura.test.mjs` (3: metadado dos dois
  lados válido; estado divergente falha nomeando os dois hashes e comparador
  sem RESULTADO; par válido gera relatório com hash); `comparar-capturas`
  ganhou 3 (metadado válido imprime hash; sem metadado recusa sem saída;
  hash diferente falha nomeando os dois hashes sem heatmap); semente ganhou
  1 de fixture livros/notas.

## 5. Gates

- `npm test`: **tests 1040 / pass 1037 / fail 0 / skipped 3** (EXIT 0).
- `npm run check`: `check: sintaxe ok em 401 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## 6. Entrega

- Commit local em `t3/estado-travado-p2` (sem push, sem trailer); hash
  informado na resposta da entrega. Árvore limpa; `casca-real/src`,
  `casca-real/*.mjs`, `ESTADO.md` e `PARIDADE.md` intocados; nenhum
  app/processo iniciado.
