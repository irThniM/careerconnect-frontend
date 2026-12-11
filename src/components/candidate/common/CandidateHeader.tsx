import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthSession, getStoredUser, isAuthenticatedAs } from '../../../utils/auth';
import { apiFetch } from '../../../api/client';
import CandidateNavigation from './CandidateNavigation';
import CandidateAvatarImage from '../profile/CandidateAvatarImage';
import { PortalHeaderIcon, SettingsShortcut } from '../../common/PortalHeaderIcon';
import LanguageSwitcher from '../../../i18n/LanguageSwitcher';
import NotificationBell from '../../../features/notifications/NotificationBell';
import { CANDIDATE_PROFILE_UPDATED, getCandidateProfileSessionKey, publishCandidateDisplay, readCandidateDisplay } from '../../../utils/candidateProfileSession';
import { useLanguage } from '../../../i18n/language';


const CandidateHeader: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSignedIn, setIsSignedIn] = useState(() => isAuthenticatedAs('Candidate'));
  const [displayName, setDisplayName] = useState(() => getStoredUser('Candidate')?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => readCandidateDisplay()?.avatarUrl ?? null);
  const [profileSessionKey, setProfileSessionKey] = useState(getCandidateProfileSessionKey);

  useEffect(() => {
    const refreshSessionDisplay = () => {
      setIsSignedIn(isAuthenticatedAs('Candidate'));
      const display = readCandidateDisplay();
      setDisplayName(display?.fullName ?? getStoredUser('Candidate')?.fullName ?? '');
      setAvatarUrl(display?.avatarUrl ?? null);
      setProfileSessionKey(getCandidateProfileSessionKey());
    };

    window.addEventListener('auth-session-updated', refreshSessionDisplay);
    window.addEventListener(CANDIDATE_PROFILE_UPDATED, refreshSessionDisplay);
    window.addEventListener('storage', refreshSessionDisplay);
    return () => {
      window.removeEventListener('auth-session-updated', refreshSessionDisplay);
      window.removeEventListener(CANDIDATE_PROFILE_UPDATED, refreshSessionDisplay);
      window.removeEventListener('storage', refreshSessionDisplay);
    };
  }, []);

  useEffect(() => {
    if (!profileSessionKey) return;
    let active = true;
    const controller = new AbortController();
    apiFetch('CandidateProfile/me', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const profile = await response.json() as { fullName?: unknown; avatarUrl?: unknown; updatedAt?: unknown };
        if (active && getCandidateProfileSessionKey() === profileSessionKey && typeof profile.fullName === 'string'
          && typeof profile.updatedAt === 'string' && (profile.avatarUrl == null || typeof profile.avatarUrl === 'string')) {
          publishCandidateDisplay(profileSessionKey, { fullName: profile.fullName, avatarUrl: profile.avatarUrl as string | null, updatedAt: profile.updatedAt });
        }
      })
      .catch(() => { /* Keep initials and existing display information when the profile is unavailable. */ });
    return () => { active = false; controller.abort(); };
  }, [profileSessionKey]);

  const handleLogout = () => {
    clearAuthSession('Candidate');
    setIsSignedIn(false);
    setDisplayName('');
    setAvatarUrl(null);
    navigate('/login');
  };

  return (
    <header className="cc-candidate-header sticky top-0 z-50 shrink-0 border-b border-outline-variant bg-surface">
      <div className="cc-site-width grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:gap-x-6">
        <Link to="/" aria-label={t("Trang chủ CareerConnect")} className="col-start-1 row-start-1 flex h-16 min-w-0 items-center gap-2 rounded-lg text-primary transition-colors hover:text-on-surface focus-visible:outline-primary">
          <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary text-sm font-bold text-on-primary min-[24rem]:max-sm:hidden">C</span>
          <span className="hidden truncate text-[13px] font-bold tracking-tight text-on-surface min-[24rem]:inline sm:text-lg">CareerConnect</span>
        </Link>

        <CandidateNavigation key={location.key} signedIn={isSignedIn} />

        <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1.5 sm:gap-2 xl:col-start-3">
          {isSignedIn ? <>
            <Link to="/profile" aria-label={t("Mở hồ sơ ứng viên")} title={t("Hồ sơ của tôi")}
              className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-1 text-on-surface transition-colors hover:bg-surface-container-high focus-visible:outline-primary">
              <CandidateAvatarImage url={avatarUrl} name={displayName} className="h-8 w-8 shrink-0 rounded-full text-sm shadow-sm" />
              <span className="hidden max-w-24 truncate text-sm font-semibold md:inline">{displayName}</span>
            </Link>
            <div className="hidden sm:block">
              <PortalHeaderIcon to="/profile/ai-credits?view=cart" label={t("Giỏ hàng CV")} title={t("Giỏ hàng CV")} icon="shopping_cart" />
            </div>
            <NotificationBell portal="Candidate" />
            <LanguageSwitcher />
            <SettingsShortcut portal="Candidate" />
            <button type="button" onClick={handleLogout} title={t("Đăng xuất")} aria-label={t("Đăng xuất")}
              className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border border-outline-variant px-1.5 sm:px-2.5 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container focus-visible:outline-primary">
              <span className="material-symbols-outlined text-base" aria-hidden="true">logout</span>
              <span className="hidden 2xl:inline">{t("Đăng xuất")}</span>
            </button>
          </> : <>
            <LanguageSwitcher />
            <Link to="/employer" className="hidden items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-high md:inline-flex">
              {t("Dành cho NTD")}
              <span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span>
            </Link>
            <Link to="/login" className="whitespace-nowrap rounded-lg px-2 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">{t("Đăng nhập")}</Link>
            <Link to="/register" className="whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-container hover:text-on-primary-container">{t("Đăng ký")}</Link>
          </>}
        </div>
      </div>
    </header>
  );
};

export default CandidateHeader;
