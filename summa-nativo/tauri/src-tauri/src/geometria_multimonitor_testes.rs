//! Cenários multimonitor virtuais da restauração de janela (fatia
//! janela-multimonitor-virtual): tela removida, coordenadas fora da área
//! visível, DPI diferente, primário trocado, maximizada/minimizada e
//! bounds inválidos/zerados. Os valores esperados são os da fiel 1.5.3
//! (`desk/lib.cjs` placeWindow/titleBarVisible, `window-display-host.cjs`
//! rescueBounds e os testes dela em `tests/lib.test.mjs` e
//! `tests/window-display-host.test.mjs`), com as geometrias reais do
//! autor: interna 2560×1664 à direita (x=0), externa 1920×1080 à
//! esquerda (x=-1920, y=-292).

use super::*;

fn lim(x: f64, y: f64, w: f64, h: f64) -> Limites {
    Limites { x, y, width: w, height: h }
}

fn interna(primaria: bool) -> FichaMonitor {
    FichaMonitor {
        area: AreaUtil { x: 0.0, y: 0.0, width: 2560.0, height: 1664.0 },
        interno: Some(true),
        primario: primaria,
    }
}

fn externa(primaria: bool) -> FichaMonitor {
    FichaMonitor {
        area: AreaUtil { x: -1920.0, y: -292.0, width: 1920.0, height: 1080.0 },
        interno: Some(false),
        primario: primaria,
    }
}

#[test]
fn tela_removida_a_janela_renasce_na_tela_que_ficou() {
    // Bounds salvos no externo, que sumiu: só a interna resta. A faixa
    // de título não aparece nela — renasce 20 px dentro, com o tamanho
    // salvo adaptado (o rescueBounds fiel devolve {20,20,1500,900}).
    let fichas = [interna(true)];
    let posto = colocar_com_fichas(&fichas, Some(lim(-1900.0, -272.0, 1500.0, 900.0)));
    assert_eq!(posto, lim(20.0, 20.0, 1500.0, 900.0));
}

#[test]
fn tela_removida_so_um_encosto_de_20px_nao_conta() {
    // Espelho do teste fiel `placeWindow recusa a janela que só encosta
    // 20 px no notebook (monitor removido)`.
    let posto = colocar_com_fichas(&[interna(true)], Some(lim(-1900.0, 100.0, 1920.0, 1020.0)));
    assert_eq!(posto, lim(20.0, 20.0, 1600.0, 1020.0));
}

#[test]
fn parcialmente_fora_a_metade_da_barra_fica_e_menos_renasce() {
    let area = AreaUtil { x: 0.0, y: 0.0, width: 2560.0, height: 1664.0 };
    // Exatamente metade da largura (450 de 900) dentro: fica como está.
    let metade = lim(2110.0, 100.0, 900.0, 650.0);
    assert_eq!(colocar(&[area], Some(metade)), metade);
    // Um pixel a menos dentro: renasce 20 px dentro da área.
    let menos = lim(2111.0, 100.0, 900.0, 650.0);
    assert_eq!(colocar(&[area], Some(menos)), lim(20.0, 20.0, 900.0, 650.0));
    // A barra de título acima da área útil não deixa agarrar: renasce
    // (o teste fiel com y=-40).
    let acima = lim(120.0, -40.0, 1600.0, 1020.0);
    assert_eq!(colocar(&[area], Some(acima)), lim(20.0, 20.0, 1600.0, 1020.0));
    // Corpo metade fora à esquerda, mas a meia barra visível: fica
    // intacta (a fiel reaproveita sem clampar o corpo).
    let corpo_fora = lim(-2420.0, -292.0, 1000.0, 900.0);
    let area_externa = AreaUtil { x: -1920.0, y: -292.0, width: 1920.0, height: 1080.0 };
    assert_eq!(colocar(&[area_externa], Some(corpo_fora)), corpo_fora);
}

