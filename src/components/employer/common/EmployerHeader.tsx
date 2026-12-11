import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthSession } from '../../../hooks/useAuthSession';
import { clearAuthSession } from '../../../utils/auth';
import { useLanguage } from '../../../i18n/language';
import LanguageSwitcher from '../../../i18n/LanguageSwitcher';

export default function EmployerHeader() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuthSession('Employer');
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest text-on-surface">
    <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-8 lg:px-12">
      <Link to="/employer" className="text-base font-bold tracking-tight sm:text-xl">CareerConnect</Link>
      <nav aria-label={t('Nhà tuyển dụng')} className="flex items-center gap-2 text-sm font-semibold sm:gap-5">
        <Link to="/" aria-label={t('Quay lại trang ứng viên')} title={t('Quay lại trang ứng viên')} className="flex items-center gap-1 text-on-surface-variant hover:text-primary hover:underline">
          <span className="material-symbols-outlined text-base" aria-hidden="true">work</span>
          <span className="hidden sm:inline">{t('Tìm việc')}</span>
        </Link>
        <LanguageSwitcher />
        {isAuthenticated ? <>
          <Link to="/employer/dashboard" aria-label={t('Dashboard doanh nghiệp')} className="inline-flex items-center text-primary hover:underline">
            <span className="material-symbols-outlined sm:hidden" aria-hidden="true">dashboard</span>
            <span className="hidden sm:inline">{t('Mở trang quản lý')}</span>
          </Link>
          <button type="button" aria-label={t('Đăng xuất')} title={t('Đăng xuất')} className="inline-flex items-center hover:text-primary hover:underline"
            onClick={() => { clearAuthSession('Employer'); navigate('/employer/login', { replace: true }); }}>
            <span className="material-symbols-outlined sm:hidden" aria-hidden="true">logout</span>
            <span className="hidden sm:inline">{t('Đăng xuất')}</span>
          </button>
        </> : pathname !== '/employer/login' && <Link to="/employer/login" className="whitespace-nowrap text-primary hover:underline">{t('Đăng nhập')}</Link>}
      </nav>
    </div>
  </header>;
}
