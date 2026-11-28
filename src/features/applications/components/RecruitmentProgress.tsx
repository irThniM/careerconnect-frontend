import { useRef, useState, type FormEvent } from 'react';
import { updateApplicationStatus, type JobApplication } from '../../../api/applications';
import { respondToInterview, type InterviewResponse } from '../../../api/interviews';
import {
  canRespondToInterview,
  getCurrentInterview,
  isFutureInterviewTime,
  isInterviewTimeChanged,
  isUpcomingConfirmedInterview,
  toLocalDateTimeValue,
} from '../interviewPresentation';
import { applicationStatuses as statusLabels } from '../applicationPresentation';
import { downloadInterviewCalendar } from '../interviewCalendar';
import InterviewDetails from './InterviewDetails';
import { useLanguage } from '../../../i18n/language';


const choices = ['REVIEWING', 'REJECTED'];
const button = 'rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container disabled:opacity-50';

export default function RecruitmentProgress({ application, employer, onUpdated }: {
  application: JobApplication; employer?: boolean; onUpdated?: (next: JobApplication) => void;
}) {
  const { t } = useLanguage();
  const [status, setStatus] = useState(application.status);
  const [interviews, setInterviews] = useState(application.interviews);
  const [choice, setChoice] = useState('REVIEWING');
  const [draft, setDraft] = useState<{ scheduled: string; note: string } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [now] = useState(Date.now);
  const interview = getCurrentInterview(interviews);
  const current = status === 'INTERVIEW' && interview && ['PROPOSED', 'CONFIRMED'].includes(interview.status)
    && isFutureInterviewTime(Date.parse(interview.scheduledStart), now) ? interview : undefined;
  const scheduled = draft?.scheduled ?? toLocalDateTimeValue(current?.scheduledStart);
  const note = draft?.note ?? current?.note ?? '';

  function begin() {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    return true;
  }

  function finish() {
    pending.current = false;
    setBusy(false);
  }

  async function update(nextStatus: string, note = '', time?: string) {
    if (!begin()) return;
    try {
      const next = await updateApplicationStatus(application.id, nextStatus, note, time);
      setStatus(next.status);
      setInterviews(next.interviews);
      onUpdated?.(next);
      setDraft(null);
      setNotice(time ? 'Lịch phỏng vấn đã được ghi nhận.' : 'Đã cập nhật tiến độ tuyển dụng.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được tiến độ.');
    } finally { finish(); }
  }

  function recordInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const date = new Date(scheduled);
    const details = note.trim();
    setNotice('');
    if (!isFutureInterviewTime(date.getTime())) {
      setError('Chọn ngày giờ phỏng vấn trong tương lai.');
      return;
    }
    if (!details) {
      setError('Nhập địa điểm hoặc liên kết phỏng vấn.');
      return;
    }
    const sameTime = current && !isInterviewTimeChanged(scheduled, current);
    if (sameTime && details === current.note?.trim()) {
      setError('');
      setNotice('Giờ hẹn và địa điểm trùng với lịch đã ghi.');
      return;
    }
    void update('INTERVIEW', details, sameTime ? current.scheduledStart : date.toISOString());
  }

  async function respond(answer: InterviewResponse) {
    if (!interview || !begin()) return;
    try {
      const next = await respondToInterview(interview.id, answer, '');
      const updated = interviews.map(item => item.id === next.id ? next : item);
      setInterviews(updated);
      onUpdated?.({ ...application, interviews: updated });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được phản hồi.');
    } finally { finish(); }
  }

  return <section className="mt-3 space-y-2 rounded-xl border border-outline-variant p-4">
    <h3 className="text-sm font-bold">{t("Tiến độ tuyển dụng ·")}{' '}{t(statusLabels[status] ?? status)}</h3>
    {interview && <InterviewDetails interview={interview}>
      {!employer && canRespondToInterview(status, interview, now) && <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} className={button} onClick={() => void respond('CONFIRMED')}>{t('Xác nhận tham gia')}</button>
        <button type="button" disabled={busy} className={button} onClick={() => void respond('DECLINED')}>{t('Báo không thể tham gia')}</button>
      </div>}
      {!employer && isUpcomingConfirmedInterview(interview, now) && <button type="button" className={`mt-3 ${button}`} onClick={() => {
        downloadInterviewCalendar({
          id: interview.id,
          scheduledStart: interview.scheduledStart,
          title: t('Phỏng vấn {position} tại {company}', { position: application.jobTitle, company: application.companyName }),
          details: interview.note,
        });
      }}>{t('Lưu vào lịch (.ics)')}</button>}
      {interview.status === 'PROPOSED' && !canRespondToInterview(status, interview, now) && <p className="mt-2 text-sm">{t("Lịch này đã qua hạn phản hồi.")}</p>}
    </InterviewDetails>}
    {employer && !['HIRED', 'REJECTED'].includes(status) && <>
      <details className="rounded-lg bg-surface-container p-3">
        <summary className="cursor-pointer text-sm font-semibold text-primary">{t(current ? 'Cập nhật lịch phỏng vấn' : 'Ghi lịch phỏng vấn')}</summary>
        <form className="mt-3 space-y-3 text-sm" onSubmit={recordInterview}>
          <p className="text-on-surface-variant">{t('Sau khi thống nhất qua email hoặc Zalo, ghi giờ hẹn tại đây để gửi thông báo cho ứng viên.')}</p>
          <label className="block">{t('Giờ hẹn đã thống nhất (giờ trên thiết bị)')}
            <input type="datetime-local" required className={`mt-1 block max-w-full ${button}`} value={scheduled} disabled={busy}
              onChange={event => setDraft({ scheduled: event.target.value, note })} />
          </label>
          <label className="block">{t('Địa điểm hoặc liên kết phỏng vấn')}
            <textarea required maxLength={1000} rows={2} className={`mt-1 block w-full ${button}`} value={note} disabled={busy}
              onChange={event => setDraft({ scheduled, note: event.target.value })} />
          </label>
          <button type="submit" disabled={busy} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50">
            {t(busy ? 'Đang lưu…' : 'Ghi lịch và báo ứng viên')}
          </button>
        </form>
      </details>
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-primary">{t('Cập nhật trạng thái hồ sơ')}</summary>
        <form className="mt-3 space-y-3 text-sm" onSubmit={event => { event.preventDefault(); void update(choice); }}>
          <label className="block">{t('Trạng thái')}
            <select className={`mt-1 block ${button}`} value={choice} disabled={busy} onChange={event => setChoice(event.target.value)}>
              {choices.map(value => <option key={value} value={value}>{t(statusLabels[value])}</option>)}
            </select>
          </label>
          {choice === 'REJECTED' && <p>{t('Lưu trạng thái này sẽ kết thúc xử lý hồ sơ.')}</p>}
          <button type="submit" disabled={busy} className={button}>{t(busy ? 'Đang lưu…' : 'Lưu trạng thái')}</button>
        </form>
      </details>
    </>}
    {notice && <p className="text-sm text-primary" role="status">{t(notice)}</p>}
    {error && <p className="text-sm text-error" role="alert">{t(error)}</p>}
  </section>;
}
