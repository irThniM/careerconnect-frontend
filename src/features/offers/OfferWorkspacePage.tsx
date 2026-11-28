import { useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { applicationStatuses } from '../applications/applicationPresentation';
import { WorkspaceHeader, WorkspaceStatus } from '../employer-workspace/WorkspaceUi';
import { buttonClass, fieldClass, panelClass, primaryClass } from '../employer-workspace/workspacePresentation';
import { useWorkspaceData } from '../employer-workspace/useWorkspaceData';
import { workspaceRequest } from '../employer-workspace/workspaceApi';
import { useLanguage } from '../../i18n/language';

type Offer = {
  id: number; applicationId: number; jobId: number; jobTitle: string; companyName: string; candidateName: string;
  grossSalaryVnd: number; startDate: string; respondBy: string; terms: string | null; createdAt: string;
  respondedAt: string | null; status: string; actionable: boolean;
};
type OfferPage = {
  application: { id: number; jobId: number; jobTitle: string; companyName: string; candidateName: string; status: string; canSend: boolean } | null;
  items: Offer[];
  next: number | null;
};
type Action = 'ACCEPT' | 'DECLINE' | 'WITHDRAW' | 'HIRE';

const labels: Record<string, string> = {
  PENDING: 'Chờ phản hồi', ACCEPTED: 'Đã chấp nhận đề nghị', DECLINED: 'Đã từ chối đề nghị',
  WITHDRAWN: 'Đã thu hồi', HIRED: 'Đã tuyển', EXPIRED: 'Hết hạn',
};
const actionLabels: Record<Action, string> = {
  ACCEPT: 'Chấp nhận đề nghị', DECLINE: 'Từ chối đề nghị', WITHDRAW: 'Thu hồi đề nghị', HIRE: 'Chốt tuyển',
};
const confirmations: Record<Action, string> = {
  ACCEPT: 'Gửi xác nhận chấp nhận cho doanh nghiệp?',
  DECLINE: 'Gửi phản hồi từ chối cho doanh nghiệp?',
  WITHDRAW: 'Ứng viên sẽ nhận thông báo thu hồi đề nghị này.',
  HIRE: 'Xác nhận chốt tuyển và cập nhật hồ sơ sang Đã tuyển?',
};

function OfferForm({ busy, send }: { busy: boolean; send: (data: object) => void }) {
  const { t } = useLanguage();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const respondBy = new Date(String(form.get('respondBy') ?? ''));
    if (!Number.isFinite(respondBy.getTime())) return;
    send({
      grossSalaryVnd: Number(form.get('grossSalaryVnd')),
      startDate: form.get('startDate'),
      respondBy: respondBy.toISOString(),
      terms: form.get('terms'),
    });
  }
  return <form className={panelClass + ' space-y-4'} onSubmit={submit}>
    <h2 className="text-lg font-bold">{t('Soạn đề nghị nhận việc')}</h2>
    <fieldset className="space-y-3" disabled={busy}>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block space-y-1 text-sm font-semibold">{t('Lương gross hằng tháng (VND)')}
          <input name="grossSalaryVnd" type="number" required min={1} max={Number.MAX_SAFE_INTEGER} step={1} className={fieldClass} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">{t('Hạn phản hồi (giờ thiết bị)')}
          <input name="respondBy" type="datetime-local" required className={fieldClass} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">{t('Ngày bắt đầu dự kiến')}
          <input name="startDate" type="date" required className={fieldClass} />
        </label>
      </div>
      <label className="block space-y-1 text-sm font-semibold">{t('Điều khoản và ghi chú')}
        <textarea name="terms" rows={4} maxLength={2000} className={fieldClass} placeholder={t('Ví dụ: địa điểm làm việc, thời gian thử việc hoặc giấy tờ cần chuẩn bị.')} />
      </label>
      <button type="submit" className={primaryClass}>{t(busy ? 'Đang gửi…' : 'Gửi đề nghị nhận việc')}</button>
    </fieldset>
  </form>;
}

export default function OfferWorkspacePage({ employer = false }: { employer?: boolean }) {
  const [params] = useSearchParams();
  const applicationId = positiveId(params.get('applicationId'));
  const before = positiveId(params.get('before'));
  return <Workspace key={applicationId ?? 'inbox'} employer={employer} applicationId={applicationId} before={before} />;
}

