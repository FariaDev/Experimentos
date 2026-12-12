# B.11 D2/D3 — gerar PDF do material e promoção/cópia para curso

Fatia sobre a base `7a4a73d` (branch `summa-nativo/fase-1`), no workspace
`t3/b11-d2d3-material`. Fecha as DECISÕES D2 e D3 da fatia 19
(`RESULTADO-B11-FATIA19.md` §5): os dois fluxos saem da recusa nomeada e
passam a executar de verdade no porte, com prova no app real isolado nos
dois temas. O sub-item do `PARIDADE.md` segue `[~]` — quem marca `[x]` é o
orquestrador no merge.

## Veredito

- **D2 (gerar PDF do material): implementado e provado.** O porte gera o
  PDF pela janela escondida `summa-material-impressao`
  (`createPDFWithConfiguration:` do WKWebView) e pagina o resultado no
  Rust. Prova real (claro e escuro): `Aula de óptica.pdf` com 27304
  bytes, 4 páginas, texto particionado sem sobreposição (parágrafos
  1–18 / 19–38 / 39–58 / 59–60 conferidos por `pdftotext` e por raster
  olhado). Visível: **não** — gerar PDF não tem gesto novo na tela; a
  prova é arquivo + log da sonda.
- **D3 (promover sessão a matéria e copiar material para curso):
  implementado e provado.** Os dois fluxos executam a transação fiel
  sobre os equivalentes isolados do porte (`config.json`/`estado.json` +
  journal), com o estado final conferido nos arquivos isolados e as
  recusas dos casos inválidos fiéis preservadas. Visível: **não** nas
  capturas (menus não abertos em nenhum lado); provado por log da sonda
  mais estado em arquivo.

## D2 — fiel × porte

### Fiel (1.5.3)

- Janela Electron oculta + `printToPDF` A4:
  [material-pdf.cjs:349](/tmp/summa-nativo-ref/desk/material-pdf.cjs:349)
  (`pageSize: 'A4'`, margens zero, tagged/outline), assinatura `%PDF-`
  conferida em [material-pdf.cjs:357](/tmp/summa-nativo-ref/desk/material-pdf.cjs:357).
- Validações fiéis: tetos `MAX_MARKDOWN_CHARS`/`…_BYTES = chars×4`
  [material-pdf.cjs:64](/tmp/summa-nativo-ref/desk/material-pdf.cjs:64),
  bloqueio `MATH` na validação
  [material-pdf.cjs:208](/tmp/summa-nativo-ref/desk/material-pdf.cjs:208)
  e `OVERFLOW` na medição
  [material-pdf.cjs:344](/tmp/summa-nativo-ref/desk/material-pdf.cjs:344).

### Porte

- Comando `casca_material_gerar_pdf`
  [material_pdf.rs:1073](/Volumes/Hd%201tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/material_pdf.rs:1073)
  (registrado em [lib.rs:1257](/Volumes/Hd%201tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/lib.rs:1257));
  janela escondida com a página de impressão fiel
  (`material-print.html` + `casca-real/material-print.mjs`, mesmo
  `template.mjs` do renderer).
- Captura via `createPDFWithConfiguration:`
  [material_pdf.rs:309](/Volumes/Hd%201tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/material_pdf.rs:309):
  o WKWebView devolve **uma página alta única** (794×3450 pt medidos),
  nunca folhas. A paginação é nossa:
  `medir_folhas` [material_pdf.rs:239](/Volumes/Hd%201tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/material_pdf.rs:239)
  corta nas bordas dos elementos até 1123 px (mesma proporção de A4), e
  `paginar_pdf` [material_pdf.rs:342](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/material_pdf.rs:342>)
  emite uma página por folha com cópia do stream deslocada por
  `deslocar_cm_y` [material_pdf.rs:534](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/material_pdf.rs:534>)
  (o `f` de cada `cm` menos a base da folha) sob recorte `re W n` de
  guarda; fontes compartilhadas via `/Resources`. O shim valida e
  salva como o fiel: [livre-materiais.mjs:249](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/casca-real/livre-materiais.mjs:249>)
  (`salvarMaterial`) e [:301](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/casca-real/livre-materiais.mjs:301>)
  (`salvarMaterialCurso`).

### Tentativas que falharam (medidas, não presumidas)

1. `NSPrintOperation` salvando em PDF: paginou A4, mas saiu **em branco**
   com a janela visível/em foco — abandonada.
2. Fundir 4 fatias de `createPDF` deslocadas: funcionou visualmente,
   mas duplicou os subsets de fonte (61274 bytes) e estourou o teto
   fiel `bytes ≤ chars×4` — abandonada.
