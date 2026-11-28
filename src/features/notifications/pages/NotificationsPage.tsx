import { useEffect, useRef, useState } from 'react';
import { usePortalPreferences } from '../../settings/usePortalSettings';
import { Link } from 'react-router-dom';
import type { AccountType } from '../../../utils/auth';
import BroadcastForm from '../BroadcastForm';
import { markNoticeRead, notificationsChanged, readInbox, type Notice } from '../notificationsApi';
import { useLanguage } from '../../../i18n/language';


const button = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';

const summaries: Record<AccountType, string> = {
  Candidate: 'Xác nhận ứng tuyển và phản hồi từ nhà tuyển dụng.',
  Employer: 'Hồ sơ ứng tuyển mới và thông báo vận hành từ quản trị viên.',
  Admin: 'Doanh nghiệp mới đăng ký và lịch sử gửi thông báo của bạn.',
};
const icons: Record<string, string> = {
  APPLICATION_SUBMITTED: 'task_alt', NEW_APPLICATION: 'person_add', EMPLOYER_RESPONSE: 'chat',
  JOB_INVITATION: 'mail', INTERVIEW_PROPOSED: 'event', APPLICATION_STATUS_CHANGED: 'assignment',
  OFFER_SENT: 'handshake', OFFER_RESPONDED: 'reply', OFFER_HIRED: 'person_check', OFFER_WITHDRAWN: 'undo',
  COMPANY_REGISTERED: 'apartment', COMPANY_JOIN_REQUEST: 'group_add', ADMIN_BROADCAST: 'campaign', BROADCAST_SENT: 'send',
};

function Inbox({ unread }: { unread: boolean }) {
  const { t, locale } = useLanguage();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  const [items, setItems] = useState<Notice[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [request, setRequest] = useState({ before: null as number | null });
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    readInbox(unread, request.before, controller.signal).then(page => {
      if (controller.signal.aborted) return;
      setItems(previous => request.before ? [...previous, ...page.items] : page.items);
      setNext(page.next);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Chưa tải được thông báo.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [request, unread]);

  function load(before: number | null) {
    setLoading(true);
    setError('');
    setRequest({ before });
  }

  async function mark(id?: number) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setActionError('');
    try {
      await markNoticeRead(id);
      setItems(previous => unread
        ? (id === undefined ? [] : previous.filter(item => item.id !== id))
        : previous.map(item => id === undefined || item.id === id ? { ...item, isRead: true } : item));
      if (id === undefined && unread) setNext(null);
      window.dispatchEvent(new Event(notificationsChanged));
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Chưa đánh dấu được thông báo.');
    } finally { lock.current = false; setBusy(false); }
  }

  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={loading || busy} onClick={() => load(null)}>{t("Làm mới")}</button>
      <button type="button" className={button} disabled={loading || busy || !!error} onClick={() => void mark()}>{t("Đánh dấu tất cả đã đọc")}</button>
    </div>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{t(error)} <button type="button" className="font-semibold underline" onClick={() => load(request.before)}>{t("Thử lại")}</button></p>}
    {actionError && <p role="alert" className="text-sm text-rose-800">{actionError}</p>}
    <ul className="space-y-3">{items.map(item => <li key={item.id} className={`rounded-xl border p-4 sm:p-5 ${item.isRead ? 'border-slate-200 bg-white' : 'border-primary/30 bg-surface-container-low'}`}>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="material-symbols-outlined rounded-lg bg-primary-fixed p-2 text-primary">{icons[item.type] ?? 'notifications'}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="break-words font-bold">{item.type === 'SYSTEM' || item.type === 'ADMIN_BROADCAST' ? item.title : t(item.title)}{!item.isRead && <span className="ml-2 text-xs font-semibold text-primary">{t("Chưa đọc")}</span>}</h2>
            <time className="text-xs text-on-surface-variant" dateTime={item.createdAt}>{date.format(new Date(item.createdAt))}</time>
          </div>
          <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6 text-on-surface-variant">{item.content}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {item.targetUrl && /^\/(?![\\/])/.test(item.targetUrl) && <Link to={item.targetUrl} onClick={() => { if (!item.isRead) void mark(item.id); }} className="text-sm font-semibold text-primary hover:underline">{t("Mở nội dung →")}</Link>}
            {!item.isRead && <button type="button" disabled={busy || loading} onClick={() => void mark(item.id)} className="text-sm font-semibold text-primary hover:underline disabled:opacity-50">{t("Đánh dấu đã đọc")}</button>}
          </div>
        </div>
      </div>
    </li>)}</ul>
    {loading && <p role="status" className="text-sm text-on-surface-variant">{t("Đang tải thông báo…")}</p>}
    {!loading && !error && items.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-on-surface-variant">{unread ? t("Bạn đã đọc hết thông báo trên trang này.") : t("Chưa có thông báo.")}</p>}
    {next && !error && <button type="button" className={button} disabled={loading || busy} onClick={() => load(next)}>{t("Xem thông báo cũ hơn")}</button>}
  </div>;
}

export default function NotificationsPage({ portal = 'Candidate' }: { portal?: AccountType }) {
  const { t } = useLanguage();
  const { preferences } = usePortalPreferences(portal);
  const [unreadOverride, setUnread] = useState<boolean | null>(null);
  const unread = unreadOverride ?? preferences.unreadFirst;
  const [version, setVersion] = useState(0);
  return <section className={`mx-auto w-full max-w-4xl space-y-5 text-on-surface ${portal === 'Candidate' ? 'px-4 py-8 sm:px-6' : ''}`}>
    <header><h1 className="text-3xl font-extrabold">{t("Thông báo")}</h1><p className="mt-2 text-sm text-on-surface-variant">{t(summaries[portal])}</p></header>
    {portal === 'Admin' && <BroadcastForm onSent={() => { setVersion(value => value + 1); window.dispatchEvent(new Event(notificationsChanged)); }} />}
    <div role="group" aria-label={t("Lọc thông báo")} className="flex gap-2">
      {[false, true].map(value => <button key={String(value)} type="button" aria-pressed={unread === value} onClick={() => setUnread(value)}
        className={`${button} aria-pressed:border-primary aria-pressed:text-primary`}>{value ? t("Chưa đọc") : t("Tất cả thông báo")}</button>)}
    </div>
    <Inbox key={`${version}:${unread}`} unread={unread} />
  </section>;
}
