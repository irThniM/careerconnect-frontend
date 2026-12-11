import { Link } from 'react-router-dom';
import DashboardStats from '../../components/employer/dashboard/DashboardStats';
import EmployerVerificationPanel from '../../components/employer/dashboard/EmployerVerificationPanel';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';
import { useLanguage } from '../../i18n/language';
import { getJobPublicationStatus } from '../../utils/jobPublication';
import { WorkspaceStatus } from '../../features/employer-workspace/WorkspaceUi';
import { useWorkspaceData } from '../../features/employer-workspace/useWorkspaceData';
import { workspacePath, type HiringReportRow } from '../../features/employer-workspace/workspaceApi';
import type { Notice } from '../../features/notifications/notificationsApi';

const shortcuts = [
  { label: 'Ứng viên phù hợp', icon: 'person_search', path: '/employer/dashboard/discover' },
  { label: 'Hồ sơ cần xem lại', icon: 'bookmarks', path: '/employer/dashboard/applications?watch=1' },
  { label: 'Lịch phỏng vấn', icon: 'event_available', path: '/employer/dashboard/interviews' },
  { label: 'Báo cáo tuyển dụng', icon: 'query_stats', path: '/employer/dashboard/reports' },
];
const reportMetrics = [
  { label: 'Hồ sơ ứng tuyển', key: 'applications' },
  { label: 'Chưa xử lý', key: 'pending' },
  { label: 'Lời mời đã gửi', key: 'invitations' },
] as const;

export default function Dashboard() {
  const { t, locale } = useLanguage();
  const { dashboard, isLoading, error, refreshKey, refresh } = useEmployerDashboard();
  const verified = dashboard?.companyVerified === true;
  const report = useWorkspaceData<HiringReportRow[]>(verified ? `${workspacePath}/report?days=30` : null, refreshKey);
  const notices = useWorkspaceData<{ items: Notice[] }>(verified ? 'notifications' : null, refreshKey);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' });
  const canPost = verified && (dashboard.hasUnlimitedJobPosts || dashboard.jobPostCreditsRemaining > 0);
  const openJobs = (dashboard?.recentJobs ?? []).filter(job => getJobPublicationStatus(job) === 'OPEN').slice(0, 4);
  const number = new Intl.NumberFormat(locale);
  const isOwner = dashboard?.memberRole === 'OWNER';
  const verificationStage = dashboard?.companyStatus === 'BANNED' ? 'restricted' : isOwner ? 'company' : 'member';
  const billingPath = isOwner ? '/employer/dashboard/billing' : '/employer/dashboard/billing?view=active';
  const billingLabel = isOwner ? 'Xem gói dịch vụ' : 'Dịch vụ đang dùng';
  const reportRows = report.data;

  return <div className="space-y-5 text-on-surface">
    <header className="cc-workspace-page-heading">
      <div className="min-w-0">
        <h1>{t('Tổng quan tuyển dụng')}</h1>
        {dashboard?.companyName && <p className="mt-1.5 break-words text-sm text-on-surface-variant">{dashboard.companyName}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className="cc-workspace-action" to="/employer/dashboard/jobs">{t('Quản lý tin tuyển dụng')}</Link>
        {dashboard && <Link className="cc-workspace-action cc-workspace-action-primary"
          to={canPost ? '/employer/jobs/create' : verified ? billingPath : '/employer/profile#legal-info'}>
          <span className="material-symbols-outlined text-lg" aria-hidden="true">{canPost ? 'add' : verified ? 'shopping_bag' : 'verified_user'}</span>
          {t(canPost ? 'Đăng tin mới' : verified ? billingLabel : 'Xác minh công ty để đăng tin')}
        </Link>}
      </div>
    </header>
    <WorkspaceStatus error={error} refresh={refresh} />
    {dashboard && !verified && <EmployerVerificationPanel stage={verificationStage} />}
    <DashboardStats dashboard={dashboard} isVerified={verified} isLoading={isLoading} />
    <nav aria-label={t('Thao tác nhanh của doanh nghiệp')} className="cc-workspace-quick-links">
      {shortcuts.map(item => <Link key={item.path} to={item.path}>
        <span className="material-symbols-outlined text-lg" aria-hidden="true">{item.icon}</span>{t(item.label)}
      </Link>)}
    </nav>
    {verified && <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="cc-workspace-panel">
        <div className="cc-workspace-panel-heading"><h2 className="font-semibold">{t('Tin đang tuyển')}</h2>
          <Link className="text-sm font-semibold text-primary hover:underline" to="/employer/dashboard/jobs">{t('Xem tất cả')}</Link></div>
        {!isLoading && !error && !openJobs.length && <p className="px-4 pb-4 text-sm text-on-surface-variant">{t('Chưa có tin đang nhận hồ sơ')}</p>}
        {isLoading && <p role="status" className="px-4 pb-4 text-sm text-on-surface-variant">{t('Đang tải…')}</p>}
        {openJobs.length > 0 && <div className="overflow-x-auto">
          <table className="cc-workspace-table" aria-label={t('Tin đang tuyển')}>
            <thead><tr>
              <th scope="col">{t('Tin tuyển dụng')}</th>
              <th scope="col">{t('Hồ sơ ứng tuyển')}</th>
              <th scope="col"><span className="sr-only">{t('Ứng viên phù hợp')}</span></th>
            </tr></thead>
            <tbody>{openJobs.map(job => <tr key={job.id}>
              <td><Link className="break-words font-semibold text-primary hover:underline" to={`/employer/dashboard/applications?jobId=${job.id}`}>{job.title}</Link></td>
              <td className="tabular-nums">{number.format(job.applicationCount)}</td>
              <td><Link className="font-semibold text-primary hover:underline" to={`/employer/dashboard/jobs/${job.id}/candidates`}>{t('Ứng viên phù hợp')}</Link></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
      <section className="cc-workspace-panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">{t('Tuyển dụng trong 30 ngày')}</h2>
          <Link className="text-sm font-semibold text-primary hover:underline" to="/employer/dashboard/reports">{t('Xem báo cáo tuyển dụng')}</Link></div>
        <WorkspaceStatus loading={report.loading} error={report.error} refresh={report.refresh} />
        {reportRows && <dl className="mt-3 divide-y divide-outline-variant text-sm">
          {reportMetrics.map(({ label, key }) => <div key={key} className="flex justify-between gap-2 py-2">
            <dt>{t(label)}</dt><dd className="font-semibold tabular-nums">{number.format(reportRows.reduce((sum, row) => sum + row[key], 0))}</dd>
          </div>)}
        </dl>}
      </section>
    </div>}
    {verified && <section className="cc-workspace-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">{t('Cập nhật mới nhất')}</h2>
        <Link className="text-sm font-semibold text-primary hover:underline" to="/employer/dashboard/notifications">{t('Xem tất cả thông báo')}</Link>
      </div>
      <WorkspaceStatus {...notices} empty={notices.data?.items.length === 0 ? t('Chưa có thông báo.') : undefined} />
      {!!notices.data?.items.length && <ul className="mt-2 divide-y divide-outline-variant">
        {notices.data.items.slice(0, 4).map(item => <li className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm" key={item.id}>
          <p className={item.isRead ? 'text-on-surface-variant' : 'font-semibold'}>
            {item.type === 'ADMIN_BROADCAST' ? item.title : t(item.title)}
          </p>
          <time dateTime={item.createdAt} className="text-xs text-on-surface-variant">{date.format(new Date(item.createdAt))}</time>
        </li>)}
      </ul>}
    </section>}
  </div>;
}
