import SwiftUI

struct WorkView: View {
    @Environment(AppSettings.self) private var settings
    @Environment(MobileSessionStore.self) private var session
    let searchText: String
    @State private var jobs: [JobListing] = []
    @State private var isLoading = false
    @State private var errorMessage = ""

    private var filtered: [JobListing] {
        guard !searchText.isEmpty else { return jobs }
        return jobs.filter { $0.title.localizedCaseInsensitiveContains(searchText) || $0.institution.localizedCaseInsensitiveContains(searchText) }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Label(settings.text(.work), systemImage: "briefcase").font(.title2.weight(.semibold))
                Text(settings.text(.workSubtitle)).foregroundStyle(.secondary)
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Button { Task { await loadJobs() } } label: { Label("Yenile", systemImage: "arrow.clockwise") }.buttonStyle(.borderedProminent).disabled(isLoading)
                        Link(destination: URL(string: "https://clipora.eyupfidan.com/work")!) { Label(settings.text(.openWebApp), systemImage: "safari") }.buttonStyle(.bordered)
                    }
                }
                if isLoading { ProgressView().frame(maxWidth: .infinity) }
                if !errorMessage.isEmpty { Text(errorMessage).font(.footnote).foregroundStyle(.secondary) }
                if filtered.isEmpty && !isLoading { EmptyState(icon: "briefcase", text: settings.text(.workUnavailable)).frame(minHeight: 300) }
                else { ForEach(filtered) { job in JobCard(job: job) } }
            }.padding()
        }.background(Color(uiColor: .systemGroupedBackground)).task { await loadJobs() }
    }

    private func loadJobs() async {
        isLoading = true; defer { isLoading = false }
        do {
            let data = try await session.authorizedData(path: "jobs")
            let decoder = JSONDecoder(); decoder.dateDecodingStrategy = .iso8601
            jobs = try decoder.decode(WorkResponse.self, from: data).jobs; errorMessage = ""
        } catch { errorMessage = settings.text(.workUnavailable) }
    }
}

private struct WorkResponse: Codable { let jobs: [JobListing] }

private struct JobCard: View {
    let job: JobListing
    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text(job.title).font(.headline)
            Text(job.institution).foregroundStyle(.secondary)
            if !job.department.isEmpty { Text(job.department).font(.subheadline) }
            HStack { if !job.employmentType.isEmpty { Text(job.employmentType).font(.caption).padding(6).background(.blue.opacity(0.1), in: Capsule()) }; Spacer(); if let url = job.applyURL { Link("Başvur", destination: url).buttonStyle(.bordered) } }
        }.padding().background(.background, in: RoundedRectangle(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(CliporaPalette.border))
    }
}
