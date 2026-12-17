// B.11 R3: criação da versão de backup (backup-snapshot + backup-capture
// fiéis) — staging `.tmp-<id>`, cópia com hash antes/depois, inventário de
// binários excluídos, manifesto e excluded.json, rename final. Escrita
// confinada ao destino escolhido; runtime = dir isolada da casca.

use crate::copia::{
    assert_destino_fora_runtime, assert_runtime_eh_casca, eh_id_versao, gravar_atomico,
    realpath_tolerante, runtime_exclusion, snapshots_root, EXCLUDED_NAME, MANIFEST_NAME,
};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Instant;

#[derive(Deserialize)]
pub struct CursoMaterial {
    pub id: String,
    #[serde(default)]
    pub name: String,
    pub path: String,
}

#[derive(Deserialize)]
pub struct OrigemExterna {
    pub r#ref: String,
    pub abs: String,
    #[serde(default = "padrao_resume")]
    pub resume: String,
}

fn padrao_resume() -> String {
    "transcript-only".to_string()
}

struct Fonte {
    origem: PathBuf,
    rel: String,
    kind: &'static str,
    curso_id: Option<String>,
    ref_externa: Option<String>,
    resume: Option<String>,
}

fn safe_course_dir(nome: &str) -> String {
    let limpo: String = nome
        .chars()
        .map(|c| if "\\/:*?\"<>|".contains(c) { '-' } else { c })
        .collect();
    let cortado = limpo.trim_end_matches('.').trim();
    if cortado.is_empty() {
        "materia".to_string()
    } else {
        cortado.to_string()
    }
}

fn nome_ordenado(leituras: Vec<fs::DirEntry>) -> Vec<fs::DirEntry> {
    let mut leituras = leituras;
    leituras.sort_by(|a, b| {
        a.file_name()
            .to_string_lossy()
            .cmp(&b.file_name().to_string_lossy())
    });
    leituras
}

fn caminhar(
    abs_dir: &Path,
    rel_base: &str,
    kind: &'static str,
    pular_dirs: &HashSet<String>,
    curso_id: Option<&str>,
    fontes: &mut Vec<Fonte>,
    excluidos: &mut Vec<Value>,
    avisos: &mut Vec<String>,
    excluir_raiz_config: bool,
) {
    let Ok(leituras) = fs::read_dir(abs_dir) else {
        avisos.push(format!(
            "não foi possível ler {}: diretório ilegível",
            if rel_base.is_empty() { "." } else { rel_base }
        ));
        return;
    };
    for entrada in nome_ordenado(leituras.flatten().collect()) {
        let nome = entrada.file_name().to_string_lossy().into_owned();
        let rel = if rel_base.is_empty() {
            nome.clone()
        } else {
            format!("{rel_base}/{nome}")
        };
        let abs = entrada.path();
        let Ok(tipo) = entrada.file_type() else { continue };
        if tipo.is_symlink() {
            excluidos.push(json!({"path": rel, "reason": "link simbólico (não segue)", "size": 0, "sha256": ""}));
            continue;
        }
        if tipo.is_dir() {
            if pular_dirs.contains(&nome) {
                continue;
            }
            if let Some(motivo) = runtime_exclusion(&format!("{rel}/x"), kind) {
                excluidos.push(json!({"path": rel, "reason": motivo, "size": 0, "sha256": ""}));
                continue;
            }
            caminhar(
                &abs,
                &rel,
                kind,
                pular_dirs,
                curso_id,
                fontes,
                excluidos,
                avisos,
                excluir_raiz_config,
            );
            continue;
        }
        if !tipo.is_file() {
            continue;
        }
        // Porte: config.json mora na raiz da casca mas é o arquivo externo
        // `mesa-config.json` (DECISÃO B.11-R3 nº 2); nunca entra como live.
        if excluir_raiz_config && rel == "config.json" {
            excluidos.push(json!({"path": rel, "reason": "configuração externa (mesa-config.json)", "size": 0, "sha256": ""}));
            continue;
        }
        if let Some(motivo) = runtime_exclusion(&rel, kind) {
            excluidos.push(json!({"path": rel, "reason": motivo, "size": 0, "sha256": ""}));
            continue;
        }
        fontes.push(Fonte {
            origem: abs,
            rel,
            kind,
            curso_id: curso_id.map(str::to_string),
            ref_externa: None,
            resume: None,
        });
    }
}

