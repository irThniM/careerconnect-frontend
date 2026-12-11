import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import HomeIcon from './HomeIcon';

const slides = [
  { label: 'Khám phá việc làm', to: '/jobs', image: 'careerconnect-office.webp', crop: 'object-[center_65%]' },
  { label: 'Tạo CV theo mẫu', to: '/profile/cv-builder', image: 'careerconnect-cv.webp', crop: 'object-center' },
  { label: 'Chuẩn bị phỏng vấn', to: '/cam-nang/phong-van', image: 'careerconnect-interview.webp', crop: 'object-[center_42%]' },
];

const control = 'inline-grid size-10 shrink-0 place-items-center hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-[-2px]';

export default function HomeBannerCarousel({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);
  const slide = slides[current];
  return <div className="cc-home-spotlight isolate overflow-hidden text-white" role="region" aria-roledescription={t("trình chiếu")} aria-label={t("Khám phá CareerConnect")}>
    <img src={import.meta.env.BASE_URL + slide.image} alt="" fetchPriority="high" className={`absolute inset-0 -z-20 h-full w-full object-cover ${slide.crop}`} />
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#091a2b]/90 via-[#091a2b]/65 to-[#091a2b]/25" />
    <div className="cc-site-width flex min-h-[15rem] flex-col justify-between gap-6 pt-9 pb-3 sm:min-h-[19rem] sm:pt-14 lg:min-h-[21rem] lg:pt-16">
      <div>{children}</div>
      <div className="flex min-w-0 items-center justify-between gap-4 border-t border-white/40 pt-1">
        <Link to={slide.to} aria-live="polite" className="inline-flex min-w-0 items-center gap-2 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2">
          <span className="truncate">{t(slide.label)}</span><HomeIcon name="arrow_outward" className="text-base" />
        </Link>
        <div className="flex shrink-0 items-center">
          <button type="button" className={control} aria-label={t("Slide trước")} onClick={() => setCurrent(index => (index + slides.length - 1) % slides.length)}><HomeIcon name="chevron_left" className="text-lg" /></button>
          <span className="min-w-9 text-center text-xs tabular-nums" aria-hidden="true">{current + 1} / {slides.length}</span>
          <button type="button" className={control} aria-label={t("Slide sau")} onClick={() => setCurrent(index => (index + 1) % slides.length)}><HomeIcon name="chevron_right" className="text-lg" /></button>
        </div>
      </div>
    </div>
  </div>;
}
