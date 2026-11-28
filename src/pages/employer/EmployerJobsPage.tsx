import DashboardMainContent from '../../components/employer/dashboard/DashboardMainContent';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';

export default function EmployerJobsPage() {
  const { dashboard, isLoading, error, refresh } = useEmployerDashboard();
  return <div className="space-y-5">
    <DashboardMainContent dashboard={dashboard} isVerified={dashboard?.companyVerified === true}
      isLoading={isLoading} error={error} onRetry={refresh} />
  </div>;
}
