import { Link } from 'react-router-dom';
import { clearComparisonJobs, MAX_COMPARISON_JOBS, removeComparisonJob } from '../jobComparisonStore';
import { useJobComparison } from '../useJobComparison';
import { useLanguage } from '../../../i18n/language';


export default function JobComparisonTray() {
  const { t } = useLanguage();
  const jobs = useJobComparison();
  if (!jobs.length) return null;

  return <aside id="job-comparison-tray" aria-label="Việc làm đã chọn để so sánh" className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/60 bg-surface-container-lowest/95 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_-15px_rgba(15,23,42,0.4)] backdrop-blur sm:px-6">
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm font-bold text-on-surface">{t("So sánh việc làm")}{' '}<span className="ml-1 rounded-full bg-primary-fixed px-2 py-0.5 text-primary">{jobs.length}/{MAX_COMPARISON_JOBS}</span></p>
        <button type="button" onClick={clearComparisonJobs} className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-on-surface-variant hover:bg-error-container hover:text-on-error-container focus-visible:outline-2 focus-visible:outline-primary">{t("Bỏ chọn tất cả")}</button>
      </div>
      <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Danh sách tin đã chọn">
        {jobs.map((job) => <div key={job.id} className="flex w-52 shrink-0 items-center gap-2 rounded-lg border border-primary/15 bg-primary/5 pl-3 pr-1 py-1.5 sm:w-60">
          <Link to={`/jobs/${job.id}`} className="min-w-0 flex-1 rounded text-xs focus-visible:outline-2 focus-visible:outline-primary" title={`${job.title} · ${job.companyName}`}>
            <span className="block truncate font-semibold text-on-surface">{job.title}</span>
            <span className="mt-0.5 block truncate text-on-surface-variant">{job.companyName}</span>
          </Link>
          <button type="button" onClick={() => removeComparisonJob(job.id)} aria-label={`Bỏ so sánh ${job.title} tại ${job.companyName}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container focus-visible:outline-2 focus-visible:outline-primary"><span className="material-symbols-outlined text-xl" aria-hidden="true">close</span></button>
        </div>)}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs leading-4 text-on-surface-variant">{jobs.length < 2 ? 'Chọn thêm 1 việc làm để so sánh.' : t("Xem các tiêu chí cạnh nhau để dễ lựa chọn.")}</p>
        {jobs.length >= 2 ? <Link to="/jobs/compare" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><span className="material-symbols-outlined text-lg" aria-hidden="true">compare_arrows</span>{t("So sánh ngay")}</Link>
          : <button type="button" disabled className="min-h-10 shrink-0 cursor-not-allowed rounded-lg bg-surface-container-high px-4 py-2 text-sm font-semibold text-on-surface-variant opacity-60">{t("So sánh ngay")}</button>}
      </div>
    </div>
  </aside>;
}
