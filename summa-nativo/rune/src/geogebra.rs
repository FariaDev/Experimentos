//! Quadro do GeoGebra: uma aba lateral com o applet web embutido.
//!
//! O Rune não traz webview embutida: `El::native_view` hospeda no layout
//! uma `NSView` do próprio app (contêiner vazio do Rune, que redimensiona
//! as subviews diretas para os seus limites) e o app traz a sua
//! `WKWebView` — é o que `ELECTRON.md` do Rune documenta para
//! `<webview>`/`WebContentsView` (parcial, issue #412: sem backend Linux
//! e sem exemplo embutido). Aqui a subview é uma `WKWebView` criada por
//! FFI mínimo (`AnyClass` + `msg_send!`, ver o `Cargo.toml` para o porquê
//! de não usar `objc2-web-kit`) carregando o mesmo `ggb.html` da Summa
//! (modo online, `deployggb.js` da web), como o iframe do Tauri.
//!
//! O anexo acontece no primeiro `poll` em que o slot já está numa janela
//! (`NativeView::in_window`), chamado da UI thread: antes disso o handle
//! do contêiner não existe. Em headless (`--snap`) o slot desenha só o
//! fundo — a prova do applet é a janela de verdade, capturada por fora.

#![allow(unsafe_code)]

// O framework WebKit precisa entrar no link para a classe WKWebView
// existir no runtime quando AnyClass::get a procura.
#[link(name = "WebKit", kind = "framework")]
unsafe extern "C" {}

use objc2::rc::Retained;
use objc2::runtime::{AnyClass, AnyObject};
use objc2::{MainThreadMarker, msg_send};
use objc2_app_kit::NSView;
use objc2_foundation::NSString;
use rune::raw_window_handle::{HasWindowHandle, RawWindowHandle};
use rune::NativeView;

/// O mesmo `ggb.html` da Summa/Tauri, na raiz deste protótipo.
const GGB_HTML: &str = include_str!("../ggb.html");

/// Slot hospedeiro + a `WKWebView` retida enquanto o quadro vive no
/// estado. A webview fica como `Retained<NSView>` (superclasse) porque é
/// criada por FFI sem tipos gerados — ver a nota no `Cargo.toml`.
pub struct QuadroGeoGebra {
    slot: Option<NativeView>,
    webview: Option<Retained<NSView>>,
    erro: Option<String>,
}

impl QuadroGeoGebra {
    pub fn novo() -> Self {
        Self { slot: None, webview: None, erro: None }
    }

    /// Cria o slot na UI thread (chamado do `setup` do app). Fora da main
    /// thread o Rune devolve um slot sem backend; nesse caso o anexo
    /// nunca acontece e a vista mostra o erro registrado.
    pub fn criar_slot(&mut self) {
        if self.slot.is_none() {
            self.slot = Some(NativeView::new());
        }
    }

    pub fn slot(&self) -> Option<&NativeView> {
        self.slot.as_ref()
    }

    pub fn anexado(&self) -> bool {
        self.webview.is_some()
    }

    pub fn erro(&self) -> Option<&str> {
        self.erro.as_deref()
    }

    /// Anexa a `WKWebView` ao contêiner do slot quando ele já está numa
    /// janela. Devolve `true` só no quadro em que anexou (para o `poll`
    /// pedir um redesenho). Erros ficam registrados em `erro` e no stderr.
    pub fn anexar_se_pronto(&mut self) -> bool {
        if self.webview.is_some() {
            return false;
        }
        let Some(slot) = self.slot.as_ref() else {
            return false;
        };
        if !slot.in_window() {
            return false;
        }
        match anexar_webview(slot) {
            Ok(webview) => {
                eprintln!("[summa-nativo-rune] GeoGebra: WKWebView anexada ao contêiner nativo");
                self.webview = Some(webview);
                true
            }
            Err(mensagem) => {
                eprintln!("[summa-nativo-rune] GeoGebra: falha ao anexar: {mensagem}");
                self.erro = Some(mensagem);
                false
            }
        }
    }
}

