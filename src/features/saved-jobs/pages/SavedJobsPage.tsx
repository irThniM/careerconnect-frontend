import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getJobDetails, JobDetailsError, type JobDetails } from '../../../api/jobs';
import SaveJobButton from '../SaveJobButton';
import { useSavedJobs, type SavedJob } from '../useSavedJobs';
import { useLanguage } from '../../../i18n/language';


function SavedRow({ job }: { job: SavedJob }) {
  const { t } = useLanguage();
  const [item, setItem] = useState<JobDetails | null>(null);
  const [status, setStatus] = useState('Đang kiểm tra tin…');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getJobDetails(String(job.id), controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setItem(result);
      setStatus('');
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setStatus(error instanceof JobDetailsError && error.status === 404
        ? 'Tin đã hết hạn, đóng hoặc không còn công khai.' : 'Chưa kiểm tra được tin.');
    });
    return () => controller.abort();
  }, [job.id, attempt]);

  return <li className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-white p-5">
    <div className="min-w-0 break-words">
      <h2 className="font-bold">{item?.title ?? job.title}</h2>
      <p className="text-sm text-on-surface-variant">{item?.company.name ?? job.companyName}</p>
      {status && <p className="mt-2 text-sm text-on-surface-variant">{status}</p>}
      {status === 'Chưa kiểm tra được tin.' && <button type="button" className="text-sm text-primary underline" onClick={() => { setStatus('Đang kiểm tra tin…'); setAttempt(value => value + 1); }}>{t("Thử lại")}</button>}
      {item && <Link to={`/jobs/${job.id}`} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">{t("Xem tin tuyển dụng →")}</Link>}
    </div>
    <SaveJobButton job={job} />
  </li>;
}

export default function SavedJobsPage() {
  const { t } = useLanguage();
  const { jobs } = useSavedJobs();
  const [limit, setLimit] = useState(12);
  return <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-3xl font-bold">{t("Việc làm đã lưu")}</h1><p className="mt-2 text-sm text-on-surface-variant">{jobs.length} tin · Lưu trên trình duyệt này</p></div>
      <Link className="font-semibold text-primary hover:underline" to="/jobs">{t("Khám phá việc làm →")}</Link>
    </div>
    {jobs.length === 0 ? <p className="rounded-2xl border border-dashed border-outline-variant bg-white p-8 text-on-surface-variant">{t("Bấm Lưu tin trên việc làm bạn muốn xem lại.")}</p>
      : <ul className="space-y-3">{jobs.slice(0, limit).map(job => <SavedRow key={job.id} job={job} />)}</ul>}
    {jobs.length > limit && <button type="button" className="rounded-xl border border-outline-variant px-4 py-2 font-semibold text-primary" onClick={() => setLimit(value => value + 12)}>{t("Xem thêm")}</button>}
  </section>;
}