#[test]
fn totalmente_fora_nas_quatro_direcoes_renasce_na_area() {
    let area = AreaUtil { x: 0.0, y: 0.0, width: 2560.0, height: 1664.0 };
    for fora in [
        lim(-9000.0, 100.0, 1400.0, 900.0),
        lim(9000.0, 100.0, 1400.0, 900.0),
        lim(100.0, -9000.0, 1400.0, 900.0),
        lim(100.0, 9000.0, 1400.0, 900.0),
    ] {
        assert_eq!(colocar(&[area], Some(fora)), lim(20.0, 20.0, 1400.0, 900.0), "fora={fora:?}");
    }
}

#[test]
fn primario_trocado_sem_marca_o_alvo_inverte_com_marca_nao() {
    // Sem a marca `internal` (o SO não disse), o externo é o
    // não-primário: trocar o primário troca o alvo — como o
    // `find(d => d.id !== primaryId)` fiel.
    let sem_marca = |primaria_a: bool| {
        [
            FichaMonitor { area: interna(true).area, interno: None, primario: primaria_a },
            FichaMonitor { area: externa(false).area, interno: None, primario: !primaria_a },
        ]
    };
    assert_eq!(indice_alvo(&sem_marca(true)), Some(1));
    assert_eq!(indice_alvo(&sem_marca(false)), Some(0));
    // Com a marca, o externo marcado manda nas duas situações de
    // primário (o teste fiel `placeWindow respeita a marca internal`).
    assert_eq!(indice_alvo(&[interna(true), externa(false)]), Some(1));
    assert_eq!(indice_alvo(&[interna(false), externa(true)]), Some(1));
}

