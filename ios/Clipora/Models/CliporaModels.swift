import Foundation
import SwiftData

@Model
final class ClipLabel {
    @Attribute(.unique) var id: UUID
    var name: String
    var icon: String?
    var position: Int
    var createdAt: Date
    var remoteID: String?

    init(id: UUID = UUID(), name: String, icon: String? = nil, position: Int = 0, createdAt: Date = .now, remoteID: String? = nil) {
        self.id = id
        self.name = name
        self.icon = icon
        self.position = position
        self.createdAt = createdAt
        self.remoteID = remoteID
    }
}

@Model
final class ClipNote {
    @Attribute(.unique) var id: UUID
    var title: String
    var content: String
    var colorHex: String
    var isPinned: Bool
    var isArchived: Bool
    var isDeleted: Bool
    var showOnHomepage: Bool
    var position: Int
    var isChecklist: Bool
    var checklistData: Data
    var labelIDsData: Data
    @Attribute(.externalStorage) var imageData: Data?
    var attachmentName: String?
    @Attribute(.externalStorage) var attachmentData: Data?
    var createdAt: Date
    var updatedAt: Date
    var remoteID: String?

    init(
        id: UUID = UUID(),
        title: String = "",
        content: String = "",
        colorHex: String = CliporaPalette.noteColors[0],
        isPinned: Bool = false,
        isArchived: Bool = false,
        isDeleted: Bool = false,
        showOnHomepage: Bool = true,
        position: Int = 0,
        isChecklist: Bool = false,
        checklist: [ChecklistItem] = [],
        labelIDs: [UUID] = [],
        imageData: Data? = nil,
        attachmentName: String? = nil,
        attachmentData: Data? = nil,
        createdAt: Date = .now,
        updatedAt: Date = .now,
        remoteID: String? = nil
    ) {
        self.id = id
        self.title = title
        self.content = content
        self.colorHex = colorHex
        self.isPinned = isPinned
        self.isArchived = isArchived
        self.isDeleted = isDeleted
        self.showOnHomepage = showOnHomepage
        self.position = position
        self.isChecklist = isChecklist
        self.checklistData = (try? JSONEncoder().encode(checklist)) ?? Data()
        self.labelIDsData = (try? JSONEncoder().encode(labelIDs)) ?? Data()
        self.imageData = imageData
        self.attachmentName = attachmentName
        self.attachmentData = attachmentData
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.remoteID = remoteID
    }

    var checklist: [ChecklistItem] {
        get { (try? JSONDecoder().decode([ChecklistItem].self, from: checklistData)) ?? [] }
        set { checklistData = (try? JSONEncoder().encode(newValue)) ?? Data() }
    }

    var labelIDs: [UUID] {
        get { (try? JSONDecoder().decode([UUID].self, from: labelIDsData)) ?? [] }
        set { labelIDsData = (try? JSONEncoder().encode(newValue)) ?? Data() }
    }

    var isEmpty: Bool {
        title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        checklist.allSatisfy { $0.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty } &&
        imageData == nil && attachmentData == nil
    }
}

struct ChecklistItem: Identifiable, Codable, Hashable {
    var id = UUID()
    var text = ""
    var isChecked = false
}

@Model
final class JournalEntry {
    @Attribute(.unique) var id: UUID
    var entryDate: Date
    var title: String
    var content: String
    var colorHex: String
    @Attribute(.externalStorage) var imageData: Data?
    var attachmentName: String?
    @Attribute(.externalStorage) var attachmentData: Data?
    var createdAt: Date
    var updatedAt: Date
    var remoteID: String?

    init(
        id: UUID = UUID(), entryDate: Date = .now, title: String = "", content: String = "",
        colorHex: String = "#fffdf7", imageData: Data? = nil, attachmentName: String? = nil,
        attachmentData: Data? = nil, createdAt: Date = .now, updatedAt: Date = .now, remoteID: String? = nil
    ) {
        self.id = id
        self.entryDate = Calendar.current.startOfDay(for: entryDate)
        self.title = title
        self.content = content
        self.colorHex = colorHex
        self.imageData = imageData
        self.attachmentName = attachmentName
        self.attachmentData = attachmentData
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.remoteID = remoteID
    }

    var isEmpty: Bool {
        title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        imageData == nil && attachmentData == nil
    }
}

enum ClipMediaKind: String, Codable {
    case image, attachment
}

@Model
final class ClipMedia {
    @Attribute(.unique) var id: UUID
    var ownerID: UUID
    var ownerType: String
    var kindRawValue: String
    var fileName: String
    var mimeType: String
    @Attribute(.externalStorage) var data: Data
    var createdAt: Date
    var remoteID: String?

    init(
        id: UUID = UUID(), ownerID: UUID, ownerType: String, kind: ClipMediaKind,
        fileName: String, mimeType: String, data: Data, createdAt: Date = .now, remoteID: String? = nil
    ) {
        self.id = id
        self.ownerID = ownerID
        self.ownerType = ownerType
        self.kindRawValue = kind.rawValue
        self.fileName = fileName
        self.mimeType = mimeType
        self.data = data
        self.createdAt = createdAt
        self.remoteID = remoteID
    }

    var kind: ClipMediaKind { ClipMediaKind(rawValue: kindRawValue) ?? .attachment }
}

struct JobListing: Identifiable, Codable, Hashable {
    let id: String
    let title: String
    let institution: String
    let department: String
    let employmentType: String
    let status: String
    let endDate: Date?
    let applyURL: URL?

    enum CodingKeys: String, CodingKey {
        case id, title, institution, department, employmentType, status, endDate
        case applyURL = "applyUrl"
    }
}
