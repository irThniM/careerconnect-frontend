import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { downloadCsv } from '../../utils/downloadCsv';
import { WorkspaceHeader, WorkspaceStatus } from '../employer-workspace/WorkspaceUi';
import { buttonClass, fieldClass, panelClass } from '../employer-workspace/workspacePresentation';
import { useWorkspaceData } from '../employer-workspace/useWorkspaceData';

const metrics = [
  { key: 'publishedJobs', label: 'Tin tuyển dụng mới', icon: 'work_outline' },
  { key: 'directApplications', label: 'Hồ sơ nộp trực tiếp', icon: 'description' },
  { key: 'invitedApplications', label: 'Hồ sơ nộp qua lời mời', icon: 'how_to_reg' },
  { key: 'sentInvitations', label: 'Lời mời đã gửi', icon: 'mail' },
  { key: 'acceptedInvitations', label: 'Lời mời đã được chấp nhận', icon: 'mark_email_read' },
  { key: 'proposedInterviews', label: 'Lịch phỏng vấn đã tạo', icon: 'event' },
  { key: 'confirmedInterviews', label: 'Lịch đã xác nhận', icon: 'event_available' },
  { key: 'hiredApplications', label: 'Đã tuyển', icon: 'person_check' },
] as const;

type RecruitingInsights = Record<(typeof metrics)[number]['key'], number> & {
  companiesToVerify: number;
  supportToAnswer: number;
};

export default function AdminRecruitingInsights() {
  const { t, locale } = useLanguage();
  const [params, setParams] = useSearchParams();
  const requestedDays = params.get('days');
  const days = requestedDays === '7' || requestedDays === '90' ? requestedDays : '30';
  const state = useWorkspaceData<RecruitingInsights>(`admin/recruiting/insights?days=${days}`);
  const data = state.data;
  const format = new Intl.NumberFormat(locale);
  const percentage = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const totalApplications = data ? data.directApplications + data.invitedApplications : 0;

  return <section className="space-y-5">
    <WorkspaceHeader title={t('Insights toàn hệ thống')}
      description={t('Theo dõi hoạt động tuyển dụng, từ tin mới và lời mời đến hồ sơ, phỏng vấn và kết quả tuyển.')}>
      <button type="button" className={buttonClass} disabled={!data} onClick={() => {
        if (data) downloadCsv(`careerconnect-recruiting-${days}d`, [
          [t('Chỉ số'), t('Số lượng')],
          ...metrics.map(metric => [t(metric.label), data[metric.key]]),
        ]);
      }}>{t('Xuất CSV')}</button>
    </WorkspaceHeader>

    <label className="flex w-fit items-center gap-2 text-sm font-semibold">{t('Khoảng thời gian')}
      <select className={`${fieldClass} !w-auto`} value={days} onChange={event => setParams({ days: event.target.value })}>
        {[7, 30, 90].map(value => <option key={value} value={value}>{t('{days} ngày gần đây', { days: value })}</option>)}
      </select>
    </label>

    <WorkspaceStatus {...state} />
    {data && <>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ key, label, icon }) => <div key={key} className={panelClass}>
          <dt className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant">
            <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">{icon}</span>{t(label)}
          </dt>
          <dd className="mt-2 text-3xl font-bold tabular-nums">{format.format(data[key])}</dd>
        </div>)}
      </dl>
      <p className="text-sm text-on-surface-variant">{t('Lời mời và lịch phỏng vấn được tính theo ngày tạo. Trạng thái phản ánh dữ liệu lúc xem báo cáo.')}</p>
      {totalApplications > 0 && <section className={panelClass} aria-labelledby="admin-application-sources">
        <h2 id="admin-application-sources" className="text-lg font-bold">{t('Nguồn hồ sơ ứng tuyển')}</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {[
            { label: 'Hồ sơ nộp trực tiếp', count: data.directApplications, bar: 'bg-primary' },
            { label: 'Hồ sơ nộp qua lời mời', count: data.invitedApplications, bar: 'bg-emerald-600' },
          ].map(item => <div key={item.label}>
            <div className="mb-1 flex flex-wrap justify-between gap-1 text-sm">
              <dt>{t(item.label)}</dt>
              <dd className="font-semibold tabular-nums">{format.format(item.count)} · {percentage.format(item.count / totalApplications)}</dd>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
              <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${100 * item.count / totalApplications}%` }} />
            </div>
          </div>)}
        </dl>
      </section>}
      <section className={panelClass} aria-labelledby="admin-recruiting-queue">
        <h2 id="admin-recruiting-queue" className="text-lg font-bold">{t('Việc cần xử lý')}</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link className={buttonClass + ' justify-between'} to="/admin/companies?status=PENDING">
            {t('Doanh nghiệp chờ xác minh')} <strong>{format.format(data.companiesToVerify)}</strong>
          </Link>
          <Link className={buttonClass + ' justify-between'} to="/admin/support?unanswered=1">
            {t('Yêu cầu hỗ trợ chưa trả lời')} <strong>{format.format(data.supportToAnswer)}</strong>
          </Link>
        </div>
      </section>
    </>}
    <Link className={buttonClass} to="/admin/jobs">{t('Giám sát tin tuyển dụng')}</Link>
  </section>;
}
