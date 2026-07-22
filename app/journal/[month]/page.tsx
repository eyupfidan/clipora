import { notFound } from "next/navigation";
import { JournalMonthView } from "@/components/journal/JournalMonthView";
import { isValidMonth } from "@/lib/journal/date";
import { getJournalEntries } from "@/lib/journal/queries";

type JournalMonthPageProps = {
  params: Promise<{ month: string }>;
};

export default async function JournalMonthPage({ params }: JournalMonthPageProps) {
  const { month } = await params;
  if (!isValidMonth(month)) notFound();

  const entries = await getJournalEntries(month);
  return <JournalMonthView month={month} entries={entries} />;
}
