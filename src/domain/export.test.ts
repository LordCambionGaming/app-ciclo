import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv, toIcs } from './export.ts';

test('CSV: virgolette e formule neutralizzate', () => {
  const csv = toCsv([{ date: '2026-12-01', flow: 3, tags: ['Crampi'], temp: 36.5, weight: null, sleep: 7, notes: '=1+1 "x"' }]);
  assert.ok(csv.includes(`"'=1+1 ""x"""`));
  assert.ok(csv.includes('"medio"'));
});
test('calendario: tre eventi futuri, quelli passati esclusi', () => {
  assert.equal(toIcs('2027-01-01', 30, '2026-12-29').match(/BEGIN:VEVENT/g)!.length, 3);
  const late = toIcs('2026-12-20', 30, '2026-12-29');
  assert.equal(late.match(/BEGIN:VEVENT/g)!.length, 2);
  assert.ok(late.includes('DTSTART;VALUE=DATE:20270119'));
});
