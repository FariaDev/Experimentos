# RESULTADO — pdf-estilos-dist (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-layout-fiel`, branch
`t3/pdf-estilos-dist`, base `c7bd385502ecd0fff8793568243572f6bf5c944f`.

## 1. Conserto

`casca.html` liga sete folhas de material com `vite-ignore`
(`casca-real/src/materials/pdf-template.css`, `pdf-models.css` e
`pdf-model-{lista,apostila,resumo,simulado,formulario}.css`). O Vite remove o
atributo `vite-ignore` e preserva o `href`, mas não copia os arquivos para
`dist/`; o app empacotado pedia `./casca-real/src/materials/...` e não achava
nada (origem `1fd767b1`).

- `vite.config.js`: importa e registra `pluginFolhasViteIgnore(TAURI_DIR)` no
  build, ao lado de `semAtributoJson()` e `cascaNodeModules()`.
- `scripts/referencias-dist.mjs` (novo):
  - `extrairLinksViteIgnore(html)` lê a lista direto dos `<link ... vite-ignore>`
    de `casca.html` (nenhuma lista repetida à mão no build).
  - `coletarFolhasViteIgnore(raiz)` resolve cada `href` local, confere o arquivo
    de origem e segue `url()`/`@import` locais das folhas alcançadas. Arquivo
    faltando lança erro com `recebido "<href>" (em <origem>)` e
    `esperado <caminho absoluto>`, derrubando o `buildStart` do Vite.
  - o plugin emite cada arquivo como asset no mesmo caminho relativo usado
    pelos links (`dist/casca-real/src/materials/...`).
  - `verificarReferenciasDist(arquivos)` é a função pura do verificador
    (mapa `caminho relativo -> conteúdo`): confere toda referência local de
    `casca.html` (folhas, scripts, imagens, mídia) e todo `url()`/`@import`
    local das folhas CSS alcançadas, recursivamente. Dist sem `casca.html`
    reprova (`ok:false`, `esperado casca.html em dist`), nunca passa em
    silêncio.
  - `verificarDist(dir)` lê um dist do disco; a CLI
    `node scripts/referencias-dist.mjs [dist]` sai 1 nomeando origem,
    referência e esperado quando falta algo e também quando o dist não existe.
- `tests/pdf-estilos-dist.test.mjs` (novo, 6 casos): verificador puro sobre
  dist sintético com `url()`/`@import` faltando e dist sem `casca.html`, CLI
  vermelha em dist sintético e dist ausente, coletor lendo os sete links
  `vite-ignore` e falhando com recebido/esperado, resolução de caminho local,
  e build Vite real em pasta temporária (limpa no `finally`) provando que as
  sete folhas chegam ao dist novo e o verificador passa — sem depender de um
  dist antigo no disco.

Nada em `casca-real/src` foi editado; os links de `casca.html` e o próprio
`casca.html` ficaram intocados (`gerar-shim-casca.mjs` 2× disse
`shim inalterado (sha256-tWfbrWdmQeCvjXp9AgzYASNKcJ/tfNetnugP59WcWaM=)`).
As sete folhas não têm `url()` nem `@import` locais (grep vazio), mas o
coletor e o verificador tratam esses casos para o futuro.

## 2. Quem mais monta esses caminhos em tempo de execução

- **`MATERIAL_STYLES` em `casca-real/src/study/free-study-pdf.mjs:24-32`**
  (`ensureMaterialStyles`, chamado por `casca-real/src/study/free-study.mjs:229`):
  os links estáticos de `dist/casca.html` (linhas 11–17 do HTML gerado, com
  `href="./casca-real/src/materials/...css"`) casam com
  `document.querySelector('link[href$="materials/<nome>.css"]')`, então a
  função não cria links no caminho normal e as folhas agora resolvem em
  `dist/casca-real/src/materials/...`. **Lacuna relatada sem ampliar:** o
  fallback `new URL('src/materials/<nome>.css', document.baseURI)`
  (`free-study-pdf.mjs:32`) resolveria, em `dist/casca.html`, para
  `dist/src/materials/<nome>.css` — caminho que não existe (o dist não tem
  `src/materials`; o arquivo está sob `casca-real/src/materials`). Só é
  alcançado se algum link estático sumir/for removido; corrigir exigiria
  mexer em `casca-real/src` (proibido nesta fatia) ou duplicar as folhas em
  `dist/src/materials` (fora do pedido). Fica registrado como lacuna.
