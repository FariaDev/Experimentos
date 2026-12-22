//! Lojas que mudaram de formato entre a 1.5.3 e o porte: a cópia da migração
//! leva os arquivos, mas o porte lê de outro lugar.
//!
//! | 1.5.3 (copiado na pasta do porte) | porte |
//! |---|---|
//! | `cards/<sha256(conversa)[..40]>.json` | `estudo/cards.json` |
//! | `exam-rounds/<sha256([matéria, arquivo])>.json` | `estudo/exam-rounds.json` |
//! | `pdf-drafts.json` (`[matéria, relativo]`) | `estado.json` `pdfDrafts` |
//! | `free/<id>/workspace.json` | `estado.json` `free.workspaces` |
//!
//! Só acrescenta o que falta (o que o porte já tem vence), nunca toca nos
//! originais e grava por `gravar_atomico`. `converter` serve a migração e a
//! restauração de um backup da 1.5.3; `converter_uma_vez` é a da migração.

use serde_json::{Map, Value};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use crate::migracao_reescrita::{reescrever_caminho, reescrever_valor, RaizesReescrita};

/// Marca de que a conversão da migração já rodou: sem ela, uma segunda
/// passada ressuscitaria o que o usuário apagou depois.
const MARCA: &str = "conversao-lojas-153.json";

struct Conversao<'a> {
    destino: &'a Path,
    runtime: &'a Path,
    raizes: RaizesReescrita,
    log: Vec<String>,
    /// Uma loja do porte não foi lida ou gravada: a marca não sai e a próxima abertura repete.
    falhou: bool,
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn sha256_hex(texto: &str) -> String {
    use sha2::Digest;
    hex(&sha2::Sha256::digest(texto.as_bytes()))
}

/// SHA-1 da chave da rodada no porte (`sha1Hex` do `estudo-shim.mjs`).
fn sha1_hex(texto: &str) -> String {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let mut dados = texto.as_bytes().to_vec();
    let bits = (dados.len() as u64) * 8;
    dados.push(0x80);
    while dados.len() % 64 != 56 {
        dados.push(0);
    }
    dados.extend_from_slice(&bits.to_be_bytes());
    for bloco in dados.chunks(64) {
        let mut w = [0u32; 80];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([bloco[4 * i], bloco[4 * i + 1], bloco[4 * i + 2], bloco[4 * i + 3]]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, palavra) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | (!b & d), 0x5A827999),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDC),
                _ => (b ^ c ^ d, 0xCA62C1D6),
            };
            let t = a.rotate_left(5).wrapping_add(f).wrapping_add(e).wrapping_add(k).wrapping_add(*palavra);
            (e, d, c, b, a) = (d, c, b.rotate_left(30), a, t);
        }
        for (soma, v) in h.iter_mut().zip([a, b, c, d, e]) {
            *soma = soma.wrapping_add(v);
        }
    }
    h.iter().map(|v| format!("{v:08x}")).collect()
}

/// Objeto JSON de `caminho`: `Ok(None)` sem arquivo, `Err` ilegível.
fn ler_objeto(caminho: &Path) -> Result<Option<Map<String, Value>>, String> {
    let bytes = match crate::config::ler_bytes_com_retry(caminho) {
        Ok(bytes) => bytes,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(format!("leitura falhou: {e}")),
    };
    match serde_json::from_slice::<Value>(&bytes) {
        Ok(Value::Object(objeto)) => Ok(Some(objeto)),
        Ok(_) => Err("esperado um objeto JSON".to_string()),
        Err(e) => Err(format!("JSON ilegível: {e}")),
    }
}

/// Entradas de `pasta` em ordem estável; pasta ausente é lista vazia.
fn entradas(pasta: &Path) -> Vec<PathBuf> {
    let mut lista: Vec<PathBuf> = std::fs::read_dir(pasta)
        .map(|d| d.flatten().map(|e| e.path()).collect())
        .unwrap_or_default();
    lista.sort();
    lista
}

fn nome_de(caminho: &Path) -> String {
    caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default()
}

fn jsons(pasta: &Path) -> impl Iterator<Item = PathBuf> {
    entradas(pasta).into_iter().filter(|p| p.extension().is_some_and(|e| e == "json"))
}

