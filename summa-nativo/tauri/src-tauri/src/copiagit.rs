// B.11 R3: backup git do snapshot (git-backup.cjs fiel, núcleo síncrono).
// Repositório próprio em `.mesa-git/` dentro do destino escolhido, HEAD
// fixo em `main`, identidade fixa do Summa, hooks desligados por
// `-c core.hooksPath=/dev/null`, URL com credencial sanitizada e
// repositório não reconhecido recusado antes de qualquer comando.
// Textos pt-BR do locale fiel; a árvore de trabalho é sempre o destino
// git conferido, nunca um caminho do renderer.

use crate::copia::{
    caminho_absoluto_texto, dir_versao, gravar_atomico, ler_json_tolerante, parece_repo_app,
    realpath_tolerante, relacao_caminho,
};
use serde_json::{json, Value};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};

pub const GIT_DIR: &str = ".mesa-git";
pub const LEDGER: &str = "ledger.json";
pub const BRANCH: &str = "main";
const TIMEOUT_MS: u64 = 120000;
const MAX_BUFFER: usize = 64 * 1024 * 1024;

const ALLOWED_REPO_KEYS: &[&str] = &[
    "core.repositoryformatversion",
    "core.filemode",
    "core.bare",
    "core.worktree",
    "core.logallrefupdates",
    "core.ignorecase",
    "core.precomposeunicode",
    "core.symlinks",
];
const HOOK_NOISE: &[&str] = &[".DS_Store", "desktop.ini", "Thumbs.db"];

fn agora_iso() -> String {
    let millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    crate::copia::texto_iso(millis)
}

pub struct SaidaGit {
    pub code: i32,
    pub stdout: String,
    pub stderr: String,
}

/// Runner com prazo e teto de saída SEMPRE (push para host sem resposta não
/// trava o comando; `ls-files` de árvore grande não vira falha falsa).
fn rodar_git(args: &[String], git_dir: Option<&Path>, work_tree: Option<&Path>, cwd: &Path) -> SaidaGit {
    let mut comando = Command::new("git");
    if let Some(dir) = git_dir {
        comando.arg("--git-dir").arg(dir);
    }
    if let Some(tree) = work_tree {
        comando.arg("--work-tree").arg(tree);
    }
    comando
        .args(args)
        .current_dir(cwd)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("GIT_ASKPASS", "");
    let mut filho = match crate::processo::sem_console(&mut comando).spawn() {
        Ok(f) => f,
        Err(e) => {
            return SaidaGit {
                code: 1,
                stdout: String::new(),
                stderr: format!("git indisponível: {e}"),
            }
        }
    };
    let saida_thread = {
        let mut pipe = filho.stdout.take().expect("stdout do git");
        thread::spawn(move || ler_limitado(&mut pipe))
    };
    let erro_thread = {
        let mut pipe = filho.stderr.take().expect("stderr do git");
        thread::spawn(move || ler_limitado(&mut pipe))
    };
    let inicio = Instant::now();
    let limite = Duration::from_millis(TIMEOUT_MS);
    let (code, estourou) = loop {
        match filho.try_wait() {
            Ok(Some(status)) => break (status.code().unwrap_or(1), false),
            Ok(None) => {
                if inicio.elapsed() > limite {
                    let _ = filho.kill();
                    let _ = filho.wait();
                    break (1, true);
                }
                thread::sleep(Duration::from_millis(25));
            }
            Err(_) => {
                let _ = filho.kill();
                break (1, false);
            }
        }
    };
    let stdout = saida_thread.join().unwrap_or_default();
    let stderr = erro_thread.join().unwrap_or_default();
    let estourou_buffer = stdout.len() > MAX_BUFFER || stderr.len() > MAX_BUFFER;
    let mut texto_erro = String::from_utf8_lossy(&stderr).into_owned();
    if estourou {
        texto_erro = if !texto_erro.is_empty() {
            format!("git demorou demais (limite de {TIMEOUT_MS} ms) — {texto_erro}")
        } else {
            format!("git demorou demais (limite de {TIMEOUT_MS} ms)")
        };
    } else if estourou_buffer {
        texto_erro = format!("saída do git passou do limite de {MAX_BUFFER} bytes");
    }
    SaidaGit {
        code: if estourou || estourou_buffer { 1 } else { code },
        stdout: String::from_utf8_lossy(&stdout).into_owned(),
        stderr: texto_erro,
    }
}

fn ler_limitado(pipe: &mut impl Read) -> Vec<u8> {
    let mut buf = Vec::new();
    let mut chunk = [0u8; 65536];
    loop {
        match pipe.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => {
                if buf.len() <= MAX_BUFFER {
                    buf.extend_from_slice(&chunk[..n]);
                }
            }
            Err(_) => break,
        }
    }
    buf
}

