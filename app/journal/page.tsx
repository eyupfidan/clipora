import { JournalMonthView } from "@/components/journal/JournalMonthView";
import { JournalOverview } from "@/components/journal/JournalOverview";
import { getJournalEntries, getJournalMonths } from "@/lib/journal/queries";

type JournalPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function JournalPage({ searchParams }: JournalPageProps) {
  const query = (await searchParams).q?.trim();
  if (query) {
    const entries = await getJournalEntries(undefined, query);
    return <JournalMonthView entries={entries} searchQuery={query} />;
  }

  const months = await getJournalMonths();
  return <JournalOverview months={months} />;
}
