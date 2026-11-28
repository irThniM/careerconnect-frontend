import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminCompanies, type AdminCompany } from '../../api/admin';
import AdminCompaniesTable from '../../components/admin/management/AdminCompaniesTable';
import { exportAdminReport } from '../../utils/adminReportExport';
import { useDashboardWatchlist, usePortalPreferences } from '../../features/settings/usePortalSettings';
import { useLanguage } from '../../i18n/language';


function normalizeStatus(status: string): string {
  return status.toUpperCase().replace('_REVIEW', '');
}

export default function AdminCompaniesPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { preferences } = usePortalPreferences('Admin');
  const { watched, toggleWatched, canSave } = useDashboardWatchlist('Admin', 'companies');
  const watchedOnly = searchParams.get('watch') === '1';
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const requestedStatus = searchParams.get('status')?.toUpperCase();
  const filterStatus = requestedStatus === 'ALL' ? 'all'
    : requestedStatus === 'PENDING' || requestedStatus === 'ACTIVE' || requestedStatus === 'BANNED'
      ? requestedStatus : preferences.companyStatus;
  const [refreshKey, setRefreshKey] = useState(0);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    getAdminCompanies()
      .then((data) => { if (active) { setCompanies(data); setError(''); } })
      .catch((requestError: unknown) => { if (active) setError(requestError instanceof Error ? requestError.message : 'Không tải được danh sách doanh nghiệp.'); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  const filteredCompanies = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('vi');
    return companies.filter((company) => {
      const matchesText = !query || company.companyName.toLocaleLowerCase('vi').includes(query) || (company.taxCode || '').toLocaleLowerCase('vi').includes(query) || (company.contactEmail || '').toLocaleLowerCase('vi').includes(query);
      const matchesStatus = filterStatus === 'all' || normalizeStatus(company.status) === filterStatus;
      return matchesText && matchesStatus && (!watchedOnly || watched.has(company.id));
    }).sort((a, b) => sort === 'name'
      ? a.companyName.localeCompare(b.companyName, 'vi') : Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [companies, searchTerm, filterStatus, sort, watched, watchedOnly]);

  const pageSize = preferences.companyPageSize;
  const pageCount = Math.max(1, Math.ceil(filteredCompanies.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filteredCompanies.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const pendingCount = companies.filter((company) => normalizeStatus(company.status) === 'PENDING').length;
  const activeCount = companies.filter((company) => normalizeStatus(company.status) === 'ACTIVE').length;
  const watchedCount = companies.filter(company => watched.has(company.id)).length;

  function refresh() {
    setIsLoading(true);
    setRefreshKey(value => value + 1);
  }

  function updateFilter(name: 'status' | 'watch', value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setPage(1);
    setSearchParams(next);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">{t("Quản lý hệ thống")}</p><h1 className="mt-2 text-2xl font-extrabold text-slate-950">{t("Doanh nghiệp & xác minh KYB")}</h1><p className="mt-1 text-sm text-slate-600">{t("Tra cứu hồ sơ đăng ký và mở giấy phép doanh nghiệp đã tải lên.")}</p></div><button type="button" onClick={refresh} disabled={isLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><span className={`material-symbols-outlined text-lg ${isLoading ? 'animate-spin' : ''}`}>{isLoading ? 'progress_activity' : 'refresh'}</span>{t("Làm mới")}</button></header>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{t("Tổng doanh nghiệp")}</p><p className="mt-2 text-2xl font-extrabold text-slate-950">{isLoading ? '…' : companies.length}</p></div><div className="rounded-xl border border-amber-100 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{t("Chờ xác minh")}</p><p className="mt-2 text-2xl font-extrabold text-amber-700">{isLoading ? '…' : pendingCount}</p></div><div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{t("Đã xác minh")}</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{isLoading ? '…' : activeCount}</p></div></section>
      <section className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"><span className="material-symbols-outlined text-lg text-slate-400" aria-hidden="true">search</span><input aria-label={t("Tìm doanh nghiệp")} value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} placeholder={t("Tìm tên công ty, MST hoặc email...")} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"/></label>
        <select aria-label={t("Lọc theo trạng thái xác minh")} value={filterStatus} onChange={event => updateFilter('status', event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"><option value="all">{t("Tất cả trạng thái")}</option><option value="PENDING">{t("Chờ xác minh")}</option><option value="ACTIVE">{t("Đã xác minh")}</option><option value="BANNED">{t("Đã khóa")}</option></select>
      </section>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={refresh} className="font-bold underline">{t("Thử lại")}</button></div>}
      {filterStatus === 'PENDING' && <p className="text-xs font-semibold text-amber-800">Đang hiển thị hồ sơ cần xem xét. Mở giấy phép để kiểm tra tài liệu; thao tác duyệt trạng thái hiện chưa được hỗ trợ bởi API backend.</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="text-sm font-semibold text-slate-700">{t("Sắp xếp")}
          <select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }} className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
            <option value="recent">{t("Mới nhất")}</option><option value="name">{t("Tên A–Z")}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 py-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={watchedOnly} onChange={event => updateFilter('watch', event.target.checked ? '1' : '')} className="accent-primary" />
          {t("Chỉ doanh nghiệp đang theo dõi (")}{watchedCount})
        </label>
        <button type="button" disabled={isLoading || !!error || !filteredCompanies.length}
          onClick={() => exportAdminReport('companies', [], filteredCompanies)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{t("Xuất CSV theo bộ lọc ·")}{' '}{filteredCompanies.length}</button>
      </div>
      <AdminCompaniesTable companies={pageItems} isLoading={isLoading} watched={watched} onToggle={canSave ? toggleWatched : undefined} />
      <p className="text-xs text-slate-500">{t("Danh sách theo dõi được lưu trên trình duyệt này.")}</p>
      {!isLoading && pageCount > 1 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>Trang {currentPage}/{pageCount} · {filteredCompanies.length}{' '}{t("doanh nghiệp")}</span>
        <div className="flex gap-2">
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-50">{t("Trang trước")}</button>
          <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-50">{t("Trang sau")}</button>
        </div>
      </div>}
    </div>
  );
}
