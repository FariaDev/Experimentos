use super::*;
use std::collections::{HashMap, VecDeque};
use std::io::{BufRead, BufReader, Write};
use std::sync::Mutex;

const SERVE: &str = "/Users/alguem/.opencode/bin/opencode serve --hostname 127.0.0.1 --port 0";
const USER_SERVE: &str = "/Users/alguem/.opencode/bin/opencode serve --hostname 127.0.0.1 --port 4096";
const BINARY: &str = "/Users/alguem/.opencode/bin/opencode";
const START: &str = "Wed Nov  4 15:00:00 2026";
const OWNER_START: &str = "Wed Nov  4 14:59:00 2026";
const OWNER_PID: u32 = 7000;
const CHILD_PID: u32 = 4242;

fn entrada_base() -> Entrada {
    Entrada {
        pid: CHILD_PID, pgid: CHILD_PID, binary: BINARY.to_string(), command_line: SERVE.to_string(),
        start_time: START.to_string(), owner_pid: OWNER_PID, owner_start_time: OWNER_START.to_string(),
        stopping: false,
    }
}
fn info(command_line: &str, start_time: &str) -> InfoProcesso {
    InfoProcesso { command_line: command_line.to_string(), start_time: start_time.to_string() }
}
fn runtime(nome: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("summa-orfaos-{nome}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    dir
}

struct EstadoFalso {
    filho_vivo: bool,
    filho_info: Option<InfoProcesso>,
    dono_info: Option<InfoProcesso>,
    sinais: Vec<AlvoSinal>,
    leituras: Vec<u32>,
    falhar_term: bool,
    morrer_no_term: bool,
    tarefas: Vec<Box<dyn FnOnce() + Send>>,
}

struct MundoFalso(Mutex<EstadoFalso>);

impl MundoFalso {
    fn novo(filho_info: Option<InfoProcesso>, dono_info: Option<InfoProcesso>, morrer_no_term: bool) -> Arc<Self> {
        Arc::new(Self(Mutex::new(EstadoFalso {
            filho_vivo: true, filho_info, dono_info, sinais: Vec::new(), leituras: Vec::new(),
            falhar_term: false, morrer_no_term, tarefas: Vec::new(),
        })))
    }
    fn estado(&self) -> MutexGuard<'_, EstadoFalso> { self.0.lock().unwrap() }
    fn sinais(&self) -> Vec<AlvoSinal> { self.estado().sinais.clone() }
    fn leituras(&self) -> Vec<u32> { self.estado().leituras.clone() }
    fn disparar(&self) {
        let tarefas: Vec<_> = { let mut e = self.estado(); std::mem::take(&mut e.tarefas) };
        for tarefa in tarefas { tarefa(); }
    }
    fn definir_filho(&self, info: Option<InfoProcesso>, vivo: bool) {
        let mut e = self.estado(); e.filho_info = info; e.filho_vivo = vivo;
    }
}
use std::sync::MutexGuard;

impl Mundo for MundoFalso {
    fn ler(&self, pid: u32) -> Option<InfoProcesso> {
        let mut e = self.estado();
        e.leituras.push(pid);
        if pid == OWNER_PID { return e.dono_info.clone(); }
        if pid == CHILD_PID { return if e.filho_vivo { e.filho_info.clone() } else { None }; }
        None
    }
    fn existe(&self, pid: u32) -> bool {
        let e = self.estado();
        if pid == OWNER_PID { return e.dono_info.is_some(); }
        if pid == CHILD_PID { return e.filho_vivo; }
        false
    }
    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String> {
        let mut e = self.estado();
        e.sinais.push(alvo.clone());
        if alvo.pid == CHILD_PID {
            if alvo.sinal == Sinal::Term && e.falhar_term { return Err("falha falsa".into()); }
            if alvo.sinal == Sinal::Kill || e.morrer_no_term { e.filho_vivo = false; }
        }
        Ok(())
    }
    fn agendar(&self, _atraso: Duration, tarefa: Box<dyn FnOnce() + Send>) {
        self.estado().tarefas.push(tarefa);
    }
}

struct LeituraFalsa(Mutex<HashMap<u32, VecDeque<Option<InfoProcesso>>>>);
impl LeituraFalsa {
    fn nova() -> Self { Self(Mutex::new(HashMap::new())) }
    fn programar(&self, pid: u32, respostas: Vec<Option<InfoProcesso>>) {
        self.0.lock().unwrap().insert(pid, respostas.into());
    }
    fn ler(&self, pid: u32) -> Option<InfoProcesso> {
        let mut mapa = self.0.lock().unwrap();
        let fila = mapa.get_mut(&pid)?;
        if fila.len() > 1 { fila.pop_front().unwrap() } else { fila.front().cloned().flatten() }
    }
}

#[test]
fn linha_de_comando_aceita_binario_direto_e_script_com_shebang() {
    assert!(eh_serve_mesa(SERVE, BINARY));
    assert!(eh_serve_mesa(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), BINARY), "script com shebang");
    assert!(eh_serve_mesa(SERVE, ""), "sem binário no ledger, o nome opencode serve");
    assert!(!eh_serve_mesa("/usr/bin/python3 servidor.py", BINARY));
    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode run", BINARY), "outro subcomando");
    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode serve", BINARY), "sem os argumentos da Mesa");
    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode serve --port 5555", BINARY), "serve do usuário");
    assert!(!eh_serve_mesa("", BINARY));
}

