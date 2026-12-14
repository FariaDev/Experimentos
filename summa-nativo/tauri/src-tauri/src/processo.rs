#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::process::Command;
#[cfg(windows)]
use windows::Win32::System::Threading::CREATE_NO_WINDOW;

pub(crate) fn sem_console(comando: &mut Command) -> &mut Command {
    #[cfg(windows)]
    comando.creation_flags(CREATE_NO_WINDOW.0);
    comando
}

#[cfg(all(test, windows))]
mod testes {
    use super::{sem_console, Command};
    use windows::Win32::System::Console::GetConsoleWindow;

    #[test]
    fn processo_sem_console_no_windows() {
        const SONDA: &str = "SUMMA_TESTE_SONDA_CONSOLE";
        const MARCADOR: &str = "sonda: sem console";

        if std::env::var_os(SONDA).is_some() {
            assert!(
                unsafe { GetConsoleWindow() }.0.is_null(),
                "o subprocesso recebeu uma janela de console"
            );
            println!("{MARCADOR}");
            return;
        }

        let exe = std::env::current_exe().expect("binário de teste");
        let saida = sem_console(&mut Command::new(exe))
            .args([
                "--exact",
                "processo::testes::processo_sem_console_no_windows",
                "--nocapture",
            ])
            .env(SONDA, "1")
            .output()
            .expect("executar sonda de console");
        let stdout = String::from_utf8_lossy(&saida.stdout);
        let stderr = String::from_utf8_lossy(&saida.stderr);
        assert!(
            saida.status.success() && stdout.contains(MARCADOR),
            "a sonda não confirmou a ausência de console ({})\nstdout: {stdout}\nstderr: {stderr}",
            saida.status
        );
    }
}