/// Classe do runtime pelo nome (a WebKit entra pelo link do sistema).
fn classe(nome: &'static std::ffi::CStr) -> Result<&'static AnyClass, String> {
    AnyClass::get(nome).ok_or_else(|| format!("classe {nome:?} não registrada no runtime; esperado o framework WebKit carregado."))
}

/// `[[Classe alloc] init…]` por FFI: aloca, inicializa via `inicializar`
/// e devolve o objeto retido (+1). Falha de init libera o `alloc`.
fn criar_objeto(nome: &'static std::ffi::CStr, inicializar: impl FnOnce(*mut AnyObject) -> *mut AnyObject) -> Result<Retained<AnyObject>, String> {
    let classe_ref: *const AnyClass = classe(nome)? as *const AnyClass;
    let bruto_alloc: *mut AnyObject = unsafe { msg_send![classe_ref, alloc] };
    if bruto_alloc.is_null() {
        return Err(format!("alloc de {nome:?} devolveu nulo; esperado objeto vivo da WebKit."));
    }
    let bruto = inicializar(bruto_alloc);
    if bruto.is_null() {
        let _: () = unsafe { msg_send![bruto_alloc, release] };
        return Err(format!("init de {nome:?} devolveu nulo; esperado objeto vivo da WebKit."));
    }
    // SAFETY: init devolve +1 sobre o alloc; from_raw assume a retenção.
    unsafe { Retained::from_raw(bruto) }
        .ok_or_else(|| format!("objeto de {nome:?} nulo após init; esperado vivo."))
}

/// Cria a `WKWebView` do applet e a adiciona como subview do contêiner.
/// Retém a webview (como `NSView`, sua superclasse) para o chamador
/// guardá-la no estado. FFI mínimo na geração objc2 0.6 do núcleo do
/// Rune: `alloc`/`initWithFrame:configuration:`/`loadHTMLString:baseURL:`.
fn anexar_webview(slot: &NativeView) -> Result<Retained<NSView>, String> {
    let _mtm = MainThreadMarker::new()
        .ok_or_else(|| "MainThreadMarker indisponível (fora da UI thread); esperado anexar no poll/frame.".to_string())?;
    let container = container_do_slot(slot)?;
    let bounds = container.bounds();
    let config = criar_objeto(c"WKWebViewConfiguration", |obj| unsafe { msg_send![obj, init] })?;
    let webview_any = criar_objeto(c"WKWebView", |obj| unsafe {
        msg_send![obj, initWithFrame: bounds, configuration: &*config]
    })?;
    // WKWebView é NSView: a retenção +1 do init vira Retained<NSView>
    // sem cópia (mesmo ponteiro, visão de superclasse).
    let bruto = Retained::into_raw(webview_any).cast::<NSView>();
    let webview: Retained<NSView> = unsafe { Retained::from_raw(bruto) }
        .ok_or_else(|| "WKWebView nula após init; esperado objeto vivo.".to_string())?;
    let html = NSString::from_str(GGB_HTML);
    let _: *mut AnyObject = unsafe {
        msg_send![&*webview, loadHTMLString: &*html, baseURL: std::ptr::null::<AnyObject>()]
    };
    container.addSubview(&webview);
    Ok(webview)
}

/// O `NSView` contêiner do slot, retido a partir do handle de janela.
fn container_do_slot(slot: &NativeView) -> Result<Retained<NSView>, String> {
    let handle = slot
        .window_handle()
        .map_err(|erro| format!("slot sem handle de janela ({erro:?}); esperado contêiner AppKit vivo."))?;
    match handle.as_raw() {
        RawWindowHandle::AppKit(appkit) => {
            let ptr = appkit.ns_view.as_ptr().cast::<NSView>();
            // SAFETY: o slot é dono do contêiner enquanto emprestado aqui.
            unsafe { Retained::retain(ptr) }
                .ok_or_else(|| "handle AppKit com ponteiro nulo; esperado NSView vivo.".to_string())
        }
        outro => Err(format!("handle de janela inesperado ({outro:?}); esperado AppKit no macOS.")),
    }
}
