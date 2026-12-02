import type { ReactNode } from 'react';
import HomeBannerCarousel from './HomeBannerCarousel';
import { useLanguage } from '../../../i18n/language';

type Props = {
  publicJobCount: number | null;
  children: ReactNode;
};

export default function CandidateWelcomePanel({ publicJobCount, children }: Props) {
  const { t, locale } = useLanguage();

  return <section className="border-b border-outline-variant bg-surface">
    <div className="cc-site-width grid items-center gap-8 py-7 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:py-9 lg:gap-12">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.9rem,3.25vw,3rem)] font-bold leading-tight tracking-tight text-on-surface">{t("Tìm việc phù hợp với bạn")}</h1>
        {publicJobCount !== null && <p className="mt-2 text-sm text-on-surface-variant">
          <strong className="font-semibold text-primary">{publicJobCount.toLocaleString(locale)}</strong>{' '}{t("tin đang tuyển")}
        </p>}
        {children}
      </div>
      <div className="hidden min-w-0 md:block"><HomeBannerCarousel /></div>
    </div>
  </section>;
}
