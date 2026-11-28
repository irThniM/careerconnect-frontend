import HomeBannerCarousel from './HomeBannerCarousel';
import { useLanguage } from '../../../i18n/language';


type Props = {
  jobsReady: boolean;
  jobsError: boolean;
  publicJobCount: number;
};

export default function CandidateWelcomePanel({ jobsReady, jobsError, publicJobCount }: Props) {
  const { t, locale } = useLanguage();

  return <section className="cc-home-hero bg-[#10263e] text-white">
    <div className="cc-site-width md:pb-6">
      <div className="px-1 py-5 text-center sm:py-6">
        <h1 className="text-[clamp(1.5rem,3vw,2.5rem)] font-bold leading-tight tracking-tight">{t("Tìm việc phù hợp với bạn")}</h1>
        {jobsReady && !jobsError && <p className="mt-2 text-sm text-[#c6d6e6]">
          <strong className="font-bold text-white">{new Intl.NumberFormat(locale).format(publicJobCount)}</strong>{' '}{t("tin đang tuyển")}
        </p>}
      </div>
      <HomeBannerCarousel />
    </div>
  </section>;
}
