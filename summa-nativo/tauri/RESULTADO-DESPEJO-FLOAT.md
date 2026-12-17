# Fatia `despejo-float` — resultado (17/12/2026)

## Progresso datado

- 17/12/2026 13:30–13:36 BRT — leitura de `REGRAS.md`, `regras-comuns.md`, `RESULTADO-ALINHAMENTO-ESTRUTURAL.md`, `RESULTADO-ALINHAMENTO-CLASSES.md`, `casca-real/shim-boot.mjs:5765-5880`, `scripts/estrutural*.mjs`, `scripts/capturar-153-*.mjs` e testes. O despejo da fiel é a **mesma fonte** extraída do shim entre `/* INICIO-ESTRUTURAL */` e `/* FIM-ESTRUTURAL */` (`scripts/estrutural.mjs:extrairFonteDespejo`, usada em `scripts/capturar-153-opencode-estrutural.mjs:310-311` e nas demais capturas da fiel); não há cópia separada do despejo em `scripts/`.
- 17/12/2026 13:36 BRT — testes novos escritos e rodados **vermelhos** antes da implementação (5 falhas reais, saída abaixo).
- 17/12/2026 13:38 BRT — implementação nos módulos; foco verde (38/38).
- 17/12/2026 13:39 BRT — gerador 2× (`node scripts/gerar-shim-casca.mjs`): 1ª atualizou o hash CSP em `casca.html`, 2ª `shim inalterado`.
- 17/12/2026 13:41 BRT — gates em bash: `npm test`, `npm run check`, `npm run verify:fidelidade` verdes; `node scripts/classificar-alinhamento.mjs --json` nos 154 pares antigos continua 154 pares / 1951 falhas / 0 avisos `CAMINHO-AMBIGUO` (nada mudou sem `rectF`).
- 17/12/2026 13:42 BRT — `RESULTADO-DESPEJO-FLOAT.md` gravado; commit local sem push.

## O que mudou (arquivo:linha)

### 1. Despejo estrutural — `rectF` float de 2 casas nos dois lados

- `casca-real/shim-boot.mjs:5765-5782` — documentação do formato compacto passa a `[pai, tag, nth, texto, attrs, rect, estilo, rectF]` e registra que `rect` continua inteiro e `rectF` é opcional para linhas antigas.
- `casca-real/shim-boot.mjs:5879` — nova 8ª coluna `rectF`: `[caixa.x, caixa.y, caixa.width, caixa.height].map((n) => Math.round(n * 100) / 100)`, isto é, `getBoundingClientRect()` em float com 2 casas. A linha de `rect` em `casca-real/shim-boot.mjs:5877` **não mudou** (`Math.round` inteiro): CAIXA e pares versionados ficam intactos.
- O porte chama `despejarEstrutura()` internamente; a fiel executa a mesma função extraída por `extrairFonteDespejo` (`scripts/estrutural.mjs:23-36`) via CDP (ex.: `scripts/capturar-153-opencode-estrutural.mjs:310-311`, `scripts/capturar-153-opencode-popover-rolagem.mjs:360,570`). Editar o shim cobre os dois lados.
- `casca.html` — regenerado pelo gerador; CSP `sha256-+hdoGmHvux/iW8AYWhJCPKwY4tXHUpGfcCUxNzrBjUo=` → `sha256-080bol4Xs3x9dvdtj96O1VMfhv7s44PvCDGgnHdShvU=` (3 ocorrências). 2ª execução: `gerar-shim-casca: shim inalterado (sha256-080bol4...)`.

### 2. Expansão/normalização — `scripts/estrutural.mjs`

- `scripts/estrutural.mjs:127-160` (`expandirDespejo`) — lê a 8ª posição opcional `rectF`; linhas antigas de 7 campos expandem sem a chave `rectF` (`:146, :156`).
- `scripts/estrutural.mjs:190-199` (`normalizarColecao`) — preserva `rectF` (2 casas) quando presente; `rect` continua `Math.round` inteiro (`:198`). Sem `rectF`, o objeto normalizado é exatamente o anterior.

### 3. Critério `ALINHAMENTO` — `scripts/estrutural-alinhamento.mjs`

