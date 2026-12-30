import assert from 'node:assert/strict';
import { test, before } from 'node:test';
import { build } from 'esbuild';

/**
 * One clock for every time on every page: 24-hour, as the time-of-day rules are
 * written, whatever the browser's own language would do with it.
 */

let lib;

before(async () => {
  const result = await build({
    stdin: {
      contents: "export { clock, stamp } from './src/shared/ui';",
      resolveDir: new URL('..', import.meta.url).pathname,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
  });
  lib = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
});

const at = (...parts) => new Date(...parts).getTime();

test('a time is 24-hour, and midnight is 00, not 24', () => {
  assert.equal(lib.clock(at(2026, 11, 30, 0, 5, 9)), '00:05');
  assert.equal(lib.clock(at(2026, 11, 30, 14, 5, 9)), '14:05');
  assert.equal(lib.clock(at(2026, 11, 30, 14, 5, 9), true), '14:05:09');
});

test('when something happened is told by the calendar, not by 24 hours', () => {
  const now = at(2026, 11, 30, 0, 10);
  assert.equal(lib.stamp(at(2026, 11, 30, 0, 2), false, now), 'today, 00:02');
  assert.equal(lib.stamp(at(2026, 11, 29, 23, 58), false, now), 'yesterday, 23:58');
  assert.equal(lib.stamp(at(2026, 11, 28, 9, 21), false, now), '28 Dec, 09:21');
  assert.equal(lib.stamp(at(2025, 11, 30, 9, 21, 29), true, now), '30 Dec 2025, 09:21:29');
});