fn git_disponivel(cwd: &Path) -> (bool, String) {
    let probe = rodar_git(&["--version".to_string()], None, None, cwd);
    if probe.code != 0 {
        let erro = probe.stderr.trim();
        return (false, if erro.is_empty() { "git indisponível".to_string() } else { erro.to_string() });
    }
    (true, probe.stdout.trim().to_string())
}

fn ref_format_suportado(versao: &str) -> bool {
    let mut partes = versao.split_whitespace();
    let mut major = 0u64;
    let mut minor = 0u64;
    while let Some(trecho) = partes.next() {
        let digitos: String = trecho.chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
        if digitos.contains('.') {
            let mut pedaços = digitos.split('.');
            major = pedaços.next().and_then(|p| p.parse().ok()).unwrap_or(0);
            minor = pedaços.next().and_then(|p| p.parse().ok()).unwrap_or(0);
            break;
        }
    }
    major > 2 || (major == 2 && minor >= 45)
}

/// URL com credencial embutida NUNCA é gravada (o git usa a autenticação do
/// usuário); `scp`-like (`git@host:path`) não carrega senha e fica.
pub fn sanitizar_remoto(url: &str) -> (String, bool, String) {
    let valor = url.trim();
    if valor.is_empty() {
        return (String::new(), false, String::new());
    }
    let bytes = valor.as_bytes();
    let mut i = 0usize;
    while i < bytes.len() {
        let b = bytes[i];
        let eh_inicio = i == 0 && b.is_ascii_alphabetic();
        let eh_esquema = b.is_ascii_alphanumeric() || b == b'+' || b == b'-' || b == b'.';
        if !(eh_inicio || eh_esquema) {
            break;
        }
        i += 1;
    }
    if valor[i..].starts_with("://") {
        let depois = &valor[i + 3..];
        let fim_autoridade = depois.find('/').unwrap_or(depois.len());
        let autoridade = &depois[..fim_autoridade];
        if let Some(pos) = autoridade.rfind('@') {
            let sem_usuario = format!("{}://{}{}", &valor[..i], &autoridade[pos + 1..], &depois[fim_autoridade..]);
            let resto = &sem_usuario[i + 3..];
            let host = resto.split('/').next().unwrap_or("");
            let invalido = host.is_empty()
                || host.contains('@')
                || host.chars().any(char::is_whitespace);
            if invalido {
                return (String::new(), true, "URL com credencial embutida não pode ser gravada".to_string());
            }
            let limpa = sem_usuario.strip_suffix('/').unwrap_or(&sem_usuario).to_string();
            return (
                limpa,
                true,
                "credencial embutida removida da URL (o git usa a autenticação do usuário)".to_string(),
            );
        }
    }
    (valor.to_string(), false, String::new())
}

pub struct RepoGitBackup {
    dest: PathBuf,
    git_dir: PathBuf,
    ledger_file: PathBuf,
    ops_dir: PathBuf,
    backup_dir: PathBuf,
    runtime_root: PathBuf,
    raizes_app: Vec<String>,
    ignore_lines: Vec<String>,
}

impl RepoGitBackup {
    pub fn novo(
        git_root: &str,
        destino_versoes: &str,
        runtime: &str,
        raizes_app: Vec<String>,
    ) -> Result<Self, String> {
        if git_root.trim().is_empty() {
            return Err(format!(
                "raiz do destino git inválida: recebido {git_root:?}; esperado caminho absoluto."
            ));
        }
        let dest = realpath_tolerante(&caminho_absoluto_texto(git_root, "destino git")?);
        let backup_dir = if destino_versoes.trim().is_empty() {
            PathBuf::new()
        } else {
            realpath_tolerante(&caminho_absoluto_texto(destino_versoes, "destino")?)
        };
        let runtime_root = if runtime.trim().is_empty() {
            PathBuf::new()
        } else {
            crate::copia::assert_runtime_eh_casca(&caminho_absoluto_texto(runtime, "runtime")?)?
        };
        let mut ignore_lines = vec![
            format!("{GIT_DIR}/"),
            "mesas/".to_string(),
            LEDGER.to_string(),
        ];
        if !backup_dir.as_os_str().is_empty() && backup_dir.starts_with(&dest) && backup_dir != dest {
            if let Ok(rel) = backup_dir.strip_prefix(&dest) {
                ignore_lines.push(format!("{}/", rel.to_string_lossy().replace('\\', "/")));
            }
        }
        Ok(Self {
            ledger_file: dest.join(LEDGER),
            ops_dir: dest.join("mesas"),
            git_dir: dest.join(GIT_DIR),
            raizes_app,
            runtime_root,
            backup_dir,
            ignore_lines,
            dest,
        })
    }

    fn run_plain(&self, args: &[String]) -> SaidaGit {
        rodar_git(args, None, None, &self.dest)
    }

