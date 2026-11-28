import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';
import { getJobPublicationStatus } from '../../utils/jobPublication';
import { downloadCsv } from '../../utils/downloadCsv';
import { interviewStatusLabel } from '../applications/interviewPresentation';
import { WorkspaceHeader, WorkspaceStatus } from './WorkspaceUi';
import { panelClass, buttonClass, fieldClass } from './workspacePresentation';
import { applicationStatuses } from '../applications/applicationPresentation';
import { useWorkspaceData } from './useWorkspaceData';
import { workspacePath, workspaceRequest, type CompanyTeam, type CalendarInterview, type HiringActivity, type HiringReportRow, type TeamMember } from './workspaceApi';

const jobsPath = '/employer/dashboard/jobs';
const applicationsPath = '/employer/dashboard/applications';
const reportColumns = ['Hồ sơ ứng tuyển', 'Chưa xử lý', 'Đã xác nhận phỏng vấn', 'Đã tuyển', 'Lời mời đã gửi', 'Đã nộp CV qua lời mời'];
const reportValues = (row: HiringReportRow) => [row.applications, row.pending, row.interviewed, row.hired, row.invitations, row.accepted];

export function HiringReportPage() {
  const { t, locale } = useLanguage();
  const [params, setParams] = useSearchParams();
  const requestedDays = params.get('days');
  const days = requestedDays === '7' || requestedDays === '90' ? requestedDays : '30';
  const state = useWorkspaceData<HiringReportRow[]>(`${workspacePath}/report?days=${days}`);
  const rows = state.data ?? [];
  const totals = rows.reduce((sum, row) => reportValues(row).map((value, index) => value + sum[index]), [0, 0, 0, 0, 0, 0]);
  const number = new Intl.NumberFormat(locale);

  return <div className="space-y-5">
    <WorkspaceHeader title={t('Báo cáo tuyển dụng')} description={t('Thống kê theo thời điểm nộp hồ sơ và gửi lời mời trong khoảng đã chọn. Trạng thái được tính tại thời điểm xem.')}>
      <button className={buttonClass} disabled={!rows.length} onClick={() => downloadCsv('careerconnect-tuyen-dung', [
        [t('Tin tuyển dụng'), ...reportColumns.map(column => t(column))],
        ...rows.map(row => [row.title, ...reportValues(row)]),
      ])}>{t('Xuất CSV')}</button>
    </WorkspaceHeader>
    <label className="flex w-fit items-center gap-2 text-sm font-semibold">{t('Khoảng thời gian')}
      <select className={`${fieldClass} !w-auto`} value={days} onChange={event => setParams({ days: event.target.value })}>
        {[7, 30, 90].map(n => <option key={n} value={n}>{t('{days} ngày gần đây', { days: n })}</option>)}
      </select>
    </label>
    <WorkspaceStatus {...state} empty={state.data && !rows.length ? t('Chưa có hoạt động tuyển dụng trong khoảng này.') : undefined} />
    {rows.length > 0 && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{reportColumns.map((label, index) => <div key={label} className={panelClass}>
        <p className="text-sm text-on-surface-variant">{t(label)}</p><strong className="text-2xl tabular-nums text-primary">{number.format(totals[index])}</strong>
      </div>)}</div>
      <section className={`${panelClass} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface-container"><tr><th scope="col" className="p-3 text-left">{t('Tin tuyển dụng')}</th>
            {reportColumns.map(label => <th scope="col" className="p-3 text-right" key={label}>{t(label)}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-low">
            <th scope="row" className="p-3 text-left font-semibold"><Link to={`${applicationsPath}?jobId=${row.id}`} className="text-primary hover:underline">{row.title}</Link></th>
            {reportValues(row).map((value, index) => <td key={reportColumns[index]} className="p-3 text-right tabular-nums">{number.format(value)}</td>)}
          </tr>)}</tbody>
        </table>
      </section>
    </>}
  </div>;
}

export function CandidateDiscoveryHub() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const invitations = params.get('view') === 'invitations';
  const { dashboard, isLoading, error, refresh } = useEmployerDashboard();
  const [search, setSearch] = useState('');
  const jobs = (dashboard?.recentJobs ?? []).filter(job => {
    const status = getJobPublicationStatus(job);
    return status === 'OPEN' || (invitations && (status === 'CLOSED' || status === 'EXPIRED'));
  });
  const needle = search.trim().toLowerCase();
  const visible = jobs.filter(job => `${job.title} ${job.position}`.toLowerCase().includes(needle));

  return <div className="space-y-5">
    <WorkspaceHeader title={t(invitations ? 'Kết nối ứng viên' : 'Tìm CV')}
      description={t(invitations ? 'Chọn tin để theo dõi các lời mời và phản hồi của ứng viên.' : 'Chọn tin đang tuyển để xem gợi ý từ những ứng viên cho phép doanh nghiệp tìm thấy hồ sơ.')}>
      <Link className={buttonClass} to={invitations ? '/employer/dashboard/discover' : '/employer/dashboard/discover?view=invitations'}>
        {t(invitations ? 'Tìm CV' : 'Lời mời đã gửi')}
      </Link>
      <Link className={buttonClass} to={applicationsPath}>{t('Xem CV')}</Link>
    </WorkspaceHeader>
    {!!jobs.length && <input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label={t('Tìm tin')}
      placeholder={t('Tiêu đề hoặc vị trí')} className={`${fieldClass} max-w-sm`} />}
    <WorkspaceStatus loading={isLoading} error={error} refresh={refresh}
      empty={!isLoading && !visible.length ? t(jobs.length ? 'Không có tin phù hợp với từ khóa.' : invitations ? 'Chưa có tin để xem lời mời.' : 'Chưa có tin đang nhận hồ sơ') : undefined} />
    {!isLoading && !error && <div className="grid gap-3 lg:grid-cols-2">{visible.map(job => {
      return <article key={job.id} className={`${panelClass} flex flex-wrap items-center justify-between gap-2`}>
        <h2 className="min-w-0 break-words font-bold">{job.title}</h2>
        <Link className={buttonClass} to={`${jobsPath}/${job.id}/candidates${invitations ? '?view=invitations' : ''}`}>{t(invitations ? 'Lời mời đã gửi' : 'Xem ứng viên phù hợp')}</Link>
      </article>;
    })}</div>}
  </div>;
}

export function HiringCalendarPage() {
  const { t, locale } = useLanguage();
  const state = useWorkspaceData<CalendarInterview[]>(`${workspacePath}/interviews`);
  const [view, setView] = useState<'upcoming' | 'history'>('upcoming');
  const [now] = useState(Date.now);
  const time = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  const rows = (state.data ?? []).filter(item => {
    const upcoming = Date.parse(item.scheduledStart) >= now && ['CONFIRMED', 'PROPOSED'].includes(item.status);
    return view === 'upcoming' ? upcoming : !upcoming;
  });
  if (view === 'history') rows.reverse();

  return <div className="space-y-5">
    <WorkspaceHeader title={t('Lịch phỏng vấn')} description={t('Xem lịch của tất cả tin tuyển dụng, theo giờ Việt Nam.')} />
    <div className="flex gap-2">
      <button type="button" aria-pressed={view === 'upcoming'} className={buttonClass + ' aria-pressed:bg-primary-fixed'} onClick={() => setView('upcoming')}>{t('Sắp diễn ra')}</button>
      <button type="button" aria-pressed={view === 'history'} className={buttonClass + ' aria-pressed:bg-primary-fixed'} onClick={() => setView('history')}>{t('Lịch đã qua hoặc đã hủy')}</button>
    </div>
    <WorkspaceStatus {...state} empty={state.data && !rows.length ? t('Chưa có lịch phỏng vấn trong mục này.') : undefined} />
    {rows.map(item => <article key={item.id} className={`${panelClass} grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]`}>
      <div className="space-y-1"><p className="text-sm font-semibold text-primary">{time.format(new Date(item.scheduledStart))}</p>
        <h2 className="font-bold">{item.candidateName} · {item.jobTitle}</h2>
        {item.note && <p className="whitespace-pre-wrap break-words text-sm text-on-surface-variant">{item.note}</p>}
        <Link className="text-sm font-semibold text-primary hover:underline" to={`${applicationsPath}?jobId=${item.jobId}`}>{t('Xem hồ sơ')}</Link></div>
      <p className="h-fit rounded-full bg-surface-container px-2.5 py-1 text-xs font-semibold">{t(interviewStatusLabel(item.status))}</p>
    </article>)}
  </div>;
}

export function HiringActivityPage() {
  const { t, locale } = useLanguage();
  const state = useWorkspaceData<HiringActivity[]>(`${workspacePath}/activity`);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  return <div className="space-y-5">
    <WorkspaceHeader title={t('Lịch sử tuyển dụng')} description={t('40 thay đổi trạng thái hồ sơ gần nhất trong doanh nghiệp.')} />
    <WorkspaceStatus {...state} empty={state.data?.length === 0 ? t('Chưa có hoạt động tuyển dụng.') : undefined} />
    {!!state.data?.length && <ul className={`${panelClass} divide-y divide-outline-variant`}>{state.data.map(item => <li key={item.id}
      className="flex flex-wrap items-start justify-between gap-2 px-1 py-3 text-sm">
      <div><Link className="font-semibold text-primary hover:underline" to={`${applicationsPath}?jobId=${item.jobId}`}>{item.jobTitle}</Link>
        <p>{t(applicationStatuses[item.newStatus] ?? item.newStatus)}</p></div>
      <time dateTime={item.createdAt} className="text-xs text-on-surface-variant">{date.format(new Date(item.createdAt))}</time>
    </li>)}</ul>}
  </div>;
}

export function HiringTeamPage() {
  const { t, locale } = useLanguage();
  const state = useWorkspaceData<CompanyTeam>(`${workspacePath}/team`);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const lock = useRef(false);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' });
  const members = state.data?.members ?? [];
  const canReview = state.data?.canReview === true;
  const requests = members.filter(member => member.memberRole === 'RECRUITER' && ['PENDING', 'REJECTED'].includes(member.status));
  const listed = members.filter(member => !requests.includes(member));
  const labels: Record<string, string> = { ACTIVE: 'Đang hoạt động', PENDING: 'Chờ xác minh', SUSPENDED: 'Đã khóa' };

  async function decide(member: TeamMember, decision: 'APPROVE' | 'REJECT') {
    if (lock.current) return;
    if (decision === 'REJECT' && !window.confirm(t('Từ chối yêu cầu gia nhập của {name}?', { name: member.fullName }))) return;
    lock.current = true;
    setBusyId(member.id);
    setError('');
    setNote('');
    try {
      await workspaceRequest(`${workspacePath}/team/${member.id}/decision`, {
        method: 'PUT', body: JSON.stringify({ decision }),
      });
      setNote(decision === 'APPROVE' ? 'Đã duyệt yêu cầu gia nhập.' : 'Đã từ chối yêu cầu gia nhập.');
      state.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xử lý được yêu cầu.');
    } finally { lock.current = false; setBusyId(null); }
  }

  return <div className="space-y-5">
    <WorkspaceHeader title={t('Thành viên doanh nghiệp')} description={t('Xem thành viên và vai trò đang được liên kết với doanh nghiệp.')}>
      <button type="button" className={buttonClass} onClick={state.refresh} disabled={state.loading || busyId !== null}>{t('Làm mới')}</button>
    </WorkspaceHeader>
    {error && <p role="alert" className={`${panelClass} text-sm text-error`}>{t(error)}</p>}
    {note && <p role="status" className="text-sm font-semibold text-primary">{t(note)}</p>}
    <WorkspaceStatus {...state} empty={state.data && !members.length ? t('Chưa có thành viên.') : undefined} />
    {canReview && <section className={panelClass}>
      <h2 className="font-bold">{t('Yêu cầu gia nhập')}</h2>
      {!requests.length && <p className="mt-2 text-sm text-on-surface-variant">{t('Chưa có yêu cầu gia nhập.')}</p>}
      {!!requests.length && <ul className="mt-2 divide-y divide-outline-variant">{requests.map(member => <li key={member.id}
        className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><strong className="break-words">{member.fullName}</strong>
          <p className="break-all text-sm text-on-surface-variant">{member.email}</p>
          <p className="text-xs text-on-surface-variant">{t(member.status === 'PENDING' ? 'Chờ chủ doanh nghiệp duyệt' : 'Đã từ chối')} · {date.format(new Date(member.createdAt))}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busyId !== null} className={buttonClass}
            onClick={() => void decide(member, 'APPROVE')}>{t(member.status === 'REJECTED' ? 'Duyệt lại' : 'Duyệt gia nhập')}</button>
          {member.status === 'PENDING' && <button type="button" disabled={busyId !== null} className={buttonClass}
            onClick={() => void decide(member, 'REJECT')}>{t('Từ chối')}</button>}
        </div>
      </li>)}</ul>}
    </section>}
    {!!listed.length && <section className={panelClass}>
      <h2 className="font-bold">{t('Danh sách thành viên')}</h2>
      <ul className="mt-2 divide-y divide-outline-variant">{listed.map(item => <li className="flex flex-wrap items-center justify-between gap-2 py-3" key={item.id}>
        <div><strong>{item.fullName}</strong><p className="text-sm text-on-surface-variant">{t(item.memberRole === 'OWNER' ? 'Chủ doanh nghiệp' : 'Nhà tuyển dụng')}</p></div>
        <span className="rounded-full bg-surface-container px-2 py-1 text-xs">{t(labels[item.status] ?? item.status)}</span>
      </li>)}</ul>
    </section>}
  </div>;
}