function positiveId(value: string | null) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function Workspace({ employer, applicationId, before }: { employer: boolean; applicationId: number | null; before: number | null }) {
  const { t, locale } = useLanguage();
  const root = employer ? '/employer/dashboard/offers' : '/offers';
  const applicationsPath = employer ? '/employer/dashboard/applications' : '/applications';
  const params = new URLSearchParams();
  if (applicationId) params.set('applicationId', String(applicationId));
  const newest = params.size ? `${root}?${params}` : root;
  if (before) params.set('before', String(before));

  const state = useWorkspaceData<OfferPage>(`offers?${params}`);
  const [pending, setPending] = useState<{ id: number; action: Action } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const application = state.data?.application;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  const startDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' });
  const pageClass = employer ? 'space-y-5' : 'mx-auto w-full max-w-5xl space-y-5 px-4 py-8 sm:px-6';

  async function update(path: string, method: 'POST' | 'PUT', data: object, success: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await workspaceRequest(path, { method, body: JSON.stringify(data) });
      setPending(null);
      setNotice(success);
      state.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được đề nghị.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <section className={pageClass}>
    <WorkspaceHeader title={t('Đề nghị nhận việc')} description={t(employer
      ? 'Gửi đề nghị từ hồ sơ ứng viên, theo dõi phản hồi và chốt tuyển.'
      : 'Xem điều khoản, hạn phản hồi và quyết định nhận việc.')}>
      <Link className={buttonClass} to={application ? `${applicationsPath}?jobId=${application.jobId}` : applicationsPath}>{t('Hồ sơ ứng tuyển')}</Link>
    </WorkspaceHeader>
    {applicationId && <Link className="inline-block text-sm font-semibold text-primary hover:underline" to={root}>{t('← Tất cả đề nghị')}</Link>}
    {notice && <p role="status" className="rounded-lg bg-primary-fixed p-3 text-sm font-semibold text-on-primary-fixed">{t(notice)}</p>}
    {error && <div role="alert" className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">
      {t(error)}{' '}
      <button type="button" className="font-semibold underline" disabled={busy} onClick={() => { setPending(null); setError(''); state.refresh(); }}>{t('Làm mới')}</button>
    </div>}
    <WorkspaceStatus {...state} />
    {application && <header className={panelClass}>
      <h2 className="break-words text-lg font-bold">{application.jobTitle}</h2>
      <p className="mt-1 text-sm text-on-surface-variant">{employer ? application.candidateName : application.companyName} · {t(applicationStatuses[application.status] ?? application.status)}</p>
    </header>}
    {employer && application && !before && (application.canSend
      ? <OfferForm busy={busy} send={data => void update(`offers/applications/${application.id}`, 'POST', data, 'Đã gửi đề nghị nhận việc.')} />
      : application.status === 'RECEIVED' && <p className={panelClass + ' text-sm'}>
        {t('Chuyển hồ sơ sang đang xem xét hoặc phỏng vấn trước khi gửi đề nghị.')}
      </p>)}
    {state.data && state.data.items.length === 0 && <p className={panelClass + ' text-sm text-on-surface-variant'}>{t('Chưa có đề nghị nhận việc.')}</p>}
    {!!state.data?.items.length && <ul className="space-y-3">{state.data.items.map(offer => {
      const actions: Action[] = !offer.actionable ? []
        : employer ? (offer.status === 'PENDING' ? ['WITHDRAW'] : offer.status === 'ACCEPTED' ? ['HIRE'] : [])
          : offer.status === 'PENDING' ? ['ACCEPT', 'DECLINE'] : [];
      return <li className={panelClass + ' space-y-3'} key={offer.id}>
        <div className="flex flex-wrap justify-between gap-2">
          <div className="min-w-0 break-words">
            <h3 className="font-bold">{offer.jobTitle}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{employer ? offer.candidateName : offer.companyName}</p>
          </div>
          <span className="h-fit rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed">
            {t(labels[offer.status] ?? offer.status)}
          </span>
        </div>
        <dl className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Lương gross hằng tháng', currency.format(offer.grossSalaryVnd)],
            ['Ngày bắt đầu dự kiến', startDate.format(new Date(`${offer.startDate}T00:00:00Z`))],
            ['Hạn phản hồi', `${date.format(new Date(offer.respondBy))} (UTC+7)`],
            ['Đã gửi', date.format(new Date(offer.createdAt))],
            ...(offer.respondedAt ? [['Phản hồi lúc', date.format(new Date(offer.respondedAt))]] : []),
          ].map(([label, value]) => <div key={label}>
            <dt className="text-on-surface-variant">{t(label)}</dt><dd className="font-semibold">{value}</dd>
          </div>)}
        </dl>
        {offer.terms && <p className="whitespace-pre-wrap break-words rounded-lg bg-surface-container p-3 text-sm">{offer.terms}</p>}
        <div className="flex flex-wrap gap-2">
          {!applicationId && <Link className={buttonClass} to={`${root}?applicationId=${offer.applicationId}`}>{t('Xem lịch sử đề nghị')}</Link>}
          {actions.map(action => <button key={action} type="button" className={action === 'HIRE' || action === 'ACCEPT' ? primaryClass : buttonClass}
            disabled={busy} onClick={() => setPending({ id: offer.id, action })}>{t(actionLabels[action])}</button>)}
        </div>
        {pending?.id === offer.id && actions.includes(pending.action) && <div className="rounded-lg border border-outline-variant p-3">
          <p className="mb-2 text-sm">{t(confirmations[pending.action])}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryClass} disabled={busy} onClick={() => void update(
              `offers/${offer.id}/${employer ? 'decision' : 'response'}`, 'PUT', { action: pending.action },
              pending.action === 'HIRE' ? 'Đã chốt tuyển.' : 'Đã cập nhật đề nghị nhận việc.',
            )}>{t('Xác nhận')}</button>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => setPending(null)}>{t('Hủy')}</button>
          </div>
        </div>}
      </li>;
    })}</ul>}
    {state.data && <div className="flex flex-wrap gap-2">
      {before && <Link className={buttonClass} to={newest}>{t('Xem đề nghị mới nhất')}</Link>}
      {state.data.next && <Link className={buttonClass} to={`${root}?${new URLSearchParams([
        ...(applicationId ? [['applicationId', String(applicationId)]] : []),
        ['before', String(state.data.next)],
      ])}`}>{t('Xem đề nghị cũ hơn')}</Link>}
    </div>}
  </section>;
}
