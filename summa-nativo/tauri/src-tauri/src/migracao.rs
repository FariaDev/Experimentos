//! Migração para a pasta própria do porte (`Summa Nativo`, ao lado da
//! `Mesa de Estudos` da 1.5.3): na primeira abertura, cópia completa da
//! pasta efetiva da 1.5.3 — `config.json` da raiz de `Mesa de Estudos`
//! mais o runtime (`config.runtimePath` ou, vazio, `<Mesa>/runtime`).
//!
//! A origem é só lida: nada é criado, alterado ou apagado nela. A cópia
//! nasce numa pasta temporária irmã, é conferida (contagem, tamanho e
//! hash de cada arquivo) e só então renomeada para o destino; queda no
//! meio descarta a temporária na próxima abertura. Destino já com dados
//! nunca é copiado nem sobrescrito. Falha de leitura da origem devolve
//! erro claro **sem criar o destino**, para a próxima abertura tentar
//! de novo em vez de abrir vazio. Duas aberturas simultâneas se
//! serializam por arquivo-trava ao lado do destino.
//!
//! Na cópia, `config.runtimePath` é neutralizado para `""` (o porte
//! guarda tudo na pasta da casca; a guarde JS `err.runtime.cannotChange`
//! de `boot-ipc-host.mts` segue valendo) e caminhos absolutos sob a
//! origem — por componente de caminho — são reescritos para a cópia;
//! caminhos externos ficam iguais.

use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

/// Lojas de estudo que na 1.5.3 moram no runtime e no porte em `estudo/`.
pub const ARQUIVOS_ESTUDO_LEGADOS: &[&str] = &[
    "pdf-notes.json",
    "review.json",
    "review-schedule.json",
    "study-stats.json",
    "chat-library.json",
];

/// Nomes do topo da raiz de `Mesa de Estudos` que nunca são copiados:
/// o cache de compilação e o perfil do Chromium (localStorage da fiel
/// guarda só preferências de interface; o estudo mora nos JSON).
const NAO_COPIAR_DA_RAIZ: &[&str] = &["compile-cache", "electron"];

#[derive(Debug, Default, PartialEq, Eq)]
pub struct ResultadoMigracaoPastaPropria {
    pub copiados: Vec<String>,
    pub ignorados: Vec<String>,
    pub json_sem_interpretacao: Vec<String>,
}

struct EntradaCopia {
    origem: PathBuf,
    destino_rel: PathBuf,
}

struct TravaMigracao(PathBuf);

impl Drop for TravaMigracao {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

fn sha256_hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
}

fn destino_com_dados(destino: &Path) -> bool {
    std::fs::read_dir(destino).map(|mut d| d.next().is_some()).unwrap_or(false)
}

fn caminho_temporario(destino: &Path) -> PathBuf {
    let nome = destino.file_name().unwrap_or_default().to_string_lossy();
    destino.with_file_name(format!(".{nome}.migracao-tmp"))
}

fn caminho_trava(destino: &Path) -> PathBuf {
    let nome = destino.file_name().unwrap_or_default().to_string_lossy();
    destino.with_file_name(format!("{nome}.migracao.lock"))
}

/// Adquire a trava; `Ok(None)` = outra abertura já pôs dados no destino.
fn adquirir_trava(destino: &Path) -> Result<Option<TravaMigracao>, String> {
    let trava = caminho_trava(destino);
    if let Some(pai) = trava.parent() {
        std::fs::create_dir_all(pai).map_err(|e| format!(
            "criar a pasta-base {} para a trava da migração; esperado diretório gravável: {e}", pai.display()))?;
    }
    for _ in 0..300 {
        match std::fs::OpenOptions::new().write(true).create_new(true).open(&trava) {
            Ok(_) => return Ok(Some(TravaMigracao(trava))),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {
                if destino_com_dados(destino) { return Ok(None); }
                std::thread::sleep(std::time::Duration::from_millis(100));
            }
            Err(e) => return Err(format!(
                "travar a migração em {}; esperado arquivo de trava criável: {e}", trava.display())),
        }
    }
    Err(format!(
        "outra abertura do Summa Nativo está migrando os dados agora (trava em {}); \
         feche a outra janela e abra de novo", trava.display()))
}

fn componentes_de(texto: &str) -> Vec<String> {
    texto.split(['/', '\\']).filter(|p| !p.is_empty()).map(str::to_string).collect()
}

