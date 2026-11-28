import { PortalHeaderIcon, SettingsShortcut } from '../components/common/PortalHeaderIcon';
import NotificationBell from '../features/notifications/NotificationBell';
import DashboardOutlet from '../components/common/DashboardOutlet';
import AdminSidebar from '../components/admin/dashboard/AdminSidebar';
import { useLanguage } from '../i18n/language';
import LanguageSwitcher from '../i18n/LanguageSwitcher';


export default function AdminLayout() {
  const { t } = useLanguage();
  return (
    <div className="cc-workspace admin-theme flex h-dvh flex-col overflow-hidden lg:flex-row">
      <AdminSidebar/>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="cc-workspace-header flex items-center justify-between gap-2">
          <p className="cc-workspace-header-label">{t('Quản trị hệ thống')}</p>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden gap-1.5 sm:flex">
              <PortalHeaderIcon to="/admin/jobs" label={t('Giám sát tin tuyển dụng')} title={t('Giám sát tin tuyển dụng')} icon="work_outline" />
              <PortalHeaderIcon to="/admin/recruiting-insights" label={t('Insights toàn hệ thống')} title={t('Insights toàn hệ thống')} icon="query_stats" />
            </div>
            <NotificationBell portal="Admin" />
            <LanguageSwitcher />
            <SettingsShortcut portal="Admin" />
          </div>
        </header>
        <DashboardOutlet className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 xl:px-8" />
      </div>
    </div>
  );
}
