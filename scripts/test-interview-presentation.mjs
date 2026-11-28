import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(
  readFileSync(new URL('../src/features/applications/interviewPresentation.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const module = { exports: {} };
vm.runInNewContext(`(function(exports, module) {\n${compiled}\n})`, { URL })(module.exports, module);
const helpers = module.exports;

function interview(overrides = {}) {
  return {
    id: 1,
    applicationId: 10,
    scheduledStart: '2026-11-05T03:15:49.123Z',
    status: 'PROPOSED',
    note: null,
    responseNote: null,
    ...overrides,
  };
}

test('all response states have distinct Vietnamese labels and unknown states stay visible', () => {
  const labels = {
    PROPOSED: 'Chờ ứng viên phản hồi',
    CONFIRMED: 'Đã xác nhận tham gia',
    DECLINED: 'Đã từ chối',
    CANCELLED: 'Đã hủy',
  };
  for (const [status, label] of Object.entries(labels)) {
    assert.equal(helpers.interviewStatusLabel(status), label);
  }
  assert.equal(helpers.interviewStatusLabel('COMPLETED'), 'COMPLETED');
});

test('only a pending future interview on an active interview application can be answered', () => {
  const proposed = interview();
  const scheduled = Date.parse(proposed.scheduledStart);
  assert.equal(helpers.canRespondToInterview('INTERVIEW', proposed, scheduled - 1), true);
  assert.equal(helpers.canRespondToInterview('INTERVIEW', proposed, scheduled), false);
  assert.equal(helpers.canRespondToInterview('INTERVIEW', proposed, scheduled + 1), false);
  for (const status of ['CONFIRMED', 'DECLINED', 'CANCELLED', 'proposed']) {
    assert.equal(helpers.canRespondToInterview('INTERVIEW', interview({ status }), scheduled - 1), false);
  }
  for (const status of ['RECEIVED', 'REVIEWING', 'OFFERED', 'HIRED', 'REJECTED', 'WITHDRAWN']) {
    assert.equal(helpers.canRespondToInterview(status, proposed, scheduled - 1), false);
  }
  assert.equal(helpers.canRespondToInterview('INTERVIEW', interview({ scheduledStart: 'invalid' }), scheduled - 1), false);
});

test('history follows creation order even when a new interview moves to an earlier date', () => {
  const olderCancelled = interview({ id: 1, status: 'CANCELLED', scheduledStart: '2026-11-09T03:00:00Z' });
  const newer = interview({ id: 2 });
  const newestEarlier = interview({ id: 3, scheduledStart: '2026-11-04T03:00:00Z' });
  const input = [olderCancelled, newestEarlier, newer];
  const sorted = helpers.sortInterviews(input);
  assert.notEqual(sorted, input);
  assert.deepEqual(Array.from(sorted, (item) => item.id), [3, 2, 1]);
  assert.deepEqual(input.map((item) => item.id), [1, 3, 2]);
  assert.equal(sorted[0], newestEarlier);
});

test('current interview prefers the latest noncancelled schedule and falls back to cancelled history', () => {
  const old = interview({ id: 1, status: 'CONFIRMED' });
  const current = interview({ id: 2, status: 'DECLINED' });
  const cancelled = interview({ id: 3, status: 'CANCELLED' });
  assert.equal(helpers.getCurrentInterview([old, cancelled, current]), current);
  assert.equal(helpers.getCurrentInterview([cancelled, interview({ id: 4, status: 'CANCELLED' })]).id, 4);
  assert.equal(helpers.getCurrentInterview([]), undefined);
});

test('datetime input uses local clock time without seconds and rejects invalid dates', () => {
  const value = interview().scheduledStart;
  const date = new Date(value);
  const pad = (part) => String(part).padStart(2, '0');
  const expected = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  assert.equal(helpers.toLocalDateTimeValue(value), expected);
  for (const empty of [undefined, '', 'invalid']) {
    assert.equal(helpers.toLocalDateTimeValue(empty), '');
  }
});

test('unchanged minute does not reschedule because of ISO format, offsets or seconds', () => {
  const current = interview();
  const localMinute = helpers.toLocalDateTimeValue(current.scheduledStart);
  assert.equal(helpers.isInterviewTimeChanged(localMinute, current), false);
  assert.equal(helpers.isInterviewTimeChanged('2026-11-05T03:15:00Z', current), false);
  assert.equal(helpers.isInterviewTimeChanged('2026-11-05T10:15:59+07:00', current), false);
  assert.equal(helpers.isInterviewTimeChanged('2026-11-05T03:16:00Z', current), true);
  assert.equal(helpers.isInterviewTimeChanged(localMinute, undefined), true);
  assert.equal(helpers.isInterviewTimeChanged('', current), false);
  assert.equal(helpers.isInterviewTimeChanged('invalid', current), false);
});

test('only confirmed future appointments appear in the upcoming interview view', () => {
  const confirmed = interview({ status: 'CONFIRMED' });
  const start = Date.parse(confirmed.scheduledStart);
  assert.equal(helpers.isUpcomingConfirmedInterview(confirmed, start - 1), true);
  assert.equal(helpers.isUpcomingConfirmedInterview(confirmed, start), false);
  assert.equal(helpers.isUpcomingConfirmedInterview(interview(), start - 1), false);
  assert.equal(helpers.isUpcomingConfirmedInterview({ ...confirmed, scheduledStart: 'invalid' }, start - 1), false);
});

test('interview details make standalone web links clickable without rewriting location text', () => {
  assert.equal(helpers.interviewMeetingUrl(' https://meet.example.test/team?ref=7 '), 'https://meet.example.test/team?ref=7');
  for (const note of [null, 'Tòa nhà A, tầng 4', 'https://meet.example.test/team at 9', 'javascript:alert(1)', 'https://company.test@other.test']) {
    assert.equal(helpers.interviewMeetingUrl(note), null);
  }
});

test('interview calendar preserves its start time and folds escaped Vietnamese text', () => {
  const source = readFileSync(new URL('../src/features/applications/interviewCalendar.ts', import.meta.url), 'utf8');
  const script = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(script, { exports, TextEncoder });
  const event = {
    id: 41, scheduledStart: '2026-12-01T10:30:00+07:00',
    title: 'Phỏng vấn, ứng viên; CareerConnect '.repeat(4),
    details: 'Phòng A\\B\r\nDTEND:không phải một thuộc tính lịch',
  };
  const file = exports.buildInterviewCalendar(event, new Date('2026-11-23T03:00:00Z'));
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  const lines = file.replaceAll('\r\n ', '').split('\r\n');
  assert.ok(lines.includes('DTSTART:20261201T033000Z'));
  assert.ok(lines.includes('DTSTAMP:20261123T030000Z'));
  assert.ok(lines.includes('UID:interview-41@careerconnect'));
  assert.ok(lines.includes('SUMMARY:' + 'Phỏng vấn\\, ứng viên\\; CareerConnect '.repeat(4)));
  assert.ok(lines.includes('DESCRIPTION:Phòng A\\\\B\\nDTEND:không phải một thuộc tính lịch'));
  assert.equal(lines.some(line => line.startsWith('DTEND:')), false);
  assert.equal(exports.buildInterviewCalendar({ ...event, scheduledStart: 'invalid' }), null);
});
