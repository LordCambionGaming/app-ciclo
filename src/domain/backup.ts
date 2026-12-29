// Controllo del contenuto di un backup prima di sostituire i dati.
const num = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v));
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isValidData(x: unknown): boolean {
  if (!obj(x) || !obj(x.days) || typeof x.usual !== 'number' || !(x.usual >= 18 && x.usual <= 60)) return false;
  return Object.entries(x.days).every(([date, d]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) && obj(d) && d.date === date &&
    [0, 1, 2, 3, 4].includes(d.flow as number) &&
    Array.isArray(d.tags) && d.tags.every((t) => typeof t === 'string') &&
    num(d.temp) && num(d.weight) && num(d.sleep) && typeof d.notes === 'string');
}
