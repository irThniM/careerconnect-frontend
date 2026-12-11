import React from 'react';
import { Link } from 'react-router-dom';
import { employmentTypeLabel, formatDate, formatSalaryRange, workModeLabel, type JobListItem } from '../../../api/jobs';
import { useJobExpiry } from '../../../hooks/useJobExpiry';
import JobCompareButton from '../../../features/job-comparison/components/JobCompareButton';
import SaveJobButton from '../../../features/saved-jobs/SaveJobButton';
import { useLanguage } from '../../../i18n/language';
import { getInitials } from '../home/homeTypes';

const JobCard: React.FC<{ job: JobListItem; selected: boolean; onSelect: (id: number) => void; returnSearch: string }> = ({ job, selected, onSelect, returnSearch }) => {
  const { t, locale } = useLanguage();
  const expired = useJobExpiry(job.applicationDeadline);
  return (
    <article className={`relative border-b border-l-[3px] border-b-outline-variant bg-surface px-space-md pt-space-md transition-colors hover:bg-surface-container-low ${selected ? 'border-l-transparent lg:border-l-primary lg:bg-surface-container-low' : 'border-l-transparent'}`}>
      <div className="flex items-start gap-space-sm">
        <span className="grid size-10 shrink-0 place-items-center rounded-sm bg-primary-fixed text-sm font-bold text-on-primary-fixed" aria-hidden="true">
          {getInitials(job.companyName.replace(/^\[demo\]\s*/i, ''))}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-job-title-card font-bold text-on-surface">
            <Link to={`/jobs/${job.id}`} state={{ returnSearch }} className="text-primary underline-offset-4 hover:underline focus-visible:underline lg:hidden">{job.title}</Link>
            <button type="button" aria-pressed={selected} aria-controls="job-search-summary"
              onClick={() => onSelect(job.id)} className="hidden text-left underline-offset-4 after:absolute after:inset-0 hover:text-primary hover:underline focus-visible:text-primary focus-visible:underline lg:inline">
              {job.title}
            </button>
          </h3>
          <p className="mt-1 break-words font-body-regular text-on-surface-variant">{job.companyName}</p>
        </div>
      </div>
      <div className="mt-space-sm flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-on-surface-variant">
        <strong className="font-semibold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</strong>
        <span>{t(employmentTypeLabel(job.employmentType))}</span><span>{t(workModeLabel(job.workMode))}</span>
      </div>
      <div className="mt-space-sm flex flex-wrap gap-x-3 gap-y-1 font-body-compact text-on-surface-variant">
        <span>{job.location || t("Chưa cập nhật địa điểm")}</span>
        {job.applicationDeadline && <span className={expired ? 'font-semibold text-error' : undefined}>
          {t(expired ? "Đã hết hạn:" : "Hạn nộp:")}{' '}<time dateTime={job.applicationDeadline}>{formatDate(job.applicationDeadline, locale)}</time>
        </span>}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2 pb-3">
        {!expired && <Link to={`/jobs/${job.id}/analysis`} className="mr-auto inline-flex min-h-10 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline lg:hidden">{t("Phân tích CV")}</Link>}
        <div className="relative flex flex-wrap gap-2"><SaveJobButton job={job} /><JobCompareButton job={job} /></div>
      </div>
    </article>
  );
};

export default JobCard;
