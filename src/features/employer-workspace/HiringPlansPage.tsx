import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { useEmployerDashboard } from '../../layouts/employerDashboardContext';
import { WorkspaceHeader, WorkspaceStatus } from './WorkspaceUi';
import { buttonClass, fieldClass, panelClass, primaryClass } from './workspacePresentation';
import { useWorkspaceData } from './useWorkspaceData';
import { workspacePath, workspaceRequest, type HiringPlan } from './workspaceApi';

const statuses: Record<HiringPlan['status'], string> = {
  OPEN: 'Đang lên kế hoạch', HOLD: 'Tạm dừng', COMPLETED: 'Đã hoàn thành',
};

function PlanForm({ plan, onClose, onSaved }: { plan: HiringPlan | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useLanguage();
  const { dashboard } = useEmployerDashboard();
  const jobs = dashboard?.recentJobs ?? [];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    const form = new FormData(event.currentTarget);
    function numberOrNull(key: string) {
      const value = form.get(key);
      return value ? Number(value) : null;
    }
    setSaving(true);
    setError('');
    try {
      const path = `${workspacePath}/plans${plan ? '/' + plan.id : ''}`;
      await workspaceRequest(path, {
        method: plan ? 'PUT' : 'POST',
        body: JSON.stringify({
          position: form.get('position'), level: form.get('level'), headcount: numberOrNull('headcount'),
          targetDate: form.get('targetDate') || null, budgetVnd: numberOrNull('budgetVnd'), jobId: numberOrNull('jobId'),
          note: form.get('note'), status: form.get('status'), expectedUpdatedAt: plan?.updatedAt,
        }),
      });
      onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa lưu được kế hoạch.'); }
    finally { lock.current = false; setSaving(false); }
  }

  return <form onSubmit={submit} className={`${panelClass} space-y-3`}>
    <h2 className="text-lg font-bold">{t(plan ? 'Chỉnh sửa kế hoạch' : 'Thêm nhu cầu tuyển dụng')}</h2>
    <fieldset disabled={saving} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="space-y-1 text-sm font-semibold">{t('Vị trí tuyển dụng')}
        <input autoFocus className={fieldClass} name="position" maxLength={150} required defaultValue={plan?.position} />
      </label>
      <label className="space-y-1 text-sm font-semibold">{t('Cấp bậc')}
        <input className={fieldClass} name="level" maxLength={80} defaultValue={plan?.level ?? ''} />
      </label>
      <label className="space-y-1 text-sm font-semibold">{t('Số lượng cần tuyển')}
        <input className={fieldClass} type="number" name="headcount" min={1} max={5000} required defaultValue={plan?.headcount ?? 1} />
      </label>
      <label className="space-y-1 text-sm font-semibold">{t('Ngày cần tuyển')}
        <input className={fieldClass} type="date" name="targetDate" defaultValue={plan?.targetDate ?? ''} />
      </label>
      <label className="space-y-1 text-sm font-semibold">{t('Ngân sách (VND)')}
        <input className={fieldClass} type="number" name="budgetVnd" min={0} max={999999999999} step={1} defaultValue={plan?.budgetVnd ?? ''} />
      </label>
      <label className="space-y-1 text-sm font-semibold">{t('Trạng thái')}
        <select className={fieldClass} name="status" defaultValue={plan?.status ?? 'OPEN'}>
          {Object.entries(statuses).map(([code, label]) => <option key={code} value={code}>{t(label)}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-sm font-semibold sm:col-span-2">{t('Tin tuyển dụng liên kết')}
        <select className={fieldClass} name="jobId" defaultValue={plan?.jobId ?? ''}>
          <option value="">{t('Chưa liên kết')}</option>
          {jobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}
          {plan?.jobId && !jobs.some(job => job.id === plan.jobId) && <option value={plan.jobId}>{plan.jobTitle}</option>}
        </select>
      </label>
      <label className="space-y-1 text-sm font-semibold sm:col-span-2 lg:col-span-3">{t('Ghi chú nội bộ')}
        <textarea className={fieldClass} name="note" rows={3} maxLength={1000} defaultValue={plan?.note ?? ''} />
      </label>
    </fieldset>
    {error && <p role="alert" className="text-sm text-error">{t(error)}</p>}
    <div className="flex gap-2">
      <button type="submit" disabled={saving} className={primaryClass}>{t(saving ? 'Đang lưu…' : 'Lưu kế hoạch')}</button>
      <button type="button" disabled={saving} className={buttonClass} onClick={onClose}>{t('Hủy')}</button>
    </div>
  </form>;
}

export default function HiringPlansPage() {
  const { t, locale } = useLanguage();
  const state = useWorkspaceData<HiringPlan[]>(`${workspacePath}/plans`);
  const [editing, setEditing] = useState<HiringPlan | null | undefined>(undefined);
  const [status, setStatus] = useState('ALL');
  const [notice, setNotice] = useState(false);
  const rows = (state.data ?? []).filter(plan => status === 'ALL' || plan.status === status);
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  return <div className="space-y-5">
    <WorkspaceHeader title={t('Kế hoạch tuyển dụng')} description={t('Theo dõi nhu cầu, chỉ tiêu, thời hạn và ngân sách trước khi đăng tin.')}>
      <button className={primaryClass} type="button" onClick={() => { setEditing(null); setNotice(false); }} disabled={editing !== undefined || state.loading || !!state.error}>{t('Thêm nhu cầu tuyển dụng')}</button>
    </WorkspaceHeader>
    {notice && <p role="status" className="text-sm font-semibold text-primary">{t('Đã lưu kế hoạch tuyển dụng.')}</p>}
    {editing !== undefined && <PlanForm key={editing?.id ?? 'new'} plan={editing} onClose={() => setEditing(undefined)}
      onSaved={() => { setEditing(undefined); setNotice(true); state.refresh(); }} />}
    <div className="flex flex-wrap items-center gap-2">
      {['ALL', ...Object.keys(statuses)].map(key => <button type="button" className={buttonClass + ' aria-pressed:bg-primary-fixed'} key={key}
        aria-pressed={key === status} onClick={() => setStatus(key)}>{t(key === 'ALL' ? 'Tất cả' : statuses[key as HiringPlan['status']])}</button>)}
    </div>
    <WorkspaceStatus {...state} empty={state.data && !rows.length ? t('Chưa có kế hoạch phù hợp.') : undefined} />
    {rows.length > 0 && <div className="grid gap-4 lg:grid-cols-2">
      {rows.map(plan => <article key={plan.id} className={`${panelClass} space-y-3`}>
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="break-words font-bold text-on-surface">{plan.position}</h2>
          {plan.level && <p className="break-words text-sm text-on-surface-variant">{plan.level}</p>}</div>
          <span className="rounded-full bg-primary-fixed px-2 py-1 text-xs font-semibold text-on-primary-fixed">{t(statuses[plan.status])}</span></div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm"><span>{t('Số lượng cần tuyển')} <strong>{plan.headcount}</strong></span>
          {plan.targetDate && <span>{t('Ngày cần tuyển')} <strong>{day.format(new Date(plan.targetDate))}</strong></span>}
          {plan.budgetVnd !== null && <span>{t('Ngân sách (VND)')} <strong>{currency.format(plan.budgetVnd)}</strong></span>}</div>
        {plan.note && <p className="whitespace-pre-wrap break-words text-sm text-on-surface-variant">{plan.note}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={buttonClass} disabled={editing !== undefined} onClick={() => { setEditing(plan); setNotice(false); }}>{t('Chỉnh sửa kế hoạch')}</button>
          {plan.jobId && <Link to={`/employer/dashboard/applications?jobId=${plan.jobId}`} className="text-sm font-semibold text-primary hover:underline">{plan.jobTitle}</Link>}
        </div>
      </article>)}
    </div>}
  </div>;
}
