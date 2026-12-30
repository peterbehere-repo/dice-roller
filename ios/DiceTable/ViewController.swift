import UIKit
import WebKit

/// Standalone Dice Table for iOS. The bundled web app (index.html + vendor/)
/// lives in the app bundle under www/ and is served by a WKURLSchemeHandler on
/// the virtual origin dicetable://app/. Nothing is loaded from the network:
/// there are no remote URLs and no network code in the app at all.
final class ViewController: UIViewController, WKNavigationDelegate {

    private static let scheme = "dicetable"
    private static let origin = "dicetable://app"
    private var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.047, green: 0.063, blue: 0.078, alpha: 1) // #0c1014

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(AssetSchemeHandler(), forURLScheme: ViewController.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        webView = WKWebView(frame: view.bounds, configuration: config)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        webView.scrollView.backgroundColor = view.backgroundColor
        webView.scrollView.bounces = false
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.navigationDelegate = self
        view.addSubview(webView)

        webView.load(URLRequest(url: URL(string: ViewController.origin + "/index.html")!))
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        UIApplication.shared.isIdleTimerDisabled = true // keep the table awake
        setNeedsStatusBarAppearanceUpdate()
    }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom] }
    // Follow the phone's physical orientation (portrait, landscape, upside-down).
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .all }

    // Stay inside the bundled app: no external navigation.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url, url.scheme == ViewController.scheme {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }
}

/// Serves files from the app bundle's www/ folder for dicetable://app/<path>.
final class AssetSchemeHandler: NSObject, WKURLSchemeHandler {

    private static let mime: [String: String] = [
        "html": "text/html", "htm": "text/html",
        "js": "text/javascript", "mjs": "text/javascript",
        "css": "text/css", "json": "application/json",
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
        "svg": "image/svg+xml", "gif": "image/gif", "webp": "image/webp",
        "wav": "audio/wav", "mp3": "audio/mpeg", "ogg": "audio/ogg",
        "ico": "image/x-icon", "txt": "text/plain", "md": "text/plain"
    ]

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url, url.scheme == "dicetable" else {
            fail(urlSchemeTask, 400, "Bad Request")
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        if path.contains("..") {
            fail(urlSchemeTask, 403, "Forbidden")
            return
        }
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("www", isDirectory: true) else {
            fail(urlSchemeTask, 404, "Not Found")
            return
        }
        let fileURL = root.appendingPathComponent(String(path.dropFirst()))
        guard let data = try? Data(contentsOf: fileURL) else {
            fail(urlSchemeTask, 404, "Not Found")
            return
        }
        let ext = fileURL.pathExtension.lowercased()
        let mime = AssetSchemeHandler.mime[ext] ?? "application/octet-stream"
        let headers = [
            "Content-Type": mime,
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache",
            "Access-Control-Allow-Origin": "*"
        ]
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private func fail(_ task: WKURLSchemeTask, _ status: Int, _ reason: String) {
        if let url = task.request.url,
           let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1",
                                          headerFields: ["Content-Type": "text/plain"]) {
            task.didReceive(response)
            task.didReceive(reason.data(using: .utf8) ?? Data())
            task.didFinish()
        } else {
            task.didFailWithError(NSError(domain: "DiceTable", code: status))
        }
    }
}
