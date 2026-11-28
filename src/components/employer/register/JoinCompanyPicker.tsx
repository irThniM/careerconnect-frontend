import { useEffect, useState } from 'react';
import { apiFetch } from '../../../api/client';
import { useLanguage } from '../../../i18n/language';

export type JoinCompany = {
  id: number;
  companyName: string;
  taxCode: string | null;
  logoUrl?: string | null;
  industry?: string | null;
};

type CompanyPage = { items: JoinCompany[]; hasNextPage: boolean };
type SearchRequest = { query: string; page: number };
const firstPage = { query: '', page: 1 };

function CompanyLogo({ company }: { company: JoinCompany }) {
  const [failed, setFailed] = useState(false);
  const initials = company.companyName.trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join('').toUpperCase();
  return company.logoUrl?.startsWith('https://res.cloudinary.com/') && !failed
    ? <img src={company.logoUrl} alt="" loading="lazy" onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-xl border border-outline-variant/60 bg-white object-contain p-1" />
    : <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-fixed text-sm font-bold text-on-primary-fixed">
      {initials || 'CT'}
    </span>;
}

function CompanyDetails({ company }: { company: JoinCompany }) {
  const { t } = useLanguage();
  return <span className="block min-w-0 flex-1">
    <strong className="block break-words text-sm leading-snug text-on-surface">{company.companyName}</strong>
    {company.industry && <span className="mt-1 block break-words text-xs text-on-surface-variant">{company.industry}</span>}
    {company.taxCode && <span className="mt-1 block text-xs text-on-surface-variant">{t('Mã số thuế')} · {company.taxCode}</span>}
  </span>;
}

export default function JoinCompanyPicker({ selected, onSelect }: {
  selected: JoinCompany | null;
  onSelect: (company: JoinCompany | null) => void;
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [request, setRequest] = useState<SearchRequest>(firstPage);
  const [result, setResult] = useState<{ request: SearchRequest; data: CompanyPage | null } | null>(null);
  const current = result?.request === request ? result : null;
  const data = current?.data;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(request.page) });
    if (request.query) params.set('query', request.query);
    async function load() {
      try {
        const response = await apiFetch(`employer/workspace/join-companies?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Company directory request failed.');
        const data: CompanyPage = await response.json();
        if (!controller.signal.aborted) setResult({ request, data });
      } catch {
        if (!controller.signal.aborted) setResult({ request, data: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [request]);

  function search() {
    const term = query.trim();
    if (term.length >= 2) setRequest({ query: term, page: 1 });
  }

  if (selected) return <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/50 bg-primary-fixed/30 p-4">
    <CompanyLogo key={selected.id} company={selected} />
    <CompanyDetails company={selected} />
    <button type="button" className="text-sm font-semibold text-primary underline underline-offset-4" onClick={() => onSelect(null)}>{t('Chọn công ty khác')}</button>
  </div>;

  return <section className="min-w-0 space-y-3" aria-busy={!current}>
    <label className="block text-sm font-semibold text-on-surface" htmlFor="join-company-query">{t('Tìm doanh nghiệp đã xác minh')}</label>
    <div className="flex flex-wrap gap-2">
      <input id="join-company-query" type="search" value={query} maxLength={100} onChange={event => {
        const value = event.target.value;
        setQuery(value);
        if (!value.trim() && request.query) setRequest(firstPage);
      }} onKeyDown={event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        search();
      }} placeholder={t('Tên công ty hoặc mã số thuế')}
        className="min-w-40 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus-visible:outline-primary" />
      <button type="button" disabled={query.trim().length < 2} onClick={search}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50">{t('Tìm kiếm')}</button>
      {request.query && <button type="button" onClick={() => { setQuery(''); setRequest(firstPage); }}
        className="rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container">{t('Xóa tìm kiếm')}</button>}
    </div>

    {!current && <p role="status" className="text-sm text-on-surface-variant">{t('Đang tải…')}</p>}
    {current && !data && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-container p-3 text-sm text-on-error-container">
      <p role="alert">{t('Chưa tìm được doanh nghiệp. Vui lòng thử lại.')}</p>
      <button type="button" onClick={() => setRequest({ ...request })} className="font-semibold underline">{t('Thử lại')}</button>
    </div>}
    {data?.items.length === 0 && <p role="status" className="rounded-xl bg-surface-container p-4 text-sm text-on-surface-variant">
      {t(request.query ? 'Chưa tìm thấy doanh nghiệp đã xác minh. Thử lại bằng mã số thuế.' : 'Chưa có doanh nghiệp nhận yêu cầu gia nhập.')}
    </p>}
    {!!data?.items.length && <ul className="grid gap-2 sm:grid-cols-2">
      {data.items.map(company => <li key={company.id} className="min-w-0">
        <button type="button" onClick={() => onSelect(company)}
          className="group flex h-full min-h-23 w-full items-center gap-3 rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-3 text-left transition-colors hover:border-primary hover:bg-surface-container focus-visible:outline-primary">
          <CompanyLogo company={company} />
          <CompanyDetails company={company} />
          <span className="shrink-0 rounded-md bg-primary-fixed px-2 py-1 text-xs font-semibold text-on-primary-fixed group-hover:underline">{t('Chọn')}</span>
        </button>
      </li>)}
    </ul>}
    {(request.page > 1 || data?.hasNextPage) && <div className="flex items-center justify-end gap-2">
      <button type="button" disabled={!current || request.page === 1} onClick={() => setRequest({ ...request, page: request.page - 1 })}
        className="rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-semibold text-primary disabled:opacity-50">{t('Trang trước')}</button>
      <span className="px-1 text-xs tabular-nums text-on-surface-variant" aria-live="polite">{t('Trang {page}', { page: request.page })}</span>
      <button type="button" disabled={!data?.hasNextPage} onClick={() => setRequest({ ...request, page: request.page + 1 })}
        className="rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-semibold text-primary disabled:opacity-50">{t('Trang sau')}</button>
    </div>}
  </section>;
}
