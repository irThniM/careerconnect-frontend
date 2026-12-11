import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { closeEmployerJob, type EmployerDashboard } from '../../../api/employer';
import { formatPublicationDate, getJobPublicationStatus, isArchivedJob, isJobClosingSoon, isJobExpired, jobPublicationDisplay } from '../../../utils/jobPublication';
import { downloadCsv } from '../../../utils/downloadCsv';
import { usePortalPreferences } from '../../../features/settings/usePortalSettings';
import { useLanguage } from '../../../i18n/language';


interface Props {
  dashboard: EmployerDashboard | null;
  isVerified: boolean;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}

type JobTab = 'open' | 'closing' | 'noApplicants' | 'archived' | 'all';

const DashboardMainContent: React.FC<Props> = ({ dashboard, isVerified, isLoading, error, onRetry }) => {
  const { t, locale } = useLanguage();
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' });
  const isOwner = dashboard?.memberRole === 'OWNER';
  const { preferences } = usePortalPreferences('Employer');
  const canPost = isVerified && (dashboard?.hasUnlimitedJobPosts === true || (dashboard?.jobPostCreditsRemaining ?? 0) > 0);
  const [tabOverride, setTab] = useState<JobTab | null>(null);
  const tab = tabOverride ?? preferences.employerJobTab;
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [closeTargetId, setCloseTargetId] = useState<number | null>(null);
  const [closeBusy, setCloseBusy] = useState(false);
  const [closeError, setCloseError] = useState('');
  const closePending = useRef(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const jobs = (dashboard?.recentJobs ?? []).map(job =>
    getJobPublicationStatus(job) === 'OPEN' && isJobExpired(job.applicationDeadline, now)
      ? { ...job, publicationStatus: 'EXPIRED' } : job);
  const openJobs = jobs.filter(job => getJobPublicationStatus(job) === 'OPEN');
  const archivedJobs = jobs.filter(isArchivedJob);
  const jobsByTab = {
    open: openJobs,
    closing: openJobs.filter(job => isJobClosingSoon(job, now)),
    noApplicants: openJobs.filter(job => job.applicationCount === 0),
    archived: archivedJobs,
    all: jobs,
  };
  const selectedJobs = jobsByTab[tab];
  const query = search.trim().toLocaleLowerCase('vi');
  const visibleJobs = selectedJobs.filter(job => `${job.title} ${job.position}`.toLocaleLowerCase('vi').includes(query))
    .sort((a, b) => sort === 'applications' ? b.applicationCount - a.applicationCount : Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const exportJobs = () => downloadCsv('careerconnect-tin-tuyen-dung', [
    ['Mã tin', 'Tiêu đề', 'Vị trí', 'Trạng thái', 'Ngày đăng', 'Hạn nhận hồ sơ', 'Số hồ sơ đã nhận'],
    ...visibleJobs.map(job => [job.id, job.title, job.position, jobPublicationDisplay(job).label,
      formatPublicationDate(job.createdAt), formatPublicationDate(job.applicationDeadline), job.applicationCount]),
  ]);
  const tabs: { id: JobTab; label: string; count: number }[] = [
    { id: 'open', label: 'Đang tuyển', count: openJobs.length },
    { id: 'closing', label: 'Hết hạn trong 7 ngày', count: jobsByTab.closing.length },
    { id: 'noApplicants', label: 'Chưa có hồ sơ', count: jobsByTab.noApplicants.length },
    { id: 'archived', label: 'Lưu trữ', count: archivedJobs.length },
    { id: 'all', label: 'Tất cả', count: jobs.length },
  ];

  const stopReceivingApplications = async (jobId: number) => {
    if (closePending.current) return;
    closePending.current = true;
    setCloseBusy(true);
    setCloseError('');
    try {
      await closeEmployerJob(jobId);
      setCloseTargetId(null);
      onRetry();
    } catch (reason) {
      setCloseError(reason instanceof Error ? reason.message : 'Chưa ngừng nhận hồ sơ được. Vui lòng thử lại.');
    } finally {
      closePending.current = false;
      setCloseBusy(false);
    }
  };

  return (
    <>
      <header className="cc-workspace-page-heading">
        <h1>{t('Tin tuyển dụng của bạn')}</h1>
        <Link to="/employer/profile" className="text-sm font-semibold text-primary hover:underline">{t('Xem hồ sơ doanh nghiệp')}</Link>
      </header>
      {error && <div role="alert" className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"><span>{error}</span><button type="button" onClick={onRetry} className="shrink-0 font-bold underline">{t("Tải lại")}</button></div>}
      {!error && !isLoading && isVerified && !canPost && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">{t("Đã hết lượt đăng tin. Cần 1 lượt để đăng tin hoặc đăng lại trong 30 ngày.")}{' '}<Link to={isOwner ? '/employer/dashboard/billing' : '/employer/dashboard/billing?view=active'} className="font-semibold underline">{t(isOwner ? 'Xem gói dịch vụ' : 'Dịch vụ đang dùng')}</Link></p>}

      <section className="cc-workspace-panel p-4 sm:px-5">
          <div className="mb-4 flex flex-wrap items-end gap-2">
            <label className="min-w-36 flex-1 text-sm font-semibold">{t("Tìm tin")}
              <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Tiêu đề hoặc vị trí")}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-sm font-semibold">{t("Sắp xếp")}
              <select value={sort} onChange={event => setSort(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal">
                <option value="recent">{t("Mới nhất")}</option><option value="applications">{t("Nhiều hồ sơ nhất")}</option>
              </select>
            </label>
            <button type="button" onClick={exportJobs} disabled={isLoading || !!error || !visibleJobs.length}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">{t("Xuất CSV")}</button>
          </div>

          <div className="flex flex-wrap gap-x-4 border-b border-outline-variant" role="group" aria-label={t("Lọc trạng thái tin tuyển dụng")}>
            {tabs.map((item) => <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => { if (!closeBusy) { setTab(item.id); setCloseTargetId(null); setCloseError(''); } }} disabled={closeBusy} className={`border-b-2 py-3 text-sm font-semibold disabled:opacity-60 ${tab === item.id ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-primary'}`}>{t(item.label)} <span className="ml-1 tabular-nums">({isLoading ? '…' : error ? '—' : item.count})</span></button>)}
          </div>

          {isLoading ? <p role="status" className="py-5 text-sm text-on-surface-variant">{t('Đang tải tin tuyển dụng')}</p> : error ? null : !visibleJobs.length && query ? <p role="status" className="py-5 text-sm text-on-surface-variant">{t('Không có tin phù hợp với từ khóa.')} <button type="button" onClick={() => setSearch('')} className="ml-1 font-semibold text-primary hover:underline">{t('Xóa tìm kiếm')}</button></p> : visibleJobs.length ? <div className="divide-y divide-slate-100">{visibleJobs.map((job) => {
            const status = jobPublicationDisplay(job);
            const isOpen = getJobPublicationStatus(job) === 'OPEN';
            const isArchived = isArchivedJob(job);
            return (
              <article key={job.id} className="py-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="break-words text-sm font-bold text-slate-900">{job.title}</h3><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.classes}`}>{t(status.label)}</span></div>
                    {job.position && job.title !== job.position && <p className="mt-1 text-sm text-on-surface-variant">{job.position}</p>}
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-on-surface-variant">
                      <span>{t('Ngày đăng')}{' '}<time dateTime={job.createdAt} title={formatPublicationDate(job.createdAt)}>{t(formatPublicationDate(job.createdAt, day))}</time></span>
                      <span>{t('Hạn nhận hồ sơ:')}{' '}<time dateTime={job.applicationDeadline || undefined} title={formatPublicationDate(job.applicationDeadline)}>{t(formatPublicationDate(job.applicationDeadline, day))}</time></span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Link to={`/employer/dashboard/applications?jobId=${job.id}`} className="cc-workspace-action"><span className="material-symbols-outlined text-base" aria-hidden="true">group</span>{job.applicationCount} {t('hồ sơ đã nhận')}</Link>
                      <Link to={`/employer/jobs/${job.id}/edit`} className="text-sm font-medium text-primary hover:underline">{t('Sửa tin')}</Link>
                      {isArchived && <Link to={`/employer/jobs/${job.id}/repost`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"><span className="material-symbols-outlined text-base">restart_alt</span>{t("Đăng lại")}</Link>}
                      {(isOpen || isArchived) && <Link to={`/employer/dashboard/jobs/${job.id}/candidates`} className="text-sm font-medium text-primary hover:underline">{isOpen ? t("Ứng viên phù hợp") : t("Lời mời đã gửi")}</Link>}
                      {isOpen && <>
                        <Link to={`/jobs/${job.id}`} className="text-sm font-medium text-primary hover:underline">{t("Xem tin")}</Link>
                        <button type="button" disabled={closeBusy} onClick={() => { setCloseTargetId(job.id); setCloseError(''); }} className="text-sm text-on-surface-variant hover:underline disabled:opacity-60">{t("Ngừng nhận hồ sơ")}</button>
                      </>}
                    </div>
                    {closeTargetId === job.id && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="group" aria-label={`Xác nhận ngừng nhận hồ sơ: ${job.title}`}>
                      <p className="font-bold">{t("Ngừng nhận hồ sơ cho “")}{job.title}”?</p>
                      <p className="mt-1">{t("Tin sẽ chuyển vào Lưu trữ. Hồ sơ đã nhận được giữ nguyên. Mở lại tin sẽ dùng 1 lượt đăng.")}</p>
                      {closeError && <p role="alert" className="mt-2 text-red-800">{closeError}</p>}
                      <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={closeBusy} onClick={() => { setCloseTargetId(null); setCloseError(''); }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold disabled:opacity-60">{t("Tiếp tục nhận hồ sơ")}</button><button type="button" disabled={closeBusy} onClick={() => void stopReceivingApplications(job.id)} className="rounded-lg bg-amber-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-60">{closeBusy ? t("Đang lưu…") : t("Xác nhận ngừng nhận")}</button></div>
                    </div>}
                  </div>
                </div>
              </article>
            );
          })}</div> : !error && (tab === 'closing' || tab === 'noApplicants') ? (
            <p role="status" className="rounded-lg bg-surface-container-low p-4 text-sm text-on-surface-variant">
              {tab === 'closing' ? t("Không có tin đang tuyển hết hạn trong 7 ngày tới.") : t("Không có tin đang tuyển nào chưa nhận hồ sơ.")}
            </p>
          ) : !error && <div className="py-7 text-sm"><p className="mt-3 font-semibold text-slate-800">{tab === 'open' ? t("Chưa có tin đang nhận hồ sơ") : tab === 'archived' ? t("Chưa có tin lưu trữ") : t("Doanh nghiệp chưa có tin tuyển dụng")}</p><p className="mt-1 text-sm text-slate-500">{tab === 'open' && archivedJobs.length ? t("Mở Lưu trữ để xem tin cũ và đăng lại khi cần.") : tab === 'archived' ? t("Tin hết hạn hoặc đã ngừng nhận hồ sơ sẽ xuất hiện tại đây.") : t("Tin đã tạo sẽ xuất hiện tại đây cùng trạng thái hiện tại.")}</p>{canPost && tab !== 'archived' && <Link to="/employer/jobs/create" className="mt-4 inline-block rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-900">{t("Tạo tin tuyển dụng")}</Link>}</div>}
      </section>
    </>
  );
};

export default DashboardMainContent;
