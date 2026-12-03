export const MOODS = [
  { value: 1, emoji: "😞", labelKey: "moodAwful" },
  { value: 2, emoji: "😕", labelKey: "moodBad" },
  { value: 3, emoji: "😐", labelKey: "moodOkay" },
  { value: 4, emoji: "🙂", labelKey: "moodGood" },
  { value: 5, emoji: "😄", labelKey: "moodGreat" }
] as const;

export function normalizeMood(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
}

export function getMoodEmoji(value: number | null | undefined) {
  return MOODS.find((mood) => mood.value === value)?.emoji ?? null;
}
