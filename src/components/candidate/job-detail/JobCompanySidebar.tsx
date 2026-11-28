import React from 'react';
import { employmentTypeLabel, formatDate, formatSalaryRange, workModeLabel, type JobDetails } from '../../../api/jobs';
import CandidateApplyCard from './CandidateApplyCard';
import CompanyLocationCard from './CompanyLocationCard';
import ShareJobCard from './ShareJobCard';
import { useLanguage } from '../../../i18n/language';


function externalUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function companyInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'CC';
}

const JobCompanySidebar: React.FC<{ job: JobDetails }> = ({ job }) => {
  const { t, locale } = useLanguage();
  const company = job.company;
  const website = company.website?.trim();

  return (
    <aside className="min-w-0 space-y-space-md lg:col-span-4">
      <CandidateApplyCard jobId={job.id} applicationDeadline={job.applicationDeadline}/>
      <section className="border-t border-outline-variant bg-surface p-space-lg">
        <div className="flex items-center gap-space-sm">{company.logoUrl?.startsWith('https://res.cloudinary.com/')
          ? <img src={company.logoUrl} alt={`Logo ${company.name}`} className="size-14 shrink-0 bg-white object-contain p-1" />
          : <div className="grid size-14 shrink-0 place-items-center bg-primary-fixed font-bold text-on-primary-fixed">{companyInitials(company.name)}</div>}
          <div className="min-w-0"><h2 className="font-job-title-card text-job-title-card font-bold text-on-surface">{company.name}</h2><p className="mt-1 font-body-compact text-body-compact text-on-surface-variant">{company.industry || 'Chưa cập nhật ngành nghề'}</p></div></div>
        {company.description && <div className="mt-space-md border-t border-outline-variant/40 pt-space-md"><h3 className="font-body-compact text-body-compact font-semibold text-on-surface">{t("Giới thiệu công ty")}</h3><p className="mt-2 whitespace-pre-line font-body-compact text-body-compact leading-6 text-on-surface-variant">{company.description}</p></div>}
        <dl className="mt-space-md space-y-4 border-t border-outline-variant/40 pt-space-md"><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Quy mô")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{company.companySize || t("Chưa cập nhật")}</dd></div>{website && <div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">Website</dt><dd className="mt-1 break-all font-body-compact text-body-compact font-semibold text-primary"><a href={externalUrl(website)} target="_blank" rel="noreferrer">{website}</a></dd></div>}</dl>
        <div className="mt-space-md border-t border-outline-variant/40 pt-space-md"><h3 className="font-body-compact text-body-compact font-bold text-on-surface">{t("Thông tin chung")}</h3><dl className="mt-space-sm space-y-4"><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Mức lương")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</dd></div><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Hình thức làm việc")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{t(employmentTypeLabel(job.employmentType))}</dd></div><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Chế độ làm việc")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{t(workModeLabel(job.workMode))}</dd></div><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Học vấn")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{job.educationRequired || t("Chưa cập nhật")}</dd></div><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Hạn ứng tuyển")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{formatDate(job.applicationDeadline, locale)}</dd></div><div><dt className="font-metadata-label text-metadata-label text-on-surface-variant">{t("Ngày đăng")}</dt><dd className="mt-1 font-body-compact text-body-compact font-semibold text-on-surface">{formatDate(job.createdAt, locale)}</dd></div></dl></div>
      </section>
      <CompanyLocationCard address={company.address} />
      <ShareJobCard key={job.id} jobId={job.id} title={job.title} />
    </aside>
  );
};

export default JobCompanySidebar;