#[test]
fn bounds_zerados_e_invalidos_valem_o_padrao_fiel() {
    // Largura/altura zero não passam pelo `asBounds` (aqui e na fiel):
    // sem guardado, o clamp nasce no teto adaptado à área.
    assert_eq!(limites_do_valor(&serde_json::json!({"x":0,"y":0,"width":0,"height":700})), None);
    assert_eq!(limites_do_valor(&serde_json::json!({"x":0,"y":0,"width":900,"height":-1})), None);
    // Valor que estoura a faixa finita (1e999 vira infinito) também cai.
    assert_eq!(bounds_do_estado(r#"{"bounds":{"x":0,"y":0,"width":1e999,"height":700}}"#), None);
    // O espelho `janela-limites.json` com largura infinita vale nada.
    let pasta = tempfile::tempdir().unwrap();
    std::fs::write(
        pasta.path().join("janela-limites.json"),
        r#"{"x":0,"y":0,"width":1e999,"height":700}"#,
    )
    .unwrap();
    assert_eq!(ler_guardados(pasta.path().to_str().unwrap()), None);
    // Direto na colocação, o zero segue o `saved?.width || 1600` fiel:
    // zero (falsy no JS) vale o padrão, não o piso de 900.
    let area = AreaUtil { x: 0.0, y: 25.0, width: 1920.0, height: 1055.0 };
    assert_eq!(colocar(&[area], Some(lim(100.0, 80.0, 0.0, 0.0))), lim(20.0, 45.0, 1600.0, 1015.0));
    // Sem monitor nenhum, o zero vale o reserva fiel 1200×800.
    assert_eq!(colocar_com_fichas(&[], Some(lim(0.0, 0.0, 0.0, 0.0))), lim(0.0, 0.0, 1200.0, 800.0));
}

#[test]
fn escala_fisica_eh_a_do_monitor_alvo_nao_a_da_janela() {
    // Interna Retina (2.0) e externa (1.0): a janela nasce na interna
    // (escala 2 da janela) mas o alvo é a externa — o físico sai pela
    // escala do alvo, senão a posição/tamanho dobram.
    assert_eq!(escala_fisica_do_alvo(&[2.0, 1.0], Some(1), 2.0), 1.0);
    assert_eq!(escala_fisica_do_alvo(&[2.0, 1.0], Some(0), 1.0), 2.0);
    // Sem alvo (nenhum monitor): vale a escala atual da janela.
    assert_eq!(escala_fisica_do_alvo(&[2.0, 1.0], None, 1.5), 1.5);
    // Escala torta do alvo (zero/NaN/índice fora) cai para a da janela;
    // as duas tortas valem 1.0.
    assert_eq!(escala_fisica_do_alvo(&[0.0], Some(0), 2.0), 2.0);
    assert_eq!(escala_fisica_do_alvo(&[f64::NAN], Some(0), 2.0), 2.0);
    assert_eq!(escala_fisica_do_alvo(&[2.0], Some(9), 1.25), 1.25);
    assert_eq!(escala_fisica_do_alvo(&[], None, f64::NAN), 1.0);
}

#[test]
fn salvar_maximizada_ou_minimizada_preserva_os_bounds_normais() {
    let normais = lim(120.0, 80.0, 1600.0, 1020.0);
    let frame_max = lim(0.0, 25.0, 2560.0, 1639.0);
    // Transitório (maximizada/minimizada/tela cheia) no save: valem os
    // normais do espelho, nunca o frame maximizado nem a foto do mini.
    assert_eq!(
        bounds_para_salvar(true, Some(lim(10.0, 10.0, 360.0, 480.0)), Some(frame_max), Some(normais)),
        Some(normais)
    );
    // Transitório sem espelho: nada a salvar agora (o chamador cai
    // para os bounds já gravados no estado, como hoje).
    assert_eq!(bounds_para_salvar(true, None, Some(frame_max), None), None);
    // Normal com mini ligado: a foto do antes manda (o `windowBounds`
    // fiel), não o tamanho do mini.
    assert_eq!(
        bounds_para_salvar(false, Some(normais), Some(lim(2000.0, 1200.0, 360.0, 480.0)), Some(frame_max)),
        Some(normais)
    );
    // Normal sem mini: os limites atuais; sem eles, nada (o espelho
    // só entra no transitório).
    assert_eq!(bounds_para_salvar(false, None, Some(normais), Some(frame_max)), Some(normais));
    assert_eq!(bounds_para_salvar(false, None, None, Some(normais)), None);
    // E o restaurado a partir dos normais preservados nasce visível
    // na tela alvo, intacto.
    assert_eq!(colocar_com_fichas(&[interna(true)], Some(normais)), normais);
}

#[test]
fn resgate_em_runtime_so_age_quando_a_barra_some_de_toda_tela() {
    let areas = [interna(true).area, externa(false).area];
    let primaria = areas[0];
    // Visível só no externo: fica onde está (não arrasta para a primária).
    let no_externo = lim(-1900.0, -272.0, 1500.0, 900.0);
    assert_eq!(resgatar_normais(no_externo, &areas, Some(primaria)), no_externo);
    // O externo sumiu com a janela nele: volta à primária pelo clamp.
    assert_eq!(resgatar_normais(no_externo, &areas[..1], Some(primaria)), lim(20.0, 20.0, 1500.0, 900.0));
    // Área útil encolheu (display-metrics-changed fiel): a janela que
    // só encostava é recolocada com o tamanho adaptado à área nova.
    let encolhida = [AreaUtil { x: 0.0, y: 0.0, width: 1600.0, height: 900.0 }];
    assert_eq!(
        resgatar_normais(lim(1500.0, 0.0, 1000.0, 900.0), &encolhida, Some(encolhida[0])),
        lim(20.0, 20.0, 1000.0, 860.0)
    );
    // Sem primária nomeada: visível em alguma tela fica; invisível em
    // todas, os bounds voltam como estão (o `null` do rescueBounds
    // fiel deixa a janela quieta).
    assert_eq!(resgatar_normais(no_externo, &areas, None), no_externo);
    assert_eq!(resgatar_normais(lim(9000.0, 9000.0, 900.0, 650.0), &areas, None), lim(9000.0, 9000.0, 900.0, 650.0));
}
