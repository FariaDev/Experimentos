# Fix paleta (⌘K) — seção Matérias ausente no porte + conferência Matérias 2px (fix-paleta-2, 15/12/2026)

Base `119ae59` (branch `t3/fix-paleta-2`, worktree
`/Volumes/Hd 1tb/summa-slices/fix-paleta-2`). Reaplica na base atual a
correção da fatia antiga `t3/fix-paleta` (`c08c16e`, base `19e4a07`,
nunca mesclada), relendo o código atual em vez de copiar o diff.
Evidência original: varredura G4,
`summa-nativo/fase-1/galeria-paridade/paleta-{claro,escuro}-estrutural.txt`
— `TEXTO div36: fiel="Matérias" porte="Layouts"`, com o item
"Matéria: Livre" sumido junto. A metade "Matérias 2px" da fila já foi
absorvida por `altura-linha` e segue conferida abaixo.

## Progresso

- 15/12/2026 — leitura do pedido, de `regras-comuns.md`, de
  `summa-nativo/REGRAS.md`, das skills pstack indicadas e da referência
  antiga (`git show c08c16e` + `RESULTADO-FIX-PALETA.md` da fatia
  `fix-paleta`). O diff antigo reaplica limpo em conceito: os três
  pontos do shim continuam com a mesma forma na base `119ae59`.
- 15/12/2026 — blast radius: o renderer fiel filtra `mesa-free` em abas
  (`courseTabsOnly`, `tab-choice.mjs:21-23`) e nas linhas de Matérias
  consome `visibleCourses`/`config.courses` (só reais); o único lugar
  que quer a Livre em `courses` é o laço da paleta
  (`src/main.mjs:739-742`), que pula só a matéria ativa. Nenhum
  `courses[0]` de matéria real fora do shim (o de
  `tabs-settings.mjs:62` passa por `courseTabsOnly`).
- 15/12/2026 — `npm ci --cache .npm-cache` (45+ pacotes; `node_modules`
  ignorado pelo git).
- 15/12/2026 — testes novos/ajustados vermelhos na base: config com
  matéria real ativa entregou `courses = ['calculo']` (esperado
  `['mesa-free', 'calculo']`); virgem entregou `[]` (esperado
  `['mesa-free']`); legado entregou `['curso-b1']` (esperado
  `['mesa-free', 'curso-b1']`).
- 15/12/2026 — correção no shim aplicada;
  `casca.html` regenerada só por `scripts/gerar-shim-casca.mjs`
  (CSP: 3 ocorrências do hash novo).
- 15/12/2026 — `node --test tests/*.test.mjs`: 863 testes, 860 pass,
  0 fail, 3 skipped; `npm run check`: sintaxe ok em 329 arquivos;
  `npm run verify:fidelidade`: ok, 673 arquivos.
- 15/12/2026 — recaptura G4 da paleta (porte, claro e escuro) com a
  semente sintética isolada: ver seção Recaptura.

## Causa

O catálogo da paleta é o mesmo dos dois lados
(`paletteAvailableActions()` em `src/main.mjs:680`): a seção
`courses` monta um item por matéria de `getTabsCourses()` (de
`data.courses`), pulando só a ativa
(`course.id === S.currentCourseId`).

- **Fiel** (`course-state-host.cjs`): `allCourses()` é sempre
  `[{id: 'mesa-free', kind: 'free'}, ...live.courses]` e o
  `initialData` entrega `courses: allCourses()`. Com uma matéria real
  ativa, a Livre aparece na paleta como "Matéria: Livre".
- **Porte** (`casca-real/config-metodos.mjs`, modo config):
  `courses` era só `cfg.courses` (matérias reais); a Livre só entrava
  pelo `livrePayload` quando ela mesma era a ativa (ou o estado
  virgem/sem matérias, que também marca `ehLivre`). No legado
  (`dadosIniciais` em `casca-real/shim-boot.mjs`): `courses: [curso]`,
  Livre só no ramo `emLivre19`.

Na semente da G4 (matéria real sintética ativa), o porte entregava
`tabsCourses = [Estudo (B.1)]` e `currentCourseId = Estudo`: o laço
pulava a única matéria e a seção Matérias sumia nos dois temas. Não
é filtro da paleta nem tema — é a lista sem a Livre.

## Mudança

Só no shim (`casca-real/*.mjs`, fora da cópia fiel `casca-real/src/`):

- `config-metodos.mjs` (`construirDadosIniciais`, fim do ramo de
  config): repõe a entrada livre
  (`{kind: 'free', id: 'mesa-free', name: 'Livre'|'Free' por idioma,
  path: ''}`) no início de `courses` quando ela falta — a Livre ativa
  já entrou pelo `livrePayload`, então não duplica.
  `visibleCourses` e `config.courses` continuam só com matérias
  reais. O ramo legado dessa fábrica devolve `deps.dadosLegados`
  cru (como antes); quem o alimenta é o `dadosIniciais` corrigido
  abaixo, então o legado também encabeça com a Livre sem duplicar
  a responsabilidade.
- `shim-boot.mjs` (`dadosIniciais`, legado): `courses` sempre
  `[Livre, curso-b1]`, como o `allCourses` fiel (o ramo `emLivre19`
  reatribui o mesmo par, agora sem redefinir o nome).
- `shim-boot.mjs` (`dadosLegadosB1`): o `path` da casca vai para a
  entrada `curso-b1` buscada por id (antes `courses[0]`, que agora
  é a Livre).
