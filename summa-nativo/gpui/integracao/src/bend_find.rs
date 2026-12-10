//! A regra do Bend `core/find.bend` (contador e ciclo da busca do PDF),
//! reimplementada em Rust puro — caminho (c) de `summa-nativo/BEND.md`.
//!
//! O app entrega as páginas com ocorrências (`PageHits{page, count}`, aqui
//! [`PaginaComOcorrencias`]) e a página atual; esta regra devolve o que o
//! contador mostra ([`ContadorBusca`], o `FindCount` do Bend) e para onde o
//! "próximo" vai (índice 1-based da ocorrência alvo, o `findTarget`).
//! A extração do texto continua fora (no leitor de PDF, de outro agente).
//!
//! A semântica é a do `.bend` e do artefato gerado `find.core.js`: os casos
//! das leis (`core/laws/find.bend`) viraram testes abaixo, e a tabela
//! diferencial em `testes/casos-bend.txt` (gerada rodando o `find.core.js`
//! de verdade, ver `scripts/gerar-casos-bend.mjs`) confere esta
//! reimplementação contra o artefato nos mesmos casos.
//!
//! `Nat` aqui é `u64`: o artefato JS limita `Nat` a 2^53 (`nat_in`), e as
//! contagens reais (ocorrências por página) ficam ordens de magnitude
//! abaixo disso. Somas usam saturação para nunca entrar em pânico.

pub type Nat = u64;

/// Uma página com ocorrências: número (1-based como o app o mostra) e
/// quantas vezes o termo aparece nela. O app só lista páginas com
/// ocorrências, em ordem crescente — como pede o `find.bend`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct PaginaComOcorrencias {
    pub pagina: Nat,
    pub quantidade: Nat,
}

/// Uma ocorrência localizada: a página e a posição dela na página
/// (0-based, ordem do texto) — o `FindOcc{page, nth}` do Bend.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct OcorrenciaAtiva {
    pub pagina: Nat,
    pub posicao: Nat,
}

/// O que o contador mostra — o `FindCount` do Bend, com os mesmos nomes:
/// some sem ocorrências; com a página atual fora da lista, mostra só o
/// total; dentro, a posição da primeira ocorrência dela sobre o total.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ContadorBusca {
    Hidden,
    All { total: Nat },
    Shown { index: Nat, total: Nat },
}

/// Soma das ocorrências (o total do contador) — `totalHits`.
pub fn total_ocorrencias(paginas: &[PaginaComOcorrencias]) -> Nat {
    paginas.iter().fold(0, |soma, p| soma.saturating_add(p.quantidade))
}

/// Primeira página da lista (alvo de termo novo); `None` para lista vazia
/// — `firstHit`.
pub fn primeira_pagina(paginas: &[PaginaComOcorrencias]) -> Option<Nat> {
    paginas.first().map(|p| p.pagina)
}

/// Alvo do ciclo por página: primeira página > atual, senão a primeira —
/// `nextHit` (a varredura `walkFound` acha a primeira que passa do critério;
/// o fecho `finishWalk` cai na primeira página).
pub fn proxima_pagina(paginas: &[PaginaComOcorrencias], atual: Nat) -> Option<Nat> {
    paginas
        .iter()
        .find(|p| p.pagina > atual)
        .map(|p| p.pagina)
        .or_else(|| primeira_pagina(paginas))
}

/// Contador: sem páginas com ocorrências, some; senão, a posição da
/// primeira ocorrência da página atual sobre o total (ou só o total, se a
/// página atual não tem ocorrências) — `findCount`.
pub fn contador(paginas: &[PaginaComOcorrencias], atual: Nat) -> ContadorBusca {
    if paginas.is_empty() {
        return ContadorBusca::Hidden;
    }
    let total = total_ocorrencias(paginas);
    let mut antes: Nat = 0;
    for p in paginas {
        if p.pagina == atual {
            return ContadorBusca::Shown { index: antes.saturating_add(1), total };
        }
        antes = antes.saturating_add(p.quantidade);
    }
    ContadorBusca::All { total }
}

/// Onde está a ocorrência `k` (1-based); `None` para 0 ou além do total —
/// `occAt`.
pub fn ocorrencia_em(paginas: &[PaginaComOcorrencias], k: Nat) -> Option<OcorrenciaAtiva> {
    if k == 0 {
        return None;
    }
    let mut restante = k - 1;
    for p in paginas {
        if restante < p.quantidade {
            return Some(OcorrenciaAtiva { pagina: p.pagina, posicao: restante });
        }
        restante -= p.quantidade;
    }
    None
}

