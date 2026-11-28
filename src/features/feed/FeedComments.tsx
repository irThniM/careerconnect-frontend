import { useEffect, useRef, useState, type FormEvent } from 'react';
import { listComments, removeComment, writeComment, type FeedComment } from './feedApi';
import { errorMessage, fieldClass, formatFeedDate, primaryClass, secondaryClass } from './feedStyles';
import { useLanguage } from '../../i18n/language';


export default function FeedComments({ id, canInteract, moderate, onCount }: {
  id: number; canInteract: boolean; moderate: boolean; onCount: (delta: number) => void;
}) {
  const { t, locale } = useLanguage();
  const [items, setItems] = useState<FeedComment[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pageRequest, setPageRequest] = useState({ before: null as number | null });
  const request = useRef<AbortController | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    const { before } = pageRequest;
    const controller = new AbortController();
    request.current = controller;
    void listComments(id, before, controller.signal).then(page => {
      if (controller.signal.aborted) return;
      setItems(previous => before ? [...previous, ...page.items] : page.items);
      setNext(page.next);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(errorMessage(reason));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, pageRequest]);

  function load(before: number | null) {
    setLoading(true);
    setError('');
    setPageRequest({ before });
  }

  async function mutate(comment?: FeedComment) {
    if (writing.current || loading || (!comment && !draft.trim())) return;
    if (comment && !window.confirm(t(moderate ? 'Ẩn bình luận này?' : 'Xóa bình luận của bạn?'))) return;
    const view = request.current;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      if (comment) await removeComment(id, comment.id);
      else await writeComment(id, draft.trim());
      if (view?.signal.aborted) return;
      onCount(comment ? -1 : 1);
      if (comment) setItems(previous => previous.filter(item => item.id !== comment.id));
      else { setDraft(''); load(null); }
    } catch (reason) {
      if (!view?.signal.aborted) setError(errorMessage(reason));
    } finally { writing.current = false; setBusy(false); }
  }

  function submit(event: FormEvent) { event.preventDefault(); void mutate(); }

  return <section aria-label={t("Bình luận")} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
    {canInteract && <form onSubmit={submit} className="space-y-2">
      <label className="block text-sm font-semibold">{t("Viết bình luận")}<textarea className={`mt-1 ${fieldClass}`} value={draft} onChange={event => setDraft(event.target.value)} rows={2} maxLength={1000} required /></label>
      <button className={primaryClass} disabled={busy || loading || !draft.trim()}>{t("Gửi bình luận")}</button>
    </form>}
    {error && <p role="alert" className="text-sm text-rose-700">{t(error)} <button type="button" className="underline" disabled={busy || loading} onClick={() => load(null)}>{t("Tải lại")}</button></p>}
    <ul className="space-y-2">{items.map(comment => <li key={comment.id} className="rounded-xl bg-slate-50 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{comment.authorName}</strong><time className="text-xs text-slate-500" dateTime={comment.createdAt}>{formatFeedDate(comment.createdAt, locale)}</time></div>
      <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{comment.content}</p>
      {(comment.mine || moderate) && <button type="button" disabled={busy || loading} onClick={() => void mutate(comment)} className="mt-1 text-xs font-semibold text-rose-700 hover:underline">{moderate ? t("Ẩn bình luận") : t("Xóa bình luận")}</button>}
    </li>)}</ul>
    {loading && <p role="status" className="text-sm text-slate-500">{t("Đang tải bình luận…")}</p>}
    {!loading && !items.length && !error && <p className="text-sm text-slate-500">{t("Chưa có bình luận.")}</p>}
    {next && <button type="button" className={secondaryClass} disabled={loading || busy} onClick={() => load(next)}>{t("Xem bình luận cũ hơn")}</button>}
  </section>;
}
