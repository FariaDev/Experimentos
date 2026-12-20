//! Concessões de PDF do host (`EstadoConcessoes`), espelho Rust de
//! `desk/pdf-grants.cjs` + `desk/pdf-host.cjs` da 1.5.3.
//!
//! Separa quatro conjuntos canônicos (sem misturar chat com leitor):
//! - `biblioteca_pdf`: liberam leitura no leitor e pasta irmã no resolver do tutor.
//! - `avulsos_pdf`: liberam só o próprio arquivo (leitor e tutor), nunca a pasta.
//! - `candidatos_chat_pdf`: vindos do picker `campo="chat"` ou do drop real;
//!   servem só para `chat-contar` e `casca_chat_pdf_conceder`, nunca ao leitor.
//! - `soltos_reais_pdf`: populados apenas por `WindowEvent::DragDrop` real do Tauri.
//!
//! Não existe IPC público para conceder caminho arbitrário: apenas fontes
//! confiáveis do host escrevem neste estado.

use serde_json::Value;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Default)]
struct ConjuntosConcessao {
    biblioteca_pdf: HashSet<PathBuf>,
    avulsos_pdf: HashSet<PathBuf>,
    candidatos_chat_pdf: HashSet<PathBuf>,
    soltos_reais_pdf: HashSet<PathBuf>,
}

#[derive(Default)]
pub struct EstadoConcessoes(Mutex<ConjuntosConcessao>);

fn pdf_regular_canonico(caminho: &Path) -> Option<PathBuf> {
    let real = crate::caminho::canonico(caminho).ok()?;
    let ext_ok = real.extension().is_some_and(|e| e.eq_ignore_ascii_case("pdf"));
    let regular = std::fs::symlink_metadata(&real).is_ok_and(|m| m.file_type().is_file());
    (ext_ok && regular).then_some(real)
}

fn inserir_biblioteca(conjuntos: &mut ConjuntosConcessao, real: PathBuf) {
    conjuntos.avulsos_pdf.remove(&real);
    conjuntos.biblioteca_pdf.insert(real);
}

fn inserir_avulso(conjuntos: &mut ConjuntosConcessao, real: PathBuf) {
    if conjuntos.biblioteca_pdf.contains(&real) {
        return;
    }
    conjuntos.avulsos_pdf.insert(real);
}

impl EstadoConcessoes {
    pub fn novo() -> Self {
        Self::default()
    }

    pub fn conceder_biblioteca_pdf(&self, caminho: impl AsRef<Path>) -> Option<PathBuf> {
        let real = pdf_regular_canonico(caminho.as_ref())?;
        let mut conjuntos = self.0.lock().ok()?;
        inserir_biblioteca(&mut conjuntos, real.clone());
        Some(real)
    }

    pub fn conceder_biblioteca_pdfs<I, P>(&self, caminhos: I)
    where
        I: IntoIterator<Item = P>,
        P: AsRef<Path>,
    {
        let reais: Vec<PathBuf> = caminhos
            .into_iter()
            .filter_map(|p| pdf_regular_canonico(p.as_ref()))
            .collect();
        if reais.is_empty() {
            return;
        }
        let Ok(mut conjuntos) = self.0.lock() else {
            return;
        };
        for real in reais {
            inserir_biblioteca(&mut conjuntos, real);
        }
    }

    pub fn conceder_avulso_pdf(&self, caminho: impl AsRef<Path>) -> Option<PathBuf> {
        let real = pdf_regular_canonico(caminho.as_ref())?;
        let mut conjuntos = self.0.lock().ok()?;
        inserir_avulso(&mut conjuntos, real.clone());
        Some(real)
    }

    pub fn conceder_candidato_chat_pdf(&self, caminho: impl AsRef<Path>) -> Option<PathBuf> {
        let real = pdf_regular_canonico(caminho.as_ref())?;
        let mut conjuntos = self.0.lock().ok()?;
        conjuntos.candidatos_chat_pdf.insert(real.clone());
        Some(real)
    }

    /// Registra caminhos recebidos do `WindowEvent::DragDrop` real do Tauri.
    /// Ficam fora de `avulsos_pdf` até `casca_pdf_soltado_validar` aceitar no
    /// leitor, evitando que um PDF solto só no chat vaze para o leitor.
    pub fn registrar_soltos_reais<I, P>(&self, caminhos: I)
    where
        I: IntoIterator<Item = P>,
        P: AsRef<Path>,
    {
        let reais: Vec<PathBuf> = caminhos
            .into_iter()
            .filter_map(|p| pdf_regular_canonico(p.as_ref()))
            .collect();
        if reais.is_empty() {
            return;
        }
        let Ok(mut conjuntos) = self.0.lock() else {
            return;
        };
        for real in reais {
            conjuntos.soltos_reais_pdf.insert(real.clone());
            conjuntos.candidatos_chat_pdf.insert(real);
        }
    }

