import SwiftData
import SwiftUI
import UIKit

struct NoteCardView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    @Query private var media: [ClipMedia]
    @Bindable var note: ClipNote
    let labels: [ClipLabel]
    let scope: NotesScope
    let onOpen: () -> Void
    @State private var confirmsPermanentDelete = false

    private var noteMedia: [ClipMedia] { media.filter { $0.ownerID == note.id && $0.ownerType == "note" } }

    var body: some View {
        Button(action: onOpen) {
            VStack(alignment: .leading, spacing: 0) {
                if let first = noteMedia.first(where: { $0.kind == .image }), let image = UIImage(data: first.data) {
                    Image(uiImage: image).resizable().scaledToFill().frame(maxWidth: .infinity).frame(height: 140).clipped()
                }
                VStack(alignment: .leading, spacing: 10) {
                    if !note.title.isEmpty { Text(note.title).font(.headline).foregroundStyle(CliporaPalette.text).fixedSize(horizontal: false, vertical: true) }
                    if note.isChecklist { checklistPreview } else if !note.content.isEmpty {
                        Text(note.content).font(.subheadline).foregroundStyle(CliporaPalette.text).lineLimit(7).multilineTextAlignment(.leading)
                    }
                    if let file = noteMedia.first(where: { $0.kind == .attachment }) {
                        Label(file.fileName, systemImage: "paperclip").font(.caption).lineLimit(1).padding(7).background(.black.opacity(0.06), in: Capsule())
                    }
                    let noteLabels = labels.filter { note.labelIDs.contains($0.id) }
                    if !noteLabels.isEmpty {
                        FlowLayout(spacing: 5) {
                            ForEach(noteLabels) { Text($0.name).font(.caption2).padding(.horizontal, 8).padding(.vertical, 4).background(.black.opacity(0.08), in: Capsule()) }
                        }
                    }
                    HStack {
                        Spacer()
                        Menu { actionMenu } label: { Image(systemName: "ellipsis").frame(width: 34, height: 30).background(.white.opacity(0.72), in: Capsule()) }
                    }
                }.padding(14)
            }
            .background(Color(hex: note.colorHex))
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(CliporaPalette.border))
        }
        .buttonStyle(.plain)
        .confirmationDialog(settings.text(.deleteConfirm), isPresented: $confirmsPermanentDelete, titleVisibility: .visible) {
            Button(settings.text(.deleteForever), role: .destructive) { permanentlyDelete() }
            Button(settings.text(.cancel), role: .cancel) {}
        }
    }

    private var checklistPreview: some View {
        VStack(alignment: .leading, spacing: 7) {
            ForEach(Array(note.checklist.prefix(6).enumerated()), id: \.element.id) { index, item in
                Button {
                    var items = note.checklist; items[index].isChecked.toggle(); note.checklist = items; note.updatedAt = .now; try? modelContext.save()
                    let content = items.map { "- [\($0.isChecked ? "x" : " ")] \($0.text)" }.joined(separator: "\n")
                    patch(["content": content])
                } label: {
                    HStack(alignment: .top, spacing: 7) {
                        Image(systemName: item.isChecked ? "checkmark.square.fill" : "square")
                        Text(item.text).strikethrough(item.isChecked).lineLimit(2)
                    }.font(.subheadline).foregroundStyle(item.isChecked ? .secondary : CliporaPalette.text)
                }.buttonStyle(.plain)
            }
        }
    }

    @ViewBuilder private var actionMenu: some View {
        if scope == .trash {
            Button { note.isDeleted = false; note.updatedAt = .now; save(); patch(["isDeleted": false]) } label: { Label(settings.text(.restore), systemImage: "arrow.uturn.backward") }
            Button(role: .destructive) { confirmsPermanentDelete = true } label: { Label(settings.text(.deleteForever), systemImage: "trash.slash") }
        } else {
            Button { note.isPinned.toggle(); if note.isPinned { note.isArchived = false }; note.updatedAt = .now; save(); patch(["isPinned": note.isPinned]) } label: { Label(settings.text(note.isPinned ? .unpin : .pin), systemImage: note.isPinned ? "pin.slash" : "pin") }
            Button { note.isArchived.toggle(); if note.isArchived { note.isPinned = false }; note.updatedAt = .now; save(); patch(["isArchived": note.isArchived]) } label: { Label(settings.text(note.isArchived ? .unarchiveNote : .archiveNote), systemImage: "archivebox") }
            Button(role: .destructive) { note.isDeleted = true; note.isArchived = false; note.isPinned = false; note.updatedAt = .now; save(); patch(["isDeleted": true]) } label: { Label(settings.text(.delete), systemImage: "trash") }
        }
    }

    private func save() { try? modelContext.save() }
    private func patch(_ fields: [String: Any]) {
        guard let remoteID = note.remoteID else { return }
        Task { try? await mobileSession.patchNote(remoteID: remoteID, fields: fields) }
    }
    private func permanentlyDelete() {
        let remoteID = note.remoteID
        for item in noteMedia { modelContext.delete(item) }
        modelContext.delete(note); try? modelContext.save()
        if let remoteID { Task { try? await mobileSession.deleteNote(remoteID: remoteID, permanent: true) } }
    }
}

struct FlowLayout: Layout {
    var spacing: CGFloat = 6
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(proposal: proposal, subviews: subviews).size
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let result = arrange(proposal: ProposedViewSize(width: bounds.width, height: bounds.height), subviews: subviews)
        for (index, point) in result.points.enumerated() { subviews[index].place(at: CGPoint(x: bounds.minX + point.x, y: bounds.minY + point.y), proposal: .unspecified) }
    }
    private func arrange(proposal: ProposedViewSize, subviews: Subviews) -> (size: CGSize, points: [CGPoint]) {
        let width = proposal.width ?? 300
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0
        var points: [CGPoint] = []
        for view in subviews {
            let size = view.sizeThatFits(.unspecified)
            if x + size.width > width, x > 0 { x = 0; y += rowHeight + spacing; rowHeight = 0 }
            points.append(CGPoint(x: x, y: y)); x += size.width + spacing; rowHeight = max(rowHeight, size.height)
        }
        return (CGSize(width: width, height: y + rowHeight), points)
    }
}
