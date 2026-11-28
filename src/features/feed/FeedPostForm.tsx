import { useEffect, useRef, useState, type FormEvent } from 'react';
import { writePost, type FeedPost } from './feedApi';
import { errorMessage, fieldClass, primaryClass, secondaryClass } from './feedStyles';
import { useLanguage } from '../../i18n/language';


export default function FeedPostForm({ post, onDone, onCancel }: { post?: FeedPost; onDone: () => void; onCancel?: () => void }) {
  const { t } = useLanguage();
  const [title, setTitle] = useState(post?.title ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [tagInput, setTagInput] = useState(post?.tags.join(', ') ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef<AbortController | null>(null);
  useEffect(() => () => sending.current?.abort(), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    const tags = [...new Set(tagInput.split(/[,\s]+/u)
      .map(tag => tag.replace(/^#+/, '').normalize().toLowerCase()).filter(Boolean))];
    if (!title.trim() || !content.trim() || tags.length > 5 || tags.some(tag => !/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}_-]{0,29}$/u.test(tag))) {
      setError('Nhập tiêu đề, nội dung và tối đa 5 tag hợp lệ. Mỗi tag tối đa 30 ký tự, dùng chữ, số, dấu gạch dưới hoặc gạch nối.');
      return;
    }
    const controller = new AbortController();
    sending.current = controller;
    setBusy(true);
    setError('');
    try {
      await writePost({ title: title.trim(), content: content.trim(), tags }, post?.id, controller.signal);
      if (!controller.signal.aborted) onDone();
    } catch (reason) {
      if (!controller.signal.aborted) setError(errorMessage(reason));
    } finally {
      sending.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <form className="space-y-3" onSubmit={submit}>
    <label className="block text-sm font-semibold">{t("Tiêu đề")}<input className={`mt-1 ${fieldClass}`} maxLength={150} required value={title} onChange={event => setTitle(event.target.value)} /></label>
    <label className="block text-sm font-semibold">{t("Nội dung")}<textarea className={`mt-1 min-h-28 resize-y ${fieldClass}`} required maxLength={5000} value={content} onChange={event => setContent(event.target.value)} /></label>
    <label className="block text-sm font-semibold">Tag <span className="font-normal text-slate-500">{t("(tối đa 5, cách nhau bằng dấu phẩy)")}</span><input className={`mt-1 ${fieldClass}`} placeholder={t("cv, phỏng-vấn, frontend")} maxLength={180} value={tagInput} onChange={event => setTagInput(event.target.value)} /></label>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <div className="flex gap-2">
      <button className={primaryClass} disabled={busy}>{busy ? t("Đang lưu…") : post ? t("Lưu thay đổi") : t("Đăng bài")}</button>
      {onCancel && <button type="button" disabled={busy} className={secondaryClass} onClick={onCancel}>{t("Hủy")}</button>}
    </div>
  </form>;
}
