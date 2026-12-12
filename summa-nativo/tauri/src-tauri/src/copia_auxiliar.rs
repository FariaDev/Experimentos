// B.11 R3: trava de atividade do runtime (backup-snapshot.cjs fiel).
// Snapshot e restauração não correm com o runtime sendo escrito agora.

use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

/// Devolve a atividade mais recente (ms epoch) ou erro em pt-BR fiel
/// (`err.backup.inUse`, segundos = idade arredondada, como no fiel).
pub fn assert_runtime_at_rest(
    runtime: &Path,
    recent_ms: u64,
    allow_active: bool,
) -> Result<u64, String> {
    if allow_active || recent_ms == 0 {
        return Ok(0);
    }
    let agora = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let atividade = crate::copia::atividade_recente(runtime, Path::new(""));
    let idade = if atividade > 0 {
        agora.saturating_sub(atividade)
    } else {
        u64::MAX
    };
    if idade < recent_ms {
        let segundos = (idade as f64 / 1000.0).round() as u64;
        return Err(format!(
            "a Summa parece estar em uso (arquivo alterado há {segundos}s) — tente de novo quando parar"
        ));
    }
    Ok(atividade)
}
