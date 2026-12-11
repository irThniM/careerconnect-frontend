import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminCompany, AdminDashboardStats, AdminJobActivity, AdminUser } from '../../../api/admin';
import AdminActivityChart from './AdminActivityChart';
import AdminRecentPosts from './AdminRecentPosts';
import AdminJobChart from './AdminJobChart';
import DashboardMetric from '../../common/DashboardMetric';
import type { AdminReportKind } from '../../../utils/adminReportExport';
import { useLanguage } from '../../../i18n/language';


type Props = {
  stats: AdminDashboardStats | null;
  users: AdminUser[];
  companies: AdminCompany[];
  jobs: AdminJobActivity[];
  isLoadingJobs: boolean;
  jobActivityError: string;
  isLoading: boolean;
  error: string;
  refreshKey: number;
  onRefresh: () => void;
  onExport: (kind: AdminReportKind) => void;
};

const shortcuts = [
  { path: '/admin/recruiting-insights', label: 'Insights toàn hệ thống', icon: 'query_stats' },
  { path: '/admin/jobs?status=EXPIRING', label: 'Tin sắp hết hạn', icon: 'event_upcoming' },
  { path: '/admin/companies?watch=1&status=all', label: 'Doanh nghiệp đang theo dõi', icon: 'bookmark' },
  { path: '/admin/notifications', label: 'Gửi thông báo doanh nghiệp', icon: 'campaign' },
];
const accountLabels: Record<string, string> = {
  Candidate: 'Ứng viên',
  Employer: 'Doanh nghiệp',
  Admin: 'Quản trị viên',
};
const reportChoices: { kind: AdminReportKind; label: string; description: string; icon: string }[] = [
  { kind: 'candidates', label: 'Báo cáo ứng viên', description: 'Tài khoản mới, trạng thái và ngày tạo.', icon: 'person_search' },
  { kind: 'companies', label: 'Báo cáo doanh nghiệp', description: 'Hồ sơ công ty, mã số thuế và KYB.', icon: 'apartment' },
  { kind: 'staff', label: 'Báo cáo quản trị viên', description: 'Tài khoản quản trị, quyền và trạng thái.', icon: 'admin_panel_settings' },
];

function isCompanyPending(status: string): boolean {
  return ['PENDING', 'PENDING_REVIEW'].includes(status.toUpperCase());
}

