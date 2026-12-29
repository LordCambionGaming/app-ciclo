import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const KEY = 'db_key';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open() {
  const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  let key = await SecureStore.getItemAsync(KEY, options);
  if (!key) {
    key = Array.from(await Crypto.getRandomBytesAsync(32), (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync(KEY, key, options);
  }
  const db = await SQLite.openDatabaseAsync('ciclo.db');
  await db.execAsync(`PRAGMA key = "x'${key}'"`);
  // Senza SQLCipher (es. Expo Go) i dati resterebbero in chiaro: meglio fermarsi.
  const cipher = await db.getFirstAsync('PRAGMA cipher_version');
  if (!cipher) throw new Error('Cifratura non disponibile: usa la build dell’app, non Expo Go.');
  await db.execAsync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS day_logs (date TEXT PRIMARY KEY NOT NULL, flow INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`);
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((v?.user_version ?? 0) < 2) {
    await db.withTransactionAsync(() => db.execAsync(`
      ALTER TABLE day_logs ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE day_logs ADD COLUMN temp REAL;
      ALTER TABLE day_logs ADD COLUMN weight REAL;
      ALTER TABLE day_logs ADD COLUMN sleep REAL;
      ALTER TABLE day_logs ADD COLUMN notes TEXT NOT NULL DEFAULT '';
      PRAGMA user_version = 2;`));
  }
  return db;
}

const getDb = () => (dbPromise ??= open().catch((e) => { dbPromise = null; throw e; }));

export type Day = { date: string; flow: number; tags: string[]; temp: number | null; weight: number | null; sleep: number | null; notes: string };

export async function getDay(date: string): Promise<Day> {
  const r = await (await getDb()).getFirstAsync<Omit<Day, 'tags'> & { tags: string }>('SELECT * FROM day_logs WHERE date = ?', date);
  return r ? { ...r, tags: JSON.parse(r.tags) } : { date, flow: 0, tags: [], temp: null, weight: null, sleep: null, notes: '' };
}
export async function saveDay(d: Day) {
  await (await getDb()).runAsync('INSERT OR REPLACE INTO day_logs (date, flow, tags, temp, weight, sleep, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
    d.date, d.flow, JSON.stringify(d.tags), d.temp, d.weight, d.sleep, d.notes);
}
export async function deleteDay(date: string) {
  await (await getDb()).runAsync('DELETE FROM day_logs WHERE date = ?', date);
}
// flow: 0 nessuno, 1 spotting (non conta come mestruazione), 2-4 flusso
export async function getSummary() {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string; flow: number }>('SELECT date, flow FROM day_logs');
  const s = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'cycle'");
  return { period: rows.filter((r) => r.flow > 1).map((r) => r.date), logged: rows.map((r) => r.date), usual: Number(s?.value ?? 28) };
}
export async function setUsualCycle(n: number) {
  await (await getDb()).runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES ('cycle', ?)", String(n));
}
export async function getAllDays(): Promise<Day[]> {
  const rows = await (await getDb()).getAllAsync<Omit<Day, 'tags'> & { tags: string }>('SELECT * FROM day_logs ORDER BY date');
  return rows.map((r) => ({ ...r, tags: JSON.parse(r.tags) }));
}
