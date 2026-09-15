import Foundation
import SwiftUI

@Observable
final class AppSettings {
    enum Theme: String, CaseIterable, Identifiable {
        case system, light, dark
        var id: String { rawValue }
    }

    enum Language: String, CaseIterable, Identifiable {
        case english = "en"
        case turkish = "tr"
        var id: String { rawValue }
    }

    private enum Key {
        static let theme = "clipora.theme"
        static let language = "clipora.language"
        static let grid = "clipora.grid"
    }

    var theme: Theme { didSet { defaults.set(theme.rawValue, forKey: Key.theme) } }
    var language: Language { didSet { defaults.set(language.rawValue, forKey: Key.language) } }
    var usesGrid: Bool { didSet { defaults.set(usesGrid, forKey: Key.grid) } }
    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        theme = Theme(rawValue: defaults.string(forKey: Key.theme) ?? "") ?? .system
        language = Language(rawValue: defaults.string(forKey: Key.language) ?? "") ?? .turkish
        usesGrid = defaults.object(forKey: Key.grid) as? Bool ?? true
    }

    var colorScheme: ColorScheme? {
        switch theme { case .system: nil; case .light: .light; case .dark: .dark }
    }

    func text(_ key: L10n) -> String { key.value(language) }
}

enum L10n: Hashable {
    case notes, journal, archive, trash, work, labels, noLabels, search, takeNote, title, save, close
    case pinned, others, emptyNotes, emptyArchive, emptyTrash, emptySearch, addLabel, settings
    case appearance, language, themeSystem, themeLight, themeDark, checklist, addImage, addFile
    case pin, unpin, archiveNote, unarchiveNote, delete, restore, deleteForever, showOnHomepage
    case journalSubtitle, addJournalEntry, journalEmpty, journalPlaceholder, date, today
    case workSubtitle, workUnavailable, openWebApp, cancel, done, edit, newNote, updated, created
    case labelName, duplicateLabel, emptyLabel, removeLabel, gridView, listView, deleteConfirm

    func value(_ language: AppSettings.Language) -> String {
        let tr: [L10n: String] = [
            .notes: "Notlar", .journal: "Günlük", .archive: "Arşiv", .trash: "Çöp Kutusu", .work: "İş İlanları",
            .labels: "Etiketler", .noLabels: "Etiket yok", .search: "Ara", .takeNote: "Not alın…", .title: "Başlık",
            .save: "Kaydet", .close: "Kapat", .pinned: "Sabitlenenler", .others: "Diğerleri",
            .emptyNotes: "Notlarınız burada görünür.", .emptyArchive: "Arşivlenmiş not yok.", .emptyTrash: "Çöp kutusu boş.",
            .emptySearch: "Eşleşen kayıt bulunamadı.", .addLabel: "Etiket ekle", .settings: "Ayarlar",
            .appearance: "Görünüm", .language: "Dil", .themeSystem: "Sistem", .themeLight: "Açık", .themeDark: "Koyu",
            .checklist: "Kontrol listesi", .addImage: "Görsel ekle", .addFile: "Dosya ekle", .pin: "Sabitle",
            .unpin: "Sabitlemeyi kaldır", .archiveNote: "Arşivle", .unarchiveNote: "Arşivden çıkar", .delete: "Sil",
            .restore: "Geri yükle", .deleteForever: "Kalıcı sil", .showOnHomepage: "Ana sayfada göster",
            .journalSubtitle: "Her gün ne yaptığını yaz, kayıtlarını ay ay yeniden görüntüle.",
            .addJournalEntry: "Günlük kaydı ekle", .journalEmpty: "Aylık günlük kartların burada görünür.",
            .journalPlaceholder: "Bugün ne yaptın?", .date: "Tarih", .today: "Bugün",
            .workSubtitle: "Kariyer Kapısı'ndaki bilişim ilanları", .workUnavailable: "İş ilanları web sunucusundan alınır. Mobil API henüz bu projede bulunmuyor.",
            .openWebApp: "Web uygulamasını aç", .cancel: "İptal", .done: "Bitti", .edit: "Düzenle", .newNote: "Yeni not",
            .updated: "Son düzenleme", .created: "Oluşturuldu", .labelName: "Etiket adı", .duplicateLabel: "Bu etiket zaten var.",
            .emptyLabel: "Bu etikette not yok.", .removeLabel: "Etiketi kaldır", .gridView: "Izgara", .listView: "Liste",
            .deleteConfirm: "Bu kayıt silinsin mi?"
        ]
        let en: [L10n: String] = [
            .notes: "Notes", .journal: "Journal", .archive: "Archive", .trash: "Trash", .work: "Work",
            .labels: "Labels", .noLabels: "No labels", .search: "Search", .takeNote: "Take a note…", .title: "Title",
            .save: "Save", .close: "Close", .pinned: "Pinned", .others: "Others", .emptyNotes: "Your notes appear here.",
            .emptyArchive: "No archived notes.", .emptyTrash: "Trash is empty.", .emptySearch: "No matching items found.",
            .addLabel: "Add label", .settings: "Settings", .appearance: "Appearance", .language: "Language",
            .themeSystem: "System", .themeLight: "Light", .themeDark: "Dark", .checklist: "Checklist", .addImage: "Add image",
            .addFile: "Add file", .pin: "Pin", .unpin: "Unpin", .archiveNote: "Archive", .unarchiveNote: "Unarchive",
            .delete: "Delete", .restore: "Restore", .deleteForever: "Delete forever", .showOnHomepage: "Show on homepage",
            .journalSubtitle: "Capture what you did each day and revisit it month by month.", .addJournalEntry: "Add daily entry",
            .journalEmpty: "Your monthly journal cards appear here.", .journalPlaceholder: "What did you do today?", .date: "Date",
            .today: "Today", .workSubtitle: "IT job listings from Kariyer Kapısı", .workUnavailable: "Job listings come from the web server. This project does not expose a mobile API yet.",
            .openWebApp: "Open web app", .cancel: "Cancel", .done: "Done", .edit: "Edit", .newNote: "New note",
            .updated: "Last edited", .created: "Created", .labelName: "Label name", .duplicateLabel: "This label already exists.",
            .emptyLabel: "No notes with this label.", .removeLabel: "Remove label", .gridView: "Grid", .listView: "List",
            .deleteConfirm: "Delete this item?"
        ]
        return (language == .turkish ? tr : en)[self] ?? String(describing: self)
    }
}