- **`material-print.html` (entrada Vite)**: `casca-real/material-print.mjs:12-18`
  importa as sete folhas como módulos; o build as empacota em
  `dist/assets/materialPrint-*.css` e `dist/material-print.html` referencia
  esse CSS e o JS `./assets/materialPrint-*.js` (mais `katex-*.css`), todos
  existentes no dist. Resolve no dist.
- **`casca-real/src/materials/print.html`**: página da fiel Electron (não é
  entrada Vite e não é copiada ao dist); o porte não a carrega —
  `src-tauri/src/material_pdf.rs:1000,1481` carrega `material-print.html`.
  Não resolve no dist, mas não é caminho de tempo de execução do porte.
- Nenhum outro montador de caminho para essas folhas foi achado no grep de
  `casca-real`, `src`, `scripts` e `src-tauri/src`.

## 3. Vermelho (build da fase-1 sem o conserto)

Config base (`vite.config.js` do commit `c7bd3855`, restaurado localmente só
durante a prova), build Vite em pasta temporária e verificador sobre o dist:

```text
build_status=0
referencias-dist: 7 referência(s) local(is) faltando em /tmp/pdf-estilos-red-dist:
  casca.html -> ./casca-real/src/materials/pdf-template.css (esperado casca-real/src/materials/pdf-template.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-models.css (esperado casca-real/src/materials/pdf-models.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-model-lista.css (esperado casca-real/src/materials/pdf-model-lista.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-model-apostila.css (esperado casca-real/src/materials/pdf-model-apostila.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-model-resumo.css (esperado casca-real/src/materials/pdf-model-resumo.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-model-simulado.css (esperado casca-real/src/materials/pdf-model-simulado.css; tipo stylesheet)
  casca.html -> ./casca-real/src/materials/pdf-model-formulario.css (esperado casca-real/src/materials/pdf-model-formulario.css; tipo stylesheet)
verifier_status=1
```

## 4. Verde (com o conserto)

```text
$ node --test tests/pdf-estilos-dist.test.mjs
✔ referencias-dist: verificador puro reprova url()/@import faltando em folha alcançada e aponta origem/esperado (1.483ms)
✔ referencias-dist: verificador puro aprova dist completo e reprova dist sem casca.html (0.150ms)
✔ referencias-dist: CLI reprova dist sintético com referência faltando e dist ausente (não passa em silêncio) (223.861ms)
✔ referencias-dist: coletor lê os links vite-ignore de casca.html e falha nomeando recebido e esperado se o arquivo sumir (5.278ms)
✔ referencias-dist: build Vite em pasta temporária leva as sete folhas e o verificador passa no dist novo (950.431ms)
✔ referencias-dist: resolver local ignora externa/data/hash e normaliza relativo (0.104ms)
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

Conferência manual do dist temporário do build com o conserto: `casca.html`
preserva os sete `href="./casca-real/src/materials/..."` (sem o atributo
`vite-ignore`), `dist/casca-real/src/materials/` contém exatamente as sete
folhas e `dist/src/materials` não existe; `dist/material-print.html` aponta
para `assets/materialPrint-*.css`/`.js` e `assets/katex-*.css` existentes.

## 5. Gates

```text
$ node scripts/gerar-shim-casca.mjs (2×)
gerar-shim-casca: shim inalterado (sha256-tWfbrWdmQeCvjXp9AgzYASNKcJ/tfNetnugP59WcWaM=)
gerar-shim-casca: shim inalterado (sha256-tWfbrWdmQeCvjXp9AgzYASNKcJ/tfNetnugP59WcWaM=)