- `scripts/estrutural-alinhamento.mjs:16` — typedef com `rectF?: number[]`.
- `scripts/estrutural-alinhamento.mjs:28-72` — `rectValido`, `centesimo` (arredonda a 2 casas e evita ruído binário/`-0`), `temRectF`, `retanguloDoNo`, `formatarValor` (`.toFixed(2)` só no modo float) e `deltaMedido` (`| |porteA-porteB| - |fielA-fielB| |`).
- `scripts/estrutural-alinhamento.mjs:80-102` — valida `rectF` opcional na fronteira (4 números finitos); inválido nomeia recebido e esperado.
- `scripts/estrutural-alinhamento.mjs:141-173` (`falhasDeFolga`) — só usa `rectF` quando **os quatro nós** (filho e contêiner, fiel e porte) têm `rectF`; a comparação de simetria é exata em centésimos (não afrouxa: `0,50` px já reprova). Mensagem no modo float: `... fiel topo=12.00 base=12.00; porte topo=12.50 base=11.50; delta=1.00`; sem `rectF` (ou com `rectF` em um lado só) continua a mensagem inteira antiga, sem `delta`.
- `scripts/estrutural-alinhamento.mjs:175-209` (`falhasDeIrmaos`) — mesma regra para bordas de irmãos: modo float mostra `fiel=10.00,10.00; porte=10.00,10.50; delta=0.50`; sem `rectF` mantém `fiel=10,10; porte=10,11`.
- `scripts/estrutural-alinhamento.mjs:225-235` (`ocorrenciaDoContainer`) — contenção de caminho repetido usa `rectF` quando contêiner e filho têm `rectF`; sem eles usa `rect` como antes.
- **Delta registrado:** diferença medida em px entre a assimetria/desalinhamento do porte e a da fiel, com 2 casas. O código não aplica o limiar do Duet (`< 1 px` + tinta no mesmo lugar); só registra o delta float para essa regra ser aplicada depois. O critério de falha continua sendo relação simétrica/alinhada na fiel que deixa de ser no porte.

### 4. Compatibilidade do classificador — `scripts/classificar-alinhamento.mjs`

- `scripts/classificar-alinhamento.mjs:54` — reconhece despejo compacto de 7 **ou** 8 campos.
- `scripts/classificar-alinhamento.mjs:151, :163` — `interpretarFalha` aceita sufixo opcional `; delta=...` nas linhas `ALINHAMENTO` (matemática de classificação inalterada).

### 5. Testes novos

- `tests/casca-estrutural.test.mjs:217-253` — executa a fonte extraída de `despejarEstrutura` em DOM falso e prova: linha compacta com 8 campos; `rect` inteiro continua `[10,20,101,40]`; `rectF` é `[10.13,20,100.55,40.45]` (2 casas).
- `tests/casca-estrutural.test.mjs:256-274` — `expandirDespejo`/`normalizarColecao` preservam `rectF`; linha antiga de 7 campos **não** ganha `rectF`.
- `tests/casca-estrutural.test.mjs:276-292` — compacto com `rectF` cruza `compararEstruturas` e devolve o `ALINHAMENTO` com `delta=1.00`.
- `tests/casca-estrutural.test.mjs:317-341` — teto de 400.000 em base64 revalidado com linhas de 8 campos (1500 linhas com `rectF`).
- `tests/estrutural-alinhamento.test.mjs:121-161` — `rectF` nos dois lados: `SIMETRIA-V` com `delta=1.00`, `SIMETRIA-H` com `delta=0.50` (0,5 px reprova) e `BORDA-ESQUERDA` com `delta=0.50`.
- `tests/estrutural-alinhamento.test.mjs:163-200` — sem `rectF` a saída é exatamente a atual (`...esquerda=10 direita=10; porte esquerda=11 direita=9` e `...fiel=10,10; porte=10,11`), sem `delta`; `rectF` só de um lado não liga o modo float.
- `tests/estrutural-alinhamento.test.mjs:202-207` — `rectF` inválido recusado na fronteira com recebido e esperado.
- Helpers de teste com `rectF`: `tests/estrutural-alinhamento.test.mjs:39-50`.

## Testes (vermelho → verde)

Vermelho real (testes escritos antes da implementação, código antigo):

```
$ node --test tests/estrutural-alinhamento.test.mjs tests/casca-estrutural.test.mjs
ℹ tests 38
ℹ pass 33
ℹ fail 5
✖ despejo compacto grava rectF com 2 casas ao lado do rect inteiro
  AssertionError: linha compacta recebida: [0,1,1,"Olá",{},[10,20,101,40],0]; esperado 8 campos [pai, tag, nth, texto, attrs, rect, estilo, rectF]
  7 !== 8
✖ expandirDespejo/normalizarColecao preservam rectF; linha antiga de 7 campos fica sem rectF
  actual: undefined
  expected: [0.25, 0.5, 9.75, 9.5]
✖ compacto com rectF cruza o comparador e o ALINHAMENTO mostra delta float
  AssertionError: alinhamento: 0 !== 1
✖ ALINHAMENTO com rectF nos dois lados usa float e registra delta
  AssertionError: falhas: 0 !== 1
✖ rectF inválido é recusado na fronteira com recebido e esperado
  AssertionError: Missing expected exception.
 (exit 1)
```

Verde focado após a implementação:

```
$ bash -lc 'node --test tests/estrutural-alinhamento.test.mjs tests/casca-estrutural.test.mjs'
ℹ tests 38
ℹ pass 38
ℹ fail 0
ℹ skipped 0
 (exit 0)
```

## Gates (bash)

```
$ bash -lc 'npm test'
ℹ tests 1168
ℹ suites 9
ℹ pass 1165
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 40601.777875
npm test exit=0

$ bash -lc 'npm run check'
check: sintaxe ok em 433 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
check exit=0

$ bash -lc 'npm run verify:fidelidade'
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
fidelidade exit=0
```

