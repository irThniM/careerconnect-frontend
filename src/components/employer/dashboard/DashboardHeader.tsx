import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PortalHeaderIcon, SettingsShortcut } from '../../common/PortalHeaderIcon';
import LanguageSwitcher from '../../../i18n/LanguageSwitcher';
import NotificationBell from '../../../features/notifications/NotificationBell';
import { useServiceCart } from '../../../features/billing/useServiceCart';
import { useLanguage } from '../../../i18n/language';


interface Props {
  memberAvatarUrl?: string | null;
  setup?: boolean;
  isOwner?: boolean;
  isVerified: boolean;
  canPost: boolean;
  isLoading: boolean;
  onRefresh?: () => void;
}

const cartPath = '/employer/dashboard/billing';
const discoveryPath = '/employer/dashboard/discover';
const shortcuts = [
  { path: discoveryPath, label: 'Tìm CV', icon: 'person_search' },
  { path: '/employer/dashboard/applications', label: 'Xem CV', icon: 'description' },
  { path: discoveryPath, search: '?view=invitations', label: 'Kết nối', icon: 'handshake' },
  { path: '/employer/dashboard/insights', label: 'Insights', icon: 'query_stats' },
];

const DashboardHeader: React.FC<Props> = ({ memberAvatarUrl, setup = false, isOwner = false, isVerified, canPost, isLoading, onRefresh }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const state = setup ? location.state : undefined;
  const { ids } = useServiceCart();
  const view = new URLSearchParams(location.search).get('view');
  const isCart = location.pathname === cartPath && view === 'cart';
  const inDiscovery = location.pathname === discoveryPath || /^\/employer\/dashboard\/jobs\/\d+\/candidates$/.test(location.pathname);

  return (
    <header className="cc-workspace-header grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 pt-2 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-3 lg:pt-0">
      <p className="cc-workspace-header-label hidden truncate min-[420px]:block">{t('Nhà tuyển dụng')}</p>
      <nav aria-label={t('Tiện ích tuyển dụng')} className="order-last col-span-2 mt-2 grid grid-cols-4 gap-1 border-t border-outline-variant py-1 lg:order-none lg:col-span-1 lg:mt-0 lg:flex lg:border-0 lg:py-0">
        {shortcuts.map(({ path, search = '', label, icon }) => {
          const active = path === discoveryPath
            ? inDiscovery && (view === 'invitations') === Boolean(search)
            : location.pathname === path;
          return <Link key={label} to={path + search} state={state} aria-current={active ? 'page' : undefined}
            title={t(label)} aria-label={t(label)}
            className="flex min-h-9 min-w-9 flex-col items-center justify-center rounded-lg px-1.5 text-xs font-semibold text-on-surface-variant hover:bg-surface-container hover:text-primary focus-visible:outline-primary aria-[current=page]:bg-primary-fixed aria-[current=page]:text-on-primary-fixed sm:flex-row sm:gap-1">
            <span className="material-symbols-outlined text-lg" aria-hidden="true">{icon}</span>
            <span className="whitespace-nowrap lg:hidden xl:inline">{t(label)}</span>
          </Link>;
        })}
      </nav>
      <div className="col-span-2 flex shrink-0 items-center gap-1.5 justify-self-end min-[420px]:col-span-1 sm:gap-3">
        {onRefresh && <button type="button" onClick={onRefresh} disabled={isLoading} className="cc-workspace-action disabled:opacity-60" aria-label={t("Làm mới dữ liệu")}>
          <span className={`material-symbols-outlined text-lg ${isLoading ? 'animate-spin' : ''}`}>{isLoading ? 'progress_activity' : 'refresh'}</span><span className="hidden sm:inline">{t("Làm mới")}</span>
        </button>}
        <button type="button"
          disabled={isVerified && !canPost}
          onClick={() => navigate('/employer/jobs/create', { state })}
          aria-label={isVerified && !canPost ? t("Hết lượt đăng") : t("Đăng tin mới")}
          className={`cc-workspace-action disabled:cursor-not-allowed disabled:opacity-60 ${canPost ? 'cc-workspace-action-primary' : ''}`}
        >
          <span className="material-symbols-outlined text-[18px]">{canPost ? 'add' : 'lock'}</span>
          <span className="hidden sm:inline">{isVerified && !canPost ? t("Hết lượt đăng") : t("Đăng tin mới")}</span>
        </button>
        <div className="flex items-center gap-1.5">
          {(isOwner || setup) && <Link to={cartPath + '?view=cart'} state={state} aria-current={isCart ? 'page' : undefined}
            aria-label={t('Giỏ hàng ({count})', { count: ids.length })} title={t('Giỏ hàng dịch vụ')}
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:bg-primary-fixed hover:text-on-primary-fixed focus-visible:outline-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary-fixed aria-[current=page]:text-on-primary-fixed">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">shopping_cart</span>
            {ids.length > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-bold leading-4 text-on-primary">{ids.length}</span>}
          </Link>}
          {isVerified ? <NotificationBell portal="Employer" /> : <PortalHeaderIcon to="/employer/dashboard/notifications"
            state={state} label={t("Thông báo")} title={t("Thông báo")} icon="notifications" />}
          <LanguageSwitcher />
          <SettingsShortcut portal="Employer" state={state} />
        </div>
        <Link to="/employer/profile" state={state} className="hidden rounded-full transition-shadow hover:ring-2 hover:ring-primary focus-visible:outline-primary min-[384px]:flex" aria-label={t("Mở hồ sơ người tuyển dụng")}>
          {memberAvatarUrl?.startsWith('https://res.cloudinary.com/')
            ? <img src={memberAvatarUrl} alt={t("Ảnh người tuyển dụng")} className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
            : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">HR</div>}
        </Link>
      </div>
    </header>
  );
};

export default DashboardHeader;