export default function DashboardMainContent({ stats, users, companies, jobs, isLoadingJobs, jobActivityError, isLoading, error, refreshKey, onRefresh, onExport }: Props) {
  const { t, locale } = useLanguage();
  const numberFormatter = new Intl.NumberFormat(locale);
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const displayDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? t('Chưa cập nhật') : dateFormatter.format(date);
  };
  const [searchTerm, setSearchTerm] = useState('');
  const query = searchTerm.trim().toLocaleLowerCase('vi');
  const filteredCompanies = useMemo(() => companies.filter((company) => !query || [company.companyName, company.taxCode, company.contactEmail].some((value) => value?.toLocaleLowerCase('vi').includes(query))), [companies, query]);
  const filteredUsers = useMemo(() => users.filter((user) => !query || [user.fullName, user.email, user.accountType].some((value) => value?.toLocaleLowerCase('vi').includes(query))), [users, query]);
  const pendingCompanies = filteredCompanies.filter((company) => isCompanyPending(company.status)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);
  const recentUsers = [...filteredUsers].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6);
  const ready = !isLoading && !error && stats !== null;
  const metricValue = (value: number | undefined) => isLoading ? '…' : ready && value !== undefined ? numberFormatter.format(value) : '—';
  const dataStatus = <p role="status" className="px-4 pb-4 text-sm text-slate-500">{t(isLoading ? 'Đang tải…' : 'Chưa tải được')}</p>;

  return (
    <div className="space-y-5">
      <header className="cc-workspace-page-heading relative">
        <h1>{t('Bảng điều khiển hệ thống')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onRefresh} disabled={isLoading} className="cc-workspace-action disabled:opacity-60">
            <span className={`material-symbols-outlined text-lg ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true">{isLoading ? 'progress_activity' : 'refresh'}</span>
            {t('Làm mới')}
          </button>
          <details className="group sm:relative">
            <summary className={`cc-workspace-action cc-workspace-action-primary list-none [&::-webkit-details-marker]:hidden ${ready ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
              aria-disabled={!ready} onClick={event => { if (!ready) event.preventDefault(); }}>
              <span className="material-symbols-outlined text-lg" aria-hidden="true">download</span>{t('Tải báo cáo')}
              <span className="material-symbols-outlined text-base group-open:rotate-180" aria-hidden="true">expand_more</span>
            </summary>
            <div className="cc-workspace-panel absolute right-0 z-10 mt-1 w-[min(18rem,calc(100vw-2rem))] p-1 shadow-md">
              {reportChoices.map(report => <button key={report.kind} type="button" disabled={!ready}
                onClick={event => { onExport(report.kind); event.currentTarget.closest('details')?.removeAttribute('open'); }}
                className="cc-workspace-option flex w-full items-start gap-2 px-2 py-2.5 text-left">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg" aria-hidden="true">{report.icon}</span>
                <span>
                  <span className="block text-sm font-semibold">{t(report.label)}</span>
                  <span className="block text-xs text-slate-500">{t(report.description)}</span>
                </span>
              </button>)}
            </div>
          </details>
        </div>
      </header>

      <nav aria-label={t('Thao tác nhanh của quản trị viên')} className="cc-workspace-quick-links">
        {shortcuts.map(({ path, label, icon }) => <Link key={path} to={path}>
          <span className="material-symbols-outlined text-lg" aria-hidden="true">{icon}</span>{t(label)}
        </Link>)}
      </nav>

      {error && <div role="alert" className="flex items-center justify-between gap-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
        <span>{error}</span>
        <button type="button" onClick={onRefresh} className="shrink-0 font-semibold underline">{t('Thử lại')}</button>
      </div>}

      <div className="cc-workspace-panel cc-workspace-metrics">
        <DashboardMetric title={t('Ứng viên')} value={metricValue(stats?.totalCandidates)} icon="group"
          href="/admin/users?group=candidates" footnote={t('Tổng tài khoản ứng viên')} />
        <DashboardMetric title={t('Doanh nghiệp')} value={metricValue(stats?.totalCompanies)} icon="apartment"
          href="/admin/companies?status=all" footnote={t('Tổng hồ sơ doanh nghiệp')} />
        <DashboardMetric title={t('Chờ xác minh')} value={metricValue(stats?.pendingCompanies)} icon="pending_actions"
          href="/admin/companies?status=PENDING" footnote={t('Cần kiểm tra giấy phép')} />
        <DashboardMetric title={t('Tin đang mở')} value={metricValue(stats?.openJobs)} icon="work"
          footnote={t('Tin của doanh nghiệp đã xác minh')} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="search" className="cc-workspace-search flex w-full max-w-md items-center gap-2 px-3">
          <span className="material-symbols-outlined text-lg" aria-hidden="true">search</span>
          <input type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)}
            placeholder={t('Tìm công ty, mã số thuế, tài khoản...')} aria-label={t('Tìm dữ liệu quản trị')}
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" />
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="cc-workspace-panel">
          <div className="cc-workspace-panel-heading">
            <h2 className="font-semibold">{t('Hồ sơ doanh nghiệp chờ xác minh')}{ready && <span className="ml-2 text-sm font-normal tabular-nums text-slate-500">({numberFormatter.format(stats.pendingCompanies)})</span>}</h2>
            <Link to="/admin/companies?status=PENDING" className="text-sm font-semibold text-primary hover:underline">{t('Mở danh sách')}</Link>
          </div>
          {!ready ? dataStatus :
            pendingCompanies.length > 0 ? <ul className="divide-y divide-outline-variant">
              {pendingCompanies.map(company => <li key={company.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{company.companyName}</p>
                  <p className="mt-1 text-xs text-slate-500">{t('Mã số thuế')} {company.taxCode || t('Chưa cập nhật')} · {displayDate(company.createdAt)}</p>
                </div>
                {company.licensePdfUrl
                  ? <a href={company.licensePdfUrl} target="_blank" rel="noreferrer" className="cc-workspace-action">
                    <span className="material-symbols-outlined text-lg" aria-hidden="true">description</span>{t('Xem giấy phép')}
                  </a>
                  : <span className="text-xs text-slate-500">{t('Chưa có giấy phép')}</span>}
              </li>)}
            </ul> : <p className="px-4 pb-4 text-sm text-slate-500">
              {t(searchTerm.trim() ? 'Không có hồ sơ phù hợp với tìm kiếm.' : 'Không có doanh nghiệp chờ xác minh')}
            </p>}
        </section>
        <section className="cc-workspace-panel">
          <div className="cc-workspace-panel-heading">
            <h2 className="font-semibold">{t('Tài khoản mới')}</h2>
            <Link to="/admin/users" className="text-sm font-semibold text-primary hover:underline">{t('Quản lý tài khoản')}</Link>
          </div>
          {!ready ? dataStatus :
            recentUsers.length > 0 ? <ul className="divide-y divide-outline-variant border-t border-outline-variant">
              {recentUsers.map(user => <li key={user.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-surface-container text-xs font-semibold text-primary" aria-hidden="true">
                  {user.fullName.trim().charAt(0).toUpperCase() || 'U'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{user.fullName || t('Chưa cập nhật')}</p>
                  <p className="truncate text-xs text-slate-500" title={user.email}>{user.email}</p>
                </div>
                <div className="shrink-0 text-right text-xs">
                  <p className="font-semibold">{t(accountLabels[user.accountType] ?? user.accountType)}</p>
                  <time dateTime={user.createdAt} className="text-slate-500">{displayDate(user.createdAt)}</time>
                </div>
              </li>)}
            </ul> : <p className="px-4 pb-4 text-sm text-slate-500">{t('Không có tài khoản phù hợp.')}</p>}
        </section>
      </div>

      {ready && <AdminActivityChart users={users} companies={companies} />}
      <div className="grid gap-4 xl:grid-cols-2">
        <AdminRecentPosts key={refreshKey} />
        <AdminJobChart jobs={jobs} isLoading={isLoadingJobs} error={jobActivityError} />
      </div>
    </div>
  );
}
