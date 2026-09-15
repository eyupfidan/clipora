import SwiftUI

enum CliporaPalette {
    static let yellow = Color(hex: "#fbbc04")
    static let amber = Color(hex: "#f9ab00")
    static let blue = Color(hex: "#1a73e8")
    static let text = Color(hex: "#202124")
    static let secondary = Color(hex: "#5f6368")
    static let border = Color(hex: "#dadce0")
    static let canvas = Color(hex: "#f8fafd")
    static let noteColors = ["#ffffff", "#fffdf7", "#faafa8", "#f39f76", "#fff8b8", "#e2f6d3", "#b4ddd3", "#d4e4ed", "#aeccdc", "#d3bfdb", "#f6e2dd", "#e9e3d4", "#efeff1"]
}
extension Color {
    init(hex: String) {
        let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: clean).scanHexInt64(&value)
        let r, g, b: UInt64
        if clean.count == 6 { r = value >> 16; g = value >> 8 & 0xff; b = value & 0xff }
        else { r = 255; g = 255; b = 255 }
        self.init(.sRGB, red: Double(r) / 255, green: Double(g) / 255, blue: Double(b) / 255, opacity: 1)
    }
}

struct BrandMark: View {
    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 9).fill(CliporaPalette.yellow)
            Image(systemName: "lightbulb.fill").font(.system(size: 18, weight: .semibold)).foregroundStyle(.white)
        }
        .frame(width: 36, height: 36)
        .accessibilityHidden(true)
    }
}

struct EmptyState: View {
    let icon: String
    let text: String
    var body: some View {
        ContentUnavailableView { Label(text, systemImage: icon) }
            .foregroundStyle(CliporaPalette.secondary)
    }
}
