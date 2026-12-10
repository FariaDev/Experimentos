//! Busca no texto extraído: casa o termo (sem distinguir maiúsculas nem
//! espaços) em cada página e devolve as páginas com os retângulos do
//! termo, prontos para o destaque sobre a imagem rasterizada.

use crate::motor_pdf::{RetanguloNormalizado, TextoPagina};
use crate::rotulos::Rotulos;

/// Uma ocorrência do termo numa página: onde está (física e impressa) e
/// quais retângulos pintar por cima dela (um por linha tocada).
#[derive(Debug, Clone, PartialEq)]
pub struct ResultadoBusca {
    /// Página física (0-based) da ocorrência.
    pub pagina_fisica: usize,
    /// Rótulo impresso da página (ex.: "700").
    pub rotulo_impresso: String,
    /// Retângulos normalizados (0..1) do termo na página.
    pub retangulos: Vec<RetanguloNormalizado>,
}

/// Procura `termo` em todas as páginas de `paginas` (índice = página
/// física 0-based). Termo vazio não devolve nada.
pub fn buscar_termo(
    termo: &str,
    paginas: &[TextoPagina],
    rotulos: &Rotulos,
) -> Vec<ResultadoBusca> {
    let termo_limpo: String = termo
        .chars()
        .filter(|caractere| !caractere.is_whitespace())
        .collect::<String>()
        .to_lowercase();
    if termo_limpo.is_empty() {
        return Vec::new();
    }
    let mut resultados = Vec::new();
    for (indice, pagina) in paginas.iter().enumerate() {
        if let Some(retangulos) = retangulos_do_termo_na_pagina(&termo_limpo, pagina) {
            resultados.push(ResultadoBusca {
                pagina_fisica: indice,
                rotulo_impresso: rotulos.rotulo_de(indice),
                retangulos,
            });
        }
    }
    resultados
}

/// Retângulos do termo numa página, ou `None` se ele não aparece nela.
/// Trabalha sobre a concatenação minúscula sem espaços dos glifos,
/// lembrando que glifo era dono de cada byte casado.
fn retangulos_do_termo_na_pagina(
    termo_limpo: &str,
    pagina: &TextoPagina,
) -> Option<Vec<RetanguloNormalizado>> {
    let (letras, dono_por_byte) = letras_e_donos(pagina);
    let inicio = letras.find(termo_limpo)?;
    let fim = inicio + termo_limpo.len();
    let glifos_no_intervalo = &dono_por_byte[inicio..fim];
    let primeiro = *glifos_no_intervalo.first()?;
    let ultimo = *glifos_no_intervalo.last()?;
    Some(agrupar_por_linha(&pagina.glifos[primeiro..=ultimo]))
}

/// Concatena os glifos em minúsculas, sem espaços, e guarda por byte a
/// qual glifo ele pertence (byte a byte para não partir um caractere).
fn letras_e_donos(pagina: &TextoPagina) -> (String, Vec<usize>) {
    let mut letras = String::new();
    let mut donos: Vec<usize> = Vec::new();
    for (indice_glifo, glifo) in pagina.glifos.iter().enumerate() {
        for caractere in glifo.texto.chars() {
            if caractere.is_whitespace() {
                continue;
            }
            for minuscula in caractere.to_lowercase() {
                let antes = letras.len();
                letras.push(minuscula);
                donos.resize(letras.len(), indice_glifo);
                debug_assert_eq!(letras.len() - antes, minuscula.len_utf8());
            }
        }
    }
    (letras, donos)
}