#[test]
fn prova_de_identidade_exige_binario_quando_registro_tem() {
    let comando = format!("node {BINARY} serve --hostname 127.0.0.1 --port 0");
    let info_bom = info(&comando, START);
    let mut e = entrada_base(); e.binary = BINARY.to_string(); e.command_line = String::new();
    assert!(esta_anotado_serve(&e, &info_bom), "script com shebang");
    let outro = info("/usr/local/bin/outro-opencode serve --hostname 127.0.0.1 --port 0", START);
    assert!(!esta_anotado_serve(&e, &outro), "mesmo sufixo, outro binário");
    let mut antigo = entrada_base(); antigo.binary = String::new(); antigo.command_line = String::new();
    assert!(esta_anotado_serve(&antigo, &outro), "registro antigo sem binário mantém a regra");
}

#[test]
fn prova_de_identidade_aceita_alvo_do_shim_opencode2() {
    let shim = "/Users/alguem/.opencode/bin/opencode2";
    let comando = format!("node {BINARY} serve --hostname 127.0.0.1 --port 0");
    let info_bom = info(&comando, START);
    let mut e = entrada_base(); e.binary = shim.to_string(); e.command_line = comando.clone();
    assert!(esta_anotado_serve(&e, &info_bom), "o ledger registra a linha real");
    let mut sem_linha = entrada_base(); sem_linha.binary = shim.to_string(); sem_linha.command_line = String::new();
    assert!(esta_anotado_serve(&sem_linha, &info_bom), "o shim executa o opencode irmão");
    let mut outra_hora = sem_linha.clone(); outra_hora.start_time = "Thu Nov  5 09:00:00 2026".to_string();
    assert!(!esta_anotado_serve(&outra_hora, &info_bom), "hora diferente não é o mesmo processo");
    let outro = info("/usr/local/bin/outro-opencode serve --hostname 127.0.0.1 --port 0", START);
    assert!(!esta_anotado_serve(&sem_linha, &outro), "outro binário com o mesmo sufixo não é o alvo");
}

#[test]
fn binario_do_serve_devolve_o_alvo_executado_e_cobre_extensoes_windows() {
    assert_eq!(binario_do_serve(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), ""), BINARY);
    assert_eq!(binario_do_serve(SERVE, "/atalho/opencode2"), BINARY);
    assert_eq!(binario_do_serve("node outro.js", "/atalho/opencode2"), "/atalho/opencode2");
    for ext in [".exe", ".cmd", ".bat"] {
        let bin = format!("C:\\tools\\opencode{ext}");
        assert!(eh_serve_mesa("C:\\tools\\opencode serve --hostname 127.0.0.1 --port 0", &bin), "{ext}");
    }
}

