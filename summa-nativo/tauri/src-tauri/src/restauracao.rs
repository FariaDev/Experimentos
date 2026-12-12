// B.11 R3: restauração — prévia com staging, aplicação com diário e
// rollback, cancelamento e recuperação de queda (backup.cjs +
// backup-relocate fiéis). Escrita confinada ao runtime (dir isolada da
// casca) via caminhos derivados dos ids validados, nunca do JSON do plano.

use crate::copia::{
    assert_runtime_eh_casca, caminho_absoluto_texto, conferir_versao, dir_versao, eh_id_plano,
    eh_id_versao, gravar_atomico, ler_json_tolerante, ler_manifesto, runtime_exclusion,
};
use serde_json::{json, Value};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

fn agora_iso() -> String {
    let millis = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    crate::copia::texto_iso(millis)
}

fn estado_dir(runtime: &Path) -> PathBuf {
    runtime.join(".backup")
}
fn plano_arquivo(runtime: &Path, plan_id: &str) -> PathBuf {
    estado_dir(runtime)
        .join("restore")
        .join(format!("{plan_id}.json"))
}
fn staging_dir(runtime: &Path, plan_id: &str) -> PathBuf {
    estado_dir(runtime).join("staging").join(plan_id)
}
fn diario_arquivo(runtime: &Path, plan_id: &str) -> PathBuf {
    estado_dir(runtime)
        .join("journal")
        .join(format!("{plan_id}.json"))
}
fn pre_dir(runtime: &Path, plan_id: &str) -> PathBuf {
    estado_dir(runtime).join("pre-restore").join(plan_id)
}

fn assert_plan_id(plan_id: &str) -> Result<String, String> {
    if !eh_id_plano(plan_id) {
        return Err(format!("prévia inválida: {plan_id}"));
    }
    Ok(plan_id.to_string())
}

fn gravar_json(caminho: &Path, valor: &Value) -> Result<(), String> {
    gravar_atomico(
        caminho,
        &format!("{}\n", serde_json::to_string_pretty(valor).unwrap_or_default()),
        64 * 1024 * 1024,
    )?;
    Ok(())
}

fn drop_plan(runtime: &Path, plan_id: &str) {
    let _ = fs::remove_dir_all(staging_dir(runtime, plan_id));
    let _ = fs::remove_file(plano_arquivo(runtime, plan_id));
}

// --- remapeamento (source-path.mts + backup-relocate fiéis) ---

#[derive(Clone, Copy, PartialEq)]
enum Sabor {
    Win32,
    Posix,
}

fn sabor_caminho(valor: &str) -> Option<Sabor> {
    let b = valor.as_bytes();
    if b.len() >= 3
        && b[0].is_ascii_alphabetic()
        && b[1] == b':'
        && (b[2] == b'\\' || b[2] == b'/')
    {
        return Some(Sabor::Win32);
    }
    if (valor.starts_with("\\\\") || valor.starts_with("//"))
        && valor[2..].split(['/', '\\']).filter(|p| !p.is_empty()).count() >= 2
    {
        return Some(Sabor::Win32);
    }
    if valor.starts_with('/') {
        return Some(Sabor::Posix);
    }
    None
}

pub fn remarpear_fonte(valor: &str, de: &str, para: &str) -> Option<String> {
    let sabor = sabor_caminho(de)?;
    if sabor_caminho(valor) != Some(sabor) || para.is_empty() {
        return None;
    }
    let sep = if sabor == Sabor::Win32 { '\\' } else { '/' };
    let normalizar = |p: &str| -> Vec<String> {
        p.split(['/', '\\'])
            .filter(|parte| !parte.is_empty() && *parte != ".")
            .map(str::to_string)
            .collect()
    };
    let origem = normalizar(de);
    let alvo = normalizar(valor);
    let compara = |a: &str, b: &str| {
        if sabor == Sabor::Win32 {
            a.eq_ignore_ascii_case(b)
        } else {
            a == b
        }
    };
    if origem.len() > alvo.len()
        || !origem
            .iter()
            .zip(alvo.iter())
            .all(|(a, b)| compara(a, b))
    {
        return None;
    }
    let resto = &alvo[origem.len()..];
    if resto.iter().any(|p| p == "..") {
        return None;
    }
    let sep_para = if para.contains('\\') { '\\' } else { '/' };
    let base = para.trim_end_matches(['/', '\\']);
    if resto.is_empty() {
        return Some(base.to_string());
    }
    let _ = sep;
    Some(format!("{base}{sep_para}{}", resto.join(&sep_para.to_string())))
}

fn remarpear_runtime(valor: &Value, de: &str, para: &str) -> Value {
    match valor {
        Value::String(s) => Value::String(remarpear_fonte(s, de, para).unwrap_or_else(|| s.clone())),
        Value::Array(itens) => {
            Value::Array(itens.iter().map(|v| remarpear_runtime(v, de, para)).collect())
        }
        Value::Object(map) => {
            let mut saida = serde_json::Map::new();
            for (chave, item) in map {
                let chave2 = remarpear_fonte(chave, de, para).unwrap_or_else(|| chave.clone());
                saida.insert(chave2, remarpear_runtime(item, de, para));
            }
            Value::Object(saida)
        }
        outro => outro.clone(),
    }
}

