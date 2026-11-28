import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchJobs, formatSalaryRange, type JobSearchResponse } from '../../api/jobs';
import { useLanguage } from '../../i18n/language';


const inputClass = 'mt-1 block w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-on-surface';
const pageSize = 12;

export default function SalaryLookupPage() {
  const { t, locale } = useLanguage();
  const [params, setParams] = useSearchParams();
  const keyword = params.get('keyword')?.trim() ?? '';
  const location = params.get('location')?.trim() ?? '';
  const rawPage = Number(params.get('page'));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage < 100000 ? rawPage : 1;
  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify([keyword, location, page, attempt]);
  const [result, setResult] = useState<{ key: string; response: JobSearchResponse | null } | null>(null);
  const data = result?.key === requestKey ? result.response : null;
  const error = result?.key === requestKey && result.response === null;

  useEffect(() => {
    const controller = new AbortController();
    searchJobs({ keyword, location, page, pageSize }, controller.signal)
      .then(response => { if (!controller.signal.aborted) setResult({ key: requestKey, response }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ key: requestKey, response: null }); });
    return () => controller.abort();
  }, [keyword, location, page, requestKey]);

  const midpoints = (data?.items ?? [])
    .filter(job => !job.isSalaryNegotiable && job.salaryMin != null && job.salaryMin > 0 && job.salaryMax != null && job.salaryMax >= job.salaryMin)
    .map(job => (job.salaryMin! + job.salaryMax!) / 2)
    .sort((a, b) => a - b);
  const middle = Math.floor(midpoints.length / 2);
  const median = midpoints.length % 2 ? midpoints[middle] : (midpoints[middle - 1] + midpoints[middle]) / 2;
  function changePage(next: number) {
    const query = new URLSearchParams(params);
    query.set('page', String(next));
    setParams(query);
  }

  return <div className="mx-auto w-full max-w-4xl px-4 py-10">
    <h1 className="text-3xl font-bold">{t("Tra cứu lương")}</h1>
    <p className="my-4 text-on-surface-variant">{t("So sánh mức lương doanh nghiệp công bố trong các tin đang tuyển trên CareerConnect.")}</p>
    <form key={JSON.stringify([keyword, location])} className="grid items-end gap-3 rounded-xl border border-outline-variant bg-surface p-5 sm:grid-cols-[1fr_1fr_auto]"
      onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const query = new URLSearchParams();
        for (const key of ['keyword', 'location']) {
          const value = String(values.get(key) ?? '').trim();
          if (value) query.set(key, value);
        }
        setParams(query);
      }}>
      <label className="text-sm font-semibold">{t("Vị trí hoặc từ khóa")}<input className={inputClass} type="search" name="keyword" defaultValue={keyword} placeholder={t("Ví dụ QA Engineer")} /></label>
      <label className="text-sm font-semibold">{t("Địa điểm")}<input className={inputClass} name="location" defaultValue={location} placeholder={t("Tỉnh, thành phố")} /></label>
      <button className="rounded-lg bg-primary px-5 py-2 font-semibold text-on-primary hover:underline">{t("Tra cứu")}</button>
    </form>
    {error ? <p role="alert" className="mt-5">{t("Chưa tải được dữ liệu lương.")}{' '}<button className="text-primary underline" onClick={() => setAttempt(attempt + 1)}>{t("Thử lại")}</button></p>
      : !data ? <p role="status" className="mt-5">{t("Đang tìm tin tuyển dụng…")}</p> : <>
        <p className="my-4" role="status">{data.totalCount ? data.totalCount + ' tin phù hợp' : t("Chưa có tin phù hợp. Thử bỏ địa điểm hoặc đổi từ khóa.")}</p>
        {data.items.length > 0 && <section className="mb-4 rounded-xl bg-surface-container-high p-5">
          <h2 className="font-bold">{t("Lương tham khảo trên trang này")}</h2>
          {midpoints.length > 0 ? <>
            <p className="my-2 text-2xl font-bold text-primary">{Math.round(median).toLocaleString('vi-VN')}{' '}{t("đ/tháng")}</p>
            <p className="text-sm">Trung vị của các điểm giữa khoảng lương, tính từ {midpoints.length}/{data.items.length} tin trên trang có cả mức thấp và mức cao.</p>
          </> : <p className="mt-2 text-sm">Các tin trên trang này chưa có đủ hai đầu khoảng lương để tính trung vị.</p>}
        </section>}
        <ul className="divide-y divide-outline-variant rounded-xl bg-surface">
          {data.items.map(job => <li key={job.id}><Link to={'/jobs/' + job.id} className="group flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-surface-container">
            <div><h2 className="font-bold group-hover:underline">{job.title}</h2><p className="text-sm text-on-surface-variant">{[job.companyName, job.location].filter(Boolean).join(' · ')}</p></div>
            <span className="font-semibold text-primary">{formatSalaryRange(job.salaryMin, job.salaryMax, job.isSalaryNegotiable, locale)}</span>
          </Link></li>)}
        </ul>
        {(page > 1 || data.totalCount > pageSize) && <div className="mt-4 flex items-center gap-4">
          <button disabled={page === 1} className="font-semibold text-primary disabled:opacity-40" onClick={() => changePage(page - 1)}>{t("Trang trước")}</button>
          <span>Trang {page}</span>
          <button disabled={page * pageSize >= data.totalCount} className="font-semibold text-primary disabled:opacity-40" onClick={() => changePage(page + 1)}>{t("Trang sau")}</button>
        </div>}
      </>}
  </div>;
}
