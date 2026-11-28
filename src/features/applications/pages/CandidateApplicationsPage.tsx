import RecruitmentProgress from '../components/RecruitmentProgress';
import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { getMyApplications, type JobApplication } from '../../../api/applications';
import { isAuthenticatedAs } from '../../../utils/auth';
import { applicationJobLabel, emailContactUrl } from '../../../utils/recruitmentContacts';
import RecruitmentContact from '../components/RecruitmentContact';
import { useLanguage } from '../../../i18n/language';
import { applicationStatuses } from '../applicationPresentation';
import { canRespondToInterview, getCurrentInterview, isUpcomingConfirmedInterview } from '../interviewPresentation';


function recruiterFacebookUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const facebookHost = url.hostname === 'facebook.com' || url.hostname.endsWith('.facebook.com') || url.hostname === 'fb.com';
    return url.protocol === 'https:' && !url.username && !url.password && facebookHost ? url.toString() : null;
  } catch { return null; }
}

function recruiterZaloUrl(value: string | null | undefined): string | null {
  const digits = value?.replace(/\D/g, '') ?? '';
  return digits.length >= 9 && digits.length <= 15 ? `https://zalo.me/${digits}` : null;
}

type ApplicationList = { key: string; items: JobApplication[]; error: string; observedAt: number };
const filterButton = 'inline-flex items-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container aria-[current=page]:border-primary aria-[current=page]:bg-primary-fixed aria-[current=page]:text-on-primary-fixed';

