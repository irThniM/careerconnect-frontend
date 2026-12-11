import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { getEmployerDashboard, type EmployerDashboard } from '../api/employer';
import DashboardOutlet from '../components/common/DashboardOutlet';
import RequireAccount from '../components/common/RequireAccount';
import DashboardHeader from '../components/employer/dashboard/DashboardHeader';
import DashboardSidebar from '../components/employer/dashboard/DashboardSidebar';
import EmployerVerificationPanel from '../components/employer/dashboard/EmployerVerificationPanel';
import { useAuthSession } from '../hooks/useAuthSession';
import { useLanguage } from '../i18n/language';
import type { EmployerOnboardingState } from '../pages/employer/EmployerRegister';
import { EmployerDashboardContext } from './employerDashboardContext';

function EmployerDashboardFrame({ sidebar, header, children }: { sidebar: ReactNode; header: ReactNode; children?: ReactNode }) {
  return <div className="cc-workspace flex h-dvh flex-col overflow-hidden lg:flex-row">
    {sidebar}
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {header}
      <DashboardOutlet className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 xl:px-8">{children}</DashboardOutlet>
    </div>
  </div>;
}

export function EmployerDashboardAccess({ setup }: { setup: ReactNode }) {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuthSession('Employer');
  const isOverview = useMatch('/employer/dashboard') !== null;
  const onboarding = useLocation().state as EmployerOnboardingState | null;
  if (isAuthenticated || (!onboarding?.token && !onboarding?.joinedCompanyName)) {
    return <RequireAccount accountType="Employer" />;
  }
  return <EmployerDashboardFrame
    sidebar={<DashboardSidebar setup companyName={onboarding.fullName || t('Doanh nghiệp của bạn')} userEmail={onboarding.email ?? ''}
      isVerified={false} isOwner={false} jobPostCreditsRemaining={0} hasUnlimitedJobPosts={false} />}
    header={<DashboardHeader setup isVerified={false} canPost={false} isLoading={false} />}
  >
    <div className="space-y-5">
      <EmployerVerificationPanel stage={onboarding.joinedCompanyName ? 'pending' : 'setup'} companyName={onboarding.joinedCompanyName}
        showAction={!isOverview || Boolean(onboarding.joinedCompanyName)} />
      {isOverview && !onboarding.joinedCompanyName && setup}
    </div>
  </EmployerDashboardFrame>;
}

export default function EmployerDashboardLayout() {
  const { user } = useAuthSession('Employer');
  const onProfile = useMatch('/employer/profile') !== null;
  const { t } = useLanguage();
  const [dashboard, setDashboard] = useState<EmployerDashboard | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const isOverview = useMatch('/employer/dashboard') !== null;
  const wasOverview = useRef(isOverview);
  const refresh = useCallback(() => {
    setIsLoading(true);
    setError('');
    setRefreshKey(key => key + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getEmployerDashboard(controller.signal)
      .then(data => { if (!controller.signal.aborted) setDashboard(data); })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Không thể tải bảng điều khiển doanh nghiệp.');
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const returnedToOverview = isOverview && !wasOverview.current;
    wasOverview.current = isOverview;
    // Refresh data such as quotas after leaving billing, while keeping the shell mounted.
    if (returnedToOverview) setRefreshKey(key => key + 1);
  }, [isOverview]);

  const isVerified = dashboard?.companyVerified === true;
  const needsVerification = !isOverview && !onProfile && !isVerified;
  const verificationStage = dashboard?.companyStatus === 'BANNED' ? 'restricted' : dashboard?.memberRole === 'OWNER' ? 'company' : 'member';
  const remaining = dashboard?.jobPostCreditsRemaining ?? 0;
  const unlimited = dashboard?.hasUnlimitedJobPosts ?? false;

  return (
    <EmployerDashboardContext.Provider value={{ dashboard, error, isLoading, refreshKey, refresh }}>
      <EmployerDashboardFrame
        sidebar={<DashboardSidebar companyName={dashboard?.companyName || (isLoading ? 'Đang tải…' : 'Doanh nghiệp của bạn')}
          companyLogoUrl={dashboard?.companyLogoUrl} userEmail={user?.email || ''} isVerified={isVerified}
          isOwner={dashboard?.memberRole === 'OWNER'} jobPostCreditsRemaining={remaining} hasUnlimitedJobPosts={unlimited} />}
        header={<DashboardHeader memberAvatarUrl={dashboard?.memberAvatarUrl} isVerified={isVerified} isOwner={dashboard?.memberRole === 'OWNER'}
          canPost={isVerified && (unlimited || remaining > 0)} isLoading={isLoading} onRefresh={refresh} />}
      >
        {needsVerification ? (isLoading
          ? <p role="status" className="text-sm text-on-surface-variant">{t('Đang kiểm tra trạng thái xác thực…')}</p>
          : error
            ? <div className="space-y-3"><p role="alert">{t(error)}</p><button type="button" onClick={refresh} className="font-semibold text-primary underline">{t('Thử lại')}</button></div>
            : <EmployerVerificationPanel stage={verificationStage} />) : undefined}
      </EmployerDashboardFrame>
    </EmployerDashboardContext.Provider>
  );
}
