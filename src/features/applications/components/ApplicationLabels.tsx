import { useRef, useState, type FormEvent } from 'react';
import { updateApplicationLabels } from '../../../api/applications';
import { useLanguage } from '../../../i18n/language';
import { buttonClass, fieldClass } from '../../employer-workspace/workspacePresentation';

export default function ApplicationLabels({ id, labels, onSaved }: {
  id: number; labels: string[]; onSaved: (labels: string[]) => void;
}) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(labels.join(', '));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const next = draft.split(',').map(label => label.trim()).filter(Boolean);
    const invalid = next.length > 5 || next.some(label => label.length > 32);
    if (invalid) { setError('Nhập tối đa 5 nhãn, mỗi nhãn không quá 32 ký tự.'); return; }
    pending.current = true;
    setError('');
    setBusy(true);
    try {
      const updated = await updateApplicationLabels(id, next);
      setDraft(updated.join(', '));
      onSaved(updated);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa lưu được nhãn.'); }
    finally { pending.current = false; setBusy(false); }
  }

  return <section className="mt-3 space-y-2 rounded-lg border border-outline-variant p-3">
    <h3 className="text-sm font-semibold">{t('Nhãn nội bộ')}</h3>
    {!!labels.length && <ul className="flex flex-wrap gap-1.5">{labels.map(label =>
      <li key={label} className="break-all rounded-full bg-primary-fixed px-2 py-0.5 text-xs text-on-primary-fixed">{label}</li>,
    )}</ul>}
    <details><summary className="cursor-pointer text-sm text-primary">{t('Sửa nhãn')}</summary>
      <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={save}>
        <label className="min-w-40 flex-1 text-xs text-on-surface-variant">{t('Tối đa 5 nhãn, cách nhau bằng dấu phẩy')}
          <input className={fieldClass} value={draft} disabled={busy} maxLength={170} onChange={event => setDraft(event.target.value)} />
        </label>
        <button className={buttonClass} disabled={busy}>{t(busy ? 'Đang lưu…' : 'Lưu')}</button>
      </form>
      {error && <p role="alert" className="mt-1 text-sm text-error">{t(error)}</p>}
    </details>
  </section>;
}
