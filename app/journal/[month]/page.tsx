import { notFound } from "next/navigation";
import { JournalMonthView } from "@/components/journal/JournalMonthView";
import { isValidMonth } from "@/lib/journal/date";
import { getJournalEntries } from "@/lib/journal/queries";

type JournalMonthPageProps = {
  params: Promise<{ month: string }>;
  searchParams: Promise<{ q?: string }>;
};

export default async function JournalMonthPage({ params, searchParams }: JournalMonthPageProps) {
  const { month } = await params;
  if (!isValidMonth(month)) notFound();

  const query = (await searchParams).q?.trim();
  const entries = await getJournalEntries(month, query);
  return <JournalMonthView month={month} entries={entries} searchQuery={query} />;
}
