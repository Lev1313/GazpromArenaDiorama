import test from 'node:test';
import assert from 'node:assert/strict';
import { startArena } from '../src/core/startArena.js';

test('startup waits for the scene module before dismissing the loading screen', async () => {
  let loaded;
  const load = new Promise(resolve => { loaded = resolve; });
  let ready = false;
  const startup = startArena({
    load: () => load,
    ready: () => { ready = true; },
    failed: () => assert.fail('unexpected startup failure'),
  });
  assert.equal(ready, false);
  loaded();
  await startup;
  assert.equal(ready, true);
});

for (const [label, error, expected] of [
  ['WebGL', Object.assign(new Error('context'), { code: 'ARENA_WEBGL_STARTUP' }), /WebGL 2/],
  ['asset or module', new Error('module'), /подключение/],
]) {
  test(`startup shows a retry message after a ${label} failure`, async () => {
    let calls = 0;
    await startArena({
      load: () => Promise.reject(error),
      ready: () => assert.fail('failed game must not be shown'),
      failed: (message, original) => {
        calls++;
        assert.match(message, expected);
        assert.equal(original, error);
      },
    });
    assert.equal(calls, 1);
  });
}
