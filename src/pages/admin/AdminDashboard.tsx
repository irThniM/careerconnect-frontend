import { useEffect, useState } from 'react';
import { getAdminCompanies, getAdminDashboardStats, getAdminJobActivity, getAdminUsers, type AdminCompany, type AdminDashboardStats, type AdminJobActivity, type AdminUser } from '../../api/admin';
import DashboardMainContent from '../../components/admin/dashboard/DashboardMainContent';
import { exportAdminReport } from '../../utils/adminReportExport';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [jobs, setJobs] = useState<AdminJobActivity[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [jobActivityError, setJobActivityError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getAdminDashboardStats(signal), getAdminUsers(signal), getAdminCompanies(signal)])
      .then(([nextStats, nextUsers, nextCompanies]) => {
        if (signal.aborted) return;
        setStats(nextStats);
        setUsers(nextUsers);
        setCompanies(nextCompanies);
        setError('');
      })
      .catch((requestError: unknown) => {
        if (!signal.aborted) setError(requestError instanceof Error ? requestError.message : 'Không tải được dữ liệu quản trị.');
      })
      .finally(() => { if (!signal.aborted) setIsLoading(false); });
    getAdminJobActivity(signal)
      .then((nextJobs) => { if (!signal.aborted) setJobs(nextJobs); })
      .catch((requestError: unknown) => {
        if (!signal.aborted) setJobActivityError(requestError instanceof Error ? requestError.message : 'Không tải được dữ liệu tin tuyển dụng.');
      })
      .finally(() => { if (!signal.aborted) setIsLoadingJobs(false); });
    return () => controller.abort();
  }, [refreshKey]);

  function refresh() {
    setIsLoading(true);
    setIsLoadingJobs(true);
    setError('');
    setJobActivityError('');
    setJobs([]);
    setRefreshKey(current => current + 1);
  }

  return <DashboardMainContent stats={stats} users={users} companies={companies} jobs={jobs} isLoadingJobs={isLoadingJobs} jobActivityError={jobActivityError} isLoading={isLoading} error={error} refreshKey={refreshKey} onRefresh={refresh} onExport={(kind) => exportAdminReport(kind, users, companies)}/>;
}
