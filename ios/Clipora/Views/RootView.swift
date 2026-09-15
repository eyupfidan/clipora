import SwiftData
import SwiftUI

enum AppDestination: Hashable {
    case notes, journal, archive, trash, work, label(UUID)
}

struct RootView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ClipLabel.position) private var labels: [ClipLabel]
    @Query private var notes: [ClipNote]
    @State private var destination: AppDestination = .notes
    @State private var showsSidebar = false
    @State private var showsSettings = false
    @State private var searchText = ""
    @AppStorage("clipora.defaultLabelsSeeded") private var defaultLabelsSeeded = false

    var body: some View {
        Group {
            if mobileSession.isRestoring {
                ProgressView("Clipora").controlSize(.large)
            } else if !mobileSession.isAuthenticated {
                LoginView()
            } else {
                workspace
            }
        }
        .task(id: mobileSession.isAuthenticated) {
            if mobileSession.isRestoring { await mobileSession.restore() }
            if mobileSession.isAuthenticated { await mobileSession.syncWorkspace(modelContext) }
            else if !mobileSession.isRestoring { clearWorkspace() }
        }
    }

    private var workspace: some View {
        NavigationStack {
            Group {
                switch destination {
                case .notes:
                    NotesBoardView(scope: .active, searchText: searchText)
                case .archive:
                    NotesBoardView(scope: .archive, searchText: searchText)
                case .trash:
                    NotesBoardView(scope: .trash, searchText: searchText)
                case .label(let id):
                    NotesBoardView(scope: .label(id), searchText: searchText)
                case .journal:
                    JournalView()
                case .work:
                    WorkView(searchText: searchText)
                }
            }
            .navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $searchText, prompt: settings.text(.search))
            .refreshable { await mobileSession.syncWorkspace(modelContext) }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button { showsSidebar = true } label: { Image(systemName: "line.3.horizontal") }
                        .accessibilityLabel("Menu")
                }
                ToolbarItem(placement: .principal) {
                    HStack(spacing: 9) { BrandMark(); Text(title).font(.headline).lineLimit(1) }
                }
                ToolbarItemGroup(placement: .topBarTrailing) {
                    if isNotesDestination {
                        Button { settings.usesGrid.toggle() } label: {
                            Image(systemName: settings.usesGrid ? "rectangle.grid.2x2" : "list.bullet")
                        }
                        .accessibilityLabel(settings.text(settings.usesGrid ? .gridView : .listView))
                    }
                    Button { showsSettings = true } label: { Image(systemName: "gearshape") }
                        .accessibilityLabel(settings.text(.settings))
                }
            }
        }
        .sheet(isPresented: $showsSidebar) {
            SidebarView(destination: $destination, isPresented: $showsSidebar)
                .presentationDetents([.large])
                .presentationDragIndicator(.visible)
        }
        .sheet(isPresented: $showsSettings) { SettingsView() }
        .task { if labels.isEmpty && !mobileSession.isAuthenticated { seedDefaultLabelsIfNeeded() } }
    }

    private var isNotesDestination: Bool {
        switch destination { case .notes, .archive, .trash, .label: true; default: false }
    }

    private var title: String {
        switch destination {
        case .notes: settings.text(.notes)
        case .journal: settings.text(.journal)
        case .archive: settings.text(.archive)
        case .trash: settings.text(.trash)
        case .work: settings.text(.work)
        case .label(let id): labels.first(where: { $0.id == id })?.name ?? settings.text(.labels)
        }
    }

    private func seedDefaultLabelsIfNeeded() {
        guard !defaultLabelsSeeded else { return }
        let defaults = [
            ("Sağlık", "heart.text.square"), ("Projeler", "ruler"), ("Eğitim", "graduationcap"),
            ("Hedefler", "trophy"), ("Seyahat", "airplane"), ("İlham", "paintpalette"),
            ("Alıntılar", "quote.opening"), ("Belgeler", "doc.text")
        ]
        for (index, value) in defaults.enumerated() {
            modelContext.insert(ClipLabel(name: value.0, icon: value.1, position: index))
        }
        try? modelContext.save()
        defaultLabelsSeeded = true
    }

    private func clearWorkspace() {
        if let values = try? modelContext.fetch(FetchDescriptor<ClipMedia>()) { values.forEach { modelContext.delete($0) } }
        if let values = try? modelContext.fetch(FetchDescriptor<ClipNote>()) { values.forEach { modelContext.delete($0) } }
        if let values = try? modelContext.fetch(FetchDescriptor<ClipLabel>()) { values.forEach { modelContext.delete($0) } }
        if let values = try? modelContext.fetch(FetchDescriptor<JournalEntry>()) { values.forEach { modelContext.delete($0) } }
        try? modelContext.save()
    }
}