/// Próxima no ciclo 1..total: depois da última, volta à primeira —
/// `stepNext`. Com total 0 devolve 1, como no Bend.
pub fn passo_proximo(total: Nat, ativa: Nat) -> Nat {
    if ativa < total { ativa.saturating_add(1) } else { 1 }
}

/// Anterior no ciclo 1..total: antes da primeira (e no 0), volta à última —
/// `stepPrev`.
pub fn passo_anterior(total: Nat, ativa: Nat) -> Nat {
    match ativa {
        0 | 1 => total,
        outra => outra - 1,
    }
}

/// Índice da primeira ocorrência da página `pagina` (a que o contador
/// mostraria nela); 1 quando a lista é vazia ou ela não aparece —
/// `firstOcc(nextHit(...), pages)` via `firstOcc.of(findCount(...))`.
fn primeira_ocorrencia_de(paginas: &[PaginaComOcorrencias], pagina: Option<Nat>) -> Nat {
    let Some(pagina) = pagina else { return 1 };
    match contador(paginas, pagina) {
        ContadorBusca::Shown { index, .. } => index,
        ContadorBusca::Hidden | ContadorBusca::All { .. } => 1,
    }
}

/// Contador com a ativa: na página dela, a posição dela; fora, como
/// [`contador`] — `activeCount`.
pub fn contador_com_ativa(
    paginas: &[PaginaComOcorrencias],
    atual: Nat,
    ativa: Nat,
) -> ContadorBusca {
    let na_pagina = ocorrencia_em(paginas, ativa)
        .is_some_and(|ocorrencia| ocorrencia.pagina == atual);
    if na_pagina {
        return ContadorBusca::Shown { index: ativa, total: total_ocorrencias(paginas) };
    }
    contador(paginas, atual)
}

/// Alvo da busca (ocorrência 1-based): termo novo (`ciclar == false`) entra
/// pela primeira — pela última, recuando; o mesmo termo anda uma ocorrência
/// no ciclo — `findTarget`. Com a ativa fora da página atual (o aluno rolou
/// para outra página), o passo entra pela primeira ocorrência da página
/// atual ou da seguinte (`nextHit` de atual−1).
pub fn alvo_find(
    ciclar: bool,
    para_frente: bool,
    paginas: &[PaginaComOcorrencias],
    atual: Nat,
    ativa: Nat,
) -> Nat {
    let total = total_ocorrencias(paginas);
    if !ciclar {
        return if para_frente { 1 } else { passo_anterior(total, 1) };
    }
    let na_pagina = ocorrencia_em(paginas, ativa)
        .is_some_and(|ocorrencia| ocorrencia.pagina == atual);
    if na_pagina {
        return if para_frente {
            passo_proximo(total, ativa)
        } else {
            passo_anterior(total, ativa)
        };
    }
    let busca = proxima_pagina(paginas, atual.saturating_sub(1));
    let entrada = primeira_ocorrencia_de(paginas, busca);
    if para_frente { entrada } else { passo_anterior(total, entrada) }
}

