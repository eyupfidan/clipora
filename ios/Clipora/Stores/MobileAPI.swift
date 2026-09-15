import Foundation
import Security
import SwiftData

enum APIConfiguration {
    static let baseURL = URL(string: "https://clipora.eyupfidan.com/api/mobile")!
}

struct APIUser: Codable, Sendable {
    let id: String
    let name: String?
    let email: String?
    let image: String?
}

private struct AuthResponse: Codable { let token: String; let expiresAt: String; let user: APIUser }
private struct SessionResponse: Codable { let expiresAt: String; let user: APIUser }
private struct APIErrorResponse: Codable { let error: String }

struct APILabel: Codable { let id: String; let name: String; let icon: String?; let position: Int; let createdAt: String; let noteCount: Int? }
struct APIMedia: Codable { let id: String; let originalName: String; let mimeType: String; let size: Int; let createdAt: String; let url: String; let thumbnailUrl: String? }
struct APINote: Codable {
    let id: String; let title: String; let content: String; let color: String
    let isPinned: Bool; let isArchived: Bool; let isDeleted: Bool; let showOnHomepage: Bool; let position: Int
    let createdAt: String; let updatedAt: String; let labels: [APILabel]; let images: [APIMedia]; let attachments: [APIMedia]
}
struct APIJournalEntry: Codable {
    let id: String; let entryDate: String; let title: String; let content: String; let color: String
    let createdAt: String; let updatedAt: String; let images: [APIMedia]; let attachments: [APIMedia]
}
private struct NotesResponse: Codable { let notes: [APINote] }
private struct LabelsResponse: Codable { let labels: [APILabel] }
private struct JournalResponse: Codable { let entries: [APIJournalEntry] }

struct UploadFile: Sendable {
    let field: String
    let name: String
    let mimeType: String
    let data: Data
}

enum MobileAPIError: LocalizedError {
    case invalidResponse, server(String), missingSession
    var errorDescription: String? {
        switch self { case .invalidResponse: "Sunucudan geçersiz yanıt alındı."; case .server(let value): value; case .missingSession: "Oturum bulunamadı." }
    }
}

@MainActor @Observable
final class MobileSessionStore {
    private(set) var user: APIUser?
    private(set) var isRestoring = true
    private(set) var isSyncing = false
    var errorMessage = ""
    private var token: String? { didSet { KeychainToken.save(token) } }

    var isAuthenticated: Bool { token != nil && user != nil }

    init() { token = KeychainToken.load() }

    func restore() async {
        defer { isRestoring = false }
        guard token != nil else { return }
        do { let response: SessionResponse = try await send(path: "auth/session"); user = response.user }
        catch { signOutLocally() }
    }

    func login(email: String, password: String) async throws {
        let response: AuthResponse = try await send(path: "auth/login", method: "POST", json: ["email": email, "password": password], authenticated: false)
        token = response.token; user = response.user
    }

    func register(name: String, email: String, password: String) async throws {
        let response: AuthResponse = try await send(path: "auth/register", method: "POST", json: ["name": name, "email": email, "password": password], authenticated: false)
        token = response.token; user = response.user
    }

    func logout() async {
        try? await sendWithoutResponse(path: "auth/session", method: "DELETE")
        signOutLocally()
    }

    func syncWorkspace(_ context: ModelContext) async {
        guard isAuthenticated else { return }
        isSyncing = true; defer { isSyncing = false }
        do {
            async let labelsResponse: LabelsResponse = send(path: "labels")
            async let notesResponse: NotesResponse = send(path: "notes?scope=all")
            async let journalResponse: JournalResponse = send(path: "journal")
            let (remoteLabels, remoteNotes, remoteJournal) = try await (labelsResponse, notesResponse, journalResponse)
            try await merge(labels: remoteLabels.labels, notes: remoteNotes.notes, journal: remoteJournal.entries, into: context)
            errorMessage = ""
        } catch { errorMessage = error.localizedDescription }
    }

    func createLabel(name: String) async throws { try await sendWithoutResponse(path: "labels", method: "POST", json: ["name": name]) }
    func deleteLabel(remoteID: String) async throws { try await sendWithoutResponse(path: "labels/\(remoteID)", method: "DELETE") }
    func reorderLabels(_ ids: [String]) async throws { try await sendWithoutResponse(path: "labels", method: "PUT", json: ["labelIds": ids]) }
    func patchNote(remoteID: String, fields: [String: Any]) async throws { try await sendWithoutResponse(path: "notes/\(remoteID)", method: "PATCH", jsonObject: fields) }
    func deleteNote(remoteID: String, permanent: Bool) async throws { try await sendWithoutResponse(path: "notes/\(remoteID)\(permanent ? "?permanent=1" : "")", method: "DELETE") }
    func deleteJournal(remoteID: String) async throws { try await sendWithoutResponse(path: "journal/\(remoteID)", method: "DELETE") }

    func saveNote(remoteID: String?, payload: [String: Any], files: [UploadFile]) async throws -> APINote {
        let response: [String: APINote] = try await sendMultipart(path: remoteID.map { "notes/\($0)" } ?? "notes", method: remoteID == nil ? "POST" : "PATCH", payload: payload, files: files)
        guard let note = response["note"] else { throw MobileAPIError.invalidResponse }; return note
    }

