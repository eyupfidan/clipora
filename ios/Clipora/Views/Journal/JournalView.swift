import SwiftData
import SwiftUI
import UIKit

struct JournalView: View {
    @Environment(AppSettings.self) private var settings
    @Query(sort: \JournalEntry.entryDate, order: .reverse) private var entries: [JournalEntry]
    @Query private var media: [ClipMedia]
    @State private var createsEntry = false
    @State private var editedEntry: JournalEntry?

    private var grouped: [(Date, [JournalEntry])] {
        let groups = Dictionary(grouping: entries) { entry in
            let parts = Calendar.current.dateComponents([.year, .month], from: entry.entryDate)
            return Calendar.current.date(from: parts) ?? entry.entryDate
        }
        return groups.sorted { $0.key > $1.key }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 5) {
                        Label(settings.text(.journal), systemImage: "book.closed").font(.title2.weight(.semibold)).foregroundStyle(CliporaPalette.text)
                        Text(settings.text(.journalSubtitle)).font(.subheadline).foregroundStyle(.secondary)
                    }
                    Spacer()
                    Button { createsEntry = true } label: { Image(systemName: "plus").font(.headline).frame(width: 42, height: 42).background(CliporaPalette.yellow, in: Circle()).foregroundStyle(CliporaPalette.text) }
                        .accessibilityLabel(settings.text(.addJournalEntry))
                }.padding(.horizontal).padding(.top, 10)

                if entries.isEmpty {
                    EmptyState(icon: "calendar", text: settings.text(.journalEmpty)).frame(minHeight: 390)
                } else {
                    ForEach(grouped, id: \.0) { month, monthEntries in
                        VStack(alignment: .leading, spacing: 10) {
                            Text(month.formatted(.dateTime.month(.wide).year())).font(.headline).textCase(.uppercase).padding(.horizontal)
                            ForEach(monthEntries) { entry in
                                JournalEntryCard(entry: entry, media: media.filter { $0.ownerID == entry.id && $0.ownerType == "journal" }) { editedEntry = entry }
                            }
                        }
                    }
                }
            }.padding(.bottom, 30)
        }
        .background(Color(uiColor: .systemGroupedBackground))
        .sheet(isPresented: $createsEntry) { JournalEditorView(entry: nil) }
        .sheet(item: $editedEntry) { JournalEditorView(entry: $0) }
    }
}

private struct JournalEntryCard: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var mobileSession
    @Environment(\.modelContext) private var modelContext
    let entry: JournalEntry
    let media: [ClipMedia]
    let onOpen: () -> Void
    @State private var confirmsDelete = false

    var body: some View {
        Button(action: onOpen) {
            HStack(alignment: .top, spacing: 12) {
                if let item = media.first(where: { $0.kind == .image }), let image = UIImage(data: item.data) {
                    Image(uiImage: image).resizable().scaledToFill().frame(width: 76, height: 76).clipShape(RoundedRectangle(cornerRadius: 12))
                } else {
                    Image(systemName: "calendar").font(.title2).frame(width: 58, height: 58).background(CliporaPalette.yellow.opacity(0.18), in: RoundedRectangle(cornerRadius: 12))
                }
                VStack(alignment: .leading, spacing: 6) {
                    Text(entry.entryDate.formatted(date: .complete, time: .omitted)).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    if !entry.title.isEmpty { Text(entry.title).font(.headline).foregroundStyle(CliporaPalette.text) }
                    Text(entry.content).font(.subheadline).foregroundStyle(CliporaPalette.secondary).lineLimit(3).multilineTextAlignment(.leading)
                    if !media.isEmpty {
                        HStack(spacing: 10) {
                            let images = media.filter { $0.kind == .image }.count
                            let files = media.filter { $0.kind == .attachment }.count
                            if images > 0 { Label("\(images)", systemImage: "photo") }
                            if files > 0 { Label("\(files)", systemImage: "paperclip") }
                        }.font(.caption).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                Menu {
                    Button(role: .destructive) { confirmsDelete = true } label: { Label(settings.text(.delete), systemImage: "trash") }
                } label: { Image(systemName: "ellipsis").padding(6) }
            }
            .padding(14).background(Color(hex: entry.colorHex)).clipShape(RoundedRectangle(cornerRadius: 15))
            .overlay(alignment: .leading) { Rectangle().fill(Color(hex: entry.colorHex)).frame(width: 5).clipShape(Capsule()).padding(.vertical, 9) }
            .overlay(RoundedRectangle(cornerRadius: 15).stroke(CliporaPalette.border))
            .padding(.horizontal)
        }.buttonStyle(.plain)
        .confirmationDialog(settings.text(.deleteConfirm), isPresented: $confirmsDelete) {
            Button(settings.text(.delete), role: .destructive) {
                let remoteID = entry.remoteID
                for item in media { modelContext.delete(item) }; modelContext.delete(entry); try? modelContext.save()
                if let remoteID { Task { try? await mobileSession.deleteJournal(remoteID: remoteID) } }
            }
        }
    }
}
