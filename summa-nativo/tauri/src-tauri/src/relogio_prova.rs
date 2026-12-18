//! Preload do relógio congelado da prova no renderer (`relogio-prova-src`).
//!
//! O renderer é a cópia fiel da 1.5.3 (`casca-real/src/**`, byte a byte) e
//! não pode ganhar `relogioProvaMs` própria; para a prova/captura enxergar o
//! mesmo instante que a fiel congela via CDP, este plugin injeta no documento
//! (antes de qualquer script da página) um global com o valor validado de
//! `SUMMA_NATIVO_RELOGIO_PROVA`. Sem a env (ou com valor inválido) nenhum
//! script é registrado: produção fica intacta como antes.
//! `casca-real/relogio-prova-renderer.mjs` lê o global e congela o `Date` do
//! renderer; o shim clássico sombreia o `Date` real para os waits dele.
use tauri::plugin::{Builder, TauriPlugin};
use tauri::Runtime;

/// Nome do global no renderer (o mesmo em `relogio-prova-renderer.mjs` e no
/// shim). Só existe quando `SUMMA_NATIVO_RELOGIO_PROVA` é um instante válido.
pub const NOME_GLOBAL: &str = "__SUMMA_NATIVO_RELOGIO_PROVA_MS__";

/// O script de inicialização para um valor já lido da env: usa a mesma
/// validação de `janela::relogio_prova_de` (decimal, magnitude 2001–2286 em
/// ms); ausente ou inválido devolve `None` (nenhum script injetado). Puro para
/// provar a costura inerte sem abrir app.
pub fn script_de(valor: Option<String>) -> Option<String> {
    let ms = crate::janela::relogio_prova_de(valor)?;
    Some(format!(
        "Object.defineProperty(globalThis, '{NOME_GLOBAL}', {{value: {ms}, writable: false, configurable: true}});"
    ))
}

/// Plugin Tauri que registra o preload (`js_init_script`, frame principal)
/// somente quando a env de relógio de prova está presente e válida.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    let construtor = Builder::new("relogio-prova");
    match script_de(std::env::var("SUMMA_NATIVO_RELOGIO_PROVA").ok()) {
        Some(script) => construtor.js_init_script(script).build(),
        None => construtor.build(),
    }
}

#[cfg(test)]
mod testes_relogio_prova {
    use super::{script_de, NOME_GLOBAL};

    #[test]
    fn preload_so_com_instante_decimal_plausivel() {
        let script = script_de(Some("1734188400000".to_string())).expect("instante válido");
        assert!(script.contains(NOME_GLOBAL));
        assert!(script.contains("value: 1734188400000"));
        assert_eq!(script_de(None), None);
        assert_eq!(script_de(Some(String::new())), None);
        assert_eq!(script_de(Some("abc".to_string())), None);
        assert_eq!(script_de(Some("-1734188400000".to_string())), None);
        assert_eq!(script_de(Some("1797311706522.5".to_string())), None);
        assert_eq!(script_de(Some("123".to_string())), None);
    }
}