fn caminho_tem_prefixo(valor: &Value, de: &str, para: &str) -> bool {
    match valor {
        Value::String(s) => remarpear_fonte(s, de, para).is_some_and(|n| n != *s),
        Value::Array(itens) => itens.iter().any(|v| caminho_tem_prefixo(v, de, para)),
        Value::Object(map) => map.iter().any(|(c, v)| {
            caminho_tem_prefixo(&json!(c), de, para) || caminho_tem_prefixo(v, de, para)
        }),
        _ => false,
    }
}

fn eh_material_remap(rel: &str) -> bool {
    // Fiel (conjunto exato) + porte: basename dos arquivos de estado que o
    // porte guarda sob estudo/ (DECISÃO B.11-R3 nº 4).
    let basename = rel.rsplit('/').next().unwrap_or(rel);
    matches!(
        basename,
        "desk.json" | "config.json" | "chat-library.json" | "pdf-drafts.json" | "mesa-backup.json"
            | "review.json" | "bookmarks.json" | "resume.json" | "pdf-notes.json"
    )
}

fn eh_relocatable(rel: &str) -> bool {
    if eh_material_remap(rel) || rel == "external/mesa-config.json" {
        return true;
    }
    let partes: Vec<&str> = rel.split('/').collect();
    partes.len() == 3 && partes[0] == "free" && partes[2] == "workspace.json"
}

fn existe_localmente(candidato: &str) -> bool {
    // `sourcePathFlavor(candidate) === path` fiel: só o sabor da máquina.
    let sabor = sabor_caminho(candidato);
    let local = if cfg!(windows) {
        Some(Sabor::Win32)
    } else {
        Some(Sabor::Posix)
    };
    sabor == local && Path::new(candidato).exists()
}

fn caminhos_absolutos_velhos(valor: &Value, ignorar_raiz: &str, saida: &mut HashSet<String>) {
    match valor {
        Value::String(s) => {
            if s.len() > 3
                && s.len() < 500
                && sabor_caminho(s).is_some()
                && s != ignorar_raiz
                && !s.starts_with(&format!("{ignorar_raiz}/"))
                && !s.starts_with(&format!("{ignorar_raiz}\\"))
                && !existe_localmente(s)
            {
                saida.insert(s.clone());
            }
        }
        Value::Array(itens) => {
            for item in itens {
                caminhos_absolutos_velhos(item, ignorar_raiz, saida);
            }
        }
        Value::Object(map) => {
            for item in map.values() {
                caminhos_absolutos_velhos(item, ignorar_raiz, saida);
            }
        }
        _ => {}
    }
}

fn grupos_material(
    manifesto: &Value,
    runtime: &Path,
    entradas: &[Value],
) -> Vec<Value> {
    let mut contagens: Vec<(String, u64, u64, String)> = Vec::new();
    for entrada in entradas {
        if entrada.get("stored").and_then(Value::as_bool) == Some(false)
            || entrada.get("kind").and_then(Value::as_str) != Some("material")
        {
            continue;
        }
        let Some(caminho) = entrada.get("path").and_then(Value::as_str) else {
            continue;
        };
        let partes: Vec<&str> = caminho.split('/').collect();
        if partes.len() < 3 || partes[0] != "courses" {
            continue;
        }
        let base = format!("courses/{}", partes[1]);
        let item = contagens.iter_mut().find(|(b, _, _, _)| b == &base);
        match item {
            Some((_, arquivos, bytes, curso)) => {
                *arquivos += 1;
                *bytes += entrada.get("bytes").and_then(Value::as_u64).unwrap_or(0);
                if curso.is_empty() {
                    if let Some(c) = entrada.get("courseId").and_then(Value::as_str) {
                        *curso = c.to_string();
                    }
                }
            }
            None => {
                let curso = entrada
                    .get("courseId")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .to_string();
                contagens.push((
                    base,
                    1,
                    entrada.get("bytes").and_then(Value::as_u64).unwrap_or(0),
                    curso,
                ));
            }
        }
    }
    let mut saida: Vec<Value> = Vec::new();
    let mut vistos: HashSet<String> = HashSet::new();
    if let Some(materiais) = manifesto.get("materials").and_then(Value::as_array) {
        for item in materiais {
            let Some(base) = item.get("archiveBase").and_then(Value::as_str) else {
                continue;
            };
            if base.is_empty() || !vistos.insert(base.to_string()) {
                continue;
            }
            let contagem = contagens
                .iter()
                .find(|(b, _, _, _)| b == base)
                .cloned()
                .unwrap_or_else(|| (base.to_string(), 0, 0, String::new()));
            let fonte_dir = item
                .get("sourceDir")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let fonte_real = item
                .get("sourceReal")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let mut froms: Vec<String> = Vec::new();
            for candidato in [&fonte_dir, &fonte_real] {
                if !candidato.is_empty() && !froms.contains(&&candidato.to_string()) {
                    froms.push((*candidato).to_string());
                }
            }
            let curso_id = {
                let do_item = item.get("courseId").and_then(Value::as_str).unwrap_or("");
                if !do_item.is_empty() {
                    do_item.to_string()
                } else {
                    contagem.3.clone()
                }
            };
            let nome = {
                let do_item = item.get("name").and_then(Value::as_str).unwrap_or("");
                if !do_item.is_empty() {
                    do_item.to_string()
                } else {
                    base.split('/').nth(1).unwrap_or("").to_string()
                }
            };
            let velho = !froms.is_empty() && !froms.iter().any(|f| existe_localmente(f));
            let desconhecido = froms.is_empty();
            saida.push(json!({
                "courseId": curso_id,
                "name": nome,
                "archiveBase": base,
                "from": if !fonte_dir.is_empty() { fonte_dir.clone() } else { fonte_real.clone() },
                "real": fonte_real,
                "froms": froms,
                "to": runtime.join(base).to_string_lossy(),
                "files": contagem.1,
                "bytes": contagem.2,
                "stale": velho,
                "unknown": desconhecido,
            }));
        }
    }
    for (base, arquivos, bytes, curso) in &contagens {
        if vistos.contains(base) {
            continue;
        }
        vistos.insert(base.clone());
        saida.push(json!({
            "courseId": curso,
            "name": base.split('/').nth(1).unwrap_or(""),
            "archiveBase": base,
            "from": "",
            "real": "",
            "froms": [],
            "to": runtime.join(base).to_string_lossy(),
            "files": arquivos,
            "bytes": bytes,
            "stale": false,
            "unknown": true,
        }));
    }
    saida
}

