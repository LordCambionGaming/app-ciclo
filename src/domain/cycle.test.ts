import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, diffDays, periodLength, periodStarts, predict } from './cycle.ts';

test('date: cambio anno, bisestile, ora legale', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(diffDays('2026-03-28', '2026-03-30'), 2);
});
test('raggruppa i giorni di flusso', () => {
  assert.deepEqual(periodStarts(['2026-01-03', '2026-01-01', '2026-01-02', '2026-01-29']), ['2026-01-01', '2026-01-29']);
});
test('senza dati e con un solo ciclo', () => {
  assert.equal(predict([], '2026-01-01'), null);
  const p = predict(['2026-01-01'], '2026-01-05')!;
  assert.deepEqual([p.cycleDay, p.next, p.ovulation, p.reliable], [5, '2026-01-29', '2026-01-15', false]);
});
test('mediana, affidabilità, mese saltato e ritardo', () => {
  const d = ['2026-01-01', '2026-01-31', '2026-03-02', '2026-04-01'];
  const p = predict(d, '2026-05-05')!;
  assert.deepEqual([p.cycle, p.reliable, p.daysToNext], [30, true, -4]);
  assert.equal(predict([...d, '2026-09-01'], '2026-09-01')!.cycle, 30);
});
test('durata delle mestruazioni', () => {
  assert.equal(periodLength([]), 5);
  assert.equal(periodLength(['2026-01-01', '2026-01-02', '2026-01-04', '2026-02-01']), 4);
});
test('durata abituale usata solo senza cicli completi', () => {
  assert.equal(predict(['2026-11-30'], '2026-12-28', 32)!.next, '2027-01-01');
  assert.equal(predict(['2026-01-01', '2026-01-31'], '2026-02-01', 40)!.cycle, 30);
});