    func saveJournal(remoteID: String?, payload: [String: Any], files: [UploadFile]) async throws -> APIJournalEntry {
        let response: [String: APIJournalEntry] = try await sendMultipart(path: remoteID.map { "journal/\($0)" } ?? "journal", method: remoteID == nil ? "POST" : "PATCH", payload: payload, files: files)
        guard let entry = response["entry"] else { throw MobileAPIError.invalidResponse }; return entry
    }

    func authorizedData(path: String) async throws -> Data {
        var request = URLRequest(url: url(path)); try authorize(&request)
        return try await execute(request)
    }

    private func send<T: Decodable>(path: String, method: String = "GET", json: [String: String]? = nil, authenticated: Bool = true) async throws -> T {
        var request = URLRequest(url: url(path)); request.httpMethod = method
        if authenticated { try authorize(&request) }
        if let json { request.httpBody = try JSONSerialization.data(withJSONObject: json); request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        let data = try await execute(request); return try JSONDecoder().decode(T.self, from: data)
    }

    private func sendWithoutResponse(path: String, method: String, json: [String: Any]? = nil, jsonObject: [String: Any]? = nil) async throws {
        var request = URLRequest(url: url(path)); request.httpMethod = method; try authorize(&request)
        if let body = json ?? jsonObject { request.httpBody = try JSONSerialization.data(withJSONObject: body); request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        _ = try await execute(request)
    }

    private func sendMultipart<T: Decodable>(path: String, method: String, payload: [String: Any], files: [UploadFile]) async throws -> T {
        let boundary = "Clipora-\(UUID().uuidString)"
        var body = Data()
        body.appendMultipart(name: "payload", value: String(data: try JSONSerialization.data(withJSONObject: payload), encoding: .utf8) ?? "{}", boundary: boundary)
        for file in files { body.appendMultipart(file: file, boundary: boundary) }
        body.append("--\(boundary)--\r\n".data(using: .utf8)!)
        var request = URLRequest(url: url(path)); request.httpMethod = method; try authorize(&request); request.httpBody = body
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        let data = try await execute(request)
        return try JSONDecoder().decode(T.self, from: data)
    }

    private func execute(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw MobileAPIError.invalidResponse }
        guard 200..<300 ~= http.statusCode else {
            if http.statusCode == 401 { signOutLocally() }
            let value = (try? JSONDecoder().decode(APIErrorResponse.self, from: data).error) ?? "HTTP \(http.statusCode)"
            throw MobileAPIError.server(value)
        }
        return data
    }

    private func authorize(_ request: inout URLRequest) throws {
        guard let token else { throw MobileAPIError.missingSession }
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    private func url(_ path: String) -> URL { URL(string: path, relativeTo: APIConfiguration.baseURL.appendingPathComponent("/"))! }
    private func signOutLocally() { token = nil; user = nil }

    private func merge(labels: [APILabel], notes: [APINote], journal: [APIJournalEntry], into context: ModelContext) async throws {
        let localLabels = try context.fetch(FetchDescriptor<ClipLabel>())
        let remoteLabelIDs = Set(labels.map(\.id))
        for local in localLabels where local.remoteID.map({ !remoteLabelIDs.contains($0) }) == true { context.delete(local) }
        var labelByRemoteID = Dictionary(uniqueKeysWithValues: localLabels.compactMap { label in label.remoteID.map { ($0, label) } })
        for remote in labels {
            let local: ClipLabel
            if let existing = labelByRemoteID[remote.id] { local = existing }
            else { local = ClipLabel(name: remote.name, remoteID: remote.id); context.insert(local) }
            local.name = remote.name; local.icon = remote.icon; local.position = remote.position; local.remoteID = remote.id
            labelByRemoteID[remote.id] = local
        }
        let localNotes = try context.fetch(FetchDescriptor<ClipNote>())
        let remoteNoteIDs = Set(notes.map(\.id))
        for local in localNotes where local.remoteID.map({ !remoteNoteIDs.contains($0) }) == true {
            let media = try context.fetch(FetchDescriptor<ClipMedia>()).filter { $0.ownerID == local.id }
            media.forEach { context.delete($0) }; context.delete(local)
        }
        var noteByRemoteID = Dictionary(uniqueKeysWithValues: localNotes.compactMap { note in note.remoteID.map { ($0, note) } })
        for remote in notes {
            let local: ClipNote
            if let existing = noteByRemoteID[remote.id] { local = existing }
            else { local = ClipNote(remoteID: remote.id); context.insert(local) }
            local.remoteID = remote.id; local.title = remote.title; local.colorHex = remote.color; local.isPinned = remote.isPinned
            local.isArchived = remote.isArchived; local.isDeleted = remote.isDeleted; local.showOnHomepage = remote.showOnHomepage; local.position = remote.position
            local.createdAt = parseDate(remote.createdAt) ?? .now; local.updatedAt = parseDate(remote.updatedAt) ?? .now
            let parsed = parseChecklist(remote.content); local.isChecklist = parsed != nil
            if let parsed { local.checklist = parsed; local.content = "" } else { local.content = remote.content; local.checklist = [] }
            local.labelIDs = remote.labels.compactMap { labelByRemoteID[$0.id]?.id }
            noteByRemoteID[remote.id] = local
            try await mergeMedia(remote.images, attachments: remote.attachments, ownerID: local.id, ownerType: "note", context: context)
        }
        let localEntries = try context.fetch(FetchDescriptor<JournalEntry>())
        let remoteEntryIDs = Set(journal.map(\.id))
        for local in localEntries where local.remoteID.map({ !remoteEntryIDs.contains($0) }) == true {
            let media = try context.fetch(FetchDescriptor<ClipMedia>()).filter { $0.ownerID == local.id }
            media.forEach { context.delete($0) }; context.delete(local)
        }
        var entryByRemoteID = Dictionary(uniqueKeysWithValues: localEntries.compactMap { entry in entry.remoteID.map { ($0, entry) } })
        for remote in journal {
            let local: JournalEntry
            if let existing = entryByRemoteID[remote.id] { local = existing }
            else { local = JournalEntry(remoteID: remote.id); context.insert(local) }
            local.remoteID = remote.id; local.entryDate = parseDay(remote.entryDate) ?? .now; local.title = remote.title; local.content = remote.content
            local.colorHex = remote.color; local.createdAt = parseDate(remote.createdAt) ?? .now; local.updatedAt = parseDate(remote.updatedAt) ?? .now
            entryByRemoteID[remote.id] = local
            try await mergeMedia(remote.images, attachments: remote.attachments, ownerID: local.id, ownerType: "journal", context: context)
        }
        try context.save()
    }

    private func mergeMedia(_ images: [APIMedia], attachments: [APIMedia], ownerID: UUID, ownerType: String, context: ModelContext) async throws {
        let all = try context.fetch(FetchDescriptor<ClipMedia>()).filter { $0.ownerID == ownerID && $0.ownerType == ownerType }
        let remoteIDs = Set(images.map(\.id) + attachments.map(\.id))
        for local in all where local.remoteID.map({ !remoteIDs.contains($0) }) == true { context.delete(local) }
        var byRemote = Dictionary(uniqueKeysWithValues: all.compactMap { item in item.remoteID.map { ($0, item) } })
        for (remote, kind) in images.map({ ($0, ClipMediaKind.image) }) + attachments.map({ ($0, ClipMediaKind.attachment) }) {
            if byRemote[remote.id] != nil { continue }
            let data = try await authorizedData(path: remote.url)
            let item = ClipMedia(ownerID: ownerID, ownerType: ownerType, kind: kind, fileName: remote.originalName, mimeType: remote.mimeType, data: data, remoteID: remote.id)
            context.insert(item); byRemote[remote.id] = item
        }
    }
}

private enum KeychainToken {
    static let service = "com.clipora.ios.mobile-session"
    static func load() -> String? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var result: AnyObject?; guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess, let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
    static func save(_ token: String?) {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service] as CFDictionary)
        guard let data = token?.data(using: .utf8) else { return }
        SecItemAdd([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecValueData as String: data, kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly] as CFDictionary, nil)
    }
}

