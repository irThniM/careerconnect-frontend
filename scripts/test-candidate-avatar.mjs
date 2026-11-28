import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';

const sources = ['../src/utils/auth.ts', '../src/utils/candidateProfileSession.ts', '../src/api/candidateAvatar.ts', '../src/components/candidate/profile/profileTypes.ts'];
const compiled = sources.map((source) => ts.transpileModule(readFileSync(new URL(source, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText);

function response(body, status = 200) { return new Response(JSON.stringify(body), { status }); }
const revision = '2026-11-08T11:00:00Z';

function harness(handler = () => response({ avatarUrl: 'https://images.example.test/avatar.png', updatedAt: '2026-11-08T12:00:00Z' })) {
  const store = new Map(Object.entries({ accessToken: 'access-1', refreshToken: 'refresh-1', accountType: 'Candidate', userId: 'candidate-1' }));
  const localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: (key) => store.delete(key) };
  const window = new EventTarget();
  window.location = { pathname: '/profile' };
  const calls = [];
  const context = vm.createContext({ localStorage, window, Event, CustomEvent, FormData, Date, URL, crypto: webcrypto });
  function load(code, imports = {}) {
    const module = { exports: {} };
    vm.runInContext(`(function(require, exports, module) {\n${code}\n})`, context)((name) => {
      if (!(name in imports)) throw new Error(`Unexpected import ${name}`);
      return imports[name];
    }, module.exports, module);
    return module.exports;
  }
  const auth = load(compiled[0]);
  const session = load(compiled[1], { './auth': auth });
  const api = load(compiled[2], { './client': { apiFetch: (path, options) => { calls.push({ path, options }); return handler(path, options); } } });
  return { auth, session, api, form: load(compiled[3]), calls, localStorage, window };
}

test('avatar file validation accepts supported images and rejects empty, oversized or disguised files before requests', async () => {
  const h = harness();
  for (const name of ['photo.PNG', 'photo.jpeg', 'photo.webp']) assert.equal(h.api.validateAvatarFile({ name, size: 123, type: '' }), null);
  for (const file of [
    { name: 'photo.jpg', size: 0, type: 'image/jpeg' },
    { name: 'photo.png', size: h.api.MAX_AVATAR_BYTES + 1, type: 'image/png' },
    { name: 'photo.svg', size: 100, type: 'image/svg+xml' },
    { name: 'photo.jpg', size: 100, type: 'text/html' },
  ]) {
    assert.ok(h.api.validateAvatarFile(file));
    await assert.rejects(() => h.api.uploadCandidateAvatar(file));
  }
  assert.equal(h.calls.length, 0);
});

test('avatar upload posts multipart file with cancellation and accepts the partial server response', async () => {
  const h = harness();
  const file = new File(['image'], 'photo.png', { type: 'image/png' });
  const controller = new AbortController();
  const result = await h.api.uploadCandidateAvatar(file, revision, controller.signal);
  assert.equal(h.calls[0].path, 'CandidateProfile/me/avatar');
  assert.equal(h.calls[0].options.method, 'POST');
  assert.equal(h.calls[0].options.body.get('file').name, file.name);
  assert.equal(h.calls[0].options.signal, controller.signal);
  assert.equal(h.calls[0].options.headers['X-Profile-Updated-At'], revision);
  assert.equal(h.calls[0].options.headers['Content-Type'], undefined);
  assert.equal(result.avatarUrl, 'https://images.example.test/avatar.png');
  assert.equal(result.updatedAt, '2026-11-08T12:00:00Z');
});

test('avatar deletion is bodyless and accepts null avatar without requiring a complete profile', async () => {
  const h = harness(() => response({ avatarUrl: null, updatedAt: '2026-11-08T12:00:00Z' }));
  const result = await h.api.deleteCandidateAvatar(revision);
  assert.equal(result.avatarUrl, null);
  assert.equal(h.calls[0].options.method, 'DELETE');
  assert.equal(h.calls[0].options.body, undefined);
  assert.equal(h.calls[0].options.headers['X-Profile-Updated-At'], revision);
});

test('avatar API preserves conflict/server failures and rejects malformed success payloads', async () => {
  const h = harness(() => response({ message: 'Hồ sơ vừa thay đổi' }, 409));
  await assert.rejects(() => h.api.deleteCandidateAvatar(revision), /Hồ sơ vừa thay đổi/);
  for (const body of [{}, { avatarUrl: null }, { avatarUrl: 123, updatedAt: '2026-11-08T12:00:00Z' }, { avatarUrl: null, updatedAt: 'invalid' }]) {
    await assert.rejects(() => harness(() => response(body)).api.deleteCandidateAvatar(revision));
  }
  await assert.rejects(() => harness(() => new Response('bad JSON')).api.deleteCandidateAvatar(revision));
  await assert.rejects(() => harness(() => response({ avatarUrl: 'javascript:alert(1)', updatedAt: '2026-11-08T12:00:00Z' })).api.deleteCandidateAvatar(revision));
  await assert.rejects(() => harness(() => response({ avatarUrl: null, updatedAt: '2026-11-08T12:00:00Z' })).api.uploadCandidateAvatar(new File(['image'], 'photo.png', { type: 'image/png' }), revision));
  await assert.rejects(() => harness(() => { throw new TypeError('Network unavailable'); }).api.deleteCandidateAvatar(revision), /Network unavailable/);
  const invalidRevision = harness();
  await assert.rejects(() => invalidRevision.api.deleteCandidateAvatar('bad timestamp'));
  assert.equal(invalidRevision.calls.length, 0);
});

test('profile import merges server changes while retaining unsaved field edits', () => {
  const { form } = harness();
  const previous = { ...form.emptyProfileForm, fullName: 'Old name', professionalTitle: 'Old title', summary: 'Old summary' };
  const current = { ...previous, summary: 'My unsaved summary' };
  const incoming = { ...previous, fullName: 'CV name', professionalTitle: 'CV title', summary: 'CV summary', phoneNumber: '0900000000' };
  const merged = form.mergeProfileForm(current, previous, incoming);
  assert.equal(merged.fullName, incoming.fullName);
  assert.equal(merged.professionalTitle, incoming.professionalTitle);
  assert.equal(merged.phoneNumber, incoming.phoneNumber);
  assert.equal(merged.summary, current.summary);
  assert.equal('email' in merged, false);
});

test('operation gate serializes mutations and invalidates old completions across unmount/remount', () => {
  const { session } = harness();
  let identity = 'candidate-1';
  const gate = session.createProfileOperationGate(() => identity);
  gate.activate();
  const first = gate.begin();
  assert.ok(first);
  assert.equal(gate.begin(), null);
  gate.dispose();
  assert.equal(gate.isCurrent(first), false);
  gate.activate();
  const next = gate.begin();
  gate.finish(first);
  assert.equal(gate.isCurrent(next), true);
  assert.equal(gate.begin(), null);
  identity = 'candidate-2';
  assert.equal(gate.isCurrent(next), false);
});

test('reprocessing the same CV keeps unsaved section edits while refreshing untouched sections', () => {
  const { form } = harness();
  const oldItem = { title: 'Old project', organization: null, period: null, description: null };
  const previous = { workExperiences: [], projects: [oldItem], education: [] };
  const current = { ...previous, projects: [{ ...oldItem, title: 'My edited project' }] };
  const incoming = { workExperiences: [{ ...oldItem, title: 'New CV job' }], projects: [{ ...oldItem, title: 'New CV project' }], education: [] };
  const merged = form.mergeResumeSections(current, previous, incoming);
  assert.equal(merged.projects[0].title, 'My edited project');
  assert.equal(merged.workExperiences[0].title, 'New CV job');
});

test('reprocessing cannot move or remove the item targeted by an open section editor', () => {
  const { form } = harness();
  const item = (title) => ({ title, organization: null, period: null, description: null });
  const previous = { workExperiences: [], projects: [item('First project'), item('Editing project')], education: [] };
  for (const projects of [[item('Editing project'), item('First project')], [], [item('Replacement project')]]) {
    const incoming = { workExperiences: [item('New CV job')], projects, education: [] };
    // The editor draft has not been submitted yet, so current still equals previous.
    const merged = form.mergeResumeSections(previous, previous, incoming, 'projects');
    assert.equal(merged.projects, previous.projects);
    assert.equal(merged.workExperiences, incoming.workExperiences);
    const committed = [...merged.projects];
    committed[1] = item('My draft for the editing project');
    assert.equal(committed[0].title, 'First project');
    assert.equal(committed[1].title, 'My draft for the editing project');
    assert.equal(committed.length, 2);
    // Closing the editor after saving also keeps the newly committed local edit.
    const next = form.mergeResumeSections({ ...merged, projects: committed }, incoming, incoming);
    assert.equal(next.projects, committed);
  }
});

test('profile session survives token refresh but rejects completion after logout/account replacement', () => {
  const h = harness();
  const gate = h.session.createProfileOperationGate(h.session.getCandidateProfileSessionKey);
  gate.activate();
  const operation = gate.begin();
  h.auth.updateAuthSessionTokens(h.auth.getAuthSessionSnapshot(), 'access-2', 'refresh-2');
  assert.equal(gate.isCurrent(operation), true);
  h.auth.clearAuthSession();
  assert.equal(gate.isCurrent(operation), false);
  h.auth.saveAuthSession({ accessToken: 'access-3', accountType: 'Candidate', userId: 'candidate-2', fullName: 'Other' });
  assert.equal(gate.isCurrent(operation), false);
});

test('header display rejects a late old profile and never exposes another candidate avatar', () => {
  const h = harness();
  const scope = h.session.getCandidateProfileSessionKey();
  assert.equal(h.session.publishCandidateDisplay(scope, { fullName: 'Name', avatarUrl: 'https://images.example.test/new.png', updatedAt: '2026-11-08T12:00:00Z' }), true);
  assert.equal(h.session.publishCandidateDisplay(scope, { fullName: 'Old', avatarUrl: 'https://images.example.test/old.png', updatedAt: '2026-11-08T11:00:00Z' }), false);
  assert.equal(h.session.readCandidateDisplay().avatarUrl, 'https://images.example.test/new.png');
  h.auth.saveAuthSession({ accessToken: 'other', accountType: 'Candidate', userId: 'candidate-2', fullName: 'Other' });
  assert.equal(h.session.readCandidateDisplay(), null);
  assert.equal(h.session.publishCandidateDisplay(scope, { fullName: 'Late', avatarUrl: 'https://images.example.test/old.png' }), false);
});
