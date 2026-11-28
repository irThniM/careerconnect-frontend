import React from 'react';
import { Link } from 'react-router-dom';
import { employmentTypeLabel, formatSalaryRange, workModeLabel, type JobDetails } from '../../../api/jobs';
import JobCompareButton from '../../../features/job-comparison/components/JobCompareButton';
import SaveJobButton from '../../../features/saved-jobs/SaveJobButton';
import { useLanguage } from '../../../i18n/language';
import { useJobExpiry } from '../../../hooks/useJobExpiry';


function InfoItem({ icon, label, value }: { icon: string; label: string; value: React.ReactNode }) {
  return <div className="flex items-start gap-3"><span aria-hidden="true" className="material-symbols-outlined shrink-0 text-primary">{icon}</span><div className="min-w-0"><p className="font-metadata-label text-metadata-label text-on-surface-variant">{label}</p><p className="mt-1 break-words font-body-compact text-body-compact font-semibold text-on-surface">{value}</p></div></div>;
}

const JobSummaryHeader: React.FC<{ job: JobDetails }> = ({ job }) => {
  const { t, locale } = useLanguage();
  const expired = useJobExpiry(job.applicationDeadline);
  return (
  <header className="border-t-2 border-primary bg-surface">
    <div className="p-space-lg sm:px-space-xl">
      <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface sm:text-headline-xl">{job.title}</h1>
      <p className="mt-2 font-body-regular text-body-regular font-semibold text-on-surface-variant">{job.company.name}</p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
        {job.categoryName && <li>{t(job.categoryName)}</li>}
        <li>{t(employmentTypeLabel(job.employmentType))}</li>
        <li>{t(workModeLabel(job.workMode))}</li>
      </ul>
      <div className="mt-space-md flex flex-wrap items-center justify-between gap-3">
        <span className="text-base font-semibold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</span>
        <div className="flex flex-wrap gap-2">
          {!expired && <Link to={`/jobs/${job.id}/analysis`}
            className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary hover:bg-primary/90">
            <span aria-hidden="true" className="material-symbols-outlined text-lg">fact_check</span>{t("Phân tích CV theo việc làm")}
          </Link>}
          <SaveJobButton job={{ id: job.id, title: job.title, companyName: job.company.name }} />
          <JobCompareButton job={{ id: job.id, title: job.title, companyName: job.company.name }} />
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 border-t border-outline-variant bg-surface-container-low p-space-lg sm:grid-cols-2 sm:px-space-xl">
      <InfoItem icon="work" label={t("Vị trí tuyển dụng")} value={job.position || t('Chưa cập nhật')} />
      <InfoItem icon="location_on" label={t("Địa điểm làm việc")} value={<>
        {job.location || t("Chưa cập nhật")}
        {job.company.address?.trim() && (
          <a href="#company-location" className="mt-1 block text-sm text-primary underline underline-offset-2">{t("Xem bản đồ công ty")}</a>
        )}
      </>} />
      <InfoItem icon="group" label={t("Số lượng cần tuyển")} value={`${job.quantity} người`} />
      <InfoItem icon="history" label={t("Kinh nghiệm")} value={job.experienceRequired || 'Không yêu cầu'} />
    </div>
  </header>
);
};

export default JobSummaryHeader;
