const dayMs = 24 * 60 * 60 * 1000;

function toDayNumber(date: string) {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / dayMs);
}

export function formatDay(dayNumber: number) {
  return new Date(dayNumber * dayMs).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  return formatDay(toDayNumber(date) + days);
}

export function computeStreaks(entryDates: string[], today: string) {
  const days = [...new Set(entryDates.map(toDayNumber))].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous: number | null = null;

  for (const day of days) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const daySet = new Set(days);
  const todayNumber = toDayNumber(today);
  let cursor = daySet.has(todayNumber) ? todayNumber : todayNumber - 1;
  let current = 0;
  while (daySet.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  return { current, longest };
}

export function getOnThisDayDates(today: string, entryDates: string[]) {
  const monthDay = today.slice(5);
  return entryDates.filter((date) => date.slice(5) === monthDay && date < today).sort().reverse();
}
