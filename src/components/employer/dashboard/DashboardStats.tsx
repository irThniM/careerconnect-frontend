import React from 'react';
import type { EmployerDashboard } from '../../../api/employer';
import { useLanguage } from '../../../i18n/language';
import { isArchivedJob } from '../../../utils/jobPublication';
import DashboardMetric from '../../common/DashboardMetric';

interface Props {
  dashboard: EmployerDashboard | null;
  isVerified: boolean;
  isLoading: boolean;
}

const DashboardStats: React.FC<Props> = ({ dashboard, isVerified, isLoading }) => {
  const { t, locale } = useLanguage();
  const number = new Intl.NumberFormat(locale);
  const archivedCount = dashboard
    ? dashboard.expiredJobs !== undefined && dashboard.closedJobs !== undefined
      ? dashboard.expiredJobs + dashboard.closedJobs
      : dashboard.recentJobs.filter(isArchivedJob).length
    : undefined;
  const stats = [
    { label: 'Tổng tin đã đăng', value: dashboard?.totalJobs, icon: 'work_history', note: 'Tất cả trạng thái' },
    { label: 'Tin đang tuyển', value: dashboard?.openJobs, icon: 'campaign', note: 'Đang hiển thị công khai' },
    { label: 'Tin lưu trữ', value: archivedCount, icon: 'inventory_2', note: 'Hết hạn hoặc đã ngừng nhận hồ sơ' },
    { label: 'Lượt đăng còn lại', value: dashboard?.hasUnlimitedJobPosts ? '∞' : dashboard?.jobPostCreditsRemaining, icon: 'post_add', note: isVerified ? 'Theo hạn mức hiện tại' : 'Xác minh công ty để đăng tin' },
  ];

  return (
    <div className="cc-workspace-panel cc-workspace-metrics">
      {stats.map(stat => <DashboardMetric key={stat.label} title={t(stat.label)} icon={stat.icon} footnote={t(stat.note)}
        value={isLoading ? '…' : typeof stat.value === 'number' ? number.format(stat.value) : stat.value ?? '—'} />)}
    </div>
  );
};

export default DashboardStats;
