import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as zod from 'zod';

function compile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

function load(compiled, dependencies = {}, globals = {}) {
  const module = { exports: {} };
  vm.runInNewContext(`(function(require, exports, module) {\n${compiled}\n})`, globals)((name) => {
    if (name.endsWith('/i18n/language')) return { useLanguage: () => ({ t: value => value, locale: 'vi-VN' }) };
    assert.ok(name in dependencies, `Unexpected import: ${name}`);
    return dependencies[name];
  }, module.exports, module);
  return module.exports;
}

test('category menu links keep the selected job category through API search and saved filters', async () => {
  const { readJobSearchForm, toJobSearchParams } = load(
    compile('../src/components/candidate/jobs/jobSearchForm.ts'), {}, { URLSearchParams },
  );
  let request;
  const { searchJobs } = load(compile('../src/api/jobs.ts'), {
    './client': { apiFetch: async path => { request = path; return Response.json({ items: [] }); } },
  }, { URLSearchParams });
  const filters = readJobSearchForm(new URLSearchParams('categoryId=17'));
  await searchJobs({ ...filters, page: 2 });
  const query = new URL(request, 'https://example.test').searchParams;
  assert.equal(query.get('categoryId'), '17');
  assert.equal(query.has('industry'), false);
  assert.equal(toJobSearchParams(filters).toString(), 'categoryId=17');
  assert.equal(readJobSearchForm(new URLSearchParams('categoryId=-1')).categoryId, undefined);
  assert.equal(toJobSearchParams(readJobSearchForm(new URLSearchParams('industry=Marketing'))).get('industry'), 'Marketing');
});

