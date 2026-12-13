# Resultado — fatia Rust A3 (status do cofre honesto fora do macOS)

**Achado (revisão Rust, alta):** fora do macOS, `cofre_gravar`/`ler`/
`apagar`/`existe` são `Err("cofre indisponível nesta plataforma")` e o
ramo `Err` de `casca_cofre_status` devolvia `{saved:false,
readable:true}` — combinação que a fiel nunca produz
(`desk/opencode-key-store.cjs:162,166` devolvem `readable:false` sem
chave ou com o cofre falho; `true` só com a chave decifrada). O
renderer podia suprimir o prompt de configuração da chave do Zen.

**Correção (metade honesta da sugestão da revisão):** a montagem do
status vira a função pura `status_de_existe(Result<bool, String>)` e o
ramo `Err` passa a `{saved:false, readable:false, masked:""}` — igual
à fiel nos três ramos. Só o status muda; gravar/ler/apagar fora do
macOS continuam erroando nomeado (nada fingido).

**Fora do escopo (registrado, dono orquestradora):** keyring do SO no
Windows (Credential Manager) e no Linux (secret-service) atrás das
mesmas quatro funções — fatia futura própria; até lá, o erro nomeado
nas gravações é o comportamento honesto e o status não mente mais.

**Provas**

- Regressão nova `status_erro_nao_finge_chave_legivel` (os três ramos):
  verde com a correção (`cargo test cofre` 4 passed, 1 ignored — o
  teste real de Keychain segue ignored por padrão).
- Prova por mutação: com o ramo de erro de volta a `readable:true` o
  teste novo FALHA (`panicked … status_erro_nao_finge_chave_legivel:
  FAILED`); restaurado `readable:false`, verde de novo.
- `npm ci`/`npm test` 681/681/`check` 282 nesta worktree, exit 0
  (nenhum teste JS fixava o `readable:true` do ramo de erro; os fakes
  com `saved:true, readable:true` simulam chave presente e seguem
  válidos).
- Suíte completa (cargo integral, bundle, janela, atualizador, tear,
  parity, proof) roda no merge na worktree da fase-1, como sempre.

Nenhuma caixa da PARIDADE mudou (o item do cofre não ganha prova nova
de campo fora do macOS; a correção é de honestidade de estado).