fn eh_binario_opencode(rel: &str) -> bool {
    // /^opencode\/[^/]+\/bin\/opencode(?:\.exe)?$/ fiel
    let partes: Vec<&str> = rel.split('/').collect();
    partes.len() == 4
        && partes[0] == "opencode"
        && !partes[1].is_empty()
        && partes[2] == "bin"
        && (partes[3] == "opencode" || partes[3] == "opencode.exe")
}

fn copiar_arquivo(de: &Path, para: &Path) -> Result<(), String> {
    if let Some(pai) = para.parent() {
        fs::create_dir_all(pai)
            .map_err(|e| format!("não foi possível criar {}: {e}", pai.display()))?;
    }
    fs::copy(de, para).map_err(|e| format!("não foi possível copiar {}: {e}", de.display()))?;
    Ok(())
}

fn copiar_via_temporario(de: &Path, para: &Path, sufixo: &str) -> Result<(), String> {
    if let Some(pai) = para.parent() {
        fs::create_dir_all(pai)
            .map_err(|e| format!("não foi possível criar {}: {e}", pai.display()))?;
    }
    let temporario = PathBuf::from(format!("{}.mesa-{sufixo}-{}", para.display(), std::process::id()));
    fs::copy(de, &temporario)
        .map_err(|e| format!("não foi possível copiar {}: {e}", de.display()))?;
    fs::rename(&temporario, para).map_err(|e| {
        let _ = fs::remove_file(&temporario);
        format!("não foi possível gravar {}: {e}", para.display())
    })
}

#[tauri::command]
pub fn casca_copia_preparar(
    runtime: String,
    destino: String,
    versao_id: String,
    plan_id: String,
) -> Result<Value, String> {
    let runtime_caminho = caminho_absoluto_texto(&runtime, "runtime")?;
    let destino_caminho = caminho_absoluto_texto(&destino, "destino")?;
    if !eh_id_versao(&versao_id) {
        return Err(format!("versão inválida: {versao_id}"));
    }
    let plan_id = assert_plan_id(&plan_id)?;
    let runtime_real = assert_runtime_eh_casca(&runtime_caminho)?;
    crate::copia::assert_destino_fora_runtime(&runtime_real, &destino_caminho)?;
    let dir = dir_versao(&destino_caminho, &versao_id)?;
    if !dir.exists() {
        return Err(format!("versão não encontrada: {versao_id}"));
    }
    let relatorio = conferir_versao(&dir);
    if !relatorio.okay {
        return Err(format!("versão inválida: {}", relatorio.erros.join("; ")));
    }
    let manifesto = match ler_manifesto(&dir) {
        Some(m) => m,
        None => return Err(format!("versão sem manifesto legível: {versao_id}")),
    };
    let staging = staging_dir(&runtime_real, &plan_id);
    let _ = fs::remove_dir_all(&staging);
    fs::create_dir_all(&staging)
        .map_err(|e| format!("falha ao preparar a restauração: {e}"))?;
    let resultado = preparar_internos(
        &runtime_real,
        &dir,
        &manifesto,
        &staging,
        &plan_id,
        &versao_id,
    );
    if resultado.is_err() {
        let _ = fs::remove_dir_all(&staging);
    }
    resultado
}

