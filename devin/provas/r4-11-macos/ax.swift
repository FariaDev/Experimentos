import AppKit
import ApplicationServices

func attr(_ element: AXUIElement, _ key: String) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyAttributeValue(element, key as CFString, &value) == .success ? value : nil
}

func visit(_ element: AXUIElement, _ depth: Int) {
    guard depth < 40 else { return }
    let fields = ["AXRole", "AXTitle", "AXDescription", "AXValue", "AXIdentifier"]
        .map { attr(element, $0) as? String ?? "" }
        .map { $0.replacingOccurrences(of: "\n", with: " ") }
    if fields.dropFirst().contains(where: { !$0.isEmpty }) {
        var point = CGPoint.zero
        var size = CGSize.zero
        if let pos = attr(element, "AXPosition"), let sz = attr(element, "AXSize"),
           CFGetTypeID(pos) == AXValueGetTypeID(), CFGetTypeID(sz) == AXValueGetTypeID() {
            AXValueGetValue(pos as! AXValue, .cgPoint, &point)
            AXValueGetValue(sz as! AXValue, .cgSize, &size)
        }
        print("\(Int(point.x)),\(Int(point.y)),\(Int(size.width)),\(Int(size.height))\t" + fields.joined(separator: "\t"))
    }
    for child in attr(element, "AXChildren") as? [AXUIElement] ?? [] { visit(child, depth + 1) }
}

guard AXIsProcessTrusted(), CommandLine.arguments.count == 2,
      let pid = Int32(CommandLine.arguments[1]) else { exit(2) }
let app = AXUIElementCreateApplication(pid)
for window in attr(app, "AXWindows") as? [AXUIElement] ?? [] { visit(window, 0) }