- `shim-boot.mjs` (`getConfig` do `deskReal`): `visibleCourses`
  filtra `mesa-free` (fiel: `boot-ipc-host.mts:107` entrega
  `live.courses`, só reais) — sem isto a Livre viraria uma linha
  editável em Configurações › Matérias. No boot atual o
  `window.desk` público usa o `getConfig` da fábrica de config
  (a sobreposição em `deskComStub`); no legado ele devolve o
  payload de `dadosLegadosB1` sem `visibleCourses`, e o renderer
  cai para `config.courses` (só a real) — o filtro do `deskReal`
  fica como a mesma regra no caminho que hoje está sobreposto.
- `casca.html`: regenerada exclusivamente por
  `scripts/gerar-shim-casca.mjs` (nunca à mão).
- Testes: dois casos novos em `tests/casca-config.test.mjs`
  (matéria real ativa mantém a Livre em `courses` nos dois idiomas,
  fora de `visibleCourses`/`config.courses`, e o "resto menos a
  ativa" que alimenta a seção Matérias é a Livre; Livre ativa não
  duplica), um caso novo em `tests/casca-shim.test.mjs` (getConfig
  legado: linhas de Matérias só com a real) e asserções alinhadas
  ao `allCourses` fiel em `tests/casca-config.test.mjs` (virgem),
  `tests/casca-b11-r16-defaults.test.mjs` (virgem e com config) e
  `tests/casca-shim.test.mjs` (init legado:
  `['mesa-free', 'curso-b1']` + item não-ativo da paleta).

## Matérias 2px (conferência)

O override de `altura-linha` segue na base:
`aplicarEstiloMateriasLineHeight` em `casca-real/shim-boot.mjs`
(`#settings-sec-materias .set-head h3{line-height:24px}...`) com os
dois temas já medidos 7→0 CAIXA pela fatia `altura-linha`. Nada
mudou aqui; `tests/casca-materias-2px.test.mjs` passa (escopo exato
no shim, regra uma vez só, CSS fiel sem line-height, bloco presente
na `casca.html` regenerada).

## Prova

- Vermelho na base (antes da correção), saídas reais de
  `node --test tests/casca-config.test.mjs
  tests/casca-b11-r16-defaults.test.mjs tests/casca-shim.test.mjs`:
  - `paleta: materia ativa real mantem a Livre em courses` —
    actual `[ 'calculo' ]`, expected `[ 'mesa-free', 'calculo' ]`
    (`casca-config.test.mjs:260`);
  - virgem — actual `[]`, expected `[ 'mesa-free' ]`;
  - init legado — actual `[ 'curso-b1' ]`, expected
    `[ 'mesa-free', 'curso-b1' ]` (`casca-shim.test.mjs:25`);
  - o caso "Livre ativa não duplica" já passava na base (o
    `livrePayload` fiel ao fake já encabeçava) e segue verde como
    guarda contra duplicação da correção.
- Verde depois da correção:
  - `node --test tests/*.test.mjs`: **863 testes, 860 pass, 0 fail,
    3 skipped** (15/12/2026);
  - `npm run check`: **sintaxe ok em 329 arquivos**;
  - `npm run verify:fidelidade`: **ok — 673 arquivos** conferem com
    `desk/src v1.5.3` (nenhum byte divergiu; `casca-real/src`
    intocado).
- Recaptura do par paleta: ver seção seguinte.

## Recaptura (par paleta, dois temas)

**Pendência declarada.** A primeira tentativa de recaptura usou um binário
cujo dist não tinha a correção embutida (a semente roda em modo config com
matéria real ativa); o agente pediu rebuild pela trava pesada, mas o turno
encerrou antes do build/recaptura novos, sem log de captura aproveitável.
Não há captura válida desta árvore nesta entrega. O teste comportamental
(casca-config/casca-shim + paleta via `courses`), o `casca.html` gerado
(hash `sha256-j50crAxE50Ly4/5Diuc8bx5aDnqjmzZAFkMByT3b4Sw=`, 3 ocorrências),
o `npm test` do agente (860/860) e o check/fidelidade foram rerodados pela
orquestradora (66/66 nos alvos + guardas). A recaptura estrutural do par
paleta claro/escuro fica para o merge (bundle novo pelo `orq3/suite-mac.sh`;
os itens de captura "Conferir Xournal++"/"Escolher outra janela…" dependem da
fixture `SUMMA_NATIVO_CAPTURA_FIXTURE` de `fix-pastas-2`).

## Limites

- **Dependência da fixture da fatia `fix-pastas-2`:** os itens
  "Conferir Xournal++"/"Escolher outra janela…" da paleta saem de
  `S.captureOk` (de `data.captureAvailable`, que o shim expõe de
  `configCasca.capturarDisponivel`/Ambitus). A checagem que define
  essa disponibilidade é da fatia Pastas (fixture
  `SUMMA_NATIVO_CAPTURA_FIXTURE`, ainda não mesclada); aqui ela só é
  consumida como já exposta. Se a recaptura mostrar esses dois itens
  divergindo da fiel, é essa dependência medida — não regressão
  desta fatia, e nenhum stub foi inventado para escondê-la.
- **Não tocado:** `casca-real/src/` (fiel), CSS/estilos, `ESTADO.md`,
  `PARIDADE.md` e a galeria (a republicação do par é do merge, com a
  orquestradora). `casca.html` só pelo gerador.
- Commit local sem push, na branch `t3/fix-paleta-2`; o merge
  (reconciliação com o remoto e republicação da galeria) é da
  orquestradora.
