import { JournalOverview } from "@/components/journal/JournalOverview";
import { getJournalMonths } from "@/lib/journal/queries";

export default async function JournalPage() {
  const months = await getJournalMonths();
  return <JournalOverview months={months} />;
}
