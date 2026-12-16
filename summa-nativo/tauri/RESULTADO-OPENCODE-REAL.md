# RESULTADO — OpenCode real no Mac com login copiado (fatia opencode-real)

Branch `t3/opencode-real`, base `87aa919`. Prova local no Mac (nunca CI:
rede + login). Nenhum segredo neste arquivo: só ids de provedor/modelo,
estados e custos.

## Linha do tempo

- 15:31–15:35 — inventário: código do porte já fiado ao serve real
  (`detectar`/`iniciar` em `opencode_processo.rs`, `configurar` em
  `opencode_config.rs`, transporte em `tutor.rs`); fake só com
  `SUMMA_NATIVO_TUTOR_FAKE=1`. Binário instalado:
  `~/.opencode/bin/opencode` v2.5.1. Serves do Lucas (27840, 76726,
  90596) intocados. Fiel 1.5.3 em
  `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153` (só leitura).
- 15:36 — snapshot de metadados dos dados reais (só caminho relativo,
  tamanho e mtime; nenhum conteúdo): data 15.127 arquivos /
  1.214.693.325 bytes; config 3.739 arquivos / 70.054.371 bytes.
- 15:37–15:40 — cópia-mestra em
  `/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K/master`
  (`rsync -a` só lendo a origem; destino apagado ao fim).
- 15:44 — listagem sobre a cópia (serve descartável + CLI
  `--standalone`, XDG apontando para a cópia): 5 integrações logadas
  (OpenCode, Claude, Meta, OpenAI, xAI); 91 modelos em 6 provedores;
  custo zero provado na API para `opencode/deepseek-v4.1-flash-free`
  (`cost: [{input: 0, output: 0, cache: {read: 0, write: 0}}]`).
  Achado: `/api/model` e `/api/integration` voltam `data: []` até
  existir uma sessão para o `location.directory`; após
  `POST /api/session`, `/api/model` devolve os 91.
- 15:42 — build do porte desta worktree (assinado, pela trava
  `pesado.sh` + `build-macos-assinado.sh`): `.app` copiado para a
  pasta da fatia na cópia temporária.

## Estado encontrado (real x fake)

- Real: porte sobe `opencode serve --hostname 127.0.0.1 --port 0` com
  senha aleatória de 32 bytes, cwd de workspace próprio, config
  podado da pessoa via `OPENCODE_CONFIG_CONTENT` + travas de
  permissão (espelho de `opencode-personal-config.cjs`/
  `opencode-serve-config.cjs` da fiel) e chave do cofre quando existe.
  O filho herda o ambiente do app: com `XDG_DATA_HOME`/
  `XDG_CONFIG_HOME` da base isolada pré-populados com a cópia, o serve
  lê o login copiado (`auth.json` na cópia).
- Fake: só opt-in de teste (`SUMMA_NATIVO_TUTOR_FAKE=1` →
  `testes-fakes/fake-opencode.mjs`); determinístico no CI.

## Método de isolamento

- Origens reais (`~/.local/share/opencode`, `~/.config/opencode`)
  só foram lidas. Cópia-mestra via `rsync -a` para
  `/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K/master`;
  cópias por aplicativo (`porte/`, `fiel/`) derivadas da mestra.
  Toda a prova escreveu somente nas cópias.
- Cada lançamento (porte e fiel) passou pelo isolamento de captura
  com base temporária; `XDG_DATA_HOME`/`XDG_CONFIG_HOME` da base
  apontaram para a cópia do aplicativo correspondente. O binário foi
  o real instalado nos dois lados: `~/.opencode/bin/opencode` v2.5.1.
- O `.app` do porte foi construído desta worktree (build assinado) e
  guardado dentro da cópia temporária; nunca em `/Applications`.
