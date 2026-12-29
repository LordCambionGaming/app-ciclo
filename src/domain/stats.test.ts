import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stats } from './stats.ts';

const d = (date: string, flow: number, tags: string[] = []) => ({ date, flow, tags });
test('medie, durata mestruazioni e sintomi per fase', () => {
  const s = stats([d('2026-01-01', 3, ['Crampi']), d('2026-01-02', 2), d('2026-01-27', 0, ['Crampi']), d('2026-01-31', 3)]);
  assert.deepEqual([s.avgCycle, s.avgPeriod, s.cycles.length], [30, 2, 2]);
  assert.deepEqual(s.tags[0], ['Crampi', { total: 2, during: 1, before: 1 }]);
});
test('nessun dato', () => {
  assert.deepEqual([stats([]).avgCycle, stats([]).range], [null, null]);
});
