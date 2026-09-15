import SwiftData
import SwiftUI

enum NotesScope: Equatable {
    case active, archive, trash, label(UUID)
}
struct NotesBoardView: View {
    @Environment(AppSettings.self) private var settings
    @Query private var allNotes: [ClipNote]
    @Query(sort: \ClipLabel.position) private var labels: [ClipLabel]
    let scope: NotesScope
    let searchText: String
    @State private var editedNote: ClipNote?
    @State private var createsNote = false

    private var notes: [ClipNote] {
        allNotes.filter { note in
            let inScope: Bool = switch scope {
            case .active: !note.isDeleted && !note.isArchived && note.showOnHomepage
            case .archive: !note.isDeleted && note.isArchived
            case .trash: note.isDeleted
            case .label(let id): !note.isDeleted && !note.isArchived && note.labelIDs.contains(id)
            }
            let query = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
            return inScope && (query.isEmpty || note.title.localizedCaseInsensitiveContains(query) || note.content.localizedCaseInsensitiveContains(query) || note.checklist.contains { $0.text.localizedCaseInsensitiveContains(query) })
        }
        .sorted {
            if $0.isPinned != $1.isPinned { return $0.isPinned }
            if $0.position != $1.position { return $0.position < $1.position }
            return $0.updatedAt > $1.updatedAt
        }
    }

    var body: some View {
        ScrollView {
            LazyVStack(spacing: 20) {
                if scope == .active {
                    TakeNoteBar { createsNote = true }
                        .padding(.horizontal).padding(.top, 8)
                }
                if notes.isEmpty {
                    EmptyState(icon: emptyIcon, text: emptyText).frame(minHeight: 420)
                } else {
                    let pinned = notes.filter(\.isPinned)
                    let others = notes.filter { !$0.isPinned }
                    if !pinned.isEmpty && scope == .active {
                        noteSection(settings.text(.pinned), notes: pinned)
                        if !others.isEmpty { noteSection(settings.text(.others), notes: others) }
                    } else {
                        noteSection(nil, notes: notes)
                    }
                }
            }
            .padding(.bottom, 36)
        }
        .background(Color(uiColor: .systemGroupedBackground))
        .sheet(isPresented: $createsNote) { NoteEditorView(note: nil) }
        .sheet(item: $editedNote) { note in NoteEditorView(note: note) }
    }

    @ViewBuilder private func noteSection(_ title: String?, notes: [ClipNote]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            if let title { Text(title.uppercased()).font(.caption.weight(.semibold)).foregroundStyle(.secondary).padding(.horizontal) }
            LazyVGrid(columns: settings.usesGrid ? [GridItem(.adaptive(minimum: 165), spacing: 12)] : [GridItem(.flexible())], spacing: 12) {
                ForEach(notes) { note in
                    NoteCardView(note: note, labels: labels, scope: scope) { editedNote = note }
                }
            }.padding(.horizontal)
        }
    }

    private var emptyIcon: String { scope == .trash ? "trash" : scope == .archive ? "archivebox" : "lightbulb" }
    private var emptyText: String {
        if !searchText.isEmpty { return settings.text(.emptySearch) }
        return switch scope { case .active: settings.text(.emptyNotes); case .archive: settings.text(.emptyArchive); case .trash: settings.text(.emptyTrash); case .label: settings.text(.emptyLabel) }
    }
}

private struct TakeNoteBar: View {
    @Environment(AppSettings.self) private var settings
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack {
                Text(settings.text(.takeNote)).foregroundStyle(.secondary)
                Spacer()
                Image(systemName: "checklist"); Image(systemName: "photo")
            }
            .padding(.horizontal, 16).frame(height: 50).background(.background)
            .clipShape(RoundedRectangle(cornerRadius: 12)).overlay(RoundedRectangle(cornerRadius: 12).stroke(CliporaPalette.border))
            .shadow(color: .black.opacity(0.08), radius: 3, y: 1)
        }.buttonStyle(.plain)
    }
}