    fn run(&self, args: &[String]) -> Result<SaidaGit, String> {
        self.assert_repo_trusted()?;
        Ok(rodar_git(args, Some(&self.git_dir), Some(&self.dest), &self.dest))
    }

    fn git(&self, args: &[String]) -> Result<SaidaGit, String> {
        let resultado = self.run(args)?;
        if resultado.code != 0 {
            let detalhe = if !resultado.stderr.trim().is_empty() {
                resultado.stderr.trim().to_string()
            } else {
                resultado.stdout.trim().to_string()
            };
            return Err(format!("git {} falhou: {detalhe}", args.join(" ")));
        }
        Ok(resultado)
    }

    fn head(&self) -> String {
        match self.run(&["rev-parse".to_string(), "HEAD".to_string()]) {
            Ok(r) if r.code == 0 => r.stdout.trim().to_string(),
            _ => String::new(),
        }
    }

    fn assert_repo_trusted(&self) -> Result<(), String> {
        if !self.git_dir.exists() {
            return Ok(());
        }
        for probe in [
            self.git_dir.clone(),
            self.git_dir.join("config"),
            self.git_dir.join("hooks"),
        ] {
            if let Ok(meta) = fs::symlink_metadata(&probe) {
                if meta.file_type().is_symlink() {
                    let nome = probe
                        .file_name()
                        .map(|n| n.to_string_lossy().into_owned())
                        .unwrap_or_default();
                    return Err(format!(
                        "repositório git não reconhecido (link simbólico em {nome}); escolha outra pasta ou apague o .mesa-git — nada foi apagado e o backup em snapshot continua valendo."
                    ));
                }
            }
        }
        let config_file = self.git_dir.join("config");
        let listed = self.run_plain(&[
            "config".to_string(),
            "--file".to_string(),
            config_file.to_string_lossy().into_owned(),
            "--list".to_string(),
        ]);
        if listed.code != 0 {
            let detalhe = {
                let d = if !listed.stderr.trim().is_empty() {
                    listed.stderr.trim()
                } else {
                    listed.stdout.trim()
                };
                d.chars().take(200).collect::<String>()
            };
            return Err(format!(
                "repositório git não reconhecido ({detalhe}); escolha outra pasta ou apague o .mesa-git — nada foi apagado e o backup em snapshot continua valendo."
            ));
        }
        let mut ruins: Vec<String> = Vec::new();
        for linha in listed.stdout.lines() {
            if linha.trim().is_empty() {
                continue;
            }
            let chave = linha.split('=').next().unwrap_or("").trim().to_lowercase();
            if !ALLOWED_REPO_KEYS.contains(&chave.as_str()) && !ruins.contains(&chave) {
                ruins.push(chave);
            }
        }
        if !ruins.is_empty() {
            let trecho: Vec<String> = ruins.iter().take(3).cloned().collect();
            return Err(format!(
                "repositório git não reconhecido (chave não reconhecida: {}); escolha outra pasta ou apague o .mesa-git — nada foi apagado e o backup em snapshot continua valendo.",
                trecho.join(", ")
            ));
        }
        let hooks = fs::read_dir(self.git_dir.join("hooks"))
            .map(|l| {
                l.flatten()
                    .map(|e| e.file_name().to_string_lossy().into_owned())
                    .collect::<Vec<String>>()
            })
            .unwrap_or_default();
        let estranhos: Vec<String> = hooks
            .into_iter()
            .filter(|n| !n.ends_with(".sample") && !HOOK_NOISE.contains(&n.as_str()))
            .take(3)
            .collect();
        if !estranhos.is_empty() {
            return Err(format!(
                "repositório git não reconhecido (gancho em hooks/: {}); escolha outra pasta ou apague o .mesa-git — nada foi apagado e o backup em snapshot continua valendo.",
                estranhos.join(", ")
            ));
        }
        Ok(())
    }

    fn ensure_gitignore(&self) -> Result<(), String> {
        let wanted = format!("{}\n", self.ignore_lines.join("\n"));
        let atual = crate::config::ler_texto_com_retry(&self.dest.join(".gitignore")).unwrap_or_default();
        if atual == wanted {
            return Ok(());
        }
        gravar_atomico(&self.dest.join(".gitignore"), &wanted, 1024 * 1024)?;
        Ok(())
    }

