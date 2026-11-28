import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(readFileSync(new URL('../src/utils/recruitmentContacts.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
vm.runInNewContext(`(function(exports){${compiled}\n})`) (exports);

test('email contact opens a composed message with encoded recipient and subject', () => {
  assert.equal(exports.emailContactUrl(' person@example.test ', 'Vị trí & lịch?'),
    `mailto:person%40example.test?subject=${encodeURIComponent('Vị trí & lịch?')}`);
});
test('empty or header-shaped email contact cannot create a mail link', () => {
  for (const value of [null, '', 'not-email', 'a@example.test?bcc=other@test.test', 'a@example.test\nBcc:x@test.test'])
    assert.equal(exports.emailContactUrl(value, 'Test'), null);
});
test('telephone links normalize display punctuation and reject unsupported values', () => {
  assert.equal(exports.phoneContactUrl('+84 (912) 345-678'), 'tel:+84912345678');
  assert.equal(exports.phoneContactUrl('0901 234 567'), 'tel:0901234567');
  for (const value of [undefined, '', '123', 'javascript:alert(1)', 'abc0901234567'])
    assert.equal(exports.phoneContactUrl(value), null);
});
test('Zalo opens only from a valid phone number and preserves its normalized digits', () => {
  assert.equal(exports.zaloContactUrl('+84 (912) 345-678'), 'https://zalo.me/84912345678');
  assert.equal(exports.zaloContactUrl('0912 345 678'), 'https://zalo.me/0912345678');
  assert.equal(exports.zaloContactUrl('https://example.test/0912345678'), null);
});
test('job availability labels do not imply any hiring outcome', () => {
  assert.equal(exports.applicationJobLabel('OPEN'), 'Đang nhận hồ sơ');
  assert.equal(exports.applicationJobLabel('EXPIRED'), 'Tin đã hết hạn');
  assert.equal(exports.applicationJobLabel('CLOSED'), 'Đã ngừng nhận hồ sơ');
});
