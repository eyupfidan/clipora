import SwiftData
import SwiftUI

struct SidebarView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ClipLabel.position) private var labels: [ClipLabel]
    @Query private var notes: [ClipNote]
    @Binding var destination: AppDestination
    @Binding var isPresented: Bool
    @State private var newLabelName = ""
    @State private var showsNewLabel = false
    @State private var labelError = ""

    var body: some View {
        NavigationStack {
            List {
                Section {
                    destinationRow(.notes, .notes, "lightbulb")
                    destinationRow(.journal, .journal, "book.closed")
                    destinationRow(.archive, .archive, "archivebox")
                    destinationRow(.trash, .trash, "trash")
                    destinationRow(.work, .work, "briefcase")
                }
                Section {
                    ForEach(labels) { label in
                        Button { select(.label(label.id)) } label: {
                            HStack {
                                Image(systemName: label.icon ?? "tag")
                                Text(label.name)
                                Spacer()
                                Text("\(activeCount(for: label))").foregroundStyle(.secondary)
                            }
                        }
                        .foregroundStyle(isSelected(.label(label.id)) ? CliporaPalette.text : .primary)
                        .listRowBackground(isSelected(.label(label.id)) ? CliporaPalette.yellow.opacity(0.24) : Color.clear)
                    }
                    .onMove(perform: moveLabels)
                    .onDelete(perform: deleteLabels)
                    Button { showsNewLabel = true } label: { Label(settings.text(.addLabel), systemImage: "plus") }
                } header: {
                    Text(settings.text(.labels))
                }
            }
            .navigationTitle("Clipora")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { EditButton() }
                ToolbarItem(placement: .confirmationAction) {
                    Button(settings.text(.close)) { isPresented = false }
                }
            }
            .alert(settings.text(.addLabel), isPresented: $showsNewLabel) {
                TextField(settings.text(.labelName), text: $newLabelName)
                Button(settings.text(.cancel), role: .cancel) { resetLabelDraft() }
                Button(settings.text(.save)) { createLabel() }
            } message: {
                if !labelError.isEmpty { Text(labelError) }
            }
        }
    }

    @ViewBuilder private func destinationRow(_ item: AppDestination, _ key: L10n, _ icon: String) -> some View {
        Button { select(item) } label: { Label(settings.text(key), systemImage: icon) }
            .foregroundStyle(isSelected(item) ? CliporaPalette.text : .primary)
            .listRowBackground(isSelected(item) ? CliporaPalette.yellow.opacity(0.24) : Color.clear)
    }

    private func select(_ item: AppDestination) { destination = item; isPresented = false }
    private func isSelected(_ item: AppDestination) -> Bool { destination == item }
    private func activeCount(for label: ClipLabel) -> Int {
        notes.filter { !$0.isDeleted && !$0.isArchived && $0.labelIDs.contains(label.id) }.count
    }
    private func createLabel() {
        let name = newLabelName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty else { return }
        guard !labels.contains(where: { $0.name.localizedCaseInsensitiveCompare(name) == .orderedSame }) else {
            labelError = settings.text(.duplicateLabel); showsNewLabel = true; return
        }
        resetLabelDraft()
        Task {
            do { try await mobileSession.createLabel(name: name); await mobileSession.syncWorkspace(modelContext) }
            catch { mobileSession.errorMessage = error.localizedDescription }
        }
    }
    private func resetLabelDraft() { newLabelName = ""; labelError = "" }
    private func moveLabels(from source: IndexSet, to destination: Int) {
        var reordered = labels
        reordered.move(fromOffsets: source, toOffset: destination)
        for (index, label) in reordered.enumerated() { label.position = index }
        try? modelContext.save()
        let remoteIDs = reordered.compactMap(\.remoteID)
        if remoteIDs.count == reordered.count { Task { try? await mobileSession.reorderLabels(remoteIDs) } }
    }
    private func deleteLabels(at offsets: IndexSet) {
        for index in offsets {
            let label = labels[index]
            let remoteID = label.remoteID
            if destination == .label(label.id) { destination = .notes }
            for note in notes where note.labelIDs.contains(label.id) {
                note.labelIDs.removeAll { $0 == label.id }
                if note.labelIDs.isEmpty { note.showOnHomepage = true }
            }
            modelContext.delete(label)
            if let remoteID { Task { try? await mobileSession.deleteLabel(remoteID: remoteID) } }
        }
        try? modelContext.save()
    }
}