impl Conversao<'_> {
    fn pular(&mut self, o_que: &str, motivo: &str) {
        self.log.push(format!("{o_que} não convertido ({motivo}); original preservado"));
    }

    fn gravar(&mut self, caminho: &Path, valor: &Map<String, Value>) {
        let texto = serde_json::to_string(valor).unwrap_or_default();
        if let Err(erro) = crate::config::gravar_atomico(caminho, texto.as_bytes()) {
            self.falhou = true;
            self.log.push(format!("gravação da conversão falhou: {erro}"));
        }
    }

    /// A loja de `estudo/` do porte, ou `None` (já logado) se ilegível.
    fn loja(&mut self, nome: &str) -> Option<Map<String, Value>> {
        match ler_objeto(&self.destino.join("estudo").join(nome)) {
            Ok(loja) => Some(loja.unwrap_or_default()),
            Err(motivo) => {
                self.falhou = true;
                self.pular(&format!("estudo/{nome}"), &motivo);
                None
            }
        }
    }

    fn cartoes(&mut self) {
        let arquivos: Vec<PathBuf> = jsons(&self.destino.join("cards")).collect();
        if arquivos.is_empty() {
            return;
        }
        let Some(mut loja) = self.loja("cards.json") else { return };
        let mut sessoes = loja.get("sessions").and_then(Value::as_object).cloned().unwrap_or_default();
        let mut mudou = false;
        for arquivo in arquivos {
            let rotulo = format!("cards/{}", nome_de(&arquivo));
            let lido = ler_objeto(&arquivo).and_then(|o| {
                let mut valor = Value::Object(o.unwrap_or_default());
                reescrever_valor(&mut valor, &self.raizes, self.destino);
                let sessao = valor.get("session").and_then(Value::as_str).unwrap_or("").to_string();
                match (valor.get("schemaVersion").and_then(Value::as_u64), valor.get("cards")) {
                    (Some(1), Some(Value::Array(cartoes))) if !sessao.is_empty() => {
                        Ok((sessao, cartoes.clone()))
                    }
                    _ => Err("forma inesperada".to_string()),
                }
            });
            let (sessao, novos) = match lido {
                Ok(achado) => achado,
                Err(motivo) => {
                    self.pular(&rotulo, &motivo);
                    continue;
                }
            };
            let chave = sha256_hex(&sessao)[..40].to_string();
            let mut cartoes = sessoes
                .get(&chave)
                .and_then(|b| b.get("cards"))
                .and_then(Value::as_array)
                .cloned()
                .unwrap_or_default();
            let tem: BTreeSet<String> = cartoes
                .iter()
                .filter_map(|c| c.get("id").and_then(Value::as_str).map(str::to_string))
                .collect();
            let antes = cartoes.len();
            cartoes.extend(novos.into_iter().filter(|c| {
                c.get("id").and_then(Value::as_str).is_some_and(|id| !tem.contains(id))
            }));
            if cartoes.len() == antes {
                continue;
            }
            /* A ordem da loja é a de criação. */
            cartoes.sort_by_key(|c| c.get("createdAt").and_then(Value::as_u64).unwrap_or(0));
            let anterior = sessoes.insert(chave.clone(), serde_json::json!({"session": sessao, "cards": cartoes}));
            loja.insert("sessions".into(), Value::Object(sessoes.clone()));
            if serde_json::to_string(&loja).map_or(0, |t| t.len()) > crate::estudo::MAX_ESTUDO_BYTES {
                match anterior {
                    Some(balde) => sessoes.insert(chave, balde),
                    None => sessoes.remove(&chave),
                };
                loja.insert("sessions".into(), Value::Object(sessoes.clone()));
                self.pular(&rotulo, "a loja passaria do teto");
                continue;
            }
            mudou = true;
        }
        if mudou {
            self.gravar(&self.destino.join("estudo/cards.json"), &loja);
        }
    }

    /// Caminhos de conversa conhecidos: os descritores copiados e o que o
    /// estado cita.
    fn conversas(&self, estado: &Map<String, Value>) -> BTreeSet<String> {
        fn citadas(valor: &Value, saida: &mut BTreeSet<String>) {
            match valor {
                Value::String(s)
                    if crate::migracao_reescrita::eh_caminho_absoluto(s)
                        && (s.ends_with(".json") || s.ends_with(".jsonl")) =>
                {
                    saida.insert(s.clone());
                }
                Value::Array(itens) => itens.iter().for_each(|v| citadas(v, saida)),
                Value::Object(o) => o.values().for_each(|v| citadas(v, saida)),
                _ => {}
            }
        }
        let mut saida = BTreeSet::new();
        estado.values().for_each(|v| citadas(v, &mut saida));
        saida.extend(jsons(&self.destino.join("conversations")).map(|p| p.to_string_lossy().into_owned()));
        saida
    }

    /// O nome do arquivo da rodada é um hash: refaz o par matéria × conversa.
    fn rodadas(&mut self, estado: &Map<String, Value>) {
        let arquivos: Vec<PathBuf> = jsons(&self.destino.join("exam-rounds")).collect();
        if arquivos.is_empty() {
            return;
        }
        let Some(mut mapa) = self.loja("exam-rounds.json") else { return };
        /* Registro único do formato antigo do porte: o `lerMapaRodadas`. */
        if mapa.get("phase").is_some_and(Value::is_string) {
            mapa = Map::from_iter([(String::new(), Value::Object(mapa))]);
        }
        let mut materias: BTreeSet<String> =
            crate::config::ids_de_materias(&self.destino.to_string_lossy()).into_iter().collect();
        if let Some(cursos) = estado.get("courseStates").and_then(Value::as_object) {
            materias.extend(cursos.keys().cloned());
        }
        materias.extend(estado.get("courseId").and_then(Value::as_str).map(str::to_string));
        materias.insert("mesa-free".to_string());
        let conversas = self.conversas(estado);
        let mut mudou = false;
        for arquivo in arquivos {
            let rotulo = format!("exam-rounds/{}", nome_de(&arquivo));
            let registro = match ler_objeto(&arquivo) {
                Ok(Some(o)) if o.get("phase").is_some_and(Value::is_string) => {
                    let mut valor = Value::Object(o);
                    reescrever_valor(&mut valor, &self.raizes, self.destino);
                    valor
                }
                Ok(_) => {
                    self.pular(&rotulo, "forma inesperada");
                    continue;
                }
                Err(motivo) => {
                    self.pular(&rotulo, &motivo);
                    continue;
                }
            };
            let hash = arquivo.file_stem().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
            let mut casou = false;
            for conversa in &conversas {
                let arquivo_conversa = nome_de(Path::new(conversa));
                for materia in &materias {
                    let texto = serde_json::to_string(&[materia, &arquivo_conversa]).unwrap_or_default();
                    if sha256_hex(&texto) != hash {
                        continue;
                    }
                    casou = true;
                    let chave = serde_json::to_string(&[materia, conversa]).unwrap_or_default();
                    let chave = sha1_hex(&chave)[..16].to_string();
                    if mapa.contains_key(&chave) {
                        continue;
                    }
                    mapa.insert(chave.clone(), registro.clone());
                    if serde_json::to_string(&mapa).map_or(0, |t| t.len()) > crate::estudo::MAX_ESTUDO_BYTES {
                        mapa.remove(&chave);
                        self.pular(&rotulo, "a loja passaria do teto");
                    } else {
                        mudou = true;
                    }
                }
            }
            if !casou {
                self.pular(&rotulo, "nenhuma matéria e conversa conhecidas produzem o nome");
            }
        }
        if mudou {
            self.gravar(&self.destino.join("estudo/exam-rounds.json"), &mapa);
        }
    }

    fn rascunhos(&mut self, estado: &mut Map<String, Value>) -> bool {
        let loja = match ler_objeto(&self.destino.join("pdf-drafts.json")) {
            Ok(Some(loja)) => loja,
            Ok(None) => return false,
            Err(motivo) => {
                self.pular("pdf-drafts.json", &motivo);
                return false;
            }
        };
        let mut drafts = estado.get("pdfDrafts").and_then(Value::as_object).cloned().unwrap_or_default();
        let antes = drafts.len();
        for (chave, rascunho) in loja {
            let valido = ["id", "title", "markdown"].iter().all(|c| rascunho.get(*c).is_some_and(Value::is_string));
            let Some((materia, relativo)) =
                serde_json::from_str::<(String, String)>(&chave).ok().filter(|_| valido)
            else {
                self.pular(&format!("rascunho {chave} de pdf-drafts.json"), "forma inesperada");
                continue;
            };
            /* `path.relative(runtime, sessão)` desfeito contra o runtime antigo. */
            let mut absoluto = self.runtime.to_path_buf();
            for parte in Path::new(&relativo).components() {
                match parte {
                    std::path::Component::ParentDir => {
                        absoluto.pop();
                    }
                    std::path::Component::CurDir => {}
                    outra => absoluto.push(outra),
                }
            }
            let absoluto = absoluto.to_string_lossy().into_owned();
            let conversa = reescrever_caminho(&absoluto, &self.raizes, self.destino).unwrap_or(absoluto);
            let nova = serde_json::to_string(&[materia, conversa]).unwrap_or_default();
            drafts.entry(nova).or_insert(rascunho);
        }
        if drafts.len() == antes {
            return false;
        }
        estado.insert("pdfDrafts".into(), Value::Object(drafts));
        true
    }

    fn livres(&mut self, estado: &mut Map<String, Value>) -> bool {
        let mut free = estado.get("free").and_then(Value::as_object).cloned().unwrap_or_default();
        let mut workspaces = free.get("workspaces").and_then(Value::as_object).cloned().unwrap_or_default();
        let antes = workspaces.len();
        for pasta in entradas(&self.destino.join("free")) {
            let id = nome_de(&pasta);
            if workspaces.contains_key(&id) {
                continue;
            }
            let rotulo = format!("free/{id}/workspace.json");
            match ler_objeto(&pasta.join("workspace.json")) {
                Ok(Some(o))
                    if o.get("id").and_then(Value::as_str) == Some(id.as_str())
                        && o.get("title").is_some_and(Value::is_string) =>
                {
                    let mut valor = Value::Object(o);
                    reescrever_valor(&mut valor, &self.raizes, self.destino);
                    workspaces.insert(id, valor);
                }
                Ok(Some(_)) => self.pular(&rotulo, "forma inesperada"),
                Ok(None) => {}
                Err(motivo) => self.pular(&rotulo, &motivo),
            }
        }
        if workspaces.len() == antes {
            return false;
        }
        free.insert("workspaces".into(), Value::Object(workspaces));
        estado.insert("free".into(), Value::Object(free));
        true
    }
}

