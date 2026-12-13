# Resultado — Rust A3, cofre do SO no Windows e no Linux

O cofre do Zen usa o Credential Manager no Windows e a coleção padrão
persistente do Secret Service no Linux, com sessão D-Bus cifrada. A
conta continua sendo `opencode-zen-key` e o serviço é derivado da
pasta da casca, como no Keychain do macOS, cujo backend fica intacto.
Não há armazenamento alternativo em arquivo nem em memória.

No Linux, a consulta de status não lê o segredo nem abre prompt:
item ausente ou serviço indisponível não aparentam legibilidade; item
bloqueado continua salvo, mas não legível. As operações explícitas
podem pedir desbloqueio sem travar a thread da interface. Uma falha
de remoção não volta como sucesso nem limpa o modelo configurado.
O IPC não devolve a chave guardada.

## Prova de campo e limites

- Linux: GNOME Keyring em sessão D-Bus e perfil descartáveis; o teste
  real verificou ausência, gravação, leitura, isolamento por pasta,
  substituição e remoção com dados sintéticos.
- App Tauri Linux: `desk.opencodeKeySave` gravou no mesmo item lido
  por `secret-tool` e `desk.opencodeKeyTest()` (sem argumento) fez
  o Rust reler o item e enviar o Bearer sintético ao Zen de teste
  em loopback. O cabeçalho Rust estava com um marcador literal no
  lugar do esquema Bearer; a regressão cobre a requisição ao fake.
  O comando de remoção apagou o item, confirmado pelo status e por
  `secret-tool`. Com a coleção bloqueada, o app informou
  `saved:true, readable:false` sem prompt. Capturas de campo do
  porte, `cofre-linux-light.png` e `cofre-linux-dark.png`
  (1240×984), mostram só a máscara em Configurações.
- Windows: o job `instaladores (windows)` cobre a compilação do
  backend e a suíte Node, mas não executa Rust contra o cofre real.
  Em uma sessão Windows com Credential Manager disponível, defina
  `SUMMA_TESTE_COFRE_REAL=1` e rode, em `src-tauri`:

  ```sh
  cargo test cofre_real_grava_substitui_le_apaga -- --ignored --nocapture
  ```

  O teste usa um serviço descartável próprio e apaga o item criado.
  Não há prova de campo do Windows nesta fatia.
- A 1.5.3 consulta o status sem pedir desbloqueio (`status()` em
  `desk/opencode-host.cjs`, tag `v1.5.3`); o porte mantém o
  contrato do shim. As duas implementações não compartilham o
  item cifrado. Sem novos pares visuais de paridade nem alteração de
  layout. Login real pela tela de provedores segue na parte chat/produção.

## Suíte local

- Node: 685 passaram, 1 pulado; fidelidade 673; sintaxe 284;
  paridade 3; Bend `ALL PROOFS CHECK`; tear 200/200.
- Cargo: 271 passaram, 1 ignorado, 1 falhou. A falha preexistente
  de `sobre::test_sobre::rodar_versao_com_prazo_le_a_saida_aparada`
  espera `--version`, mas `/bin/echo --version` no Linux imprime
  a versão do GNU Coreutils. O teste real ignorado passou em execução
  separada: `1 passed; 0 failed`.
- Build local do app Linux concluído; `test:janela` e
  `test:atualizador` param no preflight sem os artefatos macOS.
  Nenhuma chave do atualizador foi usada.
