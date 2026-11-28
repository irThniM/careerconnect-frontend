import RecruitmentProgress from '../components/RecruitmentProgress';
import ApplicationLabels from '../components/ApplicationLabels';
import { applicationStatuses } from '../applicationPresentation';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { downloadApplicantResume, getEmployerApplications, type JobApplication } from '../../../api/applications';
import ApplicantResumePreview from '../components/ApplicantResumePreview';
import { getEmployerDashboard, type EmployerDashboardJob } from '../../../api/employer';
import RecruitmentContact from '../components/RecruitmentContact';
import MatchExplanationPanel from '../../ai-matching/components/MatchExplanationPanel';
import ApplicationReply from '../../notifications/ApplicationReply';
import { useDashboardWatchlist, usePortalPreferences } from '../../settings/usePortalSettings';
import { useLanguage } from '../../../i18n/language';


const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
function jobLabel(status: string): string {
  return ({ OPEN: 'Đang nhận hồ sơ', EXPIRED: 'Hết hạn', CLOSED: 'Đã ngừng nhận hồ sơ', PENDING_REVIEW: 'Chờ duyệt', DRAFT: 'Bản nháp' } as Record<string, string>)[status] || status;
}

type ApplicationList = { jobId: number | null; refreshKey: number; items: JobApplication[]; error: string };
export default function EmployerApplicationsPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { key: locationKey } = useLocation();
  const { preferences } = usePortalPreferences('Employer');
  const { watched, toggleWatched, canSave } = useDashboardWatchlist('Employer', 'applications');
  const watchedOnly = searchParams.get('watch') === '1';
  const rawJobId = Number(searchParams.get('jobId'));
  const jobId = Number.isSafeInteger(rawJobId) && rawJobId > 0 ? rawJobId : null;
  const [jobs, setJobs] = useState<EmployerDashboardJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [list, setList] = useState<ApplicationList>({ jobId: null, refreshKey: -1, items: [], error: '' });
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ locationKey: string; application: JobApplication } | null>(null);
  const [search, setSearch] = useState('');
  const requestedStatus = searchParams.get('status') ?? '';
  const statusFilter = Object.hasOwn(applicationStatuses, requestedStatus) ? requestedStatus : '';
  const [sortOverride, setSort] = useState<string | null>(null);
  const sort = sortOverride ?? preferences.applicationSort;
  const downloadLock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    let active = true;
    getEmployerDashboard().then((dashboard) => { if (active) setJobs(dashboard.recentJobs); })
      .catch((reason) => { if (active) setJobsError(reason instanceof Error ? reason.message : 'Chưa tải được tin tuyển dụng.'); })
      .finally(() => { if (active) setJobsLoading(false); });
    return () => { active = false; mounted.current = false; };
  }, []);
  useEffect(() => {
    if (!jobId) return;
    let active = true;
    getEmployerApplications(jobId)
      .then((items) => { if (active) setList({ jobId, refreshKey, items, error: '' }); })
      .catch((reason) => { if (active) setList({ jobId, refreshKey, items: [], error: reason instanceof Error ? reason.message : 'Chưa tải được hồ sơ ứng tuyển.' }); });
    return () => { active = false; };
  }, [jobId, refreshKey]);
  const loading = jobId !== null && (list.jobId !== jobId || list.refreshKey !== refreshKey);
  const applications = list.jobId === jobId && list.refreshKey === refreshKey ? list.items : [];
  const query = search.trim().toLocaleLowerCase('vi');
  const watchedCount = applications.filter(item => watched.has(item.id)).length;
  const visibleApplications = applications.filter(item =>
    (!watchedOnly || watched.has(item.id))
    && (!statusFilter || item.status === statusFilter)
    && [item.candidateName, item.candidateTitle, ...(item.employerLabels ?? [])]
      .some(value => value?.toLocaleLowerCase('vi').includes(query)));
  if (sort === 'recent') visibleApplications.sort((a, b) => Date.parse(b.appliedAt) - Date.parse(a.appliedAt));
  const selectedJob = jobs.find((job) => job.id === jobId);
  const listError = list.jobId === jobId && list.refreshKey === refreshKey ? list.error : '';

  function updateFilter(name: 'jobId' | 'watch' | 'status', value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  }

  const downloadResume = async (application: JobApplication) => {
    if (downloadLock.current) return;
    downloadLock.current = true;
    setBusyId(application.id);
    setActionError('');
    try {
      const file = await downloadApplicantResume(application.id);
      if (!mounted.current) return;
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = application.resumeFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      if (mounted.current) setActionError(reason instanceof Error ? reason.message : 'Chưa tải được CV.');
    } finally {
      downloadLock.current = false;
      if (mounted.current) setBusyId(null);
    }
  };

  return <div className="text-slate-800">
    <div className="mx-auto max-w-5xl">
      <Link to="/employer/dashboard" className="text-sm font-semibold text-blue-900 hover:underline">{t("← Dashboard doanh nghiệp")}</Link>
      <header className="mt-4 rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-200">{t("Hồ sơ ứng tuyển")}</p>
        <h1 className="mt-2 text-2xl font-extrabold">{selectedJob?.title || t('Chọn tin và xem ứng viên')}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-blue-100">{t("Xem hồ sơ đã nộp, cập nhật tiến độ tuyển dụng và theo dõi phản hồi lịch phỏng vấn.")}</p>
      </header>
      {jobsError && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{jobsError}</p>}
      <section className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="block min-w-0 flex-1 text-sm font-bold text-slate-900">{t("Tin tuyển dụng")}<select value={jobId || ''} disabled={jobsLoading || busyId !== null} onChange={(event) => { setActionError(''); updateFilter('jobId', event.target.value); }} className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal disabled:opacity-60"><option value="">{jobsLoading ? t("Đang tải…") : t("Chọn một tin tuyển dụng")}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title} · {jobLabel(job.status)}</option>)}{jobId && !selectedJob && <option value={jobId}>Tin #{jobId}</option>}</select></label>
        <button type="button" onClick={() => { setActionError(''); setRefreshKey((value) => value + 1); }} disabled={!jobId || loading || busyId !== null} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-60">{t("Làm mới hồ sơ")}</button>
      </section>
      {!jobId && !jobsLoading && jobs.length === 0 && !jobsError && <p className="mt-4 rounded-xl bg-white p-6 text-sm text-slate-600">{t("Doanh nghiệp chưa có tin tuyển dụng.")}</p>}
      {(listError || actionError) && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{actionError || listError}</p>}
      {watchedOnly && !jobId && jobs.length > 0 && <p className="mt-4 text-sm text-slate-600">Chọn tin tuyển dụng để xem hồ sơ đã đánh dấu cần xem lại.</p>}
      {jobId && <p className="mt-4 text-xs text-slate-500">{selectedJob && `${jobLabel(selectedJob.status)} · `}Đánh dấu xem lại được lưu trên trình duyệt này.</p>}
      {!loading && applications.length > 0 && <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="min-w-40 flex-1 text-sm font-semibold">{t("Tìm ứng viên")}<input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Tên, vị trí hoặc nhãn")} className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal" /></label>
        <label className="text-sm font-semibold">{t('Trạng thái')}
          <select value={statusFilter} onChange={event => updateFilter('status', event.target.value)}
            className="mt-1 block rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2">
            <option value="">{t('Tất cả trạng thái')}</option>
            {Object.entries(applicationStatuses).map(([status, label]) => <option key={status} value={status}>{t(label)}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">{t("Sắp xếp")}<select value={sort} onChange={event => setSort(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal"><option value="match">{t("Theo tương đồng")}</option><option value="recent">{t("Mới nộp nhất")}</option></select></label>
        <label className="flex items-center gap-2 py-2 text-sm font-semibold"><input type="checkbox" checked={watchedOnly}
          onChange={event => updateFilter('watch', event.target.checked ? '1' : '')} className="accent-primary" />{t("Chỉ hồ sơ cần xem lại (")}{watchedCount})</label>
        <span className="py-2 text-sm text-slate-600">{visibleApplications.length}/{applications.length}{' '}{t("hồ sơ")}</span>
      </div>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">{t("Đang tải hồ sơ…")}</p> : jobId && !listError && visibleApplications.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">{applications.length ? t("Không có hồ sơ phù hợp với bộ lọc.") : t("Tin này chưa có hồ sơ ứng tuyển.")}</p> : <div className="mt-4 space-y-4">{visibleApplications.map((application, index) => <article key={application.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-900">#{index + 1}</span>
              <h2 className="font-bold text-slate-950">{application.candidateName}</h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                {typeof application.matchPercentage === 'number' ? `Tương đồng ${application.matchPercentage}%` : t("Chưa có điểm tương đồng")}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{application.candidateTitle || t("Ứng viên")} · {application.jobTitle}</p>
            <p className="mt-1 text-xs text-slate-500">{t("Nộp hồ sơ")}{' '}{dateFormat.format(new Date(application.appliedAt))}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/employer/dashboard/offers?applicationId=${application.id}`}
              className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container">{t('Đề nghị nhận việc')}</Link>
            <button type="button" onClick={() => setPreview({ locationKey, application })}
              className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container hover:text-on-primary-container">{t('Xem CV')}</button>
            <button type="button" onClick={() => downloadResume(application)} disabled={busyId !== null}
              className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-900 disabled:opacity-60">{busyId === application.id ? t("Đang tải…") : t("Tải CV đã nộp")}</button>
          </div>
        </div>
        <button type="button" disabled={!canSave} aria-pressed={watched.has(application.id)} onClick={() => toggleWatched(application.id)}
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50 aria-pressed:border-primary aria-pressed:bg-primary-fixed aria-pressed:text-on-primary-fixed">
          <span className="material-symbols-outlined text-lg" aria-hidden="true">{watched.has(application.id) ? 'bookmark' : 'bookmark_add'}</span>
          {watched.has(application.id) ? t("Đã đánh dấu xem lại") : t("Đánh dấu xem lại")}
        </button>
        {application.coverLetter && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">{application.coverLetter}</p>}
        <MatchExplanationPanel matchExplanation={application.matchExplanation} title={t("Đối chiếu hồ sơ hiện tại với tin tuyển dụng")} />
        <RecruitmentContact title={t("Liên hệ ứng viên")} email={application.candidateEmail} phone={application.candidatePhoneNumber} subject={`Trao đổi về hồ sơ ứng tuyển ${application.jobTitle}`} showZalo />
        <RecruitmentProgress key={`${application.id}:${refreshKey}`} application={application} employer
          onUpdated={next => setList(current => current.jobId !== jobId || current.refreshKey !== refreshKey ? current : {
            ...current, items: current.items.map(item => item.id === application.id
              ? { ...item, status: next.status, interviews: next.interviews, statusHistory: next.statusHistory } : item),
          })} />
        <ApplicationLabels id={application.id} labels={application.employerLabels ?? []}
          onSaved={employerLabels => setList(current => current.jobId !== jobId ? current : {
            ...current, items: current.items.map(item => item.id === application.id ? { ...item, employerLabels } : item),
          })} />
        <ApplicationReply applicationId={application.id} />
      </article>)}</div>}
      {preview?.locationKey === locationKey && <ApplicantResumePreview key={preview.application.id} application={preview.application} onClose={() => setPreview(null)} />}
    </div>
  </div>;
}
