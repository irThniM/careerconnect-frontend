import { useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';
import { WorkspaceHeader, WorkspaceStatus } from './WorkspaceUi';
import { buttonClass, fieldClass, panelClass, primaryClass } from './workspacePresentation';
import { useWorkspaceData } from './useWorkspaceData';
import { workspaceRequest, type SupportPage, type SupportTicket } from './workspaceApi';

const categories: Record<string, string> = {
  TECHNICAL: 'Lỗi kỹ thuật', FEEDBACK: 'Góp ý sản phẩm',
  CONSULTATION: 'Tư vấn tuyển dụng', BILLING: 'Gói dịch vụ & thanh toán', REPORT: 'Báo cáo vi phạm',
};

function TicketForm({ onDone, ticket }: { onDone: () => void; ticket?: SupportTicket }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const requestId = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    const form = event.currentTarget;
    const values = new FormData(form);
    setError('');
    setBusy(true);
    try {
      if (ticket) {
        await workspaceRequest(`employer-support/${ticket.id}/reply`, {
          method: 'PUT', body: JSON.stringify({ message: values.get('description') }),
        });
      } else {
        requestId.current ??= crypto.randomUUID();
        await workspaceRequest('employer-support', { method: 'POST',
          body: JSON.stringify({ requestId: requestId.current, category: values.get('category'),
            subject: values.get('subject'), description: values.get('description') }) });
        requestId.current = null;
      }
      form.reset();
      onDone();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa gửi được yêu cầu.'); }
    finally { pending.current = false; setBusy(false); }
  }

  return <form className={ticket ? 'mt-3 space-y-3' : `${panelClass} space-y-3`} onSubmit={submit}
    onChange={() => { requestId.current = null; }}>
    <fieldset className="space-y-3" disabled={busy}>
      {!ticket && <>
        <label className="block space-y-1 text-sm font-semibold">{t('Nhóm hỗ trợ')}
          <select name="category" required className={fieldClass}>
            {Object.entries(categories).map(([id, label]) => <option value={id} key={id}>{t(label)}</option>)}
          </select>
        </label>
        <label className="block space-y-1 text-sm font-semibold">{t('Tiêu đề')}
          <input name="subject" className={fieldClass} required maxLength={150} />
        </label>
      </>}
      <label className="block space-y-1 text-sm font-semibold">{t(ticket ? 'Nội dung phản hồi' : 'Mô tả yêu cầu')}
        <textarea name="description" className={fieldClass} required rows={3} maxLength={2000} />
      </label>
      <button className={primaryClass} type="submit">{t(busy ? 'Đang gửi…' : ticket ? 'Gửi phản hồi' : 'Gửi yêu cầu')}</button>
    </fieldset>
    {error && <p role="alert" className="text-sm text-error">{t(error)}</p>}
  </form>;
}

export default function EmployerSupportPage({ admin = false }: { admin?: boolean }) {
  const [params, setParams] = useSearchParams();
  const unanswered = params.get('unanswered') === '1';
  return <SupportWorkspace key={String(unanswered)} admin={admin} unanswered={unanswered}
    onFilter={next => setParams(next ? { unanswered: '1' } : {})} />;
}

function SupportWorkspace({ admin, unanswered, onFilter }: { admin: boolean; unanswered: boolean; onFilter: (next: boolean) => void }) {
  const { t, locale } = useLanguage();
  const [cursors, setCursors] = useState<number[]>([]);
  const [notice, setNotice] = useState('');
  const before = cursors.at(-1);
  const query = new URLSearchParams({ unanswered: String(unanswered) });
  if (before) query.set('before', String(before));
  const state = useWorkspaceData<SupportPage>(`employer-support?${query}`);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

  function completed() {
    if (!admin) setCursors([]);
    setNotice(admin ? 'Đã gửi phản hồi hỗ trợ.' : 'Đã gửi yêu cầu hỗ trợ.');
    state.refresh();
  }

  return <div className="space-y-5">
    <WorkspaceHeader title={t('Hộp thư hỗ trợ')}
      description={t(admin ? 'Xem yêu cầu của doanh nghiệp và gửi phản hồi.' : 'Gửi yêu cầu đến quản trị viên CareerConnect và theo dõi phản hồi tại đây.')} />
    {notice && <p role="status" className="text-sm font-semibold text-primary">{t(notice)}</p>}
    {!admin && <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <TicketForm onDone={completed} />
      <section className={panelClass}><h2 className="font-bold">{t('Tài liệu hướng dẫn')}</h2>
        <Link to="/employer/dashboard/insights" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">{t('Cẩm nang tuyển dụng')}</Link></section>
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{t(admin ? 'Yêu cầu từ doanh nghiệp' : 'Yêu cầu của tôi')}</h2>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unanswered}
        onChange={event => onFilter(event.target.checked)} />{t('Chỉ yêu cầu chưa phản hồi')}</label>
      <button type="button" className={buttonClass} onClick={state.refresh} disabled={state.loading}>{t('Làm mới')}</button>
    </div>
    <WorkspaceStatus {...state} empty={state.data?.items.length === 0 ? t('Chưa có yêu cầu phù hợp.') : undefined} />
    {state.data?.items.map(ticket => <article key={ticket.id} className={`${panelClass} space-y-2`}>
      <div className="flex flex-wrap justify-between gap-2"><div className="min-w-0">
        <h3 className="break-words font-bold">{ticket.subject}</h3>
        <p className="text-xs text-on-surface-variant">{admin && `${ticket.companyName} · `}{t(categories[ticket.category] ?? ticket.category)} · {date.format(new Date(ticket.createdAt))}</p>
      </div><span className="h-fit rounded-full bg-primary-fixed px-2 py-1 text-xs font-semibold text-on-primary-fixed">{t(ticket.repliedAt ? 'Đã phản hồi' : 'Chờ phản hồi')}</span></div>
      <p className="whitespace-pre-wrap break-words text-sm">{ticket.description}</p>
      {ticket.reply ? <div className="rounded-lg bg-surface-container p-3"><p className="text-sm font-semibold">{t('Phản hồi từ quản trị viên')}</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">{ticket.reply}</p></div>
        : admin && <details><summary className="cursor-pointer text-sm font-semibold text-primary">{t('Gửi phản hồi')}</summary>
          <TicketForm ticket={ticket} onDone={completed} /></details>}
    </article>)}
    <div className="flex gap-2">
      {!!cursors.length && <button type="button" className={buttonClass} onClick={() => setCursors(value => value.slice(0, -1))}>{t('Trang trước')}</button>}
      {state.data?.next && <button type="button" className={buttonClass} onClick={() => {
        const next = state.data?.next;
        if (next) setCursors(value => [...value, next]);
      }}>{t('Trang sau')}</button>}
    </div>
  </div>;
}
