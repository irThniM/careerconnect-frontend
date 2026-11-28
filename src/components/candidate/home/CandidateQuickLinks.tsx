import { Link } from 'react-router-dom';
import HomeIcon from './HomeIcon';
import { useLanguage } from '../../../i18n/language';


const filters = [
  { label: 'Toàn thời gian', icon: 'work', path: '/jobs?employmentType=FULL_TIME' },
  { label: 'Thực tập', icon: 'school', path: '/jobs?employmentType=INTERN' },
  { label: 'Làm việc từ xa', icon: 'home_work', path: '/jobs?workMode=REMOTE' },
  { label: 'Làm việc kết hợp', icon: 'calendar_month', path: '/jobs?workMode=HYBRID' },
];

export default function CandidateQuickLinks() {
  const { t } = useLanguage();
  return <section className="border-b border-outline-variant bg-surface-container-low" aria-labelledby="home-browse-heading">
    <div className="cc-site-width flex flex-col gap-1 py-3 lg:flex-row lg:items-center lg:gap-10 lg:py-2">
      <h2 id="home-browse-heading" className="text-xs font-semibold text-on-surface-variant">{t("Khám phá theo hình thức làm việc")}</h2>
      <div className="grid grid-cols-2 gap-x-3 sm:flex sm:flex-wrap sm:gap-x-6 lg:gap-x-8">
        {filters.map(filter => <Link key={filter.path} to={filter.path}
          className="group flex min-h-10 min-w-0 items-center gap-2 text-sm font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-primary">
          <HomeIcon name={filter.icon} className="text-lg text-primary" />
          <span className="underline-offset-4 group-hover:text-primary group-hover:underline">{t(filter.label)}</span>
        </Link>)}
      </div>
    </div>
  </section>;
}
