import type { Day } from './index';
export type { Day };
// Versione web: un unico archivio cifrato (AES-GCM, chiave derivata dalla password).
type Data = { days: Record<string, Day>; usual: number };
type Box = { v: 1; salt: string; iv: string; data: string };
const STORE = 'ciclo';
let key: CryptoKey | null = null;
let salt: Uint8Array<ArrayBuffer>;
let data: Data;

const b64 = (b: Uint8Array) => { let s = ''; b.forEach((x) => (s += String.fromCharCode(x))); return btoa(s); };
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(password: string, s: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function decrypt(text: string, password: string) {
  const box = JSON.parse(text) as Box;
  const s = bytes(box.salt);
  const k = await derive(password, s);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, k, bytes(box.data));
  return { k, s, d: JSON.parse(new TextDecoder().decode(plain)) as Data };
}
async function persist(next: Data) {
  if (!key) throw new Error('App bloccata');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(next)));
  localStorage.setItem(STORE, JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(enc)) }));
  data = next;
}
// Senza password la chiave è generata a caso e salvata nel browser.
const DEVICE = 'ciclo-key';
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const hasPassword = () => localStorage.getItem(STORE) !== null && localStorage.getItem(DEVICE) === null;
export async function unlock(password: string) {
  const text = localStorage.getItem(STORE);
  if (text) {
    const r = await decrypt(text, password);
    key = r.k; salt = r.s; data = r.d;
  } else {
    await protect(password, { days: {}, usual: 28 });
  }
}
export async function openWithoutPassword() {
  let secret = localStorage.getItem(DEVICE);
  if (!secret) localStorage.setItem(DEVICE, (secret = random()));
  await unlock(secret);
}
async function protect(password: string, next: Data) {
  salt = crypto.getRandomValues(new Uint8Array(16));
  key = await derive(password, salt);
  await persist(next);
}
export async function setPassword(password: string | null) {
  if (password === null) {
    const secret = random();
    localStorage.setItem(DEVICE, secret);
    await protect(secret, data);
  } else {
    await protect(password, data);
    localStorage.removeItem(DEVICE);
  }
}
// Il backup è sempre cifrato con una password, anche se l'app non ne ha una.
export async function backupText(password: string) {
  const s = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(password, s), new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({ v: 1, salt: b64(s), iv: b64(iv), data: b64(new Uint8Array(enc)) });
}
export async function restore(text: string, password: string) {
  const { d } = await decrypt(text, password); // se fallisce, i dati attuali restano
  await persist(d);
}
export function wipe() {
  localStorage.removeItem(STORE);
  localStorage.removeItem(DEVICE);
}

export async function getDay(date: string): Promise<Day> {
  return data.days[date] ?? { date, flow: 0, tags: [], temp: null, weight: null, sleep: null, notes: '' };
}
export const saveDay = (d: Day) => persist({ ...data, days: { ...data.days, [d.date]: d } });
export async function deleteDay(date: string) {
  const days = { ...data.days };
  delete days[date];
  await persist({ ...data, days });
}
export async function getSummary() {
  const all = Object.values(data.days);
  return { period: all.filter((d) => d.flow > 1).map((d) => d.date), logged: all.map((d) => d.date), usual: data.usual };
}
export const setUsualCycle = (usual: number) => persist({ ...data, usual });
export const getAllDays = async (): Promise<Day[]> => Object.values(data.days).sort((a, b) => a.date.localeCompare(b.date));
