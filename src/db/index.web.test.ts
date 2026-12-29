import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map<string, string>();
let full = false;
Object.assign(globalThis, { localStorage: {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('spazio esaurito'); mem.set(k, v); },
  removeItem: (k: string) => mem.delete(k),
} });
type Db = typeof import('./index.web.ts');
const tab = (n: string): Promise<Db> => import('./index.web.ts' + '?' + n);
const day = (date: string) => ({ date, flow: 3, tags: [], temp: null, weight: null, sleep: null, notes: '' });

test('due schede non si sovrascrivono', async () => {
  const a = await tab('a'), b = await tab('b');
  await a.openWithoutPassword(); await b.openWithoutPassword();
  await a.saveDay(day('2026-12-01'));
  await b.setUsualCycle(31);
  assert.deepEqual((await a.getSummary()).period, ['2026-12-01']);
  assert.equal((await a.getSummary()).usual, 31);
});
test('password: se il salvataggio fallisce non cambia nulla', async () => {
  const a = await tab('c'); await a.openWithoutPassword();
  full = true;
  await assert.rejects(a.setPassword('prova-segreta'));
  full = false;
  assert.equal(a.hasPassword(), false);
  await (await tab('d')).openWithoutPassword();
});
test('backup non valido rifiutato, dati intatti', async () => {
  const a = await tab('e'); await a.openWithoutPassword();
  const good = await a.backupText('prova-segreta');
  assert.equal((await a.readBackup(good, 'prova-segreta')).usual, 31);
  await a.replaceData({} as never);
  const bad = await a.backupText('prova-segreta');
  await assert.rejects(a.readBackup(bad, 'prova-segreta'), /non è un backup valido/);
  await assert.rejects(a.readBackup(good, 'sbagliata'));
});
test('formato precedente: chiave separata migrata senza perdite', async () => {
  const a = await tab('f'); a.wipe(); await a.openWithoutPassword(); await a.saveDay(day('2026-11-30'));
  const { secret, ...box } = JSON.parse(mem.get('ciclo')!);
  mem.set('ciclo', JSON.stringify(box)); mem.set('ciclo-key', secret);
  const b = await tab('g');
  assert.equal(b.hasPassword(), false);
  await b.openWithoutPassword();
  assert.equal(mem.has('ciclo-key'), false);
  assert.deepEqual((await b.getSummary()).period, ['2026-11-30']);
});
