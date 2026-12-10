//! Rótulos impressos de página (`/PageLabels`): a tradução entre o índice
//! físico (0-based, como o motor numera as páginas) e o rótulo que o livro
//! imprime na página (i–x no prefácio, 1, 2, 3… no miolo).
//!
//! Módulo puro, sem GPUI nem hayro: as faixas chegam prontas do motor e toda
//! a regra (romano, estilos, busca pelo rótulo impresso) é testável aqui.

/// Estilo de numeração de uma faixa, como no `/S` do `/PageLabels`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EstiloRotulo {
    RomanoMinusculo,
    RomanoMaiusculo,
    Decimal,
    LetrasMinusculas,
    LetrasMaiusculas,
}

/// Uma faixa contígua do `/PageLabels`: vale do índice físico
/// `inicio_fisico` (0-based) até a véspera da faixa seguinte.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FaixaRotulo {
    /// Índice físico (0-based) da primeira página da faixa.
    pub inicio_fisico: usize,
    /// Estilo dos rótulos da faixa.
    pub estilo: EstiloRotulo,
    /// `/St`: valor do primeiro rótulo da faixa (padrão 1).
    pub inicio: u32,
    /// `/P`: prefixo colado antes do número (ex.: "A-").
    pub prefixo: String,
}

impl FaixaRotulo {
    /// Valor numérico do rótulo da página física `indice` (0-based).
    fn valor_em(&self, indice: usize) -> u32 {
        self.inicio + (indice - self.inicio_fisico) as u32
    }
}

/// As faixas de `/PageLabels` de um documento, em ordem de índice físico.
#[derive(Debug, Clone, Default)]
pub struct Rotulos {
    faixas: Vec<FaixaRotulo>,
}

impl Rotulos {
    /// Monta os rótulos a partir das faixas cruas do documento.
    /// Faixas fora de ordem são ordenadas; sem faixas, vale a decimal 1-based.
    pub fn novo(mut faixas: Vec<FaixaRotulo>) -> Self {
        faixas.sort_by_key(|faixa| faixa.inicio_fisico);
        Self { faixas }
    }

    /// Rótulo impresso da página física `indice` (0-based).
    /// Sem `/PageLabels`, numeração decimal começando em 1.
    pub fn rotulo_de(&self, indice: usize) -> String {
        let Some(faixa) = self.faixa_de(indice) else {
            return (indice as u32 + 1).to_string();
        };
        let valor = faixa.valor_em(indice);
        let corpo = match faixa.estilo {
            EstiloRotulo::Decimal => valor.to_string(),
            EstiloRotulo::RomanoMinusculo => romano(valor, false),
            EstiloRotulo::RomanoMaiusculo => romano(valor, true),
            EstiloRotulo::LetrasMinusculas => letras(valor),
            EstiloRotulo::LetrasMaiusculas => letras(valor).to_uppercase(),
        };
        format!("{}{corpo}", faixa.prefixo)
    }

    /// Índice físico (0-based) da página com rótulo impresso `impressa`,
    /// ou `None` se nenhuma página tiver esse rótulo.
    ///
    /// Aceita o rótulo exato ("700", "iii"); para faixas decimais sem
    /// prefixo, o número é resolvido pela faixa que o contém.
    pub fn indice_de_impressa(&self, impressa: &str, total_paginas: usize) -> Option<usize> {
        let impressa = impressa.trim();
        if impressa.is_empty() {
            return None;
        }
        if self.faixas.is_empty() {
            return impressa
                .parse::<usize>()
                .ok()
                .and_then(|um_based| um_based.checked_sub(1))
                .filter(|indice| *indice < total_paginas);
        }
        self.faixas.iter().find_map(|faixa| {
            self.indice_na_faixa(faixa, impressa, total_paginas)
        })
    }