- Modelo grátis, nunca pago:
  - porte (claro e escuro): `opencode/deepseek-v4.1-flash-free`
    (custo `{input:0, output:0, cache:{read:0, write:0}}` provado via
    `/api/model` do serve da cópia);
  - fiel clara: o mesmo `opencode/deepseek-v4.1-flash-free`
    (aceito pelo host; nome visível no chip da captura);
  - fiel escura: o host recusou esse modelo (`modelUnavailable`,
    catálogo ainda não pronto) e a prova caiu para o próximo grátis
    da cadeia, `opencode-go/muse-ember-1.1-free` (custo zero provado
    do mesmo modo; chip "Muse Ember 1.1 Free" na captura).
- Prompt curto nas quatro corridas: "Responda apenas ok". Retomada =
  fechar o aplicativo e reabrir a mesma base/cópia, conferindo o
  histórico da conversa. Nenhum prompt foi enviado antes de o modelo
  grátis estar selecionado (nas tentativas falhas de digitação o
  banco da cópia permaneceu com 631 mensagens).

## Resultados das provas

- Porte claro (`porte-claro-chat2.png`): prompt enviado pelo caminho
  real (`desk.prompt` → `agent_start` → `agent_settled` no log do
  app), resposta "ok" ("Pensou por 4s"); após reabrir, a conversa
  continuou na base (histórico mantido).
- Porte escuro (`porte-escuro-chat2.png`): dois turnos visíveis na
  mesma conversa após reabrir — o turno do tema claro persistido na
  cópia e o turno novo, ambos respondidos "ok".
- Fiel clara (`fiel-claro-chat2.png`): dois turnos respondidos "ok"
  após reabrir; chip `deepseek-v4.1-flash-free`.
- Fiel escura (`fiel-escuro-chat2.png`): dois turnos respondidos "ok"
  após reabrir; chip `Muse Ember 1.1 Free`.
- Listagem de provedores/modelos:
  - CLI na cópia: 5 integrações logadas (OpenCode, Claude, Meta,
    OpenAI, xAI); 91 modelos em 6 provedores (via `/api/model` após
    criar sessão no serve da cópia).
  - Fiel (os dois temas): `connect` com 125 modelos; provedores
    exibidos apenas `openai=connected, xai=connected`
    (`capturas-opencode-real/fiel-*-provedores.json` e
    `fiel-escuro-provedores.png`).
  - Porte: a captura da tela de provedores não foi obtida de forma
    confiável (o diálogo de configurações não abriu nas tentativas);
    a listagem do porte está provada pela API/CLI acima e pelo envio
    real ao modelo grátis.
- Scripts de prova versionados: `scripts/provar-opencode-real-copia.mjs`
  (porte, via AX) e `scripts/provar-fiel-opencode-real-copia.mjs`
  (fiel, via CDP), com o auxiliar `scripts/ax-definir-valor.swift`.

## Evidências (sanitizadas, neste repo)

Pasta `capturas-opencode-real/`: `porte-claro-chat2.png`,
`porte-escuro-chat2.png`, `fiel-claro-chat2.png`,
`fiel-escuro-chat2.png`, `fiel-escuro-provedores.png`,
`fiel-claro-modelos.json`, `fiel-escuro-modelos.json`,
`fiel-claro-provedores.json`, `fiel-escuro-provedores.json`.
Nenhum token, login ou conteúdo de `auth.json` em qualquer artefato
(varredura por padrões de segredo nos arquivos commitados: só nomes
de variáveis no regex que as remove do ambiente, sem valores).
Capturas poluídas de tentativas falhas ficaram apenas na cópia
temporária e foram apagadas com ela.

## Integridade dos dados reais e cópia

- Antes (15:36): data 15.127 arquivos / 1.214.693.325 bytes; config
  3.739 arquivos / 70.054.371 bytes (só caminho, tamanho e mtime).