    #[cfg(test)]
    pub fn reiniciar_pdf<IB, PB, IR, PR>(&self, biblioteca: IB, restaurados: IR)
    where
        IB: IntoIterator<Item = PB>,
        PB: AsRef<Path>,
        IR: IntoIterator<Item = PR>,
        PR: AsRef<Path>,
    {
        let bib_reais: Vec<PathBuf> = biblioteca
            .into_iter()
            .filter_map(|p| pdf_regular_canonico(p.as_ref()))
            .collect();
        let rest_reais: Vec<PathBuf> = restaurados
            .into_iter()
            .filter_map(|p| pdf_regular_canonico(p.as_ref()))
            .collect();
        let Ok(mut conjuntos) = self.0.lock() else {
            return;
        };
        conjuntos.biblioteca_pdf.clear();
        conjuntos.avulsos_pdf.clear();
        for real in bib_reais {
            inserir_biblioteca(&mut conjuntos, real);
        }
        for real in rest_reais {
            inserir_avulso(&mut conjuntos, real);
        }
    }

    pub fn biblioteca_pdf(&self) -> Vec<PathBuf> {
        self.0
            .lock()
            .map(|c| c.biblioteca_pdf.iter().cloned().collect())
            .unwrap_or_default()
    }

    pub fn avulsos_pdf(&self) -> Vec<PathBuf> {
        self.0
            .lock()
            .map(|c| c.avulsos_pdf.iter().cloned().collect())
            .unwrap_or_default()
    }

    pub fn exatos_com_chat(&self, dir_casca: &Path, sessao: Option<&str>) -> Vec<PathBuf> {
        let mut exatos = self.avulsos_pdf();
        if let Some(sessao) = sessao.map(str::trim).filter(|s| !s.is_empty()) {
            for item in crate::chatpdf::concedidos(dir_casca, sessao) {
                if let Ok(real) = crate::caminho::canonico(&item) {
                    if !exatos.contains(&real) {
                        exatos.push(real);
                    }
                }
            }
        }
        exatos
    }

    pub fn autorizado_leitor(&self, canonico: &Path) -> bool {
        self.0
            .lock()
            .map(|c| c.biblioteca_pdf.contains(canonico) || c.avulsos_pdf.contains(canonico))
            .unwrap_or(false)
    }

    pub fn autorizado_chat_contar(&self, canonico: &Path) -> bool {
        self.0
            .lock()
            .map(|c| {
                c.candidatos_chat_pdf.contains(canonico)
                    || c.soltos_reais_pdf.contains(canonico)
                    || c.avulsos_pdf.contains(canonico)
                    || c.biblioteca_pdf.contains(canonico)
            })
            .unwrap_or(false)
    }

    pub fn consumir_solto_real(&self, caminho: &Path) -> bool {
        let Ok(real) = crate::caminho::canonico(caminho) else {
            return false;
        };
        self.0
            .lock()
            .map(|mut c| c.soltos_reais_pdf.remove(&real))
            .unwrap_or(false)
    }

    pub fn eh_candidato_chat_ou_solto(&self, caminho: &Path) -> bool {
        let Ok(real) = crate::caminho::canonico(caminho) else {
            return false;
        };
        self.0
            .lock()
            .map(|c| c.candidatos_chat_pdf.contains(&real) || c.soltos_reais_pdf.contains(&real))
            .unwrap_or(false)
    }

    fn pdfs_leitor(&self) -> HashSet<PathBuf> {
        self.0
            .lock()
            .map(|c| {
                c.biblioteca_pdf
                    .iter()
                    .chain(c.avulsos_pdf.iter())
                    .cloned()
                    .collect()
            })
            .unwrap_or_default()
    }
}

fn extrair_caminho_pdf(item: &Value) -> Option<&str> {
    match item {
        Value::String(texto) => (!texto.trim().is_empty()).then_some(texto.as_str()),
        Value::Object(obj) => obj
            .get("path")
            .and_then(Value::as_str)
            .filter(|texto| !texto.trim().is_empty()),
        _ => None,
    }
}