fn preparar_internos(
    runtime: &Path,
    dir: &Path,
    manifesto: &Value,
    staging: &Path,
    plan_id: &str,
    versao_id: &str,
) -> Result<Value, String> {
    let antigo_runtime = manifesto
        .get("runtime")
        .and_then(|r| r.get("path"))
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();
    let de = if sabor_caminho(&antigo_runtime).is_some()
        && antigo_runtime != runtime.to_string_lossy()
    {
        antigo_runtime.clone()
    } else {
        String::new()
    };
    let entradas = manifesto
        .get("entries")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let grupos = grupos_material(manifesto, runtime, &entradas);
    let data_dir = dir.join("data");
    let mut realocados: Vec<String> = Vec::new();
    let mut velhos: HashSet<String> = HashSet::new();
    let mut substituidos: Vec<String> = Vec::new();
    let mut criados: Vec<String> = Vec::new();
    let mut preservados: Vec<Value> = Vec::new();
    let mut externos: Vec<String> = Vec::new();
    let mut pulados: Vec<String> = Vec::new();
    let mut bytes: u64 = 0;
    for entrada in &entradas {
        if entrada.get("stored").and_then(Value::as_bool) == Some(false) {
            continue;
        }
        let Some(rel) = entrada.get("path").and_then(Value::as_str) else {
            continue;
        };
        if let Some(motivo) = runtime_exclusion(rel, "live") {
            if eh_binario_opencode(rel) {
                return Err(format!(
                    "versão recusada: {rel} é o binário do OpenCode que a captura exclui ({motivo}); a restauração não grava executável no runtime"
                ));
            }
            pulados.push(format!("{rel} ({motivo})"));
            continue;
        }
        let alvo = crate::zipmin::join_under(runtime, rel)?;
        let fonte = crate::zipmin::join_under(&data_dir, rel)?;
        if !fonte.exists() {
            return Err(format!("prévia inconsistente: falta {rel}"));
        }
        let staged = crate::zipmin::join_under(staging, rel)?;
        copiar_arquivo(&fonte, &staged)?;
        let (hash, _) = crate::zipmin::hash_arquivo(&staged)?;
        let esperado = entrada.get("sha256").and_then(Value::as_str).unwrap_or("");
        if hash != esperado {
            return Err(format!("falha ao preparar {rel} (hash diferente)"));
        }
        if !de.is_empty() && eh_relocatable(rel) {
            if let Some(bruto) = ler_json_tolerante(&staged, 64 * 1024 * 1024) {
                let proximo = remarpear_runtime(&bruto, &de, &runtime.to_string_lossy());
                let mut achados: HashSet<String> = HashSet::new();
                caminhos_absolutos_velhos(&proximo, &runtime.to_string_lossy(), &mut achados);
                velhos.extend(achados);
                if proximo != bruto {
                    gravar_json(&staged, &proximo)?;
                    realocados.push(rel.to_string());
                }
            }
        }
        let eh_link = fs::symlink_metadata(&alvo).is_ok_and(|m| m.file_type().is_symlink());
        if eh_link {
            preservados.push(json!({"path": rel, "reason": "link simbólico preservado (não restaurado)"}));
            continue;
        }
        bytes += entrada.get("bytes").and_then(Value::as_u64).unwrap_or(0);
        if entrada.get("kind").and_then(Value::as_str) == Some("external") {
            externos.push(rel.to_string());
        }
        if alvo.exists() {
            substituidos.push(rel.to_string());
        } else {
            criados.push(rel.to_string());
        }
    }
    let registro = ler_json_tolerante(&dir.join(crate::copia::EXCLUDED_NAME), 64 * 1024 * 1024);
    let mut avisos: Vec<String> = registro
        .as_ref()
        .and_then(|r| r.get("warnings"))
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|w| w.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default();
    if !pulados.is_empty() {
        avisos.push(format!(
            "{} entrada(s) da versão que a captura exclui ficaram fora da restauração: {}",
            pulados.len(),
            pulados.join(", ")
        ));
    }
    if !realocados.is_empty() {
        avisos.push(format!(
            "caminhos do runtime antigo ({de}) foram ajustados para {}: {}",
            runtime.display(),
            realocados.join(", ")
        ));
    }
    if !velhos.is_empty() {
        avisos.push(format!(
            "{} caminho(s) absoluto(s) da versão não existem nesta máquina e ficaram como estavam; confira os materiais depois de restaurar",
            velhos.len()
        ));
    }
    if !preservados.is_empty() {
        let nomes: Vec<String> = preservados
            .iter()
            .filter_map(|p| p.get("path").and_then(Value::as_str).map(str::to_string))
            .collect();
        avisos.push(format!(
            "{} arquivo(s) do runtime são links simbólicos e foram preservados (não restaurados): {}",
            preservados.len(),
            nomes.join(", ")
        ));
    }
    // Prévia do material: arquivos que o remapeamento explícito tocaria.
    let mut mudancas_material: Vec<String> = Vec::new();
    for grupo in &grupos {
        let tem_origem = !grupo
            .get("from")
            .and_then(Value::as_str)
            .unwrap_or("")
            .is_empty();
        let tem_curso = !grupo
            .get("courseId")
            .and_then(Value::as_str)
            .unwrap_or("")
            .is_empty();
        if !tem_origem && !tem_curso {
            continue;
        }
        let mut prefixos: Vec<String> = grupo
            .get("froms")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(|v| v.as_str().map(str::to_string))
                    .collect()
            })
            .unwrap_or_default();
        if prefixos.is_empty() {
            if let Some(de_grupo) = grupo.get("from").and_then(Value::as_str) {
                if !de_grupo.is_empty() {
                    prefixos.push(de_grupo.to_string());
                }
            }
        }
        let para = grupo.get("to").and_then(Value::as_str).unwrap_or("").to_string();
        prefixos.retain(|p| p != &para);
        let curso_grupo = grupo
            .get("courseId")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        for rel in substituidos.iter().chain(criados.iter()) {
            if !eh_material_remap(rel) {
                continue;
            }
            if mudancas_material.contains(rel) {
                continue;
            }
            let staged = crate::zipmin::join_under(staging, rel)?;
            let Some(bruto) = ler_json_tolerante(&staged, 64 * 1024 * 1024) else {
                continue;
            };
            if prefixos
                .iter()
                .any(|p| caminho_tem_prefixo(&bruto, p, &para))
            {
                mudancas_material.push(rel.clone());
                continue;
            }
            if rel == "config.json"
                && !curso_grupo.is_empty()
                && bruto.get("courses").is_some_and(Value::is_array)
            {
                let toca = bruto
                    .get("courses")
                    .and_then(Value::as_array)
                    .map(|cursos| {
                        cursos.iter().any(|c| {
                            c.get("id").and_then(Value::as_str).unwrap_or("") == curso_grupo
                                && c.get("path").and_then(Value::as_str).unwrap_or("") != para
                        })
                    })
                    .unwrap_or(false);
                if toca {
                    mudancas_material.push(rel.clone());
                }
            }
        }
    }
    if !grupos.is_empty() {
        avisos.push(format!(
            "material de {} matéria(s) na versão: a cópia restaurada fica em {} e a pasta original não é tocada",
            grupos.len(),
            runtime.join("courses").display()
        ));
    }
    let velhos_grupos = grupos
        .iter()
        .filter(|g| g.get("stale").and_then(Value::as_bool) == Some(true))
        .count();
    if velhos_grupos > 0 {
        avisos.push(format!(
            "a pasta original de {velhos_grupos} matéria(s) não existe nesta máquina; o remapeamento automático aponta a matéria para a cópia restaurada"
        ));
    }
    let desconhecidos = grupos
        .iter()
        .filter(|g| g.get("unknown").and_then(Value::as_bool) == Some(true))
        .count();
    if desconhecidos > 0 {
        avisos.push(format!(
            "a versão não guarda a pasta de origem de {desconhecidos} matéria(s) (formato antigo); a matéria só aponta para a cópia restaurada se a pasta atual não existir"
        ));
    }
    if !mudancas_material.is_empty() {
        avisos.push(format!(
            "o remapeamento ajusta referências de material em: {}",
            mudancas_material.join(", ")
        ));
    }
    let plano = json!({
        "planId": plan_id,
        "snapshotId": versao_id,
        "staging": staging.to_string_lossy(),
        "runtime": runtime.to_string_lossy(),
        "snapshotCreated": manifesto.get("created").cloned().unwrap_or(Value::Null),
        "reason": manifesto.get("reason").cloned().unwrap_or(Value::Null),
        "bytes": bytes,
        "entries": substituidos.len() + criados.len(),
        "replaced": substituidos,
        "created": criados,
        "external": externos,
        "binariesIncluded": manifesto
            .get("policy")
            .and_then(|p| p.get("binaries"))
            .and_then(Value::as_str)
            == Some("include"),
        "excluded": registro
            .as_ref()
            .and_then(|r| r.get("excluded"))
            .cloned()
            .unwrap_or_else(|| json!([])),
        "preserved": preservados,
        "materials": grupos,
        "materialCourses": grupos
            .iter()
            .map(|g| json!({
                "courseId": g.get("courseId"),
                "name": g.get("name"),
                "path": g.get("to"),
                "from": g.get("from"),
            }))
            .collect::<Vec<_>>(),
        "materialsChanges": mudancas_material,
        "warnings": avisos,
        "relocation": {"from": de, "to": runtime.to_string_lossy(), "files": realocados, "stale": velhos.iter().cloned().collect::<Vec<_>>()},
    });
    gravar_json(&plano_arquivo(runtime, plan_id), &plano)?;
    Ok(plano)
}

