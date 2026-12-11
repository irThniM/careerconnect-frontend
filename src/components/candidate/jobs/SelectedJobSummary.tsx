import type { FC } from 'react';
import { useJobExpiry } from '../../../hooks/useJobExpiry';
import { useJobPanelHeight } from './useJobPanelHeight';
import { Link } from 'react-router-dom';
import { employmentTypeLabel, formatDate, formatSalaryRange, workModeLabel, type JobDetails, type JobListItem } from '../../../api/jobs';
import { useLanguage } from '../../../i18n/language';


function previewText(value: string | null | undefined, maxLength = 420): string {
  const text = value?.trim() ?? '';
  return text.length <= maxLength ? text : `${text.slice(0, maxLength).trimEnd()}…`;
}

type Props = {
  job: JobListItem | null;
  details: JobDetails | null;
  detailsLoading: boolean;
  detailsError: string;
  onRetry: () => void;
  returnSearch: string;
};

const SelectedJobSummary: FC<Props> = ({ job, details, detailsLoading, detailsError, onRetry, returnSearch }) => {
  const { t, locale } = useLanguage();
  const panelRef = useJobPanelHeight();
  const expired = useJobExpiry(job?.applicationDeadline ?? null);

  return <aside id="job-search-summary" ref={panelRef} aria-live="polite" className="hidden min-w-0 border-t border-outline-variant bg-surface lg:sticky lg:top-32 lg:flex lg:max-h-[var(--job-panel-available-height,calc(100dvh-11rem))] lg:flex-col xl:top-20">
    {job ? <>
      <div key={job.id} role="region" aria-label={t("Nội dung tóm tắt tin tuyển dụng")} tabIndex={0}
        className="min-w-0 break-words p-4 sm:p-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:[scrollbar-gutter:stable]">
        <h2 className="text-lg font-bold leading-snug text-on-surface">{job.title}</h2>
        <p className="mt-1 text-sm leading-snug text-on-surface-variant">{job.companyName}{job.industry ? ` · ${job.industry}` : ''}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-outline-variant py-3 text-sm leading-snug text-on-surface [&_dd]:mt-0.5 [&_dt]:text-xs [&_dt]:text-on-surface-variant">
          <div><dt>{t("Mức lương")}</dt><dd className="font-semibold">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</dd></div>
          <div><dt>{t("Địa điểm")}</dt><dd>{job.location || t("Chưa cập nhật")}</dd></div>
          <div><dt>{t("Hình thức")}</dt><dd>{t(employmentTypeLabel(job.employmentType))}</dd></div>
          <div><dt>{t("Chế độ")}</dt><dd>{t(workModeLabel(job.workMode))}</dd></div>
          <div><dt>{t("Kinh nghiệm")}</dt><dd>{job.experienceRequired || t("Chưa cập nhật")}</dd></div>
          <div><dt>{t("Hạn nộp")}</dt><dd>{formatDate(job.applicationDeadline, locale)}</dd></div>
        </dl>
        {detailsLoading ? <p className="mt-4 text-sm text-on-surface-variant">{t("Đang tải phần tóm tắt…")}</p> : detailsError ? <div role="alert" className="mt-4 text-sm">
          <p className="text-error">{t(detailsError)}</p>
          <button type="button" className="mt-2 font-semibold text-primary underline" onClick={onRetry}>{t("Thử lại")}</button>
        </div> : details ? <div className="mt-4 flex flex-col gap-3 text-sm">
          <section><h3 className="font-semibold text-on-surface">{t("Mô tả công việc")}</h3><p className="mt-1 whitespace-pre-line font-body-regular text-on-surface-variant">{previewText(details.jobDescription) || 'Nhà tuyển dụng chưa cập nhật.'}</p></section>
          <section><h3 className="font-semibold text-on-surface">{t("Yêu cầu công việc")}</h3><p className="mt-1 whitespace-pre-line font-body-regular text-on-surface-variant">{previewText(details.jobRequirements) || 'Nhà tuyển dụng chưa cập nhật.'}</p></section>
          {details.requiredSkills.length > 0 && <section><h3 className="font-semibold text-on-surface">{t("Kỹ năng")}</h3><div className="mt-2 flex flex-wrap gap-2">{details.requiredSkills.map((skill) => <span key={skill} className="rounded-md bg-surface-container-low px-2.5 py-1 font-tag-chip text-on-surface-variant">{skill}</span>)}</div></section>}
          {details.jobBenefits && <section><h3 className="font-semibold text-on-surface">{t("Quyền lợi")}</h3><p className="mt-1 whitespace-pre-line font-body-regular text-on-surface-variant">{previewText(details.jobBenefits, 260)}</p></section>}
        </div> : null}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 border-t border-outline-variant/60 p-3 sm:px-5">
        <Link to={`/jobs/${job.id}`} state={{ returnSearch }} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-sm bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:bg-primary/90">{t("Xem chi tiết")}<span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span></Link>
        {!expired && <Link to={`/jobs/${job.id}/analysis`} aria-label={t("Phân tích CV theo việc làm")}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-sm border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container">
          <span aria-hidden="true" className="material-symbols-outlined text-lg">fact_check</span>{t("Phân tích CV")}
        </Link>}
      </div>
    </> : <p className="p-space-lg font-body-regular text-on-surface-variant">{t("Chọn một việc làm để xem tóm tắt.")}</p>}
  </aside>;
};

export default SelectedJobSummary;