fn coletar_de_lista_pdfs(lista: Option<&Vec<Value>>, crus: &mut HashSet<String>) {
    let Some(itens) = lista else { return };
    for item in itens {
        if let Some(caminho) = extrair_caminho_pdf(item) {
            crus.insert(caminho.to_string());
        }
    }
}

fn coletar_de_session_studies(mapa: Option<&serde_json::Map<String, Value>>, crus: &mut HashSet<String>) {
    let Some(estudos) = mapa else { return };
    for estudo in estudos.values() {
        let Some(obj) = estudo.as_object() else { continue };
        if let Some(pdf) = obj.get("pdf").and_then(Value::as_str).filter(|s| !s.trim().is_empty()) {
            crus.insert(pdf.to_string());
        }
        coletar_de_lista_pdfs(obj.get("pdfs").and_then(Value::as_array), crus);
        if let Some(ref_path) = obj
            .get("ref")
            .and_then(|r| r.get("path"))
            .and_then(Value::as_str)
            .filter(|s| !s.trim().is_empty())
        {
            crus.insert(ref_path.to_string());
        }
    }
}

fn coletar_pdfs_paineis_do_estado(estado: &Value) -> HashSet<String> {
    let mut crus = HashSet::new();
    let Some(obj) = estado.as_object() else {
        return crus;
    };
    coletar_de_lista_pdfs(obj.get("pdfs").and_then(Value::as_array), &mut crus);
    coletar_de_session_studies(obj.get("sessionStudies").and_then(Value::as_object), &mut crus);
    if let Some(cursos) = obj.get("courseStates").and_then(Value::as_object) {
        for curso in cursos.values() {
            coletar_de_lista_pdfs(curso.get("pdfs").and_then(Value::as_array), &mut crus);
            coletar_de_session_studies(
                curso.get("sessionStudies").and_then(Value::as_object),
                &mut crus,
            );
        }
    }
    if let Some(sessoes) = obj
        .get("free")
        .and_then(|f| f.get("sessions"))
        .and_then(Value::as_object)
    {
        for sessao in sessoes.values() {
            coletar_de_lista_pdfs(sessao.get("pdfs").and_then(Value::as_array), &mut crus);
        }
    }
    crus
}

fn coletar_materiais_livres(estado: &Value, dir_casca: &Path, saida: &mut Vec<PathBuf>) {
    let Some(livre) = estado.get("free").and_then(Value::as_object) else {
        return;
    };
    for chave in ["sessions", "workspaces"] {
        let Some(mapa) = livre.get(chave).and_then(Value::as_object) else {
            continue;
        };
        for entrada in mapa.values() {
            let Some(materiais) = entrada.get("materials").and_then(Value::as_array) else {
                continue;
            };
            for mat in materiais {
                let Some(caminho) = mat.get("path").and_then(Value::as_str) else {
                    continue;
                };
                if let Some(confinado) = crate::livre::dentro_area_livre(dir_casca, Path::new(caminho)) {
                    saida.push(confinado);
                }
            }
        }
    }
}

/// Carrega no boot as fontes confiáveis já presentes em disco antes de qualquer
/// `casca_gravar_estado` ou leitura de PDF.
pub fn carregar_do_disco(
    concessoes: &EstadoConcessoes,
    dir_casca: &Path,
    pdf_partida: Option<&str>,
) {
    if let Some(pdf) = pdf_partida.map(str::trim).filter(|p| !p.is_empty()) {
        concessoes.conceder_biblioteca_pdf(pdf);
    }
    for id in crate::estudo::listar_livros(dir_casca) {
        if crate::estudo::livro_referencia_existe(dir_casca, &id) {
            concessoes.conceder_biblioteca_pdf(dir_casca.join("livros").join(id).join("livro.pdf"));
        }
    }
    let Ok(texto) = crate::config::ler_texto_com_retry(&dir_casca.join("estado.json")) else {
        return;
    };
    let Ok(estado) = serde_json::from_str::<Value>(&texto) else {
        return;
    };
    let mut materiais_livres = Vec::new();
    coletar_materiais_livres(&estado, dir_casca, &mut materiais_livres);
    concessoes.conceder_biblioteca_pdfs(materiais_livres);

    let mut restaurados = HashSet::new();
    if let Some(obj) = estado.as_object() {
        coletar_de_lista_pdfs(obj.get("pdfs").and_then(Value::as_array), &mut restaurados);
        coletar_de_session_studies(obj.get("sessionStudies").and_then(Value::as_object), &mut restaurados);
        if let Some(cursos) = obj.get("courseStates").and_then(Value::as_object) {
            for curso in cursos.values() {
                coletar_de_lista_pdfs(curso.get("pdfs").and_then(Value::as_array), &mut restaurados);
                coletar_de_session_studies(
                    curso.get("sessionStudies").and_then(Value::as_object),
                    &mut restaurados,
                );
            }
        }
    }
    for caminho in restaurados {
        concessoes.conceder_avulso_pdf(caminho);
    }
}