fn base_arquivo_unica(
    desejada: &str,
    semente: &str,
    usadas: &mut HashSet<String>,
) -> String {
    if usadas.insert(desejada.to_string()) {
        return desejada.to_string();
    }
    let stem = desejada.rsplit('/').next().unwrap_or(desejada);
    let prefixo = &desejada[..desejada.len() - stem.len()];
    let digest = crate::zipmin::sha256_hex(semente.as_bytes())[..6].to_string();
    let mut candidato = format!("{prefixo}{stem}-{digest}");
    let mut indice = 2;
    while usadas.contains(&candidato) {
        candidato = format!("{prefixo}{stem}-{digest}-{indice}");
        indice += 1;
    }
    usadas.insert(candidato.clone());
    candidato
}

fn montar_fontes(
    runtime: &Path,
    cursos: &[CursoMaterial],
    externos: &[OrigemExterna],
) -> (Vec<Fonte>, Vec<Value>, Vec<String>, Vec<Value>) {
    let mut fontes: Vec<Fonte> = Vec::new();
    let mut excluidos: Vec<Value> = Vec::new();
    let mut avisos: Vec<String> = Vec::new();
    let vazio: HashSet<String> = HashSet::new();
    caminhar(
        runtime,
        "",
        "live",
        &vazio,
        None,
        &mut fontes,
        &mut excluidos,
        &mut avisos,
        true,
    );

    let mut bases_usadas: HashSet<String> = HashSet::new();
    for fonte in &fontes {
        let partes: Vec<&str> = fonte.rel.split('/').collect();
        if partes.len() > 1 && partes[0] == "courses" {
            bases_usadas.insert(format!("courses/{}", partes[1]));
        }
    }
    let runtime_real = realpath_tolerante(runtime);
    let mut grupos: Vec<Value> = Vec::new();
    let pular_material: HashSet<String> = ["Sessions", "Sources", ".pi", "Assets"]
        .iter()
        .map(|s| s.to_string())
        .collect();
    for curso in cursos {
        if curso.path.trim().is_empty() {
            continue;
        }
        let abs_dir = PathBuf::from(&curso.path);
        if !abs_dir.exists() {
            avisos.push(format!("pasta da matéria não encontrada: {}", curso.path));
            continue;
        }
        let real_dir = realpath_tolerante(&abs_dir);
        if !real_dir.is_dir() {
            avisos.push(format!("pasta da matéria não é diretório: {}", curso.path));
            continue;
        }
        if real_dir == runtime_real || real_dir.starts_with(&runtime_real) {
            continue;
        }
        let curso_id = if !curso.id.is_empty() {
            curso.id.clone()
        } else {
            curso.name.clone()
        };
        if grupos.iter().any(|g| {
            g.get("courseId").and_then(Value::as_str) == Some(curso_id.as_str())
                && g.get("sourceReal").and_then(Value::as_str)
                    == Some(real_dir.to_string_lossy().as_ref())
        }) {
            continue;
        }
        let nome_base = if !curso.name.is_empty() {
            curso.name.clone()
        } else {
            curso_id.clone()
        };
        let base = base_arquivo_unica(
            &format!("courses/{}", safe_course_dir(&nome_base)),
            &curso_id,
            &mut bases_usadas,
        );
        grupos.push(json!({
            "courseId": curso_id,
            "name": nome_base,
            "archiveBase": base,
            "sourceDir": abs_dir.to_string_lossy(),
            "sourceReal": real_dir.to_string_lossy(),
        }));
        caminhar(
            &real_dir,
            &base,
            "material",
            &pular_material,
            Some(&curso_id),
            &mut fontes,
            &mut excluidos,
            &mut avisos,
            false,
        );
    }

    let mut refs_vistas: HashSet<String> = HashSet::new();
    for item in externos {
        if item.abs.trim().is_empty() {
            continue;
        }
        let abs = PathBuf::from(&item.abs);
        if !abs.exists() {
            avisos.push(format!("origem externa não encontrada: {}", item.abs));
            continue;
        }
        let referencia = if item.r#ref.is_empty() {
            abs.file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default()
        } else {
            item.r#ref.clone()
        };
        if crate::zipmin::safe_rel_path(&referencia).is_none() || referencia.contains('/') {
            avisos.push(format!("referência externa inválida ({referencia})"));
            continue;
        }
        if !refs_vistas.insert(referencia.clone()) {
            avisos.push(format!("referência externa repetida, ignorada: {referencia}"));
            continue;
        }
        fontes.push(Fonte {
            rel: format!("external/{referencia}"),
            origem: abs,
            kind: "external",
            curso_id: None,
            resume: Some(item.resume.clone()),
            ref_externa: Some(referencia),
        });
    }
    (fontes, excluidos, avisos, grupos)
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub fn casca_copia_criar(
    runtime: String,
    destino: String,
    versao_id: String,
    criado_iso: String,
    motivo: String,
    rotulo: String,
    binarios: String,
    externos: Vec<OrigemExterna>,
    cursos: Vec<CursoMaterial>,
) -> Result<Value, String> {
    let runtime_caminho = crate::copia::caminho_absoluto_texto(&runtime, "runtime")?;
    let destino_caminho = crate::copia::caminho_absoluto_texto(&destino, "destino")?;
    if !eh_id_versao(&versao_id) {
        return Err(format!("versão inválida: {versao_id}"));
    }
    let runtime_real = assert_runtime_eh_casca(&runtime_caminho)?;
    assert_destino_fora_runtime(&runtime_real, &destino_caminho)?;
    let raiz_versoes = snapshots_root(&destino_caminho);
    let dir_final = raiz_versoes.join(&versao_id);
    if dir_final.exists() {
        return Err(format!(
            "falha ao gravar a versão: versão já existe: {versao_id}"
        ));
    }
    fs::create_dir_all(&raiz_versoes)
        .map_err(|e| format!("falha ao gravar a versão: {e}"))?;
    let inicio = Instant::now();
    let (fontes, mut excluidos, mut avisos, grupos) =
        montar_fontes(&runtime_real, &cursos, &externos);
    let incluir_binarios = binarios != "exclude";
    let mut mantidas: Vec<Fonte> = Vec::new();
    let mut binarios_fora: Vec<Fonte> = Vec::new();
    for fonte in fontes {
        if crate::copia::eh_binario_rel(&fonte.rel) && !incluir_binarios {
            binarios_fora.push(fonte);
        } else {
            mantidas.push(fonte);
        }
    }
    let staging = raiz_versoes.join(format!(".tmp-{versao_id}"));
    let _ = fs::remove_dir_all(&staging);
    let resultado = (|| -> Result<Value, String> {
        let data_dir = staging.join("data");
        fs::create_dir_all(&data_dir)
            .map_err(|e| format!("falha ao gravar a versão: {e}"))?;
        let mut entradas: Vec<Value> = Vec::new();
        let mut total_bytes: u64 = 0;
        let mut arquivos_grupo: Vec<(String, String, u64, String)> = Vec::new();
        for fonte in &mantidas {
            let destino_arq = crate::zipmin::join_under(&data_dir, &fonte.rel)?;
            match copiar_com_hash(&fonte.origem, &destino_arq) {
                Ok((sha, tamanho)) => {
                    total_bytes += tamanho;
                    let mut entrada = json!({
                        "path": fonte.rel,
                        "kind": fonte.kind,
                        "bytes": tamanho,
                        "sha256": sha,
                    });
                    if let Some(curso) = &fonte.curso_id {
                        entrada["courseId"] = json!(curso);
                        arquivos_grupo.push((
                            curso.clone(),
                            fonte.rel.clone(),
                            tamanho,
                            sha.clone(),
                        ));
                    }
                    if let Some(referencia) = &fonte.ref_externa {
                        entrada["externalRef"] = json!(referencia);
                        entrada["resume"] =
                            json!(fonte.resume.as_deref().unwrap_or("transcript-only"));
                    }
                    entradas.push(entrada);
                }
                Err(detalhe) => {
                    let _ = fs::remove_file(&destino_arq);
                    if detalhe == "mudou durante a cópia" {
                        avisos.push(format!(
                            "arquivo mudou durante a cópia e ficou fora: {}",
                            fonte.rel
                        ));
                        excluidos.push(json!({"path": fonte.rel, "reason": "mudou durante a cópia", "size": 0, "sha256": ""}));
                    } else {
                        avisos.push(format!("não foi possível ler {}: {detalhe}", fonte.rel));
                        excluidos.push(json!({"path": fonte.rel, "reason": format!("falha de leitura: {detalhe}"), "size": 0, "sha256": ""}));
                    }
                }
            }
        }
        let mut inventario_binarios: Vec<Value> = Vec::new();
        for fonte in &binarios_fora {
            match crate::zipmin::hash_arquivo(&fonte.origem) {
                Ok((sha, tamanho)) => {
                    let mut entrada = json!({
                        "path": fonte.rel,
                        "kind": fonte.kind,
                        "bytes": tamanho,
                        "sha256": sha,
                        "stored": false,
                        "reason": "binário excluído pela política",
                    });
                    if let Some(curso) = &fonte.curso_id {
                        entrada["courseId"] = json!(curso);
                    }
                    entradas.push(entrada);
                    inventario_binarios.push(json!({"path": fonte.rel, "bytes": tamanho, "sha256": sha}));
                }
                Err(detalhe) => {
                    avisos.push(format!("não foi possível inventariar {}: {detalhe}", fonte.rel));
                }
            }
        }
        entradas.sort_by(|a, b| {
            a.get("path")
                .and_then(Value::as_str)
                .unwrap_or("")
                .cmp(b.get("path").and_then(Value::as_str).unwrap_or(""))
        });
        let mut lista_excluidos = excluidos.clone();
        for item in &inventario_binarios {
            lista_excluidos.push(json!({
                "path": item.get("path"),
                "reason": "binário excluído pela política",
                "size": item.get("bytes"),
                "sha256": item.get("sha256"),
            }));
        }
        lista_excluidos.sort_by(|a, b| {
            a.get("path")
                .and_then(Value::as_str)
                .unwrap_or("")
                .cmp(b.get("path").and_then(Value::as_str).unwrap_or(""))
        });
        let guardadas: Vec<&Value> = entradas
            .iter()
            .filter(|e| e.get("stored").and_then(Value::as_bool) != Some(false))
            .collect();
        let mut grupos_com_files: Vec<Value> = Vec::new();
        for grupo in &grupos {
            let mut copia = grupo.clone();
            let base = grupo
                .get("archiveBase")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let arquivos: Vec<Value> = arquivos_grupo
                .iter()
                .filter(|(_, rel, _, _)| rel.starts_with(&format!("{base}/")))
                .map(|(_, rel, tamanho, sha)| {
                    let resto = rel[base.len() + 1..].to_string();
                    json!({"path": resto, "bytes": tamanho, "sha256": sha})
                })
                .collect();
            copia["files"] = json!(arquivos);
            grupos_com_files.push(copia);
        }
        let bytes_excluidos: u64 = lista_excluidos
            .iter()
            .filter_map(|e| e.get("size").and_then(Value::as_u64))
            .sum();
        let manifesto = json!({
            "format": crate::copia::FORMATO_VERSAO,
            "id": versao_id,
            "created": criado_iso,
            "reason": motivo,
            "label": rotulo,
            "deskVersion": "",
            "host": {"platform": std::env::consts::OS, "node": ""},
            "runtime": {"path": runtime_real.to_string_lossy()},
            "materials": grupos_com_files,
            "policy": {
                "binaries": if incluir_binarios { "include" } else { "exclude" },
                "excluded": lista_excluidos.len(),
                "excludedBytes": bytes_excluidos,
                "externalAllowlist": externos.len(),
            },
            "counts": {
                "entries": guardadas.len(),
                "bytes": total_bytes,
                "excluded": lista_excluidos.len(),
                "skipped": inventario_binarios.len(),
            },
            "entries": entradas,
        });
        gravar_atomico(
            &staging.join(MANIFEST_NAME),
            &format!("{}\n", serde_json::to_string_pretty(&manifesto).unwrap_or_default()),
            64 * 1024 * 1024,
        )?;
        gravar_atomico(
            &staging.join(EXCLUDED_NAME),
            &format!(
                "{}\n",
                serde_json::to_string_pretty(&json!({"excluded": lista_excluidos, "warnings": avisos}))
                    .unwrap_or_default()
            ),
            64 * 1024 * 1024,
        )?;
        crate::config::renomear_com_retry(&staging, &dir_final)
            .map_err(|e| format!("falha ao gravar a versão: {e}"))?;
        Ok(json!({
            "snapshotId": versao_id,
            "path": dir_final.to_string_lossy(),
            "created": criado_iso,
            "entries": guardadas.len(),
            "bytes": total_bytes,
            "excluded": lista_excluidos.len(),
            "skippedBinary": inventario_binarios.len(),
            "warnings": avisos,
            "ms": inicio.elapsed().as_millis() as u64,
            "manifest": manifesto,
        }))
    })();
    if resultado.is_err() {
        let _ = fs::remove_dir_all(&staging);
    }
    resultado
}

fn copiar_com_hash(origem: &Path, destino: &Path) -> Result<(String, u64), String> {
    let (hash1, tamanho1) = crate::zipmin::hash_arquivo(origem)?;
    if let Some(pai) = destino.parent() {
        fs::create_dir_all(pai).map_err(|e| format!("não foi possível criar {}: {e}", pai.display()))?;
    }
    fs::copy(origem, destino)
        .map_err(|e| format!("não foi possível copiar {}: {e}", origem.display()))?;
    let (hash2, tamanho2) = crate::zipmin::hash_arquivo(destino)?;
    if hash1 != hash2 || tamanho1 != tamanho2 {
        return Err("mudou durante a cópia".to_string());
    }
    Ok((hash2, tamanho2))
}

