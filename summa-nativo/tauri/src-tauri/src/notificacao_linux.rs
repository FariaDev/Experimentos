//! Entrega direta da notificação no Linux pelo `notify-rust` (fatia
//! notificacao-linux-appname). O `tauri-plugin-notification` 2.8.1 não
//! define `appname` (`desktop.rs:488`) e o `notify-rust` 4.19.0 cai no
//! nome do executável (`notification.rs:25,608`); a fiel 1.5.3 manda
//! `"Summa"` (`desk/main.cjs:72`). Só o Linux usa esta casca: macOS e
//! Windows seguem pelas vias de `notificacao.rs`.
//!
//! A montagem do pedido (app_name, título e corpo) é pura e a entrega é
//! uma via injetada (`ViaNotificacao`), para o teste usar um fake nomeado
//! sem tocar no D-Bus.

#![cfg_attr(not(target_os = "linux"), allow(dead_code))]

/// O `app_name` que o `Notify` do Linux manda: a fiel 1.5.3 faz
/// `app.setName('Summa')` em `desk/main.cjs:72`; o libnotify usa esse
/// nome como `app_name`.
pub const APPNAME_FIEL: &str = "Summa";

/// O título da notificação fiel (`desk/desk-notify-host.cjs:41`).
pub const TITULO_FIEL: &str = "Summa";

/// Os campos que a entrega direta manda ao servidor de notificações:
/// `app_name`, `summary` (título) e `body`, nesta ordem no `Notify`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PedidoNotificacao {
    pub appname: String,
    pub summary: String,
    pub body: String,
}

/// Monta o pedido da fiel para o corpo já normalizado por `corpo_valido`
/// (`notificacao.rs`).
pub fn montar_pedido(corpo: &str) -> PedidoNotificacao {
    PedidoNotificacao {
        appname: APPNAME_FIEL.to_string(),
        summary: TITULO_FIEL.to_string(),
        body: corpo.to_string(),
    }
}

/// A via de entrega da casca: em produção o `notify-rust` (Linux), no
/// teste um fake nomeado.
pub trait ViaNotificacao {
    fn entregar(&self, pedido: &PedidoNotificacao) -> Result<(), String>;
}

/// Casca do projeto: monta o pedido e entrega pela via injetada. Recusa
/// vira `false` logado, como o `catch` fiel e o plugin; nunca erro ao
/// renderer.
pub fn entregar_notificacao(via: &dyn ViaNotificacao, corpo: &str) -> Result<bool, String> {
    let pedido = montar_pedido(corpo);
    match via.entregar(&pedido) {
        Ok(()) => {
            eprintln!("[casca-notify] entregue ao centro de notificações (notify-rust)");
            Ok(true)
        }
        Err(erro) => {
            eprintln!("[casca-notify] entrega recusada pelo notify-rust: {erro}");
            Ok(false)
        }
    }
}

/// Via real do Linux: `notify-rust` direto com `appname("Summa")`, título
/// e corpo, e o `default` para o clique focar a janela (o mesmo `tap` do
/// plugin, B9#5).
#[cfg(target_os = "linux")]
pub struct ViaNotifyRust;

#[cfg(target_os = "linux")]
impl ViaNotificacao for ViaNotifyRust {
    fn entregar(&self, pedido: &PedidoNotificacao) -> Result<(), String> {
        let mut notificacao = notify_rust::Notification::new();
        notificacao
            .appname(&pedido.appname)
            .summary(&pedido.summary)
            .body(&pedido.body)
            .action("default", "");
        let handle = notificacao.show().map_err(|erro| erro.to_string())?;
        acompanhar_clique(handle);
        Ok(())
    }
}

#[cfg(target_os = "linux")]
fn acompanhar_clique(handle: notify_rust::NotificationHandle) {
    let criada = std::thread::Builder::new()
        .name("notificacao-clique".into())
        .spawn(move || {
            /* notify-rust 4.19 entrega a resposta por referência
               (`ActionResponseHandler`, xdg/mod.rs:134); por valor não
               compilava no Linux (CI 50100702423). */
            let _ = handle.wait_for_response(|resposta: &notify_rust::NotificationResponse| {
                if matches!(resposta, notify_rust::NotificationResponse::Default) {
                    crate::notificacao::focar_janela_principal();
                }
            });
        });
    if let Err(erro) = criada {
        eprintln!("[casca-notify] ouvinte de clique não iniciado: {erro}");
    }
}

#[cfg(test)]
mod testes_notificacao_linux {
    use super::*;
    use std::cell::RefCell;

    /// Fake nomeado da via de entrega: guarda o pedido e devolve a
    /// resposta combinada, sem D-Bus nem notificação real.
    struct FakeViaNotificacao {
        recebido: RefCell<Option<PedidoNotificacao>>,
        resposta: Result<(), String>,
    }

    impl FakeViaNotificacao {
        fn aceitando() -> Self {
            FakeViaNotificacao {
                recebido: RefCell::new(None),
                resposta: Ok(()),
            }
        }

        fn recusando(erro: &str) -> Self {
            FakeViaNotificacao {
                recebido: RefCell::new(None),
                resposta: Err(erro.to_string()),
            }
        }
    }

    impl ViaNotificacao for FakeViaNotificacao {
        fn entregar(&self, pedido: &PedidoNotificacao) -> Result<(), String> {
            *self.recebido.borrow_mut() = Some(pedido.clone());
            self.resposta.clone()
        }
    }

    #[test]
    fn entrega_direta_monta_appname_summa_titulo_e_corpo() {
        let fake = FakeViaNotificacao::aceitando();
        let mostrou = entregar_notificacao(&fake, "Resumo da matéria pronto para revisar.")
            .expect("entrega não devolve erro ao renderer");
        assert!(mostrou);
        let pedido = fake.recebido.borrow().clone().expect("fake recebeu o pedido");
        assert_eq!(pedido.appname, "Summa");
        assert_eq!(pedido.summary, "Summa");
        assert_eq!(pedido.body, "Resumo da matéria pronto para revisar.");
    }

    #[test]
    fn recusa_da_via_vira_false_sem_erro_ao_renderer() {
        let fake = FakeViaNotificacao::recusando("servidor ausente");
        let mostrou = entregar_notificacao(&fake, "corpo").expect("recusa vira false, não erro");
        assert!(!mostrou);
        let pedido = fake.recebido.borrow().clone().expect("fake recebeu o pedido");
        assert_eq!(pedido.appname, "Summa");
        assert_eq!(pedido.summary, "Summa");
        assert_eq!(pedido.body, "corpo");
    }
}
