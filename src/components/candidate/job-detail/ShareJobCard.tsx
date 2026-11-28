import { useRef, useState } from 'react';
import { useLanguage } from '../../../i18n/language';

export default function ShareJobCard({ jobId, title }: { jobId: number; title: string }) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const url = new URL(`/jobs/${jobId}`, window.location.origin).href;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Đã sao chép liên kết.');
    } catch {
      input.current?.focus();
      input.current?.select();
      setStatus('Liên kết đã được chọn. Hãy sao chép bằng trình duyệt.');
    }
  }

  async function share() {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copyLink();
    }
  }

  return <section className="space-y-3 border-t border-outline-variant bg-surface p-space-lg">
    <h2 className="font-bold text-on-surface">{t('Chia sẻ tin tuyển dụng')}</h2>
    <div className="flex gap-2">
      <input ref={input} readOnly value={url} aria-label={t('Liên kết tin tuyển dụng')}
        className="min-w-0 flex-1 truncate rounded-lg border border-outline-variant/60 bg-surface-container px-3 py-2 text-xs text-on-surface focus-visible:outline-primary" />
      <button type="button" onClick={() => void copyLink()} aria-label={t('Sao chép liên kết')}
        title={t('Sao chép liên kết')}
        className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-outline-variant/60 px-2 text-primary hover:bg-surface-container focus-visible:outline-primary">
        <span className="material-symbols-outlined text-lg" aria-hidden="true">content_copy</span>
      </button>
    </div>
    {typeof navigator.share === 'function' && <button type="button" onClick={() => void share()}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-primary">
      <span className="material-symbols-outlined text-lg" aria-hidden="true">share</span>
      {t('Chia sẻ')}
    </button>}
    {status && <p role="status" className="text-xs text-on-surface-variant">{t(status)}</p>}
  </section>;
}
