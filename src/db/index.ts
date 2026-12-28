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
    PRAGMA user_version = 1;`);
  return db;
}

const getDb = () => (dbPromise ??= open().catch((e) => { dbPromise = null; throw e; }));

export async function getPeriodDays(): Promise<string[]> {
  const rows = await (await getDb()).getAllAsync<{ date: string }>('SELECT date FROM day_logs WHERE flow > 0');
  return rows.map((r) => r.date);
}

export async function setPeriodDay(date: string, on: boolean) {
  await (await getDb()).runAsync(
    'INSERT INTO day_logs (date, flow) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET flow = excluded.flow',
    date, on ? 2 : 0,
  );
}
