import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { clearAuthSession, getStoredUser } from '../../../utils/auth';
import { useLanguage } from '../../../i18n/language';


const menuGroups = [
  { label: 'Tổng quan', items: [{ path: '/admin/dashboard', icon: 'space_dashboard', label: 'Bảng điều khiển' }] },
  { label: 'Tuyển dụng', items: [
    { path: '/admin/recruiting-insights', icon: 'query_stats', label: 'Insights toàn hệ thống' },
    { path: '/admin/jobs', icon: 'work_outline', label: 'Giám sát tin tuyển dụng' },
  ] },
  { label: 'Quản lý hệ thống', items: [{ path: '/admin/companies', icon: 'apartment', label: 'Doanh nghiệp' }, { path: '/admin/users', icon: 'group', label: 'Tài khoản' }, { path: '/admin/packages', icon: 'inventory_2', label: 'Gói dịch vụ' }] },
  { label: 'Tài khoản', items: [
    { path: '/admin/profile', icon: 'account_circle', label: 'Hồ sơ cá nhân' },
    { path: '/admin/settings', icon: 'settings', label: 'Cài đặt' },
  ] },
  { label: 'Nội dung', items: [{ path: '/admin/feed', icon: 'newspaper', label: 'Kiểm duyệt bản tin' }] },
  { label: 'Vận hành', items: [
    { path: '/admin/notifications', icon: 'campaign', label: 'Thông báo' },
    { path: '/admin/payment-report', icon: 'payments', label: 'Báo cáo giao dịch' },
    { path: '/admin/support', icon: 'support_agent', label: 'Hộp thư hỗ trợ' },
  ] },
];

function getAdminUser() {
  const user = getStoredUser('Admin');
  return { fullName: user?.fullName || 'Quản trị viên', email: user?.email || '' };
}

