import { useEffect, useState } from 'react';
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
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPaused(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (paused || hovered || focused) return;
    const timer = window.setTimeout(() => setCurrent((current + 1) % slides.length), 4000);
    return () => window.clearTimeout(timer);
  }, [current, paused, hovered, focused]);

  const slide = slides[current];
  return <div className="cc-home-spotlight" role="region" aria-roledescription={t("trình chiếu")} aria-label={t("Khám phá CareerConnect")}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    {slides.map((item, index) => <img key={item.image} src={import.meta.env.BASE_URL + item.image} alt=""
      fetchPriority={index === 0 ? 'high' : 'low'} loading={index === 0 ? 'eager' : 'lazy'}
      className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-300 ${item.crop} ${index === current ? 'opacity-100' : 'opacity-0'}`} />)}
    <div className="absolute inset-x-0 bottom-0 flex min-w-0 items-center bg-[#10263e]/95 pl-4 pr-2 text-white">
      <Link to={slide.to} className="mr-auto inline-flex min-w-0 items-center gap-2 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2">
        <span className="truncate">{t(slide.label)}</span><HomeIcon name="arrow_outward" className="text-base" />
      </Link>
      <button type="button" className={control} aria-label={t("Slide trước")} onClick={() => setCurrent((current + slides.length - 1) % slides.length)}><HomeIcon name="chevron_left" className="text-lg" /></button>
      <span aria-hidden="true" className="font-mono text-[11px] text-white/75">{current + 1}/{slides.length}</span>
      <button type="button" className={control} aria-label={t("Slide sau")} onClick={() => setCurrent((current + 1) % slides.length)}><HomeIcon name="chevron_right" className="text-lg" /></button>
      <button type="button" className={control} aria-label={paused ? t("Bật tự chuyển") : t("Tạm dừng tự chuyển")} title={paused ? t("Bật tự chuyển") : t("Tạm dừng tự chuyển")} onClick={() => setPaused(!paused)}>
        <HomeIcon name={paused ? 'play_arrow' : 'pause'} className="text-base" />
      </button>
    </div>
  </div>;
}
