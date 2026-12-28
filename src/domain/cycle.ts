// Date come stringhe AAAA-MM-GG, calcoli in UTC per evitare errori di fuso/ora legale.
const DAY = 86_400_000;
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const addDays = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY);
export function todayISO(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// Un nuovo ciclo inizia se ci sono almeno 2 giorni liberi dall'ultimo giorno di flusso.
export function periodStarts(days: string[]): string[] {
  const s = [...new Set(days)].sort();
  return s.filter((d, i) => i === 0 || diffDays(s[i - 1]!, d) > 2);
}

export function predict(days: string[], today: string, usual = 28) {
  const starts = periodStarts(days.filter((d) => d <= today));
  const last = starts.at(-1);
  if (!last) return null;
  // Esclude intervalli improbabili (es. mesi non registrati).
  const lengths = starts.slice(1).map((d, i) => diffDays(starts[i]!, d))
    .filter((n) => n >= 15 && n <= 90).slice(-6).sort((a, b) => a - b);
  const mid = Math.floor(lengths.length / 2);
  const cycle = lengths.length === 0 ? usual
    : Math.round(lengths.length % 2 ? lengths[mid]! : (lengths[mid - 1]! + lengths[mid]!) / 2);
  const next = addDays(last, cycle);
  const ovulation = addDays(next, -14);
  return {
    cycleDay: diffDays(last, today) + 1,
    cycle,
    assumed: lengths.length === 0,
    next,
    daysToNext: diffDays(today, next), // negativo = ritardo
    ovulation,
    fertileFrom: addDays(ovulation, -5),
    fertileTo: addDays(ovulation, 1),
    reliable: lengths.length >= 3 && lengths.at(-1)! - lengths[0]! <= 7,
  };
}

// Durata tipica delle mestruazioni (mediana dei periodi registrati, 5 se non ci sono dati).
export function periodLength(days: string[]): number {
  const s = [...new Set(days)].sort();
  const runs: number[] = [];
  let start = s[0];
  s.forEach((d, i) => {
    const nextDay = s[i + 1];
    if (!nextDay || diffDays(d, nextDay) > 2) { runs.push(diffDays(start!, d) + 1); start = nextDay; }
  });
  runs.sort((a, b) => a - b);
  return runs[Math.floor(runs.length / 2)] ?? 5;
}
