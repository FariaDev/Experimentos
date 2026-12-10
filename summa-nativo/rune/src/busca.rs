//! Reimplementação em Rust de `core/find.bend` (contador e ciclo da busca
//! do PDF), a regra do Bend da fatia (`summa-nativo/BEND.md`).
//!
//! Porta fiel, função a função, de `/tmp/summa-nativo-ref/core/find.bend`:
//! `PageHits{page,count}`, `FindCount` (`Hidden`/`All`/`Shown`), o alvo do
//! ciclo por página (`nextHit`) e a ocorrência ativa 1-based
//! (`occAt`/`findTarget`/`activeCount`, o passo do Enter da TASK-179).
//! Os testes abaixo viram as leis concretas de `core/laws/find.bend` em
//! casos executáveis; a conferência contra o `find.core.js` gerado foi
//! feita com os mesmos vetores no protótipo Tauri (`ponte-find.test.mjs`).

/// Uma página com ocorrências: número físico (1-based) e quantas vezes o
/// termo aparece nela. O app só entrega páginas com ocorrências, em ordem.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct PageHits {
    pub page: u32,
    pub count: u32,
}

/// O que o contador da busca mostra.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FindCount {
    /// Sem ocorrências: o contador some.
    Hidden,
    /// A página atual não tem o termo: só o total.
    All { total: u32 },
    /// A posição (1-based, sobre o total) da primeira ocorrência da página
    /// atual — ou a ocorrência ativa, vinda de `active_count`.
    Shown { index: u32, total: u32 },
}

impl FindCount {
    /// Texto do contador como na Summa: "1 de 3", "3" ou "" (escondido).
    pub fn texto(self) -> String {
        match self {
            FindCount::Hidden => String::new(),
            FindCount::All { total } => format!("{total}"),
            FindCount::Shown { index, total } => format!("{index} de {total}"),
        }
    }
}

/// Uma ocorrência: a página dela e a posição nela (0-based, ordem do texto).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct FindOcc {
    pub page: u32,
    pub nth: u32,
}

/// Soma das ocorrências (o total do contador). `totalHits` no Bend.
pub fn total_hits(pages: &[PageHits]) -> u32 {
    pages.iter().map(|hit| hit.count).sum()
}

/// Contador (`findCount` no Bend): sem páginas some; na página atual mostra
/// a posição da primeira ocorrência dela; fora dela, só o total.
pub fn find_count(pages: &[PageHits], current: u32) -> FindCount {
    if pages.is_empty() {
        return FindCount::Hidden;
    }
    let total = total_hits(pages);
    let mut before: u32 = 0;
    for hit in pages {
        if hit.page == current {
            return FindCount::Shown { index: before + 1, total };
        }
        before += hit.count;
    }
    FindCount::All { total }
}

/// Contador com a ocorrência ativa (`activeCount` no Bend): na página dela,
/// a posição dela; fora, o mesmo que `find_count`.
pub fn active_count(pages: &[PageHits], current: u32, active: u32) -> FindCount {
    if occ_on_page(occ_at(pages, active), current) {
        FindCount::Shown { index: active, total: total_hits(pages) }
    } else {
        find_count(pages, current)
    }
}

/// Alvo do ciclo por página (`nextHit`): a primeira página maior que a
/// atual; sem nenhuma maior (ou lista vazia), a primeira da lista / `None`.
pub fn next_hit(pages: &[PageHits], current: u32) -> Option<u32> {
    for hit in pages {
        if hit.page > current {
            return Some(hit.page);
        }
    }
    pages.first().map(|hit| hit.page)
}

/// Onde está a ocorrência `k` (1-based); `None` para 0 ou além do total.
/// `occAt` no Bend.
pub fn occ_at(pages: &[PageHits], k: u32) -> Option<FindOcc> {
    if k == 0 {
        return None;
    }
    let mut rest = k - 1;
    for hit in pages {
        if rest < hit.count {
            return Some(FindOcc { page: hit.page, nth: rest });
        }
        rest -= hit.count;
    }
    None
}