const helpers = load(compile('../src/utils/jobPublication.ts'));
const schema = load(compile('../src/utils/createJobSchema.ts'), { zod }).createJobSchema;
const apiCode = compile('../src/api/employer.ts');
const content = {
  title: 'Kỹ sư phần mềm .NET', position: 'Backend Developer', categoryId: 2,
  employmentType: 'FULL_TIME', workMode: 'ONSITE', quantity: 2,
  salaryMin: 20_000_000, salaryMax: 30_000_000, isSalaryNegotiable: false,
  experienceRequired: '1 - 2 năm kinh nghiệm', educationRequired: 'Đại học trở lên',
  location: 'Thành phố Hồ Chí Minh', jobDescription: 'Mô tả công việc chi tiết. '.repeat(4),
  jobRequirements: 'Yêu cầu công việc chi tiết. '.repeat(4), jobBenefits: 'Bảo hiểm', requiredSkillIds: [4, 7],
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function harness(handler = () => new Response(null, { status: 204 })) {
  const calls = [];
  const api = load(apiCode, {
    './client': { apiFetch: async (path, options) => { calls.push({ path, options }); return handler(path, options); } },
  });
  return { api, calls };
}

test('server effective publication status controls labels and archive membership', () => {
  const labels = { OPEN: 'Đang nhận hồ sơ', EXPIRED: 'Hết hạn', CLOSED: 'Đã ngừng nhận' };
  for (const [status, label] of Object.entries(labels)) {
    assert.equal(helpers.jobPublicationDisplay({ status }).label, label);
    assert.equal(helpers.isArchivedJob({ status }), status !== 'OPEN');
  }
  assert.equal(helpers.getJobPublicationStatus({ status: 'OPEN', publicationStatus: 'EXPIRED' }), 'EXPIRED');
  assert.equal(helpers.isArchivedJob({ status: 'OPEN', publicationStatus: 'EXPIRED' }), true);
  assert.equal(helpers.isArchivedJob({ status: 'PENDING_REVIEW' }), false);
  assert.equal(helpers.jobPublicationDisplay({ status: 'CUSTOM_STATE' }).label, 'CUSTOM_STATE');
  // The client must not revive or expire jobs using its own clock.
  assert.equal(helpers.getJobPublicationStatus({ status: 'OPEN', applicationDeadline: '2000-01-01T00:00:00Z' }), 'OPEN');
});

test('closing soon uses open jobs and an inclusive seven-day cutoff in UTC', () => {
  const now = Date.parse('2026-11-20T00:00:00Z');
  const check = (deadline, status = 'OPEN') => helpers.isJobClosingSoon({ status, applicationDeadline: deadline }, now);
  assert.equal(check('2026-11-27T00:00:00'), true);
  assert.equal(check('2026-11-27T00:00:00.001Z'), false);
  assert.equal(check('2026-11-20T00:00:00Z'), false);
  assert.equal(check('2026-11-21T00:00:00Z', 'CLOSED'), false);
  assert.equal(check(null), false);
});

test('editing a loaded job is free and cannot accidentally use the repost path', () => {
  for (const publicationStatus of ['OPEN', 'EXPIRED', 'CLOSED']) {
    assert.equal(helpers.canSubmitJobEditor('edit', { canPublish: false, isJobLoaded: true, publicationStatus }), true);
    assert.equal(helpers.canSubmitJobEditor('edit', { canPublish: true, isJobLoaded: false, publicationStatus }), false);
  }
});

test('create and repost require posting access, and only loaded archived jobs can be reposted', () => {
  for (const publicationStatus of ['EXPIRED', 'CLOSED']) {
    assert.equal(helpers.canSubmitJobEditor('repost', { canPublish: true, isJobLoaded: true, publicationStatus }), true);
    assert.equal(helpers.canSubmitJobEditor('repost', { canPublish: false, isJobLoaded: true, publicationStatus }), false);
    assert.equal(helpers.canSubmitJobEditor('repost', { canPublish: true, isJobLoaded: false, publicationStatus }), false);
  }
  for (const publicationStatus of ['OPEN', 'PENDING_REVIEW', 'DRAFT', undefined]) {
    assert.equal(helpers.canSubmitJobEditor('repost', { canPublish: true, isJobLoaded: true, publicationStatus }), false);
  }
  assert.equal(helpers.canSubmitJobEditor('create', { canPublish: false, isJobLoaded: false }), false);
  assert.equal(helpers.canSubmitJobEditor('create', { canPublish: true, isJobLoaded: false }), true);
});

test('publication deadline retains seconds and uses an explicit UTC+7 timezone', () => {
  const utc = helpers.formatPublicationDate('2026-11-05T03:15:49.123Z');
  assert.match(utc, /10:15:49/);
  assert.match(utc, /05\/11\/2026/);
  assert.match(utc, /\(UTC\+7\)$/);
  assert.equal(utc, helpers.formatPublicationDate('2026-11-05T10:15:49.123+07:00'));
  assert.equal(utc, helpers.formatPublicationDate('2026-11-05T03:15:49.123'));
  assert.match(helpers.formatPublicationDate('2026-11-05T20:00:00Z'), /06\/11\/2026/);
  for (const value of [null, undefined, '', 'not-a-date']) {
    assert.equal(helpers.formatPublicationDate(value), 'Chưa cập nhật');
  }
});

test('form validation no longer requires a client-chosen deadline and drops publication metadata', () => {
  const result = schema.parse({ ...content, salaryMin: 20, salaryMax: 30, applicationDeadline: '2099-01-01', publicationStatus: 'OPEN' });
  assert.equal(Object.hasOwn(result, 'applicationDeadline'), false);
  assert.equal(Object.hasOwn(result, 'publicationStatus'), false);
  assert.equal(result.title, content.title);
  assert.equal(schema.safeParse({ ...content, salaryMin: 20, salaryMax: 30 }).success, true);
});

test('create, edit and same-ID repost send only content; publication metadata cannot be overwritten', async () => {
  const h = harness();
  const loadedJob = { ...content, id: 42, applicationDeadline: '2099-01-01T00:00:00Z', publicationStatus: 'OPEN', status: 'OPEN', applicationCount: 9 };
  await h.api.createEmployerJob(loadedJob);
  await h.api.updateEmployerJob('42', loadedJob);
  await h.api.repostEmployerJob('42', loadedJob);
  assert.deepEqual(h.calls.map(({ path, options }) => [path, options.method]), [
    ['EmployerJob/create', 'POST'], ['EmployerJob/42', 'PUT'], ['EmployerJob/42/repost', 'POST'],
  ]);
  for (const { options } of h.calls) assert.deepEqual(JSON.parse(options.body), content);
  assert.equal(loadedJob.applicationCount, 9);
});

test('stop receiving uses a bodyless close request and never deletes a job', async () => {
  const h = harness();
  await h.api.closeEmployerJob(42);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].path, 'EmployerJob/42/close');
  assert.equal(h.calls[0].options.method, 'PUT');
  assert.equal(Object.hasOwn(h.calls[0].options, 'body'), false);
});

test('loading the editable job retains authoritative publication metadata', async () => {
  const job = { ...content, publicationStatus: 'EXPIRED', applicationDeadline: '2026-11-05T03:15:49Z' };
  const h = harness(() => json(job));
  const result = await h.api.getEmployerJobForEdit('42');
  assert.equal(h.calls[0].path, 'EmployerJob/42/edit');
  assert.deepEqual(JSON.parse(JSON.stringify(result)), job);
});

