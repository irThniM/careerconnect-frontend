import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function compile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}
const storeCode = compile('../src/features/job-comparison/jobComparisonStore.ts');
const apiCode = compile('../src/api/jobs.ts');
const key = 'careerconnect.job-comparison.v1';
const job = (id) => ({ id, title: `Việc làm ${id}`, companyName: `Công ty ${id}` });

function load(code, globals, imports = {}) {
  const module = { exports: {} };
  vm.runInNewContext(`(function(require, exports, module) {\n${code}\n})`, globals)((name) => {
    assert.ok(name in imports, `Unexpected import ${name}`);
    return imports[name];
  }, module.exports, module);
  return module.exports;
}

function harness(raw, blocked = '') {
  const data = new Map(raw === undefined ? [] : [[key, raw]]);
  const window = new EventTarget();
  window.sessionStorage = {
    getItem: (name) => {
      if (blocked === 'read') throw new Error('Storage disabled');
      return data.get(name) ?? null;
    },
    setItem: (name, value) => {
      if (blocked === 'write') throw new Error('Quota exceeded');
      data.set(name, value);
    },
    removeItem: (name) => data.delete(name),
  };
  return { store: load(storeCode, { window, Event }), data, window };
}

test('selection is distinct, capped at three, removable, and exposes a stable read snapshot', () => {
  const { store } = harness();
  assert.equal(store.getComparisonJobs(), store.getComparisonJobs());
  assert.equal(store.addComparisonJob(job(1)), 'added');
  assert.equal(store.addComparisonJob(job(1)), 'exists');
  store.addComparisonJob(job(2));
  store.addComparisonJob(job(3));
  assert.equal(store.addComparisonJob(job(4)), 'full');
  assert.deepEqual(Array.from(store.getComparisonJobs(), (item) => item.id), [1, 2, 3]);
  const snapshot = store.getComparisonJobs();
  assert.equal(snapshot, store.getComparisonJobs());
  store.removeComparisonJob(2);
  assert.equal(store.addComparisonJob(job(4)), 'added');
  assert.deepEqual(Array.from(store.getComparisonJobs(), (item) => item.id), [1, 3, 4]);
  assert.equal(snapshot.length, 3);
});

test('reload restores only public selection labels and IDs; clearing removes persisted selection', () => {
  const { store, data } = harness();
  store.addComparisonJob({ ...job(1), accessToken: 'must-not-be-saved', details: 'stale details' });
  const raw = data.get(key);
  assert.deepEqual(JSON.parse(raw), [job(1)]);
  assert.deepEqual(Array.from(harness(raw).store.getComparisonJobs(), (item) => item.id), [1]);
  store.clearComparisonJobs();
  assert.equal(data.has(key), false);
  assert.equal(store.getComparisonJobs().length, 0);
});

test('corrupt, oversized, duplicate and invalid stored selections cannot break or overflow comparison', () => {
  for (const raw of ['broken JSON', '{}', 'null', 'x'.repeat(10_001)]) {
    assert.equal(harness(raw).store.getComparisonJobs().length, 0);
  }
  const { store } = harness(JSON.stringify([null, job(-1), job(1.2), job(1), job(1), job(2), job(3), job(4)]));
  assert.deepEqual(Array.from(store.getComparisonJobs(), (item) => item.id), [1, 2, 3]);
  assert.equal(store.addComparisonJob(job(NaN)), 'invalid');
  assert.equal(store.addComparisonJob(job(Number.MAX_SAFE_INTEGER + 1)), 'invalid');
});

test('disabled storage and quota errors fall back to usable in-memory selection', () => {
  for (const failure of ['read', 'write']) {
    const { store } = harness(undefined, failure);
    assert.equal(store.addComparisonJob(job(1)), 'added');
    assert.equal(store.addComparisonJob(job(2)), 'added');
    assert.deepEqual(Array.from(store.getComparisonJobs(), (item) => item.id), [1, 2]);
    store.removeComparisonJob(1);
    assert.deepEqual(Array.from(store.getComparisonJobs(), (item) => item.id), [2]);
    store.clearComparisonJobs();
    assert.equal(store.getComparisonJobs().length, 0);
  }
});

test('subscribers receive selection changes and stop receiving them after unmount', () => {
  const { store } = harness();
  let calls = 0;
  const unsubscribe = store.subscribeComparisonJobs(() => { calls += 1; });
  store.addComparisonJob(job(1));
  store.addComparisonJob(job(1));
  store.removeComparisonJob(999);
  assert.equal(calls, 1);
  unsubscribe();
  store.clearComparisonJobs();
  assert.equal(calls, 1);
});

test('job detail fetch remains read-only, forwards cancellation, and distinguishes unavailable from server errors', async () => {
  for (const status of [404, 503]) {
    const calls = [];
    const api = load(apiCode, {}, {
      './client': { apiFetch: async (path, options) => {
        calls.push({ path, options });
        return new Response(JSON.stringify({ message: 'Không tải được tin' }), { status });
      } },
    });
    const controller = new AbortController();
    await assert.rejects(api.getJobDetails('42', controller.signal), (error) => error instanceof api.JobDetailsError && error.status === status);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, 'jobs/42');
    assert.equal(calls[0].options.method, undefined);
    assert.equal(calls[0].options.signal, controller.signal);
  }
});