#[test]
fn ler_info_tem_prazo_e_usa_ps_ou_powershell_com_os_mesmos_argumentos() {
    let chamadas = Mutex::new(Vec::new());
    let estouro = |prog: &str, args: &[&str], env: &[(&str, &str)], prazo: Duration| -> Option<SaidaComando> {
        chamadas.lock().unwrap().push((prog.to_string(), args.iter().map(|s| s.to_string()).collect::<Vec<_>>(), env.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect::<Vec<_>>(), prazo));
        None
    };
    assert!(ler_info_com(4242, false, &estouro).is_none());
    {
        let c = chamadas.lock().unwrap();
        assert_eq!(c[0].0, "ps");
        assert_eq!(c[0].1, vec!["-p", "4242", "-o", "lstart=", "-o", "command="]);
        assert_eq!(c[0].2, vec![("LC_ALL".to_string(), "C".to_string())]);
        assert!(c[0].3 <= Duration::from_millis(3000) && !c[0].3.is_zero());
    }
    chamadas.lock().unwrap().clear();
    assert!(ler_info_com(4242, true, &estouro).is_none());
    {
        let c = chamadas.lock().unwrap();
        assert_eq!(c[0].0, "powershell");
        assert_eq!(&c[0].1[..2], ["-NoProfile", "-Command"]);
        assert!(c[0].1[2].contains("ProcessId=4242"));
        assert_eq!(c[0].1[2], script_powershell(4242));
        assert!(c[0].3 <= Duration::from_millis(5000) && !c[0].3.is_zero());
    }
}

