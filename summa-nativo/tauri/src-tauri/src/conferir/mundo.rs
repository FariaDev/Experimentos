/// O mundo macOS: listagem do WindowServer e captura do ScreenCaptureKit.
/// A listagem repete o helper fiel (`CGWindowListCopyWindowInfo`, camada
/// 0); a captura usa `SCScreenshotManager` porque o
/// `CGWindowListCreateImage` do `screencapture -l` foi removido no
/// macOS 15+ (medido nesta máquina: o símbolo existe, devolve nulo).

use super::{InternoGlobal, JanelaBruta, LimitesJanela, ListaMundo, TextosConferir};
use std::ffi::{c_char, c_void, CStr};
use std::sync::mpsc;
use std::time::Duration;

type CFTypeRef = *const c_void;

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGPreflightScreenCaptureAccess() -> bool;
    fn CGRequestScreenCaptureAccess() -> bool;
    fn CGWindowListCopyWindowInfo(option: u32, relative: u32) -> CFTypeRef;
    static kCGWindowNumber: CFTypeRef;
    static kCGWindowOwnerName: CFTypeRef;
    static kCGWindowName: CFTypeRef;
    static kCGWindowBounds: CFTypeRef;
    static kCGWindowLayer: CFTypeRef;
}

#[link(name = "CoreFoundation", kind = "framework")]
extern "C" {
    fn CFArrayGetCount(array: CFTypeRef) -> isize;
    fn CFArrayGetValueAtIndex(array: CFTypeRef, index: isize) -> CFTypeRef;
    fn CFDictionaryGetValue(dict: CFTypeRef, key: CFTypeRef) -> CFTypeRef;
    fn CFStringCreateWithCString(
        alloc: CFTypeRef,
        c_string: *const c_char,
        encoding: u32,
    ) -> CFTypeRef;
    fn CFRelease(ref_: CFTypeRef);
}

#[link(name = "ImageIO", kind = "framework")]
extern "C" {
    fn CGImageDestinationCreateWithData(
        data: CFTypeRef,
        type_: CFTypeRef,
        count: usize,
        options: CFTypeRef,
    ) -> CFTypeRef;
    fn CGImageDestinationAddImage(dest: CFTypeRef, image: CFTypeRef, options: CFTypeRef);
    fn CGImageDestinationFinalize(dest: CFTypeRef) -> bool;
}

#[link(name = "CoreFoundation", kind = "framework")]
extern "C" {
    fn CFDataCreateMutable(alloc: CFTypeRef, capacity: isize) -> CFTypeRef;
    fn CFDataGetLength(data: CFTypeRef) -> isize;
    fn CFDataGetBytePtr(data: CFTypeRef) -> *const u8;
}

/// Pede a permissão uma vez (o macOS mostra o aviso) e relê — o
/// `screenStatus` do `capture-mac.cjs`, pelo processo do app.
fn permissao_de_tela() -> bool {
    unsafe {
        if CGPreflightScreenCaptureAccess() {
            return true;
        }
        let _ = CGRequestScreenCaptureAccess();
        CGPreflightScreenCaptureAccess()
    }
}

/// Número de um valor NSNumber (ou 0 sem valor), como o helper lia
/// `Width`/`Height` do dicionário de limites.
fn numero_de(valor: CFTypeRef) -> f64 {
    use objc2::msg_send;
    use objc2::runtime::AnyObject;
    if valor.is_null() {
        return 0.0;
    }
    unsafe {
        let numero = &*(valor as *const AnyObject);
        msg_send![numero, doubleValue]
    }
}

/// Texto de um valor NSString (vazio sem valor/não-texto).
fn texto_de(valor: CFTypeRef) -> String {
    use objc2::msg_send;
    use objc2::runtime::AnyObject;
    if valor.is_null() {
        return String::new();
    }
    unsafe {
        let texto = &*(valor as *const AnyObject);
        let ponteiro: *const c_char = msg_send![texto, UTF8String];
        if ponteiro.is_null() {
            String::new()
        } else {
            CStr::from_ptr(ponteiro).to_string_lossy().into_owned()
        }
    }
}

/// Trilha de depuração do mundo (`SUMMA_NATIVO_CONFERIR_TRACE=1`):
/// JSON por linha no stderr, para isolar em que passo o FFI cai.
fn trilha(etapa: &str) {
    if std::env::var("SUMMA_NATIVO_CONFERIR_TRACE").as_deref() == Ok("1") {
        eprintln!("{{\"conferir\":\"{etapa}\"}}");
    }
}