fn caminho_pdf_permitido(
    bruto: &str,
    permitidos_canon: &HashSet<PathBuf>,
    anterior_crus: &HashSet<String>,
) -> bool {
    if anterior_crus.contains(bruto) {
        return true;
    }
    crate::caminho::canonico(bruto)
        .ok()
        .is_some_and(|real| permitidos_canon.contains(&real))
}

fn filtrar_lista_pdfs(
    lista: &mut Vec<Value>,
    permitidos_canon: &HashSet<PathBuf>,
    anterior_crus: &HashSet<String>,
) {
    lista.retain(|item| {
        let Some(bruto) = extrair_caminho_pdf(item) else {
            return true;
        };
        caminho_pdf_permitido(bruto, permitidos_canon, anterior_crus)
    });
}

fn remover_campo_pdf_nao_permitido(
    obj: &mut serde_json::Map<String, Value>,
    chave: &str,
    permitidos_canon: &HashSet<PathBuf>,
    anterior_crus: &HashSet<String>,
) {
    let remover = obj
        .get(chave)
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
        .is_some_and(|caminho| !caminho_pdf_permitido(caminho, permitidos_canon, anterior_crus));
    if remover {
        obj.remove(chave);
    }
}

fn filtrar_session_studies(
    estudos: &mut serde_json::Map<String, Value>,
    permitidos_canon: &HashSet<PathBuf>,
    anterior_crus: &HashSet<String>,
) {
    for estudo in estudos.values_mut() {
        let Some(obj) = estudo.as_object_mut() else {
            continue;
        };
        remover_campo_pdf_nao_permitido(obj, "pdf", permitidos_canon, anterior_crus);
        if let Some(lista) = obj.get_mut("pdfs").and_then(Value::as_array_mut) {
            filtrar_lista_pdfs(lista, permitidos_canon, anterior_crus);
        }
        if let Some(ref_obj) = obj.get_mut("ref").and_then(Value::as_object_mut) {
            remover_campo_pdf_nao_permitido(ref_obj, "path", permitidos_canon, anterior_crus);
        }
    }
}

/// Remove de `pdfs`, `sessionStudies`, `courseStates[*].{pdfs,sessionStudies}`
/// e `free.sessions[*].pdfs` qualquer caminho não autorizado pelo host (nem
/// presente em `anterior_json`). Preserva slots vazios/`null` e demais campos.
pub(crate) fn filtrar_pdfs_no_estado(
    estado_json: &str,
    anterior_json: &str,
    concessoes: &EstadoConcessoes,
) -> Result<String, String> {
    let mut valor: Value = serde_json::from_str(estado_json).map_err(|e| {
        format!("casca_gravar_estado: recebido JSON inválido ({e}); esperado objeto JSON.")
    })?;
    let anterior_crus = if anterior_json.trim().is_empty() {
        HashSet::new()
    } else {
        serde_json::from_str::<Value>(anterior_json)
            .map(|v| coletar_pdfs_paineis_do_estado(&v))
            .unwrap_or_default()
    };
    let mut permitidos_canon = concessoes.pdfs_leitor();
    for bruto in &anterior_crus {
        if let Ok(real) = crate::caminho::canonico(bruto) {
            permitidos_canon.insert(real);
        }
    }
    if let Some(obj) = valor.as_object_mut() {
        if let Some(lista) = obj.get_mut("pdfs").and_then(Value::as_array_mut) {
            filtrar_lista_pdfs(lista, &permitidos_canon, &anterior_crus);
        }
        if let Some(estudos) = obj.get_mut("sessionStudies").and_then(Value::as_object_mut) {
            filtrar_session_studies(estudos, &permitidos_canon, &anterior_crus);
        }
        if let Some(cursos) = obj.get_mut("courseStates").and_then(Value::as_object_mut) {
            for curso in cursos.values_mut() {
                if let Some(lista) = curso.get_mut("pdfs").and_then(Value::as_array_mut) {
                    filtrar_lista_pdfs(lista, &permitidos_canon, &anterior_crus);
                }
                if let Some(estudos) = curso.get_mut("sessionStudies").and_then(Value::as_object_mut) {
                    filtrar_session_studies(estudos, &permitidos_canon, &anterior_crus);
                }
            }
        }
        if let Some(sessoes) = obj
            .get_mut("free")
            .and_then(|f| f.get_mut("sessions"))
            .and_then(Value::as_object_mut)
        {
            for sessao in sessoes.values_mut() {
                if let Some(lista) = sessao.get_mut("pdfs").and_then(Value::as_array_mut) {
                    filtrar_lista_pdfs(lista, &permitidos_canon, &anterior_crus);
                }
            }
        }
    }
    serde_json::to_string(&valor).map_err(|e| {
        format!("casca_gravar_estado: serialização falhou ({e}); esperado estado JSON válido.")
    })
}