/// Converte as lojas copiadas em `destino`, reescrevendo os caminhos da
/// pasta antiga (`mesa`/`runtime`). Devolve as linhas de log e se tudo que
/// devia ser gravado foi gravado.
pub(crate) fn converter(destino: &Path, mesa: &Path, runtime: &Path) -> (Vec<String>, bool) {
    let mut c = Conversao {
        destino,
        runtime,
        raizes: RaizesReescrita::preparar(mesa, runtime),
        log: Vec::new(),
        falhou: false,
    };
    c.cartoes();
    let caminho_estado = destino.join("estado.json");
    match ler_objeto(&caminho_estado) {
        Ok(lido) => {
            let mut estado = lido.unwrap_or_default();
            c.rodadas(&estado);
            let rascunhos = c.rascunhos(&mut estado);
            let livres = c.livres(&mut estado);
            if rascunhos || livres {
                c.gravar(&caminho_estado, &estado);
            }
        }
        /* Sem a marca, a próxima abertura tenta de novo. */
        Err(motivo) => {
            c.falhou = true;
            c.pular("rodadas, rascunhos e sessões livres (estado.json)", &motivo);
        }
    }
    (c.log, !c.falhou)
}

/// A conversão da primeira abertura, também para quem migrou com um porte
/// anterior: roda uma vez, sobre uma pasta que já existe.
pub(crate) fn converter_uma_vez(destino: &Path, mesa: &Path) {
    let marca = destino.join(MARCA);
    if !destino.is_dir() || marca.exists() {
        return;
    }
    let runtime = crate::migracao::runtime_da_mesa(mesa);
    let (log, completa) = converter(destino, mesa, &runtime);
    let dir = destino.to_string_lossy();
    for linha in log {
        crate::desklog::anexar(&dir, "migracao", &linha);
    }
    if completa {
        if let Err(erro) = crate::config::gravar_atomico(&marca, b"{\"version\":1}") {
            eprintln!("[migracao] marca da conversão não gravada: {erro}");
        }
    }
}

#[cfg(test)]
#[path = "migracao_lojas_testes.rs"]
mod testes;
