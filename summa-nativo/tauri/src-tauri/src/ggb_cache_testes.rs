//! Testes do cache do GeoGebra por matéria: o formato do
//! `desk/ggb-cache.cjs` (`trim`, base64, teto 400000), a escrita crua, o
//! apagar ausente tolerado e o id inseguro recusado com o recebido e o
//! esperado sem tocar fora de `<casca>/ggb/`.

use super::{apagar_cache, gravar_cache, id_valido, ler_cache, MAX_GGB_CHARS};

fn pasta_teste(nome: &str) -> std::path::PathBuf {
    let pasta = std::env::temp_dir().join(format!(
        "summa-nativo-ggb-cache-{nome}-{}",
        std::process::id()
    ));
    let _ = std::fs::remove_dir_all(&pasta);
    std::fs::create_dir_all(&pasta).expect("pasta de teste");
    pasta
}

#[test]
fn gravar_ler_apagar_como_cache_fiel() {
    let dir = pasta_teste("ida-volta");
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "", "ausente vira string vazia");

    gravar_cache(&dir, "curso-a", "QUJD").unwrap();
    assert_eq!(
        std::fs::read_to_string(dir.join("ggb").join("curso-a.b64")).unwrap(),
        "QUJD",
        "o arquivo fica em <casca>/ggb/<id>.b64 com o valor cru"
    );
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "QUJD");

    std::fs::write(dir.join("ggb").join("curso-a.b64"), "  QUJD\r\n").unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "QUJD", "read apara o texto como trim()");
    std::fs::write(dir.join("ggb").join("curso-a.b64"), "QUJD\r\nREVG").unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "QUJD\r\nREVG", "quebra de linha interna é base64 aceito");
    std::fs::write(dir.join("ggb").join("curso-a.b64"), "   \n").unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "", "só espaços vira vazio");
    std::fs::write(dir.join("ggb").join("curso-a.b64"), "QU JD").unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "", "fora do alfabeto base64 vira vazio");

    let no_teto = "A".repeat(MAX_GGB_CHARS);
    std::fs::write(dir.join("ggb").join("curso-a.b64"), &no_teto).unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap().len(), MAX_GGB_CHARS, "teto exato é aceito");
    let acima = format!("{}A", "A".repeat(MAX_GGB_CHARS));
    std::fs::write(dir.join("ggb").join("curso-a.b64"), &acima).unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "", "acima de 400000 caracteres vira vazio");

    apagar_cache(&dir, "curso-a").unwrap();
    assert!(!dir.join("ggb").join("curso-a.b64").exists());
    apagar_cache(&dir, "curso-a").unwrap();
    assert_eq!(ler_cache(&dir, "curso-a").unwrap(), "");
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn id_inseguro_recusado_com_o_recebido_e_o_esperado() {
    let dir = pasta_teste("id-inseguro");
    let long_id = "a".repeat(129);
    let invalidos = ["../fora", "a/b", "a\\b", "..", "a..b", ".oculto", "id com espaco", "", long_id.as_str()];
    for id in invalidos {
        for erro in [
            ler_cache(&dir, id).expect_err("ler deve recusar id inseguro"),
            gravar_cache(&dir, id, "QUJD").expect_err("gravar deve recusar id inseguro"),
            apagar_cache(&dir, id).expect_err("apagar deve recusar id inseguro"),
        ] {
            assert!(erro.contains("recebido id"), "erro nomeia o recebido: {erro}");
            assert!(
                erro.contains("esperado id [A-Za-z0-9][A-Za-z0-9._-]{0,127} sem \"..\""),
                "erro nomeia o esperado: {erro}"
            );
            if !id.is_empty() && id.len() <= 40 {
                assert!(erro.contains(id) || erro.contains(&format!("{id:?}")), "erro traz o id: {erro}");
            }
        }
    }
    assert!(!dir.join("fora.b64").exists(), "nada é criado fora de <casca>/ggb/");
    assert!(!dir.join("ggb").exists(), "gravação recusada nem cria a pasta ggb");

    assert!(id_valido("curso-123"));
    assert!(id_valido("Materia_A.2"));
    gravar_cache(&dir, "Materia_A.2", "QUJD").unwrap();
    assert_eq!(ler_cache(&dir, "Materia_A.2").unwrap(), "QUJD");
    let _ = std::fs::remove_dir_all(&dir);
}