export default function AdminSidebar() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(getAdminUser);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuOpen = menuAt === location.key;
  const isUsersPage = location.pathname === '/admin/users';
  const selectedAccountGroup = new URLSearchParams(location.search).get('group') || 'all';
  const [accountsExpanded, setAccountsExpanded] = useState(isUsersPage);
  const [businessesExpanded, setBusinessesExpanded] = useState(true);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuAt(null);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);
  useEffect(() => {
    const syncUser = () => setUser(getAdminUser());
    window.addEventListener('auth-session-updated', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('auth-session-updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);
  const [wasUsersPage, setWasUsersPage] = useState(isUsersPage);
  if (wasUsersPage !== isUsersPage) {
    setWasUsersPage(isUsersPage);
    if (isUsersPage) setAccountsExpanded(true);
  }
  const initials = user.fullName.trim().split(/\s+/).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase() || 'A';

  const handleLogout = () => {
    clearAuthSession('Admin');
    navigate('/admin-secure-login', { replace: true });
  };

  const toggleAccounts = () => {
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
      setAccountsExpanded(true);
      return;
    }
    setAccountsExpanded(expanded => !expanded);
  };

  const accountGroups = [
    { group: 'all', label: 'Tất cả tài khoản' },
    { group: 'candidates', label: 'Ứng viên' },
    { group: 'companies', label: 'Doanh nghiệp' },
    { group: 'staff', label: 'Quản trị viên' },
  ];
  const companyGroups = [
    { group: 'company-owners', label: 'Chủ doanh nghiệp' },
    { group: 'company-members', label: 'Thành viên' },
  ];

  function accountLink(group: string, label: string) {
    return <Link
      key={group}
      to={group === 'all' ? '/admin/users' : `/admin/users?group=${group}`}
      aria-current={isUsersPage && group === selectedAccountGroup ? 'page' : undefined}
      className="cc-workspace-nav-link flex-1 text-xs"
    >{t(label)}</Link>;
  }

  return (
    <aside className="cc-workspace-sidebar" data-collapsed={sidebarCollapsed}>
      <div className={`cc-workspace-brand ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
        <Link to="/admin/dashboard" aria-label="CareerConnect Admin" className="flex flex-1 items-center gap-2 lg:flex-none">
          <span className="cc-workspace-mark" aria-hidden="true">C</span>
          <span className={sidebarCollapsed ? 'lg:hidden' : undefined}>CareerConnect</span>
        </Link>
        <button type="button" aria-label={t('Điều hướng quản trị')} aria-expanded={menuOpen} aria-controls="admin-workspace-navigation"
          onClick={() => { setSidebarCollapsed(false); setMenuAt(menuOpen ? null : location.key); }} className="cc-workspace-rail-button p-1.5 lg:hidden">
          <span className="material-symbols-outlined block" aria-hidden="true">{menuOpen ? 'close' : 'menu'}</span>
        </button>
      </div>
      <nav id="admin-workspace-navigation" aria-label={t('Điều hướng quản trị')} className={`cc-workspace-nav ${menuOpen ? 'block' : 'hidden'} lg:block`}>
        <div className={`hidden lg:flex ${sidebarCollapsed ? 'justify-center' : 'justify-end'}`}>
          <button type="button" onClick={() => { setSidebarCollapsed(collapsed => !collapsed); setAccountsExpanded(false); }}
            aria-label={t(sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên')}
            title={t(sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên')} className="cc-workspace-rail-button p-1.5">
            <span className="material-symbols-outlined block text-lg" aria-hidden="true">{sidebarCollapsed ? 'left_panel_open' : 'left_panel_close'}</span>
          </button>
        </div>
        {menuGroups.map(group => <section key={group.label} className={sidebarCollapsed ? 'lg:pb-2' : undefined}>
          <h2 className={`cc-workspace-nav-heading ${sidebarCollapsed ? 'lg:sr-only' : ''}`}>{t(group.label)}</h2>
          {group.items.map(item => {
            const active = location.pathname === item.path;
            const linkClass = `cc-workspace-nav-link ${sidebarCollapsed ? 'lg:justify-center' : ''}`;
            const labelClass = sidebarCollapsed ? 'flex-1 lg:hidden' : 'flex-1';
            const title = sidebarCollapsed ? t(item.label) : undefined;
            if (item.path !== '/admin/users') return <Link key={item.path} to={item.path} title={title} aria-label={title}
              aria-current={active ? 'page' : undefined} className={linkClass}>
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">{item.icon}</span>
              <span className={labelClass}>{t(item.label)}</span>
            </Link>;
            return <div key={item.path}>
              <button type="button" title={title} aria-label={t(item.label)} aria-expanded={accountsExpanded}
                onClick={toggleAccounts} data-current={active} className={`${linkClass} w-full text-left`}>
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">{item.icon}</span>
                <span className={labelClass}>{t(item.label)}</span>
                <span className={`material-symbols-outlined text-base ${sidebarCollapsed ? 'lg:hidden' : ''}`} aria-hidden="true">{accountsExpanded ? 'expand_less' : 'expand_more'}</span>
              </button>
              {accountsExpanded && <div className="cc-workspace-nav-nested ml-4 pl-1">
                {accountGroups.map(({ group: key, label }) => key === 'companies' ? <div key={key}>
                  <div className="flex items-center">
                    {accountLink(key, label)}
                    <button type="button" aria-label={t(businessesExpanded ? 'Thu gọn nhóm doanh nghiệp' : 'Mở rộng nhóm doanh nghiệp')}
                      aria-expanded={businessesExpanded} onClick={() => setBusinessesExpanded(expanded => !expanded)}
                      className="cc-workspace-rail-button shrink-0 p-1.5">
                      <span className="material-symbols-outlined block text-base" aria-hidden="true">{businessesExpanded ? 'expand_less' : 'expand_more'}</span>
                    </button>
                  </div>
                  {businessesExpanded && <div className="cc-workspace-nav-nested ml-3 pl-1">
                    {companyGroups.map(subgroup => accountLink(subgroup.group, subgroup.label))}
                  </div>}
                </div> : accountLink(key, label))}
              </div>}
            </div>;
          })}
        </section>)}
        <button type="button" onClick={handleLogout} className="cc-workspace-nav-link cc-workspace-mobile-logout mt-2 w-full">
          <span className="material-symbols-outlined text-lg" aria-hidden="true">logout</span>{t('Đăng xuất')}
        </button>
      </nav>
      <div className={`cc-workspace-sidebar-footer hidden items-center gap-2 lg:flex ${sidebarCollapsed ? 'flex-col' : ''}`}>
        <Link to="/admin/profile" title={user.fullName} className="cc-workspace-rail-button flex min-w-0 flex-1 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-[#203b55] text-xs font-semibold">{initials}</span>
          {!sidebarCollapsed && <span className="min-w-0">
            <span className="block truncate text-xs font-semibold">{user.fullName}</span>
            <span className="cc-workspace-sidebar-muted block truncate text-xs">{user.email}</span>
          </span>}
        </Link>
        <button type="button" onClick={handleLogout} title={t('Đăng xuất')} aria-label={t('Đăng xuất')} className="cc-workspace-rail-button shrink-0 p-1.5">
          <span className="material-symbols-outlined block text-lg" aria-hidden="true">logout</span>
        </button>
      </div>
    </aside>
  );
}
