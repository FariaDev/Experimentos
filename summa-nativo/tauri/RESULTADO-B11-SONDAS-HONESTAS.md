# Resultado — fatia "sondas honestas + guarda" (revisões de sábado)

**Escopo:** só scripts de prova/captura do porte. Nenhum código do produto
(shim, Rust, casca) foi tocado; nenhuma caixa da PARIDADE mudou.

**Achados tratados**

- **Testes A1 + Shim 2.1** — `provar-tauri-b11f10.mjs` e `provar-tauri-b11f14.mjs`
  acumulam cada desfecho que hoje só imprime `passou()/NÃO` e terminam com
  `process.exit(1)` + lista quando há falhas (hoje fecham 0 sempre).
- **Shim 2.2 + 2.8** — `provar-tauri-b11f15.mjs`: idem, e o fallback não absolve
  o principal: Cmd+= falho, volta escura falha e vencedora `p.2` viram falhas
  próprias mesmo com o desfecho final ok; `entrada12` ausente também é falha;
  a troca do gesto provado (⌘=→⌃=, p.12→p.2) fica nomeada no log. De quebra,
  `fecharApp` indefinido vira `derrubar` (o encerramento normal).
- **Shim 2.3** — `provar-tauri-b11f16.mjs`: idem (auditoria parcial vira falha).
- **Testes A2** — `capturar-tauri-webdriver.mjs`: a semente sintética é semeada
  e `conferirSementeSintetica` confere o marcador no disco antes da sessão; o
  sleep fixo de 3 s sai e entra espera por sondagem (30 s) de
  `GET /session/:id/source` contendo o marcador — `exigirMateriaSintetica`
  antes de qualquer screenshot; sem marcador, erro nomeado
  `ERRO_ISOLAMENTO_WEBDRIVER` e nenhum PNG escrito. Cobre o caso de o driver
  não propagar o env ao app.
- **Testes M5** — `provar-tauri-b6.mjs`, `provar-tauri-b7.mjs`,
  `provar-tauri-b6b.mjs`: o runtime sai da pasta fixa compartilhada
  (`casca-bN-prova/virgem`) para `iso.runtimeDir` desta execução; os cenários
  que pressupõem o setup completo (b6 `config`; b7 `livros`/`plano`/`tinta`/
  `caderno`; b6b inteiro) semeiam `config.json`+`estado.json` sintéticos com
  o marcador `Cálculo ILucas` e conferem com `conferirSementeSintetica`
  antes do spawn. A dependência cruzada `preparar`→`livros`/`config` entre
  corridas é quebrada de propósito (era o defeito). No b6b, o `dormir(9000)`
  vira poll pelo helper `esperar` existente e o marcador é o nome do curso,
  não o caminho do diretório.

**Fora do escopo (declarado):** os demais `provar-tauri-b11f*` — auditoria
rápida: lançam `throw` nos caminhos principais (só o f11 tinha `process.exit(1)`,
já honesto). Ficam os médios/baixos das revisões para fatias seguintes.

**Provas**

- `node --check` ok nos 8 scripts alterados.
- Novo teste de regressão `tests/casca-sondas-honestas.test.mjs` (4 testes):
  4/4 com o código novo e 0/4 com os scripts antigos (stash temporário) —
  falha nos dois sentidos, como no ajuste da regex do R3.
- `npm test` 681/681; `npm run check` sintaxe ok em 282 arquivos.
- cargo/bundle/janela/atualizador: não se aplicam (só scripts de prova,
  nenhum caminho de produto tocado); o CI ×3 roda a suíte completa de qualquer
  forma e é a prova exigida para o FECHADO.

**Limites:** as sondas GUI (f10/f14/f15/f16, b6/b7/b6b e o webdriver) não
foram re-executadas ao vivo nesta fatia — a prova é sintática + o teste de
regressão sobre a fonte. Na prática, sondas que hoje passam caladas passarão
a sair 1 até serem corrigidas nos caminhos que elas exercitam; é o efeito
querido do achado. O screenshot WebDriver nunca foi exercitado ao vivo nesta
máquina (macOS nem roda o driver); a guarda por marcador cobre o risco.
