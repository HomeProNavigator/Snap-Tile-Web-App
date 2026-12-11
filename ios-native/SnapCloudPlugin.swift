import Capacitor

@objc(SnapCloudPlugin)
public class SnapCloudPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SnapCloudPlugin"
    public let jsName = "SnapCloud"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
    ]

    private let key = "snaptile-v1"
    private let limit = 700_000

    public override func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(remoteChange(_:)),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
            object: NSUbiquitousKeyValueStore.default
        )
        NSUbiquitousKeyValueStore.default.synchronize()
    }

    @objc func load(_ call: CAPPluginCall) {
        let store = NSUbiquitousKeyValueStore.default
        store.synchronize()
        call.resolve(["json": store.string(forKey: key) ?? ""])
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else {
            call.reject("Missing save")
            return
        }
        guard json.utf8.count <= limit else {
            call.reject("Save is too large for iCloud")
            return
        }
        let store = NSUbiquitousKeyValueStore.default
        store.set(json, forKey: key)
        store.synchronize()
        call.resolve()
    }

    @objc private func remoteChange(_ note: Notification) {
        let json = NSUbiquitousKeyValueStore.default.string(forKey: key) ?? ""
        notifyListeners("change", data: ["json": json])
    }
}