/// Une os retângulos dos glifos do intervalo, um por linha tocada
/// (mesmo `y` arredondado), na ordem em que aparecem.
fn agrupar_por_linha(glifos: &[crate::motor_pdf::GlifoTexto]) -> Vec<RetanguloNormalizado> {
    let mut linhas: Vec<RetanguloNormalizado> = Vec::new();
    for glifo in glifos {
        let retangulo = glifo.retangulo;
        let mesma_linha = linhas.iter_mut().find(|linha| {
            (linha.y - retangulo.y).abs() < 0.002
                && (linha.altura - retangulo.altura).abs() < 0.01
        });
        match mesma_linha {
            Some(linha) => {
                let direita = (linha.x + linha.largura).max(retangulo.x + retangulo.largura);
                let base = (linha.y + linha.altura).max(retangulo.y + retangulo.altura);
                linha.x = linha.x.min(retangulo.x);
                linha.y = linha.y.min(retangulo.y);
                linha.largura = direita - linha.x;
                linha.altura = base - linha.y;
            }
            None => linhas.push(retangulo),
        }
    }
    linhas.into_iter().filter(|r| r.largura > 0.0 && r.altura > 0.0).collect()
}

#[cfg(test)]
mod testes {
    use super::buscar_termo;
    use crate::motor_pdf::{GlifoTexto, RetanguloNormalizado, TextoPagina};
    use crate::rotulos::{EstiloRotulo, FaixaRotulo, Rotulos};

    fn pagina_com_termo(y: f32) -> TextoPagina {
        // "quaterniao" espalhado em glifos de uma letra, sobre a linha y.
        TextoPagina {
            glifos: "quaterniao"
                .chars()
                .enumerate()
                .map(|(posicao, letra)| GlifoTexto {
                    texto: letra.to_string(),
                    retangulo: RetanguloNormalizado {
                        x: 0.10 + posicao as f32 * 0.02,
                        y,
                        largura: 0.018,
                        altura: 0.02,
                    },
                })
                .collect(),
        }
    }

    fn rotulos_do_sintetico() -> Rotulos {
        Rotulos::novo(vec![
            FaixaRotulo {
                inicio_fisico: 0,
                estilo: EstiloRotulo::RomanoMinusculo,
                inicio: 1,
                prefixo: String::new(),
            },
            FaixaRotulo {
                inicio_fisico: 10,
                estilo: EstiloRotulo::Decimal,
                inicio: 1,
                prefixo: String::new(),
            },
        ])
    }

    #[test]
    fn busca_devolve_as_tres_paginas_impressas_certas() {
        let mut paginas: Vec<TextoPagina> = (0..710).map(|_| TextoPagina::default()).collect();
        for fisica in [12usize, 359, 709] {
            paginas[fisica] = pagina_com_termo(0.30);
        }
        let resultados = buscar_termo("quaterniao", &paginas, &rotulos_do_sintetico());
        assert_eq!(resultados.len(), 3);
        assert_eq!(
            resultados
                .iter()
                .map(|r| r.pagina_fisica)
                .collect::<Vec<_>>(),
            vec![12, 359, 709],
            "páginas físicas da busca"
        );
        assert_eq!(
            resultados
                .iter()
                .map(|r| r.rotulo_impresso.as_str())
                .collect::<Vec<_>>(),
            vec!["3", "350", "700"],
            "páginas impressas da busca"
        );
        for resultado in &resultados {
            assert_eq!(resultado.retangulos.len(), 1, "um retângulo por ocorrência");
            let retangulo = resultado.retangulos[0];
            assert!(retangulo.largura > 0.15, "retângulo do termo: {retangulo:?}");
            assert!((retangulo.y - 0.30).abs() < 0.001);
        }
    }

    #[test]
    fn busca_ignora_maiusculas_e_termo_vazio_nao_acha_nada() {
        let paginas = vec![pagina_com_termo(0.30)];
        assert_eq!(buscar_termo("QUATERNIAO", &paginas, &Rotulos::default()).len(), 1);
        assert_eq!(buscar_termo("Quaterniao", &paginas, &Rotulos::default()).len(), 1);
        assert!(buscar_termo("", &paginas, &Rotulos::default()).is_empty());
        assert!(buscar_termo("   ", &paginas, &Rotulos::default()).is_empty());
        assert!(buscar_termo("hamilton", &paginas, &Rotulos::default()).is_empty());
    }
}
