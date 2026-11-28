import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(
  readFileSync(new URL('../src/api/candidateRegistration.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function createHarness(handler) {
  const calls = [];
  const module = { exports: {} };
  const context = vm.createContext({ Headers });
  const execute = vm.runInContext(`(function(require, exports, module) {\n${compiled}\n})`, context);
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

const sent = { email: 'candidate@example.com', registrationToken: 'pending-new', retryAfterSeconds: 45 };

test('resending posts the pending registration token and returns the server cooldown', async () => {
  const h = createHarness(() => json(sent));
  const result = await h.api.resendCandidateOtp('pending-old');
  assert.equal(h.calls[0].path, 'Auth/candidate-otp/resend');
  assert.equal(h.calls[0].options.method, 'POST');
  assert.equal(new Headers(h.calls[0].options.headers).get('Content-Type'), 'application/json');
  assert.deepEqual(JSON.parse(h.calls[0].options.body), { registrationToken: 'pending-old' });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), sent);
});

test('changing email posts the new address with the existing pending registration token', async () => {
  const next = { ...sent, email: 'new@example.com' };
  const h = createHarness(() => json(next));
  const result = await h.api.changeCandidateEmail('pending-old', next.email);
  assert.equal(h.calls[0].path, 'Auth/candidate-otp/change-email');
  assert.equal(h.calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(h.calls[0].options.body), {
    registrationToken: 'pending-old', email: next.email,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), next);
});

test('verification includes the registration token and accepts an empty successful response', async () => {
  const h = createHarness(() => new Response(null, { status: 204 }));
  await h.api.verifyCandidateEmail('pending-old', sent.email, '123456');
  assert.equal(h.calls[0].path, 'Auth/verify-email');
  assert.equal(h.calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(h.calls[0].options.body), {
    registrationToken: 'pending-old', email: sent.email, otp: '123456',
  });
});

for (const operation of ['resend', 'change', 'verify']) {
  test(`${operation} does not treat a rejected request as success`, async () => {
    const h = createHarness(() => json({ message: 'Session expired' }, 400));
    const request = operation === 'resend'
      ? () => h.api.resendCandidateOtp('expired')
      : operation === 'change'
        ? () => h.api.changeCandidateEmail('expired', 'new@example.com')
        : () => h.api.verifyCandidateEmail('expired', sent.email, '123456');
    await assert.rejects(request, (error) => {
      assert.equal(error.message, 'Session expired');
      return true;
    });
  });
}

test('429 exposes the server retry delay while other errors do not impose a cooldown', async () => {
  for (const status of [429, 503]) {
    const h = createHarness(() => json({ message: 'Please retry', retryAfterSeconds: 12.3 }, status));
    await assert.rejects(() => h.api.resendCandidateOtp('pending-old'), (error) => {
      assert.ok(error instanceof h.api.CandidateRegistrationError);
      assert.equal(error.message, 'Please retry');
      assert.equal(error.retryAfterSeconds, status === 429 ? 13 : 0);
      return true;
    });
  }
});

test('network and malformed success responses reject instead of reporting an OTP was sent', async () => {
  const handlers = [
    () => { throw new TypeError('Network unavailable'); },
    () => new Response('not JSON', { status: 200 }),
    () => json({ email: sent.email, retryAfterSeconds: 45 }),
    () => json({ registrationToken: 'pending-new', retryAfterSeconds: 45 }),
    () => json({ ...sent, retryAfterSeconds: -1 }),
  ];
  for (const handler of handlers) {
    const h = createHarness(handler);
    await assert.rejects(() => h.api.resendCandidateOtp('pending-old'));
  }
});

test('retry delays round up positive finite seconds and ignore invalid values', () => {
  const { api } = createHarness(() => json(sent));
  assert.equal(api.getRetryAfterSeconds(2.1), 3);
  for (const value of [0, -2, null, undefined, '45', NaN, Infinity]) {
    assert.equal(api.getRetryAfterSeconds(value), 0);
  }
});
