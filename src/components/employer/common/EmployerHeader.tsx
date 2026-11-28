import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthSession } from '../../../hooks/useAuthSession';
import { clearAuthSession } from '../../../utils/auth';
import { useLanguage } from '../../../i18n/language';
import LanguageSwitcher from '../../../i18n/LanguageSwitcher';


const EmployerHeader: React.FC = () => {
  const { t } = useLanguage();
  const { isAuthenticated: authenticated } = useAuthSession('Employer');
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="h-16 max-w-[1280px] mx-auto px-gutter-mobile lg:px-gutter-desktop flex items-center justify-between">
        <div className="flex items-center gap-space-lg">
          <Link to="/employer" className="flex items-center gap-space-sm">
            <span className="font-headline-md text-headline-md text-primary font-bold">CareerConnect</span>
            <span className="hidden rounded bg-primary-fixed px-2 py-0.5 font-tag-chip text-tag-chip font-bold uppercase text-primary md:inline">Employer</span>
          </Link>
        </div>
        <div className="flex items-center gap-1 sm:gap-space-md">
          <LanguageSwitcher />
          {authenticated && (
            <Link
              to="/employer/dashboard" aria-label={t("Dashboard doanh nghiệp")}
              className="inline-flex items-center gap-1 font-metadata-label text-metadata-label font-semibold text-primary px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">dashboard</span>
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          )}
          <Link 
            to="/" aria-label={t("Quay lại trang ứng viên")}
            className="inline-flex items-center gap-1 font-metadata-label text-metadata-label font-semibold text-primary px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span> 
            <span className="hidden sm:inline">{t("Quay lại trang ứng viên")}</span>
          </Link>
          {!authenticated && (
            <Link to="/employer/login" className="hidden sm:inline-block font-body-regular text-body-regular text-primary font-semibold hover:underline">
              {t("Đăng nhập")}
            </Link>
          )}
          {authenticated && <button type="button" onClick={() => {
            clearAuthSession('Employer');
            navigate('/employer/login', { replace: true });
          }} aria-label={t("Đăng xuất")} className="rounded-lg px-2 py-2 text-sm font-semibold text-on-surface-variant hover:bg-error-container hover:text-on-error-container"><span className="material-symbols-outlined sm:hidden" aria-hidden="true">logout</span><span className="hidden sm:inline">{t("Đăng xuất")}</span></button>}
        </div>
      </div>
    </header>
  );
};

export default EmployerHeader;