    fn indice_na_faixa(
        &self,
        faixa: &FaixaRotulo,
        impressa: &str,
        total_paginas: usize,
    ) -> Option<usize> {
        let fim_faixa = self
            .faixas
            .iter()
            .map(|outra| outra.inicio_fisico)
            .filter(|inicio| *inicio > faixa.inicio_fisico)
            .min()
            .unwrap_or(total_paginas);
        let corpo = impressa.strip_prefix(faixa.prefixo.as_str())?;
        let valor = match faixa.estilo {
            EstiloRotulo::Decimal => corpo.parse::<u32>().ok()?,
            EstiloRotulo::RomanoMinusculo | EstiloRotulo::RomanoMaiusculo => {
                romano_para_numero(corpo)?
            }
            EstiloRotulo::LetrasMinusculas | EstiloRotulo::LetrasMaiusculas => {
                letras_para_numero(corpo)?
            }
        };
        if valor < faixa.inicio {
            return None;
        }
        let indice = faixa.inicio_fisico + (valor - faixa.inicio) as usize;
        (indice < fim_faixa).then_some(indice)
    }

    fn faixa_de(&self, indice: usize) -> Option<&FaixaRotulo> {
        self.faixas
            .iter()
            .rev()
            .find(|faixa| indice >= faixa.inicio_fisico)
    }

    /// Página impressa "atual" para a barra: rótulo da página física dada.
    pub fn descricao_pagina(&self, indice: usize, total_paginas: usize) -> String {
        format!(
            "página {} (física {} de {total_paginas})",
            self.rotulo_de(indice),
            indice + 1
        )
    }
}

/// Algarismos romanos (1..=3999 no uso real; fora da faixa, decimal).
pub fn romano(valor: u32, maiusculo: bool) -> String {
    if valor == 0 || valor > 3999 {
        return valor.to_string();
    }
    const TABELA: [(u32, &str); 13] = [
        (1000, "m"),
        (900, "cm"),
        (500, "d"),
        (400, "cd"),
        (100, "c"),
        (90, "xc"),
        (50, "l"),
        (40, "xl"),
        (10, "x"),
        (9, "ix"),
        (5, "v"),
        (4, "iv"),
        (1, "i"),
    ];
    let mut resto = valor;
    let mut saida = String::new();
    for (montante, simbolo) in TABELA {
        while resto >= montante {
            saida.push_str(simbolo);
            resto -= montante;
        }
    }
    if maiusculo {
        saida.to_uppercase()
    } else {
        saida
    }
}

fn romano_para_numero(texto: &str) -> Option<u32> {
    let texto = texto.to_ascii_lowercase();
    if texto.is_empty() || texto.chars().any(|c| !"ivxlcdm".contains(c)) {
        return None;
    }
    let mut total: i64 = 0;
    let mut anterior = 0i64;
    for simbolo in texto.chars().rev() {
        let valor = match simbolo {
            'i' => 1,
            'v' => 5,
            'x' => 10,
            'l' => 50,
            'c' => 100,
            'd' => 500,
            'm' => 1000,
            _ => return None,
        };
        if valor < anterior {
            total -= valor;
        } else {
            total += valor;
            anterior = valor;
        }
    }
    u32::try_from(total).ok().filter(|valor| *valor > 0)
}

/// Letras de estilo `/A`/`/a`: 1=a, 26=z, 27=aa (repetição, sem pular).
fn letras(valor: u32) -> String {
    if valor == 0 {
        return "0".to_string();
    }
    let mut restantes = usize::try_from(valor).unwrap_or(1);
    let mut saida = String::new();
    while restantes > 0 {
        let volta = ((restantes - 1) % 26) as u8;
        saida.push((b'a' + volta) as char);
        restantes = (restantes - 1) / 26;
    }
    saida.chars().rev().collect()
}

