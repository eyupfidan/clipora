import XCTest
@testable import Clipora

final class CliporaTests: XCTestCase {
    func testEmptyNoteValidation() {
        XCTAssertTrue(ClipNote().isEmpty)
        XCTAssertFalse(ClipNote(title: "Fikir").isEmpty)
        XCTAssertFalse(ClipNote(checklist: [ChecklistItem(text: "Yap")]).isEmpty)
    }

    func testChecklistRoundTrip() {
        let expected = [ChecklistItem(text: "Bir", isChecked: true), ChecklistItem(text: "İki")]
        let note = ClipNote(isChecklist: true, checklist: expected)
        XCTAssertEqual(note.checklist, expected)
    }

    func testLabelIdentifiersRoundTrip() {
        let ids = [UUID(), UUID()]
        let note = ClipNote(labelIDs: ids)
        XCTAssertEqual(note.labelIDs, ids)
    }
}
