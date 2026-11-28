import type { InterviewSchedule } from '../../api/applications';

export function interviewStatusLabel(status: string): string {
  switch (status) {
    case 'PROPOSED': return 'Chờ ứng viên phản hồi';
    case 'CONFIRMED': return 'Đã xác nhận tham gia';
    case 'DECLINED': return 'Đã từ chối';
    case 'CANCELLED': return 'Đã hủy';
    default: return status;
  }
}

export function sortInterviews(interviews: InterviewSchedule[]): InterviewSchedule[] {
  return [...interviews].sort((first, second) => second.id - first.id);
}

export function getCurrentInterview(interviews: InterviewSchedule[]): InterviewSchedule | undefined {
  const ordered = sortInterviews(interviews);
  return ordered.find((interview) => interview.status !== 'CANCELLED') ?? ordered[0];
}

export function canRespondToInterview(
  applicationStatus: string,
  interview: InterviewSchedule,
  now = Date.now(),
): boolean {
  return applicationStatus === 'INTERVIEW'
    && interview.status === 'PROPOSED'
    && isFutureInterviewTime(Date.parse(interview.scheduledStart), now);
}

export function isFutureInterviewTime(timestamp: number, now = Date.now()): boolean {
  return Number.isFinite(timestamp) && timestamp > now;
}

export function isUpcomingConfirmedInterview(interview: InterviewSchedule, now: number): boolean {
  return interview.status === 'CONFIRMED' && isFutureInterviewTime(Date.parse(interview.scheduledStart), now);
}

export function interviewMeetingUrl(note: string | null): string | null {
  const value = note?.trim();
  if (!value || /\s/.test(value) || !/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

export function toLocalDateTimeValue(value: string | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function isInterviewTimeChanged(value: string, current: InterviewSchedule | undefined): boolean {
  const proposedMinute = toLocalDateTimeValue(value);
  if (!proposedMinute) return false;
  return proposedMinute !== toLocalDateTimeValue(current?.scheduledStart);
}
