import { useState } from 'react';
import { cvTemplates, type CvTemplate } from './cvDocument';
import { useLanguage } from '../../i18n/language';


const styles = [...new Set(cvTemplates.map(item => item.style))];
const roles = [...new Set(cvTemplates.flatMap(item => [...item.roles]))];

export default function CvTemplatePicker({ selected, onSelect }: { selected: CvTemplate; onSelect: (value: CvTemplate) => void }) {
  const { t } = useLanguage();
  const [style, setStyle] = useState('');
  const [role, setRole] = useState('');
  const visible = cvTemplates.filter(item => (!style || item.style === style) && (!role || item.roles.some(value => value === role)));
  const current = cvTemplates.find(item => item.id === selected)!;
  const filterClass = 'mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface';
  return <section aria-label={t("Thư viện mẫu CV")} className="mb-6 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-4 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-lg font-bold">{t("Thư viện mẫu CV")}</h2>
      <span className="text-sm text-on-surface-variant">{t("Đang dùng")}{' '}<strong>{t(current.name)}</strong></span>
    </div>
    <div className="my-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="text-sm font-semibold">{t("Phong cách")}
        <select className={filterClass} value={style} onChange={event => setStyle(event.target.value)}>
          <option value="">{t("Tất cả phong cách")}</option>{styles.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="text-sm font-semibold">{t("Vị trí ứng tuyển")}
        <select className={filterClass} value={role} onChange={event => setRole(event.target.value)}>
          <option value="">{t("Tất cả vị trí")}</option>{roles.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      {(role || style) && <button type="button" className="p-2 text-sm font-semibold text-primary hover:underline" onClick={() => { setRole(''); setStyle(''); }}>{t("Xóa bộ lọc")}</button>}
    </div>
    <p role="status" className="mb-2 text-xs text-on-surface-variant">{visible.length ? `${visible.length} mẫu` : t("Chưa có mẫu phù hợp. Hãy chọn phong cách hoặc vị trí khác.")}</p>
    <div role="group" aria-label={t("Chọn mẫu CV")} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map(item => <button key={item.id} type="button" onClick={() => onSelect(item.id)} aria-pressed={item.id === selected}
        className="flex min-w-0 items-center gap-3 rounded-xl border border-outline-variant/60 p-3 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary-fixed aria-pressed:text-on-primary-fixed">
        <span aria-hidden="true" className={`cv-template-sample cv-template-sample--${item.id}`}><span /></span>
        <span><strong className="block text-sm">{t(item.name)}</strong><span className="block text-xs">{t(item.detail)}</span></span>
      </button>)}
    </div>
  </section>;
}