/// Chave CFString criada na hora (só leitura: o mundo não libera,
/// como o helper Swift também não liberava as chaves do sistema).
fn chave(texto: &str) -> CFTypeRef {
    let texto_c = std::ffi::CString::new(texto).expect("chave sem nulo interno");
    unsafe { CFStringCreateWithCString(std::ptr::null(), texto_c.as_ptr(), 0x0800_0100) }
}

fn limites_de(janela: CFTypeRef) -> LimitesJanela {
    unsafe {
        let limites = CFDictionaryGetValue(janela, kCGWindowBounds);
        if limites.is_null() {
            return LimitesJanela { x: 0.0, y: 0.0, width: 0.0, height: 0.0 };
        }
        LimitesJanela {
            x: numero_de(CFDictionaryGetValue(limites, chave("X"))),
            y: numero_de(CFDictionaryGetValue(limites, chave("Y"))),
            width: numero_de(CFDictionaryGetValue(limites, chave("Width"))),
            height: numero_de(CFDictionaryGetValue(limites, chave("Height"))),
        }
    }
}

/// O `listWindows` do helper fiel: visíveis na tela, fora do desktop,
/// só a camada 0, no formato `{id, app, title, bounds}`.
pub fn listar(textos: &TextosConferir) -> Result<ListaMundo, String> {
    trilha("listar-inicio");
    if !permissao_de_tela() {
        return Err(textos.permissao.to_string());
    }
    // optionOnScreenOnly (1) | excludeDesktopElements (2), janela 0.
    let lista = unsafe { CGWindowListCopyWindowInfo(0b11, 0) };
    trilha("listar-copiou");
    if lista.is_null() {
        return Err(textos.lista.to_string());
    }
    let total = unsafe { CFArrayGetCount(lista) };
    let mut janelas = Vec::new();
    for indice in 0..total {
        let janela = unsafe { CFArrayGetValueAtIndex(lista, indice) };
        let camada = unsafe { CFDictionaryGetValue(janela, kCGWindowLayer) };
        if numero_de(camada) != 0.0 {
            continue;
        }
        let id = unsafe { CFDictionaryGetValue(janela, kCGWindowNumber) };
        let app = unsafe { CFDictionaryGetValue(janela, kCGWindowOwnerName) };
        let titulo = unsafe { CFDictionaryGetValue(janela, kCGWindowName) };
        janelas.push(JanelaBruta {
            id: numero_de(id) as u32,
            app: texto_de(app),
            title: texto_de(titulo),
            bounds: limites_de(janela),
        });
    }
    trilha("listar-montou");
    unsafe { CFRelease(lista) };
    Ok(ListaMundo { permission: true, windows: janelas })
}