- Depois (recomputado sobre `~/.local/share/opencode` e
  `~/.config/opencode`):
  - `data/auth.json`: idêntico — 2.316 bytes e mesmo `mtime_ns` de
    antes; login real intocado.
  - `data`: 14.120 arquivos; 4 alterados (`opencode.db`,
    `opencode.db-wal`, `log/opencode.log`, 1 saída em `shell/`),
    160 novos, 1.167 removidos — escritas dos serves vivos do Lucas
    sobre os dados reais (os processos desta fatia só escreveram nas
    cópias; nenhum `opencode serve` desta fatia ficou vivo ao fim).
  - `config`: 3.739 arquivos, mesmo total; 7 alterados, todos
    symlinks em `node_modules/.bin/`; nenhum arquivo de configuração
    do OpenCode mudou.
- A cópia inteira
  (`/Volumes/Hd 1tb/summa-slices/opencode-real-copia-HfwQ8K`: mestra,
  `porte/`, `fiel/`, `meta/`, `prova/`, `.app`; 4,3 GB medidos antes
  de apagar) foi apagada ao fim desta fatia, depois da coleta das
  evidências acima — diretório confirmado inexistente ao final.
- Disco (`/Volumes/Hd 1tb`, 931 Gi): antes de apagar, 685 Gi usados /
  246 Gi livres (74%); depois, 680 Gi usados / 251 Gi livres (74%).

## Mudanças

Nenhuma mudança em código de produto: o porte já sobe o serve real
(o fake é só opt-in `SUMMA_NATIVO_TUTOR_FAKE=1`). Entram só artefatos
de prova: `scripts/provar-opencode-real-copia.mjs`,
`scripts/provar-fiel-opencode-real-copia.mjs`,
`scripts/ax-definir-valor.swift`, `capturas-opencode-real/` e este
arquivo.

## Testes/gates locais

(Só no Mac; nada rodou em CI — a prova usa rede e o login copiado.)

- `node --check` nos dois scripts de prova: OK.
- `cargo test opencode` (módulos do OpenCode no porte):
  6 passed, 0 failed (328 filtrados); binário principal: 0 testes.
- As quatro corridas de prova ao vivo (porte claro/escuro, fiel
  clara/escura) descritas em "Resultados das provas", com envio ao
  modelo grátis e retomada após reabrir, nos dois temas.
- Varredura de segredos nos arquivos desta entrega: sem valores de
  token/login (só nomes de variáveis no regex de limpeza).

## Lacunas e decisões

- `[~]` Catálogo de modelos diverge: o `connect` da fiel lista 125
  modelos sem o provedor `opencode` (Zen) — `deepseek-v4.1-flash-free`
  ausente do renderer, embora o host às vezes aceite o modelo
  (aceitou no tema claro, recusou no escuro). O porte inclui o modelo
  e o usou nos dois temas. Dono: Duet.
  **DECISÃO PARA O DUET:** manter o porte inclusivo (segue o
  `/api/model` do host) ou espelhar o subconjunto da fiel?
- `[~]` Provedores exibidos divergem: a UI da fiel mostra só
  `openai` e `xai` como conectados, mas a CLI na mesma cópia lista 5
  integrações logadas. Dono: Duet.
  **DECISÃO PARA O DUET:** a tela de provedores do porte deve
  espelhar o subconjunto da fiel ou a lista real do host?
- `[~]` Chip do modelo no rodapé: a fiel mostra o nome do modelo
  (`deepseek-v4.1-flash-free` / `Muse Ember 1.1 Free`); o porte mostra
  "automático" mesmo com modelo grátis selecionado e em uso. Dono:
  Duet (cosmético, sem impacto no envio).
- `[~]` Rótulo da sessão do tutor no porte: "(fake B.3)" aparece
  mesmo com o tutor real conectado (visto em captura de tentativa
  não commitada). Dono: Duet.
- Lacuna menor: a captura da tela de provedores do porte não foi
  obtida (diálogo de configurações não abriu de forma confiável nas
  tentativas); a listagem do porte está provada por API/CLI e pelo
  envio real, não por screenshot.
- Observação (não é divergência porte/fiel): a prontidão do
  catálogo/connect do host é instável sob contenção da máquina
  (timeouts; 91 vs 125 modelos conforme o momento), nos dois lados.
