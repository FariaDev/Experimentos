import AppKit
import CoreGraphics
import Foundation

// Gestos reais de prova (Etapa B.2): ativa a janela do pid e posta eventos
// CGEvent de mouse/teclado/rolagem em frações da janela, sem tocar a tela
// de ninguém além da janela alvo. O cua-driver não está instalado nesta
// máquina (symlink quebrado para /Applications/CuaDriver.app), então os
// gestos são nativos do macOS. Uso:
//   swift gestos.swift <pid> click <rx> <ry> type <texto> key <return|escape|tab> scroll <rx> <ry> <delta> wait <ms>
guard CommandLine.arguments.count > 3, let pid = Int32(CommandLine.arguments[1]) else {
    fputs("uso: gestos.swift <pid> <op>...\n", stderr)
    exit(2)
}
guard let lista = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
    exit(1)
}
var limites: CGRect?
for janela in lista {
    guard (janela[kCGWindowOwnerPID as String] as? Int32) == pid else { continue }
    let b = janela[kCGWindowBounds as String] as? [String: Any] ?? [:]
    let r = CGRect(x: b["X"] as? Double ?? 0, y: b["Y"] as? Double ?? 0,
                   width: b["Width"] as? Double ?? 0, height: b["Height"] as? Double ?? 0)
    if limites == nil || r.width * r.height > limites!.width * limites!.height { limites = r }
}
guard let janela = limites else {
    fputs("gestos: janela do pid \(pid) não achada\n", stderr)
    exit(1)
}
fputs("gestos: janela x=\(janela.minX) y=\(janela.minY) w=\(janela.width) h=\(janela.height)\n", stderr)
_ = NSRunningApplication(processIdentifier: pid)?.activate(options: [.activateAllWindows])
Thread.sleep(forTimeInterval: 0.4)

func ponto(_ rx: Double, _ ry: Double) -> CGPoint {
    CGPoint(x: janela.minX + rx * janela.width, y: janela.minY + ry * janela.height)
}
func postar(_ evento: CGEvent, _ x: Double, _ y: Double) {
    evento.location = ponto(x, y)
    evento.post(tap: .cghidEventTap)
}
func digitar(_ texto: String) {
    for caractere in texto {
        let baixo = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true)
        var chars = [UniChar](String(caractere).utf16)
        baixo?.keyboardSetUnicodeString(stringLength: chars.count, unicodeString: &chars)
        baixo?.post(tap: .cghidEventTap)
        let cima = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false)
        cima?.keyboardSetUnicodeString(stringLength: chars.count, unicodeString: &chars)
        cima?.post(tap: .cghidEventTap)
        Thread.sleep(forTimeInterval: 0.03)
    }
}

let args = CommandLine.arguments
var i = 2
while i < args.count {
    switch args[i] {
    case "click":
        let rx = Double(args[i + 1])!, ry = Double(args[i + 2])!
        let fonte = CGEventSource(stateID: .hidSystemState)
        postar(CGEvent(mouseEventSource: fonte, mouseType: .mouseMoved, mouseCursorPosition: .zero, mouseButton: .left)!, rx, ry)
        Thread.sleep(forTimeInterval: 0.05)
        postar(CGEvent(mouseEventSource: fonte, mouseType: .leftMouseDown, mouseCursorPosition: .zero, mouseButton: .left)!, rx, ry)
        Thread.sleep(forTimeInterval: 0.08)
        postar(CGEvent(mouseEventSource: fonte, mouseType: .leftMouseUp, mouseCursorPosition: .zero, mouseButton: .left)!, rx, ry)
        i += 3
    case "drag":
        let rx1 = Double(args[i + 1])!, ry1 = Double(args[i + 2])!
        let rx2 = Double(args[i + 3])!, ry2 = Double(args[i + 4])!
        let fonteDrag = CGEventSource(stateID: .hidSystemState)
        postar(CGEvent(mouseEventSource: fonteDrag, mouseType: .mouseMoved, mouseCursorPosition: .zero, mouseButton: .left)!, rx1, ry1)
        Thread.sleep(forTimeInterval: 0.05)
        postar(CGEvent(mouseEventSource: fonteDrag, mouseType: .leftMouseDown, mouseCursorPosition: .zero, mouseButton: .left)!, rx1, ry1)
        for passo in 1...12 {
            let fracao = Double(passo) / 12.0
            postar(CGEvent(mouseEventSource: fonteDrag, mouseType: .leftMouseDragged, mouseCursorPosition: .zero, mouseButton: .left)!,
                   rx1 + (rx2 - rx1) * fracao, ry1 + (ry2 - ry1) * fracao)
            Thread.sleep(forTimeInterval: 0.03)
        }
        postar(CGEvent(mouseEventSource: fonteDrag, mouseType: .leftMouseUp, mouseCursorPosition: .zero, mouseButton: .left)!, rx2, ry2)
        i += 5
    case "type":
        digitar(args[i + 1])
        i += 2
    case "key":
        let codigo: CGKeyCode = args[i + 1] == "return" ? 36 : args[i + 1] == "tab" ? 48 : 53
        CGEvent(keyboardEventSource: nil, virtualKey: codigo, keyDown: true)?.post(tap: .cghidEventTap)
        Thread.sleep(forTimeInterval: 0.05)
        CGEvent(keyboardEventSource: nil, virtualKey: codigo, keyDown: false)?.post(tap: .cghidEventTap)
        i += 2
    case "cmd":
        // Cmd+<virtualKeyCode> (ex.: 43 = vírgula, o ⌘, das Configurações).
        let codigoCmd = CGKeyCode(UInt16(args[i + 1])!)
        let baixoCmd = CGEvent(keyboardEventSource: nil, virtualKey: codigoCmd, keyDown: true)
        baixoCmd?.flags = .maskCommand
        baixoCmd?.post(tap: .cghidEventTap)
        Thread.sleep(forTimeInterval: 0.06)
        let cimaCmd = CGEvent(keyboardEventSource: nil, virtualKey: codigoCmd, keyDown: false)
        cimaCmd?.flags = .maskCommand
        cimaCmd?.post(tap: .cghidEventTap)
        i += 2
    case "scroll":
        let rx = Double(args[i + 1])!, ry = Double(args[i + 2])!, delta = Int32(args[i + 3])!
        let evento = CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 1, wheel1: delta, wheel2: 0, wheel3: 0)!
        postar(evento, rx, ry)
        i += 4
    case "wait":
        Thread.sleep(forTimeInterval: Double(args[i + 1])! / 1000.0)
        i += 2
    default:
        fputs("gestos: op desconhecida \(args[i])\n", stderr)
        exit(2)
    }
}
