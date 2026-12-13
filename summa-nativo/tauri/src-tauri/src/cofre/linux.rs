use dbus_secret_service::{EncryptionType, Item, SecretService};
use std::collections::HashMap;

const INDISPONIVEL: &str = "não foi possível acessar o Secret Service do sistema";

fn conectar() -> Result<SecretService, String> {
    SecretService::connect_with_max_prompt_timeout(EncryptionType::Dh, 60)
        .map_err(|_| INDISPONIVEL.into())
}

fn atributos(servico: &str) -> HashMap<&str, &str> {
    HashMap::from([("service", servico), ("account", super::CONTA)])
}

fn localizar<'a>(ss: &'a SecretService, servico: &str) -> Result<Option<(Item<'a>, bool)>, String> {
    let itens = ss
        .search_items(atributos(servico))
        .map_err(|_| INDISPONIVEL)?;
    match itens.locked.len() + itens.unlocked.len() {
        0 => Ok(None),
        1 => Ok(itens
            .unlocked
            .into_iter()
            .map(|item| (item, true))
            .chain(itens.locked.into_iter().map(|item| (item, false)))
            .next()),
        _ => Err("mais de um item para esta conta no Secret Service".into()),
    }
}

pub fn estado_do_item(servico: &str) -> Result<Option<bool>, String> {
    let ss = conectar()?;
    Ok(localizar(&ss, servico)?.map(|(_, desbloqueado)| desbloqueado))
}

pub fn gravar(servico: &str, chave: &str) -> Result<(), String> {
    let ss = conectar()?;
    if let Some((item, desbloqueado)) = localizar(&ss, servico)? {
        desbloquear(&item, desbloqueado)?;
        return item
            .set_secret(chave.as_bytes(), "text/plain")
            .map_err(|_| INDISPONIVEL.into());
    }
    let colecao = ss.get_default_collection().map_err(|_| INDISPONIVEL)?;
    if colecao.is_locked().map_err(|_| INDISPONIVEL)? {
        colecao.unlock().map_err(|_| INDISPONIVEL)?;
    }
    colecao
        .create_item(
            "Summa — OpenCode Zen",
            atributos(servico),
            chave.as_bytes(),
            true,
            "text/plain",
        )
        .map(|_| ())
        .map_err(|_| INDISPONIVEL.into())
}

pub fn ler(servico: &str) -> Result<Option<String>, String> {
    let ss = conectar()?;
    let Some((item, desbloqueado)) = localizar(&ss, servico)? else {
        return Ok(None);
    };
    desbloquear(&item, desbloqueado)?;
    let bytes = item.get_secret().map_err(|_| INDISPONIVEL)?;
    String::from_utf8(bytes)
        .map(Some)
        .map_err(|_| "item do cofre não está em UTF-8".into())
}

pub fn apagar(servico: &str) -> Result<bool, String> {
    let ss = conectar()?;
    let Some((item, desbloqueado)) = localizar(&ss, servico)? else {
        return Ok(false);
    };
    desbloquear(&item, desbloqueado)?;
    item.delete().map_err(|_| INDISPONIVEL)?;
    Ok(true)
}

fn desbloquear(item: &Item<'_>, desbloqueado: bool) -> Result<(), String> {
    if !desbloqueado {
        item.unlock().map_err(|_| INDISPONIVEL)?;
    }
    Ok(())
}