/// Valida autorização de `ler_pdf` conforme `finalidade` (fail-closed).
/// Devolve o caminho canônico pronto para leitura.
pub(crate) fn autorizar_leitura_pdf(
    dir_casca: &Path,
    concessoes: &EstadoConcessoes,
    caminho: &str,
    sessao: Option<&str>,
    finalidade: Option<&str>,
) -> Result<PathBuf, String> {
    let formato = "caminho de arquivo .pdf existente (string não vazia)";
    if caminho.trim().is_empty() || !caminho.to_lowercase().ends_with(".pdf") {
        return Err(format!(
            "ler_pdf: recebido {caminho:?}; esperado {formato}."
        ));
    }
    let canonico = crate::caminho::canonico(caminho).map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado {formato}.")
    })?;
    if !std::fs::symlink_metadata(&canonico).is_ok_and(|m| m.file_type().is_file()) {
        return Err(format!(
            "ler_pdf: recebido {caminho:?}; esperado {formato}."
        ));
    }
    match finalidade.unwrap_or("leitor") {
        "leitor" => {
            if concessoes.autorizado_leitor(&canonico) {
                Ok(canonico)
            } else {
                Err(format!(
                    "ler_pdf: PDF recusado para o leitor: recebido {caminho:?}. Esperado: PDF da biblioteca da matéria ou aberto/solto no leitor."
                ))
            }
        }
        "tutor" => {
            let bib = concessoes.biblioteca_pdf();
            let exatos = concessoes.exatos_com_chat(dir_casca, sessao);
            let resolvido = crate::estudo::resolver_pdf_com(caminho, &bib, &exatos)?;
            Ok(PathBuf::from(resolvido.caminho))
        }
        "chat-contar" => {
            if concessoes.autorizado_chat_contar(&canonico) {
                Ok(canonico)
            } else {
                Err(format!(
                    "ler_pdf: PDF recusado para contagem do chat: recebido {caminho:?}. Esperado: PDF escolhido ou solto no chat."
                ))
            }
        }
        outra => Err(format!(
            "ler_pdf: recebido finalidade {outra:?}; esperado \"leitor\", \"tutor\" ou \"chat-contar\"."
        )),
    }
}

#[cfg(all(
    unix,
    any(
        target_os = "macos",
        target_os = "ios",
        target_os = "freebsd",
        target_os = "openbsd",
        target_os = "netbsd",
        target_os = "dragonfly"
    )
))]
const O_NOFOLLOW_SO: i32 = 0x0100;
#[cfg(all(
    unix,
    target_os = "linux",
    any(target_arch = "aarch64", target_arch = "arm")
))]
const O_NOFOLLOW_SO: i32 = 0o100000;
#[cfg(all(
    unix,
    target_os = "linux",
    not(any(target_arch = "aarch64", target_arch = "arm"))
))]
const O_NOFOLLOW_SO: i32 = 0o400000;
#[cfg(all(
    unix,
    not(any(
        target_os = "macos",
        target_os = "ios",
        target_os = "freebsd",
        target_os = "openbsd",
        target_os = "netbsd",
        target_os = "dragonfly",
        target_os = "linux"
    ))
))]
const O_NOFOLLOW_SO: i32 = 0;

#[cfg(all(
    unix,
    any(
        target_os = "macos",
        target_os = "ios",
        target_os = "freebsd",
        target_os = "openbsd",
        target_os = "netbsd",
        target_os = "dragonfly"
    )
))]
const O_NONBLOCK_SO: i32 = 0x0004;
#[cfg(all(unix, target_os = "linux"))]
const O_NONBLOCK_SO: i32 = 0o4000;
#[cfg(all(
    unix,
    not(any(
        target_os = "macos",
        target_os = "ios",
        target_os = "freebsd",
        target_os = "openbsd",
        target_os = "netbsd",
        target_os = "dragonfly",
        target_os = "linux"
    ))
))]
const O_NONBLOCK_SO: i32 = 0;

