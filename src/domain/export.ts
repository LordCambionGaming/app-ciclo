import { addDays } from './cycle.ts';

type Row = { date: string; flow: number; tags: string[]; temp: number | null; weight: number | null; sleep: number | null; notes: string };
const FLOW = ['', 'spotting', 'leggero', 'medio', 'abbondante'];

export function toCsv(days: Row[]) {
  // L'apostrofo impedisce a Excel di eseguire le note come formule.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = days.map((d) => [d.date, FLOW[d.flow], d.tags.join(', '), d.temp, d.weight, d.sleep, d.notes]);
  return '\ufeff' + [['Data', 'Flusso', 'Sintomi', 'Temperatura', 'Peso', 'Sonno', 'Note'], ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
}

// Un evento per ciclo previsto, con avviso alle 9 di due giorni prima. Titolo volutamente discreto.
export function toIcs(next: string, cycle: number, today: string) {
  const flat = (d: string) => d.replace(/-/g, '');
  const events = [0, 1, 2].map((i) => ({ i, date: addDays(next, i * cycle) })).filter((e) => e.date >= today);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//app-ciclo//IT',
    ...events.flatMap((e) => ['BEGIN:VEVENT', `UID:promemoria-${e.i}@app-ciclo`, `DTSTAMP:${flat(today)}T000000Z`,
      `DTSTART;VALUE=DATE:${flat(e.date)}`, `DTEND;VALUE=DATE:${flat(addDays(e.date, 1))}`, 'SUMMARY:Promemoria personale', 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Promemoria', 'TRIGGER:-P1DT15H', 'END:VALARM', 'END:VEVENT']),
    'END:VCALENDAR', ''].join('\r\n');
}
