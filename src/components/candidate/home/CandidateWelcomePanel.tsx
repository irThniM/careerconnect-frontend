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
    <HomeBannerCarousel>
      <h1 className="max-w-2xl text-[clamp(2rem,3.7vw,3.5rem)] font-bold leading-[1.08] tracking-tight">{t("Tìm việc phù hợp với bạn")}</h1>
      {publicJobCount !== null && <p className="mt-3 text-sm font-medium text-white/90">
        {publicJobCount.toLocaleString(locale)}{' '}{t("tin đang tuyển")}
      </p>}
    </HomeBannerCarousel>
    <div className="cc-site-width py-4 sm:py-5">{children}</div>
  </section>;
}
