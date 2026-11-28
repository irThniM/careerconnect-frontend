import type { ReactNode } from 'react';
import type { InterviewSchedule } from '../../../api/applications';
import { interviewMeetingUrl, interviewStatusLabel } from '../interviewPresentation';
import { useLanguage } from '../../../i18n/language';


export default function InterviewDetails({ interview, children }: { interview: InterviewSchedule; children?: ReactNode }) {
  const { t, locale } = useLanguage();
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' });
  const schedule = new Date(interview.scheduledStart);
  const meetingUrl = interviewMeetingUrl(interview.note);
  const responded = interview.respondedAt ? new Date(interview.respondedAt) : null;
  return (
    <div className={`mt-3 rounded-xl border p-4 ${interview.status === 'CANCELLED' || interview.status === 'DECLINED' ? 'border-slate-200 bg-slate-50 text-slate-700' : 'border-indigo-100 bg-indigo-50 text-indigo-950'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-2 font-bold"><span className="material-symbols-outlined" aria-hidden="true">event</span>{t("Lịch phỏng vấn")}</p><span className="rounded-full bg-white px-3 py-1 text-xs font-bold">{t(interviewStatusLabel(interview.status))}</span></div>
      <p className="mt-2 text-sm">{Number.isFinite(schedule.getTime()) ? dateFormat.format(schedule) : t("Chưa có ngày giờ hợp lệ")}</p>
      {meetingUrl ? <a href={meetingUrl} target="_blank" rel="noreferrer"
        className="mt-2 inline-flex text-sm font-semibold text-primary underline">{t('Mở liên kết phỏng vấn')}</a>
        : interview.note && <p className="mt-2 whitespace-pre-wrap break-words text-sm"><strong>{t("Thông tin từ doanh nghiệp:")}{' '}</strong>{interview.note}</p>}
      {interview.responseNote && <p className="mt-2 whitespace-pre-wrap text-sm"><strong>{t("Ghi chú của ứng viên:")}{' '}</strong>{interview.responseNote}</p>}
      {responded && Number.isFinite(responded.getTime()) && <p className="mt-2 text-xs">{t("Phản hồi lúc")}{' '}{dateFormat.format(responded)}</p>}
      {children}
    </div>
  );
}