fn letras_para_numero(texto: &str) -> Option<u32> {
    let texto = texto.to_ascii_lowercase();
    if texto.is_empty() || !texto.chars().all(|c| c.is_ascii_alphabetic()) {
        return None;
    }
    let mut valor: u32 = 0;
    for simbolo in texto.chars() {
        let volta = (simbolo as u8).wrapping_sub(b'a') as u32;
        valor = valor * 26 + volta + 1;
    }
    Some(valor)
}

#[cfg(test)]
mod testes {
    use super::{EstiloRotulo, FaixaRotulo, Rotulos, romano};

    /// O `/PageLabels` do PDF sintético: i–x nas 10 primeiras, depois 1, 2, 3…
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
    fn romano_cobre_o_prefacio_e_os_limites() {
        assert_eq!(romano(1, false), "i");
        assert_eq!(romano(4, false), "iv");
        assert_eq!(romano(9, false), "ix");
        assert_eq!(romano(10, false), "x");
        assert_eq!(romano(3, false), "iii");
        assert_eq!(romano(14, true), "XIV");
        assert_eq!(romano(0, false), "0");
    }

    #[test]
    fn rotulo_impresso_segue_i_a_x_e_depois_decimal() {
        let rotulos = rotulos_do_sintetico();
        assert_eq!(rotulos.rotulo_de(0), "i");
        assert_eq!(rotulos.rotulo_de(2), "iii");
        assert_eq!(rotulos.rotulo_de(9), "x");
        assert_eq!(rotulos.rotulo_de(10), "1");
        assert_eq!(rotulos.rotulo_de(12), "3");
    }

    #[test]
    fn impressa_700_cai_na_fisica_710() {
        let rotulos = rotulos_do_sintetico();
        // Física 710 (1-based) = índice 709 (0-based); rótulo impresso 700.
        assert_eq!(rotulos.rotulo_de(709), "700");
        assert_eq!(rotulos.indice_de_impressa("700", 1000), Some(709));
        assert_eq!(rotulos.indice_de_impressa("3", 1000), Some(12));
        assert_eq!(rotulos.indice_de_impressa("350", 1000), Some(359));
        assert_eq!(rotulos.indice_de_impressa("iii", 1000), Some(2));
        assert_eq!(rotulos.indice_de_impressa("x", 1000), Some(9));
    }

    #[test]
    fn impressa_inexistente_vazia_ou_fora_do_faixa_e_none() {
        let rotulos = rotulos_do_sintetico();
        assert_eq!(rotulos.indice_de_impressa("", 1000), None);
        assert_eq!(rotulos.indice_de_impressa("   ", 1000), None);
        assert_eq!(rotulos.indice_de_impressa("abc", 1000), None);
        assert_eq!(rotulos.indice_de_impressa("990", 1000), Some(999));
        assert_eq!(rotulos.indice_de_impressa("991", 1000), None);
        assert_eq!(rotulos.indice_de_impressa("xi", 1000), None);
    }

    #[test]
    fn sem_page_labels_numera_a_partir_de_um() {
        let rotulos = Rotulos::default();
        assert_eq!(rotulos.rotulo_de(0), "1");
        assert_eq!(rotulos.rotulo_de(709), "710");
        assert_eq!(rotulos.indice_de_impressa("710", 1000), Some(709));
        assert_eq!(rotulos.indice_de_impressa("1001", 1000), None);
    }

    #[test]
    fn prefixo_e_inicio_proprio_sao_respeitados() {
        let rotulos = Rotulos::novo(vec![FaixaRotulo {
            inicio_fisico: 0,
            estilo: EstiloRotulo::Decimal,
            inicio: 5,
            prefixo: "A-".to_string(),
        }]);
        assert_eq!(rotulos.rotulo_de(0), "A-5");
        assert_eq!(rotulos.rotulo_de(1), "A-6");
        assert_eq!(rotulos.indice_de_impressa("A-6", 100), Some(1));
        assert_eq!(rotulos.indice_de_impressa("A-4", 100), None);
    }
}
