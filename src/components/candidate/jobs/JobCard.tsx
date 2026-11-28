import React from 'react';
import { Link } from 'react-router-dom';
import { employmentTypeLabel, formatDate, formatSalaryRange, workModeLabel, type JobListItem } from '../../../api/jobs';
import { useJobExpiry } from '../../../hooks/useJobExpiry';
import JobCompareButton from '../../../features/job-comparison/components/JobCompareButton';
import SaveJobButton from '../../../features/saved-jobs/SaveJobButton';
import { useLanguage } from '../../../i18n/language';


function companyInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

const JobCard: React.FC<{ job: JobListItem; selected: boolean; onSelect: (id: number) => void }> = ({ job, selected, onSelect }) => {
  const { t, locale } = useLanguage();
  const expired = useJobExpiry(job.applicationDeadline);
  return (
  <article className={`w-full border-b border-l-[3px] border-b-outline-variant bg-surface text-left transition-colors ${selected ? 'border-l-primary bg-surface-container-low' : 'border-l-transparent hover:bg-surface-container-low'}`}>
  <button type="button" aria-pressed={selected} aria-label={t('Xem tóm tắt {job} tại {company}', { job: job.title, company: job.companyName })} onClick={() => onSelect(job.id)} className="w-full p-space-md text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
    <div className="flex items-start gap-space-sm"><div className="grid size-10 shrink-0 place-items-center bg-primary-fixed text-sm font-bold text-on-primary-fixed" aria-hidden="true">{companyInitials(job.companyName.replace(/^\[demo\]\s*/i, '')) || 'CC'}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-job-title-card font-bold text-on-surface">{job.title}</h3>{expired && <span className="text-xs font-semibold text-error">{t("Đã hết hạn")}</span>}</div><p className="mt-1 truncate font-body-regular text-on-surface-variant">{job.companyName}{job.industry ? ` · ${job.industry}` : ''}</p></div><span aria-hidden="true" className="material-symbols-outlined text-primary">chevron_right</span></div>
    <div className="mt-space-sm flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-on-surface-variant"><strong className="font-semibold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</strong><span>{t(employmentTypeLabel(job.employmentType))}</span><span>{t(workModeLabel(job.workMode))}</span></div>
    <div className="mt-space-sm flex flex-col gap-1 font-body-compact text-on-surface-variant sm:flex-row sm:justify-between"><span className="truncate"><span className="material-symbols-outlined mr-1 align-middle text-[18px] text-primary">location_on</span>{job.location || t("Chưa cập nhật địa điểm")}</span><span className="shrink-0">{expired ? t("Đã hết hạn:") : t("Hạn nộp:")} {formatDate(job.applicationDeadline, locale)}</span></div>
  </button>
  <div className="flex flex-wrap items-center justify-end gap-2 px-space-md pb-3">
    {selected && !expired && <Link to={`/jobs/${job.id}/analysis`} className="mr-auto inline-flex items-center gap-1.5 rounded-sm bg-primary-fixed px-3 py-2 text-sm font-semibold text-on-primary-fixed lg:hidden">
      <span aria-hidden="true" className="material-symbols-outlined text-lg">fact_check</span>{t("Phân tích CV")}
    </Link>}
    <SaveJobButton job={job} /><JobCompareButton job={job} />
  </div>
  </article>
  );
};

export default JobCard;
