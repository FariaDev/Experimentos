//! Painel de chat da fatia: texto fixo em markdown com as mesmas cinco
//! fórmulas do protótipo Tauri (`src/chat-fatia.js`), chegando em
//! streaming de ~20 caracteres a cada 30 ms.
//!
//! A pintura é o `Markdown` do `rune-kit` com a feature `math`: o LaTeX
//! inline (`$…$`) e em bloco (`$$…$$`) é desenhado pelo RaTeX rodando
//! como guest `ratex-math.wasm` em `wasmi`, numa thread trabalhadora
//! fora da UI (o mesmo caminho do exemplo `markdown_math` do kit).
//! Enquanto a fórmula não fecha nem renderiza, o kit mostra a fonte —
//! na Summa ela fica quieta; a diferença fica registrada no README.

use rune::El;
use rune_kit::{Kit, Markdown};

/// Texto fixo do stream, verbatim do protótipo Tauri: parágrafos,
/// negrito, código inline, lista e as cinco fórmulas (inline: identidade
/// de Euler, fração, matriz e soma; em bloco: integral e soma).
pub const TEXTO_CHAT: &str = "Considere a função $f(x) = e^{x}$ definida em todo o intervalo real. A identidade $e^{i\\pi} + 1 = 0$ liga as constantes, e a fração $\\frac{a}{b}$ aparece em toda conta de razão:\n\n$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$\n\nTrês fatos para fixar:\n\n- A integral de $x^2$ de $0$ a $1$ vale **um terço**.\n- A matriz $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ resume a transformação linear.\n- A soma $\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$ dispensa indução caso a caso.\n\nQuem quiser conferir no código, a forma é `soma(k => k, 1, n)`: o mesmo resultado, sem arrastar a página inteira. Para fechar:\n\n$$\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$$\n\nRepare que **cada bloco fecha sozinho**: durante o streaming, a fórmula que ainda não fechou fica quieta até o fim dela chegar, como na Summa.";

/// Caracteres por passo do streaming (o mesmo ritmo do Tauri).
pub const PASSO_CHARS: usize = 20;
/// Intervalo entre passos, em segundos (o mesmo 30 ms do Tauri).
pub const PASSO_SEGUNDOS: f64 = 0.030;

/// Posição (em bytes, na fronteira de caractere) após `passos` pedaços.
fn recortar(quantos_bytes: usize) -> usize {
    let mut pos = quantos_bytes.min(TEXTO_CHAT.len());
    while pos > 0 && !TEXTO_CHAT.is_char_boundary(pos) {
        pos -= 1;
    }
    pos
}

/// Quantos caracteres chegaram no instante `t` (segundos desde o início):
/// 20 a cada 30 ms, com teto no texto inteiro. O relógio do `poll` é
/// virtual no headless e real na janela — a fórmula serve aos dois.
pub fn posicao_em(t: f64) -> usize {
    // O primeiro pedaço chega já no t=0 (como o primeiro setTimeout do
    // Tauri, que avança na hora); cada 30 ms seguintes somam outro.
    let passos = if t > 0.0 { (t / PASSO_SEGUNDOS) as usize } else { 0 };
    recortar(passos.saturating_add(1).saturating_mul(PASSO_CHARS))
}

/// Posição no meio do bloco `$$\int…`: alguns bytes depois da abertura,
/// com o `$$` ainda aberto (a captura do meio do streaming).
pub fn posicao_meio_do_stream() -> usize {
    match TEXTO_CHAT.find("$$\\int") {
        Some(inicio) => recortar(inicio + 10),
        None => recortar(TEXTO_CHAT.len() / 2),
    }
}

/// O trecho do texto já chegado na posição `pos`.
pub fn trecho_ate(pos: usize) -> &'static str {
    let fim = recortar(pos);
    &TEXTO_CHAT[..fim]
}

/// A bolha do chat: o markdown do trecho, com o tema do kit.
pub fn vista(kit: &Kit, pos: usize) -> El {
    Markdown::new(trecho_ate(pos)).build(kit)
}

#[cfg(test)]
mod test_chat {
    use super::*;

    #[test]
    fn streaming_avanca_20_a_cada_30ms_e_tem_teto() {
        assert_eq!(posicao_em(0.0), PASSO_CHARS);
        assert_eq!(posicao_em(0.030), 2 * PASSO_CHARS);
        assert_eq!(posicao_em(60.0), TEXTO_CHAT.len());
        assert!(trecho_ate(posicao_em(0.030)).is_char_boundary(trecho_ate(posicao_em(0.030)).len()));
    }

    #[test]
    fn meio_do_stream_fica_com_bloco_aberto() {
        let meio = trecho_ate(posicao_meio_do_stream());
        // O $$ da integral abriu e ainda não fechou neste ponto.
        assert!(meio.ends_with("\\int_0^1"));
        assert_eq!(meio.matches("$$").count() % 2, 1);
    }

    #[test]
    fn texto_tem_as_cinco_formulas_da_fatia() {
        assert!(TEXTO_CHAT.contains("$e^{i\\pi} + 1 = 0$"), "falta a identidade de Euler");
        assert!(TEXTO_CHAT.contains("$\\frac{a}{b}$"), "falta a fração inline");
        assert!(TEXTO_CHAT.contains("$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$"), "falta a integral em bloco");
        assert!(TEXTO_CHAT.contains("\\begin{pmatrix}"), "falta o pmatrix");
        assert!(TEXTO_CHAT.contains("$\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$"), "falta a soma inline");
    }
}
