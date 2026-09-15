import SwiftUI

struct SettingsView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        @Bindable var settings = settings
        NavigationStack {
            Form {
                Section(settings.text(.appearance)) {
                    Picker(settings.text(.appearance), selection: $settings.theme) {
                        Label(settings.text(.themeSystem), systemImage: "circle.lefthalf.filled").tag(AppSettings.Theme.system)
                        Label(settings.text(.themeLight), systemImage: "sun.max").tag(AppSettings.Theme.light)
                        Label(settings.text(.themeDark), systemImage: "moon").tag(AppSettings.Theme.dark)
                    }.pickerStyle(.inline)
                }
                Section(settings.text(.language)) {
                    Picker(settings.text(.language), selection: $settings.language) {
                        Text("Türkçe").tag(AppSettings.Language.turkish)
                        Text("English").tag(AppSettings.Language.english)
                    }.pickerStyle(.inline)
                }
                Section {
                    LabeledContent("Sürüm", value: "1.0.0")
                    Text("Veriler yalnızca bu cihazdaki SwiftData deposunda tutulur.")
                        .font(.footnote).foregroundStyle(.secondary)
                } header: { Text("Clipora") }
                Section {
                    if let email = mobileSession.user?.email { LabeledContent("E-posta", value: email) }
                    Button("Oturumu kapat", role: .destructive) {
                        Task { await mobileSession.logout(); dismiss() }
                    }
                }
            }
            .navigationTitle(settings.text(.settings))
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(settings.text(.done)) { dismiss() } } }
        }
    }
}