    pub fn ensure_root(&self) -> Result<bool, String> {
        if let Some(clash) = parece_repo_app(&self.dest, &self.raizes_app) {
            return Err(format!(
                "destino git não pode ficar dentro do repositório do aplicativo ({clash}). Escolha uma pasta separada."
            ));
        }
        if !self.runtime_root.as_os_str().is_empty()
            && relacao_caminho(&self.dest, &self.runtime_root).sobrepoe
        {
            return Err("o destino git não pode ser o runtime da Summa nem estar dentro/ao redor dele.".to_string());
        }
        if !self.backup_dir.as_os_str().is_empty() {
            if self.backup_dir == self.dest {
                return Err("o destino git não pode ser a mesma pasta das versões de backup.".to_string());
            }
            if self.backup_dir.starts_with(&self.dest)
                && self.backup_dir.parent() != Some(self.dest.as_path())
            {
                return Err("a pasta das versões precisa ser uma filha direta do destino git para o commit não apagá-la.".to_string());
            }
        }
        fs::create_dir_all(&self.dest)
            .map_err(|e| format!("não foi possível criar {}: {e}", self.dest.display()))?;
        if self.git_dir.exists() {
            self.assert_repo_trusted()?;
            return Ok(false);
        }
        for nome in [".git", GIT_DIR] {
            let sonda = self.dest.join(nome);
            if fs::symlink_metadata(&sonda).is_ok() {
                return Err(format!(
                    "destino já tem um repositório git ({}); escolha uma pasta vazia.",
                    sonda.display()
                ));
            }
        }
        let mut permitidos: Vec<String> = vec![
            ".gitignore".to_string(),
            LEDGER.to_string(),
            "auto.json".to_string(),
            "mesa-backup.json".to_string(),
            ".DS_Store".to_string(),
        ];
        if !self.backup_dir.as_os_str().is_empty()
            && self.backup_dir.parent() == Some(self.dest.as_path())
        {
            if let Some(nome) = self.backup_dir.file_name() {
                permitidos.push(nome.to_string_lossy().into_owned());
            }
        }
        let desconhecidos: Vec<String> = fs::read_dir(&self.dest)
            .map(|l| {
                l.flatten()
                    .map(|e| e.file_name().to_string_lossy().into_owned())
                    .filter(|n| !permitidos.contains(n))
                    .collect()
            })
            .unwrap_or_default();
        if !desconhecidos.is_empty() {
            let mut nomes = desconhecidos.iter().take(3).cloned().collect::<Vec<_>>().join(", ");
            if desconhecidos.len() > 3 {
                nomes.push_str(", …");
            }
            return Err(format!(
                "a pasta do git não está vazia ({nomes}); escolha uma pasta vazia para o backup git."
            ));
        }
        let (disponivel, detalhe) = git_disponivel(&self.dest);
        if !disponivel {
            return Err(format!("git não encontrado: {detalhe}"));
        }
        let init_base: Vec<String> = [
            "init", "-q", "--bare", "--template=", "--object-format=sha1",
        ]
        .iter()
        .map(|s| s.to_string())
        .collect();
        let mut init_args = init_base.clone();
        let com_ref_format = ref_format_suportado(&detalhe);
        if com_ref_format {
            init_args.push("--ref-format=files".to_string());
        }
        let mut init_args_full = init_args.clone();
        init_args_full.push(GIT_DIR.to_string());
        let mut init = self.run_plain(&init_args_full);
        if init.code != 0
            && com_ref_format
            && (init.stderr.contains("ref-format") || init.stderr.to_lowercase().contains("unknown option"))
        {
            let _ = fs::remove_dir_all(&self.git_dir);
            let mut base_full = init_base.clone();
            base_full.push(GIT_DIR.to_string());
            init = self.run_plain(&base_full);
        }
        if init.code != 0 {
            return Err(format!(
                "não foi possível criar o repositório: {}",
                init.stderr.trim()
            ));
        }
        let _ = fs::create_dir_all(self.git_dir.join("hooks"));
        if let Err(e) = self.assert_repo_trusted() {
            let _ = fs::remove_dir_all(&self.git_dir);
            return Err(e);
        }
        let identity_like = |args: &[&str]| -> Vec<String> {
            args.iter().map(|s| s.to_string()).collect()
        };
        let head_ref = self.run(&identity_like(&[
            "symbolic-ref",
            "HEAD",
            &format!("refs/heads/{BRANCH}"),
        ]));
        let bare = self.run(&identity_like(&["config", "core.bare", "false"]));
        let worktree = self.run(&identity_like(&[
            "config",
            "core.worktree",
            &self.dest.to_string_lossy(),
        ]));
        let ok = |r: &Result<SaidaGit, String>| matches!(r, Ok(s) if s.code == 0);
        if !ok(&head_ref) || !ok(&bare) || !ok(&worktree) {
            return Err("não foi possível preparar o repositório de backup".to_string());
        }
        let exclude_file = self.git_dir.join("info").join("exclude");
        if let Some(pai) = exclude_file.parent() {
            let _ = fs::create_dir_all(pai);
        }
        if !exclude_file.exists() {
            let _ = crate::config::gravar_atomico(&exclude_file, format!("{GIT_DIR}/\n").as_bytes());
        }
        self.ensure_gitignore()?;
        Ok(true)
    }

