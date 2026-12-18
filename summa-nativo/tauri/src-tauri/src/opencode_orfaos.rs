//! Ledger e recolha do `opencode serve` órfão (1.5.3: `opencode-orphans.cjs`,
//! `opencode-owner-time.cjs`, `opencode-process.cjs`, `opencode-serve-owner.cjs`): só encerra
//! pid do NOSSO ledger com comando+hora batendo e dono morto; nunca por nome/pkill, nunca
//! pid/grupo <= 1. Processo, existência, sinal, relógio e timer entram por parâmetro.
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{Arc, OnceLock};
use std::time::{Duration, Instant};
use serde_json::Value;
pub(crate) const ARQUIVO_LEDGER: &str = "opencode-servers.json";
pub(crate) const ARGS_SERVE: [&str; 5] = ["serve", "--hostname", "127.0.0.1", "--port", "0"];
pub(crate) const CARENCIA_MS: u64 = 2000;
const PRAZO_INFO_MS: u64 = 2000;
const PRAZO_TASKKILL_MS: u64 = 1000;
const TOLERANCIA_MS: f64 = 3000.0;
const OFFSET_WINDOWS_MS: f64 = 11_644_473_600_000.0;
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub(crate) struct Entrada {
    pub pid: u32, pub pgid: u32, pub binary: String,
    #[serde(rename = "commandLine")] pub command_line: String,
    #[serde(rename = "startTime")] pub start_time: String,
    #[serde(rename = "ownerPid")] pub owner_pid: u32,
    #[serde(rename = "ownerStartTime")] pub owner_start_time: String,
    pub stopping: bool,
}
#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Chave { pub pid: u32, pub start_time: String }
#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct InfoProcesso { pub command_line: String, pub start_time: String }
#[derive(Debug, Clone, Copy, PartialEq, Eq)] pub(crate) enum Sinal { Term, Kill }
#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct AlvoSinal { pub pid: u32, pub pgid: u32, pub sinal: Sinal }
#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Recolhido { pub pid: u32, pub pgid: u32 }
#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Pulado { pub pid: u32, pub motivo: String }
#[derive(Debug, Clone, Default, PartialEq, Eq)] pub(crate) struct Recolha {
    pub recolhidos: Vec<Recolhido>, pub pulados: Vec<Pulado>, pub entrada: Option<Entrada>,
}
fn sinalizavel(v: i64) -> bool { v > 1 && v <= i32::MAX as i64 }
fn caminho_ledger(dir: &Path) -> PathBuf { dir.join(ARQUIVO_LEDGER) }
fn texto(v: Option<&Value>) -> String { v.and_then(Value::as_str).unwrap_or("").to_string() }
fn inteiro(v: Option<&Value>) -> Option<i64> {
    let numero = |f: f64| (f.is_finite() && f.fract() == 0.0).then(|| f.clamp(i64::MIN as f64, i64::MAX as f64) as i64);
    match v? {
        Value::Number(n) => n.as_i64().or_else(|| numero(n.as_f64()?)),
        Value::String(s) => { let t = s.trim(); if t.is_empty() { Some(0) } else { numero(t.parse().ok()?) } }
        Value::Bool(b) => Some(i64::from(*b)),
        _ => None,
    }
}
/// O registro gravado, ou None sem ledger/JSON inválido/pid <= 1 (`opencode-orphans.cjs:78-96`).
pub(crate) fn ler_entrada(dir: &Path) -> Option<Entrada> {
    let parsed: Value = serde_json::from_str(&fs::read_to_string(caminho_ledger(dir)).ok()?).ok()?;
    let obj = parsed.as_object()?;
    let pid = inteiro(obj.get("pid"))?;
    if !sinalizavel(pid) { return None; }
    let pid = pid as u32;
    let pgid = inteiro(obj.get("pgid")).filter(|n| sinalizavel(*n)).map(|n| n as u32).unwrap_or(pid);
    let owner_pid = inteiro(obj.get("ownerPid")).filter(|n| *n > 0 && *n <= i32::MAX as i64).map(|n| n as u32).unwrap_or(0);
    Some(Entrada {
        pid, pgid, binary: texto(obj.get("binary")), command_line: texto(obj.get("commandLine")),
        start_time: texto(obj.get("startTime")), owner_pid, owner_start_time: texto(obj.get("ownerStartTime")),
        stopping: obj.get("stopping") == Some(&Value::Bool(true)),
    })
}
/// Grava (tmp + rename atômico) na mesma ordem de chaves de `writeEntry` (:107-129).
pub(crate) fn gravar_entrada(dir: &Path, entrada: &Entrada) -> Result<(), String> {
    if !sinalizavel(entrada.pid as i64) {
        return Err(format!("registro de servidor do OpenCode inválido: pid {}, esperado inteiro maior que 1", entrada.pid));
    }
    let mut record = entrada.clone();
    if !sinalizavel(record.pgid as i64) { record.pgid = record.pid; }
    let json = serde_json::to_string(&record).map_err(|e| e.to_string())?;
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let file = caminho_ledger(dir);
    let mut tmp = file.as_os_str().to_os_string();
    tmp.push(format!(".{}.tmp", std::process::id()));
    let tmp = PathBuf::from(tmp);
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &file).map_err(|e| e.to_string())
}
pub(crate) fn limpar_entrada(dir: &Path) { let _ = fs::remove_file(caminho_ledger(dir)); }
pub(crate) fn limpar_se_bate(dir: &Path, chave: &Chave) -> bool {
    let Some(current) = ler_entrada(dir) else { return false };
    if current.pid != chave.pid || (!chave.start_time.is_empty() && current.start_time != chave.start_time) { return false; }
    limpar_entrada(dir);
    true
}
pub(crate) fn marcar_parando(dir: &Path, chave: &Chave) -> bool {
    let Some(mut current) = ler_entrada(dir) else { return false };
    if current.pid != chave.pid || current.start_time != chave.start_time { return false; }
    current.stopping = true;
    gravar_entrada(dir, &current).is_ok()
}
fn termina_com_ascii(texto: &str, sufixo: &str) -> bool {
    let (b, s) = (texto.as_bytes(), sufixo.as_bytes());
    b.len() >= s.len() && b[b.len() - s.len()..].eq_ignore_ascii_case(s)
}
fn nome_base(valor: &str) -> String {
    let mut nome = valor.trim_end_matches(['/', '\\']).rsplit(['/', '\\']).next().unwrap_or("");
    for ext in [".exe", ".cmd", ".bat"] {
        if termina_com_ascii(nome, ext) { nome = &nome[..nome.len() - 4]; break; }
    }
    nome.to_lowercase()
}
fn normalizar_caminho(valor: &str) -> String {
    let mut v = valor.strip_prefix(['"', '\'']).unwrap_or(valor);
    if v.ends_with('"') || v.ends_with('\'') { v = &v[..v.len() - 1]; }
    let (mut out, mut barra) = (String::new(), false);
    for c in v.chars() {
        let c = if c == '\\' { '/' } else { c };
        if c == '/' { if !barra { out.push('/'); barra = true; } } else { out.push(c); barra = false; }
    }
    if out.ends_with('/') { out.pop(); } out
}
fn mesmo_caminho(observado: &str, esperado: &str) -> bool {
    !observado.is_empty() && !esperado.is_empty() && normalizar_caminho(observado) == normalizar_caminho(esperado)
}
fn partes_com_args(command_line: &str) -> Option<Vec<&str>> {
    let partes: Vec<&str> = command_line.trim().split_whitespace().collect();
    let n = ARGS_SERVE.len();
    if partes.len() <= n || partes[partes.len() - n..] != ARGS_SERVE { return None; }
    Some(partes[..partes.len() - n].to_vec())
}
fn tem_args_mesa(command_line: &str) -> bool { partes_com_args(command_line).is_some() }
fn sufixo_cabeca(head: &[&str], target: &str) -> Option<String> {
    if target.is_empty() { return None; }
    (0..head.len()).find(|i| mesmo_caminho(&head[*i..].join(" "), target)).map(|_| target.to_string())
}
pub(crate) fn binario_do_serve(command_line: &str, fallback: &str) -> String {
    let Some(head) = partes_com_args(command_line) else { return fallback.to_string() };
    sufixo_cabeca(&head, fallback).or_else(|| head.last().map(|s| (*s).to_string())).unwrap_or_else(|| fallback.to_string())
}
fn eh_serve_mesa(command_line: &str, binary: &str) -> bool {
    let Some(head) = partes_com_args(command_line) else { return false };
    let esperado = if binary.is_empty() { "opencode".to_string() } else { nome_base(binary) };
    head.iter().any(|parte| nome_base(parte) == esperado)
}
fn alvo_shim_path(binary: &str) -> String {
    if binary.is_empty() { return String::new(); }
    let unified = binary.replace('\\', "/");
    let nome = unified.rsplit('/').next().unwrap_or("");
    if nome_base(nome) != "opencode2" { return String::new(); }
    let dir = unified.rfind('/').map(|i| &unified[..=i]).unwrap_or("");
    let target = if termina_com_ascii(nome, ".cmd") || termina_com_ascii(nome, ".bat") { "opencode.exe" } else { "opencode" };
    format!("{dir}{target}")
}
fn eh_alvo_shim_serve(command_line: &str, binary: &str) -> bool {
    let Some(head) = partes_com_args(command_line) else { return false };
    let target = alvo_shim_path(binary);
    !target.is_empty() && sufixo_cabeca(&head, &target).is_some()
}
/// Prova de identidade (`isAnnotatedServe`, :285-291): mesma hora E args/binário.
pub(crate) fn esta_anotado_serve(entrada: &Entrada, info: &InfoProcesso) -> bool {
    if entrada.start_time.is_empty() || info.start_time != entrada.start_time { return false; }
    if !entrada.command_line.is_empty() && info.command_line == entrada.command_line { return true; }
    if entrada.binary.is_empty() { return tem_args_mesa(&info.command_line); }
    eh_serve_mesa(&info.command_line, &entrada.binary) || eh_alvo_shim_serve(&info.command_line, &entrada.binary)
}
struct SaidaComando { sucesso: bool, stdout: Vec<u8> }
fn ler_tudo<R: Read + Send + 'static>(mut r: R) -> std::thread::JoinHandle<Vec<u8>> {
    std::thread::spawn(move || { let mut b = Vec::new(); let _ = r.read_to_end(&mut b); b })
}
fn executar_com_prazo(programa: &str, args: &[&str], ambiente: &[(&str, &str)], prazo: Duration) -> Option<SaidaComando> {
    let mut comando = Command::new(programa);
    comando.args(args).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    for (nome, valor) in ambiente { comando.env(nome, valor); }
    crate::processo::sem_console(&mut comando);
    let mut filho = comando.spawn().ok()?;
    let out = ler_tudo(filho.stdout.take()?);
    let err = ler_tudo(filho.stderr.take()?);
    let limite = Instant::now() + prazo;
    let status = loop {
        match filho.try_wait() {
            Ok(Some(status)) => break Some(status),
            Ok(None) if Instant::now() < limite => std::thread::sleep(Duration::from_millis(5)),
            _ => { let _ = filho.kill(); let _ = filho.wait(); break None; }
        }
    };
    let stdout = out.join().unwrap_or_default();
    let _ = err.join();
    status.map(|status| SaidaComando { sucesso: status.success(), stdout })
}
fn script_powershell(pid: u32) -> String {
    format!("$p=Get-CimInstance Win32_Process -Filter \"ProcessId={pid}\"; if($p){{[pscustomobject]@{{commandLine=$p.CommandLine;startTime=[string]$p.CreationDate.ToFileTimeUtc()}}|ConvertTo-Json -Compress}}")
}
fn interpretar_ps(bruto: &str) -> Option<InfoProcesso> {
    let mut linha = bruto;
    if let Some(sem) = linha.strip_suffix('\n') { linha = sem.strip_suffix('\r').unwrap_or(sem); }
    let bytes = linha.as_bytes();
    if bytes.len() < 25 { return None; }
    let b = &bytes[..24];
    let (maius, minus, dig) = (|c: u8| c.is_ascii_uppercase(), |c: u8| c.is_ascii_lowercase(), |c: u8| c.is_ascii_digit());
    let digits4 = |s: &[u8]| s.iter().all(|c| dig(*c));
    let ok = maius(b[0]) && minus(b[1]) && minus(b[2]) && b[3] == b' ' && maius(b[4]) && minus(b[5]) && minus(b[6]) && b[7] == b' '
        && (b[8] == b' ' || dig(b[8])) && dig(b[9]) && b[10] == b' ' && dig(b[11]) && dig(b[12]) && b[13] == b':'
        && dig(b[14]) && dig(b[15]) && b[16] == b':' && dig(b[17]) && dig(b[18]) && b[19] == b' ' && digits4(&b[20..24]);
    if !ok || !bytes[24].is_ascii_whitespace() { return None; }
    let command_line = linha[24..].trim();
    (!command_line.is_empty()).then(|| InfoProcesso { command_line: command_line.to_string(), start_time: linha[..24].to_string() })
}
fn interpretar_powershell(bruto: &str) -> Option<InfoProcesso> {
    let texto = bruto.trim();
    if texto.is_empty() { return None; }
    let parsed: Value = serde_json::from_str(texto).ok()?;
    let command_line = parsed.get("commandLine")?.as_str()?;
    let start_time = match parsed.get("startTime")? {
        Value::String(s) if !s.is_empty() => s.clone(),
        Value::Number(n) if n.as_f64().unwrap_or(0.0) != 0.0 => n.to_string(),
        _ => return None,
    };
    Some(InfoProcesso { command_line: command_line.trim().to_string(), start_time })
}
type Executor<'a> = dyn Fn(&str, &[&str], &[(&str, &str)], Duration) -> Option<SaidaComando> + 'a;
fn ler_info_com(pid: u32, windows: bool, executar: &Executor<'_>) -> Option<InfoProcesso> {
    if pid == 0 { return None; }
    let prazo = Duration::from_millis(PRAZO_INFO_MS);
    if windows {
        let script = script_powershell(pid);
        let saida = executar("powershell", &["-NoProfile", "-Command", &script], &[], prazo)?;
        return saida.sucesso.then(|| interpretar_powershell(&String::from_utf8_lossy(&saida.stdout)))?;
    }
    let alvo = pid.to_string();
    let saida = executar("ps", &["-p", &alvo, "-o", "lstart=", "-o", "command="], &[("LC_ALL", "C")], prazo)?;
    saida.sucesso.then(|| interpretar_ps(&String::from_utf8_lossy(&saida.stdout)))?
}
pub(crate) fn ler_info_processo(pid: u32) -> Option<InfoProcesso> { ler_info_com(pid, cfg!(windows), &executar_com_prazo) }
#[derive(Debug, Clone, Copy, PartialEq, Eq)] pub(crate) enum Plataforma { Posix, Windows }
#[derive(Debug, Clone, Default)] pub(crate) struct Relogio {
    pub agora_ms: Option<f64>, pub uptime_ms: Option<f64>, pub boot_start_ms: Option<f64>, pub plataforma: Option<Plataforma>,
}
static ANCORA_BOOT_MS: OnceLock<i64> = OnceLock::new();
fn agora_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}
/// Mede a âncora de parede no boot (`BOOT_START_MS`, `opencode-owner-time.cjs:54`); chamar em `run()`.
pub(crate) fn marcar_inicio() { let _ = ANCORA_BOOT_MS.set(agora_ms()); }
fn ancora_boot() -> i64 { *ANCORA_BOOT_MS.get_or_init(agora_ms) }
#[cfg(unix)]
#[repr(C)]
struct Tm {
    sec: i32, min: i32, hour: i32, mday: i32, mon: i32, year: i32, wday: i32, yday: i32, isdst: i32,
    gmtoff: std::ffi::c_long, zone: *const std::ffi::c_char,
}
#[cfg(unix)]
extern "C" {
    fn kill(pid: i32, sig: i32) -> i32;
    fn localtime_r(t: *const i64, tm: *mut Tm) -> *mut Tm;
    fn mktime(tm: *mut Tm) -> i64;
}
#[cfg(unix)]
fn partes_locais(ms: i64) -> (i64, i32, i32, i32, i32, i32, i32) {
    let mut tm: Tm = unsafe { std::mem::zeroed() };
    let t = ms.div_euclid(1000);
    if unsafe { !localtime_r(&t, &mut tm).is_null() } {
        (tm.year as i64 + 1900, tm.mon + 1, tm.mday, tm.hour, tm.min, tm.sec, tm.wday)
    } else { (1970, 1, 1, 0, 0, 0, 4) }
}
#[cfg(not(unix))]
fn partes_locais(ms: i64) -> (i64, i32, i32, i32, i32, i32, i32) {
    let (dias, resto) = (ms.div_euclid(86_400_000), ms.rem_euclid(86_400_000) / 1000);
    let z = dias + 719_468;
    let era = (if z >= 0 { z } else { z - 146_096 }) / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let (dia, mes) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
    (yoe + era * 400 + i64::from(mes <= 2), mes as i32, dia as i32, (resto / 3600) as i32, ((resto % 3600) / 60) as i32, (resto % 60) as i32, (dias + 4).rem_euclid(7) as i32)
}
fn formatar_lstart(ms: i64) -> String {
    let (ano, mes, dia, hora, min, seg, wday) = partes_locais(ms);
    let dias = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; let meses = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    format!("{} {} {:2} {:02}:{:02}:{:02} {}", dias[wday.rem_euclid(7) as usize], meses[(mes - 1).rem_euclid(12) as usize], dia, hora, min, seg, ano)
}
/// `processStartTime` (`opencode-owner-time.cjs:74-85`) sem consultar `ps`/CIM.
pub(crate) fn process_start_time(relogio: &Relogio) -> String {
    let plataforma = relogio.plataforma.unwrap_or(if cfg!(windows) { Plataforma::Windows } else { Plataforma::Posix });
    let start_ms = match relogio.boot_start_ms {
        Some(b) => b,
        None if relogio.agora_ms.is_none() && relogio.uptime_ms.is_none() => ancora_boot() as f64,
        None => relogio.agora_ms.unwrap_or_else(|| agora_ms() as f64) - relogio.uptime_ms.unwrap_or(0.0),
    };
    if plataforma == Plataforma::Windows { return format!("{:.0}", ((start_ms + OFFSET_WINDOWS_MS) * 10_000.0).round()); }
    formatar_lstart(((start_ms / 1000.0).round() * 1000.0) as i64)
}
pub(crate) fn relogio_do_boot() -> Relogio {
    let plataforma = if cfg!(windows) { Plataforma::Windows } else { Plataforma::Posix };
    Relogio { boot_start_ms: Some(ancora_boot() as f64), plataforma: Some(plataforma), ..Relogio::default() }
}
fn nome_mes(token: &str) -> Option<i64> {
    let m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    m.iter().position(|x| *x == token.to_ascii_lowercase()).map(|i| i as i64 + 1)
}
fn start_time_ms(valor: &str) -> Option<f64> {
    let texto = valor.trim();
    if texto.is_empty() { return None; }
    if texto.len() >= 15 && texto.bytes().all(|b| b.is_ascii_digit()) {
        let ft: f64 = texto.parse().ok()?;
        return ft.is_finite().then(|| ft / 10_000.0 - OFFSET_WINDOWS_MS);
    }
    let tokens: Vec<&str> = texto.split_whitespace().collect();
    let (mes_tok, dia_tok, hora_tok, ano_tok) = match tokens.len() {
        5 if tokens[0].len() == 3 && tokens[0].bytes().all(|b| b.is_ascii_alphabetic()) => (tokens[1], tokens[2], tokens[3], tokens[4]),
        4 => (tokens[0], tokens[1], tokens[2], tokens[3]), _ => return None,
    };
    let mes = nome_mes(mes_tok)?;
    let (dia, ano): (i32, i64) = (dia_tok.parse().ok()?, ano_tok.parse().ok()?);
    let partes: Vec<&str> = hora_tok.split(':').collect();
    if partes.len() != 3 || !(1..=31).contains(&dia) || !(1000..=9999).contains(&ano) { return None; }
    let (hora, min, seg): (i32, i32, i32) = (partes[0].parse().ok()?, partes[1].parse().ok()?, partes[2].parse().ok()?);
    if !(0..=23).contains(&hora) || !(0..=59).contains(&min) || !(0..=59).contains(&seg) { return None; }
    #[cfg(unix)]
    {
        let mut tm: Tm = unsafe { std::mem::zeroed() };
        tm.sec = seg; tm.min = min; tm.hour = hora; tm.mday = dia; tm.mon = (mes - 1) as i32; tm.year = (ano - 1900) as i32; tm.isdst = -1;
        let s = unsafe { mktime(&mut tm) };
        return (s != -1).then(|| s as f64 * 1000.0);
    }
    #[cfg(not(unix))]
    {
        let y = if mes <= 2 { ano - 1 } else { ano };
        let era = (if y >= 0 { y } else { y - 399 }) / 400;
        let yoe = y - era * 400;
        let doy = (153 * ((mes + 9) % 12) + 2) / 5 + i64::from(dia) - 1;
        let dias = era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468;
        Some((dias * 86_400_000 + i64::from(hora) * 3_600_000 + i64::from(min) * 60_000 + i64::from(seg) * 1000) as f64)
    }
}
/// `startTimesMatch` (`opencode-owner-time.cjs:106-111`), tolerância de 3000 ms.
pub(crate) fn start_times_match(left: &str, right: &str) -> bool {
    if left == right { return true; }
    match (start_time_ms(left), start_time_ms(right)) {
        (Some(l), Some(r)) => (l - r).abs() <= TOLERANCIA_MS,
        _ => false,
    }
}
pub(crate) fn entrada_do_filho(filho_pid: u32, binario_configurado: &str, ler: &dyn Fn(u32) -> Option<InfoProcesso>, relogio: &Relogio) -> Entrada {
    let duas = |pid| (0..2).find_map(|_| ler(pid));
    let filho = duas(filho_pid);
    let dono = duas(std::process::id());
    let command_line = filho.as_ref().map(|i| i.command_line.clone()).unwrap_or_default();
    let start_time = filho.as_ref().map(|i| i.start_time.clone()).unwrap_or_default();
    let owner_start_time = dono.map(|i| i.start_time).filter(|s| !s.is_empty()).unwrap_or_else(|| process_start_time(relogio));
    Entrada {
        pid: filho_pid, pgid: filho_pid, binary: binario_do_serve(&command_line, binario_configurado), command_line, start_time,
        owner_pid: std::process::id(), owner_start_time, stopping: false,
    }
}
pub(crate) fn processo_existe(pid: u32) -> bool { sinalizavel(pid as i64) && existe_no_so(pid) }
#[cfg(unix)] fn existe_no_so(pid: u32) -> bool {
    let Ok(p) = i32::try_from(pid) else { return false };
    if unsafe { kill(p, 0) } == 0 { return true; }
    std::io::Error::last_os_error().raw_os_error() == Some(1)
}
#[cfg(windows)] #[link(name = "kernel32")] extern "system" {
    fn OpenProcess(acesso: u32, herdar: i32, pid: u32) -> *mut std::ffi::c_void;
    fn CloseHandle(h: *mut std::ffi::c_void) -> i32; fn GetLastError() -> u32;
    fn GetExitCodeProcess(h: *mut std::ffi::c_void, codigo: *mut u32) -> i32;
    fn WaitForSingleObject(h: *mut std::ffi::c_void, ms: u32) -> u32;
}
#[cfg(windows)] fn existe_no_so(pid: u32) -> bool {
    let h = unsafe { OpenProcess(0x0010_1000, 0, pid) };
    if h.is_null() { return unsafe { GetLastError() == 5 }; }
    let mut codigo = 0u32; let vivo = unsafe { GetExitCodeProcess(h, &mut codigo) != 0 } && codigo == 259 && unsafe { WaitForSingleObject(h, 0) } == 258;
    unsafe { CloseHandle(h) };
    vivo
}
pub(crate) fn matar_grupo(alvo: &AlvoSinal) -> Result<(), String> {
    matar_grupo_com(alvo, cfg!(windows), |prog, args, prazo| {
        let mut comando = Command::new(prog);
        comando.args(args).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
        crate::processo::sem_console(&mut comando);
        if let Ok(mut filho) = comando.spawn() {
            let limite = Instant::now() + prazo;
            loop {
                if matches!(filho.try_wait(), Ok(Some(_))) { break; }
                if Instant::now() >= limite { let _ = filho.kill(); let _ = filho.wait(); break; }
                std::thread::sleep(Duration::from_millis(10));
            }
        }
    })
}
fn matar_grupo_com<F>(alvo: &AlvoSinal, windows: bool, taskkill: F) -> Result<(), String>
where F: FnOnce(&str, &[&str], Duration) {
    let pid = alvo.pid;
    if !sinalizavel(pid as i64) { return Ok(()); }
    let pgid = if sinalizavel(alvo.pgid as i64) { alvo.pgid } else { pid };
    if windows {
        let _ = (pgid, alvo.sinal);
        let pid_txt = pid.to_string();
        taskkill("taskkill", &["/PID", &pid_txt, "/T", "/F"], Duration::from_millis(PRAZO_TASKKILL_MS));
        return Ok(());
    }
    #[cfg(unix)]
    {
        let Ok(g) = i32::try_from(pgid) else { return Ok(()) };
        let sig = match alvo.sinal { Sinal::Term => 15, Sinal::Kill => 9 };
        if unsafe { kill(-g, sig) } == 0 { return Ok(()); }
        let erro = std::io::Error::last_os_error();
        if erro.raw_os_error() == Some(3) { Ok(()) } else { Err(erro.to_string()) }
    }
    #[cfg(not(unix))]
    { let _ = (pgid, alvo.sinal); Ok(()) }
}
/// `signalServeChild` sem prova (`opencode-serve-stop.cjs:19-27`): POSIX no pid; Windows taskkill.
pub(crate) fn sinalizar_direto(pid: u32, sinal: Sinal) {
    if !sinalizavel(pid as i64) { return; }
    #[cfg(windows)] { let _ = matar_grupo(&AlvoSinal { pid, pgid: pid, sinal }); }
    #[cfg(unix)]
    {
        let Ok(p) = i32::try_from(pid) else { return };
        let sig = match sinal { Sinal::Term => 15, Sinal::Kill => 9 };
        unsafe { kill(p, sig) };
    }
}
pub(crate) trait Mundo: Send + Sync {
    fn ler(&self, pid: u32) -> Option<InfoProcesso>;
    fn existe(&self, pid: u32) -> bool;
    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String>;
    fn agendar(&self, atraso: Duration, tarefa: Box<dyn FnOnce() + Send>);
}
struct MundoReal;
impl Mundo for MundoReal {
    fn ler(&self, pid: u32) -> Option<InfoProcesso> { ler_info_processo(pid) }
    fn existe(&self, pid: u32) -> bool { processo_existe(pid) }
    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String> { matar_grupo(alvo) }
    fn agendar(&self, atraso: Duration, tarefa: Box<dyn FnOnce() + Send>) {
        let _ = std::thread::Builder::new().name("opencode-orfao".to_string()).spawn(move || {
            if !atraso.is_zero() { std::thread::sleep(atraso); }
            tarefa();
        });
    }
}
fn dono_vivo(entrada: &Entrada, mundo: &dyn Mundo) -> bool {
    if entrada.owner_pid == 0 { return false; }
    if entrada.owner_start_time.is_empty() { return mundo.existe(entrada.owner_pid); }
    mundo.ler(entrada.owner_pid).map_or_else(|| mundo.existe(entrada.owner_pid), |i| start_times_match(&i.start_time, &entrada.owner_start_time))
}
fn descartar(dir: &Path, entrada: &Entrada, motivo: &str) -> Recolha {
    limpar_se_bate(dir, &Chave { pid: entrada.pid, start_time: entrada.start_time.clone() });
    Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo: motivo.to_string() }], entrada: Some(entrada.clone()), ..Recolha::default() }
}
fn agendar_escalada(dir: PathBuf, entrada: Entrada, mundo: Arc<dyn Mundo>, carencia_ms: u64) {
    let chave = Chave { pid: entrada.pid, start_time: entrada.start_time.clone() };
    let tarefa_mundo = Arc::clone(&mundo);
    mundo.agendar(Duration::from_millis(carencia_ms), Box::new(move || match tarefa_mundo.ler(entrada.pid) {
        None => { if !tarefa_mundo.existe(entrada.pid) { limpar_se_bate(&dir, &chave); } }
        Some(info) if esta_anotado_serve(&entrada, &info) => {
            let _ = tarefa_mundo.matar(&AlvoSinal { pid: entrada.pid, pgid: entrada.pid, sinal: Sinal::Kill });
            limpar_se_bate(&dir, &chave);
        }
        Some(_) => { limpar_se_bate(&dir, &chave); }
    }));
}
/// `sweepOrphans` (`opencode-orphans.cjs:456-492`): SIGTERM já; SIGKILL no timer após a carência.
pub(crate) fn recolher_orfas(dir: &Path, mundo: Arc<dyn Mundo>, carencia_ms: u64) -> Recolha {
    let Some(entrada) = ler_entrada(dir) else { return Recolha::default() };
    if dono_vivo(&entrada, &*mundo) {
        let motivo = "a Mesa dona do servidor ainda está viva".to_string();
        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
    }
    let Some(info) = mundo.ler(entrada.pid) else {
        if !mundo.existe(entrada.pid) { return descartar(dir, &entrada, "processo não existe mais"); }
        let motivo = "sem prova de identidade (não foi possível ler o processo); o registro fica para a próxima abertura".to_string();
        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
    };
    if entrada.start_time.is_empty() {
        let motivo = "registro sem hora de início; sem prova, o registro fica para a próxima abertura".to_string();
        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
    }
    if !esta_anotado_serve(&entrada, &info) { return descartar(dir, &entrada, "a linha de comando ou a hora de início não é o serve da Mesa"); }
    let alvo = AlvoSinal { pid: entrada.pid, pgid: entrada.pid, sinal: Sinal::Term };
    if mundo.matar(&alvo).is_err() { return descartar(dir, &entrada, "o SIGTERM não pôde ser enviado"); }
    agendar_escalada(dir.to_path_buf(), entrada.clone(), Arc::clone(&mundo), carencia_ms);
    Recolha { recolhidos: vec![Recolhido { pid: entrada.pid, pgid: entrada.pid }], entrada: Some(entrada), ..Recolha::default() }
}
pub(crate) fn logar_recolha(recolher: impl FnOnce() -> Result<Recolha, String>, log: &mut dyn FnMut(&str)) -> Recolha {
    match recolher() {
        Ok(resultado) => {
            for item in &resultado.recolhidos { log(&format!("servidor órfão da Mesa recolhido (pid {})", item.pid)); }
            for item in &resultado.pulados { log(&format!("registro velho não recolhido (pid {}: {})", item.pid, item.motivo)); }
            resultado
        }
        Err(erro) => { log(&format!("recolha de órfãos falhou: {erro}")); Recolha::default() }
    }
}
pub(crate) fn recolher_e_logar(dir: &Path, mundo: Arc<dyn Mundo>, carencia_ms: u64, log: &mut dyn FnMut(&str)) -> Recolha {
    logar_recolha(|| Ok(recolher_orfas(dir, mundo, carencia_ms)), log)
}
/// `sweepAtBoot` (`opencode-serve-owner.cjs:402-412`), chamado em `main.cjs:160`.
pub(crate) fn recolher_na_partida(dir_casca: &str) -> Recolha {
    let dir = Path::new(dir_casca);
    let runtime = crate::opencode_processo::raiz_runtime(dir, &crate::opencode_processo::arquivo_config(dir));
    let mundo: Arc<dyn Mundo> = Arc::new(MundoReal);
    let mut log = |linha: &str| crate::desklog::anexar_entrada(dir_casca, "opencode", "info", linha);
    recolher_e_logar(&runtime, mundo, CARENCIA_MS, &mut log)
}
#[cfg(test)]
#[path = "opencode_orfaos_testes.rs"]
mod testes_orfaos;