test('quota conflict and lifecycle conflict preserve distinct server codes', async () => {
  for (const code of ['JOB_POST_CREDITS_EXHAUSTED', 'JOB_NOT_REPOSTABLE']) {
    const h = harness(() => json({ message: 'Không thể đăng lại.', code }, 409));
    await assert.rejects(() => h.api.repostEmployerJob('42', content), (error) => {
      assert.ok(error instanceof h.api.EmployerRequestError);
      assert.equal(error.message, 'Không thể đăng lại.');
      assert.equal(error.status, 409);
      assert.equal(error.code, code);
      return true;
    });
  }
});

test('failed requests surface server errors and keep publication actions failed', async () => {
  const h = harness(() => new Response('Dịch vụ tạm gián đoạn.', { status: 503 }));
  await assert.rejects(() => h.api.createEmployerJob(content), (error) => {
    assert.equal(error.status, 503);
    assert.equal(error.message, 'Dịch vụ tạm gián đoạn.');
    return true;
  });
  const offline = harness(() => { throw new TypeError('Offline'); });
  await assert.rejects(() => offline.api.closeEmployerJob(42), /Offline/);
});

test('job mutations show the field validation message returned by ASP.NET instead of a generic 400', async () => {
  const message = 'Số lượng tuyển cần từ 1 đến 99 người.';
  const h = harness(() => json({ title: 'One or more validation errors occurred.', errors: { Quantity: [message] } }, 400));
  for (const operation of [() => h.api.createEmployerJob(content), () => h.api.updateEmployerJob('42', content), () => h.api.repostEmployerJob('42', content)]) {
    await assert.rejects(operation, (error) => error.status === 400 && error.message === message);
  }
  const malformed = harness(() => json({ errors: { Quantity: [null, 42, { private: true }] } }, 400));
  await assert.rejects(() => malformed.api.createEmployerJob(content), (error) => error.message === 'Máy chủ trả về lỗi 400.');
});

test('client expiry compares the precise instant, including equality and offset timestamps', () => {
  const now = Date.parse('2026-11-05T10:15:49.123Z');
  assert.equal(helpers.isJobExpired('2026-11-05T10:15:49.122Z', now), true);
  assert.equal(helpers.isJobExpired('2026-11-05T10:15:49.123Z', now), true);
  assert.equal(helpers.isJobExpired('2026-11-05T10:15:49.124Z', now), false);
  assert.equal(helpers.isJobExpired('2026-11-05T17:15:49.123+07:00', now), true);
  assert.equal(helpers.isJobExpired('2026-11-05T10:15:49.123', now), true);
  for (const deadline of [null, undefined, '', 'invalid']) assert.equal(helpers.isJobExpired(deadline, now), false);
});

test('expiry scheduling preserves millisecond boundaries and avoids the browser 30-day timeout overflow', () => {
  const now = Date.parse('2026-11-05T10:15:49.123Z');
  assert.equal(helpers.jobExpiryDelay('2026-11-05T10:15:49.124Z', now), 1);
  assert.equal(helpers.jobExpiryDelay('2026-11-05T10:15:49.123Z', now), null);
  assert.equal(helpers.jobExpiryDelay('2026-11-05T10:00:00Z', now), null);
  assert.equal(helpers.jobExpiryDelay(new Date(now + 30 * 86_400_000).toISOString(), now), 2_147_483_647);
  assert.equal(helpers.jobExpiryDelay(null, now), null);
});

function expiryHookHarness(deadline) {
  let now = Date.parse('2026-11-05T10:15:49.123Z');
  let updates = 0;
  let cleanup;
  let nextTimer = 0;
  const timers = new Map();
  const hook = load(compile('../src/hooks/useJobExpiry.ts'), {
    react: {
      useReducer: () => [0, () => { updates += 1; }],
      useEffect: (effect) => { cleanup = effect(); },
    },
    '../utils/jobPublication': {
      isJobExpired: (value) => helpers.isJobExpired(value, now),
      jobExpiryDelay: (value) => helpers.jobExpiryDelay(value, now),
    },
  }, {
    window: {
      setTimeout: (callback, delay) => { const id = ++nextTimer; timers.set(id, { callback, delay }); return id; },
      clearTimeout: (id) => timers.delete(id),
    },
  });
  return {
    expired: hook.useJobExpiry(deadline), timers,
    updates: () => updates,
    advance: (milliseconds) => {
      now += milliseconds;
      const [id, timer] = timers.entries().next().value;
      timers.delete(id);
      timer.callback();
    },
    dispose: () => cleanup(),
  };
}