$ npm run check
check: sintaxe ok em 510 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 59 entrada(s) na allowlist conferem; 148 declarações no módulo travado.

$ npm test
ℹ tests 1436
ℹ suites 9
ℹ pass 1433
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 45353.627625

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)
```

## 6. Itens `[x]` do PARIDADE com prova no app empacotado em tela que usa essas folhas (PDF, materiais, busca)

Lista somente informativa; `PARIDADE.md` e `ESTADO.md` não foram alterados.
Cada item traz a linha do `PARIDADE.md`, a prova citada e o `arquivo:linha`
onde o próprio RESULTADO registra que a prova veio do app empacotado
(`.app`/bundle/test:janela que sobe o `.app`).

- `fase-1/PARIDADE.md:22` — **Leitores vazios ("Nenhum material" / "Solte um PDF aqui") com botões Abrir/Pasta/Pedir ao tutor**: prova em `tauri/RESULTADO-B1.md:5-11,20-22,137` ("O build normal (sem feature) pela trava boota o renderer real ... leitores vazios"; capturas `casca-claro.png`/`casca-escuro.png`; "Build normal (sem feature) pela trava: `.app` 15,74 MiB + dmg, EXIT=0").
- `fase-1/PARIDADE.md:164` — **PDF Linux: títulos h1/h2/h3 batem com a 1.5.3 no Linux (`pdf-linux-titulos`)**: prova em `tauri/RESULTADO-PDF-LINUX-TITULOS.md:29-41,42-47,171-179` (correção em `material-print.html`, PDF real medido no CI; runs `49561600096` e `49564345533` verdes nos 3 SOs) e no build empacotado do CI em `.github/workflows/summa-nativo-tauri-builds.yml:419,445,489-517` (`npx tauri build --bundles ...`; macOS roda o binário de `bundle/macos/Summa.app`).
- `fase-1/PARIDADE.md:168` — **Leitor real da casca (B.2): abrir material, primeira página (`pdf-page-rendered`), rolagem/virtualização idênticas**: prova em `tauri/RESULTADO-B2.md:5-9,269-270,278` (captura do boot claro e log `REAL desk.readPDF`; "Builds pela trava: 2× `tauri build` EXIT=0 (`.app` 15,75 MiB + dmg)").
- `fase-1/PARIDADE.md:170` — **Salto para a impressa 700 → física 710 e busca `quaterniao` no leitor real, nos dois temas**: prova em `tauri/RESULTADO-B2.md:10-16,100-103,149-163,269-270` ("Salto para a impressa 700 ... Capturas claro e escuro conferidas"; "Busca `quaterniao` real ... contador 1/2"; pares `par-pdf700-*`/`par-busca-*`; build `.app` pela trava).
- `fase-1/PARIDADE.md:174` — **Zoom por Ctrl+roda/atalhos, página escura, girar 90° e salto pelo sumário/outline (B.11 fatia 15)**: prova em `tauri/RESULTADO-B11-FATIA15.md:54-66,118-120` (corridas do porte nos dois temas com marcos `zoom-tecla-ok`, `zoom-roda-ok`, `escura-ok`, `sumario-ok`, `girar-ok`; "Build macOS assinado (build14) — BUILD-OK") e `tauri/RESULTADO-B11-F1-LEITOR-TAMANHO.md:10-14,50-52` (recaptura das 28 fotos; harness sai 0); scripts `scripts/provar-tauri-b11f15.mjs:27-30,71` copiam o bundle `.app`.
- `fase-1/PARIDADE.md:207` — **Abrir pelo diálogo nativo do SO (B.6, plugin de diálogo do Tauri)**: prova em `tauri/RESULTADO-B6.md:220-221,247-259,278-280` ("Diálogo nativo no 'Abrir PDF…' — painel do SO aberto e fechado com Esc"; "Lado Tauri: bundle de prova com estado isolado"; "Boots de prova da rodada com o binário final do bundle").
- `fase-1/PARIDADE.md:210` — **Drop de PDF na janela (B.9): evento de arrastar do Tauri entrega o caminho nativo e abre no leitor**: prova em `tauri/RESULTADO-B9.md:119-141,197-199` ("arrastar real do Finder ... abriu o PDF no leitor: cadeia de log ... página 'B9' renderizada"; "Binário provado copiado ... `SummaTauriB9.app/Contents/MacOS/` (build release pela trava)").
- `fase-1/PARIDADE.md:213` — **Dois painéis de leitura simultâneos como na 1.5.3 (B.2)**: prova em `tauri/RESULTADO-B2.md:23-24,153,269-270` ("faixa 'Formulário & apoio' expande o segundo leitor lado a lado"; captura `capturas/casca-dois-leitores.png`; builds `tauri build` `.app`).
- `fase-1/PARIDADE.md:1864` — **Nº 3 da fatia 17 — espaços livres (aba Livre funcional, importação de PDF, boot `SUMMA_NATIVO_CASCA_LIVRE=1`; provas `tests/casca-b11-fatia19.test.mjs` + caso de janela `casca-livre`)**: prova em `tauri/RESULTADO-B11-FATIA19.md:110-114,172-178,180-181` ("Porte (`testes-janela/executar.mjs`): cada caso sobe o `.app` release por processo"; saída `✓ casca-livre`/`✓ casca-curso`; "uma vez cada no bundle anterior e uma no bundle final") e `tauri/RESULTADO-JANELA-PTBR.md:39-47,97-100` (bundle novo pela trava; `test:janela` 10/10 incluindo `casca-livre` e `busca-contador`).
- `fase-1/PARIDADE.md:1882` — **Material gerado pelo tutor e promoção a matéria — `[x]` (subitem do Nº 3)**: prova em `tauri/RESULTADO-B11-D2D3.md:12-26,80-96` ("Prova real (app isolado, sonda `sondarProvaD2D3`)": `D2 ok material=Aula de óptica.pdf bytes=27304`, `pdfinfo` 4 páginas), `tauri/RESULTADO-B11-MEDIABOX-N37.md:86-106` (prova pareada `pdfinfo` A4/4 páginas; "bundle velho" na linha 106) e `tauri/RESULTADO-B11-F6-MATERIAL-MENU.md:25-36,58-61` (menu aberto nos dois lados via `provar-tauri-b11d2d3.mjs`, `Montar PDF`/`Adicionar à matéria…`/`Criar matéria`; par `par-f6-material-menu-*`); scripts `scripts/provar-tauri-b11d2d3.mjs:24-27,110,161` e `scripts/provar-mediabox-n37.mjs:37-41,96,107` lançam o bundle `.app`.

## 7. Lacunas e limites

- O fallback de `ensureMaterialStyles` (`free-study-pdf.mjs:32`) continua
  apontando para `dist/src/materials/...` em vez de
  `dist/casca-real/src/materials/...`; não é alcançado com os links estáticos
  presentes e não foi alterado (mexeria em `casca-real/src`, proibido).
- `casca-real/src/materials/print.html` não existe no dist, mas é página da
  fiel Electron não carregada pelo porte (`material-print.html` é a página do
  porte e resolve no dist).
- O verificador cobre `dist/casca.html` e as folhas alcançadas; não valida
  `dist/material-print.html` nem caminhos montados dinamicamente em JS (o
  fallback acima é justamente um deles).
- Nenhum build Rust/bundle, app aberto, `test:janela`, suíte do Mac ou
  captura foi executado nesta fatia; só gates JS/Node e builds Vite em pasta
  temporária.
