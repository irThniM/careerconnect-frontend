import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';

// Run the actual auth/client TypeScript offline, with browser storage and fetch fakes.
const sourceFiles = ['../src/utils/auth.ts', '../src/api/client.ts'];
const compiled = sourceFiles.map((file) => ts.transpileModule(
  readFileSync(new URL(file, import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText);

const defaultSession = {
  accessToken: 'access-old', refreshToken: 'refresh-old', accountType: 'Candidate', userId: 'candidate-1',
};
const nextSession = {
  accessToken: 'candidate-next', refreshToken: 'candidate-refresh-next', accountType: 'Candidate', userId: 'candidate-2',
};
const employerSession = {
  accessToken: 'employer-access', refreshToken: 'employer-refresh', accountType: 'Employer', userId: 'employer-2',
  fullName: 'Recruiter', email: 'recruiter@example.test',
};
const adminSession = {
  accessToken: 'admin-access', refreshToken: 'admin-refresh', accountType: 'Admin', userId: 'admin-3',
  fullName: 'Administrator', email: 'admin@example.test',
};

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function createHarness(handler, session = defaultSession) {
  const storage = new Map(Object.entries(session));
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  const window = new EventTarget();
  window.location = { pathname: '/' };
  const events = [];
  for (const type of ['auth-session-updated', 'auth-session-expired']) {
    window.addEventListener(type, (event) => events.push({
      type: event.type, accountType: event.detail?.accountType, accessToken: auth.getAccessToken(),
    }));
  }
  const calls = [];
  const context = vm.createContext({
    localStorage, window, Event, CustomEvent, Headers, FormData, crypto: webcrypto,
    fetch: (url, options = {}) => {
      const call = { url, options, authorization: new Headers(options.headers).get('Authorization') };
      calls.push(call);
      return handler(call);
    },
  });
  const load = (code, imports) => {
    const module = { exports: {} };
    const execute = vm.runInContext(`(function(require, exports, module) {\n${code}\n})`, context);
    execute((name) => {
      if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
      return imports[name];
    }, module.exports, module);
    return module.exports;
  };
  const auth = load(compiled[0], {});
  const client = load(compiled[1], {
    './config': { apiUrl: (path) => `https://test.invalid/api/${path}` },
    '../utils/auth': auth,
  });
  return {
    auth, client, calls, events, localStorage, window,
    expired: () => events.filter((event) => event.type === 'auth-session-expired'),
  };
}

const isRefresh = ({ url }) => url.endsWith('/Auth/refresh-token');
const oldTokenRejected = ({ authorization }) => authorization === 'Bearer access-old';

test('refresh success rotates tokens and retries with the new Bearer token', async () => {
  const h = createHarness((call) => isRefresh(call)
    ? json({ accessToken: 'access-new', refreshToken: 'refresh-new' })
    : json({}, oldTokenRejected(call) ? 401 : 200));
  assert.equal((await h.client.apiFetch('CandidateProfile/me')).status, 200);
  assert.equal(h.auth.getAccessToken(), 'access-new');
  assert.equal(h.auth.getAuthSessionSnapshot().refreshToken, 'refresh-new');
  assert.equal(h.calls[2].authorization, 'Bearer access-new');
  assert.deepEqual(JSON.parse(h.calls[1].options.body), { refreshToken: 'refresh-old' });
  assert.equal(h.expired().length, 0);
});

for (const status of [400, 401, 403]) {
  test(`refresh ${status} clears credentials and publishes one expiry event with the previous role`, async () => {
    const h = createHarness((call) => isRefresh(call) ? json({}, status) : json({}, 401));
    h.localStorage.setItem('adminTheme', 'dark');
    assert.equal((await h.client.apiFetch('private')).status, 401);
    assert.equal(h.auth.getAccessToken(), null);
    assert.equal(h.auth.getAuthSessionSnapshot().refreshToken, null);
    assert.equal(h.auth.getAccountType(), null);
    assert.equal(h.localStorage.getItem('adminTheme'), 'dark');
    assert.equal(h.expired().length, 1);
    assert.equal(h.expired()[0].accountType, 'Candidate');
    assert.equal(h.events.find((event) => event.type === 'auth-session-updated').accessToken, null);
  });
}

test('missing refresh token expires the authenticated session without attempting refresh', async () => {
  const { refreshToken: _unused, ...session } = defaultSession;
  const h = createHarness(() => json({}, 401), session);
  await h.client.apiFetch('private');
  assert.equal(h.calls.length, 1);
  assert.equal(h.auth.getAccessToken(), null);
  assert.equal(h.expired().length, 1);
});

for (const failure of ['network', 500, 503, 'malformed', 'missing-token']) {
  test(`refresh ${failure} preserves the session so an outage does not log the user out`, async () => {
    const h = createHarness((call) => {
      if (!isRefresh(call)) return json({}, 401);
      if (failure === 'network') throw new TypeError('Failed to fetch');
      if (failure === 'malformed') return new Response('not JSON', { status: 200 });
      if (failure === 'missing-token') return json({ refreshToken: 'ignored' });
      return json({ message: 'invalid refresh token (an outage response)' }, failure);
    });
    assert.equal((await h.client.apiFetch('private')).status, 401);
    assert.equal(h.auth.getAccessToken(), 'access-old');
    assert.equal(h.auth.getAuthSessionSnapshot().refreshToken, 'refresh-old');
    assert.equal(h.expired().length, 0);
  });
}

test('a second 401 after successful refresh expires the current session without looping', async () => {
  const h = createHarness((call) => isRefresh(call) ? json({ accessToken: 'access-new' }) : json({}, 401));
  assert.equal((await h.client.apiFetch('private')).status, 401);
  assert.equal(h.calls.length, 3);
  assert.equal(h.auth.getAccessToken(), null);
  assert.equal(h.expired().length, 1);
});

test('anonymous 401 does not refresh or publish an expiry event', async () => {
  const h = createHarness(() => json({}, 401), {});
  await h.client.apiFetch('private');
  assert.equal(h.calls.length, 1);
  assert.equal(h.expired().length, 0);
});

test('auth endpoint 401 and protected endpoint 403 preserve the existing session', async () => {
  const h = createHarness((call) => json({}, call.url.includes('/Auth/') ? 401 : 403));
  await h.client.apiFetch('Auth/login/candidate', { method: 'POST' });
  await h.client.apiFetch('private');
  assert.equal(h.calls.length, 2);
  assert.equal(h.auth.getAccessToken(), 'access-old');
  assert.equal(h.expired().length, 0);
});

test('an explicit token belonging to another request cannot refresh or clear the current login', async () => {
  const h = createHarness(() => json({}, 401));
  await h.client.apiFetch('private', { headers: { Authorization: 'Bearer unrelated-token' } });
  assert.equal(h.calls.length, 1);
  assert.equal(h.auth.getAccessToken(), 'access-old');
  assert.equal(h.expired().length, 0);
});

test('simultaneous 401 responses share one refresh and both retry successfully', async () => {
  const refresh = deferred();
  const started = deferred();
  const h = createHarness((call) => {
    if (isRefresh(call)) { started.resolve(); return refresh.promise; }
    return json({}, oldTokenRejected(call) ? 401 : 200);
  });
  const requests = [h.client.apiFetch('one'), h.client.apiFetch('two')];
  await started.promise;
  await new Promise(setImmediate);
  assert.equal(h.calls.filter(isRefresh).length, 1);
  refresh.resolve(json({ accessToken: 'access-new', refreshToken: 'refresh-new' }));
  const responses = await Promise.all(requests);
  assert.deepEqual(responses.map((response) => response.status), [200, 200]);
  assert.equal(h.calls.filter(isRefresh).length, 1);
  assert.equal(h.expired().length, 0);
});

test('an old 401 arriving after rotation retries the new token without a second refresh', async () => {
  const late = deferred();
  const h = createHarness((call) => {
    if (isRefresh(call)) return json({ accessToken: 'access-new', refreshToken: 'refresh-new' });
    if (oldTokenRejected(call) && call.url.endsWith('/slow')) return late.promise;
    return json({}, oldTokenRejected(call) ? 401 : 200);
  });
  const slow = h.client.apiFetch('slow');
  assert.equal((await h.client.apiFetch('fast')).status, 200);
  late.resolve(json({}, 401));
  assert.equal((await slow).status, 200);
  assert.equal(h.calls.filter(isRefresh).length, 1);
  assert.equal(h.calls.at(-1).authorization, 'Bearer access-new');
});

test('an old request cannot expire a newer login, even when the new login has identical tokens', async () => {
  for (const newSession of [nextSession, defaultSession]) {
    const response = deferred();
    const h = createHarness(() => response.promise);
    const request = h.client.apiFetch('private');
    h.auth.saveAuthSession(newSession);
    response.resolve(json({}, 401));
    await request;
    assert.equal(h.calls.length, 1);
    assert.equal(h.auth.getAccessToken(), newSession.accessToken);
    assert.equal(h.expired().length, 0);
  }
});

for (const result of ['success', 'rejected', 'logout']) {
  test(`pending refresh ${result} cannot restore or clear a login that changed while it ran`, async () => {
    const refresh = deferred();
    const started = deferred();
    const h = createHarness((call) => {
      if (isRefresh(call)) { started.resolve(); return refresh.promise; }
      return json({}, 401);
    });
    const request = h.client.apiFetch('private');
    await started.promise;
    if (result === 'logout') h.auth.clearAuthSession();
    else h.auth.saveAuthSession(nextSession);
    refresh.resolve(result === 'rejected' ? json({}, 401) : json({ accessToken: 'stale-access', refreshToken: 'stale-refresh' }));
    await request;
    assert.equal(h.auth.getAccessToken(), result === 'logout' ? null : nextSession.accessToken);
    assert.equal(h.auth.getAuthSessionSnapshot().refreshToken, result === 'logout' ? null : nextSession.refreshToken);
    assert.equal(h.expired().length, 0);
    assert.equal(h.calls.length, 2);
  });
}

test('a pending retry 401 cannot expire a newer login', async () => {
  const retry = deferred();
  const started = deferred();
  const h = createHarness((call) => {
    if (isRefresh(call)) return json({ accessToken: 'access-new' });
    if (oldTokenRejected(call)) return json({}, 401);
    started.resolve();
    return retry.promise;
  });
  const request = h.client.apiFetch('private');
  await started.promise;
  h.auth.saveAuthSession(nextSession);
  retry.resolve(json({}, 401));
  await request;
  assert.equal(h.auth.getAccessToken(), nextSession.accessToken);
  assert.equal(h.expired().length, 0);
});

test('finishing an old refresh does not discard the newer login shared refresh promise', async () => {
  const refreshOld = deferred();
  const refreshNew = deferred();
  const oldStarted = deferred();
  const newStarted = deferred();
  const h = createHarness((call) => {
    if (isRefresh(call)) {
      if (JSON.parse(call.options.body).refreshToken === 'refresh-old') {
        oldStarted.resolve();
        return refreshOld.promise;
      }
      newStarted.resolve();
      return refreshNew.promise;
    }
    return json({}, call.authorization === 'Bearer candidate-rotated' ? 200 : 401);
  });
  const old = h.client.apiFetch('old');
  await oldStarted.promise;
  h.auth.saveAuthSession(nextSession);
  const newer = h.client.apiFetch('new');
  await newStarted.promise;
  refreshOld.resolve(json({ accessToken: 'stale' }));
  await old;
  const concurrent = h.client.apiFetch('new-concurrent');
  await new Promise(setImmediate);
  assert.equal(h.calls.filter(isRefresh).length, 2);
  refreshNew.resolve(json({ accessToken: 'candidate-rotated' }));
  assert.deepEqual((await Promise.all([newer, concurrent])).map((response) => response.status), [200, 200]);
  assert.equal(h.expired().length, 0);
});

test('storage replacement from another tab is recognized before an old response can clear it', async () => {
  const response = deferred();
  const h = createHarness(() => response.promise);
  const request = h.client.apiFetch('private');
  const previous = JSON.parse(h.localStorage.getItem('careerconnect.auth.candidate'));
  h.localStorage.setItem('careerconnect.auth.candidate', JSON.stringify({ ...previous, ...nextSession, sessionId: 'another-tab-login' }));
  response.resolve(json({}, 401));
  await request;
  assert.equal(h.calls.length, 1);
  assert.equal(h.auth.getAccessToken(), nextSession.accessToken);
  assert.equal(h.expired().length, 0);
});

test('expiry routing uses the previous account role', () => {
  const h = createHarness(() => json({}));
  assert.equal(h.auth.getLoginPath('Admin'), '/admin-secure-login');
  assert.equal(h.auth.getLoginPath('Employer'), '/employer/login');
  assert.equal(h.auth.getLoginPath('Candidate'), '/login');
  assert.equal(h.auth.getLoginPath(null), '/login');
});

test('legacy employer and admin credentials migrate only into their matching portal', () => {
  for (const legacy of [employerSession, adminSession]) {
    const h = createHarness(() => json({}), legacy);
    assert.equal(h.auth.isAuthenticated(), false);
    assert.equal(h.auth.getStoredUser(), null);
    assert.equal(h.auth.getAccessToken('Candidate'), null);
    assert.equal(h.localStorage.getItem('accessToken'), null);
    assert.equal(h.localStorage.getItem('accountType'), null);
    h.window.location.pathname = legacy.accountType === 'Employer' ? '/employer' : '/admin/dashboard';
    assert.equal(h.auth.isAuthenticated(), true);
    assert.equal(h.auth.getAccessToken(), legacy.accessToken);
    assert.equal(h.auth.getStoredUser().fullName, legacy.fullName);
    assert.equal(h.auth.getAccountType(), legacy.accountType);
  }
});

test('candidate, employer and admin logins coexist and API requests use only the current portal', async () => {
  const h = createHarness(() => json({}));
  h.auth.saveAuthSession({ ...defaultSession, fullName: 'Candidate' }, 'Candidate');
  const candidateSession = h.auth.getAuthSessionSnapshot();
  h.window.location.pathname = '/employer/login';
  h.auth.saveAuthSession(employerSession, 'Employer');
  await h.client.apiFetch('Employer/dashboard');
  assert.equal(h.calls.at(-1).authorization, 'Bearer employer-access');
  h.window.location.pathname = '/admin-secure-login';
  h.auth.saveAuthSession(adminSession, 'Admin');
  await h.client.apiFetch('Admin/dashboard');
  assert.equal(h.calls.at(-1).authorization, 'Bearer admin-access');
  h.window.location.pathname = '/jobs';
  assert.equal(h.auth.isCurrentAuthSession(candidateSession), true);
  assert.equal(h.auth.getStoredUser().fullName, 'Candidate');
  assert.equal(h.auth.isAuthenticatedAs('Candidate'), true);
  await h.client.apiFetch('CandidateProfile/me');
  assert.equal(h.calls.at(-1).authorization, 'Bearer access-old');
  assert.equal(h.auth.getAccessToken('Employer'), employerSession.accessToken);
  assert.equal(h.auth.getAccessToken('Admin'), adminSession.accessToken);
});

test('public candidate pages never send an employer or admin token when no candidate has logged in', async () => {
  for (const login of [employerSession, adminSession]) {
    const h = createHarness(() => json({}), {});
    h.auth.saveAuthSession(login, login.accountType);
    assert.equal(h.auth.isAuthenticated(), false);
    assert.equal(h.auth.getStoredUser(), null);
    await h.client.apiFetch('Jobs');
    assert.equal(h.calls.at(-1).authorization, null);
    assert.equal(h.auth.getAccessToken(login.accountType), login.accessToken);
  }
});

test('logout and rejected refresh clear only their own portal and preserve other logins', async () => {
  const h = createHarness((call) => isRefresh(call) ? json({}, 401) : json({}, 401));
  h.auth.saveAuthSession(employerSession, 'Employer');
  h.auth.saveAuthSession(adminSession, 'Admin');
  h.window.location.pathname = '/employer/dashboard';
  h.auth.clearAuthSession();
  assert.equal(h.auth.getAccessToken(), null);
  assert.equal(h.auth.getAccessToken('Candidate'), defaultSession.accessToken);
  assert.equal(h.auth.getAccessToken('Admin'), adminSession.accessToken);
  h.window.location.pathname = '/admin/profile';
  await h.client.apiFetch('Admin/profile');
  assert.equal(h.auth.getAccessToken(), null);
  assert.equal(h.auth.getAccessToken('Candidate'), defaultSession.accessToken);
  assert.equal(h.expired().length, 1);
  assert.equal(h.expired()[0].accountType, 'Admin');
});

test('login response with the wrong or unsupported role never replaces a saved account', () => {
  const h = createHarness(() => json({}));
  const before = h.auth.getAuthSessionSnapshot();
  assert.throws(() => h.auth.saveAuthSession(employerSession, 'Candidate'));
  assert.throws(() => h.auth.saveAuthSession({ ...defaultSession, accountType: 'Unknown' }));
  assert.equal(h.auth.getAccessToken(), defaultSession.accessToken);
  assert.equal(h.auth.getAccessToken('Employer'), null);
  assert.equal(h.auth.isCurrentAuthSession(before), true);
});

test('switching portals during a refresh cannot retry with or clear the other portal login', async () => {
  for (const status of [200, 401]) {
    const refresh = deferred();
    const started = deferred();
    const h = createHarness((call) => {
      if (isRefresh(call)) { started.resolve(); return refresh.promise; }
      return json({}, 401);
    });
    h.auth.saveAuthSession(employerSession, 'Employer');
    const request = h.client.apiFetch('CandidateProfile/me');
    await started.promise;
    h.window.location.pathname = '/employer/dashboard';
    refresh.resolve(json({ accessToken: 'stale-candidate', refreshToken: 'stale-refresh' }, status));
    await request;
    assert.equal(h.auth.getAccessToken(), employerSession.accessToken);
    assert.equal(h.auth.getAccessToken('Candidate'), defaultSession.accessToken);
    assert.equal(h.calls.length, 2);
    assert.equal(h.expired().length, 0);
  }
});

test('anonymous auth requests omit the existing Bearer but password changes can refresh it', async () => {
  const h = createHarness((call) => {
    if (isRefresh(call)) return json({ accessToken: 'access-new', refreshToken: 'refresh-new' });
    return json({}, oldTokenRejected(call) ? 401 : 200);
  });
  for (const path of ['Auth/login/candidate', 'Auth/register', 'Auth/verify-email']) {
    await h.client.apiFetch(path, { method: 'POST' });
    assert.equal(h.calls.at(-1).authorization, null);
  }
  const passwordResponse = await h.client.apiFetch('Auth/change-password', { method: 'POST' });
  assert.equal(passwordResponse.status, 200);
  assert.equal(h.calls.at(-1).authorization, 'Bearer access-new');
  assert.equal(h.calls.filter(isRefresh).length, 1);
});

test('refresh requests from different portals do not share or overwrite each other', async () => {
  const pendingCandidate = deferred();
  const pendingEmployer = deferred();
  const candidateStarted = deferred();
  const employerStarted = deferred();
  const h = createHarness((call) => {
    if (isRefresh(call)) {
      if (JSON.parse(call.options.body).refreshToken === defaultSession.refreshToken) {
        candidateStarted.resolve();
        return pendingCandidate.promise;
      }
      employerStarted.resolve();
      return pendingEmployer.promise;
    }
    return json({}, call.authorization === 'Bearer employer-rotated' ? 200 : 401);
  });
  h.auth.saveAuthSession(employerSession, 'Employer');
  const candidateRequest = h.client.apiFetch('CandidateProfile/me');
  await candidateStarted.promise;
  h.window.location.pathname = '/employer/dashboard';
  const employerRequest = h.client.apiFetch('Employer/dashboard');
  await employerStarted.promise;
  pendingCandidate.resolve(json({ accessToken: 'late-candidate' }));
  await candidateRequest;
  const otherEmployerRequest = h.client.apiFetch('Employer/profile');
  await new Promise(setImmediate);
  assert.equal(h.calls.filter(isRefresh).length, 2);
  pendingEmployer.resolve(json({ accessToken: 'employer-rotated', refreshToken: 'employer-refresh-new' }));
  assert.deepEqual((await Promise.all([employerRequest, otherEmployerRequest])).map((res) => res.status), [200, 200]);
  assert.equal(h.auth.getAccessToken(), 'employer-rotated');
  assert.equal(h.auth.getAccessToken('Candidate'), defaultSession.accessToken);
  assert.equal(h.expired().length, 0);
});

test('portal selection respects route boundaries, including secure admin login', () => {
  const h = createHarness(() => json({}));
  for (const path of ['/', '/login', '/jobs/42', '/profile', '/administration', '/employers']) {
    assert.equal(h.auth.getPortalAccountType(path), 'Candidate');
  }
  for (const path of ['/employer', '/employer/login', '/employer/dashboard/applications']) {
    assert.equal(h.auth.getPortalAccountType(path), 'Employer');
  }
  for (const path of ['/admin', '/admin/dashboard', '/admin-secure-login']) {
    assert.equal(h.auth.getPortalAccountType(path), 'Admin');
  }
});
