# Resultado — plano-residuos (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/plano-residuos`, branch `t3/plano-residuos`, base `summa-nativo/fase-1` `7f64b4cc`.

## Linhas da fiel

- **A17 — Backup/Compartilhar no boot**:
  - `desk/src/boot-host.mts:124`: `let courses=mergeCourses(config,appendLog)` (lista de cursos do boot, não vazia).
  - `desk/src/boot-host.mts:127`: `let courseId = state.courseId===freeId ? freeId : (courses.some(...) ? state.courseId : (courses.find(c=>c.id==='Calculus I')?.id || courses[0]?.id || freeId))` (matéria ativa resolvida contra os cursos; sem matéria cai no `freeId`).
  - `desk/main.cjs:88`: `let config=..., courses=bootStart.courses, courseId=bootStart.courseId, ...`.
  - `desk/main.cjs:270`: `registerBackupHost({..., courses:()=>courses, courseId:()=>courseId, ...})`.
  - `desk/study-backup-host.cjs:51`: `registrar.handle('backup-active-course',()=>services.courseFor(courseId())||{id:courseId(),name:t('free.tab'),path:''})`.
  - `desk/src/study-data/backup-services.cjs:558`: `courseFor: (courseId) => (courses() || []).find((item) => item && item.id === courseId) || null`.
  - `desk/src/backup-panel.mjs:239`: `backup.share.activeCourse` pinta `v.course.name || t('backup.share.noCourse')`.
- **A16 — filtro de `pdfs` no `save`**:
  - `desk/desk-state-host.cjs:34`: `const pdfs=(value.pdfs||[]).slice(0,2).filter(p=>!p?.path||allowed.has(p.path)).map(p=>({path:p.path,page:p.page,zoom:p.zoom,rotation:sanitizeRotation(p.rotation),scrollX:Number(p.scrollX)||0,scrollY:Number(p.scrollY)||0,invert:!!p.invert,minimized:!!p.minimized}));`
  - `allowed` nasce em `desk/src/boot-host.mts:132-133` (`new Set` + `createPdfGrants({allowed})`) e é populado por `pdfGrants` (`desk/pdf-grants.cjs:57-107`), não pelo `value.pdfs`.
- **A18 — `reset` dos painéis restaurados**:
  - `desk/course-state-host.cjs:233`: `pdfGrants.reset(library.map(p=>p.path),(live.state.pdfs||[]).filter(p=>p?.path&&fs.existsSync(p.path)).map(p=>p.path));`
  - Só painel restaurado que existe no disco volta como avulso no `reset`.

## O que mudou no porte

- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - `cursoAtivoIdBackup()` usa `metodosConfig.cursoAtivoConfig()`, `configSemMaterias()` e `ID_LIVRE` (Livre/sem matérias), como a resolução do `courseId` fiel; `cursosBackup()` usa `metodosConfig.configGuardadaAtual()?.courses` e acrescenta cursos adotados na sessão (`estadoEmMemoria.courses`) sem duplicar id. Os dois alimentam `criarBackupShim` em `backupPreguicoso()` (matéria ativa do Compartilhar + lista usada por `backupRun`/`shareExportCourse`/`decorarPlano`).
  - `reiniciarConcessoesLeitor()` virou assíncrona e usa `painelPdfExiste(caminho)` via `casca_stat_simples` (Rust: `std::fs::metadata`, equivalente ao `fs.existsSync` fiel) para os painéis restaurados fora da biblioteca; painel já na biblioteca não consulta o disco (mesmo resultado do `reset` fiel, que ignora `readerPaths` já em `library`). Todos os chamadores aguardam (`init`, `trocarCursoLivre`, `recarregarAposRestaurar`); `openDroppedPDF` no Livre, `freeOpenPdf` e `freeSaveMaterial` refazem o reset como o `initialData()` fiel.
  - `pdfsAutorizadosLeitor()` agora é exatamente `new Set(concessoesLeitor.autorizados())` (biblioteca + avulsos do `pdfGrants`, já com o reset filtrado por existência); `caminhoLeitorAutorizado` e os dois `caminhosAutorizados` (lateral e estudo) usam `caminhosAutorizadosB7()` + `concessoesLeitor.autorizados()`, sem somar `estadoEmMemoria.pdfs` cru.
  - `save`: calcula `pdfs` antes do merge como a fiel — `(estado?.pdfs || []).slice(0,2).filter(p=>!p?.path||allowed.has(p.path)).map(...)` com `sanitizarRotacaoLeitor`, `Number(scrollX/Y)||0`, `invert`/`minimized` booleanos — e grava `pdfs` no `estadoEmMemoria`.
