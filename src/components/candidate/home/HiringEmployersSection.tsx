import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { searchEmployers, type EmployerDirectoryPage, type PublicEmployer } from '../../../api/publicEmployers';
import HomeIcon from './HomeIcon';
import { getInitials } from './homeTypes';
import { useLanguage } from '../../../i18n/language';


const defaults = { name: '', industry: '', page: 1 };
const controlClass = 'min-h-11 w-full rounded-sm border border-outline-variant bg-surface px-3 text-sm text-on-surface focus-visible:outline-2 focus-visible:outline-primary';

function Logo({ employer }: { employer: PublicEmployer }) {
  const [failed, setFailed] = useState(false);
  return employer.logoUrl?.startsWith('https://res.cloudinary.com/') && !failed
    ? <img src={employer.logoUrl} alt="" loading="lazy" onError={() => setFailed(true)}
      className="size-10 shrink-0 bg-white object-contain p-1 sm:size-11" />
    : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center bg-primary-fixed text-xs font-bold text-on-primary-fixed sm:size-11 sm:text-sm">
      {getInitials(employer.name.replace(/^\[demo\]\s*/i, ''))}
    </span>;
}

export default function HiringEmployersSection() {
  const { t } = useLanguage();
  const [request, setRequest] = useState(defaults);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [result, setResult] = useState<{ request: typeof defaults; data?: EmployerDirectoryPage; error?: string } | null>(null);
  const [industries, setIndustries] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    searchEmployers(request, controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        setResult({ request, data });
        setIndustries(data.industries);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ request, error: 'Chưa tải được danh sách doanh nghiệp.' });
      });
    return () => controller.abort();
  }, [request]);

  const current = result?.request === request ? result : null;
  const data = current?.data;
  const pages = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;
  const searching = Boolean(request.name || request.industry);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequest({ name: name.trim(), industry, page: 1 });
  }

  function reset() {
    setName('');
    setIndustry('');
    setRequest({ ...defaults });
  }

  return <section id="doanh-nghiep" className="min-w-0 scroll-mt-36 border-y border-outline-variant bg-surface-container-low py-8 sm:py-10 xl:scroll-mt-20">
    <div className="cc-site-width">
      <h2 className="cc-section-heading">{t("Doanh nghiệp đang tuyển")}</h2>
      <form onSubmit={apply} className="mt-5 grid max-w-4xl items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,0.65fr)_auto_auto]">
        <label className="min-w-0 text-xs font-semibold text-on-surface-variant">
          {t("Tên doanh nghiệp")}
          <input type="search" value={name} maxLength={200} onChange={event => setName(event.target.value)}
            placeholder={t("Nhập tên công ty")} className={`${controlClass} mt-1 block`} />
        </label>
        <label className="min-w-0 text-xs font-semibold text-on-surface-variant">
          {t("Ngành nghề")}
          <select value={industry} onChange={event => setIndustry(event.target.value)} className={`${controlClass} mt-1 block`}>
            <option value="">{t("Tất cả ngành nghề")}</option>
            {industries.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-primary px-4 text-sm font-semibold text-on-primary hover:underline">
          <HomeIcon name="filter_alt" className="text-lg" />{' '}{t("Lọc doanh nghiệp")}
        </button>
        {(searching || name || industry) && <button type="button" onClick={reset}
          className="min-h-11 px-3 text-sm font-semibold text-primary hover:underline">{t("Xóa lọc")}</button>}
      </form>
      {!current ? <p role="status" className="mt-4 text-sm text-on-surface-variant">{t("Đang tải doanh nghiệp…")}</p>
        : current.error ? <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-error-container p-3 text-sm text-on-error-container">
          {current.error}<button type="button" onClick={() => setRequest({ ...request })} className="font-semibold underline">{t("Thử lại")}</button>
        </div> : data && (data.items.length ? <>
          <p role="status" className="mb-3 mt-4 text-sm text-on-surface-variant">
            {data.totalCount}{' '}{t("doanh nghiệp")}{data.fromRecentJobs && ' từ các tin tuyển dụng gần đây'}
          </p>
          <ul className="grid gap-x-4 border-b border-outline-variant sm:grid-cols-2 md:grid-cols-4">
            {data.items.map(employer => <li key={employer.id} className="min-w-0 border-t border-outline-variant">
              <Link to={data.fromRecentJobs ? `/jobs?view=all&keyword=${encodeURIComponent(employer.name)}` : `/jobs?view=all&companyId=${employer.id}`}
                className="group flex h-full min-w-0 items-start gap-3 px-2 py-4 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary">
                <Logo key={employer.logoUrl ?? ''} employer={employer} />
                <div className="flex min-w-0 flex-1 flex-col self-stretch">
                  <h3 title={employer.name} className="line-clamp-2 break-words text-sm font-bold leading-snug text-on-surface underline-offset-4 group-hover:text-primary group-hover:underline">{employer.name}</h3>
                  {employer.industry && <p title={employer.industry} className="mt-1 line-clamp-2 break-words text-xs leading-snug text-on-surface-variant">{employer.industry}</p>}
                  <p className="mt-auto pt-2 text-xs font-semibold leading-snug text-primary">{employer.openJobs}{' '}{t("tin đang tuyển")}{' '}<span aria-hidden="true">→</span></p>
                </div>
              </Link>
            </li>)}
          </ul>
          {pages > 1 && <nav aria-label={t("Phân trang doanh nghiệp")} className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
            <button type="button" disabled={data.page <= 1} onClick={() => setRequest({ ...request, page: data.page - 1 })}
              className="rounded-sm border border-outline-variant px-3 py-2 font-semibold text-primary hover:bg-surface-container disabled:opacity-40">{t("Trang trước")}</button>
            <span className="text-on-surface-variant">Trang {data.page}/{pages}</span>
            <button type="button" disabled={data.page >= pages} onClick={() => setRequest({ ...request, page: data.page + 1 })}
              className="rounded-sm border border-outline-variant px-3 py-2 font-semibold text-primary hover:bg-surface-container disabled:opacity-40">{t("Trang sau")}</button>
          </nav>}
        </> : <p className="mt-4 rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
          {searching ? t("Không có doanh nghiệp phù hợp với bộ lọc này.") : t("Chưa có doanh nghiệp có tin đang tuyển.")}
        </p>)}
    </div>
  </section>;
}