/// Texto do contador para a tela, como a ponte do Tauri
/// (`textoContadorFind`): "" sem ocorrências, "3" fora das páginas com
/// ocorrência, "1 de 3" na página da ativa.
pub fn texto_contador(contagem: &ContadorBusca) -> String {
    match contagem {
        ContadorBusca::Hidden => String::new(),
        ContadorBusca::All { total } => total.to_string(),
        ContadorBusca::Shown { index, total } => format!("{index} de {total}"),
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    // As ocorrências do PDF sintético, em páginas impressas (3, 350, 700),
    // como a fatia as entrega ao contador.
    const PAGINAS_IMPRESSAS: [PaginaComOcorrencias; 3] = [
        PaginaComOcorrencias { pagina: 3, quantidade: 1 },
        PaginaComOcorrencias { pagina: 350, quantidade: 1 },
        PaginaComOcorrencias { pagina: 700, quantidade: 1 },
    ];

    fn pagina(pagina: Nat, quantidade: Nat) -> PaginaComOcorrencias {
        PaginaComOcorrencias { pagina, quantidade }
    }

    // ---- leis do contador (core/laws/find.bend) ----

    #[test]
    fn contador_some_sem_paginas() {
        // law hidden_empty
        for atual in [0, 1, 700] {
            assert_eq!(contador(&[], atual), ContadorBusca::Hidden);
        }
    }

    #[test]
    fn contador_fora_da_lista_mostra_so_o_total() {
        // law count_miss_concrete: [2(3), 5(1)] na página 1 → All{4}
        let paginas = [pagina(2, 3), pagina(5, 1)];
        assert_eq!(contador(&paginas, 1), ContadorBusca::All { total: 4 });
        assert_eq!(contador(&PAGINAS_IMPRESSAS, 400), ContadorBusca::All { total: 3 });
    }

    #[test]
    fn contador_na_primeira_e_na_segunda_pagina() {
        // laws count_first_hit / count_second_hit (antes soma as anteriores)
        let paginas = [pagina(7, 2), pagina(9, 3), pagina(11, 1)];
        assert_eq!(
            contador(&paginas, 7),
            ContadorBusca::Shown { index: 1, total: 6 }
        );
        assert_eq!(
            contador(&paginas, 9),
            ContadorBusca::Shown { index: 3, total: 6 }
        );
        // Os limites das leis de contagem: 1 ≤ índice ≤ total.
        for atual in [7, 9, 11] {
            let ContadorBusca::Shown { index, total } = contador(&paginas, atual) else {
                panic!("página {atual} deveria mostrar índice, não esconder/total");
            };
            assert!((1..=total).contains(&index), "índice {index} fora de 1..={total}");
        }
    }

    // ---- leis do ciclo por página (nextHit) ----

    #[test]
    fn proxima_pagina_cai_na_primeira_sem_maior() {
        // laws next_true_head / next_true_second / next_fallback
        assert_eq!(proxima_pagina(&PAGINAS_IMPRESSAS, 2), Some(3));
        assert_eq!(proxima_pagina(&PAGINAS_IMPRESSAS, 3), Some(350));
        assert_eq!(proxima_pagina(&PAGINAS_IMPRESSAS, 700), Some(3));
        assert_eq!(proxima_pagina(&[], 10), None);
    }

    // ---- leis da ocorrência ativa (occAt / passo do Enter) ----

    #[test]
    fn ocorrencia_fica_na_pagina_certa() {
        // law occ_on_page: a ocorrência 1+i de página com mais de i fica nela
        let paginas = [pagina(9, 5)];
        assert_eq!(
            ocorrencia_em(&paginas, 1),
            Some(OcorrenciaAtiva { pagina: 9, posicao: 0 })
        );
        assert_eq!(
            ocorrencia_em(&paginas, 3),
            Some(OcorrenciaAtiva { pagina: 9, posicao: 2 })
        );
        assert_eq!(ocorrencia_em(&PAGINAS_IMPRESSAS, 0), None);
        assert_eq!(ocorrencia_em(&PAGINAS_IMPRESSAS, 4), None);
        assert_eq!(
            ocorrencia_em(&PAGINAS_IMPRESSAS, 2),
            Some(OcorrenciaAtiva { pagina: 350, posicao: 0 })
        );
    }

    #[test]
    fn tres_ocorrencias_numa_pagina_o_enter_anda() {
        // law three_on_one_page (o caso do relato TASK-179) e
        // three_on_one_page_count: 1→2→3→1 para a frente, 1→3 para trás.
        let paginas = [pagina(1, 3)];
        assert_eq!(alvo_find(true, true, &paginas, 1, 1), 2);
        assert_eq!(alvo_find(true, true, &paginas, 1, 2), 3);
        assert_eq!(alvo_find(true, true, &paginas, 1, 3), 1);
        assert_eq!(alvo_find(true, false, &paginas, 1, 1), 3);
        assert_eq!(
            contador_com_ativa(&paginas, 1, 2),
            ContadorBusca::Shown { index: 2, total: 3 }
        );
    }

    #[test]
    fn entrar_pagina_rolada_pela_primeira_dela() {
        // law enter_scrolled_page: ativa 1 na página 1; rolando para a 3,
        // o próximo passo entra pela primeira ocorrência dela (a 3ª).
        let paginas = [pagina(1, 2), pagina(3, 2)];
        assert_eq!(alvo_find(true, true, &paginas, 3, 1), 3);
    }

    #[test]
    fn termo_novo_entra_pela_primeira_e_recua_pela_ultima() {
        // laws new_forward / new_backward
        for atual in [0, 400] {
            assert_eq!(alvo_find(false, true, &PAGINAS_IMPRESSAS, atual, 2), 1);
            assert_eq!(alvo_find(false, false, &PAGINAS_IMPRESSAS, atual, 2), 3);
        }
    }

    #[test]
    fn fatia_sintetica_um_de_tres_e_o_ciclo_avanca() {
        // O caso da janela integrada: páginas impressas 3/350/700, página
        // atual 3 com a primeira ocorrência ativa → "1 de 3"; o próximo
        // anda 1→2→3→1 trocando a página junto.
        let mut atual: Nat = 3;
        let mut ativa: Nat = 1;
        assert_eq!(
            texto_contador(&contador_com_ativa(&PAGINAS_IMPRESSAS, atual, ativa)),
            "1 de 3"
        );
        for (esperada_pagina, esperado_texto) in
            [(350, "2 de 3"), (700, "3 de 3"), (3, "1 de 3")]
        {
            ativa = alvo_find(true, true, &PAGINAS_IMPRESSAS, atual, ativa);
            atual = ocorrencia_em(&PAGINAS_IMPRESSAS, ativa).unwrap().pagina;
            assert_eq!(atual, esperada_pagina);
            assert_eq!(
                texto_contador(&contador_com_ativa(&PAGINAS_IMPRESSAS, atual, ativa)),
                esperado_texto
            );
        }
    }

    // ---- conferência diferencial contra o find.core.js ----
    // Tabela gerada executando o artefato JS nos mesmos casos
    // (scripts/gerar-casos-bend.mjs): cada linha é um caso com o esperado
    // de lá. Se esta reimplementação divergir do Bend gerado, o teste
    // nomeia a linha.

    const CASOS: &str = include_str!("../testes/casos-bend.txt");

    fn paginas_do_campo(campo: &str) -> Vec<PaginaComOcorrencias> {
        if campo == "-" {
            return Vec::new();
        }
        campo
            .split(',')
            .map(|par| {
                let (texto_pagina, texto_quantidade) = par.split_once('.').unwrap();
                pagina(
                    texto_pagina.parse().unwrap(),
                    texto_quantidade.parse().unwrap(),
                )
            })
            .collect()
    }

    fn contador_do_esperado(campo: &str) -> ContadorBusca {
        if campo == "H" {
            return ContadorBusca::Hidden;
        }
        if let Some(total) = campo.strip_prefix("A:") {
            return ContadorBusca::All { total: total.parse().unwrap() };
        }
        let resto = campo.strip_prefix("S:").unwrap();
        let (index, total) = resto.split_once(':').unwrap();
        ContadorBusca::Shown { index: index.parse().unwrap(), total: total.parse().unwrap() }
    }

    #[test]
    fn conferencia_contra_o_find_core_js() {
        let mut conferidos = 0usize;
        for linha in CASOS.lines() {
            if linha.is_empty() || linha.starts_with('#') {
                continue;
            }
            let campos: Vec<&str> = linha.split(';').collect();
            let paginas = paginas_do_campo(campos[1]);
            match campos[0] {
                "FC" => {
                    let atual: Nat = campos[2].parse().unwrap();
                    assert_eq!(
                        contador(&paginas, atual),
                        contador_do_esperado(campos[3]),
                        "caso {linha}"
                    );
                }
                "NH" => {
                    let atual: Nat = campos[2].parse().unwrap();
                    let esperado =
                        if campos[3] == "N" { None } else { Some(campos[3][2..].parse().unwrap()) };
                    assert_eq!(proxima_pagina(&paginas, atual), esperado, "caso {linha}");
                }
                "OA" => {
                    let k: Nat = campos[2].parse().unwrap();
                    let esperado = if campos[3] == "N" {
                        None
                    } else {
                        let resto = &campos[3][2..];
                        let (pagina, posicao) = resto.split_once(':').unwrap();
                        Some(OcorrenciaAtiva {
                            pagina: pagina.parse().unwrap(),
                            posicao: posicao.parse().unwrap(),
                        })
                    };
                    assert_eq!(ocorrencia_em(&paginas, k), esperado, "caso {linha}");
                }
                "AC" => {
                    let atual: Nat = campos[2].parse().unwrap();
                    let ativa: Nat = campos[3].parse().unwrap();
                    assert_eq!(
                        contador_com_ativa(&paginas, atual, ativa),
                        contador_do_esperado(campos[4]),
                        "caso {linha}"
                    );
                }
                "FT" => {
                    let atual: Nat = campos[2].parse().unwrap();
                    let ativa: Nat = campos[3].parse().unwrap();
                    let esperado: Nat = campos[6].parse().unwrap();
                    assert_eq!(
                        alvo_find(campos[4] == "1", campos[5] == "1", &paginas, atual, ativa),
                        esperado,
                        "caso {linha}"
                    );
                }
                outro => panic!("tipo de caso desconhecido (esperado FC/NH/OA/AC/FT): {outro}"),
            }
            conferidos += 1;
        }
        assert!(conferidos > 500, "tabela de casos conferiu só {conferidos} casos");
    }
}