Extra (regressão nos pares antigos): `node scripts/classificar-alinhamento.mjs --json` → `pares 154 falhas 1951 avisos 0` (exit 0), o mesmo número do commit anterior; nenhum par antigo ganhou `rectF`, então o caminho inteiro continua idêntico.

## Lacunas / recaptura necessária

- **Nenhum par foi recapturado.** Os 154 pares versionados em `capturas-*` continuam sem `rectF`; por isso o `ALINHAMENTO` neles usa o caminho inteiro antigo, sem `delta`. Para os pares ganharem `rectF` é necessário recapturar **os dois lados** de cada tela com o shim novo (a fiel via CDP pela fonte extraída; o porte pela sonda `estrutura`/`ladoestrutura`/`mesaestrutura`) e regravar os pares; os scripts de captura existentes (`scripts/capturar-153-*.mjs`, `scripts/provar-tauri-*.mjs`) já extraem a fonte do shim e passam a gravar `rectF` sem mudança própria.
- Não abri o app, não rodei build/cargo/tear, não capturei nem alterei `capturas-*`/fixtures; `rectF` foi provado por teste unitário (DOM falso + fonte real do shim) e pela classificação dos pares antigos. Nada de `casca-real/src`, ESTADO/PARIDADE/sementes foi tocado; sem subagentes, stash, push ou trailer.
- `scripts/classificar-alinhamento.mjs` só ganhou tolerância ao novo formato (8 campos/delta opcional); sua resolução geométrica de ocorrências em `carregarDespejo` (`:213-235`) e `coordenadasFracionarias` ainda olham `rect` inteiro. Se for classificar pares novos com `rectF`, atualizar essa parte antes (não foi necessário nem executado nesta fatia).

### Telas/pares versionados que precisam de recaptura para ganhar `rectF` (154 pares, 21 pastas)

| pasta | pares | telas/estados |
|---|---:|---|
| `capturas-aba-livros` | 4 | Aba Livros claro/escuro (portes antes/depois) |
| `capturas-altura-linha` | 12 | Configurações, Curso, Estatísticas (porte e porte-renorm), Leitor, Mesa, claro/escuro |
| `capturas-caderno-anotacoes` | 12 | Caderno, Composer, Reaberto claro/escuro (portes antes/depois) |
| `capturas-comparador-caixa` | 2 | Backup claro/escuro |
| `capturas-config-g4-layout` | 10 | Configurações: abas, aparência, leitores, pastas, recursos, claro/escuro |
| `capturas-config-scroll-dx` | 10 | Configurações: abas, aparência, leitores, pastas, recursos, claro/escuro (cruzados fora) |
| `capturas-opencode-paridade-estrutural` | 6 | OpenCode: chip, provedores, modelos, claro/escuro |
| `capturas-opencode-popover-rolagem` | 30 | Popover de modelos/rolagem: topo, y1200, y2400, y3600, fim, claro/escuro; raiz + r2 + r3 |
| `capturas-paleta-caixa` | 2 | Paleta claro/escuro |
| `capturas-phone-par-estrutural` | 4 | Phone: página, popover, claro/escuro |
| `capturas-plano-checkbox` | 4 | Plano checkbox antes/depois, claro/escuro |
| `capturas-plano-inteiro` | 4 | Plano inteiro antes/depois, claro/escuro |
| `capturas-pre-linha-derivada` | 2 | Mesa pré-linha derivada, claro/escuro |
| `capturas-prova-estatisticas-relogio` | 4 | Estatísticas, claro/escuro (porte e porte-renorm) |
| `capturas-recaptura-config-final` | 10 | Configurações: abas, aparência, leitores, pastas, recursos, claro/escuro |
| `capturas-recaptura-isolada` | 6 | Backup, Config pastas, Paleta, claro/escuro |
| `capturas-tutor-bolhas` | 4 | Tutor bolhas antes/depois, claro/escuro |
| `capturas-tutor-mesa-correcao` | 4 | Tutor mesa antes/depois, claro/escuro |
| `capturas-tutor-pre-mono` | 6 | Tutor mesa pré-mono antes/depois/rodada2, claro/escuro |
| `capturas-tutor-real-tela-inteira` | 12 | Tutor real tela inteira: desligado, lado, mesa, antes/depois, claro/escuro |
| `capturas-webkit-controls` | 6 | Backup antes/depois, Config pastas depois, claro/escuro |
| **total** | **154** | |

## Commit local

Branch `t3/despejo-float` — commit local (sem push) com `casca-real/shim-boot.mjs`, `casca.html`, `scripts/estrutural.mjs`, `scripts/estrutural-alinhamento.mjs`, `scripts/classificar-alinhamento.mjs`, `tests/casca-estrutural.test.mjs`, `tests/estrutural-alinhamento.test.mjs` e este resultado; hash na entrega.