    fn ler_ledger(&self) -> Value {
        match ler_json_tolerante(&self.ledger_file, 4 * 1024 * 1024) {
            Some(v @ Value::Object(_)) => v,
            _ => json!({"version": 1, "commits": [], "last": Value::Null, "push": Value::Null}),
        }
    }

    fn gravar_ledger(&self, patch: &Value) -> Result<Value, String> {
        let mut proximo = self.ler_ledger();
        if let (Some(obj), Some(patch_obj)) = (proximo.as_object_mut(), patch.as_object()) {
            for (chave, valor) in patch_obj {
                obj.insert(chave.clone(), valor.clone());
            }
        }
        if let Some(obj) = proximo.as_object_mut() {
            obj.insert("version".to_string(), json!(1));
            obj.insert("updatedAt".to_string(), json!(agora_iso()));
        }
        gravar_atomico(
            &self.ledger_file,
            &format!("{}\n", serde_json::to_string_pretty(&proximo).unwrap_or_default()),
            4 * 1024 * 1024,
        )?;
        Ok(proximo)
    }

    fn apply_tree(&self, snapshot_dir: &Path, tree_id: &str) -> Result<u64, String> {
        let source = snapshot_dir.join("data");
        if !source.exists() {
            let base = snapshot_dir
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default();
            return Err(format!("snapshot {base} sem dados: esperada a pasta data/"));
        }
        let state_dir = self.ops_dir.join(tree_id);
        let _ = fs::remove_dir_all(&state_dir);
        fs::create_dir_all(&state_dir)
            .map_err(|e| format!("não foi possível criar {}: {e}", state_dir.display()))?;
        let mut journal = json!({
            "treeId": tree_id,
            "snapshot": snapshot_dir
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default(),
            "started": agora_iso(),
            "copied": 0,
        });
        gravar_atomico(
            &state_dir.join("journal.json"),
            &format!("{}\n", serde_json::to_string_pretty(&journal).unwrap_or_default()),
            1024 * 1024,
        )?;
        let mut copiados = 0u64;
        copiar_arvore(&source, &state_dir, &mut copiados)?;
        if let Some(obj) = journal.as_object_mut() {
            obj.insert("copied".to_string(), json!(copiados));
        }
        gravar_atomico(
            &state_dir.join("journal.json"),
            &format!("{}\n", serde_json::to_string_pretty(&journal).unwrap_or_default()),
            1024 * 1024,
        )?;
        for entrada in fs::read_dir(&self.dest).map_err(|e| format!("falha ao listar {}: {e}", self.dest.display()))?.flatten() {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            if nome == GIT_DIR || nome == LEDGER || nome == "mesas" || nome == ".gitignore" {
                continue;
            }
            if !self.backup_dir.as_os_str().is_empty()
                && realpath_tolerante(&entrada.path()) == self.backup_dir
            {
                continue;
            }
            let _ = fs::remove_dir_all(entrada.path()).or_else(|_| fs::remove_file(entrada.path()));
        }
        for entrada in fs::read_dir(&state_dir).map_err(|e| format!("falha ao listar {}: {e}", state_dir.display()))?.flatten() {
            if entrada.file_name().to_string_lossy() == "journal.json" {
                continue;
            }
            crate::config::renomear_com_retry(&entrada.path(), &self.dest.join(entrada.file_name()))
                .map_err(|e| format!("não foi possível mover {}: {e}", entrada.path().display()))?;
        }
        if state_dir.join("journal.json").exists() {
            if let Some(obj) = journal.as_object_mut() {
                obj.insert("finished".to_string(), json!(true));
                obj.insert("finishedAt".to_string(), json!(agora_iso()));
            }
            let _ = gravar_atomico(
                &state_dir.join("journal.json"),
                &format!("{}\n", serde_json::to_string_pretty(&journal).unwrap_or_default()),
                1024 * 1024,
            );
        }
        Ok(copiados)
    }

