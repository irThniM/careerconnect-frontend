import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import HomeIcon from './HomeIcon';

const slides = [
  { label: 'Khám phá việc làm', to: '/jobs', image: 'careerconnect-office.webp', crop: 'object-[center_65%]' },
  { label: 'Tạo CV theo mẫu', to: '/profile/cv-builder', image: 'careerconnect-cv.webp', crop: 'object-center' },
  { label: 'Chuẩn bị phỏng vấn', to: '/cam-nang/phong-van', image: 'careerconnect-interview.webp', crop: 'object-[center_42%]' },
];

const control = 'inline-grid size-10 shrink-0 place-items-center hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-[-2px]';

export default function HomeBannerCarousel() {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);
  const slide = slides[current];
  return <div className="cc-home-spotlight isolate flex items-end overflow-hidden rounded-md text-white" role="region" aria-roledescription={t("trình chiếu")} aria-label={t("Khám phá CareerConnect")}>
    <img src={import.meta.env.BASE_URL + slide.image} alt="" className={`absolute inset-0 -z-10 h-full w-full object-cover ${slide.crop}`} />
    <div className="flex w-full min-w-0 items-center bg-[#10263e]/95 px-2">
      <Link to={slide.to} aria-live="polite" className="mr-auto inline-flex min-w-0 items-center gap-2 px-2 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2">
        <span className="truncate">{t(slide.label)}</span><HomeIcon name="arrow_outward" className="text-base" />
      </Link>
      <button type="button" className={control} aria-label={t("Slide trước")} onClick={() => setCurrent(index => (index + slides.length - 1) % slides.length)}><HomeIcon name="chevron_left" className="text-lg" /></button>
      <button type="button" className={control} aria-label={t("Slide sau")} onClick={() => setCurrent(index => (index + 1) % slides.length)}><HomeIcon name="chevron_right" className="text-lg" /></button>
    </div>
  </div>;
}
