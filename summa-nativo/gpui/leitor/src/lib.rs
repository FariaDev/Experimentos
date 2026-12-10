//! Leitor de PDF da fase 0 (GPUI + gpui-component).
//!
//! A casca pública do protótipo: rótulos impressos (`rotulos`), o motor de
//! PDF atrás da trait `MotorPdf` (`motor_pdf`) e a busca sobre o texto com
//! posição (`busca`). A interface GPUI fica em `leitor`; o binário
//! `leitor-demo` só monta janela, tema e o contrato de medição.

pub mod busca;
pub mod leitor;
pub mod motor_pdf;
pub mod rotulos;
pub mod vista;

/// Lê os bytes de um PDF, com erro que carrega o caminho recebido e o
/// formato esperado (a mensagem vai para o usuário, não só para o log).
pub fn ler_bytes_pdf(caminho: &std::path::Path) -> Result<Vec<u8>, String> {
    std::fs::read(caminho).map_err(|erro| {
        format!(
            "não consegui ler o PDF em '{}': {erro}; esperado: caminho de um arquivo PDF legível",
            caminho.display()
        )
    })
}

/// Emite um evento do contrato de medição (`SUMMA_NATIVO_MEDIR=1`):
/// uma linha JSON por evento em stdout, com o instante em epoch_ms.
pub fn emitir_evento_medicao(nome: &str, medindo: bool) {
    if !medindo {
        return;
    }
    use std::io::Write;
    let epoch_ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duracao| duracao.as_millis() as u64)
        .unwrap_or(0);
    let linha = format!("{{\"evento\":\"{nome}\",\"epoch_ms\":{epoch_ms}}}\n");
    let mut stdout = std::io::stdout().lock();
    let _ = stdout.write_all(linha.as_bytes());
    let _ = stdout.flush();
}

#[cfg(test)]
mod testes {
    use super::ler_bytes_pdf;

    #[test]
    fn erro_de_leitura_traz_o_caminho_recebido_e_o_formato_esperado() {
        let caminho = std::path::Path::new("/tmp/summa-nativo-pdf-que-nao-existe-12345.pdf");
        let erro = ler_bytes_pdf(caminho).expect_err("arquivo ausente precisa virar erro");
        assert!(
            erro.contains("/tmp/summa-nativo-pdf-que-nao-existe-12345.pdf"),
            "erro sem o caminho recebido: {erro}"
        );
        assert!(
            erro.contains("PDF legível"),
            "erro sem o formato esperado: {erro}"
        );
    }
}