    pub fn commit_snapshot(
        &self,
        snapshot_dir: &Path,
        manifest: &Value,
    ) -> Result<Value, String> {
        let id = manifest.get("id").and_then(Value::as_str).unwrap_or("");
        if id.is_empty() {
            return Err(format!(
                "manifesto do snapshot inválido: recebido {}; esperado objeto com {{id, format: 1}}.",
                manifest
            ));
        }
        let formato = manifest.get("format").and_then(Value::as_u64).unwrap_or(0);
        if formato != 1 {
            return Err(format!("manifesto de formato desconhecido ({formato})"));
        }
        self.ensure_root()?;
        let antes = self.head();
        self.apply_tree(snapshot_dir, id)?;
        self.ensure_gitignore()?;
        let clean_config: Vec<String> = compila([
            "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null",
            "-c", "core.fsmonitor=false", "-c", "merge.autoEditMixedEOLs=false",
        ]);
        let mut add_args = clean_config.clone();
        add_args.extend(compila(["add", "-A", "--", "."]));
        self.git(&add_args)?;
        let staged = self
            .run(&compila(["diff", "--cached", "--name-only"]))?
            .stdout
            .trim()
            .to_string();
        let mensagem = mensagem_commit(manifest);
        let mut cometido = false;
        if !staged.is_empty() {
            let mut commit_args: Vec<String> = compila(["-c", "user.name=Summa", "-c", "user.email=mesa@localhost"]);
            commit_args.extend(clean_config.iter().cloned());
            commit_args.extend(compila(["commit", "-q", "-m", &mensagem]));
            self.git(&commit_args)?;
            cometido = true;
        }
        let depois = self.head();
        let arquivos = manifest
            .get("counts")
            .and_then(|c| c.get("entries"))
            .and_then(Value::as_u64)
            .unwrap_or(0);
        let bytes = manifest
            .get("counts")
            .and_then(|c| c.get("bytes"))
            .and_then(Value::as_u64)
            .unwrap_or(0);
        let entrada = json!({
            "id": id,
            "commit": depois,
            "at": agora_iso(),
            "reason": manifest.get("reason").and_then(Value::as_str).unwrap_or(""),
            "files": arquivos,
            "bytes": bytes,
            "message": if cometido { mensagem.clone() } else { "sem mudanças".to_string() },
        });
        let ledger = self.ler_ledger();
        let mut commits: Vec<Value> = vec![entrada.clone()];
        if let Some(anterior) = ledger.get("commits").and_then(Value::as_array) {
            commits.extend(anterior.iter().cloned());
        }
        commits.truncate(50);
        let inicial = ledger
            .get("initial")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
            .unwrap_or_else(|| if !antes.is_empty() { antes.clone() } else { depois.clone() });
        self.gravar_ledger(&json!({
            "last": entrada,
            "commits": commits,
            "initial": inicial,
        }))?;
        Ok(json!({
            "committed": cometido,
            "commit": depois,
            "previous": antes,
            "snapshotId": id,
            "pushed": false,
            "reason": "sem remoto",
        }))
    }

    pub fn push(&self, remote: &str) -> Result<Value, String> {
        let (limpa, _insegura, motivo) = sanitizar_remoto(remote);
        if limpa.is_empty() {
            let erro = if !motivo.is_empty() { motivo } else { "remoto vazio".to_string() };
            self.gravar_ledger(&json!({"push": {"at": agora_iso(), "ok": false, "error": erro.clone()}}))?;
            return Ok(json!({"pushed": false, "error": erro}));
        }
        let clean_config: Vec<String> = compila([
            "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null",
            "-c", "core.fsmonitor=false", "-c", "merge.autoEditMixedEOLs=false",
        ]);
        let mut args = clean_config;
        args.extend(compila([
            "push", "--no-verify", &limpa, &format!("HEAD:refs/heads/{BRANCH}"),
        ]));
        let resultado = self.run(&args)?;
        let ok = resultado.code == 0;
        let erro = if ok {
            String::new()
        } else if !resultado.stderr.trim().is_empty() {
            resultado.stderr.trim().chars().take(2000).collect()
        } else {
            resultado.stdout.trim().chars().take(2000).collect()
        };
        let erro_completo = if ok {
            String::new()
        } else if !resultado.stderr.trim().is_empty() {
            resultado.stderr.trim().to_string()
        } else {
            resultado.stdout.trim().to_string()
        };
        self.gravar_ledger(&json!({"push": {
            "at": agora_iso(), "ok": ok, "remote": limpa, "branch": BRANCH, "error": erro,
        }}))?;
        Ok(json!({
            "pushed": ok,
            "remote": limpa,
            "branch": BRANCH,
            "error": erro_completo,
        }))
    }

    pub fn set_remote(&self, url: &str) -> Result<Value, String> {
        self.ensure_root()?;
        let (limpa, insegura, motivo) = sanitizar_remoto(url);
        if insegura && limpa.is_empty() {
            return Err(motivo);
        }
        self.gravar_ledger(&json!({"remote": limpa, "remoteAt": agora_iso()}))?;
        Ok(json!({"url": limpa, "insecure": insegura, "reason": motivo}))
    }

