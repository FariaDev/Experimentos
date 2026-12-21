// S2-F: confirmação nativa destrutiva compartilhada (o `confirmDestructive`
// da 1.5.3). A máquina de diálogo é a mesma já provada em `janela.rs` —
// rfd direto para que Esc/fechar nunca vire confirmação — isolada aqui para
// backup nesta fatia e para atualização/link no merge de integração.
//
// Costura headless ainda NÃO ativa: `prova-dialogos` depende de Cargo.toml e
// da fiação de S1-E/F no merge de integração. Até lá,
// `interpretar_resposta_costura` é pura/testável e nenhuma env é lida aqui.

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Manager};

static CONFIRMACAO_ABERTA: AtomicBool = AtomicBool::new(false);

/// Só o clique explícito no rótulo de confirmar confirma; cancelar, Esc,
/// fechamento e qualquer resposta sem botão valem recusa (fail-closed).
pub(crate) fn interpretar_clique_confirmacao(rotulo: Option<&str>, texto_confirmar: &str) -> bool {
    rotulo == Some(texto_confirmar)
}

/// Limpa um valor interpolado em diálogo nativo: remove controles C0/C1 e
/// bidi, colapsa espaços e limita em 200 caracteres. Quebras de linha do
/// molde não passam por aqui; elas pertencem ao texto resolvido no host.
pub(crate) fn sanitizar_texto_dialogo(texto: &str) -> String {
    let sem_controle: String = texto
        .chars()
        .filter(|c| {
            !c.is_control() && !matches!(c, '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}')
        })
        .collect();
    sem_controle
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .chars()
        .take(200)
        .collect()
}

/// Interpreta a resposta da costura headless (`1`/`true`/`sim` confirma;
/// todo o resto cancela). Pura porque a feature `prova-dialogos` ainda não
/// existe neste branch; o merge de integração decide o cfg exato antes de
/// ligar a leitura de `SUMMA_NATIVO_CASCA_CONFIRMAR`.
#[allow(dead_code)]
pub(crate) fn interpretar_resposta_costura(resposta: Option<&str>) -> bool {
    matches!(
        resposta.map(|v| v.trim().to_ascii_lowercase()).as_deref(),
        Some("1") | Some("true") | Some("sim")
    )
}

fn rotulo_do_resultado_confirmacao(resultado: &rfd::MessageDialogResult) -> Option<&str> {
    match resultado {
        rfd::MessageDialogResult::Custom(texto) => Some(texto.as_str()),
        _ => None,
    }
}

#[cfg(any(target_os = "macos", target_os = "windows"))]
async fn dialogo_confirmar_nativo(
    titulo: String,
    mensagem: String,
    texto_cancelar: String,
    confirmar: String,
    janela: tauri::WebviewWindow,
) -> rfd::MessageDialogResult {
    use rfd::{AsyncMessageDialog, MessageButtons, MessageLevel};
    let botoes = MessageButtons::OkCancelCustom(texto_cancelar, confirmar);
    AsyncMessageDialog::new()
        .set_title(titulo)
        .set_description(mensagem)
        .set_level(MessageLevel::Warning)
        .set_buttons(botoes)
        .set_parent(&janela)
        .show()
        .await
}

#[cfg(target_os = "linux")]
async fn dialogo_confirmar_nativo(
    titulo: String,
    mensagem: String,
    texto_cancelar: String,
    confirmar: String,
    _janela: tauri::WebviewWindow,
) -> rfd::MessageDialogResult {
    use rfd::{MessageButtons, MessageDialog, MessageLevel};
    let botoes = MessageButtons::OkCancelCustom(texto_cancelar, confirmar);
    tauri::async_runtime::spawn_blocking(move || {
        MessageDialog::new()
            .set_title(titulo)
            .set_description(mensagem)
            .set_level(MessageLevel::Warning)
            .set_buttons(botoes)
            .show()
    })
    .await
    .unwrap_or(rfd::MessageDialogResult::Cancel)
}

async fn confirmar_com_fonte<Fut>(
    estado: &AtomicBool,
    fonte: impl FnOnce() -> Fut,
) -> bool
where
    Fut: std::future::Future<Output = bool>,
{
    if estado
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return false;
    }
    let confirmado = fonte().await;
    estado.store(false, Ordering::SeqCst);
    confirmado
}

/// Confirmação nativa compartilhada: um diálogo por vez no processo,
/// parentado à janela `principal`; a segunda chamada e qualquer ausência de
/// janela/diálogo recusam sem confirmar.
pub(crate) async fn confirmar_nativo_compartilhado(
    app: &AppHandle,
    titulo: &str,
    detalhe: &str,
    confirmar: &str,
    cancelar: &str,
) -> Result<bool, String> {
    let Some(janela) = app.get_webview_window("principal") else {
        return Ok(false);
    };
    let titulo = titulo.to_string();
    let detalhe = detalhe.to_string();
    let confirmar_texto = confirmar.to_string();
    let cancelar = cancelar.to_string();
    let confirmar_esperado = confirmar_texto.clone();
    let confirmado = confirmar_com_fonte(&CONFIRMACAO_ABERTA, move || async move {
        let resultado = dialogo_confirmar_nativo(
            titulo,
            detalhe,
            cancelar,
            confirmar_texto,
            janela,
        )
        .await;
        interpretar_clique_confirmacao(
            rotulo_do_resultado_confirmacao(&resultado),
            &confirmar_esperado,
        )
    })
    .await;
    Ok(confirmado)
}

#[cfg(test)]
mod testes {
    use super::*;
    use std::sync::atomic::AtomicUsize;

    #[test]
    fn helper_cancelamento_erro_e_fechamento_sao_falso() {
        assert!(!interpretar_clique_confirmacao(None, "Restaurar"));
        assert!(!interpretar_clique_confirmacao(Some("Cancelar"), "Restaurar"));
        assert!(!interpretar_clique_confirmacao(Some("Restaurar "), "Restaurar"));
        assert!(interpretar_clique_confirmacao(Some("Restaurar"), "Restaurar"));
    }

    #[test]
    fn c1_segundo_dialogo_simultaneo_recusa() {
        let estado = AtomicBool::new(true);
        let chamadas = AtomicUsize::new(0);
        let resultado = tauri::async_runtime::block_on(confirmar_com_fonte(&estado, || {
            chamadas.fetch_add(1, Ordering::SeqCst);
            async { true }
        }));
        assert!(!resultado);
        assert_eq!(chamadas.load(Ordering::SeqCst), 0);
    }

    #[test]
    fn sanitizar_texto_dialogo_remove_controles_bidi_colapsa_e_limita() {
        let longo = "x".repeat(230);
        assert_eq!(sanitizar_texto_dialogo("  a\u{202e}b\u{7}c   d\t e  "), "abc d e");
        assert_eq!(sanitizar_texto_dialogo(&longo).chars().count(), 200);
    }

    #[test]
    fn interpretar_resposta_costura_so_confirma_verdadeiros_explicitos() {
        assert!(interpretar_resposta_costura(Some(" 1 ")));
        assert!(interpretar_resposta_costura(Some("TRUE")));
        assert!(interpretar_resposta_costura(Some("sim")));
        assert!(!interpretar_resposta_costura(Some("0")));
        assert!(!interpretar_resposta_costura(Some("nao")));
        assert!(!interpretar_resposta_costura(None));
    }
}