fn ler_plano(runtime: &Path, plan_id: &str) -> Result<(Value, String), String> {
    let plan_id = assert_plan_id(plan_id)?;
    let bruto = match ler_json_tolerante(&plano_arquivo(runtime, &plan_id), 64 * 1024 * 1024) {
        Some(v) => v,
        None => {
            return Err(format!(
                "prévia não encontrada: {plan_id} (prepare de novo)"
            ))
        }
    };
    let derivado = bruto
        .get("planId")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();
    if !eh_id_plano(&derivado) {
        return Err(format!("prévia inválida: {plan_id}"));
    }
    Ok((bruto, derivado))
}

fn lista_de(valor: &Value, chave: &str) -> Vec<String> {
    valor
        .get(chave)
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|v| v.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default()
}

#[tauri::command]
pub fn casca_copia_aplicar(
    runtime: String,
    plan_id: String,
    materials: Option<String>,
    recent_ms: Option<u64>,
    restaurar_config: Option<bool>,
) -> Result<Value, String> {
    let runtime_caminho = caminho_absoluto_texto(&runtime, "runtime")?;
    let plan_id = assert_plan_id(&plan_id)?;
    let runtime_real = assert_runtime_eh_casca(&runtime_caminho)?;
    crate::copia_auxiliar::assert_runtime_at_rest(&runtime_real, recent_ms.unwrap_or(0), false)?;
    let (plano, derivado) = ler_plano(&runtime_real, &plan_id)?;
    let materiais = match materials.as_deref() {
        Some("remap") => "remap",
        Some("keep") => "keep",
        _ => "auto",
    };
    aplicar_internos(
        &runtime_real,
        &plano,
        &derivado,
        materiais,
        restaurar_config.unwrap_or(false),
    )
}

