import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { getLoginPath, getPortalAccountType } from './utils/auth';
import { useAuthSession } from './hooks/useAuthSession';
import RequireAccount from './components/common/RequireAccount';
import { PortalTheme } from './components/common/PortalTheme';

// Layouts
import CandidateLayout from './layouts/CandidateLayout';
import EmployerLayout from './layouts/EmployerLayout';
import EmployerDashboardLayout, { EmployerDashboardAccess } from './layouts/EmployerDashboardLayout';
import AdminLayout from './layouts/AdminLayout';
import { useLanguage } from './i18n/language';


// Load each page only when its route is visited to keep the initial bundle small.
const CandidateHome = lazy(() => import('./pages/candidate/Home'));
const CareerGuide = lazy(() => import('./features/career-tools/CareerGuide'));
const SalaryLookupPage = lazy(() => import('./features/career-tools/SalaryLookupPage'));
const UnemploymentPage = lazy(() => import('./features/career-tools/UnemploymentPage'));
const CandidateLogin = lazy(() => import('./pages/candidate/CandidateLogin'));
const CandidateRegister = lazy(() => import('./pages/candidate/CandidateRegister'));
const PasswordRecoveryPage = lazy(() => import('./features/auth-recovery/pages/PasswordRecoveryPage'));
const EmailVerification = lazy(() => import('./pages/candidate/EmailVerification'));
const CandidateJobs = lazy(() => import('./pages/candidate/Jobs'));
const CandidateJobDetail = lazy(() => import('./pages/candidate/JobDetail'));
const CandidateAnalysisPage = lazy(() => import('./features/candidate-ai/CandidateAnalysisPage'));
const CandidateAiStorePage = lazy(() => import('./features/candidate-ai/CandidateAiStorePage'));
const JobComparisonPage = lazy(() => import('./features/job-comparison/pages/JobComparisonPage'));
const SavedJobsPage = lazy(() => import('./features/saved-jobs/pages/SavedJobsPage'));
const CareerFeedPage = lazy(() => import('./features/feed/pages/CareerFeedPage'));
const NotificationsPage = lazy(() => import('./features/notifications/pages/NotificationsPage'));
const PortalSettingsPage = lazy(() => import('./features/settings/PortalSettingsPage'));
const CandidateProfile = lazy(() => import('./pages/candidate/CandidateProfile'));
const CvBuilderPage = lazy(() => import('./features/cv-builder/CvBuilderPage'));
const RecommendedJobs = lazy(() => import('./pages/candidate/RecommendedJobs'));
const CandidateApplicationsPage = lazy(() => import('./features/applications/pages/CandidateApplicationsPage'));
const CandidateInvitationInboxPage = lazy(() => import('./features/invitations/pages/CandidateInvitationInboxPage'));
const EmployerCandidateSearchPage = lazy(() => import('./features/invitations/pages/EmployerCandidateSearchPage'));
const EmployerApplicationsPage = lazy(() => import('./features/applications/pages/EmployerApplicationsPage'));
const OfferWorkspacePage = lazy(() => import('./features/offers/OfferWorkspacePage'));
const CompanySubscriptionPage = lazy(() => import('./features/billing/pages/CompanySubscriptionPage'));
const CompanyPaymentsPage = lazy(() => import('./features/billing/pages/CompanyPaymentsPage'));
const EmployerHome = lazy(() => import('./pages/employer/Home'));
const EmployerDashboard = lazy(() => import('./pages/employer/Dashboard'));
const EmployerJobsPage = lazy(() => import('./pages/employer/EmployerJobsPage'));
const HiringPlansPage = lazy(() => import('./features/employer-workspace/HiringPlansPage'));
const RecruitingInsightsPage = lazy(() => import('./features/employer-workspace/RecruitingInsightsPage'));
const EmployerSupportPage = lazy(() => import('./features/employer-workspace/EmployerSupportPage'));
const HiringCalendarPage = lazy(() => import('./features/employer-workspace/HiringOperationsPages').then(module => ({ default: module.HiringCalendarPage })));
const HiringReportPage = lazy(() => import('./features/employer-workspace/HiringOperationsPages').then(module => ({ default: module.HiringReportPage })));
const HiringActivityPage = lazy(() => import('./features/employer-workspace/HiringOperationsPages').then(module => ({ default: module.HiringActivityPage })));
const HiringTeamPage = lazy(() => import('./features/employer-workspace/HiringOperationsPages').then(module => ({ default: module.HiringTeamPage })));
const CandidateDiscoveryHub = lazy(() => import('./features/employer-workspace/HiringOperationsPages').then(module => ({ default: module.CandidateDiscoveryHub })));
const EmployerLogin = lazy(() => import('./pages/employer/EmployerLogin'));
const EmployerRegister = lazy(() => import('./pages/employer/EmployerRegister'));
const CompanyProfile = lazy(() => import('./pages/employer/CompanyProfile'));
const CreateJobPage = lazy(() => import('./pages/employer/CreateJobPage'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminRecruitingInsights = lazy(() => import('./features/admin-recruiting/AdminRecruitingInsights'));
const AdminJobMonitor = lazy(() => import('./features/admin-recruiting/AdminJobMonitor'));
const AdminPaymentReport = lazy(() => import('./pages/admin/AdminPaymentReport'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminCompaniesPage = lazy(() => import('./pages/admin/AdminCompaniesPage'));
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'));
const AdminPackagesPage = lazy(() => import('./pages/admin/AdminPackagesPage'));

function AuthSessionEvents() {
  const navigate = useNavigate();

  useEffect(() => {
    const onExpired = (event: Event) => {
      const { accountType } = (event as CustomEvent<{ accountType: string | null }>).detail;
      if (accountType !== getPortalAccountType()) return;
      toast.error('Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
      navigate(getLoginPath(accountType), { replace: true });
    };
    window.addEventListener('auth-session-expired', onExpired);
    return () => window.removeEventListener('auth-session-expired', onExpired);
  }, [navigate]);

  return null;
}

function PortalRoutes() {
  const { t } = useLanguage();
  const location = useLocation();
  const portal = getPortalAccountType(location.pathname);
  const session = useAuthSession(portal);

  return (
    <>
      <PortalTheme portal={portal} />
      <Suspense fallback={<div className="px-6 py-12 text-center text-on-surface-variant">{t("Đang tải trang...")}</div>}>
      <Routes key={session.sessionKey}>
        <Route path="/admin-secure-login" element={<AdminLoginPage />} />
        <Route element={<RequireAccount accountType="Admin" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="recruiting-insights" element={<AdminRecruitingInsights />} />
            <Route path="jobs" element={<AdminJobMonitor />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="companies" element={<AdminCompaniesPage />} />
            <Route path="packages" element={<AdminPackagesPage />} />
            <Route path="payment-report" element={<AdminPaymentReport />} />
            <Route path="support" element={<EmployerSupportPage admin />} />
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="feed" element={<CareerFeedPage portal="Admin" />} />
            <Route path="notifications" element={<NotificationsPage portal="Admin" />} />
            <Route path="settings" element={<PortalSettingsPage portal="Admin" />} />
          </Route>
        </Route>

        <Route path="/login" element={<CandidateLogin />} />
        <Route path="/forgot-password" element={<PasswordRecoveryPage key="candidate-recovery" />} />
        <Route path="/reset-password" element={<PasswordRecoveryPage key="candidate-reset" reset />} />
        <Route path="/register" element={<CandidateRegister />} />
        <Route path="/verify-email" element={<EmailVerification />} />
        <Route path="/" element={<CandidateLayout />}>
          <Route index element={<CandidateHome />} />
          <Route path="cam-nang/:slug?" element={<CareerGuide />} />
          <Route path="cong-cu/tra-cuu-luong" element={<SalaryLookupPage />} />
          <Route path="cong-cu/bao-hiem-that-nghiep" element={<UnemploymentPage />} />
          <Route path="jobs" element={<CandidateJobs />} />
          <Route path="jobs/compare" element={<JobComparisonPage />} />
          <Route path="jobs/saved" element={<SavedJobsPage />} />
          <Route path="feed" element={<CareerFeedPage />} />
          <Route path="jobs/:jobId" element={<CandidateJobDetail />} />
          <Route element={<RequireAccount accountType="Candidate" />}>
            <Route path="jobs/recommended" element={<RecommendedJobs />} />
            <Route path="jobs/:jobId/analysis" element={<CandidateAnalysisPage />} />
            <Route path="profile" element={<CandidateProfile />} />
            <Route path="profile/ai-credits" element={<CandidateAiStorePage />} />
            <Route path="profile/cv-builder" element={<CvBuilderPage />} />
            <Route path="applications" element={<CandidateApplicationsPage />} />
            <Route path="invitations" element={<CandidateInvitationInboxPage />} />
            <Route path="offers" element={<OfferWorkspacePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<PortalSettingsPage portal="Candidate" />} />
          </Route>
        </Route>

        <Route path="/employer/login" element={<EmployerLogin />} />
        <Route path="/employer/forgot-password" element={<PasswordRecoveryPage key="employer-recovery" employer />} />
        <Route path="/employer/reset-password" element={<PasswordRecoveryPage key="employer-reset" employer reset />} />
        <Route path="/employer/register" element={<EmployerRegister />} />
        <Route path="/employer/onboarding" element={<Navigate to="/employer/dashboard" state={location.state} replace />} />
        <Route path="/employer" element={<EmployerLayout />}>
          <Route index element={<EmployerHome />} />
        </Route>
        <Route element={<EmployerDashboardAccess setup={<EmployerRegister googleSetup />} />}>
          <Route element={<EmployerDashboardLayout />}>
            <Route path="/employer/dashboard" element={<EmployerDashboard />} />
            <Route path="/employer/dashboard/jobs" element={<EmployerJobsPage />} />
            <Route path="/employer/dashboard/plans" element={<HiringPlansPage />} />
            <Route path="/employer/dashboard/reports" element={<HiringReportPage />} />
            <Route path="/employer/dashboard/discover" element={<CandidateDiscoveryHub />} />
            <Route path="/employer/dashboard/interviews" element={<HiringCalendarPage />} />
            <Route path="/employer/dashboard/activity" element={<HiringActivityPage />} />
            <Route path="/employer/dashboard/team" element={<HiringTeamPage />} />
            <Route path="/employer/dashboard/insights" element={<RecruitingInsightsPage />} />
            <Route path="/employer/dashboard/support" element={<EmployerSupportPage />} />
            <Route path="/employer/dashboard/applications" element={<EmployerApplicationsPage />} />
            <Route path="/employer/dashboard/offers" element={<OfferWorkspacePage employer />} />
            <Route path="/employer/dashboard/jobs/:jobId/candidates" element={<EmployerCandidateSearchPage />} />
            <Route path="/employer/dashboard/billing" element={<CompanySubscriptionPage />} />
            <Route path="/employer/dashboard/billing/payments" element={<CompanyPaymentsPage />} />
            <Route path="/employer/dashboard/feed" element={<CareerFeedPage portal="Employer" />} />
            <Route path="/employer/dashboard/notifications" element={<NotificationsPage portal="Employer" />} />
            <Route path="/employer/dashboard/settings" element={<PortalSettingsPage portal="Employer" />} />
            <Route path="/employer/profile" element={<CompanyProfile />} />
            <Route path="/employer/jobs/create" element={<CreateJobPage />} />
            <Route path="/employer/jobs/:jobId/edit" element={<CreateJobPage />} />
            <Route path="/employer/jobs/:jobId/repost" element={<CreateJobPage mode="repost" />} />
          </Route>
        </Route>
        <Route path="*" element={
          <main className="mx-auto max-w-2xl px-5 py-16 text-on-surface">
            <h1 className="text-2xl font-bold">{t("Không tìm thấy trang")}</h1>
            <Link to={portal === 'Admin' ? '/admin/dashboard' : portal === 'Employer' ? '/employer' : '/'}
              className="mt-5 inline-block rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:underline">
              {t("Về trang chủ")}
            </Link>
          </main>
        } />
      </Routes>
      </Suspense>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthSessionEvents />

      <Toaster
              position="top-right"
              toastOptions={{
                success: {
                  style: { background: '#ECFDF5', color: '#047857', border: '1px solid #34D399' },
                  iconTheme: { primary: '#059669', secondary: '#ECFDF5' },
                },
                error: {
                  style: { background: '#ffdad6', color: '#93000a', border: '1px solid #ba1a1a' },
                  iconTheme: { primary: '#ba1a1a', secondary: '#ffdad6' },
                },
              }}
            />

      <PortalRoutes />


    </BrowserRouter>
  );
}

export default App;
