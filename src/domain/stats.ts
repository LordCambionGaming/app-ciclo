import { diffDays, periodStarts } from './cycle.ts';

type Entry = { date: string; flow: number; tags: string[] };

export function stats(days: Entry[]) {
  const flow = days.filter((d) => d.flow > 1).map((d) => d.date);
  const starts = periodStarts(flow);
  const cycles = starts.map((start, i) => {
    const next = starts[i + 1];
    return { start, length: next ? diffDays(start, next) : null, period: flow.filter((d) => d >= start && (!next || d < next)).length };
  });
  const avg = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);
  // Stessi limiti delle previsioni: fuori da 15–90 giorni probabilmente manca una registrazione.
  const lengths = cycles.map((c) => c.length).filter((n): n is number => n !== null && n >= 15 && n <= 90);
  const tags = new Map<string, { total: number; during: number; before: number }>();
  for (const day of days) {
    for (const t of day.tags) {
      const row = tags.get(t) ?? { total: 0, during: 0, before: 0 };
      row.total++;
      if (flow.includes(day.date)) row.during++;
      else if (starts.some((s) => diffDays(day.date, s) >= 1 && diffDays(day.date, s) <= 5)) row.before++;
      tags.set(t, row);
    }
  }
  return {
    cycles: cycles.reverse(),
    avgCycle: avg(lengths),
    avgPeriod: avg(cycles.map((c) => c.period)),
    range: lengths.length ? [Math.min(...lengths), Math.max(...lengths)] as const : null,
    tags: [...tags].sort((a, b) => b[1].total - a[1].total).slice(0, 8),
  };
}