fn aplicar_internos(
    runtime: &Path,
    plano: &Value,
    plan_id: &str,
    materiais: &str,
    restaurar_config: bool,
) -> Result<Value, String> {
    let staging = staging_dir(runtime, plan_id);
    let pre = pre_dir(runtime, plan_id);
    let diario_arquivo = diario_arquivo(runtime, plan_id);
    let mut diario = json!({
        "planId": plan_id,
        "snapshotId": plano.get("snapshotId").cloned().unwrap_or(Value::Null),
        "started": agora_iso(),
        "replaced": [],
        "created": [],
        "finished": false,
        "error": "",
    });
    gravar_json(&diario_arquivo, &diario)?;
    let resultado = aplicar_passos(runtime, plano, plan_id, materiais, restaurar_config, &staging, &pre, &diario_arquivo, &mut diario);
    match resultado {
        Ok(saida) => Ok(saida),
        Err(causa) => {
            let destrutivo = rollback_interno(runtime, plan_id);
            if destrutivo.get("ok").and_then(Value::as_bool) == Some(true) {
                Err(format!("a restauração falhou e foi desfeita: {causa}"))
            } else {
                let detalhe = destrutivo
                    .get("error")
                    .and_then(Value::as_str)
                    .unwrap_or("");
                Err(format!(
                    "a restauração falhou e o rollback foi parcial: {causa}; rollback: {detalhe}"
                ))
            }
        }
    }
}

