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
    use std::os::windows::process::CommandExt;
    use windows::Win32::System::Console::GetConsoleWindow;
    use windows::Win32::System::Threading::CREATE_NEW_CONSOLE;

    const SONDA: &str = "SUMMA_TESTE_SONDA_CONSOLE";
    const MARCADOR: &str = "sonda: sem console";

    fn executar_sonda(comando: &mut Command, etapa: &str) {
        let saida = comando
            .args([
                "--exact",
                "processo::testes::processo_sem_console_no_windows",
                "--nocapture",
            ])
            .env(SONDA, etapa)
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

    #[test]
    fn processo_sem_console_no_windows() {
        let etapa = std::env::var(SONDA);
        if etapa.as_deref() == Ok("filho") {
            assert!(
                unsafe { GetConsoleWindow() }.0.is_null(),
                "o subprocesso recebeu uma janela de console"
            );
            println!("{MARCADOR}");
            return;
        }

        let mut comando = Command::new(std::env::current_exe().expect("binário de teste"));
        if etapa.as_deref() == Ok("pai-com-console") {
            assert!(
                !unsafe { GetConsoleWindow() }.0.is_null(),
                "o pai de controle precisa ter uma janela de console para o filho herdar"
            );
            executar_sonda(sem_console(&mut comando), "filho");
            println!("{MARCADOR}");
        } else {
            executar_sonda(
                comando.creation_flags(CREATE_NEW_CONSOLE.0),
                "pai-com-console",
            );
        }
    }
}
