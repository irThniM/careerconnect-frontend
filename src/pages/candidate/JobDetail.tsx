import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigationType, useParams } from 'react-router-dom';
import { getJobDetails, searchJobs, type JobDetails as JobDetailsData, type JobListItem } from '../../api/jobs';
import JobCompanySidebar from '../../components/candidate/job-detail/JobCompanySidebar';
import JobDescriptionSections from '../../components/candidate/job-detail/JobDescriptionSections';
import JobSummaryHeader from '../../components/candidate/job-detail/JobSummaryHeader';
import { useLanguage } from '../../i18n/language';


const JobDetail: React.FC = () => {
  const { t } = useLanguage();
  const { jobId } = useParams();
  const { state } = useLocation();
  const navigationType = useNavigationType();
  const returnSearch: unknown = state?.returnSearch;
  const jobsList = { pathname: '/jobs', search: typeof returnSearch === 'string' && returnSearch.startsWith('?') ? returnSearch : '' };
  const [pageState, setPageState] = useState<{ jobId: string | null; job: JobDetailsData | null; error: string }>({ jobId: null, job: null, error: '' });
  const [related, setRelated] = useState<{ jobId: number; items: JobListItem[] } | null>(null);
  const isCurrentJob = pageState.jobId === jobId;
  const job = isCurrentJob ? pageState.job : null;
  const loading = Boolean(jobId) && !isCurrentJob;
  const error = !jobId ? 'Đường dẫn tin tuyển dụng không hợp lệ.' : isCurrentJob ? pageState.error : '';

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [jobId, navigationType]);

  useEffect(() => {
    if (!jobId) return;
    const controller = new AbortController();
    getJobDetails(jobId, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setPageState({ jobId, job: data, error: '' }); })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setPageState({
          jobId,
          job: null,
          error: requestError instanceof Error ? requestError.message : 'Không thể tải tin tuyển dụng.',
        });
      });
    return () => controller.abort();
  }, [jobId]);

  useEffect(() => {
    if (!job) return;
    const controller = new AbortController();
    searchJobs({ keyword: job.position || job.title, page: 1, pageSize: 5 }, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setRelated({ jobId: job.id, items: items.filter(item => item.id !== job.id).slice(0, 3) });
      })
      .catch(() => { if (!controller.signal.aborted) setRelated(null); });
    return () => controller.abort();
  }, [job]);

  if (loading) {
    return <section className="flex-1 bg-background"><div className="mx-auto max-w-layout-container-max px-gutter-mobile py-space-xl lg:px-gutter-desktop"><div className="h-96 animate-pulse rounded-2xl bg-surface-container"/></div></section>;
  }

  if (error || !job) {
    return <section className="flex-1 bg-background"><div className="mx-auto max-w-3xl px-gutter-mobile py-space-2xl text-center lg:px-gutter-desktop"><span className="material-symbols-outlined text-5xl text-outline">work_off</span><h1 className="mt-space-sm font-headline-lg text-headline-lg text-on-surface">Không xem được tin tuyển dụng</h1><p role="alert" className="mt-2 font-body-regular text-body-regular text-on-surface-variant">{error || 'Tin có thể đã đóng hoặc không còn được công khai.'}</p><Link to={jobsList} className="mt-space-md inline-flex items-center gap-2 rounded-xl bg-primary px-space-md py-2.5 font-body-compact text-body-compact font-semibold text-on-primary hover:bg-primary-container"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>{t("Xem việc làm khác")}</Link></div></section>;
  }

  return (
    <section className="flex-1 bg-background pb-space-2xl">
      <div className="cc-site-width pt-space-lg">
        <Link to={jobsList} className="inline-flex items-center gap-2 font-body-compact text-body-compact font-semibold text-primary hover:underline"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>{t("Danh sách việc làm")}</Link>
        <div className="mt-space-md grid grid-cols-1 items-start gap-space-md lg:grid-cols-12">
          <article className="min-w-0 bg-surface lg:col-span-8">
            <JobSummaryHeader job={job} />
            <JobDescriptionSections job={job} relatedJobs={related?.jobId === job.id ? related.items : []} />
          </article>
          <JobCompanySidebar job={job}/>
        </div>

      </div>
    </section>
  );
};

export default JobDetail;
