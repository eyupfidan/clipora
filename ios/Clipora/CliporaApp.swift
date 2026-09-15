import SwiftData
import SwiftUI

@main
struct CliporaApp: App {
    @State private var settings = AppSettings()
    @State private var mobileSession = MobileSessionStore()

    private let container: ModelContainer = {
        let schema = Schema([ClipNote.self, ClipLabel.self, JournalEntry.self, ClipMedia.self])
        let configuration = ModelConfiguration("Clipora", schema: schema)
        do { return try ModelContainer(for: schema, configurations: [configuration]) }
        catch { fatalError("Clipora veri deposu açılamadı: \(error)") }
    }()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(settings)
                .environment(mobileSession)
                .preferredColorScheme(settings.colorScheme)
                .tint(CliporaPalette.amber)
        }
        .modelContainer(container)
    }
}
