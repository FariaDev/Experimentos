import AppKit
import CoreGraphics
import Foundation

// Todas as janelas na tela do pid dado, uma por linha:
// "<numero> <x>,<y>,<largura>,<altura>", da maior para a menor.
// O janela.swift (fatias 5/6) só devolve a maior; a fatia 7 da B.11
// precisa enxergar o painel nativo do SO (NSOpenPanel) ao lado da
// janela principal para fotografá-lo e clicar por coordenada.
// O modo --alerta lista as janelas do com.apple.UserNotificationCenter
// (alertas nativos do rfd sem .parent()), uma por linha:
// "<numero> <pidDono> <x>,<y>,<largura>,<altura>", da maior para a
// menor, ignorando área 0.
// Uso: swift janelas.swift <pid> | swift janelas.swift --alerta
guard CommandLine.arguments.count > 1 else {
    fputs("uso: janelas.swift <pid|--alerta>\n", stderr)
    exit(2)
}
let modoAlerta = CommandLine.arguments[1] == "--alerta"
var pid: Int32 = 0
if !modoAlerta {
    guard let pidLido = Int32(CommandLine.arguments[1]) else {
        fputs("uso: janelas.swift <pid|--alerta>\n", stderr)
        exit(2)
    }
    pid = pidLido
}
guard let lista = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
    exit(1)
}
var donosAlerta = Set<Int32>()
if modoAlerta {
    for app in NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.UserNotificationCenter") {
        donosAlerta.insert(app.processIdentifier)
    }
}
var janelas: [(numero: Int32, pidDono: Int32, x: Double, y: Double, largura: Double, altura: Double)] = []
for janela in lista {
    guard let dono = janela[kCGWindowOwnerPID as String] as? Int32 else { continue }
    if modoAlerta {
        guard donosAlerta.contains(dono) else { continue }
    } else {
        guard dono == pid else { continue }
    }
    guard let numero = janela[kCGWindowNumber as String] as? Int32 else { continue }
    let limites = janela[kCGWindowBounds as String] as? [String: Any] ?? [:]
    let x = limites["X"] as? Double ?? 0
    let y = limites["Y"] as? Double ?? 0
    let largura = limites["Width"] as? Double ?? 0
    let altura = limites["Height"] as? Double ?? 0
    if modoAlerta && largura * altura <= 0 { continue }
    janelas.append((numero, dono, x, y, largura, altura))
}
janelas.sort { $0.largura * $0.altura > $1.largura * $1.altura }
for janela in janelas {
    if modoAlerta {
        print("\(janela.numero) \(janela.pidDono) \(Int(janela.x)),\(Int(janela.y)),\(Int(janela.largura)),\(Int(janela.altura))")
    } else {
        print("\(janela.numero) \(Int(janela.x)),\(Int(janela.y)),\(Int(janela.largura)),\(Int(janela.altura))")
    }
}