test('the expiry hook schedules a render at the cutoff and cleans up its timeout on unmount', () => {
  const h = expiryHookHarness('2026-11-05T10:15:49.124Z');
  assert.equal(h.expired, false);
  assert.equal([...h.timers.values()][0].delay, 1);
  h.advance(1);
  assert.equal(h.updates(), 1);
  assert.equal(h.timers.size, 0);
  const future = expiryHookHarness('2026-11-06T10:15:49.123Z');
  assert.equal(future.timers.size, 1);
  future.dispose();
  assert.equal(future.timers.size, 0);
});

test('the expiry hook reschedules long publications after the safe timeout chunk', () => {
  const h = expiryHookHarness('2026-12-05T10:15:49.123Z');
  h.advance(2_147_483_647);
  assert.equal(h.updates(), 1);
  assert.equal([...h.timers.values()][0].delay, 30 * 86_400_000 - 2_147_483_647);
  h.dispose();
});

const submissions = load(compile('../src/utils/jobEditorSubmission.ts'));

test('submission locks survive editor replacement and are shared across edit/repost for the same numeric ID', () => {
  const key = submissions.jobSubmissionKey('00042');
  assert.equal(key, submissions.jobSubmissionKey('42'));
  const release = submissions.beginJobSubmission(key);
  assert.equal(typeof release, 'function');
  assert.equal(submissions.isJobSubmissionPending(key), true);
  assert.equal(submissions.beginJobSubmission(submissions.jobSubmissionKey('42')), null);
  release();
  assert.equal(submissions.isJobSubmissionPending(key), false);
});

test('finishing an old job does not clear another job busy state or a newer lock', () => {
  const releaseA = submissions.beginJobSubmission('job:100');
  const releaseB = submissions.beginJobSubmission('job:200');
  releaseA();
  assert.equal(submissions.isJobSubmissionPending('job:200'), true);
  const releaseNewA = submissions.beginJobSubmission('job:100');
  releaseA();
  assert.equal(submissions.isJobSubmissionPending('job:100'), true);
  releaseNewA();
  releaseB();
});

test('new editor subscribers observe completion of a request started before they mounted', () => {
  const key = submissions.jobSubmissionKey();
  const release = submissions.beginJobSubmission(key);
  const observed = [];
  const unsubscribe = submissions.subscribeJobSubmissions(() => observed.push(submissions.isJobSubmissionPending(key)));
  release();
  assert.deepEqual(observed, [false]);
  unsubscribe();
});

test('editor lifecycle invalidates old completions across unmount and A-to-B-to-A navigation', async () => {
  const lifecycle = submissions.createJobEditorLifecycle();
  const leaveA = lifecycle.enter();
  const isOldA = lifecycle.capture();
  assert.equal(isOldA(), true);
  leaveA();
  const leaveB = lifecycle.enter();
  const isB = lifecycle.capture();
  assert.equal(isOldA(), false);
  leaveB();
  const leaveNewA = lifecycle.enter();
  const isNewA = lifecycle.capture();
  await Promise.resolve();
  assert.equal(isOldA(), false);
  assert.equal(isB(), false);
  assert.equal(isNewA(), true);
  // A late cleanup from the first editor must not invalidate the new editor.
  leaveA();
  assert.equal(isNewA(), true);
  leaveNewA();
  assert.equal(isNewA(), false);
});

test('the apply card isolates submitted state by job and candidate login without remounting for token rotation', () => {
  let session = { revision: 1, accountType: 'Candidate', userId: 'candidate-1', accessToken: 'old' };
  const jsx = (type, props, key) => ({ type, props, key });
  const card = load(compile('../src/components/candidate/job-detail/CandidateApplyCard.tsx'), {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: { useSyncExternalStore: (_subscribe, snapshot) => snapshot() },
    'react-router-dom': { Link: 'a' },
    '../../../api/applications': {},
    '../../../utils/auth': { getAuthSessionSnapshot: () => session },
    '../../../utils/jobPublication': {},
    '../../../hooks/useJobExpiry': {},
  }).default;
  const props = { jobId: 42, applicationDeadline: '2026-12-05T10:15:49Z' };
  const originalKey = card(props).key;
  assert.notEqual(card({ ...props, jobId: 43 }).key, originalKey);
  session = { ...session, accessToken: 'rotated' };
  assert.equal(card(props).key, originalKey);
  session = { ...session, revision: 2, userId: 'candidate-2' };
  assert.notEqual(card(props).key, originalKey);
  session = { ...session, revision: 3, userId: 'candidate-1' };
  assert.notEqual(card(props).key, originalKey);
});