fn aplicar_passos(
    runtime: &Path,
    plano: &Value,
    plan_id: &str,
    materiais: &str,
    restaurar_config: bool,
    staging: &Path,
    pre: &Path,
    diario_arquivo: &Path,
    diario: &mut Value,
) -> Result<Value, String> {
    let substituidos = lista_de(plano, "replaced");
    let criados = lista_de(plano, "created");
    let grupos = plano
        .get("materials")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut remapeadas: Vec<Value> = Vec::new();
    for grupo in &grupos {
        let stale = grupo.get("stale").and_then(Value::as_bool) == Some(true);
        let remapear_textos = materiais == "remap" || (materiais != "keep" && stale);
        let mut prefixos: Vec<String> = grupo
            .get("froms")
            .and_then(Value::as_array)
            .map(|a| a.iter().filter_map(|v| v.as_str().map(str::to_string)).collect())
            .unwrap_or_default();
        if prefixos.is_empty() {
            if let Some(de) = grupo.get("from").and_then(Value::as_str) {
                if !de.is_empty() {
                    prefixos.push(de.to_string());
                }
            }
        }
        let para = grupo.get("to").and_then(Value::as_str).unwrap_or("").to_string();
        prefixos.retain(|p| p != &para);
        let curso = grupo.get("courseId").and_then(Value::as_str).unwrap_or("").to_string();
        let mut mudou = false;
        for rel in substituidos.iter().chain(criados.iter()) {
            if !eh_material_remap(rel) {
                continue;
            }
            let staged = crate::zipmin::join_under(staging, rel)?;
            let Some(mut bruto) = ler_json_tolerante(&staged, 64 * 1024 * 1024) else {
                continue;
            };
            let original = bruto.clone();
            if remapear_textos {
                for prefixo in &prefixos {
                    bruto = remarpear_runtime(&bruto, prefixo, &para);
                }
            }
            if rel == "config.json" && !curso.is_empty() {
                if let Some(cursos) = bruto.get("courses").and_then(Value::as_array).cloned() {
                    let mut novos: Vec<Value> = Vec::new();
                    for curso_item in &cursos {
                        let id_curso = curso_item.get("id").and_then(Value::as_str).unwrap_or("");
                        let caminho_curso =
                            curso_item.get("path").and_then(Value::as_str).unwrap_or("");
                        if id_curso != curso || caminho_curso == para {
                            novos.push(curso_item.clone());
                            continue;
                        }
                        let deve = materiais == "remap"
                            || (materiais != "keep"
                                && (stale
                                    || caminho_curso.is_empty()
                                    || !Path::new(caminho_curso).exists()));
                        if deve {
                            let mut copia = curso_item.clone();
                            if let Some(obj) = copia.as_object_mut() {
                                obj.insert("path".to_string(), json!(para));
                            }
                            novos.push(copia);
                        } else {
                            novos.push(curso_item.clone());
                        }
                    }
                    if let Some(obj) = bruto.as_object_mut() {
                        obj.insert("courses".to_string(), Value::Array(novos));
                    }
                }
            }
            if bruto != original {
                gravar_json(&staged, &bruto)?;
                mudou = true;
            }
        }
        let decidido = remapear_textos
            && !curso.is_empty()
            && grupo.get("files").and_then(Value::as_u64).unwrap_or(0) > 0;
        if mudou || decidido {
            remapeadas.push(json!({
                "courseId": curso,
                "name": grupo.get("name").cloned().unwrap_or(Value::Null),
                "from": grupo.get("from").cloned().unwrap_or(Value::Null),
                "to": grupo.get("to").cloned().unwrap_or(Value::Null),
            }));
        }
    }
    let mut escritos: Vec<String> = Vec::new();
    for rel in substituidos.iter().chain(criados.iter()) {
        let staged = crate::zipmin::join_under(staging, rel)?;
        let alvo = crate::zipmin::join_under(runtime, rel)?;
        if !staged.exists() {
            return Err(format!("staging perdido para {rel}"));
        }
        if alvo.exists() {
            let copia = crate::zipmin::join_under(pre, rel)?;
            copiar_arquivo(&alvo, &copia)?;
            let (hash, _) = crate::zipmin::hash_arquivo(&copia)?;
            let ja = diario
                .get("replaced")
                .and_then(Value::as_array)
                .is_some_and(|a| {
                    a.iter().any(|i| i.get("path").and_then(Value::as_str) == Some(rel.as_str()))
                });
            if !ja {
                if let Some(arr) = diario.get_mut("replaced").and_then(Value::as_array_mut) {
                    arr.push(json!({"path": rel, "sha256": hash}));
                }
            }
            gravar_json(diario_arquivo, diario)?;
        } else {
            let ja = diario
                .get("created")
                .and_then(Value::as_array)
                .is_some_and(|a| a.iter().any(|i| i.as_str() == Some(rel.as_str())));
            if !ja {
                if let Some(arr) = diario.get_mut("created").and_then(Value::as_array_mut) {
                    arr.push(json!(rel));
                }
            }
            gravar_json(diario_arquivo, diario)?;
        }
        copiar_via_temporario(&staged, &alvo, &format!("restore-{}", std::process::id()))?;
        escritos.push(rel.clone());
    }
    /* Devolução opcional da configuração externa (`restoreConfig` fiel):
       copia o `external/mesa-config.json` do staging para o `config.json`
       do runtime, com o mesmo diário cobrindo a sobrescrita. */
    let externos = lista_de(plano, "external");
    if restaurar_config && externos.iter().any(|e| e == "external/mesa-config.json") {
        let staged = crate::zipmin::join_under(staging, "external/mesa-config.json")?;
        if !staged.exists() {
            return Err("a restauração falhou e foi desfeita: configuração externa restaurada não encontrada no staging (external/mesa-config.json)".to_string());
        }
        let alvo = runtime.join("config.json");
        if alvo.exists() {
            let copia = crate::zipmin::join_under(pre, "config.json")?;
            copiar_arquivo(&alvo, &copia)?;
            let (hash, _) = crate::zipmin::hash_arquivo(&copia)?;
            if let Some(arr) = diario.get_mut("replaced").and_then(Value::as_array_mut) {
                arr.push(json!({"path": "config.json", "sha256": hash}));
            }
        } else if let Some(arr) = diario.get_mut("created").and_then(Value::as_array_mut) {
            arr.push(json!("config.json"));
        }
        gravar_json(diario_arquivo, diario)?;
        copiar_via_temporario(&staged, &alvo, &format!("restore-config-{}", std::process::id()))?;
        escritos.push("config.json".to_string());
    }
    if let Some(obj) = diario.as_object_mut() {
        obj.insert("finished".to_string(), json!(true));
        obj.insert("finishedAt".to_string(), json!(agora_iso()));
    }
    gravar_json(diario_arquivo, diario)?;
    drop_plan(runtime, plan_id);
    let materiais_saida: Vec<Value> = grupos
        .iter()
        .map(|g| {
            json!({
                "courseId": g.get("courseId").cloned().unwrap_or(Value::Null),
                "name": g.get("name").cloned().unwrap_or(Value::Null),
                "from": g.get("from").cloned().unwrap_or(Value::Null),
                "to": g.get("to").cloned().unwrap_or(Value::Null),
                "files": g.get("files").cloned().unwrap_or(Value::Null),
                "stale": g.get("stale").cloned().unwrap_or(Value::Null),
            })
        })
        .collect();
    let material_cursos: Vec<Value> = grupos
        .iter()
        .map(|g| {
            json!({
                "courseId": g.get("courseId").cloned().unwrap_or(Value::Null),
                "name": g.get("name").cloned().unwrap_or(Value::Null),
                "path": g.get("to").cloned().unwrap_or(Value::Null),
                "from": g.get("from").cloned().unwrap_or(Value::Null),
            })
        })
        .collect();
    Ok(json!({
        "applied": true,
        "planId": plan_id,
        "snapshotId": plano.get("snapshotId").cloned().unwrap_or(Value::Null),
        "written": escritos.len(),
        "backupOfReplaced": if substituidos.is_empty() { String::new() } else { pre.to_string_lossy().into_owned() },
        "external": plano.get("external").cloned().unwrap_or_else(|| json!([])),
        "materials": materiais_saida,
        "materialCourses": material_cursos,
        "materialsRemapped": remapeadas,
    }))
}

