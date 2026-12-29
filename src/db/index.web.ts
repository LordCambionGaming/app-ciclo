import type { Day } from './index';
import { isValidData } from '../domain/backup.ts';
export type { Day };
// Versione web: un unico archivio cifrato (AES-GCM, chiave derivata dalla password).
type Data = { days: Record<string, Day>; usual: number };
// "secret" c'è solo senza password. Tutto sta in una voce, così ogni scrittura è atomica.
type Box = { v: 1; salt: string; iv: string; data: string; secret?: string };
type Session = { key: CryptoKey; salt: string; secret?: string };
const STORE = 'ciclo';
const OLD_KEY = 'ciclo-key'; // formato precedente
let session: Session | null = null;
let data: Data;
let seen = ''; // ultimo contenuto letto o scritto da questa scheda

const b64 = (b: Uint8Array) => { let s = ''; b.forEach((x) => (s += String.fromCharCode(x))); return btoa(s); };
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n: number) => b64(crypto.getRandomValues(new Uint8Array(n)));

async function derive(password: string, salt: string) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(s: Session, value: Data) {
  const iv = random(12);
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: bytes(iv) }, s.key, new TextEncoder().encode(JSON.stringify(value)));
  const box: Box = { v: 1, salt: s.salt, iv, data: b64(new Uint8Array(enc)), secret: s.secret };
  return JSON.stringify(box);
}
async function openBox(box: Box, key: CryptoKey) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data));
  return JSON.parse(new TextDecoder().decode(plain)) as Partial<Data>;
}
const complete = (d: Partial<Data>): Data => ({ days: d.days ?? {}, usual: d.usual ?? 28 });

// Una sola operazione alla volta, anche fra più schede.
const locked = <T>(job: () => Promise<T>): Promise<T> =>
  (typeof navigator !== 'undefined' && navigator.locks ? navigator.locks.request(STORE, job) as Promise<T> : job());

// Ricarica ciò che un'altra scheda può aver scritto.
async function refresh() {
  if (!session) throw new Error('App bloccata');
  const text = localStorage.getItem(STORE);
  if (text === seen) return;
  const box = text ? (JSON.parse(text) as Box) : null;
  if (!box || box.salt !== session.salt) throw new Error('Dati cambiati in un’altra scheda: ricarica la pagina.');
  data = complete(await openBox(box, session.key));
  seen = text!;
}
async function write(s: Session, value: Data) {
  const text = await seal(s, value);
  localStorage.setItem(STORE, text); // se fallisce, resta tutto com'era
  localStorage.removeItem(OLD_KEY);
  session = s; data = value; seen = text;
}
const change = (next: (current: Data) => Data) => locked(async () => { await refresh(); await write(session!, next(data)); });
const read = <T>(pick: (current: Data) => T) => locked(async () => { await refresh(); return pick(data); });

const stored = () => { const t = localStorage.getItem(STORE); return t ? (JSON.parse(t) as Box) : null; };
export const hasPassword = () => { const b = stored(); return !!b && !b.secret && localStorage.getItem(OLD_KEY) === null; };

async function start(password: string, secret?: string) {
  const text = localStorage.getItem(STORE);
  if (!text) {
    const salt = random(16);
    return write({ key: await derive(password, salt), salt, secret }, { days: {}, usual: 28 });
  }
  const box = JSON.parse(text) as Box;
  const key = await derive(password, box.salt);
  const value = complete(await openBox(box, key));
  session = { key, salt: box.salt, secret }; data = value; seen = text;
  if (secret && !box.secret) await write(session, data); // aggiorna il vecchio formato
}
export const unlock = (password: string) => locked(() => start(password));
export const openWithoutPassword = () => locked(async () => {
  const secret = stored()?.secret ?? localStorage.getItem(OLD_KEY) ?? random(32);
  await start(secret, secret);
});

export const setPassword = (password: string | null) => locked(async () => {
  await refresh();
  const secret = password === null ? random(32) : undefined;
  const salt = random(16);
  await write({ key: await derive(password ?? secret!, salt), salt, secret }, data);
});

// Il backup è sempre cifrato con una password, anche se l'app non ne ha una.
export const backupText = (password: string) => read((d) => d).then(async (d) => {
  const salt = random(16);
  return seal({ key: await derive(password, salt), salt }, d);
});
export async function readBackup(text: string, password: string): Promise<Data> {
  const box = JSON.parse(text) as Box;
  const value: unknown = await openBox(box, await derive(password, box.salt));
  if (!isValidData(value)) throw new Error('Il file non è un backup valido.');
  return value as Data;
}
export const replaceData = (value: Data) => change(() => value);
export function wipe() {
  localStorage.removeItem(STORE);
  localStorage.removeItem(OLD_KEY);
  session = null;
}

export const getDay = (date: string) => read((d): Day => d.days[date] ?? { date, flow: 0, tags: [], temp: null, weight: null, sleep: null, notes: '' });
export const saveDay = (day: Day) => change((d) => ({ ...d, days: { ...d.days, [day.date]: day } }));
export const deleteDay = (date: string) => change((d) => {
  const days = { ...d.days };
  delete days[date];
  return { ...d, days };
});
export const getSummary = () => read((d) => {
  const all = Object.values(d.days);
  return { period: all.filter((x) => x.flow > 1).map((x) => x.date), logged: all.map((x) => x.date), usual: d.usual };
});
export const setUsualCycle = (usual: number) => change((d) => ({ ...d, usual }));
export const getAllDays = () => read((d) => Object.values(d.days).sort((a, b) => a.date.localeCompare(b.date)));