#[test]
fn interpretadores_de_ps_e_powershell_precisam_dos_campos() {
    let linha = "Wed Nov  4 15:00:00 2026 node /x/opencode serve --hostname 127.0.0.1 --port 0\n";
    let lido = interpretar_ps(linha).unwrap();
    assert_eq!(lido.start_time, START);
    assert_eq!(lido.command_line, format!("node /x/opencode serve --hostname 127.0.0.1 --port 0"));
    assert!(interpretar_ps("lixo\n").is_none());
    assert!(interpretar_ps("Wed Nov  4 15:00:00 2026    \n").is_none());
    let json = r#"{"commandLine":"  node /x/opencode serve  ","startTime":"116444736000000000"}"#;
    let lido = interpretar_powershell(json).unwrap();
    assert_eq!(lido.command_line, "node /x/opencode serve");
    assert_eq!(lido.start_time, "116444736000000000");
    assert!(interpretar_powershell(r#"{"commandLine":null,"startTime":"123"}"#).is_none());
    assert!(interpretar_powershell(r#"{"commandLine":"x","startTime":""}"#).is_none());
}

#[test]
fn servidor_do_ledger_e_encerrado_com_sigterm_e_o_registro_some() {
    let dir = runtime("sigterm");
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert_eq!(res.recolhidos, vec![Recolhido { pid: CHILD_PID, pgid: CHILD_PID }]);
    assert_eq!(mundo.sinais(), vec![AlvoSinal { pid: CHILD_PID, pgid: CHILD_PID, sinal: Sinal::Term }]);
    mundo.disparar();
    assert!(ler_entrada(&dir).is_none(), "o registro é apagado depois da recolha");
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn sigterm_nao_bastou_escala_para_sigkill_depois_da_carencia() {
    let dir = runtime("escala");
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, false);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert_eq!(res.recolhidos.len(), 1);
    assert_eq!(mundo.sinais().len(), 1, "SIGTERM sai antes da carência");
    mundo.disparar();
    let sinais: Vec<_> = mundo.sinais().into_iter().map(|a| a.sinal).collect();
    assert_eq!(sinais, vec![Sinal::Term, Sinal::Kill]);
    assert!(ler_entrada(&dir).is_none());
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn escalada_atrasada_nao_apaga_ledger_de_servidor_novo() {
    let dir = runtime("escala-nova");
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, false);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let _ = recolher_orfas(&dir, mundo.clone(), 0);
    let nova = Entrada { pid: 5151, pgid: 5151, start_time: "Wed Nov  4 16:00:00 2026".to_string(), ..entrada_base() };
    gravar_entrada(&dir, &nova).unwrap();
    mundo.disparar();
    assert_eq!(ler_entrada(&dir).unwrap().pid, 5151, "o registro do servidor novo fica");
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn linha_que_nao_e_serve_da_mesa_nao_e_tocada() {
    let dir = runtime("nao-serve");
    let mundo = MundoFalso::novo(Some(info("/usr/bin/python3 meu-servidor.py", START)), None, true);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert_eq!(res.skipped_reason(), Some("a linha de comando ou a hora de início não é o serve da Mesa"));
    assert!(ler_entrada(&dir).is_none());
    let dir2 = runtime("nao-serve-2");
    let mundo2 = MundoFalso::novo(Some(info(USER_SERVE, START)), None, true);
    gravar_entrada(&dir2, &entrada_base()).unwrap();
    let _ = recolher_orfas(&dir2, mundo2.clone(), 0);
    assert!(mundo2.sinais().is_empty(), "serve do usuário continua vivo");
    assert!(ler_entrada(&dir2).is_none());
    let _ = fs::remove_dir_all(&dir);
    let _ = fs::remove_dir_all(&dir2);
}

#[test]
fn pid_reutilizado_com_mesma_linha_e_hora_diferente_nao_basta() {
    let dir = runtime("pid-reutilizado");
    let mundo = MundoFalso::novo(Some(info(SERVE, "Thu Nov  5 09:00:00 2026")), None, true);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert!(res.skipped_reason().unwrap().contains("hora de início"));
    assert!(ler_entrada(&dir).is_none());
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn mesa_irma_viva_nao_e_tocada_e_o_ledger_fica() {
    let dir = runtime("dona-viva");
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert!(res.skipped_reason().unwrap().contains("dona do servidor ainda está viva"));
    assert!(ler_entrada(&dir).is_some());
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn marcando_encerrando_so_vale_para_o_mesmo_pid_e_hora_e_recolhe_com_dono_morto() {
    let dir = runtime("encerrando");
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let chave = Chave { pid: CHILD_PID, start_time: START.to_string() };
    assert!(marcar_parando(&dir, &chave));
    assert!(ler_entrada(&dir).unwrap().stopping);
    let nova = Entrada { pid: 5151, pgid: 5151, start_time: "Wed Nov  4 16:00:00 2026".to_string(), ..entrada_base() };
    gravar_entrada(&dir, &nova).unwrap();
    assert!(!marcar_parando(&dir, &chave), "registro de outra Mesa não é tocado");
    assert_eq!(ler_entrada(&dir).unwrap().pid, 5151);
    assert!(!ler_entrada(&dir).unwrap().stopping);
    gravar_entrada(&dir, &Entrada { stopping: true, ..entrada_base() }).unwrap();
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert_eq!(res.recolhidos.len(), 1, "encerrando com dono morto é recolhido");
    mundo.disparar();
    assert!(ler_entrada(&dir).is_none());
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn encerrando_com_dono_vivo_e_nao_tocado() {
    let dir = runtime("encerrando-vivo");
    gravar_entrada(&dir, &Entrada { stopping: true, ..entrada_base() }).unwrap();
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert!(res.skipped_reason().unwrap().contains("dona do servidor ainda está viva"));
    assert!(ler_entrada(&dir).unwrap().stopping);
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn dono_com_pid_reutilizado_por_outro_programa_nao_conta_como_vivo() {
    let dir = runtime("dono-reutilizado");
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("outro programa", "Thu Nov  5 08:00:00 2026")), true);
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert_eq!(res.killed_len(), 1);
    assert_eq!(mundo.sinais()[0].sinal, Sinal::Term);
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn registro_sem_hora_ou_ps_estourado_nao_mata_e_mantem_registro() {
    let dir = runtime("sem-prova");
    gravar_entrada(&dir, &Entrada { command_line: String::new(), start_time: String::new(), ..entrada_base() }).unwrap();
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert!(res.skipped_reason().unwrap().contains("sem hora de início"));
    assert!(ler_entrada(&dir).is_some());
    let dir2 = runtime("ps-estourado");
    gravar_entrada(&dir2, &entrada_base()).unwrap();
    let mundo2 = MundoFalso::novo(None, None, true);
    let res2 = recolher_orfas(&dir2, mundo2.clone(), 0);
    assert!(mundo2.sinais().is_empty());
    assert!(res2.skipped_reason().unwrap().contains("sem prova"));
    assert!(ler_entrada(&dir2).is_some());
    let _ = fs::remove_dir_all(&dir);
    let _ = fs::remove_dir_all(&dir2);
}

#[test]
fn pid_inexistente_limpa_ledger_e_ledger_corrompido_ou_ausente_nao_le_processo() {
    let dir = runtime("inexistente");
    let mundo = MundoFalso::novo(None, None, true);
    mundo.definir_filho(None, false);
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert!(mundo.sinais().is_empty());
    assert_eq!(res.skipped_reason(), Some("processo não existe mais"));
    assert!(ler_entrada(&dir).is_none());
    fs::create_dir_all(&dir).unwrap();
    fs::write(caminho_ledger(&dir), "{\"pid\": 4242, \"startTime\":").unwrap();
    let mundo2 = MundoFalso::novo(Some(info(SERVE, START)), None, true);
    let res2 = recolher_orfas(&dir, mundo2.clone(), 0);
    assert_eq!(res2, Recolha::default());
    assert!(mundo2.leituras().is_empty());
    let dir2 = runtime("ausente");
    let mundo3 = MundoFalso::novo(Some(info(SERVE, START)), None, true);
    assert_eq!(recolher_orfas(&dir2, mundo3.clone(), 0), Recolha::default());
    assert!(mundo3.leituras().is_empty(), "sem registro, nem se procura processo");
    let _ = fs::remove_dir_all(&dir);
    let _ = fs::remove_dir_all(&dir2);
}

#[test]
fn ledger_nao_guarda_senha_e_mesmo_json_e_entendido_nos_dois_sentidos() {
    let dir = runtime("formato");
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let bruto = fs::read_to_string(caminho_ledger(&dir)).unwrap();
    let valor: Value = serde_json::from_str(&bruto).unwrap();
    let mut chaves: Vec<&String> = valor.as_object().unwrap().keys().collect();
    chaves.sort();
    assert_eq!(chaves, ["binary", "commandLine", "ownerPid", "ownerStartTime", "pgid", "pid", "startTime", "stopping"]);
    assert!(!bruto.contains("password") && !bruto.contains("senha"));
    let manual = r#"{"pid":"4242","pgid":1,"binary":"/x/opencode2","commandLine":"node /x/opencode serve --hostname 127.0.0.1 --port 0","startTime":"Wed Nov  4 15:00:00 2026","ownerPid":7000,"ownerStartTime":"Wed Nov  4 14:59:00 2026","stopping":true}"#;
    fs::write(caminho_ledger(&dir), manual).unwrap();
    let lido = ler_entrada(&dir).unwrap();
    assert_eq!(lido.pid, 4242);
    assert_eq!(lido.pgid, 4242, "pgid estragado cai no grupo do pid conferido");
    assert!(lido.stopping);
    let mundo = MundoFalso::novo(Some(info("node /x/opencode serve --hostname 127.0.0.1 --port 0", START)), None, true);
    let res = recolher_orfas(&dir, mundo.clone(), 0);
    assert_eq!(mundo.sinais(), vec![AlvoSinal { pid: 4242, pgid: 4242, sinal: Sinal::Term }]);
    assert_eq!(res.killed_len(), 1);
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn pid_menor_igual_1_e_recusado_na_leitura_gravacao_e_existencia() {
    let dir = runtime("pid-1");
    fs::create_dir_all(&dir).unwrap();
    fs::write(caminho_ledger(&dir), r#"{"pid":1,"pgid":1}"#).unwrap();
    assert!(ler_entrada(&dir).is_none());
    let mut zero = entrada_base(); zero.pid = 0;
    let mut um = entrada_base(); um.pid = 1;
    assert!(gravar_entrada(&dir, &zero).unwrap_err().contains("pid 0"));
    assert!(gravar_entrada(&dir, &um).unwrap_err().contains("pid 1"));
    assert!(!processo_existe(0));
    assert!(!processo_existe(1));
    let mut chamou = false;
    let _ = matar_grupo_com(&AlvoSinal { pid: 1, pgid: 1, sinal: Sinal::Kill }, true, |_, _, _| chamou = true);
    assert!(!chamou, "init/grupo 1 ficam fora");
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn taskkill_windows_leva_prazo_e_argumentos_da_153() {
    let mut chamada: Option<(String, Vec<String>, Duration)> = None;
    let res = matar_grupo_com(&AlvoSinal { pid: 4242, pgid: 1, sinal: Sinal::Term }, true, |prog, args, prazo| {
        chamada = Some((prog.to_string(), args.iter().map(|s| s.to_string()).collect(), prazo));
    });
    assert!(res.is_ok());
    let (prog, args, prazo) = chamada.unwrap();
    assert_eq!(prog, "taskkill");
    assert_eq!(args, vec!["/PID", "4242", "/T", "/F"]);
    assert_eq!(prazo, Duration::from_millis(1000));
}

#[test]
fn tempo_de_inicio_segue_ps_lstart_e_filetime_com_tolerancia() {
    let win_zero = process_start_time(&Relogio { boot_start_ms: Some(0.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
    assert_eq!(win_zero, "116444736000000000");
    let rel = Relogio { agora_ms: Some(5_000_000.0), uptime_ms: Some(2000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() };
    let esperado = (((5_000_000.0 - 2000.0 + OFFSET_WINDOWS_MS) * 10_000.0).round()) as i128;
    assert_eq!(process_start_time(&rel), esperado.to_string());
    let posix = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_000_123.0), plataforma: Some(Plataforma::Posix), ..Relogio::default() });
    let ms = start_time_ms(&posix).unwrap();
    assert!((ms - 1_700_000_000_000.0).abs() < 1.0, "arredonda ao segundo: {posix}");
    let ft1 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_000_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
    let ft2 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_002_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
    let ft3 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_004_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
    assert!(start_times_match(&ft1, &ft2), "2 s de folga real do ps");
    assert!(!start_times_match(&ft1, &ft3), "4 s já é outro processo");
    assert!(start_times_match(START, START));
    assert!(start_times_match(START, "Wed Nov  4 15:00:02 2026"));
    assert!(!start_times_match(START, "Wed Nov  4 15:00:04 2026"));
    assert!(!start_times_match("lixo", "lixo2"));
}

#[test]
fn entrada_do_filho_tenta_duas_vezes_e_usa_relogio_no_dono_sem_ps() {
    let pai = std::process::id();
    let leitura = LeituraFalsa::nova();
    leitura.programar(CHILD_PID, vec![None, Some(info(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), START))]);
    leitura.programar(pai, vec![Some(info("app", OWNER_START))]);
    let e = entrada_do_filho(CHILD_PID, "/atalho/opencode2", &|p| leitura.ler(p), &Relogio::default());
    assert_eq!(e.pid, CHILD_PID);
    assert_eq!(e.pgid, CHILD_PID);
    assert_eq!(e.start_time, START, "a segunda leitura preenche a prova");
    assert_eq!(e.command_line, format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"));
    assert_eq!(e.binary, BINARY);
    assert_eq!(e.owner_pid, pai);
    assert_eq!(e.owner_start_time, OWNER_START);
    assert!(!e.stopping);
    let leitura2 = LeituraFalsa::nova();
    leitura2.programar(CHILD_PID, vec![Some(info(SERVE, START))]);
    leitura2.programar(pai, vec![None]);
    let rel = Relogio { boot_start_ms: Some(0.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() };
    let e2 = entrada_do_filho(CHILD_PID, BINARY, &|p| leitura2.ler(p), &rel);
    assert_eq!(e2.owner_start_time, "116444736000000000", "fallback tira a hora da âncora de boot");
}

#[test]
fn log_de_recolha_usa_so_as_frases_da_153_e_falha_nao_lanca() {
    let mut linhas = Vec::new();
    let res = logar_recolha(|| Ok(Recolha {
        recolhidos: vec![Recolhido { pid: 11, pgid: 11 }],
        pulados: vec![Pulado { pid: 12, motivo: "processo não existe mais".into() }],
        entrada: None,
    }), &mut |linha| linhas.push(linha.to_string()));
    assert_eq!(res.recolhidos.len(), 1);
    assert_eq!(linhas, vec![
        "servidor órfão da Mesa recolhido (pid 11)".to_string(),
        "registro velho não recolhido (pid 12: processo não existe mais)".to_string(),
    ]);
    let mut linhas = Vec::new();
    let falha = logar_recolha(|| Err("falha falsa".to_string()), &mut |linha| linhas.push(linha.to_string()));
    assert_eq!(falha, Recolha::default());
    assert_eq!(linhas, vec!["recolha de órfãos falhou: falha falsa".to_string()]);
}

#[test]
fn recolher_e_logar_com_fake_loga_as_frases_exatas() {
    let dir = runtime("log");
    gravar_entrada(&dir, &entrada_base()).unwrap();
    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
    let mut linhas = Vec::new();
    let res = recolher_e_logar(&dir, mundo.clone(), 0, &mut |l| linhas.push(l.to_string()));
    assert_eq!(res.skipped_len(), 1);
    assert_eq!(linhas, vec![format!("registro velho não recolhido (pid {CHILD_PID}: a Mesa dona do servidor ainda está viva)")]);
    let _ = fs::remove_dir_all(&dir);
}

// Helpers de resultado para testes legíveis sem alterar a API pública.
impl Recolha {
    fn skipped_reason(&self) -> Option<&str> { self.pulados.first().map(|p| p.motivo.as_str()) }
    fn skipped_len(&self) -> usize { self.pulados.len() }
    fn killed_len(&self) -> usize { self.recolhidos.len() }
}

// ---------- Integração Rust: processo falso criado pelo teste, runtime temporário ----------

fn script_falso() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("..").join("testes-fakes").join("fake-opencode.mjs")
}

fn esperar_ate(cond: impl Fn() -> bool, prazo: Duration) -> bool {
    let limite = Instant::now() + prazo;
    while Instant::now() < limite {
        if cond() { return true; }
        std::thread::sleep(Duration::from_millis(25));
    }
    cond()
}

#[test]
fn ajudante_dono_falso() {
    let Ok(dir) = std::env::var("SUMMA_TESTE_ORFAOS_DONO") else { return };
    let fake = std::env::var("SUMMA_TESTE_ORFAOS_FAKE").expect("fake");
    let (filho, _base, _senha) = crate::opencode_processo::iniciar(Path::new(&dir), Some(&fake)).expect("subir fake");
    println!("ORFAO_PID {}", filho.pid());
    let _ = std::io::stdout().flush();
    loop { std::thread::sleep(Duration::from_secs(60)); }
}

struct GuardaOrfao {
    dir: PathBuf,
    pid: u32,
    marcador: String,
    dono: Option<std::process::Child>,
    vizinho: Option<std::process::Child>,
}
impl Drop for GuardaOrfao {
    fn drop(&mut self) {
        if let Some(mut dono) = self.dono.take() {
            let _ = dono.kill();
            let _ = dono.wait();
        }
        if let Some(mut vizinho) = self.vizinho.take() {
            let _ = vizinho.kill();
            let _ = vizinho.wait();
        }
        if self.pid > 1 && processo_existe(self.pid) {
            let runtime = self.dir.join("runtime");
            let provado = ler_entrada(&runtime).is_some_and(|e| e.pid == self.pid)
                || ler_info_processo(self.pid).is_some_and(|i| i.command_line.contains(&self.marcador) && tem_args_mesa(&i.command_line));
            if provado {
                let _ = matar_grupo(&AlvoSinal { pid: self.pid, pgid: self.pid, sinal: Sinal::Kill });
            }
        }
    }
}

fn subir_dono_falso(dir: &Path, fake: &Path) -> (std::process::Child, u32) {
    let exe = std::env::current_exe().unwrap();
    let (_, modulo) = module_path!().split_once("::").unwrap();
    let nome = format!("{modulo}::ajudante_dono_falso");
    let mut dono = Command::new(exe)
        .args(["--exact", &nome, "--nocapture"])
        .env("SUMMA_TESTE_ORFAOS_DONO", dir)
        .env("SUMMA_TESTE_ORFAOS_FAKE", fake)
        .env("FAKE_OPENCODE_IGNORE_PARENT_DEATH", "1")
        .env_remove("LEARNING_DESK_RUNTIME")
        .env_remove("MESA_TEST_OWNER_PID")
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .spawn()
        .unwrap();
    let mut leitor = BufReader::new(dono.stdout.take().unwrap());
    let mut linha = String::new();
    let pid: u32 = loop {
        linha.clear();
        let lido = leitor.read_line(&mut linha).unwrap_or(0);
        if lido == 0 {
            let _ = dono.kill();
            let _ = dono.wait();
            panic!("o pai falso terminou sem anunciar o servidor: {linha:?}");
        }
        if let Some(resto) = linha.trim().strip_prefix("ORFAO_PID ") {
            match resto.parse() {
                Ok(pid) => break pid,
                Err(_) => {
                    let _ = dono.kill();
                    let _ = dono.wait();
                    panic!("pid inválido do pai falso: {linha:?}");
                }
            }
        }
    };
    (dono, pid)
}

fn matar_dono_e_esperar(guarda: &mut GuardaOrfao) {
    if let Some(mut dono) = guarda.dono.take() {
        dono.kill().unwrap();
        let _ = dono.wait();
    }
}

#[test]
fn partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path().to_path_buf();
    let fake = script_falso();
    let (dono, pid) = subir_dono_falso(&dir, &fake);
    let vizinho = Command::new("node")
        .arg(&fake)
        .args(ARGS_SERVE)
        .env("FAKE_OPENCODE_IGNORE_PARENT_DEATH", "1")
        .env_remove("MESA_TEST_OWNER_PID")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .unwrap();
    let vizinho_pid = vizinho.id();
    let mut guarda = GuardaOrfao { dir: dir.clone(), pid, marcador: "fake-opencode.mjs".into(), dono: Some(dono), vizinho: Some(vizinho) };
    let runtime = dir.join("runtime");
    assert!(runtime.starts_with(&dir), "ledger fica dentro da casca isolada");
    let entrada = ler_entrada(&runtime).expect("ledger gravado no runtime do teste");
    assert_eq!(entrada.pid, pid);
    assert_eq!(entrada.owner_pid, guarda.dono.as_ref().unwrap().id());
    assert!(!entrada.start_time.is_empty(), "a hora de início foi anotada");
    assert!(processo_existe(pid), "o fake está vivo antes da queda");
    assert!(esperar_ate(|| ler_info_processo(vizinho_pid).is_some_and(|i| i.command_line.contains("fake-opencode.mjs")), Duration::from_secs(10)));
    let vizinho_info = ler_info_processo(vizinho_pid).unwrap();
    assert_eq!(vizinho_info.command_line, entrada.command_line, "o vizinho tem a mesma linha de comando");
    assert_ne!(vizinho_pid, pid);
    assert!(esperar_ate(|| ler_info_processo(pid).is_some_and(|i| esta_anotado_serve(&entrada, &i)), Duration::from_secs(10)),
        "a leitura real do SO prova a identidade antes da queda");
    matar_dono_e_esperar(&mut guarda);
    assert!(processo_existe(pid), "o serve sobrou vivo depois do SIGKILL no dono");
    /* ps/PowerShell podem estourar sob carga: sem prova, a recolha guarda o
       registro para a próxima abertura; o atributo prova que ele é nosso. */
    let dir_txt = dir.to_str().unwrap();
    let mut recolha = recolher_na_partida(dir_txt);
    let limite = Instant::now() + Duration::from_secs(10);
    while recolha.recolhidos.is_empty() && Instant::now() < limite
        && !recolha.pulados.is_empty()
        && recolha.pulados.iter().all(|p| p.motivo.contains("sem prova") || p.motivo.contains("dona"))
    {
        std::thread::sleep(Duration::from_millis(500));
        recolha = recolher_na_partida(dir_txt);
    }
    assert_eq!(recolha.recolhidos, vec![Recolhido { pid, pgid: pid }], "recolha={recolha:?}");
    assert!(recolha.pulados.is_empty(), "recolha={recolha:?}");
    assert!(esperar_ate(|| !processo_existe(pid) && ler_entrada(&runtime).is_none(), Duration::from_secs(12)), "a partida seguinte recolhe o órfão e limpa o ledger");
    assert!(processo_existe(vizinho_pid), "o vizinho fora do ledger continua vivo");
    let log = fs::read_to_string(dir.join("desk.log")).unwrap_or_default();
    let linhas: Vec<Value> = log.lines().filter_map(|l| serde_json::from_str(l).ok()).collect();
    let opencode: Vec<&Value> = linhas.iter().filter(|l| l["area"] == "opencode").collect();
    assert_eq!(opencode.len(), 1, "só a linha da recolha no log do opencode: {log}");
    assert_eq!(opencode[0]["msg"].as_str(), Some(format!("servidor órfão da Mesa recolhido (pid {pid})").as_str()));
}

#[cfg(unix)]
#[test]
fn partida_seguinte_escala_para_sigkill_num_servidor_que_ignora_sigterm() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path().to_path_buf();
    let fake = dir.join("orfao-ignora-sigterm.cjs");
    fs::write(&fake, "process.on('SIGTERM',()=>{});process.on('SIGINT',()=>{});process.stdout.write('server listening on http://127.0.0.1:43210\\n');setInterval(()=>{},1<<30);\n").unwrap();
    let (dono, pid) = subir_dono_falso(&dir, &fake);
    let mut guarda = GuardaOrfao { dir: dir.clone(), pid, marcador: "orfao-ignora-sigterm.cjs".into(), dono: Some(dono), vizinho: None };
    let runtime = dir.join("runtime");
    assert!(ler_entrada(&runtime).is_some());
    assert!(processo_existe(pid));
    matar_dono_e_esperar(&mut guarda);
    assert!(processo_existe(pid), "o serve teimoso sobrou vivo");
    let recolha = recolher_na_partida(dir.to_str().unwrap());
    assert_eq!(recolha.recolhidos.len(), 1);
    assert!(esperar_ate(|| ler_info_processo(pid).is_some(), Duration::from_secs(2)));
    assert!(processo_existe(pid), "SIGTERM sozinho não derruba o teimoso");
    assert!(ler_entrada(&runtime).is_some(), "ledger fica até a escalada");
    assert!(esperar_ate(|| !processo_existe(pid) && ler_entrada(&runtime).is_none(), Duration::from_secs(12)), "depois da carência o SIGKILL recolhe e limpa o ledger");
}
