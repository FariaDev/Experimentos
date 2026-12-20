# Segurança — porte Tauri × Summa Electron 1.5.3

**Parcial — inventário inicial.** Revisão estática, sem execução dos apps, tráfego de rede de teste, dados pessoais ou alterações no código do produto.

- Porte: `6384810d4ce092569d96d52cf860602cc15726dd` (`summa-nativo/fase-1`); referências Tauri abaixo relativas a `summa-nativo/tauri/`.
- Fiel: tag `v1.5.3` de `FariaDev/summa`, commit `4ff6c30692485c715875035b96467270b3e2a683`; referências Electron relativas à raiz da fiel.

| Superfície | Diferença inicial | Evidência |
|---|---|---|
| CSP da casca | **Baixa:** o porte admite frames da própria origem e do protocolo GeoGebra, além do protocolo de atividades comum aos dois. `csp: null` é a configuração do Tauri, mas a casca tem meta CSP: não equivale a ausência de política nem a liberar conexões remotas. Ambos têm `connect-src 'self'`, scripts locais e inline por hash, e `wasm-unsafe-eval`. | Tauri `src-tauri/tauri.conf.json:24–26`, `casca.html:8`; Electron `desk/index.html:8`, `desk/geogebra-host.cjs:122–127` (view separada). |
| Capabilities e interface JS | **Baixa** para as operações oficiais concedidas: escutar/cancelar escuta de eventos em principal e lateral; começar arrasto e maximizar/restaurar a principal no Linux/Windows. Não há permissões oficiais de fs, shell, HTTP ou updater nessas duas capabilities. Isso não limita automaticamente a lista de comandos Rust próprios. | Tauri `src-tauri/tauri.conf.json:12–16`, `src-tauri/capabilities/default.json:5–12`, `src-tauri/capabilities/barra-titulo.json:5–10`, `src-tauri/src/lib.rs:2418`; Electron `desk/main.cjs:105,181`, `desk/preload.cjs:628`, `desk/src/ipc-registrar.mts:56–58`. |

Pendentes neste checkpoint: limites de IPC e navegação por documento, caminhos e escopos de arquivos, rede via backend, abertura externa, processos e verificação do atualizador. A revisão não modifica nem fecha itens de `PARIDADE.md`.
