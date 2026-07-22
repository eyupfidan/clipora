export type JournalEntrySummary = {
  id: string;
  entryDate: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

export type JournalMonthSummary = {
  month: string;
  entryCount: number;
  latestEntry: JournalEntrySummary;
};

export type JournalEntryInput = {
  entryDate: string;
  title?: string;
  content?: string;
};
