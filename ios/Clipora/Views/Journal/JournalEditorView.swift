import PhotosUI
import SwiftData
import SwiftUI
import UniformTypeIdentifiers
import UIKit

private struct JournalMediaDraft: Identifiable {
    let id: UUID
    let existingID: UUID?
    let remoteID: String?
    let kind: ClipMediaKind
    let name: String
    let mimeType: String
    let data: Data
}

struct JournalEditorView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Query private var entries: [JournalEntry]
    @Query private var allMedia: [ClipMedia]
    let entry: JournalEntry?
    private let draftID: UUID
    @State private var date: Date
    @State private var title: String
    @State private var content: String
    @State private var colorHex: String
    @State private var drafts: [JournalMediaDraft] = []
    @State private var photos: [PhotosPickerItem] = []
    @State private var importsFiles = false
    @State private var errorMessage = ""

    init(entry: JournalEntry?) {
        self.entry = entry; draftID = entry?.id ?? UUID()
        _date = State(initialValue: entry?.entryDate ?? .now)
        _title = State(initialValue: entry?.title ?? "")
        _content = State(initialValue: entry?.content ?? "")
        _colorHex = State(initialValue: entry?.colorHex ?? "#fffdf7")
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    DatePicker(settings.text(.date), selection: $date, displayedComponents: .date)
                    TextField(settings.text(.title), text: $title).font(.title3.weight(.semibold))
                    TextField(settings.text(.journalPlaceholder), text: $content, axis: .vertical).lineLimit(8...22)
                    mediaView
                    if !errorMessage.isEmpty { Text(errorMessage).font(.footnote).foregroundStyle(.red) }
                    HStack {
                        PhotosPicker(selection: $photos, maxSelectionCount: max(1, 6 - drafts.filter { $0.kind == .image }.count), matching: .images) { Label(settings.text(.addImage), systemImage: "photo") }
                        Spacer()
                        Button { importsFiles = true } label: { Label(settings.text(.addFile), systemImage: "paperclip") }
                    }
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack { ForEach(CliporaPalette.noteColors, id: \.self) { hex in
                            Button { colorHex = hex } label: { Circle().fill(Color(hex: hex)).frame(width: 30, height: 30).overlay(Circle().stroke(colorHex == hex ? CliporaPalette.blue : CliporaPalette.border, lineWidth: colorHex == hex ? 3 : 1)) }
                        } }
                    }
                }
                .padding(18).background(Color(hex: colorHex)).clipShape(RoundedRectangle(cornerRadius: 16))
                .overlay(RoundedRectangle(cornerRadius: 16).stroke(CliporaPalette.border)).padding()
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle(settings.text(entry == nil ? .addJournalEntry : .edit))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(settings.text(.cancel)) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button(settings.text(.save)) { save() }.fontWeight(.semibold) }
            }
            .task { loadMedia() }
            .onChange(of: photos) { _, items in Task { await loadPhotos(items) } }
            .fileImporter(isPresented: $importsFiles, allowedContentTypes: [.item], allowsMultipleSelection: true, onCompletion: importFiles)
        }
    }

    @ViewBuilder private var mediaView: some View {
        ForEach(drafts) { item in
            HStack {
                if item.kind == .image, let image = UIImage(data: item.data) { Image(uiImage: image).resizable().scaledToFill().frame(width: 64, height: 64).clipShape(RoundedRectangle(cornerRadius: 9)) }
                else { Image(systemName: "doc").frame(width: 36, height: 36).background(.black.opacity(0.06), in: Circle()) }
                Text(item.name).font(.caption).lineLimit(1); Spacer()
                Button { drafts.removeAll { $0.id == item.id } } label: { Image(systemName: "xmark.circle.fill") }.buttonStyle(.plain)
            }
        }
    }

    private func loadMedia() {
        guard drafts.isEmpty else { return }
        drafts = allMedia.filter { $0.ownerID == draftID && $0.ownerType == "journal" }.map { JournalMediaDraft(id: $0.id, existingID: $0.id, remoteID: $0.remoteID, kind: $0.kind, name: $0.fileName, mimeType: $0.mimeType, data: $0.data) }
    }
    @MainActor private func loadPhotos(_ items: [PhotosPickerItem]) async {
        for item in items where drafts.filter({ $0.kind == .image }).count < 6 {
            if let data = try? await item.loadTransferable(type: Data.self), data.count <= 4 * 1_024 * 1_024 {
                drafts.append(JournalMediaDraft(id: UUID(), existingID: nil, remoteID: nil, kind: .image, name: "journal.jpg", mimeType: "image/jpeg", data: data))
            }
        }; photos = []
    }
    private func importFiles(_ result: Result<[URL], Error>) {
        guard case .success(let urls) = result else { return }
        for url in urls where drafts.filter({ $0.kind == .attachment }).count < 10 {
            let access = url.startAccessingSecurityScopedResource(); defer { if access { url.stopAccessingSecurityScopedResource() } }
            if let data = try? Data(contentsOf: url), data.count <= 10 * 1_024 * 1_024 {
                drafts.append(JournalMediaDraft(id: UUID(), existingID: nil, remoteID: nil, kind: .attachment, name: url.lastPathComponent, mimeType: UTType(filenameExtension: url.pathExtension)?.preferredMIMEType ?? "application/octet-stream", data: data))
            }
        }
    }
    private func save() {
        let day = Calendar.current.startOfDay(for: date)
        guard !entries.contains(where: { $0.id != entry?.id && Calendar.current.isDate($0.entryDate, inSameDayAs: day) }) else { errorMessage = "Bu gün için zaten bir kayıt var."; return }
        let hasContent = !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !drafts.isEmpty
        guard hasContent else { errorMessage = "Başlık veya içerik yazmalısın."; return }
        let target = entry ?? JournalEntry(id: draftID)
        target.entryDate = day; target.title = title; target.content = content; target.colorHex = colorHex; target.updatedAt = .now
        if entry == nil { modelContext.insert(target) }
        let current = allMedia.filter { $0.ownerID == draftID && $0.ownerType == "journal" }
        let kept = Set(drafts.compactMap(\.existingID))
        for item in current where !kept.contains(item.id) { modelContext.delete(item) }
        try? modelContext.save()
        let payload: [String: Any] = [
            "entryDate": DateFormatter.cliporaDay.string(from: day), "title": title, "content": content, "color": colorHex,
            "imageIds": drafts.filter { $0.kind == .image }.compactMap(\.remoteID),
            "attachmentIds": drafts.filter { $0.kind == .attachment }.compactMap(\.remoteID)
        ]
        let uploads = drafts.filter { $0.remoteID == nil }.map { UploadFile(field: $0.kind == .image ? "images" : "attachments", name: $0.name, mimeType: $0.mimeType, data: $0.data) }
        let existingRemoteID = target.remoteID
        Task {
            do {
                let remote = try await mobileSession.saveJournal(remoteID: existingRemoteID, payload: payload, files: uploads)
                target.remoteID = remote.id
                allMedia.filter { $0.ownerID == target.id && $0.ownerType == "journal" && $0.remoteID == nil }.forEach { modelContext.delete($0) }
                try? modelContext.save(); await mobileSession.syncWorkspace(modelContext)
            } catch { mobileSession.errorMessage = error.localizedDescription }
        }
        dismiss()
    }
}
