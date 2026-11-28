import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthSession } from '../../../utils/auth';
import { useLanguage } from '../../../i18n/language';

type Props = {
  companyName: string;
  companyLogoUrl?: string | null;
  setup?: boolean;
  userEmail: string;
  isVerified: boolean;
  isOwner: boolean;
  jobPostCreditsRemaining: number;
  hasUnlimitedJobPosts: boolean;
};

const root = '/employer/dashboard';
const groups = [
  { name: 'Không gian làm việc', links: [
    { label: 'Tổng quan', icon: 'space_dashboard', path: root },
    { label: 'Bản tin nghề nghiệp', icon: 'newspaper', path: root + '/feed' },
    { label: 'Insights tuyển dụng', icon: 'query_stats', path: root + '/insights' },
  ] },
  { name: 'Tuyển dụng', links: [
    { label: 'Kế hoạch tuyển dụng', icon: 'assignment', path: root + '/plans' },
    { label: 'Tin tuyển dụng', icon: 'work_outline', path: root + '/jobs' },
    { label: 'Tìm CV', icon: 'person_search', path: root + '/discover' },
    { label: 'Kết nối ứng viên', icon: 'handshake', path: root + '/discover?view=invitations' },
    { label: 'Hồ sơ ứng tuyển', icon: 'groups', path: root + '/applications' },
    { label: 'Lịch phỏng vấn', icon: 'event_available', path: root + '/interviews' },
    { label: 'Đề nghị nhận việc', icon: 'handshake', path: root + '/offers' },
    { label: 'Báo cáo tuyển dụng', icon: 'query_stats', path: root + '/reports' },
  ] },
  { name: 'Dịch vụ', links: [
    { label: 'Cửa hàng dịch vụ', icon: 'shopping_bag', path: root + '/billing', ownerOnly: true },
    { label: 'Giỏ hàng dịch vụ', icon: 'shopping_cart', path: root + '/billing?view=cart', ownerOnly: true },
    { label: 'Dịch vụ đang dùng', icon: 'workspace_premium', path: root + '/billing?view=active' },
    { label: 'Ưu đãi đang áp dụng', icon: 'sell', path: root + '/billing?view=offers', ownerOnly: true },
    { label: 'Theo dõi đơn hàng', icon: 'receipt_long', path: root + '/billing/payments', ownerOnly: true },
  ] },
  { name: 'Doanh nghiệp & tài khoản', links: [
    { label: 'Hồ sơ doanh nghiệp', icon: 'domain', path: '/employer/profile' },
    { label: 'Thành viên doanh nghiệp', icon: 'badge', path: root + '/team' },
    { label: 'Lịch sử tuyển dụng', icon: 'history', path: root + '/activity' },
    { label: 'Cài đặt', icon: 'settings', path: root + '/settings' },
    { label: 'Thông báo', icon: 'notifications', path: root + '/notifications' },
    { label: 'Hộp thư hỗ trợ', icon: 'support_agent', path: root + '/support' },
  ] },
];

