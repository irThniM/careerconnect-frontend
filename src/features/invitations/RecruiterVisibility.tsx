import { useEffect, useState } from 'react';
import { recruitmentRequest } from './recruitmentApi';
import { useLanguage } from '../../i18n/language';


export default function RecruiterVisibility() {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    recruitmentRequest<{ enabled: boolean }>('visibility', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setEnabled(data.enabled); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [attempt]);

  async function save(value: boolean) {
    setBusy(true);
    setError('');
    try {
      const data = await recruitmentRequest<{ enabled: boolean }>('visibility', {
        method: 'PUT', body: JSON.stringify({ enabled: value }),
      });
      setEnabled(data.enabled);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa lưu được tùy chọn.');
    } finally { setBusy(false); }
  }

  return <div className="space-y-2 border-t border-outline-variant py-3">
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={enabled === true} disabled={enabled === null || busy}
        onChange={event => void save(event.target.checked)} className="accent-primary" />
      {t("Cho phép doanh nghiệp tìm thấy hồ sơ của tôi")}
    </label>
    <p className="text-sm text-on-surface-variant">{t("Khi bạn đang tìm việc, doanh nghiệp có thể xem tên, chức danh và kỹ năng liên quan để mời ứng tuyển. CV chỉ được chia sẻ khi bạn nộp hồ sơ.")}</p>
    {error && <p role="alert" className="text-error text-sm">{error} {enabled === null && <button type="button" className="underline"
      onClick={() => { setError(''); setAttempt(n => n + 1); }}>{t("Thử lại")}</button>}</p>}
  </div>;
}