fn componente_igual(a: &str, b: &str) -> bool {
    if cfg!(windows) { a.eq_ignore_ascii_case(b) } else { a == b }
}

fn mesmo_caminho(a: &Path, b: &Path) -> bool {
    let (ca, cb) = (componentes_de(&a.to_string_lossy()), componentes_de(&b.to_string_lossy()));
    ca.len() == cb.len() && ca.iter().zip(&cb).all(|(x, y)| componente_igual(x, y))
}

/// Relativo do runtime → relativo no porte (`desk.json` → `estado.json`,
/// lojas → `estudo/<nome>`, o resto fica).
fn mapear_relativo_runtime(rel: &Path) -> PathBuf {
    let texto = rel.to_string_lossy().replace('\\', "/");
    if texto == "desk.json" { return PathBuf::from("estado.json"); }
    if ARQUIVOS_ESTUDO_LEGADOS.iter().any(|n| texto == *n || texto.starts_with(&format!("{n}/"))) {
        return PathBuf::from("estudo").join(rel);
    }
    rel.to_path_buf()
}

fn mapear_componentes_runtime(resto: &[String]) -> Vec<String> {
    if resto.len() == 1 && resto[0] == "desk.json" { return vec!["estado.json".into()]; }
    if !resto.is_empty() && ARQUIVOS_ESTUDO_LEGADOS.contains(&resto[0].as_str()) {
        let mut v = vec!["estudo".to_string()];
        v.extend(resto.iter().cloned());
        return v;
    }
    resto.to_vec()
}

/// Reescreve `valor` se for caminho absoluto sob `runtime` ou `mesa`
/// (por componente); senão devolve `None` (fica igual, inclusive
/// caminhos externos como cofre ou matérias fora da pasta antiga).
fn reescrever_caminho(valor: &str, mesa: &Path, runtime: &Path, destino: &Path) -> Option<String> {
    let comps = componentes_de(valor);
    if comps.len() < 2 { return None; }
    for (raiz, eh_runtime) in [(runtime, true), (mesa, false)] {
        let rc = componentes_de(&raiz.to_string_lossy());
        if rc.is_empty() || comps.len() < rc.len() { continue; }
        if !rc.iter().zip(&comps).all(|(x, y)| componente_igual(x, y)) { continue; }
        let resto = &comps[rc.len()..];
        let mapeado = if eh_runtime { mapear_componentes_runtime(resto) } else { resto.to_vec() };
        let mut novo = destino.to_path_buf();
        for c in mapeado { novo.push(c); }
        return Some(novo.to_string_lossy().into_owned());
    }
    None
}

fn reescrever_valor(valor: &mut Value, mesa: &Path, runtime: &Path, destino: &Path) {
    match valor {
        Value::String(s) => {
            if let Some(novo) = reescrever_caminho(s, mesa, runtime, destino) { *s = novo; }
        }
        Value::Array(itens) => itens.iter_mut().for_each(|i| reescrever_valor(i, mesa, runtime, destino)),
        Value::Object(obj) => {
            let antigos: Vec<(String, Value)> = std::mem::take(obj).into_iter().collect();
            for (chave, mut v) in antigos {
                reescrever_valor(&mut v, mesa, runtime, destino);
                let chave = reescrever_caminho(&chave, mesa, runtime, destino).unwrap_or(chave.to_string());
                obj.insert(chave, v);
            }
        }
        _ => {}
    }
}

fn coletar_arquivos(
    dir: &Path, rel_base: &Path, entradas: &mut Vec<EntradaCopia>, ignorados: &mut Vec<String>,
    eh_raiz_mesa: bool, pular: Option<&Path>,
) {
    let Ok(leitura) = std::fs::read_dir(dir) else { return };
    for entrada in leitura.flatten() {
        let caminho = entrada.path();
        let rel = rel_base.join(entrada.file_name());
        let rotulo = rel.to_string_lossy().replace('\\', "/");
        let Ok(meta) = std::fs::symlink_metadata(&caminho) else { continue };
        let tipo = meta.file_type();
        if tipo.is_symlink() {
            ignorados.push(rotulo);
        } else if tipo.is_dir() {
            if eh_raiz_mesa && NAO_COPIAR_DA_RAIZ.contains(&entrada.file_name().to_string_lossy().as_ref()) {
                ignorados.push(rotulo);
            } else if pular == Some(caminho.as_path()) {
                // Subárvore do runtime dentro de Mesa: coletada à parte.
            } else {
                coletar_arquivos(&caminho, &rel, entradas, ignorados, false, pular);
            }
        } else if tipo.is_file() {
            if entrada.file_name().to_string_lossy().ends_with(".lock") {
                ignorados.push(rotulo);
            } else {
                entradas.push(EntradaCopia { origem: caminho, destino_rel: rel });
            }
        } else {
            ignorados.push(rotulo);
        }
    }
}

