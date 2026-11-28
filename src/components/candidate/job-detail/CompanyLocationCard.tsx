import { lazy, Suspense, useEffect, useState } from 'react';
import { findCompanyMapPoint, type CompanyMapPoint } from '../../../api/geoapify';
import { geoapifyApiKey } from '../../../api/mapsConfig';
import { useLanguage } from '../../../i18n/language';

const CompanyLocationMap = lazy(() => import('./CompanyLocationMap'));

export default function CompanyLocationCard({ address }: { address?: string | null }) {
  const { t } = useLanguage();
  const companyAddress = address?.trim() ?? '';
  const [lookup, setLookup] = useState<{ address: string; point: CompanyMapPoint | null; error?: string } | null>(null);
  const result = lookup?.address === companyAddress ? lookup : null;

  useEffect(() => {
    if (!companyAddress || !geoapifyApiKey) return;
    const controller = new AbortController();
    findCompanyMapPoint(companyAddress, geoapifyApiKey, controller.signal)
      .then(point => {
        if (!controller.signal.aborted) setLookup({ address: companyAddress, point });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLookup({
          address: companyAddress,
          point: null,
          error: error instanceof Error ? error.message : 'Chưa tải được bản đồ.',
        });
      });
    return () => controller.abort();
  }, [companyAddress]);

  const loading = <p role="status" className="grid min-h-24 place-items-center rounded-xl bg-surface-container p-3 text-sm text-on-surface-variant">
    {t('Đang tải bản đồ…')}
  </p>;
  const googleMapsUrl = `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: companyAddress })}`;

  return <section id="company-location" className="scroll-mt-32 space-y-3 border-t border-outline-variant bg-surface p-space-lg">
    <h2 className="font-bold text-on-surface">{t('Địa điểm công ty')}</h2>
    {companyAddress ? <>
      <p className="flex items-start gap-2 break-words text-sm text-on-surface-variant">
        <span className="material-symbols-outlined shrink-0 text-[19px] text-primary" aria-hidden="true">location_on</span>
        <span className="min-w-0">{companyAddress}</span>
      </p>
      <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-sm border border-outline-variant px-3 py-1.5 text-sm font-semibold text-primary hover:bg-surface-container hover:underline focus-visible:outline-primary">
        {t('Mở trong Google Maps')}
        <span className="material-symbols-outlined text-base" aria-hidden="true">open_in_new</span>
      </a>
      {geoapifyApiKey ? result?.point
        ? <Suspense fallback={loading}><CompanyLocationMap key={companyAddress} apiKey={geoapifyApiKey} point={result.point} /></Suspense>
        : result
          ? <p role="status" className="rounded-lg bg-surface-container px-3 py-2 text-sm text-on-surface-variant">{t(result.error || 'Chưa xác định được vị trí từ địa chỉ này.')}</p>
          : loading
        : <p className="text-sm text-on-surface-variant">{t('Bản đồ trong web chưa được cấu hình.')}</p>}
      {result?.point && result.point.precision !== 'address' && <p className="text-xs leading-5 text-on-surface-variant">
        {t('Bản đồ chỉ hiển thị khu vực. Hãy đối chiếu địa chỉ trước khi đến.')}
      </p>}
    </> : <p className="text-sm text-on-surface-variant">{t('Công ty chưa cập nhật địa chỉ.')}</p>}
  </section>;
}