- `summa-nativo/tauri/tests/casca-plano-residuos.test.mjs` (novo): 3 testes comportamentais no shim real (`shim-boot.mjs` com `__TAURI_INTERNALS__.invoke` fake), um por item (A17, A16, A18).
- `summa-nativo/tauri/casca.html`: escrito só pelo gerador (`node scripts/gerar-shim-casca.mjs`), mudou o CSP `sha256-zn5fiNxl8fH+W3gNT8TzSAOV7MOgT/ANLigAYUR1CWU=` → `sha256-fdEAyt8ei27pmWrfhPyDptGd3z1Gohco3yhiralyCgk=` (3 ocorrências).

## Vermelho → verde

- **Vermelho (antes do produto)**: `node --test --test-reporter=spec tests/casca-plano-residuos.test.mjs` →
  `ℹ tests 3`, `ℹ pass 0`, `ℹ fail 3`:
  1. A17: `backupActiveCourse()` devolveu `{id:'calc', name:'Free', path:''}` em vez de `{id:'calc', name:'Cálculo', path:'/materias/calc'}`.
  2. A16: `save` gravou o painel não autorizado `/cofre/NuncaAberto.pdf` e não sanitizou (`invert: 1`, `scrollX: '12'`, `rotation: 45`).
  3. A18: `readPDF('/materias/sumiu.pdf')` resolveu em vez de rejeitar (painel restaurado ausente seguia autorizado).
- **Verde**: `node --test --test-reporter=spec tests/casca-plano-residuos.test.mjs` (arquivo real `tests/casca-plano-residuos.test.mjs`) →
  `ℹ tests 3`, `ℹ pass 3`, `ℹ fail 0`.
  - Adjacentes (15 arquivos: plano-residuos, plano-pdfs-autorizados, editor-p0/p1/p1-recheck/p2, fatia4, fatia19, biblioteca-boot, r3-backup, r3-revisor-fixes, pdf, primeiro-curso-pdf, biblioteca-restante, i18n-p1): `ℹ tests 131`, `ℹ pass 131`, `ℹ fail 0`.
  - `bash -c 'npm test'` inteiro: `ℹ tests 1074`, `ℹ suites 9`, `ℹ pass 1071`, `ℹ fail 0`, `ℹ skipped 3` (duração 57.555 s).

## Gates

- `npm run check`: `check: sintaxe ok em 409 arquivos.` e `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 55 declarações no módulo travado.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador (`node scripts/gerar-shim-casca.mjs` 2×):
  - 1ª: `gerar-shim-casca: CSP sha256-zn5fiNxl8fH+W3gNT8TzSAOV7MOgT/ANLigAYUR1CWU= -> sha256-fdEAyt8ei27pmWrfhPyDptGd3z1Gohco3yhiralyCgk= (3 ocorrências)`
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-fdEAyt8ei27pmWrfhPyDptGd3z1Gohco3yhiralyCgk=)`
  - `shasum -a 256 casca.html` = `5b641d4dfa2e67e137fc621d44315f2c77427fba180e181760a3fac1ba5a62a3`.
- Sem mudança em Rust: nenhum `cargo test`/`cargo build` rodado (pela regra de disco/trava). Sem build do `.app`, sem fiel/app aberto, sem rede real.

## Lacunas / observações

- O par visual do Compartilhar fica para a orquestradora, como combinado no pedido.
- `cursosBackup()` usa `configGuardadaAtual().courses` + cursos adotados na sessão; não replica a descoberta do cofre nem o filtro `fs.existsSync(c.path)` do `mergeCourses` fiel (`desk/courses.cjs:147-173`) — não há `existsSync` síncrono na webview; em produção as pastas da config existem. A ordem/lista de matérias ocultas descobertas pelo cofre pode divergir do `mergeCourses` nesse caso.
- `reiniciarConcessoesLeitor()` usa `casca_stat_simples` assíncrono no lugar de `fs.existsSync`; falha do comando conta como ausente (equivalente ao `false` do `existsSync`).
- Fora do escopo desta fatia (não alterado): `courseSaveMaterial` do porte continua sem o `pdfGrants.addLibrary`/`state.pdfs` do fiel `free-host.cjs:92`; `save` de painel gerado por esse caminho não foi exercitado.
- Nenhum teste/captura contra a fiel real ou `.app`; prova só no shim real em Node com invoke fake.
- Sem diretórios temporários criados pelos testes (fakes em memória); scripts de depuração em `/tmp/debug-a17*.mjs` e log temporário do `npm test` removidos.