3. Recorte+translação `cm` prependidos ao stream compartilhado (com
   clip antes/depois, com/sem `q`/`Q`): **branco no poppler e no
   Ghostscript** em todas as variantes (até `cm` identidade); o
   `Q` de fechamento do wrapper ainda anulava tudo (só o rodapé
   aparecia). A forma que renderiza é deslocar o `cm` dentro dos
   blocos do próprio stream — a adotada acima.

### Prova real (app isolado, sonda `sondarProvaD2D3`)

```
D2 ok material=Aula de óptica.pdf bytes=27304   (claro e escuro, idêntico)
```

Validação independente do arquivo gerado sobre
`free/s1/materials/Aula de óptica.pdf`:

- `pdfinfo`: **4 páginas**, primeira folha 794×1118 pt (as demais com a
  altura medida de cada corte; a última é curta).
- `pdftotext`: 12202 caracteres extraídos; parágrafos 1–18 na pág. 1,
  19–38 na 2ª, 39–58 na 3ª e 59–60 na 4ª — sem repetição nem buraco.
- Raster das págs. 1 e 2 olhado: título, respiro e texto corretos;
  quebra cai em fronteira de parágrafo.
- Teto fiel respeitado: 27304 bytes ≤ `chars×4` do markdown da semente
  (assert no teste JS `casca-b11-d2d3`).

### Limites honestos do D2

- **Caixa da folha 794×1123 pt, não A4 595×842 pt.** A largura é a da
  janela de impressão do porte (794 px CSS = 794 pt); a altura mantém a
  proporção A4, mas o tamanho físico é ~33% maior que o A4 do fiel.
  Quem imprime/recorta por tamanho de papel sente a diferença.
- As folhas têm alturas **variáveis** (≤1123): são os cortes naturais
  do documento (`medir_folhas`), não grade fixa; a última folha é curta.
- A quebra pode cair **entre linhas do mesmo parágrafo** (como na
  impressão comum); a guarda é a borda do elemento medido.
- O stream de operadores é **duplicado por folha** (comprimido; as
  fontes são compartilhadas). Para o material da prova são ~1,9 KiB por
  folha; texto puro não incha. Um material com imagens inline grandes
  (`BI`…`EI`) também as duplicaria — o deslocador as pula com
  heurística de fronteira, sem tocá-las.
- Por ser `createPDF` de página alta, imagens/impressão dependem do
  layout já assentado na janela escondida; fontes sem `settleFonts` a
  tempo sairiam trocadas (a sonda espera o assentamento antes de medir).

## D3 — fiel × porte

### Fiel (1.5.3)

- Promoção transacional com journal: staging → backups → config +
  descritor + `desk.json` → commit (rename + recibo) → diário concluído
  [free-promotion-host.cjs:71](/tmp/summa-nativo-ref/desk/free-promotion-host.cjs:71);
  a matéria nova entra **no fim** de `config.courses`
  [free-promotion.cjs:255](/tmp/summa-nativo-ref/desk/free-promotion.cjs:255)
  (`[...list, journal.courseEntry]`).
- Cópia para curso exposta em [preload.cjs:504](/tmp/summa-nativo-ref/desk/preload.cjs:504)
  (`freeAddMaterial`).

### Porte

- Equivalentes isolados: `config.json`/`estado.json` da casca (o porte
  não tem `desk.json` de cursos reais nem descritor de sessão em
  arquivo — tokens de tutor são fake/opencode). O journal protege
  config+desk: [promocao_diario.rs](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/promocao_diario.rs>)
  (`abrir/marcar/restaurar/concluir` em :103/:188/:204/:251).
- Comandos registrados em [lib.rs:1258](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/lib.rs:1258>):
  `casca_livre_promover_preparar` [promocao.rs:282](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/promocao.rs:282>),
  `…_commit` [:366](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/promocao.rs:366>),
  `…_desfazer` [:402](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/promocao.rs:402>)
  e `casca_livre_material_copiar` [:427](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/src-tauri/src/promocao.rs:427>).
  O shim desembrulha o `.config` de `casca_config_ler` (o embrulho fazia
  a promoção gravar o invólucro e perder os cursos — corrigido) e anexa
  o curso promovido **ao fim**, como o fiel.
- Wiring no shim: `promover` [livre-materiais.mjs:397](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/casca-real/livre-materiais.mjs:397>)
  e `adicionarMaterialCurso` [:487](</Volumes/Hd 1tb/summa-slices/d2d3-material/summa-nativo/tauri/casca-real/livre-materiais.mjs:487>),
  com as validações fiéis **antes** de qualquer escrita (recusas dos
  casos inválidos preservadas e cobertas no teste JS).

### Prova real (app isolado, sonda)

```
D3-cópia ok material=Aula-base.pdf
D3-promoção ok created=true course=<uuid>
```

Estado final conferido nos arquivos isolados (claro e escuro):