fn occ_on_page(occ: Option<FindOcc>, current: u32) -> bool {
    occ.is_some_and(|item| item.page == current)
}

/// Próxima no ciclo 1..=total: depois da última, volta à primeira.
fn step_next(total: u32, at: u32) -> u32 {
    if at < total { at + 1 } else { 1 }
}

/// Anterior no ciclo: antes da primeira (ou em 0), volta à última.
fn step_prev(total: u32, at: u32) -> u32 {
    if at <= 1 { total } else { at - 1 }
}

/// Índice da primeira ocorrência de uma página (o do contador nela).
fn first_occ_of(count: FindCount) -> u32 {
    match count {
        FindCount::Shown { index, .. } => index,
        _ => 1,
    }
}

fn first_occ(page: Option<u32>, pages: &[PageHits]) -> u32 {
    page.map_or(1, |p| first_occ_of(find_count(pages, p)))
}

/// Entrando no ciclo por `start` (ainda não visitada): avançar fica nela,
/// recuar vai à anterior.
fn enter_from(forward: bool, total: u32, start: u32) -> u32 {
    if forward { start } else { step_prev(total, start) }
}

/// Saindo da ativa: a vizinha no ciclo.
fn step_from(forward: bool, total: u32, at: u32) -> u32 {
    if forward { step_next(total, at) } else { step_prev(total, at) }
}

/// Alvo do passo (`findTarget` no Bend): termo novo (`cycle == false`)
/// entra pela primeira ocorrência (pela última, recuando); o mesmo termo
/// anda uma ocorrência a partir da ativa — ou entra pela primeira
/// ocorrência da página atual/seguinte quando o aluno rolou para fora da
/// página da ativa.
pub fn find_target(cycle: bool, forward: bool, pages: &[PageHits], current: u32, active: u32) -> u32 {
    let total = total_hits(pages);
    if !cycle {
        return enter_from(forward, total, 1);
    }
    if occ_on_page(occ_at(pages, active), current) {
        return step_from(forward, total, active);
    }
    let entry = first_occ(next_hit(pages, current.saturating_sub(1)), pages);
    enter_from(forward, total, entry)
}

/// Página física da ocorrência 1-based `k` (para onde o passso leva a
/// vista); `None` quando `k` está fora de 1..=total.
pub fn page_of_occurrence(pages: &[PageHits], k: u32) -> Option<u32> {
    occ_at(pages, k).map(|occ| occ.page)
}

#[cfg(test)]
mod test_busca {
    use super::*;

    fn hits(lista: &[(u32, u32)]) -> Vec<PageHits> {
        lista.iter().map(|&(page, count)| PageHits { page, count }).collect()
    }

    #[test]
    fn contador_escondido_sem_paginas() {
        // Lei hidden_empty.
        assert_eq!(find_count(&[], 1), FindCount::Hidden);
        assert_eq!(find_count(&[], 700).texto(), "");
    }

    #[test]
    fn contador_fora_da_lista_mostra_so_total() {
        // Lei count_miss_concrete: [2:3, 5:1] na página 1 → All{4}.
        let pages = hits(&[(2, 3), (5, 1)]);
        assert_eq!(find_count(&pages, 1), FindCount::All { total: 4 });
        assert_eq!(find_count(&pages, 1).texto(), "4");
    }

    #[test]
    fn contador_na_primeira_pagina_eh_um_de_total() {
        // Lei count_first_hit.
        let pages = hits(&[(13, 1), (360, 1), (710, 1)]);
        assert_eq!(find_count(&pages, 13), FindCount::Shown { index: 1, total: 3 });
        assert_eq!(find_count(&pages, 13).texto(), "1 de 3");
    }

    #[test]
    fn contador_na_segunda_pagina_soma_as_anteriores() {
        // Lei count_second_hit: [pág. 1:2, pág. 3:2] na página 3 → Shown{3, 4}.
        let pages = hits(&[(1, 2), (3, 2)]);
        assert_eq!(find_count(&pages, 3), FindCount::Shown { index: 3, total: 4 });
        assert_eq!(find_count(&pages, 1), FindCount::Shown { index: 1, total: 4 });
        assert_eq!(find_count(&pages, 2), FindCount::All { total: 4 });
    }

