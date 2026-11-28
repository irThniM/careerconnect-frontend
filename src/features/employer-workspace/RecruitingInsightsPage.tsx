import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { WorkspaceHeader, WorkspaceStatus } from './WorkspaceUi';
import { buttonClass, fieldClass, panelClass } from './workspacePresentation';
import { useWorkspaceData } from './useWorkspaceData';
import { workspacePath, type HiringReportRow } from './workspaceApi';

const applicationsPath = '/employer/dashboard/applications';
const reportsPath = '/employer/dashboard/reports';
const metrics = [
  { key: 'applications', label: 'Hồ sơ ứng tuyển', icon: 'description' },
  { key: 'pending', label: 'Chưa xử lý', icon: 'pending_actions' },
  { key: 'invitations', label: 'Lời mời đã gửi', icon: 'outgoing_mail' },
  { key: 'hired', label: 'Đã tuyển', icon: 'person_check' },
] as const;

const areas = [
  {
    icon: 'query_stats', title: 'Hiệu quả tuyển dụng', to: '/employer/dashboard/reports', action: 'Xem báo cáo tuyển dụng',
    text: 'So sánh số hồ sơ và số lời mời theo từng tin. Nếu tin có nhiều hồ sơ chưa xử lý, mở danh sách để cập nhật tiến độ.',
  },
  {
    icon: 'edit_note', title: 'Viết tin dễ tìm', to: '/employer/dashboard/jobs', action: 'Quản lý tin tuyển dụng',
    text: 'Dùng chức danh cụ thể. Nêu mức lương, địa điểm và phân biệt kỹ năng bắt buộc với kỹ năng ưu tiên.',
  },
  {
    icon: 'person_search', title: 'Tìm ứng viên chủ động', to: '/employer/dashboard/discover', action: 'Xem ứng viên phù hợp',
    text: 'Mở tin đang tuyển để xem kỹ năng khớp và phần hồ sơ chưa ghi nhận. Gửi lời mời để ứng viên tự quyết định có nộp CV hay không.',
  },
  {
    icon: 'event_available', title: 'Tổ chức phỏng vấn', to: '/employer/dashboard/interviews', action: 'Mở lịch phỏng vấn',
    text: 'Thống nhất giờ qua email hoặc Zalo, ghi lịch trong hồ sơ ứng tuyển và xem phản hồi trong lịch phỏng vấn.',
  },
  {
    icon: 'workspace_premium', title: 'Kiểm tra hạn mức', to: '/employer/dashboard/billing?view=active', action: 'Xem dịch vụ đang dùng',
    text: 'Kiểm tra lượt đăng còn lại và thời hạn gói trước khi lên kế hoạch đăng mới hoặc đăng lại.',
  },
  {
    icon: 'volunteer_activism', title: 'Giữ an toàn cho hồ sơ', to: '/employer/profile#account-security', action: 'Mở bảo mật tài khoản',
    text: 'Chỉ chia sẻ CV với người được giao tuyển dụng. Dùng tài khoản riêng và đổi mật khẩu nếu nghi ngờ bị lộ.',
  },
];

export default function RecruitingInsightsPage() {
  const { t, locale } = useLanguage();
  const [days, setDays] = useState('30');
  const state = useWorkspaceData<HiringReportRow[]>(`${workspacePath}/report?days=${days}`);
  const rows = state.data ?? [];
  const number = new Intl.NumberFormat(locale);
  const activeJobs = rows.filter(row => row.applications > 0 || row.invitations > 0)
    .sort((a, b) => (b.applications + b.invitations) - (a.applications + a.invitations) || b.id - a.id)
    .slice(0, 6);
  const max = Math.max(1, ...activeJobs.flatMap(row => [row.applications, row.invitations]));

  return <div className="space-y-6">
    <WorkspaceHeader title={t('Insights tuyển dụng')} description={t('Theo dõi hồ sơ và lời mời của doanh nghiệp theo khoảng thời gian.')}>
      <Link className={buttonClass} to={`${reportsPath}?days=${days}`}>{t('Xem báo cáo tuyển dụng')}</Link>
    </WorkspaceHeader>
    <label className="flex w-fit items-center gap-2 text-sm font-semibold">{t('Khoảng thời gian')}
      <select className={`${fieldClass} !w-auto`} value={days} onChange={event => setDays(event.target.value)}>
        {[7, 30, 90].map(value => <option key={value} value={value}>{t('{days} ngày gần đây', { days: value })}</option>)}
      </select>
    </label>
    <WorkspaceStatus {...state} />
    {state.data && <>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">{metrics.map(({ key, label, icon }) => <div key={key} className={panelClass}>
        <dt className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant">
          <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">{icon}</span>{t(label)}
        </dt>
        <dd className="mt-2 text-3xl font-bold tabular-nums">{number.format(rows.reduce((sum, row) => sum + row[key], 0))}</dd>
      </div>)}</dl>
      <section className={panelClass} aria-labelledby="insights-activity">
        <h2 id="insights-activity" className="text-lg font-bold">{t('Tin có nhiều hoạt động nhất')}</h2>
        {activeJobs.length === 0
          ? <p className="mt-2 text-sm text-on-surface-variant">{t('Chưa có hồ sơ hoặc lời mời trong khoảng này.')}</p>
          : <ul className="mt-2 divide-y divide-outline-variant">{activeJobs.map(row => <li key={row.id} className="space-y-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <Link to={`${applicationsPath}?jobId=${row.id}`} className="min-w-0 break-words font-semibold text-primary hover:underline">{row.title}</Link>
              {row.pending > 0 && <Link to={`${applicationsPath}?jobId=${row.id}&status=RECEIVED`}
                className="text-sm font-semibold text-primary hover:underline">{t('Xem hồ sơ chưa xử lý')}</Link>}
            </div>
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {[{ label: 'Hồ sơ ứng tuyển', count: row.applications, color: 'bg-primary' },
                { label: 'Lời mời đã gửi', count: row.invitations, color: 'bg-emerald-600' }].map(item => <div key={item.label}>
                <div className="mb-1 flex justify-between gap-2 text-xs text-on-surface-variant">
                  <dt>{t(item.label)}</dt><dd className="font-semibold tabular-nums">{number.format(item.count)}</dd>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.count * 100 / max}%` }} />
                </div>
              </div>)}
            </dl>
          </li>)}</ul>}
      </section>
    </>}
    <section className="space-y-3" aria-labelledby="recruiting-guide">
      <h2 id="recruiting-guide" className="text-lg font-bold">{t('Cẩm nang tuyển dụng')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {areas.map(item => <article key={item.title} className={`${panelClass} flex flex-col items-start gap-3`}>
          <span className="material-symbols-outlined rounded-lg bg-primary-fixed p-2 text-on-primary-fixed" aria-hidden="true">{item.icon}</span>
          <h3 className="font-bold">{t(item.title)}</h3>
          <p className="flex-1 text-sm leading-6 text-on-surface-variant">{t(item.text)}</p>
          <Link className={buttonClass} to={item.to}>{t(item.action)}</Link>
        </article>)}
      </div>
    </section>
  </div>;
}
