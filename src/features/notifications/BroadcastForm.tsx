import { useRef, useState, type FormEvent } from 'react';
import { sendBroadcast, type BroadcastScope } from './notificationsApi';
import { useLanguage } from '../../i18n/language';


const field = 'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal';
const scopes = { ALL: 'Tất cả doanh nghiệp', ACTIVE: 'Doanh nghiệp đã xác minh', PENDING: 'Doanh nghiệp chờ xác minh' };

export default function BroadcastForm({ onSent }: { onSent: () => void }) {
  const { t } = useLanguage();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState<BroadcastScope>('ALL');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const requestId = useRef<string | null>(null);
  const lock = useRef(false);

  function changed() {
    requestId.current = null;
    setConfirm(false);
    setMessage('');
    setError('');
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !title.trim() || !content.trim()) return;
    if (!confirm) { setConfirm(true); return; }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      requestId.current ??= crypto.randomUUID();
      const result = await sendBroadcast(title.trim(), content.trim(), scope, requestId.current);
      setMessage(result.duplicate ? 'Thông báo này đã được gửi trước đó.' : `Đã gửi đến ${result.delivered} tài khoản doanh nghiệp.`);
      requestId.current = null;
      setConfirm(false);
      setTitle('');
      setContent('');
      onSent();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được thông báo.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <form onSubmit={send} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
    <div><h2 className="text-xl font-bold">{t("Gửi thông báo doanh nghiệp")}</h2>
      <p className="mt-1 text-sm text-slate-600">Dùng cho lịch bảo trì, yêu cầu cập nhật hồ sơ hoặc thông báo vận hành.</p></div>
    <label className="block text-sm font-semibold">{t("Nhóm nhận")}<select className={field} value={scope} disabled={busy} onChange={event => { changed(); setScope(event.target.value as BroadcastScope); }}>
      {Object.entries(scopes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select></label>
    <label className="block text-sm font-semibold">{t("Tiêu đề")}<input className={field} value={title} required maxLength={150} disabled={busy} onChange={event => { changed(); setTitle(event.target.value); }} /></label>
    <label className="block text-sm font-semibold">{t("Nội dung")}<textarea className={field} rows={4} value={content} required maxLength={1800} disabled={busy} onChange={event => { changed(); setContent(event.target.value); }} /></label>
    {confirm && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{t("Xác nhận gửi đến nhóm «")}{scopes[scope]}».</p>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="text-sm font-semibold text-emerald-700">{message}</p>}
    <div className="flex flex-wrap gap-2">
      <button disabled={busy || !title.trim() || !content.trim()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50">{busy ? t("Đang gửi…") : confirm ? t("Xác nhận gửi") : t("Kiểm tra trước khi gửi")}</button>
      {confirm && <button type="button" disabled={busy} onClick={() => setConfirm(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">{t("Quay lại")}</button>}
    </div>
  </form>;
}