    pub fn status(&self) -> Result<Value, String> {
        let existe = self.git_dir.exists();
        let ledger = self.ler_ledger();
        let mut arquivos = 0u64;
        let mut bytes = 0u64;
        let mut rastreados = 0u64;
        if existe {
            if let Ok(listagem) = self.run(&compila(["ls-files"])) {
                if listagem.code == 0 {
                    rastreados = listagem.stdout.lines().filter(|l| !l.is_empty()).count() as u64;
                }
            }
            contar_arvore(&self.dest, &mut arquivos, &mut bytes);
        }
        Ok(json!({
            "available": existe,
            "dest": self.dest.to_string_lossy(),
            "gitDir": self.git_dir.to_string_lossy(),
            "head": if existe { self.head() } else { String::new() },
            "tracked": rastreados,
            "files": arquivos,
            "bytes": bytes,
            "commits": ledger.get("commits").and_then(Value::as_array).map(|a| a.len() as u64).unwrap_or(0),
            "last": ledger.get("last").cloned().unwrap_or(Value::Null),
            "push": ledger.get("push").cloned().unwrap_or(Value::Null),
            "remote": ledger.get("remote").and_then(Value::as_str).unwrap_or(""),
            "branch": BRANCH,
        }))
    }

    pub fn recover(&self) -> Result<Value, String> {
        let mut limpos: Vec<String> = Vec::new();
        let mut reset = false;
        if !self.git_dir.exists() {
            return Ok(json!({"reset": false, "cleaned": limpos, "head": ""}));
        }
        if let Ok(leituras) = fs::read_dir(&self.ops_dir) {
            for entrada in leituras.flatten() {
                let nome = entrada.file_name().to_string_lossy().into_owned();
                let state_dir = entrada.path();
                let journal = ler_json_tolerante(&state_dir.join("journal.json"), 1024 * 1024);
                let terminou = journal
                    .as_ref()
                    .and_then(|j| j.get("finished"))
                    .and_then(Value::as_bool)
                    == Some(true);
                let _ = fs::remove_dir_all(&state_dir);
                if !terminou {
                    limpos.push(nome);
                }
            }
        }
        let suja = self
            .run(&compila(["status", "--porcelain"]))?
            .stdout
            .trim()
            .to_string();
        if !suja.is_empty() {
            let clean_config: Vec<String> = compila([
                "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null",
                "-c", "core.fsmonitor=false", "-c", "merge.autoEditMixedEOLs=false",
            ]);
            if !self.head().is_empty() {
                let mut args = clean_config.clone();
                args.extend(compila(["reset", "--hard", "HEAD"]));
                let reset_saida = self.run(&args)?;
                if reset_saida.code != 0 {
                    return Err(format!(
                        "não foi possível recuperar a árvore do backup: {}",
                        reset_saida.stderr.trim()
                    ));
                }
                reset = true;
            }
            let mut args = clean_config;
            args.extend(compila(["clean", "-fd", "--", "."]));
            let limpeza = self.run(&args)?;
            if limpeza.code != 0 {
                return Err(format!(
                    "não foi possível recuperar a árvore do backup: {}",
                    limpeza.stderr.trim()
                ));
            }
        }
        Ok(json!({"reset": reset, "cleaned": limpos, "head": self.head()}))
    }

    pub fn integrate(
        &self,
        snapshot_dir: &Path,
        manifest: &Value,
        _remote: &str,
    ) -> Result<Value, String> {
        let created = self.ensure_root()?;
        let resultado = self.commit_snapshot(snapshot_dir, manifest)?;
        let id = manifest.get("id").and_then(Value::as_str).unwrap_or("");
        self.gravar_ledger(&json!({"git": {
            "snapshotId": id,
            "commit": resultado.get("commit").cloned().unwrap_or(Value::Null),
            "committed": resultado.get("committed").cloned().unwrap_or(json!(false)),
            "pushed": false,
            "pushError": resultado.get("error").and_then(Value::as_str).unwrap_or(""),
            "at": agora_iso(),
        }}))?;
        let mut saida = resultado;
        if let Some(obj) = saida.as_object_mut() {
            obj.insert("created".to_string(), json!(created));
        }
        Ok(saida)
    }
}

fn compila<const N: usize>(itens: [&str; N]) -> Vec<String> {
    itens.iter().map(|s| s.to_string()).collect()
}

fn copiar_arvore(de: &Path, para: &Path, copiados: &mut u64) -> Result<(), String> {
    for entrada in fs::read_dir(de)
        .map_err(|e| format!("não foi possível listar {}: {e}", de.display()))?
        .flatten()
    {
        let origem = entrada.path();
        let destino = para.join(entrada.file_name());
        let tipo = entrada
            .file_type()
            .map_err(|e| format!("não foi possível ler {}: {e}", origem.display()))?;
        if tipo.is_dir() {
            fs::create_dir_all(&destino)
                .map_err(|e| format!("não foi possível criar {}: {e}", destino.display()))?;
            copiar_arvore(&origem, &destino, copiados)?;
        } else if tipo.is_file() {
            fs::copy(&origem, &destino)
                .map_err(|e| format!("não foi possível copiar {}: {e}", origem.display()))?;
            *copiados += 1;
        }
    }
    Ok(())
}