fn coletar_runtime(
    runtime: &Path, entradas: &mut Vec<EntradaCopia>, ignorados: &mut Vec<String>,
) {
    let mut crus = Vec::new();
    coletar_arquivos(runtime, Path::new(""), &mut crus, ignorados, false, None);
    for e in crus {
        entradas.push(EntradaCopia {
            destino_rel: mapear_relativo_runtime(&e.destino_rel),
            origem: e.origem,
        });
    }
}

/// O runtime efetivo da 1.5.3: `runtimePath` do config ou `Mesa/runtime`.
fn resolver_runtime(mesa: &Path) -> PathBuf {
    let caminho_config = mesa.join("config.json");
    if let Ok(bytes) = std::fs::read(&caminho_config) {
        if let Ok(Value::Object(obj)) = serde_json::from_slice::<Value>(&bytes) {
            if let Some(s) = obj.get("runtimePath").and_then(Value::as_str).filter(|s| !s.is_empty()) {
                return PathBuf::from(s);
            }
        }
    }
    mesa.join("runtime")
}

fn bytes_finais(
    entrada: &EntradaCopia, mesa: &Path, runtime: &Path, destino: &Path,
    resultado: &mut ResultadoMigracaoPastaPropria,
) -> Result<Vec<u8>, String> {
    let bytes = std::fs::read(&entrada.origem).map_err(|e| format!(
        "ler {} da pasta da Summa 1.5.3 em {}; esperado arquivo legível: {e}",
        entrada.origem.display(), mesa.display()))?;
    let rotulo = entrada.destino_rel.to_string_lossy().replace('\\', "/");
    if entrada.destino_rel.extension().is_none_or(|x| x != "json") { return Ok(bytes); }
    let Ok(mut valor) = serde_json::from_slice::<Value>(&bytes) else {
        resultado.json_sem_interpretacao.push(rotulo);
        return Ok(bytes);
    };
    if rotulo == "config.json" {
        if let Some(obj) = valor.as_object_mut() {
            obj.insert("runtimePath".to_string(), Value::String(String::new()));
        }
    }
    reescrever_valor(&mut valor, mesa, runtime, destino);
    serde_json::to_vec(&valor).map_err(|e| format!("regravar {} na cópia: {e}", entrada.origem.display()))
}

fn conferir_temporaria(temporaria: &Path, esperado: &[(String, u64, String)]) -> Result<(), String> {
    let mut achados: Vec<(String, u64, String)> = Vec::new();
    fn andar(dir: &Path, base: &Path, achados: &mut Vec<(String, u64, String)>) -> Result<(), String> {
        for entrada in std::fs::read_dir(dir).map_err(|e| format!("conferir {}: {e}", dir.display()))?.flatten() {
            let caminho = entrada.path();
            if caminho.is_dir() {
                andar(&caminho, base, achados)?;
            } else {
                let bytes = std::fs::read(&caminho).map_err(|e| format!("ler {} da cópia: {e}", caminho.display()))?;
                achados.push((
                    caminho.strip_prefix(base).unwrap().to_string_lossy().replace('\\', "/"),
                    bytes.len() as u64, sha256_hex(&bytes)));
            }
        }
        Ok(())
    }
    andar(temporaria, temporaria, &mut achados)?;
    achados.sort();
    let mut queridos = esperado.to_vec();
    queridos.sort();
    if achados != queridos {
        return Err(format!(
            "a cópia temporária em {} não bate com a origem (esperados {} arquivos, achados {}); \
             esperado recomeçar a migração na próxima abertura", temporaria.display(), esperado.len(), achados.len()));
    }
    Ok(())
}

