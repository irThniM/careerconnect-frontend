import { useRef, useState, type FormEvent } from 'react';
import { sendApplicationResponse } from './notificationsApi';
import { useLanguage } from '../../i18n/language';


export default function ApplicationReply({ applicationId }: { applicationId: number }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const id = useRef<string | null>(null);
  const lock = useRef(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !message.trim()) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      id.current ??= crypto.randomUUID();
      await sendApplicationResponse(applicationId, message.trim(), id.current);
      setSent(true);
      setOpen(false);
      setMessage('');
      id.current = null;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được phản hồi.');
    } finally { lock.current = false; setBusy(false); }
  }

  return <div className="mt-4 border-t border-slate-200 pt-3">
    {sent && <p role="status" className="mb-2 text-sm font-semibold text-emerald-700">{t("Đã gửi phản hồi vào mục Thông báo của ứng viên.")}</p>}
    {!open ? <button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-primary"
      onClick={() => { setOpen(true); setSent(false); }}>{sent ? t("Gửi thêm phản hồi") : t("Gửi phản hồi")}</button>
      : <form onSubmit={send} className="space-y-2">
        <label className="block text-sm font-semibold">{t("Phản hồi cho ứng viên")}<textarea value={message} required disabled={busy}
          onChange={event => { setMessage(event.target.value); id.current = null; }} maxLength={1000} rows={3}
          className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-normal"
          placeholder="Ví dụ: Công ty đã nhận hồ sơ và sẽ liên hệ để trao đổi thêm." /></label>
        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={busy || !message.trim()} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary disabled:opacity-50">{busy ? t("Đang gửi…") : t("Gửi cho ứng viên")}</button>
          <button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold">{t("Đóng")}</button>
        </div>
      </form>}
  </div>;
}
