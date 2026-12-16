import ApplicationServices
import Foundation

// Pressiona um botão AX pelo título (ou trecho dele) nas provas do
// WKWebView, onde cliques por fração da janela erram o alvo entre
// boots (opencode-paridade-estrutural, medido no diálogo de
// Configurações). Uso:
//   swift ax-pressionar.swift <pid> <trechoDoTitulo>
// Casa título/descrição exatos primeiro e trecho depois; pressiona o
// primeiro visível (largura > 0). Sai 0 com "ok ..." e ≠0 se não achar.
// Terceiro argumento opcional: índice (0-based) entre os casados —
// para o popover de modelos, onde o chip e o item da lista dividem o
// mesmo trecho do nome (opencode-paridade-estrutural).
guard CommandLine.arguments.count > 2, let pid = Int32(CommandLine.arguments[1]) else {
    fputs("uso: swift ax-pressionar.swift <pid> <trechoDoTitulo> [indice]\n", stderr)
    exit(2)
}
let trecho = CommandLine.arguments[2]
let indice = CommandLine.arguments.count > 3 ? (Int(CommandLine.arguments[3]) ?? 0) : 0

func atributo(_ el: AXUIElement, _ nome: String) -> String {
    var v: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, nome as CFString, &v) == .success, let valor = v else { return "" }
    if let s = valor as? String { return s }
    if let n = valor as? NSNumber { return n.stringValue }
    return ""
}

func filhos(_ el: AXUIElement) -> [AXUIElement] {
    var v: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXChildrenAttribute as CFString, &v) == .success,
          let lista = v as? [AXUIElement] else { return [] }
    return lista
}

func buscarTodos() -> [AXUIElement] {
    let app = AXUIElementCreateApplication(pid)
    /* O WKWebView só monta a subárvore web depois do toque de foco
       (mesma sonda do ax-arvore.swift, fatia 16). */
    var tocado: CFTypeRef?
    _ = AXUIElementCopyAttributeValue(app, kAXFocusedUIElementAttribute as CFString, &tocado)
    var fila: [AXUIElement] = []
    for janela in filhos(app) {
        _ = AXUIElementCopyAttributeValue(janela, kAXFocusedUIElementAttribute as CFString, &tocado)
        Thread.sleep(forTimeInterval: 0.3)
        fila.append(contentsOf: filhos(janela))
    }
    /* Exato antes do trecho: "Configurações" também vive no rótulo
       "Nova matéria (abre as Configurações)" — medido, o primeiro
       visível da lista era o botão errado. */
    var exatos: [AXUIElement] = []
    var parciais: [AXUIElement] = []
    var visitados = 0
    while !fila.isEmpty && visitados < 6000 {
        let el = fila.removeFirst()
        visitados += 1
        let titulo = atributo(el, kAXTitleAttribute as String)
        let descricao = atributo(el, kAXDescriptionAttribute as String)
        if titulo == trecho || descricao == trecho {
            exatos.append(el)
        } else if titulo.localizedCaseInsensitiveContains(trecho)
            || descricao.localizedCaseInsensitiveContains(trecho) {
            parciais.append(el)
        }
        fila.append(contentsOf: filhos(el))
    }
    return exatos + parciais
}

func larguraDe(_ el: AXUIElement) -> Double {
    var ref: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXSizeAttribute as CFString, &ref) == .success,
          let bruto = ref else { return -1 }
    let valorTamanho = unsafeBitCast(bruto, to: AXValue.self)
    guard AXValueGetType(valorTamanho) == .cgSize else { return -1 }
    var tamanho = CGSize.zero
    AXValueGetValue(valorTamanho, .cgSize, &tamanho)
    return tamanho.width
}

let achados = buscarTodos()
guard !achados.isEmpty else {
    fputs("ax-pressionar: '\(trecho)' não achado na árvore AX\n", stderr)
    exit(1)
}
/* Modo contar (3º argumento "contar"): só imprime quantos casados
   estão visíveis, sem pressionar — para o harness saber se o
   popover já está aberto antes de decidir se pressiona o chip. */
if CommandLine.arguments.count > 3 && CommandLine.arguments[3] == "contar" {
    let visiveisContar = achados.filter { larguraDe($0) > 0 }
    print(visiveisContar.isEmpty ? achados.count : visiveisContar.count)
    exit(0)
}
/* Modo retangulo (3º argumento "retangulo", 4º o índice): imprime
   "x y w h" do casado em coordenadas de tela, sem pressionar — o
   harness converte para fração da janela e clica com mouse real
   (o AXPress não dispara o handler de pick do item no WKWebView). */
func retanguloDe(_ el: AXUIElement) -> (Double, Double, Double, Double)? {
    var refPos: CFTypeRef?
    var refTam: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXPositionAttribute as CFString, &refPos) == .success,
          AXUIElementCopyAttributeValue(el, kAXSizeAttribute as CFString, &refTam) == .success,
          let brutoPos = refPos, let brutoTam = refTam else { return nil }
    let valorPos = unsafeBitCast(brutoPos, to: AXValue.self)
    let valorTam = unsafeBitCast(brutoTam, to: AXValue.self)
    guard AXValueGetType(valorPos) == .cgPoint, AXValueGetType(valorTam) == .cgSize else { return nil }
    var ponto = CGPoint.zero
    var tamanho = CGSize.zero
    AXValueGetValue(valorPos, .cgPoint, &ponto)
    AXValueGetValue(valorTam, .cgSize, &tamanho)
    return (ponto.x, ponto.y, tamanho.width, tamanho.height)
}
if CommandLine.arguments.count > 3 && CommandLine.arguments[3] == "retangulo" {
    let indiceRet = CommandLine.arguments.count > 4 ? (Int(CommandLine.arguments[4]) ?? 0) : 0
    let visiveisRet = achados.filter { larguraDe($0) > 0 }
    let candidatosRet = visiveisRet.isEmpty ? achados : visiveisRet
    guard indiceRet < candidatosRet.count, let r = retanguloDe(candidatosRet[indiceRet]) else {
        fputs("ax-pressionar: retângulo indisponível para '\(trecho)'#\(indiceRet)\n", stderr)
        exit(1)
    }
    print("\(r.0) \(r.1) \(r.2) \(r.3)")
    exit(0)
}
let visiveis = achados.filter { larguraDe($0) > 0 }
let candidatos = visiveis.isEmpty ? achados : visiveis
guard indice < candidatos.count else {
    fputs("ax-pressionar: índice \(indice) fora dos \(candidatos.count) casados de '\(trecho)'\n", stderr)
    exit(1)
}
let alvo = candidatos[indice]
let erro = AXUIElementPerformAction(alvo, kAXPressAction as CFString)
guard erro == .success else {
    fputs("ax-pressionar: pressionar '\(trecho)' falhou (AXError \(erro.rawValue))\n", stderr)
    exit(1)
}
print("ok pressionado='\(atributo(alvo, kAXTitleAttribute as String))' total=\(achados.count)")
