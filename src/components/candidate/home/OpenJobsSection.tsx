import { Link } from 'react-router-dom';
import { formatDate, formatSalaryRange, workModeLabel } from '../../../api/jobs';
import { getInitials, type HomeJob } from './homeTypes';
import HomeIcon from './HomeIcon';
import { useLanguage } from '../../../i18n/language';
import SaveJobButton from '../../../features/saved-jobs/SaveJobButton';


// Adapted from Bordful's JobCardRow under the MIT license (THIRD_PARTY_NOTICES.md).
function JobRow({ job }: { job: HomeJob }) {
  const { t, locale } = useLanguage();
  const meta = [job.companyName, job.location].filter(part => part && part.length > 0);
  return <li className="min-w-0 border-t border-outline-variant">
    <article className="relative flex h-full min-w-0 items-start gap-3 px-2 py-4 transition-colors hover:bg-surface-container-low has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-[-2px] has-[a:focus-visible]:outline-primary sm:px-3">
      <span className="grid size-10 shrink-0 place-items-center bg-primary-fixed text-xs font-bold text-on-primary-fixed" aria-hidden="true">{getInitials(job.companyName.replace(/^\[demo\]\s*/i, ''))}</span>
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-on-surface">
          <Link to={`/jobs/${job.id}`} className="underline-offset-4 outline-none after:absolute after:inset-0 hover:underline focus-visible:text-primary">{job.title}</Link>
        </h3>
        <p className="mt-1 truncate text-xs text-on-surface-variant" title={meta.join(' · ')}>{meta.join(' · ')}</p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-on-surface-variant">
          <strong className="font-semibold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</strong>
          <span>{t(workModeLabel(job.workMode))}</span>
        </p>
        {job.applicationDeadline && <p className="mt-1 text-xs text-on-surface-variant">{t("Hạn nộp")}{' '}<time dateTime={job.applicationDeadline}>{formatDate(job.applicationDeadline, locale)}</time></p>}
      </div>
      <div className="relative z-10 shrink-0">
        <SaveJobButton job={job} compact />
      </div>
    </article>
  </li>;
}

type Props = {
  jobs: HomeJob[];
  ready: boolean;
  error: boolean;
  onRetry: () => void;
  personalized: boolean;
};

export default function OpenJobsSection({ jobs, ready, error, personalized, onRetry }: Props) {
  const { t } = useLanguage();
  const hasRecommendations = personalized && !error && jobs.length > 0;
  return <section aria-labelledby="home-open-jobs-heading" className="bg-surface py-8 sm:py-10">
    <div className="cc-site-width">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="home-open-jobs-heading" className="cc-section-heading">{t(personalized ? "Việc làm mới phù hợp với hồ sơ" : "Việc làm mới nhất")}</h2>
        <Link to={hasRecommendations ? '/jobs/recommended' : '/jobs?view=all'} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {t(hasRecommendations ? "Xem tất cả gợi ý" : "Xem tất cả việc làm")}{' '}<span aria-hidden="true">→</span>
        </Link>
      </header>
      {!ready ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label={t("Đang tải việc làm")}>
        {[0, 1, 2, 3, 4, 5].map(item => <div key={item} className="h-24 motion-safe:animate-pulse bg-surface-container" />)}
      </div> : error ? <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-outline-variant py-4 text-sm">
        <p>{t("Không thể tải danh sách việc làm.")}</p>
        <button type="button" onClick={onRetry} className="font-semibold text-primary underline">{t("Thử lại")}</button>
      </div>
        : jobs.length ? <ul className="grid gap-x-5 border-b border-outline-variant sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map(job => <JobRow key={job.id} job={job} />)}
        </ul> : <div className="border-y border-outline-variant py-8 text-center">
          <HomeIcon name="work_off" className="h-9 w-9 text-3xl text-outline" />
          <p className="mt-2 text-sm text-on-surface-variant">{t(personalized ? "Chưa có tin đủ phù hợp" : "Chưa có tin tuyển dụng công khai.")}</p>
        </div>}
    </div>
  </section>;
}