    #[test]
    fn proximo_por_pagina_cai_na_primeira_maior_e_depois_volta() {
        let pages = hits(&[(13, 1), (360, 1), (710, 1)]);
        assert_eq!(next_hit(&pages, 13), Some(360));
        assert_eq!(next_hit(&pages, 359), Some(360));
        assert_eq!(next_hit(&pages, 710), Some(13));
        assert_eq!(next_hit(&[], 1), None);
    }

    #[test]
    fn tres_ocorrencias_na_mesma_pagina_andam_uma_a_uma() {
        // Leis three_on_one_page / three_on_one_page_count (caso TASK-179).
        let pages = hits(&[(1, 3)]);
        assert_eq!(find_target(true, true, &pages, 1, 1), 2);
        assert_eq!(find_target(true, true, &pages, 1, 2), 3);
        assert_eq!(find_target(true, true, &pages, 1, 3), 1);
        assert_eq!(find_target(true, false, &pages, 1, 1), 3);
        assert_eq!(active_count(&pages, 1, 2), FindCount::Shown { index: 2, total: 3 });
        assert_eq!(occ_at(&pages, 2), Some(FindOcc { page: 1, nth: 1 }));
    }

    #[test]
    fn termo_novo_entra_pela_primeira_e_recuando_pela_ultima() {
        // Leis new_forward / new_backward.
        let pages = hits(&[(13, 1), (360, 1), (710, 1)]);
        assert_eq!(find_target(false, true, &pages, 500, 0), 1);
        assert_eq!(find_target(false, false, &pages, 500, 0), 3);
        assert_eq!(page_of_occurrence(&pages, 1), Some(13));
        assert_eq!(page_of_occurrence(&pages, 3), Some(710));
    }

    #[test]
    fn rolando_para_outra_pagina_o_passo_entra_pela_primeira_dela() {
        // Lei enter_scrolled_page: ativa 1 (página 1), aluno na página 3 →
        // o passo entra na ocorrência 3.
        let pages = hits(&[(1, 2), (3, 2)]);
        assert_eq!(find_target(true, true, &pages, 3, 1), 3);
        // Recuando: entra pela primeira da página 3 (ocorrência 3) e o
        // passo sai para a anterior (2) — enterFrom do Bend.
        assert_eq!(find_target(true, false, &pages, 3, 1), 2);
    }

    #[test]
    fn ciclo_da_fatia_13_360_710_conta_1_de_3_e_cicla() {
        // Os vetores da fatia: termo nas físicas 13/360/710, 1 cada.
        let pages = hits(&[(13, 1), (360, 1), (710, 1)]);
        assert_eq!(find_target(false, true, &pages, 1, 0), 1);
        assert_eq!(find_target(true, true, &pages, 13, 1), 2);
        assert_eq!(find_target(true, true, &pages, 360, 2), 3);
        assert_eq!(find_target(true, true, &pages, 710, 3), 1);
        assert_eq!(find_target(true, false, &pages, 13, 1), 3);
        assert_eq!(active_count(&pages, 360, 2), FindCount::Shown { index: 2, total: 3 });
        assert_eq!(active_count(&pages, 360, 2).texto(), "2 de 3");
    }

    #[test]
    fn ocorrencia_fora_do_intervalo_eh_none_e_passo_em_vazio_volta_um() {
        let pages = hits(&[(4, 2)]);
        assert_eq!(occ_at(&pages, 0), None);
        assert_eq!(occ_at(&pages, 3), None);
        assert_eq!(page_of_occurrence(&pages, 3), None);
        // Sem páginas o Bend devolve 1 (total 0 no ciclo degenerado); o app
        // nunca chama com lista vazia, mas o comportamento fica travado.
        assert_eq!(find_target(false, true, &[], 1, 0), 1);
    }
}