/// Classe do ScreenCaptureKit pelo nome de runtime (só o mundo usa).
fn classe(nome: &'static str) -> &'static objc2::runtime::AnyClass {
    let nome_c = std::ffi::CString::new(nome).expect("nome de classe sem nulo interno");
    // O nome vive vazado de propósito: classes são buscadas por nome
    // poucas vezes na vida do app e o runtime guarda o ponteiro.
    let nome_c: &'static std::ffi::CString = Box::leak(Box::new(nome_c));
    objc2::runtime::AnyClass::get(nome_c.as_c_str())
        .unwrap_or_else(|| panic!("classe {nome} ausente no ScreenCaptureKit"))
}

/// Texto de um objeto NSString qualquer (nulo vira vazio).
fn texto_objc(objeto: *mut objc2::runtime::AnyObject) -> String {
    use objc2::msg_send;
    if objeto.is_null() {
        return String::new();
    }
    unsafe {
        let texto = &*objeto;
        let ponteiro: *const c_char = msg_send![texto, UTF8String];
        if ponteiro.is_null() {
            String::new()
        } else {
            CStr::from_ptr(ponteiro).to_string_lossy().into_owned()
        }
    }
}

/// O conteúdo compartilhável inteiro, esperando o retorno do sistema
/// (o `getShareableContentWithCompletionHandler:` fiel do SCK).
fn conteudo_compartilhavel(lista: &'static str) -> Result<*mut objc2::runtime::AnyObject, String> {
    use block2::RcBlock;
    use objc2::msg_send;
    let (remetente, receptor) = mpsc::channel();
    let bloco = RcBlock::new(move |conteudo: *mut objc2::runtime::AnyObject, erro: *mut objc2::runtime::AnyObject| {
        // O retorno do sistema é autoreleased: sem reter aqui, o pool da
        // thread principal o libera antes de a enumeração ler as janelas.
        let resultado = if erro.is_null() && !conteudo.is_null() {
            let retido: *mut objc2::runtime::AnyObject =
                unsafe { msg_send![&*conteudo, retain] };
            Ok(retido)
        } else {
            Err(lista.to_string())
        };
        let _ = remetente.send(resultado);
    });
    unsafe {
        let _: () = msg_send![classe("SCShareableContent"), getShareableContentWithCompletionHandler: &*bloco];
    }
    receptor
        .recv_timeout(Duration::from_secs(20))
        .unwrap_or_else(|_| Err(lista.to_string()))
}

/// Codifica um CGImage em PNG em memória (ImageIO), sem arquivo
/// temporário — o que o `screencapture` fiel gravava e relia.
fn png_da_imagem(imagem: CFTypeRef) -> Option<Vec<u8>> {
    trilha("png-inicio");
    if imagem.is_null() {
        return None;
    }
    unsafe {
        let dados = CFDataCreateMutable(std::ptr::null(), 0);
        let tipo = chave("public.png");
        let destino = CGImageDestinationCreateWithData(dados, tipo, 1, std::ptr::null());
        if destino.is_null() {
            CFRelease(dados);
            return None;
        }
        CGImageDestinationAddImage(destino, imagem, std::ptr::null());
        let fim = CGImageDestinationFinalize(destino);
        CFRelease(destino);
        if !fim {
            CFRelease(dados);
            return None;
        }
        let tamanho = CFDataGetLength(dados) as usize;
        let ponteiro = CFDataGetBytePtr(dados);
        let bytes = if ponteiro.is_null() {
            Vec::new()
        } else {
            std::slice::from_raw_parts(ponteiro, tamanho).to_vec()
        };
        CFRelease(dados);
        Some(bytes)
    }
}

/// Captura a janela `id` inteira (só o conteúdo visível, sem cursor),
/// em pixels do fator de escala — o `screencapture -x -o -lID` fiel
/// pelo ScreenCaptureKit. Janela sumida no meio vira o texto fiel
/// `err.conferir.windowGone` no idioma da interface (adendo B5#7).
pub fn capturar(id: u32, escala: f64, textos: TextosConferir) -> Result<Vec<u8>, String> {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::AnyObject;
    trilha("capturar-inicio");
    let conteudo = conteudo_compartilhavel(textos.lista)?;
    trilha("capturar-conteudo");
    let (janela_alvo, rotulo) = unsafe {
        let dono = &*conteudo;
        trilha("enum-janelas");
        let janelas: *mut AnyObject = msg_send![dono, windows];
        trilha("enum-count");
        let total: usize = msg_send![&*janelas, count];
        trilha("enum-total");
        let mut achada: *mut AnyObject = std::ptr::null_mut();
        let mut rotulo = String::new();
        for indice in 0..total {
            trilha("enum-objeto");
            let candidata: *mut AnyObject = msg_send![&*janelas, objectAtIndex: indice];
            trilha("enum-id");
            if candidata.is_null() {
                continue;
            }
            let id_candidata: u32 = msg_send![&*candidata, windowID];
            trilha("enum-comparou");
            if id_candidata == id {
                achada = candidata;
                let application: *mut AnyObject = msg_send![&*candidata, owningApplication];
                if !application.is_null() {
                    let nome: *mut AnyObject = msg_send![&*application, applicationName];
                    rotulo = texto_objc(nome);
                }
                break;
            }
        }
        (achada, rotulo)
    };
    trilha("capturar-janela");
    if janela_alvo.is_null() {
        unsafe {
            let _: () = msg_send![&*conteudo, release];
        }
        return Err(textos.janela_sumiu.to_string());
    }
    let (remetente, receptor) = mpsc::channel();
    let bloco = RcBlock::new(move |imagem: *mut AnyObject, erro: *mut AnyObject| {
        trilha("capturar-retorno");
        let resultado = if erro.is_null() {
            png_da_imagem(imagem as CFTypeRef).ok_or_else(|| textos.nao_png.to_string())
        } else {
            Err(textos.nao_png.to_string())
        };
        let _ = remetente.send(resultado);
    });
    /* Os objetos do mundo são autoreleased: retenho o conteúdo e a janela
       achada e solto tudo ao fim; o filtro e a configuração, do alloc,
       têm um release cada depois da chamada. */
    let (filtro, config) = unsafe {
        let janela_retida: *mut AnyObject = msg_send![&*janela_alvo, retain];
        let _ = janela_retida;
        let filtro_classe = classe("SCContentFilter");
        let filtro: *mut AnyObject = msg_send![filtro_classe, alloc];
        let filtro: *mut AnyObject = msg_send![&*filtro, initWithDesktopIndependentWindow: janela_alvo];
        let config_classe = classe("SCStreamConfiguration");
        let config: *mut AnyObject = msg_send![config_classe, alloc];
        let config: *mut AnyObject = msg_send![&*config, init];
        let quadro: objc2_core_foundation::CGRect = msg_send![&*janela_alvo, frame];
        let largura = ((quadro.size.width * escala) as isize).max(1);
        let altura = ((quadro.size.height * escala) as isize).max(1);
        let _: () = msg_send![&*config, setWidth: largura];
        let _: () = msg_send![&*config, setHeight: altura];
        let _: () = msg_send![&*config, setShowsCursor: false];
        trilha("capturar-chamando");
        let _: () = msg_send![classe("SCScreenshotManager"), captureImageWithFilter: filtro, configuration: config, completionHandler: &*bloco];
        (filtro, config)
    };
    let tempo_esgotado = format!("A captura de {rotulo} falhou (tempo esgotado).");
    trilha("capturar-esperando");
    let resultado = receptor
        .recv_timeout(Duration::from_secs(20))
        .unwrap_or_else(|_| Err(tempo_esgotado));
    unsafe {
        let _: () = msg_send![&*filtro, release];
        let _: () = msg_send![&*config, release];
        let _: () = msg_send![&*janela_alvo, release];
        let _: () = msg_send![&*conteudo, release];
    }
    resultado
}

// ---- Atalho global ⌘⇧C pelo Carbon (o `globalShortcut` do Electron) ----

#[repr(C)]
struct TipoEvento {
    classe: u32,
    tipo: u32,
}

#[repr(C)]
struct IdAtalho {
    assinatura: u32,
    id: u32,
}

type TratadorAtalho = unsafe extern "C" fn(CFTypeRef, CFTypeRef, *mut c_void) -> i32;

#[link(name = "Carbon", kind = "framework")]
extern "C" {
    fn GetEventDispatcherTarget() -> CFTypeRef;
    fn InstallEventHandler(
        target: CFTypeRef,
        handler: TratadorAtalho,
        num_types: u32,
        types: *const TipoEvento,
        user_data: *mut c_void,
        out_ref: *mut CFTypeRef,
    ) -> i32;
    fn RegisterEventHotKey(
        key: u32,
        modifiers: u32,
        id: IdAtalho,
        target: CFTypeRef,
        options: u32,
        out_ref: *mut CFTypeRef,
    ) -> i32;
    fn UnregisterEventHotKey(ref_: CFTypeRef) -> i32;
}

unsafe extern "C" fn tratar_atalho(
    _chamada: CFTypeRef,
    _evento: CFTypeRef,
    _user_data: *mut c_void,
) -> i32 {
    super::disparar_atalho_global();
    0
}

/// Registra ⌘⇧C no Carbon uma vez por app; `false` quando o sistema
/// recusa (outro programa com a combinação) — o `register` fiel.
pub fn registrar_atalho(
    app: &tauri::AppHandle,
    interno: &mut InternoGlobal,
) -> bool {
    let _ = super::APP_DO_ATALHO.set(app.clone());
    unsafe {
        let alvo = GetEventDispatcherTarget();
        if !interno.handler_instalado {
            let tipos = [TipoEvento { classe: 0x6B65_7962, tipo: 5 }];
            let mut referencia: CFTypeRef = std::ptr::null();
            let estado = InstallEventHandler(
                alvo,
                tratar_atalho,
                1,
                tipos.as_ptr(),
                std::ptr::null_mut(),
                &mut referencia,
            );
            if estado != 0 {
                return false;
            }
            interno.handler_instalado = true;
        }
        // kVK_ANSI_C = 8; cmdKey (256) | shiftKey (512).
        let mut referencia: CFTypeRef = std::ptr::null();
        let estado = RegisterEventHotKey(
            8,
            256 | 512,
            IdAtalho { assinatura: 0x7375_6D61, id: 1 },
            alvo,
            0,
            &mut referencia,
        );
        if estado != 0 || referencia.is_null() {
            return false;
        }
        interno.ref_hotkey = referencia as usize;
        true
    }
}

/// Solta o registro do atalho (o `unregister` fiel ao desligar).
pub fn soltar_atalho(interno: &mut InternoGlobal) -> bool {
    if interno.ref_hotkey == 0 {
        interno.registered = false;
        return true;
    }
    let estado = unsafe { UnregisterEventHotKey(interno.ref_hotkey as CFTypeRef) };
    if estado == 0 {
        interno.ref_hotkey = 0;
    }
    interno.registered = false;
    estado == 0
}
