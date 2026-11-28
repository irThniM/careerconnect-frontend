import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { closeEmployerJob, type EmployerDashboard } from '../../../api/employer';
import { formatPublicationDate, getJobPublicationStatus, isArchivedJob, isJobClosingSoon, jobPublicationDisplay } from '../../../utils/jobPublication';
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
  const { t } = useLanguage();
  const navigate = useNavigate();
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
  const jobs = dashboard?.recentJobs ?? [];
  const openJobs = jobs.filter((job) => getJobPublicationStatus(job) === 'OPEN');
  const archivedJobs = jobs.filter(isArchivedJob);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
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
      {!isVerified && !isLoading && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined rounded-full bg-white p-2 text-amber-700">policy</span>
            <div><h2 className="font-bold text-amber-950">{t("Hoàn tất xác minh doanh nghiệp")}</h2><p className="mt-1 max-w-3xl text-sm leading-5 text-amber-900/80">{t("Tải giấy phép kinh doanh tại hồ sơ công ty để kích hoạt quyền đăng tin tuyển dụng.")}</p></div>
          </div>
          <button type="button" onClick={() => navigate('/employer/profile')} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-amber-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-900">{t("Mở hồ sơ công ty")}<span className="material-symbols-outlined text-lg">arrow_forward</span></button>
        </section>
      )}

      {error && <div role="alert" className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"><span>{error}</span><button type="button" onClick={onRetry} className="shrink-0 font-bold underline">{t("Tải lại")}</button></div>}
      {!isLoading && isVerified && !canPost && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">{t("Đã hết lượt đăng tin. Cần 1 lượt để đăng tin hoặc đăng lại trong 30 ngày.")}{' '}<Link to="/employer/dashboard/billing" className="font-bold underline">{t("Xem gói dịch vụ")}</Link></p>}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]">
        <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2"><span className="h-5 w-1.5 rounded-full bg-emerald-600"/><h2 className="text-lg font-bold text-slate-900">{t("Tin tuyển dụng của bạn")}</h2></div>
              <p className="mt-1 text-sm text-slate-500">{t("Tin nhận hồ sơ trong 30 ngày, sau đó tự chuyển vào Lưu trữ. Hồ sơ đã nhận được giữ nguyên.")}</p>
            </div>
            <button type="button" onClick={() => navigate(isVerified ? '/employer/jobs/create' : '/employer/profile')} disabled={isLoading || (isVerified && !canPost)} className="inline-flex items-center gap-2 rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:bg-slate-300"><span className="material-symbols-outlined text-lg">{isVerified ? 'add' : 'verified_user'}</span>{!isVerified ? t("Xác minh để đăng tin") : canPost ? t("Đăng tin mới") : t("Đã hết lượt đăng")}</button>
          </div>

          <div className="mb-4 flex flex-wrap items-end gap-2">
            <label className="min-w-36 flex-1 text-sm font-semibold">{t("Tìm tin")}
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Tiêu đề hoặc vị trí")}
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

          <div className="mb-3 flex flex-wrap gap-2 border-b border-slate-100 pb-3" role="group" aria-label={t("Lọc trạng thái tin tuyển dụng")}>
            {tabs.map((item) => <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => { if (!closeBusy) { setTab(item.id); setCloseTargetId(null); setCloseError(''); } }} disabled={closeBusy} className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60 ${tab === item.id ? 'bg-blue-950 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>{t(item.label)} <span className="ml-1 tabular-nums">({isLoading ? '…' : item.count})</span></button>)}
          </div>

          {isLoading ? <div className="space-y-3" aria-label={t("Đang tải tin tuyển dụng")}>{[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div> : !visibleJobs.length && query ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{t("Không có tin phù hợp với từ khóa.")}</p> : visibleJobs.length ? <div className="divide-y divide-slate-100">{visibleJobs.map((job) => {
            const status = jobPublicationDisplay(job);
            const isOpen = getJobPublicationStatus(job) === 'OPEN';
            const isArchived = isArchivedJob(job);
            return (
              <article key={job.id} className="rounded-lg px-2 py-5 transition-colors hover:bg-surface-container-low focus-within:bg-surface-container-low">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined mt-0.5 rounded-lg bg-indigo-50 p-2 text-blue-900">work_outline</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="break-words text-sm font-bold text-slate-900">{job.title}</h3><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.classes}`}>{t(status.label)}</span></div>
                    <p className="mt-1 text-xs text-slate-500">{job.position}</p>
                    <p className="mt-2 text-xs text-slate-500">{t("Đăng lúc")}{' '}<time dateTime={job.createdAt}>{formatPublicationDate(job.createdAt)}</time></p>
                    <p className="mt-1 text-xs text-slate-500">{t("Hạn nhận hồ sơ:")}{' '}<time dateTime={job.applicationDeadline || undefined}>{formatPublicationDate(job.applicationDeadline)}</time></p>
                    <p className="mt-1 text-xs font-semibold text-slate-700">{job.applicationCount}{' '}{t("hồ sơ đã nhận")}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link to={`/employer/dashboard/applications?jobId=${job.id}`} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-primary"><span className="material-symbols-outlined text-base">groups</span>{t("Xem hồ sơ")}</Link>
                      <Link to={`/employer/jobs/${job.id}/edit`} className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-2 text-xs font-semibold text-on-surface-variant transition-colors hover:border-primary hover:bg-surface-container-high hover:text-primary focus-visible:outline-primary"><span className="material-symbols-outlined text-base">edit</span>{t("Sửa tin")}</Link>
                      {isArchived && <Link to={`/employer/jobs/${job.id}/repost`} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-900 hover:bg-blue-100"><span className="material-symbols-outlined text-base">restart_alt</span>{t("Đăng lại")}</Link>}
                      {(isOpen || isArchived) && <Link to={`/employer/dashboard/jobs/${job.id}/candidates`} className="rounded-lg border border-outline-variant px-3 py-2 text-xs font-semibold text-primary hover:bg-surface-container hover:underline">{isOpen ? t("Ứng viên phù hợp") : t("Lời mời đã gửi")}</Link>}
                      {isOpen && <>
                        <Link to={`/jobs/${job.id}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-indigo-50">{t("Xem tin")}<span className="material-symbols-outlined text-base">open_in_new</span></Link>
                        <button type="button" disabled={closeBusy} onClick={() => { setCloseTargetId(job.id); setCloseError(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{t("Ngừng nhận hồ sơ")}</button>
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
          ) : !error && <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center"><span className="material-symbols-outlined text-4xl text-slate-400">{tab === 'archived' ? 'inventory_2' : 'post_add'}</span><p className="mt-3 font-semibold text-slate-800">{tab === 'open' ? t("Chưa có tin đang nhận hồ sơ") : tab === 'archived' ? t("Chưa có tin lưu trữ") : t("Doanh nghiệp chưa có tin tuyển dụng")}</p><p className="mt-1 text-sm text-slate-500">{tab === 'open' && archivedJobs.length ? t("Mở Lưu trữ để xem tin cũ và đăng lại khi cần.") : tab === 'archived' ? t("Tin hết hạn hoặc đã ngừng nhận hồ sơ sẽ xuất hiện tại đây.") : t("Tin đã tạo sẽ xuất hiện tại đây cùng trạng thái hiện tại.")}</p>{canPost && tab !== 'archived' && <Link to="/employer/jobs/create" className="mt-4 inline-block rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-900">{t("Tạo tin tuyển dụng")}</Link>}</div>}
        </section>

        <aside className="space-y-5">
          <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-blue-900"><span className="material-symbols-outlined text-2xl">domain</span></span><div className="min-w-0"><h2 className="truncate font-bold text-slate-900">{dashboard?.companyName || t("Doanh nghiệp của bạn")}</h2><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${isVerified ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{isVerified ? t("Đã xác minh") : t("Chưa xác minh")}</span></div></div>
            <p className="border-t border-slate-100 pt-4 text-sm leading-5 text-slate-600">{isVerified ? t("Quản lý tin và hồ sơ đã nhận tại cùng một nơi. Nhà tuyển dụng liên hệ trực tiếp với ứng viên để trao đổi.") : t("Cập nhật và xác minh giấy phép doanh nghiệp để mở quyền đăng tin.")}</p>
            <button type="button" onClick={() => navigate('/employer/profile')} className="mt-4 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">{t("Xem hồ sơ doanh nghiệp")}</button>
          </section>
          <section className="rounded-xl border border-blue-100 bg-blue-950 p-5 text-white shadow-sm"><span className="material-symbols-outlined text-2xl text-indigo-200">tips_and_updates</span><h2 className="mt-2 font-bold">{t("Đăng lại khi cần tuyển tiếp")}</h2><p className="mt-2 text-sm leading-5 text-indigo-100">{t("Mở tin trong Lưu trữ, chỉnh sửa nội dung rồi đăng lại trong 30 ngày với 1 lượt đăng. Hồ sơ cũ vẫn được giữ nguyên.")}</p><button type="button" onClick={() => setTab('archived')} className="mt-4 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-blue-950 hover:bg-indigo-50">{t("Xem tin lưu trữ")}</button></section>
        </aside>
      </div>
    </>
  );
};

export default DashboardMainContent;