- `curso-b1/Materiais da Mesa/Aula-base.pdf` (cópia no curso existente);
- `pai-escolhido/Física-Nova/materials/` com os dois materiais e o
  recibo da promoção; `workspace.json` da sessão livre com
  `promotion.status: promoted`, `materials` com sha256/bytes e
  `stagingPath`/`parentDir`;
- `config.courses` = `[curso-b1 (Cálculo ILucas), Física Nova]` — o
  promovido anexado ao fim, sem sobrescrever o curso sintético;
- `estado.courseStates` com as chaves `curso-b1`, `mesa-free` e a do
  curso promovido.

### Limites honestos do D3

- Não há **descritor de sessão em arquivo** no porte (o fiel grava o
  descritor Claude); o equivalente é o par config/estado da casca.
- Se o boot encontra journal pendente, ele **loga e segue** com o
  estado restaurado; o fiel falha o boot. Diferença deliberada e
  registrada, não silenciosa.
- A pasta-pai destino vem da costura existente
  `SUMMA_NATIVO_CASCA_ESCOLHA` na prova (sem diálogo nativo abrindo);
  em uso real vale o mesmo caminho de escolha das outras fatias.

## Capturas pareadas

Pares em `tauri/capturas-prova-b11d2d3/` (mesmo tamanho dos dois lados,
**1191×763 lógicos**, conferidos olhando nos dois temas):

| Tema | 1.5.3 isolada | Porte (pós-sonda) |
|---|---|---|
| Claro | `153-claro-livre.png` | `tauri-claro-livre-pos-sonda.png` |
| Escuro | `153-escuro-livre.png` | `tauri-escuro-livre-pos-sonda.png` |

- **Gesto visível novo: não.** Os menus de gerar PDF/promover não foram
  abertos em nenhum dos lados; as capturas mostram o estado da aba
  Livre. As operações estão provadas na sonda + arquivos (acima), não
  nas fotos.
- Diferenças visíveis entre os lados: o fiel abre o material semeado
  (selecionado, com o aviso “arquivo não é um PDF válido” porque a
  semente é um PDF fake de texto); o porte pós-sonda mostra “Nenhum
  material” (a promoção concluiu e a seleção limpou). Fora isso,
  layout, abas e temas coincidem; a barra de título nativa difere no
  tom (frame Electron × Tauri), como nas fatias anteriores.

## Regressão (saídas reais desta sessão)

- `npm test`: **366 testes, 366 pass, 0 fail** (inclui os 9 casos novos
  de `tests/casca-b11-d2d3.test.mjs`: D2 feliz/recusas e D3
  promover/copiar/recusas).
- `npm run verify:fidelidade`: **ok — 673 arquivos** conferem com
  `desk/src` v1.5.3, nenhum byte divergiu (`casca-real/src/` intocado).
- `cargo test` pela trava: **112 passed, 0 failed, 1 ignored** —
  incluído o novo `paginar_cria_duas_folhas_com_recorte_e_trailer_valido`
  (folhas, `/Count`, deslocamento do `cm`, recorte, trailer/`/ID` sem
  barra dupla, catálogo sem o nó antigo, `startxref`).
- `casca.html` entra no commit como nas fatias anteriores: é a cópia
  inline gerada da casca (CSP recalculado, shims embutidos).

## Desvio de tamanho registrado

A meta do usuário mira arquivos <500 linhas. `material_pdf.rs` ficou
com ~950 linhas e `promocao.rs` com ~632 — **módulo coeso por domínio**
(um comando + paginação + testes co-localizados), no padrão já
consolidado do repo Rust (`lib.rs` 1514, `estudo.rs` 1375). Fatiar só
pelo número quebraria a coesão sem ganho; fica registrado como desvio
consciente, não acidente.

## Arquivos desta fatia

Novos: `src-tauri/src/material_pdf.rs`, `src-tauri/src/promocao.rs`,
`src-tauri/src/promocao_diario.rs`, `material-print.html`,
`casca-real/material-print.mjs`, `tests/casca-b11-d2d3.test.mjs`,
`scripts/provar-tauri-b11d2d3.mjs`,
`scripts/capturar-153-b11d2d3.mjs`, este RESULTADO e as capturas em
`capturas-prova-b11d2d3/`.
Editados: `Cargo.toml` (features WKPDFConfiguration/WKWebView),
`lib.rs`, `estudo.rs`, `livre.rs`, `janela.rs` (modo sonda `d2d3`),
`casca.html`, `casca-real/livre-materiais.mjs`,
`casca-real/shim-boot.mjs` (sonda + desembrulho `.config`),
`vite.config.js` (entrada `materialPrint`), `fase-1/PARIDADE.md`
(nota, sem virar `[x]`), testes f15/f19 (allowlist da sonda).
