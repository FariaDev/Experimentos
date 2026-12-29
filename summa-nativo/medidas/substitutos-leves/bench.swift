import Cocoa
import WebKit
import Darwin
func foot(_ pid: Int32) -> Double {
  guard pid > 0 else { return 0 }
  var r = rusage_info_v4()
  let ok = withUnsafeMutablePointer(to: &r) { p in p.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(pid, RUSAGE_INFO_V4, $0) } }
  return ok == 0 ? Double(r.ri_phys_footprint) / 1048576 : -1
}
class D: NSObject, NSApplicationDelegate {
  var win: NSWindow!; var view: WKWebView!; var tries = 0
  func applicationDidFinishLaunching(_ n: Notification) {
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent()
    win = NSWindow(contentRect: NSRect(x: 60, y: 60, width: 900, height: 700), styleMask: [.titled], backing: .buffered, defer: false)
    view = WKWebView(frame: win.contentView!.bounds, configuration: c); win.contentView!.addSubview(view)
    win.orderFrontRegardless(); view.load(URLRequest(url: URL(string: CommandLine.arguments[1])!))
    Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { _ in
      self.tries += 1
      if self.tries > 480 { print("TIMEOUT"); exit(1) }
      self.view.evaluateJavaScript("window.__r||''") { v, _ in
        guard let s = v as? String, !s.isEmpty else { return }
        self.tries = -9999
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
          let a = foot((self.view.value(forKey: "_webProcessIdentifier") as? Int32) ?? 0)
          let g = foot((self.view.value(forKey: "_gpuProcessIdentifier") as? Int32) ?? 0)
          print(s, String(format: "web=%.0fMB gpu=%.0fMB", a, g)); exit(0)
        }
      }
    }
  }
}
let app = NSApplication.shared; let d = D(); app.delegate = d; app.setActivationPolicy(.accessory); app.run()