export default function CandidateApplicationsPage() {
  const { t, locale } = useLanguage();
  const [params] = useSearchParams();
  const mode = params.get('view');
  const requestedJob = Number(params.get('jobId'));
  const jobId = Number.isSafeInteger(requestedJob) && requestedJob > 0 ? requestedJob : undefined;
  const authenticated = isAuthenticatedAs('Candidate');
  const [result, setResult] = useState<ApplicationList | null>(null);
  const [notice, setNotice] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${jobId ?? 'all'}:${refreshKey}`;
  const current = result?.key === requestKey ? result : null;
  const loading = !current;
  const appliedDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  useEffect(() => {
    if (!authenticated) return;
    const controller = new AbortController();
    getMyApplications(jobId, controller.signal).then(items => {
      if (!controller.signal.aborted) setResult({ key: requestKey, items, error: '', observedAt: Date.now() });
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setResult({
        key: requestKey, items: [], observedAt: Date.now(),
        error: reason instanceof Error ? reason.message : 'Chưa tải được hồ sơ đã gửi.',
      });
    });
    return () => controller.abort();
  }, [authenticated, jobId, requestKey]);

  if (!authenticated) return <Navigate to="/login" replace />;
  const applications = current?.items ?? [];
  const byInterview = applications.flatMap(application => {
    const interview = getCurrentInterview(application.interviews);
    return interview ? [{ application, interview }] : [];
  });
  const needsResponse = byInterview.filter(({ application, interview }) =>
    canRespondToInterview(application.status, interview, current?.observedAt ?? 0)).map(({ application }) => application);
  const upcoming = byInterview.filter(({ interview }) => isUpcomingConfirmedInterview(interview, current?.observedAt ?? 0))
    .sort((a, b) => Date.parse(a.interview.scheduledStart) - Date.parse(b.interview.scheduledStart))
    .map(({ application }) => application);
  const filters = [
    { id: '', label: 'Tất cả hồ sơ', count: applications.length },
    { id: 'respond', label: 'Cần phản hồi lịch', count: needsResponse.length },
    { id: 'interviews', label: 'Lịch phỏng vấn sắp tới', count: upcoming.length },
  ];
  const visible = mode === 'respond' ? needsResponse : mode === 'interviews' ? upcoming : applications;

  function filterUrl(view: string) {
    const next = new URLSearchParams(params);
    if (view) next.set('view', view);
    else next.delete('view');
    return { search: next.toString() };
  }

  return <section className="flex-1 bg-background px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-4xl">
      <Link to="/jobs" className="text-sm font-semibold text-primary hover:underline">{t("← Tìm việc làm")}</Link>
      {jobId && <Link to="/applications" className="ml-4 text-sm font-semibold text-primary hover:underline">{t("Xem tất cả hồ sơ đã gửi")}</Link>}
      <header className="mt-4 rounded-2xl bg-gradient-to-r from-[#15265f] to-[#2949ad] p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">{t("Hồ sơ của bạn")}</p>
        <h1 className="mt-2 text-2xl font-extrabold">{t("Việc làm đã ứng tuyển")}</h1>
        <p className="mt-2 text-sm leading-6 text-indigo-100">{t("Theo dõi tiến độ hồ sơ, xác nhận lịch phỏng vấn hoặc liên hệ doanh nghiệp khi cần.")}</p>
      </header>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap gap-2" aria-label={t('Theo dõi hồ sơ')}>
          {filters.map(filter => <Link key={filter.id} to={filterUrl(filter.id)} className={filterButton}
            aria-current={(mode === 'interviews' || mode === 'respond' ? mode : '') === filter.id ? 'page' : undefined}>
            {t(filter.label)} {current && !current.error && <span className="tabular-nums">{filter.count}</span>}
          </Link>)}
        </nav>
        <button type="button" onClick={() => { setNotice(false); setRefreshKey(value => value + 1); }} disabled={loading}
          className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary disabled:opacity-60">{t('Làm mới')}</button>
        <Link to="/offers" className={filterButton}>{t('Đề nghị nhận việc')}</Link>
      </div>
      {notice && <p role="status" className="mt-4 text-sm font-semibold text-primary">{t('Đã cập nhật phản hồi lịch phỏng vấn.')}</p>}
      {current?.error && <div role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{t(current.error)}</div>}
      {loading ? <p role="status" className="py-8 text-center text-sm text-on-surface-variant">{t("Đang tải hồ sơ…")}</p>
        : current.error ? null
        : visible.length === 0 ? <div className="mt-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
          <h2 className="font-bold">{t(mode === 'respond' ? 'Bạn chưa có lịch cần phản hồi.'
            : mode === 'interviews' ? 'Bạn chưa có lịch phỏng vấn sắp tới đã xác nhận.' : 'Bạn chưa gửi hồ sơ ứng tuyển')}</h2>
          {mode !== 'respond' && mode !== 'interviews' && <Link to="/jobs" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary">{t("Khám phá việc làm")}</Link>}
        </div> : <div className="mt-5 space-y-4">
        {visible.map((application) => <article key={application.id} className="rounded-xl border border-indigo-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-slate-950">{application.jobTitle}</h2><p className="mt-1 text-sm text-slate-600">{application.companyName}</p><p className="mt-2 text-xs text-slate-500">{t("Đã gửi")}{' '}{appliedDate.format(new Date(application.appliedAt))} · CV: {application.resumeFileName}</p></div><span className="rounded-full bg-primary-fixed px-3 py-1.5 text-xs font-bold text-on-primary-fixed">{t(applicationStatuses[application.status] ?? application.status)}</span></div>
          <p className="mt-3 text-xs text-slate-500">{applicationJobLabel(application.jobStatus)}{t(". Hồ sơ đã nộp vẫn được lưu khi tin ngừng nhận hồ sơ.")}</p>
          {application.jobStatus === 'OPEN' && <Link to={`/jobs/${application.jobId}`} className="mt-2 inline-block text-sm font-semibold text-indigo-800 hover:underline">{t("Xem tin tuyển dụng")}</Link>}
          {['OFFERED', 'HIRED'].includes(application.status) && <Link to={`/offers?applicationId=${application.id}`}
            className="mt-3 block w-fit text-sm font-semibold text-primary hover:underline">{t('Xem đề nghị nhận việc')}</Link>}
          <RecruitmentProgress key={`${application.id}:${refreshKey}`} application={application} onUpdated={updated => {
            setResult(list => list?.key === requestKey
              ? { ...list, items: list.items.map(item => item.id === updated.id ? { ...item, interviews: updated.interviews } : item) }
              : list);
            setNotice(true);
          }} />
          {application.statusHistory.length > 0 && <details className="mt-3 rounded-xl border border-outline-variant p-3 text-sm">
            <summary className="cursor-pointer font-semibold text-primary">{t('Lịch sử xử lý hồ sơ')}</summary>
            <ol className="mt-3 space-y-2">{application.statusHistory.map((entry, index) => <li key={`${entry.createdAt}:${index}`}
              className="flex flex-wrap justify-between gap-2 border-l-2 border-outline-variant pl-3">
              <span>{t(applicationStatuses[entry.newStatus] ?? entry.newStatus)}</span>
              <time dateTime={entry.createdAt} className="text-on-surface-variant">{appliedDate.format(new Date(entry.createdAt))}</time>
            </li>)}</ol>
          </details>}
          {application.coverLetter && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{application.coverLetter}</p>}
          <RecruitmentContact title={t("Liên hệ doanh nghiệp")} email={application.companyContactEmail} phone={application.companyPhoneNumber} subject={`Trao đổi về vị trí ${application.jobTitle}`} />
          {application.recruiterName && <section className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex items-center gap-3">
              {application.recruiterAvatarUrl?.startsWith('https://res.cloudinary.com/')
                ? <img src={application.recruiterAvatarUrl} alt={t("Ảnh người phụ trách tuyển dụng")} className="h-11 w-11 rounded-full object-cover" />
                : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-800"><span className="material-symbols-outlined">person</span></span>}
              <div><h3 className="text-sm font-bold text-slate-900">{application.recruiterName}</h3><p className="text-xs text-slate-600">{t("Người phụ trách tin tuyển dụng")}</p></div>
            </div>
            {(application.recruiterContactEmail || application.recruiterZaloNumber || application.recruiterFacebookUrl) && <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              {emailContactUrl(application.recruiterContactEmail, `Trao đổi về vị trí ${application.jobTitle}`) && <a href={emailContactUrl(application.recruiterContactEmail, `Trao đổi về vị trí ${application.jobTitle}`)!} className="rounded-lg bg-white px-3 py-2 text-indigo-900 ring-1 ring-indigo-100">{t("Email người phụ trách")}</a>}
              {recruiterZaloUrl(application.recruiterZaloNumber) && <a href={recruiterZaloUrl(application.recruiterZaloNumber)!} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-2 text-indigo-900 ring-1 ring-indigo-100">{t("Liên hệ Zalo")}</a>}
              {recruiterFacebookUrl(application.recruiterFacebookUrl) && <a href={recruiterFacebookUrl(application.recruiterFacebookUrl)!} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-2 text-indigo-900 ring-1 ring-indigo-100">{t("Trang Facebook")}</a>}
            </div>}
          </section>}
        </article>)}
      </div>}
    </div>
  </section>;
}