fn contar_arvore(dir: &Path, arquivos: &mut u64, bytes: &mut u64) {
    let Ok(leituras) = fs::read_dir(dir) else { return };
    for entrada in leituras.flatten() {
        if entrada.file_name().to_string_lossy() == GIT_DIR {
            continue;
        }
        let caminho = entrada.path();
        let Ok(tipo) = entrada.file_type() else { continue };
        if tipo.is_dir() {
            contar_arvore(&caminho, arquivos, bytes);
        } else if tipo.is_file() {
            if let Ok(meta) = fs::metadata(&caminho) {
                *bytes += meta.len();
                *arquivos += 1;
            }
        }
    }
}

fn mensagem_commit(manifest: &Value) -> String {
    let motivo_bruto = manifest.get("reason").and_then(Value::as_str).unwrap_or("manual");
    let rotulo_bruto = manifest.get("label").and_then(Value::as_str).unwrap_or("");
    let motivo: String = motivo_bruto.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(60).collect();
    let rotulo: String = rotulo_bruto.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(80).collect();
    let id = manifest.get("id").and_then(Value::as_str).unwrap_or("");
    if rotulo.is_empty() {
        format!("backup {id}: {motivo}")
    } else {
        format!("backup {id}: {motivo} — {rotulo}")
    }
}

fn repo_de(
    git_root: &str,
    destino_versoes: &str,
    runtime: &str,
    raizes_app: Vec<String>,
) -> Result<RepoGitBackup, String> {
    RepoGitBackup::novo(git_root, destino_versoes, runtime, raizes_app)
}

#[tauri::command]
pub fn casca_git_integrar(
    git_root: String,
    destino_versoes: String,
    runtime: String,
    raizes_app: Vec<String>,
    snapshot_dir: String,
    manifesto: Value,
    remoto: String,
) -> Result<Value, String> {
    let repo = repo_de(&git_root, &destino_versoes, &runtime, raizes_app)?;
    let id = manifesto.get("id").and_then(Value::as_str).unwrap_or("");
    if id.is_empty() {
        return Err(format!(
            "manifesto do snapshot inválido: recebido {}; esperado objeto com {{id, format: 1}}.",
            manifesto
        ));
    }
    let destino_caminho = caminho_absoluto_texto(&destino_versoes, "destino")?;
    let esperado = dir_versao(&destino_caminho, id)?;
    let recebido = caminho_absoluto_texto(&snapshot_dir, "snapshot")?;
    if realpath_tolerante(&recebido) != realpath_tolerante(&esperado) {
        return Err(format!(
            "snapshot inválido: recebido {}; esperado {}.",
            recebido.display(),
            esperado.display()
        ));
    }
    repo.integrate(&esperado, &manifesto, &remoto)
}

#[tauri::command]
pub fn casca_git_enviar(
    git_root: String,
    destino_versoes: String,
    runtime: String,
    raizes_app: Vec<String>,
    remoto: String,
) -> Result<Value, String> {
    let repo = repo_de(&git_root, &destino_versoes, &runtime, raizes_app)?;
    repo.push(&remoto)
}

#[tauri::command]
pub fn casca_git_definir_remoto(
    git_root: String,
    destino_versoes: String,
    runtime: String,
    raizes_app: Vec<String>,
    url: String,
) -> Result<Value, String> {
    let repo = repo_de(&git_root, &destino_versoes, &runtime, raizes_app)?;
    repo.set_remote(&url)
}

#[tauri::command]
pub fn casca_git_estado(
    git_root: String,
    destino_versoes: String,
    runtime: String,
    raizes_app: Vec<String>,
) -> Result<Value, String> {
    let repo = repo_de(&git_root, &destino_versoes, &runtime, raizes_app)?;
    repo.status()
}

#[tauri::command]
pub fn casca_git_recuperar(
    git_root: String,
    destino_versoes: String,
    runtime: String,
    raizes_app: Vec<String>,
) -> Result<Value, String> {
    let repo = repo_de(&git_root, &destino_versoes, &runtime, raizes_app)?;
    repo.recover()
}

#[cfg(test)]
mod testes_copiagit {
    use super::*;

    #[test]
    fn remoto_com_credencial_eh_sanitizado() {
        let (url, insegura, _motivo) = sanitizar_remoto("https://user:token@github.com/u/r.git/");
        assert_eq!(url, "https://github.com/u/r.git");
        assert!(insegura);
        let (scp, insegura2, _) = sanitizar_remoto("git@github.com:u/r.git");
        assert_eq!(scp, "git@github.com:u/r.git");
        assert!(!insegura2);
        let (vazio, _, _) = sanitizar_remoto("  ");
        assert!(vazio.is_empty());
    }

    #[test]
    fn ref_format_por_versao() {
        assert!(ref_format_suportado("git version 2.47.3"));
        assert!(!ref_format_suportado("git version 2.44.0"));
        assert!(ref_format_suportado("git version 3.0.0"));
    }
}