export default function DashboardSidebar({ companyName, companyLogoUrl, userEmail, setup = false, isVerified, isOwner, jobPostCreditsRemaining, hasUnlimitedJobPosts }: Props) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedAt, setExpandedAt] = useState<string | null>(null);
  const expanded = expandedAt === location.key;

  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpandedAt(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded]);

  function isCurrent(path: string) {
    if (location.pathname === root + '/billing') {
      const params = new URLSearchParams(location.search);
      const view = params.get('view');
      if (view !== 'cart' && (params.get('transactionRef') || params.get('vnp_TxnRef')))
        return path === root + '/billing/payments';
      return path === root + '/billing' + (view === 'active' || view === 'offers' || view === 'cart' ? `?view=${view}` : '');
    }
    if (location.pathname === root + '/discover' || location.pathname.startsWith(root + '/jobs/') && location.pathname.endsWith('/candidates')) {
      const view = new URLSearchParams(location.search).get('view');
      return path === root + '/discover' + (view === 'invitations' ? '?view=invitations' : '');
    }
    if (location.pathname.startsWith(root + '/jobs/') || location.pathname.startsWith('/employer/jobs/'))
      return path === root + '/jobs';
    return location.pathname === path;
  }

  function logout() {
    clearAuthSession('Employer');
    navigate('/employer/login', { replace: true });
  }

  const companyInitials = companyName.replace(/^\[DEMO\]\s*/i, '').trim().split(/\s+/)
    .slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'HR';

  return <aside className="cc-workspace-sidebar">
    <div className="cc-workspace-brand">
      <Link to={root} state={setup ? location.state : undefined} replace={setup} className="flex min-w-0 flex-1 items-center gap-2">
        <span className="cc-workspace-mark" aria-hidden="true">C</span>
        <span className="truncate">CareerConnect</span>
      </Link>
      <button type="button" aria-expanded={expanded} aria-controls="employer-workspace-navigation"
        aria-label={t('Điều hướng doanh nghiệp')} onClick={() => setExpandedAt(expanded ? null : location.key)}
        className="cc-workspace-rail-button p-1.5 lg:hidden"><span className="material-symbols-outlined block" aria-hidden="true">{expanded ? 'close' : 'menu'}</span></button>
    </div>
    <div className="cc-workspace-identity hidden items-center gap-2.5 lg:flex">
      {companyLogoUrl?.startsWith('https://res.cloudinary.com/')
        ? <img src={companyLogoUrl} alt="" className="h-8 w-8 shrink-0 rounded bg-white object-contain p-1" />
        : <span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-[#203b55] text-xs font-semibold" aria-hidden="true">{companyInitials}</span>}
      <div className="min-w-0"><p title={companyName} className="truncate text-sm font-semibold">{companyName}</p>
        <p title={userEmail} className="cc-workspace-sidebar-muted truncate text-xs">{userEmail}</p></div>
    </div>
    <nav id="employer-workspace-navigation" aria-label={t('Điều hướng doanh nghiệp')}
      className={`cc-workspace-nav ${expanded ? 'block' : 'hidden'} lg:block`}>
      {groups.map(group => <section key={group.name}>
        <h2 className="cc-workspace-nav-heading">{t(group.name)}</h2>
        {group.links.filter(item => !item.ownerOnly || isOwner || !isVerified).map(item => <Link key={item.path} to={item.path}
          state={setup ? location.state : undefined} replace={setup} aria-current={isCurrent(item.path) ? 'page' : undefined}
          onClick={() => setExpandedAt(null)}
          className="cc-workspace-nav-link">
          <span className="material-symbols-outlined shrink-0 text-[19px]" aria-hidden="true">{item.icon}</span>
          <span className="min-w-0 flex-1">{t(item.label)}</span>
          {!isVerified && item.path !== root && (setup || item.path !== '/employer/profile') && <span
            className="cc-workspace-sidebar-muted material-symbols-outlined text-[15px]" title={t('Cần xác minh')} aria-hidden="true">lock</span>}
        </Link>)}
      </section>)}
      <button type="button" onClick={logout} className="cc-workspace-nav-link cc-workspace-mobile-logout mt-2 w-full">
        <span className="material-symbols-outlined text-lg" aria-hidden="true">logout</span>{t('Đăng xuất')}
      </button>
    </nav>
    <div className="cc-workspace-sidebar-footer hidden shrink-0 items-center justify-between gap-2 lg:flex">
      {isVerified && <Link to={root + '/billing?view=active'} className="cc-workspace-sidebar-muted text-xs font-semibold hover:underline">
        {hasUnlimitedJobPosts ? t('Không giới hạn lượt đăng') : t('Còn {count} lượt đăng', { count: jobPostCreditsRemaining })}
      </Link>}
      <button type="button" onClick={logout} className="cc-workspace-rail-button ml-auto px-2 py-1.5 text-xs font-semibold">{t('Đăng xuất')}</button>
    </div>
  </aside>;
}
