import CoreGraphics
import Foundation

// Todas as janelas na tela do pid dado, uma por linha:
// "<numero> <x>,<y>,<largura>,<altura>", da maior para a menor.
// O janela.swift (fatias 5/6) só devolve a maior; a fatia 7 da B.11
// precisa enxergar o painel nativo do SO (NSOpenPanel) ao lado da
// janela principal para fotografá-lo e clicar por coordenada.
// Uso: swift janelas.swift <pid>
guard CommandLine.arguments.count > 1, let pid = Int32(CommandLine.arguments[1]) else {
    fputs("uso: janelas.swift <pid>\n", stderr)
    exit(2)
}
guard let lista = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
    exit(1)
}
var janelas: [(numero: Int32, x: Double, y: Double, largura: Double, altura: Double)] = []
for janela in lista {
    guard (janela[kCGWindowOwnerPID as String] as? Int32) == pid else { continue }
    guard let numero = janela[kCGWindowNumber as String] as? Int32 else { continue }
    let limites = janela[kCGWindowBounds as String] as? [String: Any] ?? [:]
    janelas.append((
        numero,
        limites["X"] as? Double ?? 0,
        limites["Y"] as? Double ?? 0,
        limites["Width"] as? Double ?? 0,
        limites["Height"] as? Double ?? 0,
    ))
}
janelas.sort { $0.largura * $0.altura > $1.largura * $1.altura }
for janela in janelas {
    print("\(janela.numero) \(Int(janela.x)),\(Int(janela.y)),\(Int(janela.largura)),\(Int(janela.altura))")
}