/// Abre arquivo para leitura reutilizando o mesmo descritor para stat e leitura.
/// Em Unix usa `O_NOFOLLOW | O_NONBLOCK` para recusar symlink na ponta final e
/// não travar se o caminho for um FIFO antes da checagem `meta.is_file()`.
pub(crate) fn abrir_arquivo_sem_seguir(caminho: &Path) -> std::io::Result<std::fs::File> {
    let mut opcoes = std::fs::OpenOptions::new();
    opcoes.read(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opcoes.custom_flags(O_NOFOLLOW_SO | O_NONBLOCK_SO);
    }
    opcoes.open(caminho)
}

/// Lê até `destino.len()` bytes do início do descritor aberto (repete em `EINTR`).
pub(crate) fn ler_inicio_arquivo(
    arq: &mut std::fs::File,
    destino: &mut [u8],
) -> std::io::Result<usize> {
    use std::io::Read;
    let mut total = 0;
    while total < destino.len() {
        match arq.read(&mut destino[total..]) {
            Ok(0) => break,
            Ok(n) => total += n,
            Err(e) if e.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(e) => return Err(e),
        }
    }
    Ok(total)
}

/// Confere assinatura `%PDF-x.y` nos primeiros 1024 bytes.
pub(crate) fn tem_cabecalho_pdf(bytes: &[u8]) -> bool {
    let inicio = &bytes[..bytes.len().min(1024)];
    inicio.windows(5).position(|w| w == b"%PDF-").is_some_and(|i| {
        let resto = &inicio[i + 5..];
        resto.len() >= 3
            && resto[0].is_ascii_digit()
            && resto[1] == b'.'
            && resto[2].is_ascii_digit()
    })
}

/// Lê PDF a partir de um único descritor aberto (sem reabrir por path): valida
/// `is_file()`, aplica `limite_bytes` opcional (inclusive durante a leitura) e
/// confere cabeçalho `%PDF-x.y` quando exigido (ex.: `finalidade="chat-contar"`).
pub(crate) fn ler_bytes_pdf_com_limite(
    canonico: &Path,
    caminho: &str,
    finalidade: &str,
    limite_bytes: Option<u64>,
    exigir_cabecalho: bool,
) -> Result<Vec<u8>, String> {
    use std::io::Read;
    let mut arq = abrir_arquivo_sem_seguir(canonico).map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado arquivo legível.")
    })?;
    let meta = arq.metadata().map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado arquivo legível.")
    })?;
    if !meta.is_file() {
        return Err(format!(
            "ler_pdf: recebido {caminho:?}; esperado arquivo regular."
        ));
    }
    if let Some(teto) = limite_bytes {
        if meta.len() > teto {
            return Err(format!(
                "ler_pdf: PDF de {finalidade} tem {} bytes; esperado até {teto} bytes.",
                meta.len()
            ));
        }
    }
    let mut bytes = Vec::new();
    if exigir_cabecalho {
        let mut cabeca = [0u8; 1024];
        let lidos = ler_inicio_arquivo(&mut arq, &mut cabeca).map_err(|erro| {
            format!("ler_pdf: recebido {caminho:?} ({erro}); esperado arquivo legível.")
        })?;
        if !tem_cabecalho_pdf(&cabeca[..lidos]) {
            return Err(format!(
                "ler_pdf: recebido {caminho:?} sem cabeçalho %PDF- válido; esperado arquivo PDF."
            ));
        }
        bytes.extend_from_slice(&cabeca[..lidos]);
    }
    let restante = limite_bytes
        .map(|t| t.saturating_sub(bytes.len() as u64).saturating_add(1))
        .unwrap_or(u64::MAX);
    arq.take(restante).read_to_end(&mut bytes).map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado arquivo legível.")
    })?;
    if let Some(teto) = limite_bytes {
        if bytes.len() as u64 > teto {
            return Err(format!(
                "ler_pdf: PDF de {finalidade} excedeu o teto de {teto} bytes durante a leitura."
            ));
        }
    }
    Ok(bytes)
}

#[cfg(test)]
#[path = "concessoes_testes.rs"]
mod testes;
