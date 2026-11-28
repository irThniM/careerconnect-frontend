import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useSavedJobSearches } from './usePortalSettings';
import { useLanguage } from '../../i18n/language';


export default function SavedJobSearches({ appliedQuery }: { appliedQuery?: string }) {
  const { t } = useLanguage();
  const { searches, save, remove, canSave } = useSavedJobSearches();
  const [name, setName] = useState('');
  const saved = searches.some(item => item.query === appliedQuery);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (appliedQuery && save(appliedQuery, name)) setName('');
  }

  if (!canSave) return null;

  return <details className="cc-saved-searches group rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-on-surface [&::-webkit-details-marker]:hidden">
      <span className="flex items-center gap-2"><span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">bookmarks</span>
        {t("Bộ lọc việc làm đã lưu (")}{searches.length})</span>
      <span className="material-symbols-outlined text-lg group-open:rotate-180" aria-hidden="true">expand_more</span>
    </summary>
    <div className="mt-3 space-y-3">
      {appliedQuery && !saved && <form onSubmit={submit} className="flex flex-wrap gap-2">
        <input value={name} onChange={event => setName(event.target.value)} required maxLength={60}
          aria-label={t("Tên bộ lọc")} placeholder={t("Đặt tên cho bộ lọc đang áp dụng")}
          className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface" />
        <button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm font-bold text-on-primary">{t("Lưu bộ lọc")}</button>
      </form>}
      {saved && <p className="text-sm text-on-surface-variant">{t("Bộ lọc hiện tại đã được lưu.")}</p>}
      {searches.length === 0 ? <p className="text-sm text-on-surface-variant">
        {appliedQuery ? t("Chưa có bộ lọc nào được lưu.") : t("Áp dụng một bộ lọc tại trang Việc làm để lưu lại.")}
      </p> : <ul className="divide-y divide-outline-variant">
        {searches.map(item => <li key={item.query} className="flex items-center justify-between gap-2 py-2">
          <Link to={{ pathname: '/jobs', search: '?' + item.query }} className="min-w-0 break-words text-sm font-semibold text-primary hover:underline">{item.name}</Link>
          <button type="button" onClick={() => remove(item.query)} aria-label={`Bỏ lưu bộ lọc ${item.name}`}
            className="shrink-0 rounded-lg px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container">{t("Bỏ lưu")}</button>
        </li>)}
      </ul>}
    </div>
  </details>;
}
