// Sonda de line-height: normal no WebKit de sistema (WKWebView) do macOS,
// o mesmo framework que o WKWebView do porte Tauri liga em runtime.
// Carrega a página de sonda mínima (montarPaginaSondaLineHeight) e roda a
// mesma função de medição da fiel (fonteSondaLineHeight) por
// callAsyncJavaScript; grava o JSON da medição no arquivo de saída.
// Uso: swift sonda-webkit-lineheight.swift <probe.html> <sonda.js> <saida.json>
import AppKit
import WebKit
import Foundation

@main
struct SondaWebKit {
    static func main() async {
        let argumentos = CommandLine.arguments
        guard argumentos.count == 4 else {
            FileHandle.standardError.write("uso: sonda-webkit-lineheight.swift <probe.html> <sonda.js> <saida.json>\n".data(using: .utf8)!)
            exit(2)
        }
        let urlPagina = URL(fileURLWithPath: argumentos[1])
        let caminhoSonda = argumentos[2]
        let urlSaida = URL(fileURLWithPath: argumentos[3])
        guard let fonteSonda = try? String(contentsOfFile: caminhoSonda, encoding: .utf8), !fonteSonda.isEmpty else {
            FileHandle.standardError.write("ERRO sonda-webkit-lineheight: sonda.js vazio em \(caminhoSonda)\n".data(using: .utf8)!)
            exit(2)
        }
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        let configuracao = WKWebViewConfiguration()
        let webView = WKWebViewCriar(configuracao)
        webView.loadFileURL(urlPagina, allowingReadAccessTo: urlPagina.deletingLastPathComponent())

        let corpoEspera = "document.readyState === 'complete' && document.title === 'sonda line-height normal'"
        var pronta = false
        for _ in 0..<360 {
            try? await Task.sleep(nanoseconds: 250_000_000)
            if let valor = try? await webView.evaluateJavaScript(corpoEspera, in: nil, contentWorld: .page),
               (valor as? Bool) == true {
                pronta = true
                break
            }
        }
        guard pronta else {
            FileHandle.standardError.write("ERRO sonda-webkit-lineheight: a página de sonda não carregou em 90 s\n".data(using: .utf8)!)
            exit(1)
        }
        let corpo = "return JSON.stringify(await " + fonteSonda + ")"
        do {
            let resultado = try await webView.callAsyncJavaScript(corpo, arguments: [:], in: nil, contentWorld: .page)
            guard let texto = resultado as? String else {
                FileHandle.standardError.write("ERRO sonda-webkit-lineheight: resultado não é string: \(String(describing: resultado))\n".data(using: .utf8)!)
                exit(1)
            }
            try texto.write(to: urlSaida, atomically: true, encoding: .utf8)
            exit(0)
        } catch {
            FileHandle.standardError.write("ERRO sonda-webkit-lineheight: callAsyncJavaScript: \(error)\n".data(using: .utf8)!)
            exit(1)
        }
    }

    static func WKWebViewCriar(_ configuracao: WKWebViewConfiguration) -> WKWebView {
        WKWebView(frame: NSRect(x: 0, y: 0, width: 900, height: 600), configuration: configuracao)
    }
}
