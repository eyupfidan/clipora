import SwiftUI

struct LoginView: View {
    @Environment(MobileSessionStore.self) private var session
    @Environment(AppSettings.self) private var settings
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var registers = false
    @State private var isLoading = false
    @State private var errorMessage = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    BrandMark().scaleEffect(1.55).frame(height: 64)
                    VStack(spacing: 5) {
                        Text("Clipora").font(.largeTitle.bold())
                        Text("clipora.eyupfidan.com").font(.subheadline).foregroundStyle(.secondary)
                    }
                    VStack(spacing: 14) {
                        if registers { TextField("Ad", text: $name).textContentType(.name) }
                        TextField("E-posta", text: $email).textContentType(.emailAddress).keyboardType(.emailAddress).textInputAutocapitalization(.never)
                        SecureField("Şifre", text: $password).textContentType(registers ? .newPassword : .password)
                    }
                    .textFieldStyle(.roundedBorder)
                    if !errorMessage.isEmpty { Text(errorMessage).font(.footnote).foregroundStyle(.red) }
                    Button { authenticate() } label: {
                        Group { if isLoading { ProgressView() } else { Text(registers ? "Hesap oluştur" : "Giriş yap").fontWeight(.semibold) } }
                            .frame(maxWidth: .infinity).frame(height: 48)
                    }.buttonStyle(.borderedProminent).tint(CliporaPalette.yellow).foregroundStyle(CliporaPalette.text).disabled(isLoading)
                    Button(registers ? "Zaten hesabım var" : "Yeni hesap oluştur") { registers.toggle(); errorMessage = "" }
                }
                .padding(28).frame(maxWidth: 440).frame(maxWidth: .infinity)
            }
            .background(Color(uiColor: .systemGroupedBackground))
        }
    }

    private func authenticate() {
        isLoading = true; errorMessage = ""
        Task {
            do {
                if registers { try await session.register(name: name, email: email, password: password) }
                else { try await session.login(email: email, password: password) }
            } catch { errorMessage = error.localizedDescription }
            isLoading = false
        }
    }
}