private func parseDate(_ value: String) -> Date? {
    let formatter = ISO8601DateFormatter(); formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter.date(from: value) ?? ISO8601DateFormatter().date(from: value)
}
private func parseDay(_ value: String) -> Date? { DateFormatter.cliporaDay.date(from: value) }
private func parseChecklist(_ value: String) -> [ChecklistItem]? {
    let lines = value.split(separator: "\n", omittingEmptySubsequences: false)
    guard !lines.isEmpty else { return nil }
    let regex = try? NSRegularExpression(pattern: #"^- \[([ xX])\] ?(.*)$"#)
    var items: [ChecklistItem] = []
    for line in lines {
        let text = String(line), range = NSRange(text.startIndex..., in: text)
        guard let match = regex?.firstMatch(in: text, range: range), let checkRange = Range(match.range(at: 1), in: text), let textRange = Range(match.range(at: 2), in: text) else { return nil }
        items.append(ChecklistItem(text: String(text[textRange]), isChecked: text[checkRange].lowercased() == "x"))
    }
    return items
}

extension DateFormatter {
    static let cliporaDay: DateFormatter = { let formatter = DateFormatter(); formatter.calendar = Calendar(identifier: .gregorian); formatter.locale = Locale(identifier: "en_US_POSIX"); formatter.dateFormat = "yyyy-MM-dd"; return formatter }()
}

private extension Data {
    mutating func appendMultipart(name: String, value: String, boundary: String) {
        append("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(name)\"\r\n\r\n\(value)\r\n".data(using: .utf8)!)
    }
    mutating func appendMultipart(file: UploadFile, boundary: String) {
        append("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(file.field)\"; filename=\"\(file.name)\"\r\nContent-Type: \(file.mimeType)\r\n\r\n".data(using: .utf8)!)
        append(file.data); append("\r\n".data(using: .utf8)!)
    }
}