/// Copia a pasta efetiva da 1.5.3 (`mesa`) para a pasta própria do porte
/// (`destino`). Ver a doc do módulo para as garantias.
pub fn migrar_para_pasta_propria(
    destino: &Path, mesa: &Path,
) -> Result<ResultadoMigracaoPastaPropria, String> {
    let mut resultado = ResultadoMigracaoPastaPropria::default();
    if destino.is_file() {
        return Err(format!(
            "a pasta própria do Summa Nativo em {} é um arquivo; esperado uma pasta \
             (apague o arquivo manualmente e abra de novo)", destino.display()));
    }
    if destino_com_dados(destino) { return Ok(resultado); }
    if !mesa.exists() { return Ok(resultado); }

    let _trava = match adquirir_trava(destino)? {
        Some(t) => t,
        None => return Ok(resultado),
    };
    if destino_com_dados(destino) { return Ok(resultado); }

    let temporaria = caminho_temporario(destino);
    let _ = std::fs::remove_dir_all(&temporaria);
    let _ = std::fs::remove_file(&temporaria);
    let tentativa = copiar_para_temporaria(destino, mesa, &temporaria, &mut resultado);
    if let Err(erro) = tentativa {
        let _ = std::fs::remove_dir_all(&temporaria);
        return Err(erro);
    }
    std::fs::create_dir_all(temporaria.parent().unwrap_or(destino.parent().unwrap_or(Path::new("."))))
        .map_err(|e| format!("criar {} para a cópia: {e}", temporaria.display()))?;
    if destino.exists() { let _ = std::fs::remove_dir(destino); }
    std::fs::rename(&temporaria, destino).map_err(|e| format!(
        "mover a cópia de {} para {}; esperado renomear na mesma pasta: {e}",
        temporaria.display(), destino.display()))?;
    resultado.copiados.sort();
    Ok(resultado)
}

fn copiar_para_temporaria(
    destino: &Path, mesa: &Path, temporaria: &Path, resultado: &mut ResultadoMigracaoPastaPropria,
) -> Result<(), String> {
    std::fs::create_dir_all(temporaria).map_err(|e| format!(
        "criar a pasta temporária {} da migração; esperado diretório gravável: {e}", temporaria.display()))?;
    let runtime = resolver_runtime(mesa);
    let config_existe = mesa.join("config.json").is_file();
    if !runtime.is_dir() {
        if config_existe || mesmo_caminho(&runtime, &mesa.join("runtime")) && mesa.read_dir().is_ok_and(|mut d| d.next().is_some()) {
            return Err(format!(
                "a pasta de runtime da Summa 1.5.3 não existe em {}; esperado o runtimePath \
                 do config.json apontando para uma pasta existente, ou Mesa de Estudos/runtime. \
                 Nada foi copiado — corrija o caminho e abra de novo", runtime.display()));
        }
        return Ok(());
    }

    let mut entradas: Vec<EntradaCopia> = Vec::new();
    let mut ignorados: Vec<String> = Vec::new();
    if mesmo_caminho(&runtime, mesa) {
        let mut crus = Vec::new();
        coletar_arquivos(mesa, Path::new(""), &mut crus, &mut ignorados, true, None);
        for e in crus {
            entradas.push(EntradaCopia { destino_rel: mapear_relativo_runtime(&e.destino_rel), origem: e.origem });
        }
    } else {
        let pular = if runtime.starts_with(mesa) { Some(runtime.as_path()) } else { None };
        coletar_arquivos(mesa, Path::new(""), &mut entradas, &mut ignorados, true, pular);
        coletar_runtime(&runtime, &mut entradas, &mut ignorados);
    }
    entradas.sort_by(|a, b| a.destino_rel.cmp(&b.destino_rel));
    entradas.dedup_by(|a, b| a.destino_rel == b.destino_rel);

    let mut esperado: Vec<(String, u64, String)> = Vec::new();
    for entrada in &entradas {
        let bytes = bytes_finais(entrada, mesa, &runtime, destino, resultado)?;
        let alvo = temporaria.join(&entrada.destino_rel);
        std::fs::create_dir_all(alvo.parent().unwrap()).map_err(|e| format!(
            "criar {} na cópia temporária: {e}", alvo.parent().unwrap().display()))?;
        std::fs::write(&alvo, &bytes).map_err(|e| format!(
            "gravar {} na cópia temporária; esperado espaço e permissão de escrita: {e}", alvo.display()))?;
        esperado.push((
            entrada.destino_rel.to_string_lossy().replace('\\', "/"),
            bytes.len() as u64, sha256_hex(&bytes)));
        resultado.copiados.push(entrada.destino_rel.to_string_lossy().replace('\\', "/"));
    }
    resultado.ignorados = ignorados;
    conferir_temporaria(temporaria, &esperado)
}

#[cfg(test)]
#[path = "migracao_testes.rs"]
mod testes_migracao_pasta;
