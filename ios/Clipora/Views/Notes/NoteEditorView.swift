import PhotosUI
import SwiftData
import SwiftUI
import UniformTypeIdentifiers
import UIKit

private struct MediaDraft: Identifiable {
    let id: UUID
    let existingID: UUID?
    let remoteID: String?
    let kind: ClipMediaKind
    let fileName: String
    let mimeType: String
    let data: Data
}

struct NoteEditorView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \ClipLabel.position) private var labels: [ClipLabel]
    @Query private var allMedia: [ClipMedia]
    let note: ClipNote?
    private let draftID: UUID

    @State private var title: String
    @State private var content: String
    @State private var colorHex: String
    @State private var isPinned: Bool
    @State private var showOnHomepage: Bool
    @State private var isChecklist: Bool
    @State private var checklist: [ChecklistItem]
    @State private var selectedLabelIDs: Set<UUID>
    @State private var mediaDrafts: [MediaDraft] = []
    @State private var selectedPhotos: [PhotosPickerItem] = []
    @State private var importsFiles = false
    @State private var errorMessage = ""

    init(note: ClipNote?) {
        self.note = note
        draftID = note?.id ?? UUID()
        _title = State(initialValue: note?.title ?? "")
        _content = State(initialValue: note?.content ?? "")
        _colorHex = State(initialValue: note?.colorHex ?? CliporaPalette.noteColors[0])
        _isPinned = State(initialValue: note?.isPinned ?? false)
        _showOnHomepage = State(initialValue: note?.showOnHomepage ?? true)
        _isChecklist = State(initialValue: note?.isChecklist ?? false)
        _checklist = State(initialValue: note?.checklist.isEmpty == false ? note!.checklist : [ChecklistItem()])
        _selectedLabelIDs = State(initialValue: Set(note?.labelIDs ?? []))
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    TextField(settings.text(.title), text: $title, axis: .vertical)
                        .font(.title3.weight(.semibold)).textFieldStyle(.plain)
                    mediaSection
                    if isChecklist { checklistEditor } else {
                        TextField(settings.text(.takeNote), text: $content, axis: .vertical)
                            .lineLimit(5...20).textFieldStyle(.plain)
                    }
                    if !errorMessage.isEmpty { Text(errorMessage).font(.footnote).foregroundStyle(.red) }
                    Divider()
                    labelSection
                    Toggle(settings.text(.showOnHomepage), isOn: $showOnHomepage)
                    timestampSection
                }
                .padding(18)
                .background(Color(hex: colorHex))
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .overlay(RoundedRectangle(cornerRadius: 16).stroke(CliporaPalette.border))
                .padding()
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle(note == nil ? settings.text(.newNote) : settings.text(.edit))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(settings.text(.cancel)) { dismiss() } }
                ToolbarItemGroup(placement: .topBarTrailing) {
                    Menu { colorMenu } label: { Image(systemName: "paintpalette") }.accessibilityLabel("Color")
                    Button { isPinned.toggle() } label: { Image(systemName: isPinned ? "pin.fill" : "pin") }
                    Button(settings.text(.save)) { save() }.fontWeight(.semibold)
                }
                ToolbarItemGroup(placement: .bottomBar) {
                    PhotosPicker(selection: $selectedPhotos, maxSelectionCount: max(0, 6 - imageDrafts.count), matching: .images) {
                        Label(settings.text(.addImage), systemImage: "photo")
                    }
                    Button { importsFiles = true } label: { Label(settings.text(.addFile), systemImage: "paperclip") }
                    Spacer()
                    Button { toggleChecklist() } label: { Label(settings.text(.checklist), systemImage: "checklist") }
                }
            }
            .task { loadExistingMedia() }
            .onChange(of: selectedPhotos) { _, items in Task { await loadPhotos(items) } }
            .fileImporter(isPresented: $importsFiles, allowedContentTypes: [.item], allowsMultipleSelection: true, onCompletion: importFiles)
        }
    }

    private var imageDrafts: [MediaDraft] { mediaDrafts.filter { $0.kind == .image } }
    private var attachmentDrafts: [MediaDraft] { mediaDrafts.filter { $0.kind == .attachment } }

    @ViewBuilder private var mediaSection: some View {
        if !imageDrafts.isEmpty {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 120), spacing: 8)], spacing: 8) {
                ForEach(imageDrafts) { item in
                    if let image = UIImage(data: item.data) {
                        ZStack(alignment: .topTrailing) {
                            Image(uiImage: image).resizable().scaledToFill().frame(height: 125).clipped().clipShape(RoundedRectangle(cornerRadius: 10))
                            removeButton(item)
                        }
                    }
                }
            }
        }
        ForEach(attachmentDrafts) { item in
            HStack { Image(systemName: "doc"); Text(item.fileName).lineLimit(1); Spacer(); removeButton(item) }
                .padding(10).background(.black.opacity(0.06), in: RoundedRectangle(cornerRadius: 10))
        }
    }

    private func removeButton(_ item: MediaDraft) -> some View {
        Button { mediaDrafts.removeAll { $0.id == item.id } } label: {
            Image(systemName: "xmark.circle.fill").symbolRenderingMode(.palette).foregroundStyle(.white, .black.opacity(0.65)).font(.title3).padding(5)
        }.buttonStyle(.plain).accessibilityLabel("Remove")
    }

    private var checklistEditor: some View {
        VStack(spacing: 8) {
            ForEach($checklist) { $item in
                HStack(alignment: .top) {
                    Button { item.isChecked.toggle() } label: { Image(systemName: item.isChecked ? "checkmark.square.fill" : "square") }
                    TextField("Liste öğesi", text: $item.text, axis: .vertical).strikethrough(item.isChecked)
                    Button(role: .destructive) { checklist.removeAll { $0.id == item.id } } label: { Image(systemName: "xmark") }
                }
            }
            Button { checklist.append(ChecklistItem()) } label: { Label("Liste öğesi", systemImage: "plus") }.frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var labelSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(settings.text(.labels)).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            if labels.isEmpty { Text(settings.text(.noLabels)).foregroundStyle(.secondary) }
            else {
                FlowLayout(spacing: 7) {
                    ForEach(labels) { label in
                        Button {
                            if selectedLabelIDs.contains(label.id) { selectedLabelIDs.remove(label.id) } else { selectedLabelIDs.insert(label.id) }
                        } label: {
                            Label(label.name, systemImage: selectedLabelIDs.contains(label.id) ? "checkmark.circle.fill" : "circle")
                                .font(.caption).padding(.horizontal, 10).padding(.vertical, 7)
                                .background(selectedLabelIDs.contains(label.id) ? CliporaPalette.yellow.opacity(0.25) : Color.black.opacity(0.06), in: Capsule())
                        }.buttonStyle(.plain)
                    }
                }
            }
        }
    }

    private var timestampSection: some View {
        Group {
            if let note {
                VStack(alignment: .leading, spacing: 3) {
                    Text("\(settings.text(.updated)): \(note.updatedAt.formatted(date: .abbreviated, time: .shortened))")
                    Text("\(settings.text(.created)): \(note.createdAt.formatted(date: .abbreviated, time: .shortened))")
                }.font(.caption).foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder private var colorMenu: some View {
        ForEach(CliporaPalette.noteColors, id: \.self) { hex in
            Button { colorHex = hex } label: { Label(hex, systemImage: colorHex == hex ? "checkmark.circle.fill" : "circle.fill") }
        }
    }

    private func toggleChecklist() {
        if isChecklist {
            content = checklist.map(\.text).filter { !$0.isEmpty }.joined(separator: "\n")
            isChecklist = false
        } else {
            let rows = content.split(separator: "\n", omittingEmptySubsequences: false).map { ChecklistItem(text: String($0)) }
            checklist = rows.isEmpty ? [ChecklistItem()] : rows
            content = ""; isChecklist = true
        }
    }

    private func loadExistingMedia() {
        guard mediaDrafts.isEmpty, note != nil else { return }
        mediaDrafts = allMedia.filter { $0.ownerID == draftID && $0.ownerType == "note" }.map {
            MediaDraft(id: $0.id, existingID: $0.id, remoteID: $0.remoteID, kind: $0.kind, fileName: $0.fileName, mimeType: $0.mimeType, data: $0.data)
        }
    }

    @MainActor private func loadPhotos(_ items: [PhotosPickerItem]) async {
        for item in items.prefix(max(0, 6 - imageDrafts.count)) {
            guard let data = try? await item.loadTransferable(type: Data.self), data.count <= 4 * 1_024 * 1_024 else {
                errorMessage = "Görseller en fazla 4 MB olabilir."; continue
            }
            mediaDrafts.append(MediaDraft(id: UUID(), existingID: nil, remoteID: nil, kind: .image, fileName: "image-\(UUID().uuidString.prefix(8)).jpg", mimeType: "image/jpeg", data: data))
        }
        selectedPhotos = []
    }

    private func importFiles(_ result: Result<[URL], Error>) {
        guard case .success(let urls) = result else { return }
        for url in urls.prefix(max(0, 10 - attachmentDrafts.count)) {
            let accessed = url.startAccessingSecurityScopedResource()
            defer { if accessed { url.stopAccessingSecurityScopedResource() } }
            guard let data = try? Data(contentsOf: url), data.count <= 10 * 1_024 * 1_024 else {
                errorMessage = "Dosyalar en fazla 10 MB olabilir."; continue
            }
            mediaDrafts.append(MediaDraft(id: UUID(), existingID: nil, remoteID: nil, kind: .attachment, fileName: url.lastPathComponent, mimeType: UTType(filenameExtension: url.pathExtension)?.preferredMIMEType ?? "application/octet-stream", data: data))
        }
    }

    private func save() {
        let cleanChecklist = checklist.filter { !$0.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
        let hasContent = !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !cleanChecklist.isEmpty || !mediaDrafts.isEmpty
        guard hasContent else { dismiss(); return }
        let target = note ?? ClipNote(id: draftID)
        target.title = title; target.content = content; target.colorHex = colorHex; target.isPinned = isPinned
        target.showOnHomepage = selectedLabelIDs.isEmpty ? true : showOnHomepage
        target.isChecklist = isChecklist; target.checklist = cleanChecklist; target.labelIDs = Array(selectedLabelIDs); target.updatedAt = .now
        if note == nil { target.position = 0; modelContext.insert(target) }

        let current = allMedia.filter { $0.ownerID == draftID && $0.ownerType == "note" }
        let kept = Set(mediaDrafts.compactMap(\.existingID))
        for item in current where !kept.contains(item.id) { modelContext.delete(item) }
        try? modelContext.save()

        let remoteLabelIDs = labels.filter { selectedLabelIDs.contains($0.id) }.compactMap(\.remoteID)
        let serverContent = isChecklist ? cleanChecklist.map { "- [\($0.isChecked ? "x" : " ")] \($0.text)" }.joined(separator: "\n") : content
        let payload: [String: Any] = [
            "title": title, "content": serverContent, "color": colorHex, "isPinned": isPinned,
            "showOnHomepage": target.showOnHomepage, "labelIds": remoteLabelIDs,
            "imageIds": imageDrafts.compactMap(\.remoteID), "attachmentIds": attachmentDrafts.compactMap(\.remoteID)
        ]
        let uploads = mediaDrafts.filter { $0.remoteID == nil }.map {
            UploadFile(field: $0.kind == .image ? "images" : "attachments", name: $0.fileName, mimeType: $0.mimeType, data: $0.data)
        }
        let existingRemoteID = target.remoteID
        Task {
            do {
                let remote = try await mobileSession.saveNote(remoteID: existingRemoteID, payload: payload, files: uploads)
                target.remoteID = remote.id
                allMedia.filter { $0.ownerID == target.id && $0.ownerType == "note" && $0.remoteID == nil }.forEach { modelContext.delete($0) }
                try? modelContext.save()
                await mobileSession.syncWorkspace(modelContext)
            } catch { mobileSession.errorMessage = error.localizedDescription }
        }
        dismiss()
    }
}
