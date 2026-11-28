import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(
  readFileSync(new URL('../src/api/interviews.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function createHarness(handler) {
  const calls = [];
  const module = { exports: {} };
  const execute = vm.runInNewContext(`(function(require, exports, module) {\n${compiled}\n})`);
  execute((name) => {
    assert.equal(name, './client');
    return {
      apiFetch: (path, options) => {
        calls.push({ path, options });
        return handler({ path, options });
      },
    };
  }, module.exports, module);
  return { api: module.exports, calls };
}

const interview = {
  id: 19, applicationId: 4, scheduledStart: '2030-01-02T09:30:00Z',
  status: 'CONFIRMED', note: 'Online', responseNote: 'Tôi sẽ tham gia.', respondedAt: '2029-12-31T08:00:00Z',
};

test('confirmation submits the interview ID and trimmed note, retaining server data', async () => {
  const h = createHarness(() => json(interview));
  const result = await h.api.respondToInterview(19, 'CONFIRMED', '  Tôi sẽ tham gia.  ');
  assert.equal(h.calls[0].path, 'interviews/19/response');
  assert.equal(h.calls[0].options.method, 'PUT');
  assert.deepEqual(JSON.parse(h.calls[0].options.body), { response: 'CONFIRMED', responseNote: 'Tôi sẽ tham gia.' });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), interview);
});

test('declining permits an optional empty note and preserves the declined response', async () => {
  const declined = { ...interview, status: 'DECLINED', responseNote: null };
  const h = createHarness(() => json(declined));
  const result = await h.api.respondToInterview(19, 'DECLINED', '   ');
  assert.deepEqual(JSON.parse(h.calls[0].options.body), { response: 'DECLINED', responseNote: null });
  assert.equal(result.status, 'DECLINED');
  assert.equal(result.responseNote, null);
});

for (const status of [400, 404, 409]) {
  test(`HTTP ${status} retains its status and server message instead of reporting success`, async () => {
    const h = createHarness(() => json({ message: 'Lịch không còn nhận phản hồi.' }, status));
    await assert.rejects(() => h.api.respondToInterview(19, 'CONFIRMED', ''), (error) => {
      assert.ok(error instanceof h.api.InterviewResponseError);
      assert.equal(error.status, status);
      assert.equal(error.message, 'Lịch không còn nhận phản hồi.');
      return true;
    });
  });
}

test('non-JSON errors retain an actionable status for conflict refresh', async () => {
  const h = createHarness(() => new Response('Conflict', { status: 409 }));
  await assert.rejects(() => h.api.respondToInterview(19, 'DECLINED', ''), (error) => {
    assert.equal(error.status, 409);
    assert.match(error.message, /409/);
    return true;
  });
});

test('invalid response choices and oversized notes are rejected before a request', async () => {
  const h = createHarness(() => json(interview));
  await assert.rejects(() => h.api.respondToInterview(19, 'CANCELLED', ''));
  await assert.rejects(() => h.api.respondToInterview(19, 'CONFIRMED', 'a'.repeat(1001)));
  assert.equal(h.calls.length, 0);
  await h.api.respondToInterview(19, 'CONFIRMED', 'a'.repeat(1000));
  assert.equal(h.calls.length, 1);
});

test('network and malformed successful responses reject instead of fabricating confirmation', async () => {
  const handlers = [
    () => { throw new TypeError('Offline'); },
    () => new Response('not JSON', { status: 200 }),
    () => json(null),
    () => json({ ...interview, id: 20 }),
    () => json({ ...interview, status: 'PROPOSED' }),
    () => json({ ...interview, scheduledStart: 'invalid' }),
    () => json({ ...interview, responseNote: 123 }),
  ];
  for (const handler of handlers) {
    const h = createHarness(handler);
    await assert.rejects(() => h.api.respondToInterview(19, 'CONFIRMED', ''));
  }
});
