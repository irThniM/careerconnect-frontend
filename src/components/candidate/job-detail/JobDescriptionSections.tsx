import React from 'react';
import { Link } from 'react-router-dom';
import { formatSalaryRange, type JobDetails, type JobListItem } from '../../../api/jobs';
import { useLanguage } from '../../../i18n/language';


function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="py-space-lg"><h2 className="text-lg font-bold text-on-surface">{title}</h2><div className="mt-2 leading-7 text-on-surface-variant">{children}</div></section>;
}

type Props = { job: JobDetails; relatedJobs: JobListItem[] };

const JobDescriptionSections: React.FC<Props> = ({ job, relatedJobs }) => {
  const { t, locale } = useLanguage();
  return (
  <div className="divide-y divide-outline-variant px-space-lg sm:px-space-xl">
    <DetailSection title={t("Mô tả công việc")}><p className="whitespace-pre-line">{job.jobDescription?.trim() || 'Nhà tuyển dụng chưa cập nhật mô tả công việc.'}</p></DetailSection>
    <DetailSection title={t("Yêu cầu ứng viên")}>{job.educationRequired && <p className="mb-4"><strong className="text-on-surface">{t("Học vấn tối thiểu:")}</strong> {job.educationRequired}</p>}<p className="whitespace-pre-line">{job.jobRequirements?.trim() || 'Nhà tuyển dụng chưa cập nhật yêu cầu ứng viên.'}</p></DetailSection>
    <DetailSection title={t("Kỹ năng cần có")}>{job.requiredSkills?.length ? <ul className="flex flex-wrap gap-x-5 gap-y-1">{job.requiredSkills.map(skill => <li key={skill} className="text-sm font-medium text-primary">{skill}</li>)}</ul> : <p>{t("Nhà tuyển dụng chưa thêm kỹ năng cho vị trí này.")}</p>}</DetailSection>
    <DetailSection title={t("Quyền lợi")}><p className="whitespace-pre-line">{job.jobBenefits?.trim() || 'Nhà tuyển dụng chưa cập nhật quyền lợi.'}</p></DetailSection>
    {relatedJobs.length > 0 && <section className="py-space-lg">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-on-surface">{t("Việc làm tương tự")}</h2>
        <Link to="/jobs" className="text-sm font-semibold text-primary hover:underline">{t("Xem tất cả")}</Link>
      </div>
      <ul className="mt-3 divide-y divide-outline-variant border-y border-outline-variant">
        {relatedJobs.map(item => <li key={item.id}>
          <Link to={`/jobs/${item.id}`} className="flex flex-col gap-2 px-2 py-3 hover:bg-surface-container-low sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="mt-1 block truncate text-xs text-on-surface-variant">{item.companyName}{item.location ? ` · ${item.location}` : ''}</span></span>
            <span className="shrink-0 text-xs font-semibold text-primary">{formatSalaryRange(item.salaryMin, item.salaryMax, item.isSalaryNegotiable, locale)}</span>
          </Link>
        </li>)}
      </ul>
    </section>}
  </div>
);
};

export default JobDescriptionSections;
