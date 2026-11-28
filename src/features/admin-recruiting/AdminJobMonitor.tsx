import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { formatPublicationDate, jobPublicationDisplay } from '../../utils/jobPublication';
import { WorkspaceHeader, WorkspaceStatus } from '../employer-workspace/WorkspaceUi';
import { buttonClass, fieldClass, panelClass, primaryClass } from '../employer-workspace/workspacePresentation';
import { useWorkspaceData } from '../employer-workspace/useWorkspaceData';

const statuses = ['OPEN', 'EXPIRING', 'PENDING_REVIEW', 'EXPIRED', 'CLOSED', 'DRAFT'];
type JobRow = {
  id: number;
  title: string;
  companyName: string;
  companyStatus: string;
  status: string;
  createdAt: string;
  deadline: string;
  applications: number;
};
type JobPage = { items: JobRow[]; total: number; pageSize: number };
type JobDetails = JobRow & {
  position: string;
  category: string | null;
  location: string | null;
  jobDescription: string;
  jobRequirements: string;
  invitations: number;
};

function PublicationBadge({ job }: { job: JobRow }) {
  const { t } = useLanguage();
  const display = jobPublicationDisplay(job);
  return <div className="space-y-1">
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${display.classes}`}>{t(display.label)}</span>
    {job.status === 'OPEN' && job.companyStatus !== 'ACTIVE' && <p className="text-xs text-on-surface-variant">{t('Doanh nghiệp chưa hoạt động')}</p>}
  </div>;
}

function JobInspection({ id, closePath }: { id: number; closePath: string }) {
  const { t } = useLanguage();
  const state = useWorkspaceData<JobDetails>(`admin/recruiting/jobs/${id}`);
  const job = state.data;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  return <section className={panelClass + ' space-y-4'} aria-labelledby="admin-job-details">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 ref={heading} tabIndex={-1} id="admin-job-details" className="break-words text-lg font-bold">{job?.title ?? t('Chi tiết tin tuyển dụng')}</h2>
        {job && <p className="mt-1 text-sm text-on-surface-variant">{job.companyName} · {job.position}</p>}
      </div>
      <Link className={buttonClass} to={closePath}>{t('Đóng chi tiết')}</Link>
    </div>
    <WorkspaceStatus {...state} />
    {job && <>
      <PublicationBadge job={job} />
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {Object.entries({
          'Ngành nghề': job.category,
          'Địa điểm': job.location,
          'Hạn nhận hồ sơ': formatPublicationDate(job.deadline),
          'Ngày tạo': formatPublicationDate(job.createdAt),
          'Hồ sơ ứng tuyển': job.applications,
          'Lời mời đã gửi': job.invitations,
        }).map(([label, value]) => <div key={label}>
          <dt className="text-on-surface-variant">{t(label)}</dt>
          <dd className="font-semibold">{value ?? '—'}</dd>
        </div>)}
      </dl>
      {[['Mô tả công việc', job.jobDescription], ['Yêu cầu công việc', job.jobRequirements]].map(([title, content]) => <div key={title}>
        <h3 className="font-semibold">{t(title)}</h3>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-on-surface-variant">{content || '—'}</p>
      </div>)}
    </>}
  </section>;
}

export default function AdminJobMonitor() {
  const { t, locale } = useLanguage();
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').trim().slice(0, 120);
  const rawStatus = params.get('status') ?? '';
  const status = statuses.includes(rawStatus) ? rawStatus : '';
  const requestedPage = Number(params.get('page'));
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 10_000 ? requestedPage : 1;
  const rawId = Number(params.get('jobId'));
  const id = Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
  const filters = new URLSearchParams({ page: String(page) });
  if (query) filters.set('q', query);
  if (status) filters.set('status', status);
  const state = useWorkspaceData<JobPage>(`admin/recruiting/jobs?${filters}`);
  const data = state.data;
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.pageSize ?? 20)));
  const format = new Intl.NumberFormat(locale);

  return <section className="space-y-5">
    <WorkspaceHeader title={t('Giám sát tin tuyển dụng')}
      description={t('Tra cứu trạng thái, nội dung công việc và số hồ sơ theo từng tin trên hệ thống.')}>
      <Link className={buttonClass} to="/admin/recruiting-insights">{t('Insights toàn hệ thống')}</Link>
    </WorkspaceHeader>
    <form key={`${query}:${status}`} className={panelClass + ' flex flex-wrap items-end gap-3'} onSubmit={event => {
      event.preventDefault();
      const input = new FormData(event.currentTarget);
      const next = new URLSearchParams();
      const keyword = String(input.get('q') ?? '').trim();
      const filter = String(input.get('status') ?? '');
      if (keyword) next.set('q', keyword);
      if (statuses.includes(filter)) next.set('status', filter);
      setParams(next);
    }}>
      <label className="min-w-40 flex-1 text-sm font-semibold">{t('Tìm tin')}
        <input name="q" type="search" maxLength={120} defaultValue={query} className={`mt-1 ${fieldClass}`}
          placeholder={t('Tên tin, vị trí hoặc doanh nghiệp')} />
      </label>
      <label className="text-sm font-semibold">{t('Trạng thái')}
        <select name="status" className={`mt-1 block ${fieldClass}`} defaultValue={status}>
          <option value="">{t('Tất cả trạng thái')}</option>
          {statuses.map(value => <option key={value} value={value}>
            {t(value === 'EXPIRING' ? 'Hết hạn trong 7 ngày' : jobPublicationDisplay({ status: value }).label)}
          </option>)}
        </select>
      </label>
      <button type="submit" className={primaryClass}>{t('Lọc tin')}</button>
      {(query || status) && <Link className={buttonClass} to="/admin/jobs">{t('Xóa bộ lọc')}</Link>}
    </form>

    {id && <JobInspection key={id} id={id} closePath={`?${filters}`} />}
    <WorkspaceStatus {...state} empty={data && data.items.length === 0 ? t('Không có tin phù hợp với bộ lọc.') : undefined} />
    {!!data?.items.length && <ul className="space-y-2">{data.items.map(job => {
      const next = new URLSearchParams(filters);
      next.set('jobId', String(job.id));
      return <li key={job.id} className={panelClass + ' flex flex-wrap items-center justify-between gap-3'}>
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-bold">{job.title}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">{job.companyName}</p>
          <p className="mt-1 text-xs text-on-surface-variant">{t('Hạn nhận hồ sơ')} · {formatPublicationDate(job.deadline)}</p>
        </div>
        <PublicationBadge job={job} />
        <span className="text-sm tabular-nums">{format.format(job.applications)} {t('hồ sơ')}</span>
        <Link className={buttonClass} to={`?${next}`} aria-current={id === job.id ? 'true' : undefined}>{t('Xem nội dung tin')}</Link>
      </li>;
    })}</ul>}
    {data && <nav aria-label={t('Phân trang')} className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span>{format.format(data.total)} {t('tin tuyển dụng')} · {page}/{pageCount}</span>
      <div className="flex gap-2">
        <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => {
          filters.set('page', String(Math.min(page - 1, pageCount)));
          setParams(filters);
        }}>{t('Trang trước')}</button>
        <button type="button" className={buttonClass} disabled={page >= pageCount || page >= 10_000} onClick={() => {
          filters.set('page', String(page + 1));
          setParams(filters);
        }}>{t('Trang sau')}</button>
      </div>
    </nav>}
  </section>;
}