fn rollback_interno(runtime: &Path, plan_id: &str) -> Value {
    let diario_arquivo = diario_arquivo(runtime, plan_id);
    let diario = match ler_json_tolerante(&diario_arquivo, 64 * 1024 * 1024) {
        Some(d) => d,
        None => return json!({"ok": false, "error": format!("diário não encontrado: {plan_id}")}),
    };
    let pre = pre_dir(runtime, plan_id);
    let mut restaurados = 0u64;
    let mut removidos = 0u64;
    let substituidos = diario
        .get("replaced")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    for item in &substituidos {
        let Some(rel) = item.get("path").and_then(Value::as_str) else {
            continue;
        };
        let Ok(copia) = crate::zipmin::join_under(&pre, rel) else {
            continue;
        };
        let Ok(alvo) = crate::zipmin::join_under(runtime, rel) else {
            continue;
        };
        if !copia.exists() {
            continue;
        }
        if let Err(e) = copiar_via_temporario(&copia, &alvo, &format!("rollback-{}", std::process::id())) {
            return json!({"ok": false, "error": e, "planId": plan_id, "restored": restaurados, "removed": removidos});
        }
        restaurados += 1;
    }
    let criados = diario
        .get("created")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    for item in &criados {
        let Some(rel) = item.as_str() else { continue };
        if let Ok(alvo) = crate::zipmin::join_under(runtime, rel) {
            let _ = fs::remove_file(&alvo);
        }
        removidos += 1;
    }
    let _ = fs::remove_file(&diario_arquivo);
    let _ = fs::remove_dir_all(&pre);
    json!({"ok": true, "planId": plan_id, "restored": restaurados, "removed": removidos})
}

#[tauri::command]
pub fn casca_copia_cancelar(runtime: String, plan_id: String) -> Result<Value, String> {
    let runtime_caminho = caminho_absoluto_texto(&runtime, "runtime")?;
    let plan_id = assert_plan_id(&plan_id)?;
    let runtime_real = assert_runtime_eh_casca(&runtime_caminho)?;
    drop_plan(&runtime_real, &plan_id);
    Ok(json!({"cancelled": true, "planId": plan_id}))
}

#[tauri::command]
pub fn casca_copia_recuperar(runtime: String) -> Result<Value, String> {
    let runtime_caminho = caminho_absoluto_texto(&runtime, "runtime")?;
    let runtime_real = assert_runtime_eh_casca(&runtime_caminho)?;
    let diario_dir = estado_dir(&runtime_real).join("journal");
    let mut recuperados: Vec<Value> = Vec::new();
    let Ok(entradas) = fs::read_dir(&diario_dir) else {
        return Ok(json!(recuperados));
    };
    let mut nomes: Vec<String> = entradas
        .filter_map(|e| e.ok())
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| n.ends_with(".json"))
        .collect();
    nomes.sort();
    for nome in nomes {
        let Some(diario) = ler_json_tolerante(&diario_dir.join(&nome), 64 * 1024 * 1024) else {
            continue;
        };
        if diario.get("finished").and_then(Value::as_bool) == Some(true) {
            continue;
        }
        let plan_id = diario
            .get("planId")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        if !eh_id_plano(&plan_id) {
            continue;
        }
        let mut resultado = rollback_interno(&runtime_real, &plan_id);
        if let Some(obj) = resultado.as_object_mut() {
            obj.insert("planId".to_string(), json!(plan_id));
        }
        recuperados.push(resultado);
    }
    Ok(json!(recuperados))
}

